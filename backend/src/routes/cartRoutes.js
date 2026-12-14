import express from 'express';
import { Cart, CartItem, Product, ProductVariant, StringingOption, Voucher, Category } from '../db/models.js';
import { nextId, runInTransaction } from '../db/database.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = express.Router();

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

async function getOrCreateCart(userId, session) {
  const query = Cart.findOne({ user_id: userId });
  if (session) query.session(session);
  let cart = await query.lean();
  if (cart) return cart;

  try {
    const created = new Cart({ id: await nextId('carts', session), user_id: userId });
    await created.save({ session });
    return created.toObject();
  } catch (err) {
    if (err?.code !== 11000) throw err;
    const retry = Cart.findOne({ user_id: userId });
    if (session) retry.session(session);
    cart = await retry.lean();
    if (!cart) throw err;
    return cart;
  }
}

async function loadCartPayload(userId) {
  const cart = await getOrCreateCart(userId);
  const items = await CartItem.find({ cart_id: cart.id }).sort({ id: -1 }).lean();
  const variantIds = [...new Set(items.map((item) => item.variant_id))];
  const variants = await ProductVariant.find({ id: { $in: variantIds } }).lean();
  const productIds = [...new Set(variants.map((variant) => variant.product_id))];
  const products = await Product.find({ id: { $in: productIds } }).lean();
  const categories = await Category.find({ id: { $in: products.map((product) => product.category_id) } }).lean();
  const optionIds = [...new Set(items.map((item) => item.stringing_option_id).filter(Number.isInteger))];
  const options = await StringingOption.find({ id: { $in: optionIds } }).lean();
  const variantById = new Map(variants.map((variant) => [variant.id, variant]));
  const productById = new Map(products.map((product) => [product.id, product]));
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const optionById = new Map(options.map((option) => [option.id, option]));

  let subtotal = 0;
  let totalItems = 0;
  const formatted = items.map((item) => {
    const variant = variantById.get(item.variant_id);
    const product = productById.get(variant?.product_id);
    const category = categoryById.get(product?.category_id);
    const stringing = optionById.get(item.stringing_option_id);
    if (!variant || !product) {
      throw new Error(`Giỏ hàng ${cart.id} tham chiếu SKU hoặc sản phẩm không tồn tại.`);
    }

    const unitPrice = (product.sale_price ?? product.base_price) + variant.price_delta;
    const stringingPrice = stringing?.price ?? 0;
    const lineTotal = (unitPrice + stringingPrice) * item.quantity;
    subtotal += lineTotal;
    totalItems += item.quantity;
    return {
      ...item,
      sku: variant.sku,
      variant_name: variant.variant_name,
      price_delta: variant.price_delta,
      stock_qty: variant.stock_qty,
      product_id: product.id,
      product_name: product.name,
      product_slug: product.slug,
      image_url: product.image_url,
      base_price: product.base_price,
      sale_price: product.sale_price,
      category_slug: category?.slug,
      stringing_name: stringing?.name ?? null,
      stringing_price: stringingPrice,
      unit_price: unitPrice,
      line_total: lineTotal,
    };
  });

  return { cart_id: cart.id, items: formatted, subtotal, total_items: totalItems };
}

function calculateDiscount(voucher, subtotal) {
  let discount =
    voucher.discount_type === 'PERCENT'
      ? Math.round((subtotal * voucher.discount_value) / 100)
      : voucher.discount_value;
  if (voucher.max_discount && discount > voucher.max_discount) discount = voucher.max_discount;
  return Math.min(discount, subtotal);
}

router.get('/', authenticate, asyncHandler(async (req, res) => {
  res.json(await loadCartPayload(req.user.id));
}));

