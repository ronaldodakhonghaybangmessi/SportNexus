-- ============================================================================
-- SportNexus E-Commerce Database Schema (SQLite 3 - 3NF Normalized)
-- Project: Hệ thống Quản lý & Bán hàng Thiết bị Cầu lông - Thể thao SportNexus
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Roles (Vai trò người dùng)
CREATE TABLE IF NOT EXISTS roles (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    code        TEXT NOT NULL UNIQUE CHECK (code IN ('CUSTOMER', 'STAFF', 'WAREHOUSE', 'ADMIN')),
    name        TEXT NOT NULL,
    description TEXT
);

-- 2. Users (Người dùng)
CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    role_id       INTEGER NOT NULL REFERENCES roles(id),
    full_name     TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    phone         TEXT,
    password_hash TEXT NOT NULL,
    address       TEXT,
    avatar_url    TEXT,
    is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 3. Categories (Danh mục sản phẩm)
CREATE TABLE IF NOT EXISTS categories (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    slug        TEXT NOT NULL UNIQUE,
    description TEXT,
    image_url   TEXT,
    sort_order  INTEGER NOT NULL DEFAULT 0
);

-- 4. Brands (Thương hiệu)
CREATE TABLE IF NOT EXISTS brands (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL UNIQUE,
    slug        TEXT NOT NULL UNIQUE,
    country     TEXT,
    description TEXT,
    logo_url    TEXT
);

