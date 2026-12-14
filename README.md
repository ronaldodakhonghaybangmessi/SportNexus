# SportNexus — Hệ Thống Bán Hàng Thiết Bị Cầu Lông & Thể Thao Chuyên Nghiệp

Dự án **Đồ án Phân tích & Thiết kế Hệ thống (PTTKHT)** xây dựng website thương mại điện tử cầu lông theo phong cách hiện đại (Technist / Pro Badminton Lab), đầy đủ phân quyền 4 vai trò (`CUSTOMER`, `STAFF`, `WAREHOUSE`, `ADMIN`), CSDL quan hệ chuẩn 3NF, và dịch vụ cấu hình đan vợt chuyên sâu.

## Cấu trúc thư mục
- `backend/` — Node.js + Express REST API + SQLite (`node:sqlite`), xác thực JWT & băm mật khẩu `scrypt`
- `frontend/` — React 19 + Vite + Tailwind CSS v4 + Lucide Icons
- `database/` — `schema.sql` (SQLite 3NF DDL), `schema_mysql.sql` (tham khảo MySQL). Tệp `sportnexus.sqlite` chứa dữ liệu cục bộ nên không được đưa lên GitHub; script `migrate:sqlite` cần có tệp này ở máy chạy lệnh.
- `docs/` — `PTTKHT_SportNexus.md` (Sơ đồ phân rã BFD, ERD, State Flow, đặc tả giao dịch ACID)

## Hướng dẫn chạy dự án

### Cách 1: Chạy 1 cổng duy nhất (Production mode - khuyến nghị)
```bash
# 1. Cài đặt thư viện (nếu chưa cài)
cd backend && npm install
cd ../frontend && npm install && npm run build

# 2. Khởi chạy server (phục vụ cả API + Frontend tại http://localhost:4000)
cd ../backend && npm start
```

### Cách 2: Chạy chế độ Development (Hot Reload)
Mở 2 terminal:
- Terminal 1 (Backend API port 4000):
  ```bash
  cd backend && npm run dev
  ```
- Terminal 2 (Frontend Vite port 5173):
  ```bash
  cd frontend && npm run dev
  ```
Truy cập: `http://localhost:5173`

## Tài khoản Demo 4 vai trò (RBAC)
| Vai trò | Email | Mật khẩu | Trang quản trị |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@sportnexus.vn` | `Admin@123` | `/admin` |
| **Nhân viên Sale (Staff)** | `staff@sportnexus.vn` | `Staff@123` | `/staff` |
| **Thủ kho (Warehouse)** | `warehouse@sportnexus.vn` | `Warehouse@123` | `/warehouse` |
| **Khách hàng (Customer)** | `customer@sportnexus.vn` | `Customer@123` | `/account` |
