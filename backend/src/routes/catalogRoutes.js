import express from 'express';
import {
  Brand,
  Category,
  Order,
  OrderItem,
  Product,
  ProductVariant,
  RacketSpec,
  Review,
  StringingOption,
  User,
} from '../db/models.js';
import { nextId, runInTransaction } from '../db/database.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = express.Router();

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function hydrateProducts(products, includeRacketFilters = false) {
  if (products.length === 0) return [];
  const ids = products.map((product) => product.id);
  const [categories, brands, specs, variants] = await Promise.all([
    Category.find({ id: { $in: products.map((product) => product.category_id) } }).lean(),
    Brand.find({ id: { $in: products.map((product) => product.brand_id) } }).lean(),
    includeRacketFilters ? RacketSpec.find({ product_id: { $in: ids } }).lean() : [],
    ProductVariant.find({ product_id: { $in: ids }, is_active: 1 }).lean(),
  ]);
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const brandById = new Map(brands.map((brand) => [brand.id, brand]));
  const specByProduct = new Map(specs.map((spec) => [spec.product_id, spec]));
  const stockByProduct = new Map();
  for (const variant of variants) {
    stockByProduct.set(variant.product_id, (stockByProduct.get(variant.product_id) || 0) + variant.stock_qty);
  }

  return products.map((product) => {
    const category = categoryById.get(product.category_id);
    const brand = brandById.get(product.brand_id);
    return {
      ...product,
      category_name: category?.name,
      category_slug: category?.slug,
      brand_name: brand?.name,
      brand_slug: brand?.slug,
      brand_country: brand?.country,
      ...(includeRacketFilters && specByProduct.has(product.id)
        ? Object.fromEntries(
          ['play_style', 'balance_point', 'shaft_stiffness', 'weight_class', 'max_tension']
            .map((field) => [field, specByProduct.get(product.id)[field]])
        )
        : {}),
      total_stock: stockByProduct.get(product.id) || 0,
    };
  });
}

router.get('/meta', asyncHandler(async (_req, res) => {
  const [categories, brands, stringingOptions] = await Promise.all([
    Category.find().sort({ sort_order: 1 }).lean(),
    Brand.find().sort({ name: 1 }).lean(),
    StringingOption.find({ is_active: 1 }).sort({ price: 1 }).lean(),
  ]);
  const [categoryCounts, brandCounts] = await Promise.all([
    Product.aggregate([
      { $match: { is_active: 1 } },
      { $group: { _id: '$category_id', count: { $sum: 1 } } },
    ]),
    Product.aggregate([
      { $match: { is_active: 1 } },
      { $group: { _id: '$brand_id', count: { $sum: 1 } } },
    ]),
  ]);
  const categoryCountById = new Map(categoryCounts.map((entry) => [entry._id, entry.count]));
  const brandCountById = new Map(brandCounts.map((entry) => [entry._id, entry.count]));

  res.json({
    categories: categories.map((category) => ({ ...category, product_count: categoryCountById.get(category.id) || 0 })),
    brands: brands.map((brand) => ({ ...brand, product_count: brandCountById.get(brand.id) || 0 })),
    stringing_options: stringingOptions,
    racket_filters: {
      play_styles: ['Tấn công', 'Công thủ toàn diện', 'Phản tạt / Thủ'],
      balance_points: ['Nặng đầu', 'Cân bằng', 'Nhẹ đầu'],
      shaft_stiffnesses: ['Cứng', 'Trung bình', 'Dẻo'],
    },
  });
}));

router.get('/products', asyncHandler(async (req, res) => {
  const {
    category,
    brand,
    q,
    play_style,
    balance_point,
    shaft_stiffness,
    min_price,
    max_price,
    featured,
    sort = 'newest',
  } = req.query;

  const filter = { is_active: 1 };
  if (category && category !== 'all') {
    const match = await Category.findOne({ slug: category }).select({ id: 1 }).lean();
    if (!match) return res.json({ products: [] });
    filter.category_id = match.id;
  }
  if (brand && brand !== 'all') {
    const match = await Brand.findOne({ slug: brand }).select({ id: 1 }).lean();
    if (!match) return res.json({ products: [] });
    filter.brand_id = match.id;
  }
  if (q && String(q).trim()) {
    const term = new RegExp(escapeRegex(String(q).trim()), 'i');
    const [brandMatches, productMatches] = await Promise.all([
      Brand.find({ name: term }).select({ id: 1 }).lean(),
      Product.find({
        $or: [{ name: term }, { short_desc: term }, { sku_prefix: term }],
      }).select({ id: 1 }).lean(),
    ]);
    filter.$or = [
      { name: term },
      { short_desc: term },
      { sku_prefix: term },
      { brand_id: { $in: brandMatches.map((item) => item.id) } },
      { id: { $in: productMatches.map((item) => item.id) } },
    ];
  }
  if (featured === '1' || featured === 'true') filter.is_featured = 1;
  if (min_price !== undefined && min_price !== '') {
    const value = Number(min_price);
    if (Number.isFinite(value)) filter.$expr = { $gte: [{ $ifNull: ['$sale_price', '$base_price'] }, value] };
  }
  if (max_price !== undefined && max_price !== '') {
    const value = Number(max_price);
    if (Number.isFinite(value)) {
      const current = filter.$expr;
      filter.$expr = current
        ? { $and: [current, { $lte: [{ $ifNull: ['$sale_price', '$base_price'] }, value] }] }
        : { $lte: [{ $ifNull: ['$sale_price', '$base_price'] }, value] };
    }
  }
  if (play_style || balance_point || shaft_stiffness) {
    const specFilter = {};
    if (play_style) specFilter.play_style = play_style;
    if (balance_point) specFilter.balance_point = balance_point;
    if (shaft_stiffness) specFilter.shaft_stiffness = shaft_stiffness;
    const specRows = await RacketSpec.find(specFilter).select({ product_id: 1 }).lean();
    filter.id = { $in: specRows.map((spec) => spec.product_id) };
  }

  const products = await hydrateProducts(await Product.find(filter).lean(), true);
  if (sort === 'price_asc') products.sort((a, b) => (a.sale_price ?? a.base_price) - (b.sale_price ?? b.base_price));
  else if (sort === 'price_desc') products.sort((a, b) => (b.sale_price ?? b.base_price) - (a.sale_price ?? a.base_price));
  else if (sort === 'rating') products.sort((a, b) => b.rating_avg - a.rating_avg || b.review_count - a.review_count);
  else products.sort((a, b) => b.is_featured - a.is_featured || b.id - a.id);

  res.json({ products });
}));