-- 5. Products (Sản phẩm chính)
CREATE TABLE IF NOT EXISTS products (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id    INTEGER NOT NULL REFERENCES categories(id),
    brand_id       INTEGER NOT NULL REFERENCES brands(id),
    name           TEXT NOT NULL,
    slug           TEXT NOT NULL UNIQUE,
    sku_prefix     TEXT NOT NULL UNIQUE,
    base_price     INTEGER NOT NULL CHECK (base_price >= 0),
    sale_price     INTEGER CHECK (sale_price IS NULL OR sale_price >= 0),
    short_desc     TEXT,
    description    TEXT,
    image_url      TEXT NOT NULL,
    gallery_json   TEXT DEFAULT '[]',
    is_featured    INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
    is_active      INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    rating_avg     REAL NOT NULL DEFAULT 5.0,
    review_count   INTEGER NOT NULL DEFAULT 0,
    created_at     TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at     TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 6. Racket Technical Specs (Thông số kỹ thuật chuyên sâu cho Vợt cầu lông)
CREATE TABLE IF NOT EXISTS racket_specs (
    product_id     INTEGER PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    play_style     TEXT NOT NULL CHECK (play_style IN ('Tấn công', 'Công thủ toàn diện', 'Phản tạt / Thủ')),
    balance_point  TEXT NOT NULL CHECK (balance_point IN ('Nặng đầu', 'Cân bằng', 'Nhẹ đầu')),
    shaft_stiffness TEXT NOT NULL CHECK (shaft_stiffness IN ('Cứng', 'Trung bình', 'Dẻo')),
    weight_class   TEXT NOT NULL, -- VD: '3U / 4U', '4U / 5U'
    max_tension    TEXT NOT NULL, -- VD: '30 lbs (13.5 kg)'
    frame_material TEXT NOT NULL,
    shaft_material TEXT NOT NULL,
    length_mm      INTEGER NOT NULL DEFAULT 675
);

-- 7. Product Variants / SKUs (Biến thể sản phẩm: Trọng lượng/Màu/Size & Tồn kho)
CREATE TABLE IF NOT EXISTS product_variants (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id     INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku            TEXT NOT NULL UNIQUE,
    variant_name   TEXT NOT NULL, -- VD: '4U-G5 / Đen Neon', 'Size 41 / Trắng Xanh'
    color          TEXT,
    size_or_weight TEXT,
    price_delta    INTEGER NOT NULL DEFAULT 0,
    stock_qty      INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
    is_active      INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

-- 8. Stringing Options (Dịch vụ & loại cước đan vợt)
CREATE TABLE IF NOT EXISTS stringing_options (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    brand_name  TEXT NOT NULL,
    gauge       TEXT NOT NULL, -- VD: '0.65mm'
    feel        TEXT NOT NULL, -- VD: 'Nổ to, trợ lực', 'Bền bỉ, kiểm soát'
    price       INTEGER NOT NULL CHECK (price >= 0),
    is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

-- 9. Vouchers (Mã giảm giá)
CREATE TABLE IF NOT EXISTS vouchers (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    code            TEXT NOT NULL UNIQUE,
    description     TEXT NOT NULL,
    discount_type   TEXT NOT NULL CHECK (discount_type IN ('PERCENT', 'FIXED')),
    discount_value  INTEGER NOT NULL CHECK (discount_value > 0),
    max_discount    INTEGER,
    min_order_value INTEGER NOT NULL DEFAULT 0,
    usage_limit     INTEGER NOT NULL DEFAULT 100,
    used_count      INTEGER NOT NULL DEFAULT 0,
    expires_at      TEXT NOT NULL,
    is_active       INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

-- 10. Carts & Cart Items (Giỏ hàng lưu DB)
CREATE TABLE IF NOT EXISTS carts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    updated_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS cart_items (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    cart_id             INTEGER NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    variant_id          INTEGER NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    quantity            INTEGER NOT NULL CHECK (quantity > 0),
    stringing_option_id INTEGER REFERENCES stringing_options(id),
    string_tension_kg   REAL,
    string_pattern      TEXT CHECK (string_pattern IS NULL OR string_pattern IN ('2 nút', '4 nút')),
    created_at          TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 11. Orders & Order Items (Đơn hàng & Chi tiết đơn hàng)
CREATE TABLE IF NOT EXISTS orders (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code       TEXT NOT NULL UNIQUE,
    user_id          INTEGER NOT NULL REFERENCES users(id),
    voucher_id       INTEGER REFERENCES vouchers(id),
    receiver_name    TEXT NOT NULL,
    receiver_phone   TEXT NOT NULL,
    shipping_address TEXT NOT NULL,
    payment_method   TEXT NOT NULL CHECK (payment_method IN ('COD', 'BANK_TRANSFER', 'VNPAY_MOCK')),
    payment_status   TEXT NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PAID', 'REFUNDED')),
    status           TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'PACKING', 'SHIPPING', 'COMPLETED', 'CANCELLED')),
    subtotal         INTEGER NOT NULL CHECK (subtotal >= 0),
    discount_amount  INTEGER NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    shipping_fee     INTEGER NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
    total_amount     INTEGER NOT NULL CHECK (total_amount >= 0),
    customer_note    TEXT,
    staff_note       TEXT,
    created_at       TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at       TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS order_items (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id             INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id           INTEGER NOT NULL REFERENCES products(id),
    variant_id           INTEGER NOT NULL REFERENCES product_variants(id),
    product_name         TEXT NOT NULL,
    variant_name         TEXT NOT NULL,
    sku                  TEXT NOT NULL,
    unit_price           INTEGER NOT NULL CHECK (unit_price >= 0),
    quantity             INTEGER NOT NULL CHECK (quantity > 0),
    stringing_name       TEXT,
    stringing_price      INTEGER NOT NULL DEFAULT 0,
    string_tension_kg    REAL,
    string_pattern       TEXT,
    line_total           INTEGER NOT NULL CHECK (line_total >= 0)
);

-- 12. Order Status Logs (Lịch sử trạng thái đơn hàng - Audit Trail)
CREATE TABLE IF NOT EXISTS order_status_logs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id    INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    old_status  TEXT,
    new_status  TEXT NOT NULL,
    changed_by  INTEGER REFERENCES users(id),
    note        TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 13. Inventory Logs (Nhật ký nhập / xuất / điều chỉnh kho)
CREATE TABLE IF NOT EXISTS inventory_logs (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    variant_id   INTEGER NOT NULL REFERENCES product_variants(id),
    change_type  TEXT NOT NULL CHECK (change_type IN ('IMPORT', 'EXPORT_ORDER', 'RETURN_CANCEL', 'ADJUST')),
    qty_change   INTEGER NOT NULL,
    stock_after  INTEGER NOT NULL CHECK (stock_after >= 0),
    reference_id TEXT,
    note         TEXT,
    performed_by INTEGER REFERENCES users(id),
    created_at   TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 14. Reviews (Đánh giá sản phẩm)
CREATE TABLE IF NOT EXISTS reviews (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    user_id     INTEGER NOT NULL REFERENCES users(id),
    order_id    INTEGER REFERENCES orders(id),
    rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment     TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    UNIQUE(product_id, user_id, order_id)
);

-- Indexes tối ưu truy vấn
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand_id);
CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_inventory_logs_variant ON inventory_logs(variant_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
