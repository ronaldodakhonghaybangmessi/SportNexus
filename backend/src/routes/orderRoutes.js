import express from 'express';
import {
  Cart,
  CartItem,
  InventoryLog,
  Order,
  OrderItem,
  OrderStatusLog,
  Product,
  ProductVariant,
  Role,
  StringingOption,
  User,
  Voucher,
} from '../db/models.js';
import { nextId, runInTransaction } from '../db/database.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = express.Router();

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function hydrateOrder(order) {
  if (!order) return null;
  const [items, logs] = await Promise.all([
    OrderItem.find({ order_id: order.id }).sort({ id: 1 }).lean(),
    OrderStatusLog.find({ order_id: order.id }).sort({ id: 1 }).lean(),
  ]);
  const users = await User.find({ id: { $in: logs.map((log) => log.changed_by).filter(Number.isInteger) } })
    .select({ id: 1, full_name: 1, role_id: 1 }).lean();
  const roles = await Role.find({ id: { $in: users.map((user) => user.role_id) } }).select({ id: 1, code: 1 }).lean();
  const userById = new Map(users.map((user) => [user.id, user]));
  const roleById = new Map(roles.map((role) => [role.id, role.code]));

  return {
    ...order,
    items,
    logs: logs.map((log) => {
      const actor = userById.get(log.changed_by);
      return {
        ...log,
        actor_name: actor?.full_name ?? null,
        actor_role: actor ? roleById.get(actor.role_id) ?? null : null,
      };
    }),
  };
}

function calculateDiscount(voucher, subtotal) {
  let discount = voucher.discount_type === 'PERCENT'
    ? Math.round((subtotal * voucher.discount_value) / 100)
    : voucher.discount_value;
  if (voucher.max_discount && discount > voucher.max_discount) discount = voucher.max_discount;
  return Math.min(discount, subtotal);
}

