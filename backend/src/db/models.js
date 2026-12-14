import mongoose from 'mongoose';

const { Schema } = mongoose;
const numberId = { type: Number, required: true, unique: true, min: 1 };
const timestamp = { type: String, default: () => new Date().toISOString() };

function defineModel(name, collection, fields, indexes = []) {
  const schema = new Schema(fields, {
    collection,
    id: false,
    versionKey: false,
    strict: true,
    minimize: false,
  });
  for (const index of indexes) schema.index(...index);
  return mongoose.models[name] || mongoose.model(name, schema);
}

export const Role = defineModel('Role', 'roles', {
  id: numberId,
  code: { type: String, required: true, enum: ['CUSTOMER', 'STAFF', 'WAREHOUSE', 'ADMIN'], unique: true },
  name: { type: String, required: true },
  description: String,
});

export const User = defineModel('User', 'users', {
  id: numberId,
  role_id: { type: Number, required: true },
  full_name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true },
  phone: { type: String, default: null },
  password_hash: { type: String, required: true },
  address: { type: String, default: null },
  avatar_url: { type: String, default: null },
  is_active: { type: Number, default: 1, min: 0, max: 1 },
  created_at: timestamp,
  updated_at: timestamp,
});

export const Category = defineModel('Category', 'categories', {
  id: numberId,
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: String,
  image_url: String,
  sort_order: { type: Number, default: 0 },
});

export const Brand = defineModel('Brand', 'brands', {
  id: numberId,
  name: { type: String, required: true, unique: true },
  slug: { type: String, required: true, unique: true },
  country: String,
  description: String,
  logo_url: String,
});

export const Product = defineModel('Product', 'products', {
  id: numberId,
  category_id: { type: Number, required: true },
  brand_id: { type: Number, required: true },
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  sku_prefix: { type: String, required: true, unique: true },
  base_price: { type: Number, required: true, min: 0 },
  sale_price: { type: Number, default: null, min: 0 },
  short_desc: { type: String, default: null },
  description: { type: String, default: null },
  image_url: { type: String, required: true },
  gallery_json: { type: String, default: '[]' },
  is_featured: { type: Number, default: 0, min: 0, max: 1 },
  is_active: { type: Number, default: 1, min: 0, max: 1 },
  rating_avg: { type: Number, default: 5 },
  review_count: { type: Number, default: 0, min: 0 },
  created_at: timestamp,
  updated_at: timestamp,
}, [
  [{ category_id: 1 }],
  [{ brand_id: 1 }],
]);

export const RacketSpec = defineModel('RacketSpec', 'racket_specs', {
  product_id: { type: Number, required: true, unique: true },
  play_style: { type: String, required: true, enum: ['Tấn công', 'Công thủ toàn diện', 'Phản tạt / Thủ'] },
  balance_point: { type: String, required: true, enum: ['Nặng đầu', 'Cân bằng', 'Nhẹ đầu'] },
  shaft_stiffness: { type: String, required: true, enum: ['Cứng', 'Trung bình', 'Dẻo'] },
  weight_class: { type: String, required: true },
  max_tension: { type: String, required: true },
  frame_material: { type: String, required: true },
  shaft_material: { type: String, required: true },
  length_mm: { type: Number, default: 675 },
});

export const ProductVariant = defineModel('ProductVariant', 'product_variants', {
  id: numberId,
  product_id: { type: Number, required: true },
  sku: { type: String, required: true, unique: true },
  variant_name: { type: String, required: true },
  color: { type: String, default: null },
  size_or_weight: { type: String, default: null },
  price_delta: { type: Number, default: 0 },
  stock_qty: { type: Number, default: 0, min: 0 },
  is_active: { type: Number, default: 1, min: 0, max: 1 },
}, [[{ product_id: 1 }]]);

export const StringingOption = defineModel('StringingOption', 'stringing_options', {
  id: numberId,
  name: { type: String, required: true },
  brand_name: { type: String, required: true },
  gauge: { type: String, required: true },
  feel: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  is_active: { type: Number, default: 1, min: 0, max: 1 },
});

export const Voucher = defineModel('Voucher', 'vouchers', {
  id: numberId,
  code: { type: String, required: true, uppercase: true, trim: true, unique: true },
  description: { type: String, required: true },
  discount_type: { type: String, required: true, enum: ['PERCENT', 'FIXED'] },
  discount_value: { type: Number, required: true, min: 1 },
  max_discount: { type: Number, default: null },
  min_order_value: { type: Number, default: 0 },
  usage_limit: { type: Number, default: 100 },
  used_count: { type: Number, default: 0 },
  expires_at: { type: String, required: true },
  is_active: { type: Number, default: 1, min: 0, max: 1 },
});

