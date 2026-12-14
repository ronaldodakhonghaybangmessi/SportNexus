# TÀI LIỆU PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG (PTTKHT)
## Đề tài: Hệ thống Thương mại Điện tử Thiết bị Cầu lông & Thể thao **SportNexus**

---

## 1. Tổng quan bài toán & Mục tiêu hệ thống
**SportNexus** là hệ thống bán hàng trực tuyến chuyên cung cấp vợt cầu lông, giày thi đấu, cước đan vợt, trang phục và phụ kiện thể thao (phong cách Technist / Yonex / Pro Badminton). Hệ thống được thiết kế theo kiến trúc **Client–Server (RESTful API)** kết hợp **CSDL quan hệ chuẩn 3NF**, đáp ứng đầy đủ các quy trình nghiệp vụ từ phía khách hàng đến vận hành nội bộ (Nhân viên bán hàng, Thủ kho, Quản trị viên).

### 1.1. Các tác nhân (Actors) & Phân quyền RBAC
| Vai trò (`role_code`) | Tên hiển thị | Trách nhiệm & Chức năng chính |
| :--- | :--- | :--- |
| `CUSTOMER` | Khách hàng | Đăng ký, đăng nhập, duyệt/lọc sản phẩm theo thông số kỹ thuật vợt, cấu hình dịch vụ đan vợt (loại cước, số kg, kiểu đan), quản lý giỏ hàng, áp dụng voucher, đặt hàng, theo dõi trạng thái đơn, hủy đơn (khi `PENDING`), đánh giá sản phẩm. |
| `STAFF` | Nhân viên bán hàng | Xem danh sách đơn hàng, kiểm tra thông số đan vợt khách yêu cầu, xác nhận đơn (`PENDING -> CONFIRMED`), hủy đơn hàng và hoàn tồn kho, theo dõi phản hồi/đánh giá. |
| `WAREHOUSE` | Thủ kho | Theo dõi tồn kho theo từng SKU/biến thể, nhận cảnh báo sắp hết hàng (`stock_qty <= 5`), lập phiếu nhập kho / điều chỉnh kho (`inventory_logs`), đóng gói (`CONFIRMED -> PACKING`), xuất kho bàn giao vận chuyển (`PACKING -> SHIPPING -> COMPLETED`). |
| `ADMIN` | Quản trị viên | Toàn quyền quản trị: Thống kê doanh thu, top sản phẩm bán chạy, CRUD sản phẩm/biến thể/thông số vợt, quản lý danh mục, thương hiệu, mã giảm giá, quản lý tài khoản & phân quyền người dùng. |

---

## 2. Sơ đồ Phân rã Chức năng (BFD)
```mermaid
flowchart TD
    A[Hệ thống SportNexus] --> B[1. Quản lý Tài khoản & RBAC]
    A --> C[2. Quản lý Danh mục & Sản phẩm]
    A --> D[3. Mua hàng & Dịch vụ Đan vợt]
    A --> E[4. Xử lý Đơn hàng & Giao vận]
    A --> F[5. Quản lý Kho hàng]
    A --> G[6. Thống kê & Báo cáo]

    B --> B1[Đăng ký / Đăng nhập JWT]
    B --> B2[Cập nhật hồ sơ & Mật khẩu]
    B --> B3[Phân quyền 4 Roles / Khóa TK]

    C --> C1[Danh mục & Thương hiệu]
    C --> C2[Sản phẩm & Biến thể SKU]
    C --> C3[Thông số kỹ thuật Vợt]
    C --> C4[Mã giảm giá Voucher]

    D --> D1[Tìm kiếm & Lọc chuyên sâu]
    D --> D2[Cấu hình đan vợt theo kg/cước]
    D --> D3[Giỏ hàng đồng bộ DB]
    D --> D4[Thanh toán Transaction]

    E --> E1[Xác nhận đơn - Staff]
    E --> E2[Đóng gói & Giao hàng - Warehouse]
    E --> E3[Lịch sử trạng thái Audit Log]

    F --> F1[Cảnh báo tồn kho thấp]
    F --> F2[Nhập kho / Điều chỉnh kho]
    F --> F3[Nhật ký biến động kho]

    G --> G1[Doanh thu theo thời gian]
    G --> G2[Top sản phẩm bán chạy]
```

---

## 3. Thiết kế Cơ sở dữ liệu Quan hệ (ERD - Chuẩn 3NF)

