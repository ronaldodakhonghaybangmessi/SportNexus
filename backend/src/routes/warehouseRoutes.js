import express from 'express';
import { Brand, Category, InventoryLog, Product, ProductVariant, User } from '../db/models.js';
import { nextId, runInTransaction } from '../db/database.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = express.Router();
router.use(authenticate, authorize('WAREHOUSE', 'ADMIN'));

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

router.get('/inventory', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.low_stock === '1' || req.query.low_stock === 'true') filter.stock_qty = { $lte: 5 };
  const variants = await ProductVariant.find(filter).lean();
  const productIds = [...new Set(variants.map((variant) => variant.product_id))];
  const [products, categories, brands] = await Promise.all([
    Product.find({ id: { $in: productIds } }).lean(),
    Category.find().lean(),
    Brand.find().lean(),
  ]);
  const productById = new Map(products.map((product) => [product.id, product]));
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const brandById = new Map(brands.map((brand) => [brand.id, brand]));
  const searchTerm = req.query.q && String(req.query.q).trim()
    ? new RegExp(escapeRegex(String(req.query.q).trim()), 'i')
    : null;

  const items = variants
    .filter((variant) => {
      const product = productById.get(variant.product_id);
      return product && (!searchTerm || searchTerm.test(variant.sku) ||
        searchTerm.test(variant.variant_name) || searchTerm.test(product.name));
    })
    .map((variant) => {
      const product = productById.get(variant.product_id);
      const category = categoryById.get(product.category_id);
      const brand = brandById.get(product.brand_id);
      return {
        variant_id: variant.id,
        sku: variant.sku,
        variant_name: variant.variant_name,
        color: variant.color,
        size_or_weight: variant.size_or_weight,
        stock_qty: variant.stock_qty,
        price_delta: variant.price_delta,
        is_active: variant.is_active,
        product_id: product.id,
        product_name: product.name,
        image_url: product.image_url,
        final_price: (product.sale_price ?? product.base_price) + variant.price_delta,
        category_name: category?.name,
        brand_name: brand?.name,
      };
    })
    .sort((a, b) => a.stock_qty - b.stock_qty || b.product_id - a.product_id);
  res.json({ items });
}));

router.post('/inventory/adjust', asyncHandler(async (req, res) => {
  const { variant_id, change_type = 'IMPORT', qty_change, note } = req.body || {};
  const variantId = Number(variant_id);
  const delta = Number(qty_change);
  if (!Number.isInteger(variantId) || variantId < 1 || !Number.isInteger(delta) || delta === 0) {
    return res.status(400).json({ error: 'Số lượng thay đổi phải là số nguyên khác 0.' });
  }
  if (!['IMPORT', 'ADJUST'].includes(change_type)) {
    return res.status(400).json({ error: 'Loại phiếu kho không hợp lệ (IMPORT hoặc ADJUST).' });
  }
  if (change_type === 'IMPORT' && delta < 0) {
    return res.status(400).json({ error: 'Phiếu nhập kho phải có số lượng dương.' });
  }

  const result = await runInTransaction(async (session) => {
    const variant = await ProductVariant.findOneAndUpdate(
      { id: variantId, stock_qty: { $gte: Math.max(0, -delta) } },
      { $inc: { stock_qty: delta } },
      { returnDocument: 'after', session }
    ).lean();
    if (!variant) {
      const existing = await ProductVariant.findOne({ id: variantId }).session(session).lean();
      if (!existing) fail(404, 'Không tìm thấy SKU biến thể.');
      fail(400, `Tồn kho không thể âm (Hiện tại: ${existing.stock_qty}).`);
    }

    const refId = `${change_type}-${Date.now().toString().slice(-6)}`;
    await InventoryLog.create([{
      id: await nextId('inventory_logs', session),
      variant_id: variant.id,
      change_type,
      qty_change: delta,
      stock_after: variant.stock_qty,
      reference_id: refId,
      note: note ? String(note).trim() : (change_type === 'IMPORT' ? 'Nhập hàng bổ sung vào kho' : 'Điều chỉnh kiểm kê kho'),
      performed_by: req.user.id,
    }], { session });
    return { variant_id: variant.id, sku: variant.sku, stock_after: variant.stock_qty };
  });

  res.json(result);
}));

router.get('/inventory/logs', asyncHandler(async (_req, res) => {
  const logs = await InventoryLog.find().sort({ id: -1 }).limit(100).lean();
  const variants = await ProductVariant.find({ id: { $in: logs.map((log) => log.variant_id) } }).lean();
  const products = await Product.find({ id: { $in: variants.map((variant) => variant.product_id) } })
    .select({ id: 1, name: 1 }).lean();
  const users = await User.find({ id: { $in: logs.map((log) => log.performed_by).filter(Number.isInteger) } })
    .select({ id: 1, full_name: 1 }).lean();
  const variantById = new Map(variants.map((variant) => [variant.id, variant]));
  const productById = new Map(products.map((product) => [product.id, product]));
  const userById = new Map(users.map((user) => [user.id, user]));

  res.json({
    logs: logs.map((log) => {
      const variant = variantById.get(log.variant_id);
      return {
        ...log,
        sku: variant?.sku,
        variant_name: variant?.variant_name,
        product_name: productById.get(variant?.product_id)?.name,
        actor_name: userById.get(log.performed_by)?.full_name ?? null,
      };
    }),
  });
}));

export default router;