router.post('/', authenticate, asyncHandler(async (req, res) => {
  const {
    receiver_name,
    receiver_phone,
    shipping_address,
    payment_method = 'COD',
    voucher_code = null,
    customer_note = null,
  } = req.body || {};
  if (!receiver_name || !receiver_phone || !shipping_address) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ họ tên người nhận, số điện thoại và địa chỉ.' });
  }
  if (!['COD', 'BANK_TRANSFER', 'VNPAY_MOCK'].includes(payment_method)) {
    return res.status(400).json({ error: 'Phương thức thanh toán không hợp lệ.' });
  }

  const createdOrder = await runInTransaction(async (session) => {
    const cart = await Cart.findOne({ user_id: req.user.id }).session(session).lean();
    if (!cart) fail(400, 'Giỏ hàng của bạn đang trống.');

    const cartItems = await CartItem.find({ cart_id: cart.id }).session(session).lean();
    if (cartItems.length === 0) fail(400, 'Giỏ hàng của bạn đang trống.');

    const variantIds = [...new Set(cartItems.map((item) => item.variant_id))];
    const variants = await ProductVariant.find({ id: { $in: variantIds } }).session(session).lean();
    const variantById = new Map(variants.map((variant) => [variant.id, variant]));
    const products = await Product.find({ id: { $in: variants.map((variant) => variant.product_id) } }).session(session).lean();
    const productById = new Map(products.map((product) => [product.id, product]));
    const optionIds = [...new Set(cartItems.map((item) => item.stringing_option_id).filter(Number.isInteger))];
    const options = await StringingOption.find({ id: { $in: optionIds } }).session(session).lean();
    const optionById = new Map(options.map((option) => [option.id, option]));

    const requestedByVariant = new Map();
    for (const item of cartItems) {
      const variant = variantById.get(item.variant_id);
      const product = variant ? productById.get(variant.product_id) : null;
      if (!variant || !product) fail(400, 'Một sản phẩm trong giỏ hàng không còn tồn tại.');
      if (!variant.is_active || !product.is_active) {
        fail(400, `Sản phẩm "${product.name}" hiện đã ngừng kinh doanh.`);
      }
      requestedByVariant.set(item.variant_id, (requestedByVariant.get(item.variant_id) || 0) + item.quantity);
    }

    for (const [variantId, totalReq] of requestedByVariant.entries()) {
      const variant = variantById.get(variantId);
      if (variant.stock_qty < totalReq) {
        fail(400, `Phân loại ${variant.variant_name} không đủ tồn kho (Còn ${variant.stock_qty}).`);
      }
    }

    let subtotal = 0;
    const preparedItems = cartItems.map((item) => {
      const variant = variantById.get(item.variant_id);
      const product = productById.get(variant.product_id);
      const option = optionById.get(item.stringing_option_id);
      const unitPrice = (product.sale_price ?? product.base_price) + variant.price_delta;
      const stringingPrice = option?.price ?? 0;
      const lineTotal = (unitPrice + stringingPrice) * item.quantity;
      subtotal += lineTotal;
      return { item, variant, product, option, unitPrice, stringingPrice, lineTotal };
    });

    let voucherId = null;
    let discountAmount = 0;
    if (voucher_code && String(voucher_code).trim()) {
      const code = String(voucher_code).trim().toUpperCase();
      const voucher = await Voucher.findOne({ code, is_active: 1 }).session(session).lean();
      if (!voucher) fail(400, 'Mã giảm giá không tồn tại.');
      if (voucher.used_count >= voucher.usage_limit) fail(400, 'Mã giảm giá đã hết lượt sử dụng.');
      if (new Date(voucher.expires_at) < new Date()) fail(400, 'Mã giảm giá đã hết hạn.');
      if (subtotal < voucher.min_order_value) {
        fail(400, 'Đơn hàng chưa đạt giá trị tối thiểu để áp dụng mã.');
      }
      discountAmount = calculateDiscount(voucher, subtotal);
      voucherId = voucher.id;
      await Voucher.updateOne({ id: voucher.id }, { $inc: { used_count: 1 } }, { session });
    }

    const shippingFee = subtotal - discountAmount >= 1500000 ? 0 : 30000;
    const totalAmount = subtotal - discountAmount + shippingFee;
    const paymentStatus = payment_method === 'VNPAY_MOCK' ? 'PAID' : 'UNPAID';
    const orderId = await nextId('orders', session);
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const orderCode = `SNX-${datePart}-${String(orderId).padStart(6, '0')}`;
    const now = new Date().toISOString();
    const order = new Order({
      id: orderId,
      order_code: orderCode,
      user_id: req.user.id,
      voucher_id: voucherId,
      receiver_name: String(receiver_name).trim(),
      receiver_phone: String(receiver_phone).trim(),
      shipping_address: String(shipping_address).trim(),
      payment_method,
      payment_status: paymentStatus,
      status: 'PENDING',
      subtotal,
      discount_amount: discountAmount,
      shipping_fee: shippingFee,
      total_amount: totalAmount,
      customer_note: customer_note ? String(customer_note).trim() : null,
      created_at: now,
      updated_at: now,
    });
    await order.save({ session });

    for (const prepared of preparedItems) {
      await OrderItem.create([{
        id: await nextId('order_items', session),
        order_id: orderId,
        product_id: prepared.product.id,
        variant_id: prepared.variant.id,
        product_name: prepared.product.name,
        variant_name: prepared.variant.variant_name,
        sku: prepared.variant.sku,
        unit_price: prepared.unitPrice,
        quantity: prepared.item.quantity,
        stringing_name: prepared.option?.name ?? null,
        stringing_price: prepared.stringingPrice,
        string_tension_kg: prepared.item.string_tension_kg,
        string_pattern: prepared.item.string_pattern,
        line_total: prepared.lineTotal,
      }], { session });
    }

    for (const [variantId, totalReq] of requestedByVariant.entries()) {
      const variant = await ProductVariant.findOneAndUpdate(
        { id: variantId, stock_qty: { $gte: totalReq } },
        { $inc: { stock_qty: -totalReq } },
        { returnDocument: 'after', session }
      ).lean();
      if (!variant) fail(409, 'Tồn kho vừa thay đổi; vui lòng tải lại giỏ hàng và thử lại.');
      await InventoryLog.create([{
        id: await nextId('inventory_logs', session),
        variant_id: variantId,
        change_type: 'EXPORT_ORDER',
        qty_change: -totalReq,
        stock_after: variant.stock_qty,
        reference_id: orderCode,
        note: `Xuất kho giữ hàng cho đơn ${orderCode}`,
        performed_by: req.user.id,
      }], { session });
    }

    await OrderStatusLog.create([{
      id: await nextId('order_status_logs', session),
      order_id: orderId,
      old_status: null,
      new_status: 'PENDING',
      changed_by: req.user.id,
      note: `Khách hàng tạo đơn hàng (${payment_method})`,
    }], { session });
    await CartItem.deleteMany({ cart_id: cart.id }, { session });
    return order.toObject();
  });

  res.status(201).json({ order: await hydrateOrder(createdOrder) });
}));

router.get('/my', authenticate, asyncHandler(async (req, res) => {
  const orders = await Order.find({ user_id: req.user.id }).sort({ id: -1 }).lean();
  res.json({ orders: await Promise.all(orders.map(hydrateOrder)) });
}));

router.get('/', authenticate, authorize('STAFF', 'WAREHOUSE', 'ADMIN'), asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'ALL') filter.status = req.query.status;
  if (req.query.q && String(req.query.q).trim()) {
    const term = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
    filter.$or = [{ order_code: term }, { receiver_name: term }, { receiver_phone: term }];
  }
  const orders = await Order.find(filter).sort({ id: -1 }).lean();
  const userIds = [...new Set(orders.map((order) => order.user_id))];
  const users = await User.find({ id: { $in: userIds } }).select({ id: 1, email: 1, full_name: 1 }).lean();
  const userById = new Map(users.map((user) => [user.id, user]));
  const hydrated = await Promise.all(orders.map(async (order) => ({
    ...await hydrateOrder(order),
    customer_email: userById.get(order.user_id)?.email,
    account_name: userById.get(order.user_id)?.full_name,
  })));
  res.json({ orders: hydrated });
}));

