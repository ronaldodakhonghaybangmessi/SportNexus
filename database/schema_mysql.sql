-- ============================================================================
-- SportNexus MySQL 8.0+ Equivalent Schema (Reference for PTTKHT Report)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS sportnexus CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sportnexus;

CREATE TABLE roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code ENUM('CUSTOMER', 'STAFF', 'WAREHOUSE', 'ADMIN') NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255)
);

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    role_id INT NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(20),
    password_hash VARCHAR(255) NOT NULL,
    address VARCHAR(255),
    avatar_url VARCHAR(255),
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,
    image_url VARCHAR(255),
    sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE brands (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    slug VARCHAR(120) NOT NULL UNIQUE,
    country VARCHAR(80),
    description TEXT,
    logo_url VARCHAR(255)
);

CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    brand_id INT NOT NULL,
    name VARCHAR(180) NOT NULL,
    slug VARCHAR(200) NOT NULL UNIQUE,
    sku_prefix VARCHAR(50) NOT NULL UNIQUE,
    base_price INT NOT NULL,
    sale_price INT NULL,
    short_desc VARCHAR(255),
    description TEXT,
    image_url VARCHAR(255) NOT NULL,
    gallery_json JSON,
    is_featured TINYINT(1) NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    rating_avg DECIMAL(3,2) NOT NULL DEFAULT 5.00,
    review_count INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (brand_id) REFERENCES brands(id)
);

CREATE TABLE racket_specs (
    product_id INT PRIMARY KEY,
    play_style ENUM('Tấn công', 'Công thủ toàn diện', 'Phản tạt / Thủ') NOT NULL,
    balance_point ENUM('Nặng đầu', 'Cân bằng', 'Nhẹ đầu') NOT NULL,
    shaft_stiffness ENUM('Cứng', 'Trung bình', 'Dẻo') NOT NULL,
    weight_class VARCHAR(50) NOT NULL,
    max_tension VARCHAR(50) NOT NULL,
    frame_material VARCHAR(120) NOT NULL,
    shaft_material VARCHAR(120) NOT NULL,
    length_mm INT NOT NULL DEFAULT 675,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE product_variants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    sku VARCHAR(80) NOT NULL UNIQUE,
    variant_name VARCHAR(120) NOT NULL,
    color VARCHAR(60),
    size_or_weight VARCHAR(60),
    price_delta INT NOT NULL DEFAULT 0,
    stock_qty INT NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);