router.get('/products/:slugOrId', asyncHandler(async (req, res) => {
  const { slugOrId } = req.params;
  const filter = /^\d+$/.test(slugOrId) ? { id: Number(slugOrId) } : { slug: slugOrId };
  const product = await Product.findOne({ ...filter, is_active: 1 }).lean();
  if (!product) return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });

  const [category, brand, racketSpec, variants, reviews, relatedProducts] = await Promise.all([
    Category.findOne({ id: product.category_id }).lean(),
    Brand.findOne({ id: product.brand_id }).lean(),
    RacketSpec.findOne({ product_id: product.id }).lean(),
    ProductVariant.find({ product_id: product.id, is_active: 1 }).sort({ id: 1 }).lean(),
    Review.find({ product_id: product.id }).sort({ created_at: -1 }).lean(),
    Product.find({ category_id: product.category_id, id: { $ne: product.id }, is_active: 1 }).limit(4).lean(),
  ]);
  const reviewUsers = await User.find({ id: { $in: reviews.map((review) => review.user_id) } })
    .select({ id: 1, full_name: 1 }).lean();
  const authorById = new Map(reviewUsers.map((user) => [user.id, user.full_name]));
  const related = await hydrateProducts(relatedProducts);

  res.json({
    product: {
      ...product,
      category_name: category?.name,
      category_slug: category?.slug,
      brand_name: brand?.name,
      brand_slug: brand?.slug,
      brand_country: brand?.country,
      racket_spec: racketSpec,
      variants,
      reviews: reviews.map((review) => ({ ...review, author_name: authorById.get(review.user_id) || 'Người dùng' })),
    },
    related,
  });
}));

router.post('/products/:id/reviews', authenticate, asyncHandler(async (req, res) => {
  const productId = Number(req.params.id);
  const { rating, comment } = req.body || {};
  const numRating = Number(rating);
  if (!Number.isInteger(productId) || !Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
    return res.status(400).json({ error: 'Điểm đánh giá phải từ 1 đến 5 sao.' });
  }
  if (!comment || String(comment).trim().length < 5) {
    return res.status(400).json({ error: 'Nội dung đánh giá phải có ít nhất 5 ký tự.' });
  }

  const product = await Product.findOne({ id: productId, is_active: 1 }).lean();
  if (!product) return res.status(404).json({ error: 'Sản phẩm không tồn tại.' });

  const completedOrders = await Order.find({ user_id: req.user.id, status: 'COMPLETED' }).sort({ id: -1 }).select({ id: 1 }).lean();
  const completedOrderIds = completedOrders.map((order) => order.id);
  const purchasedOrder = completedOrderIds.length
    ? await OrderItem.findOne({ order_id: { $in: completedOrderIds }, product_id: productId }).sort({ order_id: -1 }).lean()
    : null;
  if (!purchasedOrder && req.user.role === 'CUSTOMER') {
    return res.status(400).json({
      error: 'Bạn chỉ có thể đánh giá sau khi đơn hàng chứa sản phẩm này đã Giao thành công.',
    });
  }

  try {
    const review = await runInTransaction(async (session) => {
      const inserted = await Review.create([{
        id: await nextId('reviews', session),
        product_id: productId,
        user_id: req.user.id,
        order_id: purchasedOrder?.order_id ?? null,
        rating: numRating,
        comment: String(comment).trim(),
      }], { session });
      const stats = await Review.aggregate([
        { $match: { product_id: productId } },
        { $group: { _id: null, count: { $sum: 1 }, average: { $avg: '$rating' } } },
      ]).session(session);
      await Product.updateOne(
        { id: productId },
        { $set: { rating_avg: Number((stats[0]?.average || 5).toFixed(2)), review_count: stats[0]?.count || 0 } },
        { session }
      );
      return { ...inserted[0].toObject(), author_name: req.user.full_name };
    });
    res.status(201).json({ review });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Bạn đã đánh giá sản phẩm này cho đơn hàng đó rồi.' });
    }
    throw err;
  }
}));

export default router;