router.post('/items', authenticate, asyncHandler(async (req, res) => {
  const {
    variant_id,
    quantity = 1,
    stringing_option_id = null,
    string_tension_kg = null,
    string_pattern = null,
  } = req.body || {};
  const variantId = Number(variant_id);
  const qty = Number(quantity);
  if (!Number.isInteger(variantId) || variantId < 1 || !Number.isInteger(qty) || qty < 1) {
    return res.status(400).json({ error: 'Thông tin biến thể hoặc số lượng không hợp lệ.' });
  }

  await runInTransaction(async (session) => {
    const variant = await ProductVariant.findOne({ id: variantId, is_active: 1 }).session(session).lean();
    const product = variant ? await Product.findOne({ id: variant.product_id, is_active: 1 }).session(session).lean() : null;
    if (!variant || !product) fail(404, 'Sản phẩm hoặc phân loại không tồn tại.');

    let optionId = null;
    let tension = null;
    let pattern = null;
    if (stringing_option_id) {
      optionId = Number(stringing_option_id);
      const option = await StringingOption.findOne({ id: optionId, is_active: 1 }).session(session).lean();
      if (!Number.isInteger(optionId) || !option) fail(400, 'Loại cước đan không hợp lệ.');
      tension = Number(string_tension_kg);
      if (!tension || tension < 8 || tension > 15) {
        fail(400, 'Mức căng cước phải nằm trong khoảng 8.0 kg – 15.0 kg.');
      }
      if (string_pattern && !['2 nút', '4 nút'].includes(string_pattern)) {
        fail(400, 'Kiểu đan phải là 2 nút hoặc 4 nút.');
      }
      pattern = string_pattern || '4 nút';
    }

    const cart = await getOrCreateCart(req.user.id, session);
    const currentItems = await CartItem.find({ cart_id: cart.id, variant_id: variant.id }).session(session).lean();
    const totalInCart = currentItems.reduce((sum, item) => sum + item.quantity, 0);
    if (totalInCart + qty > variant.stock_qty) {
      fail(400, `Số lượng vượt quá tồn kho hiện có (${variant.stock_qty} sản phẩm).`);
    }

    const exactItem = currentItems.find((item) =>
      (item.stringing_option_id ?? null) === optionId &&
      (item.string_tension_kg ?? null) === tension &&
      (item.string_pattern ?? null) === pattern
    );
    if (exactItem) {
      await CartItem.updateOne({ id: exactItem.id }, { $inc: { quantity: qty } }, { session, runValidators: true });
    } else {
      await CartItem.create([{
        id: await nextId('cart_items', session),
        cart_id: cart.id,
        variant_id: variant.id,
        quantity: qty,
        stringing_option_id: optionId,
        string_tension_kg: tension,
        string_pattern: pattern,
      }], { session });
    }

    await Cart.updateOne({ id: cart.id }, { $set: { updated_at: new Date().toISOString() } }, { session });
  });

  res.status(201).json(await loadCartPayload(req.user.id));
}));

router.put('/items/:id', authenticate, asyncHandler(async (req, res) => {
  const itemId = Number(req.params.id);
  const qty = Number(req.body?.quantity);
  if (!Number.isInteger(itemId) || !Number.isInteger(qty) || qty < 1) {
    return res.status(400).json({ error: 'Số lượng phải là số nguyên >= 1.' });
  }

  const cart = await getOrCreateCart(req.user.id);
  const item = await CartItem.findOne({ id: itemId, cart_id: cart.id }).lean();
  if (!item) return res.status(404).json({ error: 'Mục giỏ hàng không tồn tại.' });

  const variant = await ProductVariant.findOne({ id: item.variant_id }).lean();
  if (!variant) throw new Error(`SKU ${item.variant_id} trong giỏ hàng không tồn tại.`);
  const otherRows = await CartItem.find({ cart_id: cart.id, variant_id: item.variant_id, id: { $ne: item.id } }).lean();
  const otherQty = otherRows.reduce((sum, row) => sum + row.quantity, 0);
  if (otherQty + qty > variant.stock_qty) {
    return res.status(400).json({ error: `Tồn kho chỉ còn ${variant.stock_qty} sản phẩm.` });
  }

  await CartItem.updateOne({ id: item.id }, { $set: { quantity: qty } }, { runValidators: true });
  await Cart.updateOne({ id: cart.id }, { $set: { updated_at: new Date().toISOString() } });
  res.json(await loadCartPayload(req.user.id));
}));

router.delete('/items/:id', authenticate, asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);
  await CartItem.deleteOne({ id: Number(req.params.id), cart_id: cart.id });
  res.json(await loadCartPayload(req.user.id));
}));

router.delete('/', authenticate, asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);
  await CartItem.deleteMany({ cart_id: cart.id });
  res.json(await loadCartPayload(req.user.id));
}));

router.post('/validate-voucher', authenticate, asyncHandler(async (req, res) => {
  const { code, subtotal } = req.body || {};
  if (!code) return res.status(400).json({ error: 'Vui lòng nhập mã giảm giá.' });

  const normalizedCode = String(code).trim().toUpperCase();
  const voucher = await Voucher.findOne({ code: normalizedCode, is_active: 1 }).lean();
  if (!voucher) return res.status(404).json({ error: 'Mã giảm giá không tồn tại hoặc đã bị tắt.' });
  if (voucher.used_count >= voucher.usage_limit) {
    return res.status(400).json({ error: 'Mã giảm giá đã hết lượt sử dụng.' });
  }
  if (new Date(voucher.expires_at) < new Date()) {
    return res.status(400).json({ error: 'Mã giảm giá đã hết hạn.' });
  }

  const orderSubtotal = Number(subtotal || 0);
  if (orderSubtotal < voucher.min_order_value) {
    return res.status(400).json({
      error: `Đơn hàng tối thiểu ${voucher.min_order_value.toLocaleString('vi-VN')}đ để dùng mã này.`,
    });
  }

  res.json({
    voucher: { id: voucher.id, code: voucher.code, description: voucher.description },
    discount_amount: calculateDiscount(voucher, orderSubtotal),
  });
}));

export default router;
