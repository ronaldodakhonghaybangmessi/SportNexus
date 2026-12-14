import express from 'express';
import {
  Brand,
  Category,
  Order,
  OrderItem,
  Product,
  ProductVariant,
  RacketSpec,
  Role,
  User,
  Voucher,
} from '../db/models.js';
import { nextId, runInTransaction } from '../db/database.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = express.Router();
router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', asyncHandler(async (_req, res) => {
  const [orders, roles, activeVariants] = await Promise.all([
    Order.find().lean(),
    Role.find().lean(),
    ProductVariant.find({ is_active: 1 }).select({ stock_qty: 1 }).lean(),
  ]);
  const completedOrders = orders.filter((order) => order.status === 'COMPLETED');
  const validOrders = orders.filter((order) => order.status !== 'CANCELLED');
  const roleCustomer = roles.find((role) => role.code === 'CUSTOMER');
  const [totalCustomers, items, orderStatuses] = await Promise.all([
    roleCustomer ? User.countDocuments({ role_id: roleCustomer.id }) : 0,
    OrderItem.find().lean(),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  const orderById = new Map(orders.map((order) => [order.id, order]));
  const revenueByDay = new Map();
  for (const order of validOrders) {
    const date = String(order.created_at).slice(0, 10);
    const current = revenueByDay.get(date) || { date, revenue: 0, order_count: 0 };
    current.revenue += order.total_amount;
    current.order_count += 1;
    revenueByDay.set(date, current);
  }
  const productTotals = new Map();
  for (const item of items) {
    const order = orderById.get(item.order_id);
    if (!order || order.status === 'CANCELLED') continue;
    const current = productTotals.get(item.product_id) || {
      product_id: item.product_id,
      product_name: item.product_name,
      units_sold: 0,
      revenue: 0,
    };
    current.units_sold += item.quantity;
    current.revenue += item.line_total;
    productTotals.set(item.product_id, current);
  }

  res.json({
    kpis: {
      total_revenue: validOrders.reduce((sum, order) => sum + order.total_amount, 0),
      completed_revenue: completedOrders.reduce((sum, order) => sum + order.total_amount, 0),
      total_orders: orders.length,
      pending_orders: orders.filter((order) => order.status === 'PENDING').length,
      processing_orders: orders.filter((order) => ['CONFIRMED', 'PACKING', 'SHIPPING'].includes(order.status)).length,
      completed_orders: completedOrders.length,
      total_customers: totalCustomers,
      low_stock_count: activeVariants.filter((variant) => variant.stock_qty <= 5).length,
    },
    revenue_by_date: [...revenueByDay.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 14),
    orders_by_status: orderStatuses.map((status) => ({ status: status._id, count: status.count })),
    top_products: [...productTotals.values()]
      .sort((a, b) => b.units_sold - a.units_sold || b.revenue - a.revenue)
      .slice(0, 5),
  });
}));

router.get('/users', asyncHandler(async (_req, res) => {
  const [users, roles] = await Promise.all([User.find().sort({ id: 1 }).lean(), Role.find().lean()]);
  const roleById = new Map(roles.map((role) => [role.id, role]));
  res.json({
    users: users.map((user) => {
      const role = roleById.get(user.role_id);
      return {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        is_active: user.is_active,
        created_at: user.created_at,
        role: role?.code,
        role_name: role?.name,
      };
    }),
  });
}));

router.patch('/users/:id', asyncHandler(async (req, res) => {
  const targetId = Number(req.params.id);
  const { role, is_active } = req.body || {};
  if (!Number.isInteger(targetId) || targetId < 1) {
    return res.status(400).json({ error: 'ID người dùng không hợp lệ.' });
  }
  if (targetId === req.user.id && (is_active === false || is_active === 0 || (role && role !== 'ADMIN'))) {
    return res.status(400).json({ error: 'Không thể tự khóa hoặc hạ quyền tài khoản Admin đang đăng nhập.' });
  }
  if (is_active !== undefined && ![0, 1, false, true].includes(is_active)) {
    return res.status(400).json({ error: 'Trạng thái tài khoản không hợp lệ.' });
  }

  const target = await User.findOne({ id: targetId }).lean();
  if (!target) return res.status(404).json({ error: 'Người dùng không tồn tại.' });
  const update = {};
  if (role) {
    const roleRow = await Role.findOne({ code: role }).lean();
    if (!roleRow) return res.status(400).json({ error: 'Vai trò không hợp lệ.' });
    update.role_id = roleRow.id;
  }
  if (is_active !== undefined) update.is_active = is_active ? 1 : 0;
  if (Object.keys(update).length) {
    update.updated_at = new Date().toISOString();
    await User.updateOne({ id: targetId }, { $set: update });
  }

  const [updated, roles] = await Promise.all([User.findOne({ id: targetId }).lean(), Role.find().lean()]);
  const updatedRole = roles.find((item) => item.id === updated.role_id);
  res.json({
    user: {
      id: updated.id,
      full_name: updated.full_name,
      email: updated.email,
      phone: updated.phone,
      address: updated.address,
      is_active: updated.is_active,
      created_at: updated.created_at,
      role: updatedRole?.code,
      role_name: updatedRole?.name,
    },
  });
}));