export const Cart = defineModel('Cart', 'carts', {
  id: numberId,
  user_id: { type: Number, required: true, unique: true },
  updated_at: timestamp,
});

export const CartItem = defineModel('CartItem', 'cart_items', {
  id: numberId,
  cart_id: { type: Number, required: true },
  variant_id: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
  stringing_option_id: { type: Number, default: null },
  string_tension_kg: { type: Number, default: null },
  string_pattern: { type: String, default: null, enum: [null, '2 nút', '4 nút'] },
  created_at: timestamp,
}, [
  [{ cart_id: 1, variant_id: 1 }],
]);

export const Order = defineModel('Order', 'orders', {
  id: numberId,
  order_code: { type: String, required: true, unique: true },
  user_id: { type: Number, required: true },
  voucher_id: { type: Number, default: null },
  receiver_name: { type: String, required: true },
  receiver_phone: { type: String, required: true },
  shipping_address: { type: String, required: true },
  payment_method: { type: String, required: true, enum: ['COD', 'BANK_TRANSFER', 'VNPAY_MOCK'] },
  payment_status: { type: String, default: 'UNPAID', enum: ['UNPAID', 'PAID', 'REFUNDED'] },
  status: { type: String, default: 'PENDING', enum: ['PENDING', 'CONFIRMED', 'PACKING', 'SHIPPING', 'COMPLETED', 'CANCELLED'] },
  subtotal: { type: Number, required: true, min: 0 },
  discount_amount: { type: Number, default: 0, min: 0 },
  shipping_fee: { type: Number, default: 0, min: 0 },
  total_amount: { type: Number, required: true, min: 0 },
  customer_note: { type: String, default: null },
  staff_note: { type: String, default: null },
  created_at: timestamp,
  updated_at: timestamp,
}, [
  [{ user_id: 1, id: -1 }],
  [{ status: 1 }],
]);

export const OrderItem = defineModel('OrderItem', 'order_items', {
  id: numberId,
  order_id: { type: Number, required: true },
  product_id: { type: Number, required: true },
  variant_id: { type: Number, required: true },
  product_name: { type: String, required: true },
  variant_name: { type: String, required: true },
  sku: { type: String, required: true },
  unit_price: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1 },
  stringing_name: { type: String, default: null },
  stringing_price: { type: Number, default: 0 },
  string_tension_kg: { type: Number, default: null },
  string_pattern: { type: String, default: null },
  line_total: { type: Number, required: true, min: 0 },
}, [[{ order_id: 1, id: 1 }]]);

export const OrderStatusLog = defineModel('OrderStatusLog', 'order_status_logs', {
  id: numberId,
  order_id: { type: Number, required: true },
  old_status: { type: String, default: null },
  new_status: { type: String, required: true },
  changed_by: { type: Number, default: null },
  note: { type: String, default: null },
  created_at: timestamp,
}, [[{ order_id: 1, id: 1 }]]);

export const InventoryLog = defineModel('InventoryLog', 'inventory_logs', {
  id: numberId,
  variant_id: { type: Number, required: true },
  change_type: { type: String, required: true, enum: ['IMPORT', 'EXPORT_ORDER', 'RETURN_CANCEL', 'ADJUST'] },
  qty_change: { type: Number, required: true },
  stock_after: { type: Number, required: true, min: 0 },
  reference_id: { type: String, default: null },
  note: { type: String, default: null },
  performed_by: { type: Number, default: null },
  created_at: timestamp,
}, [[{ variant_id: 1, id: -1 }]]);

export const Review = defineModel('Review', 'reviews', {
  id: numberId,
  product_id: { type: Number, required: true },
  user_id: { type: Number, required: true },
  order_id: { type: Number, default: null },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
  created_at: timestamp,
}, [
  [{ product_id: 1, created_at: -1 }],
  [{ product_id: 1, user_id: 1, order_id: 1 }, { unique: true, partialFilterExpression: { order_id: { $type: 'number' } } }],
]);

export const Counter = defineModel('Counter', 'counters', {
  name: { type: String, required: true, unique: true },
  sequence: { type: Number, required: true, min: 0 },
});