```mermaid
erDiagram
    ROLES ||--o{ USERS : has
    USERS ||--o| CARTS : owns
    USERS ||--o{ ORDERS : places
    USERS ||--o{ REVIEWS : writes
    CATEGORIES ||--o{ PRODUCTS : contains
    BRANDS ||--o{ PRODUCTS : manufactures
    PRODUCTS ||--o| RACKET_SPECS : has_specs
    PRODUCTS ||--o{ PRODUCT_VARIANTS : has_variants
    PRODUCT_VARIANTS ||--o{ CART_ITEMS : in_cart
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : ordered_in
    PRODUCT_VARIANTS ||--o{ INVENTORY_LOGS : tracks
    STRINGING_OPTIONS ||--o{ CART_ITEMS : selected_for
    CARTS ||--o{ CART_ITEMS : contains
    VOUCHERS ||--o{ ORDERS : applies_to
    ORDERS ||--o{ ORDER_ITEMS : includes
    ORDERS ||--o{ ORDER_STATUS_LOGS : logs
    ORDERS ||--o{ REVIEWS : verifies
```

### 3.1. Mô tả các thực thể chính
1. **`roles`**: Lưu 4 vai trò cố định (`CUSTOMER`, `STAFF`, `WAREHOUSE`, `ADMIN`).
2. **`users`**: Tài khoản người dùng, mật khẩu băm bằng thuật toán `scrypt` kèm salt ngẫu nhiên.
3. **`categories` & `brands`**: Phân loại sản phẩm và thương hiệu (`Technist`, `Yonex`, `Victor`, `Li-Ning`, `Mizuno`).
4. **`products`**: Thông tin chung sản phẩm (tên, slug, giá niêm yết, giá khuyến mãi, mô tả).
5. **`racket_specs`**: Bảng mở rộng 1–1 cho dòng sản phẩm Vợt (Lối đánh, Điểm cân bằng, Độ cứng thân, Trọng lượng, Mức căng tối đa, Chất liệu khung/đũa).
6. **`product_variants`**: Quản lý biến thể theo màu sắc/trọng lượng (`4U-G5`, `3U-G5`, `Size 41`, `Size L`), mã `SKU` duy nhất, chênh lệch giá `price_delta` và số lượng tồn kho `stock_qty`.
7. **`stringing_options`**: Danh sách cước đan vợt và đơn giá công đan.
8. **`carts` & `cart_items`**: Lưu trữ giỏ hàng bền vững trên DB (bao gồm tùy chọn cước đan, mức căng `string_tension_kg`, kiểu đan `2 nút`/`4 nút`).
9. **`orders` & `order_items`**: Lưu thông tin đơn hàng và snapshot giá/tên/thông số đan vợt tại thời điểm đặt để không bị ảnh hưởng khi giá sản phẩm thay đổi về sau.
10. **`order_status_logs`**: Nhật ký chuyển đổi trạng thái đơn hàng kèm `changed_by` và thời gian.
11. **`inventory_logs`**: Nhật ký biến động kho (`IMPORT`, `EXPORT_ORDER`, `RETURN_CANCEL`, `ADJUST`), đảm bảo truy vết 100% tồn kho.
12. **`vouchers` & `reviews`**: Mã giảm giá và đánh giá đã xác thực từ người mua.

---

## 4. Quy trình Nghiệp vụ Chuẩn (Sequence / State Flow)

### 4.1. Vòng đời Đơn hàng (Order State Machine)
```mermaid
stateDiagram-v2
    [*] --> PENDING: Khách đặt hàng (Trừ tồn kho tạm thời)
    PENDING --> CONFIRMED: Staff xác nhận đơn
    PENDING --> CANCELLED: Khách hoặc Staff hủy (Hoàn tồn kho)
    CONFIRMED --> PACKING: Thủ kho đóng gói & Đan vợt
    CONFIRMED --> CANCELLED: Staff hủy (Hoàn tồn kho)
    PACKING --> SHIPPING: Thủ kho xuất kho giao ĐVVC
    SHIPPING --> COMPLETED: Giao hàng thành công (PAID)
```

### 4.2. Tính toàn vẹn Giao dịch (ACID Transaction) khi Đặt hàng
1. Mở SQLite Transaction (`BEGIN IMMEDIATE`).
2. Kiểm tra tất cả sản phẩm trong giỏ hàng còn kinh doanh (`is_active = 1`) và đủ `stock_qty >= quantity`.
3. Nếu hợp lệ: Trừ `stock_qty` ở bảng `product_variants` và ghi nhận `EXPORT_ORDER` vào `inventory_logs`.
4. Kiểm tra điều kiện Voucher (còn hiệu lực, chưa hết lượt, đạt `min_order_value`), tính toán chiết khấu.
5. Tạo bản ghi `orders`, các dòng `order_items`, bản ghi khởi tạo `order_status_logs`, xóa `cart_items`.
6. Commit Transaction (nếu có bất kỳ lỗi nào -> Rollback toàn bộ).