router.get('/products', asyncHandler(async (_req, res) => {
  const [products, categories, brands, variants] = await Promise.all([
    Product.find().sort({ id: -1 }).lean(),
    Category.find().lean(),
    Brand.find().lean(),
    ProductVariant.find().lean(),
  ]);
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const brandById = new Map(brands.map((brand) => [brand.id, brand]));
  const variantsByProduct = new Map();
  for (const variant of variants) {
    const summary = variantsByProduct.get(variant.product_id) || { total_stock: 0, variant_count: 0 };
    summary.total_stock += variant.stock_qty;
    summary.variant_count += 1;
    variantsByProduct.set(variant.product_id, summary);
  }

  res.json({
    products: products.map((product) => ({
      ...product,
      category_name: categoryById.get(product.category_id)?.name,
      category_slug: categoryById.get(product.category_id)?.slug,
      brand_name: brandById.get(product.brand_id)?.name,
      ...(variantsByProduct.get(product.id) || { total_stock: 0, variant_count: 0 }),
    })),
  });
}));

router.post('/products', asyncHandler(async (req, res) => {
  const {
    category_id,
    brand_id,
    name,
    sku_prefix,
    base_price,
    sale_price,
    short_desc,
    description,
    image_url = '/images/racket-pro-1.jpg',
    is_featured = 0,
    racket_spec,
    variants = [],
  } = req.body || {};
  const categoryId = Number(category_id);
  const brandId = Number(brand_id);
  const basePrice = Number(base_price);
  if (!Number.isInteger(categoryId) || !Number.isInteger(brandId) || !name || !sku_prefix ||
      !Number.isFinite(basePrice) || basePrice < 0) {
    return res.status(400).json({ error: 'Vui lòng nhập danh mục, thương hiệu, tên, mã SKU và giá bán hợp lệ.' });
  }
  if (!Array.isArray(variants) || variants.length === 0) {
    return res.status(400).json({ error: 'Sản phẩm cần có ít nhất 1 biến thể (SKU & Tồn kho).' });
  }
  if (!(await Category.exists({ id: categoryId })) || !(await Brand.exists({ id: brandId }))) {
    return res.status(400).json({ error: 'Danh mục hoặc thương hiệu không hợp lệ.' });
  }

  const baseSlug = String(name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const product = await runInTransaction(async (session) => {
    const productId = await nextId('products', session);
    const created = new Product({
      id: productId,
      category_id: categoryId,
      brand_id: brandId,
      name: String(name).trim(),
      slug: `${baseSlug}-${productId}`,
      sku_prefix: String(sku_prefix).trim().toUpperCase(),
      base_price: basePrice,
      sale_price: sale_price === null || sale_price === '' || sale_price === undefined ? null : Number(sale_price),
      short_desc: short_desc || '',
      description: description || '',
      image_url: image_url || '/images/racket-pro-1.jpg',
      is_featured: is_featured ? 1 : 0,
    });
    await created.save({ session });

    if (racket_spec && racket_spec.play_style) {
      await RacketSpec.create([{
        product_id: productId,
        play_style: racket_spec.play_style,
        balance_point: racket_spec.balance_point || 'Cân bằng',
        shaft_stiffness: racket_spec.shaft_stiffness || 'Trung bình',
        weight_class: racket_spec.weight_class || '4U',
        max_tension: racket_spec.max_tension || '30 lbs',
        frame_material: racket_spec.frame_material || 'High Modulus Carbon',
        shaft_material: racket_spec.shaft_material || 'Nano Carbon',
        length_mm: Number(racket_spec.length_mm || 675),
      }], { session });
    }

    for (const variant of variants) {
      const stock = Math.max(0, Number(variant.stock_qty || 0));
      const variantId = await nextId('product_variants', session);
      const createdVariant = new ProductVariant({
        id: variantId,
        product_id: productId,
        sku: String(variant.sku || '').trim().toUpperCase(),
        variant_name: String(variant.variant_name || '').trim(),
        color: variant.color || '',
        size_or_weight: variant.size_or_weight || '',
        price_delta: Number(variant.price_delta || 0),
        stock_qty: stock,
      });
      await createdVariant.save({ session });
      if (stock > 0) {
        await InventoryLog.create([{
          id: await nextId('inventory_logs', session),
          variant_id: variantId,
          change_type: 'IMPORT',
          qty_change: stock,
          stock_after: stock,
          reference_id: 'NEW-PROD',
          note: 'Nhập kho sản phẩm mới',
          performed_by: req.user.id,
        }], { session });
      }
    }
    return created.toObject();
  });

  res.status(201).json({ product });
}));

router.patch('/products/:id', asyncHandler(async (req, res) => {
  const productId = Number(req.params.id);
  const { is_active, is_featured, base_price, sale_price, name } = req.body || {};
  const existing = await Product.findOne({ id: productId }).lean();
  if (!existing) return res.status(404).json({ error: 'Sản phẩm không tồn tại.' });

  const update = { updated_at: new Date().toISOString() };
  if (name !== undefined) update.name = String(name).trim();
  if (base_price !== undefined) {
    const value = Number(base_price);
    if (!Number.isFinite(value) || value < 0) return res.status(400).json({ error: 'Giá bán không hợp lệ.' });
    update.base_price = value;
  }
  if (sale_price !== undefined) {
    const value = sale_price === null || sale_price === '' ? null : Number(sale_price);
    if (value !== null && (!Number.isFinite(value) || value < 0)) {
      return res.status(400).json({ error: 'Giá khuyến mãi không hợp lệ.' });
    }
    update.sale_price = value;
  }
  if (is_featured !== undefined) update.is_featured = is_featured ? 1 : 0;
  if (is_active !== undefined) update.is_active = is_active ? 1 : 0;
  await Product.updateOne({ id: productId }, { $set: update }, { runValidators: true });
  res.json({ product: await Product.findOne({ id: productId }).lean() });
}));

router.get('/vouchers', asyncHandler(async (_req, res) => {
  res.json({ vouchers: await Voucher.find().sort({ id: -1 }).lean() });
}));

router.post('/vouchers', asyncHandler(async (req, res) => {
  const {
    code,
    description,
    discount_type,
    discount_value,
    max_discount,
    min_order_value = 0,
    usage_limit = 100,
    expires_at,
  } = req.body || {};
  const discountValue = Number(discount_value);
  if (!code || !description || !discount_type || !Number.isFinite(discountValue) || discountValue <= 0 || !expires_at) {
    return res.status(400).json({ error: 'Thiếu thông tin tạo mã giảm giá.' });
  }
  if (!['PERCENT', 'FIXED'].includes(discount_type)) {
    return res.status(400).json({ error: 'Loại giảm giá không hợp lệ.' });
  }

  try {
    const voucher = await Voucher.create({
      id: await nextId('vouchers'),
      code: String(code).trim().toUpperCase(),
      description: String(description).trim(),
      discount_type,
      discount_value: discountValue,
      max_discount: max_discount ? Number(max_discount) : null,
      min_order_value: Number(min_order_value),
      usage_limit: Number(usage_limit),
      expires_at,
    });
    res.status(201).json({ voucher: voucher.toObject() });
  } catch (err) {
    if (err?.code === 11000) return res.status(409).json({ error: 'Mã giảm giá này đã tồn tại.' });
    throw err;
  }
}));

router.patch('/vouchers/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { is_active } = req.body || {};
  if (![0, 1, false, true].includes(is_active)) {
    return res.status(400).json({ error: 'Trạng thái mã giảm giá không hợp lệ.' });
  }
  const voucher = await Voucher.findOneAndUpdate(
    { id },
    { $set: { is_active: is_active ? 1 : 0 } },
    { returnDocument: 'after', runValidators: true }
  ).lean();
  if (!voucher) return res.status(404).json({ error: 'Không tìm thấy mã giảm giá.' });
  res.json({ voucher });
}));

export default router;