router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const order = await Order.findOne({ id: Number(req.params.id) }).lean();
  if (!order) return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
  if (req.user.role === 'CUSTOMER' && order.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Bạn không có quyền xem đơn hàng này.' });
  }
  res.json({ order: await hydrateOrder(order) });
}));

router.post('/:id/cancel', authenticate, asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  const { reason } = req.body || {};
  const updated = await runInTransaction(async (session) => {
    const order = await Order.findOne({ id: orderId }).session(session).lean();
    if (!order) fail(404, 'Không tìm thấy đơn hàng.');

    if (req.user.role === 'CUSTOMER') {
      if (order.user_id !== req.user.id) fail(403, 'Bạn không có quyền hủy đơn hàng này.');
      if (order.status !== 'PENDING') {
        fail(400, 'Chỉ có thể hủy đơn hàng khi đang ở trạng thái Chờ xác nhận.');
      }
    } else if (['STAFF', 'ADMIN'].includes(req.user.role)) {
      if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
        fail(400, 'Không thể hủy đơn hàng đã bắt đầu đóng gói hoặc giao hàng.');
      }
    } else {
      fail(403, 'Vai trò của bạn không có quyền hủy đơn hàng.');
    }

    const items = await OrderItem.find({ order_id: order.id }).session(session).lean();
    for (const item of items) {
      const variant = await ProductVariant.findOneAndUpdate(
        { id: item.variant_id },
        { $inc: { stock_qty: item.quantity } },
        { returnDocument: 'after', session }
      ).lean();
      if (!variant) throw new Error(`Không thể hoàn kho cho SKU ${item.variant_id} của đơn ${order.order_code}.`);
      await InventoryLog.create([{
        id: await nextId('inventory_logs', session),
        variant_id: item.variant_id,
        change_type: 'RETURN_CANCEL',
        qty_change: item.quantity,
        stock_after: variant.stock_qty,
        reference_id: order.order_code,
        note: `Hoàn kho do hủy đơn ${order.order_code}`,
        performed_by: req.user.id,
      }], { session });
    }

    if (order.voucher_id) {
      await Voucher.updateOne({ id: order.voucher_id, used_count: { $gt: 0 } }, { $inc: { used_count: -1 } }, { session });
    }
    await Order.updateOne(
      { id: order.id },
      {
        $set: {
          status: 'CANCELLED',
          payment_status: order.payment_status === 'PAID' ? 'REFUNDED' : order.payment_status,
          staff_note: reason || order.staff_note,
          updated_at: new Date().toISOString(),
        },
      },
      { session }
    );
    await OrderStatusLog.create([{
      id: await nextId('order_status_logs', session),
      order_id: order.id,
      old_status: order.status,
      new_status: 'CANCELLED',
      changed_by: req.user.id,
      note: reason || 'Hủy đơn hàng và hoàn trả tồn kho',
    }], { session });

    return Order.findOne({ id: order.id }).session(session).lean();
  });

  res.json({ order: await hydrateOrder(updated) });
}));

router.patch('/:id/status', authenticate, authorize('STAFF', 'WAREHOUSE', 'ADMIN'), asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  const { next_status, note } = req.body || {};
  const allowedTransitions = {
    PENDING: { next: ['CONFIRMED'], roles: ['STAFF', 'ADMIN'] },
    CONFIRMED: { next: ['PACKING'], roles: ['WAREHOUSE', 'ADMIN'] },
    PACKING: { next: ['SHIPPING'], roles: ['WAREHOUSE', 'ADMIN'] },
    SHIPPING: { next: ['COMPLETED'], roles: ['WAREHOUSE', 'ADMIN'] },
  };

  const updated = await runInTransaction(async (session) => {
    const order = await Order.findOne({ id: orderId }).session(session).lean();
    if (!order) fail(404, 'Không tìm thấy đơn hàng.');
    const rule = allowedTransitions[order.status];
    if (!rule || !rule.next.includes(next_status)) {
      fail(400, `Không thể chuyển trạng thái từ ${order.status} sang ${next_status}.`);
    }
    if (!rule.roles.includes(req.user.role)) {
      fail(403, `Vai trò ${req.user.role} không được phép thực hiện bước chuyển ${order.status} -> ${next_status}.`);
    }

    await Order.updateOne(
      { id: order.id },
      {
        $set: {
          status: next_status,
          payment_status: next_status === 'COMPLETED' ? 'PAID' : order.payment_status,
          staff_note: note ? String(note).trim() : order.staff_note,
          updated_at: new Date().toISOString(),
        },
      },
      { session }
    );
    await OrderStatusLog.create([{
      id: await nextId('order_status_logs', session),
      order_id: order.id,
      old_status: order.status,
      new_status: next_status,
      changed_by: req.user.id,
      note: note || `Chuyển trạng thái sang ${next_status}`,
    }], { session });

    return Order.findOne({ id: order.id }).session(session).lean();
  });
  res.json({ order: await hydrateOrder(updated) });
}));

export default router;
