import React, { useEffect, useState, useCallback } from 'react';
import {
  ShieldCheck,
  BarChart3,
  Package,
  Users,
  Ticket,
  Plus,
  TrendingUp,
  ShoppingCart,
  AlertTriangle,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { formatVND, ORDER_STATUS_META } from '../utils/format';

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('overview'); // overview | products | users | vouchers
  const [dashboard, setDashboard] = useState(null);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [meta, setMeta] = useState({ categories: [], brands: [] });
  const [msg, setMsg] = useState('');

  // Modal Add Product
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProd, setNewProd] = useState({
    category_id: '1',
    brand_id: '1',
    name: '',
    sku_prefix: '',
    base_price: 2500000,
    sale_price: 2290000,
    short_desc: '',
    description: '',
    image_url: '/images/racket-pro-1.jpg',
    variant_sku: '',
    variant_name: '4U-G5 / Đen Volt',
    stock_qty: 15,
    play_style: 'Công thủ toàn diện',
    balance_point: 'Cân bằng',
    shaft_stiffness: 'Trung bình',
  });

  // New Voucher form
  const [newVoucher, setNewVoucher] = useState({
    code: '',
    description: '',
    discount_type: 'PERCENT',
    discount_value: 15,
    max_discount: 250000,
    min_order_value: 1000000,
    usage_limit: 100,
    expires_at: '2027-12-31 23:59:59',
  });

  const loadAll = useCallback(async () => {
    const [dashRes, prodRes, userRes, vouRes, metaRes] = await Promise.all([
      apiRequest('/admin/dashboard'),
      apiRequest('/admin/products'),
      apiRequest('/admin/users'),
      apiRequest('/admin/vouchers'),
      apiRequest('/catalog/meta'),
    ]);
    setDashboard(dashRes);
    setProducts(prodRes.products);
    setUsers(userRes.users);
    setVouchers(vouRes.vouchers);
    setMeta(metaRes);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleProduct = async (p, field) => {
    await apiRequest(`/admin/products/${p.id}`, {
      method: 'PATCH',
      body: { [field]: p[field] ? 0 : 1 },
    });
    loadAll();
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    const selectedCat = meta.categories.find((c) => String(c.id) === String(newProd.category_id));
    const isRacket = selectedCat?.slug === 'vot-cau-long';

    await apiRequest('/admin/products', {
      method: 'POST',
      body: {
        category_id: Number(newProd.category_id),
        brand_id: Number(newProd.brand_id),
        name: newProd.name,
        sku_prefix: newProd.sku_prefix,
        base_price: Number(newProd.base_price),
        sale_price: newProd.sale_price ? Number(newProd.sale_price) : null,
        short_desc: newProd.short_desc,
        description: newProd.description || newProd.short_desc,
        image_url: newProd.image_url,
        is_featured: 1,
        racket_spec: isRacket
          ? {
              play_style: newProd.play_style,
              balance_point: newProd.balance_point,
              shaft_stiffness: newProd.shaft_stiffness,
            }
          : null,
        variants: [
          {
            sku: newProd.variant_sku || `${newProd.sku_prefix}-STD`,
            variant_name: newProd.variant_name,
            stock_qty: Number(newProd.stock_qty),
          },
        ],
      },
    });
    setMsg(`Đã thêm sản phẩm "${newProd.name}" vào hệ thống`);
    setShowAddProduct(false);
    loadAll();
  };

  const handleUserChange = async (userId, patch) => {
    try {
      await apiRequest(`/admin/users/${userId}`, { method: 'PATCH', body: patch });
      setMsg('Đã cập nhật phân quyền / trạng thái tài khoản');
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateVoucher = async (e) => {
    e.preventDefault();
    await apiRequest('/admin/vouchers', { method: 'POST', body: newVoucher });
    setMsg(`Đã tạo mã giảm giá ${newVoucher.code.toUpperCase()}`);
    setNewVoucher({ ...newVoucher, code: '', description: '' });
    loadAll();
  };

  const handleToggleVoucher = async (v) => {
    await apiRequest(`/admin/vouchers/${v.id}`, {
      method: 'PATCH',
      body: { is_active: v.is_active ? 0 : 1 },
    });
    loadAll();
  };

  const revenueSeries = dashboard?.revenue_by_date || [];
  const maxRev = Math.max(1, ...revenueSeries.map((r) => r.revenue));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono-spec text-xs text-[#727973]">Cổng Quản trị viên</p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#141715] flex items-center gap-2.5 mt-1">
            <ShieldCheck className="w-6 h-6 text-[#4E544F]" strokeWidth={1.5} />
            Trung tâm quản trị SportNexus
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ['overview', 'Thống kê', BarChart3],
            ['products', 'Sản phẩm', Package],
            ['users', 'Người dùng & RBAC', Users],
            ['vouchers', 'Mã giảm giá', Ticket],
          ].map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`h-9 px-4 rounded-lg text-sm font-medium flex items-center gap-2 border transition-colors duration-150 cursor-pointer ${
                tab === key
                  ? 'bg-[#111315] text-[#B8FF2C] border-[#111315]'
                  : 'bg-white border-[#141715]/12 text-[#4E544F] hover:text-[#141715]'
              }`}
            >
              <Icon className="w-4 h-4" strokeWidth={1.5} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-[#DCFCE7]/80 border border-[#15803D]/25 text-[#166534] text-sm font-medium">
          {msg}
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && dashboard && (
        <div className="space-y-6">
          {/* Uniform 4-card KPI row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#141715]/10 p-5 flex flex-col justify-between gap-3">
              <div className="text-xs font-medium text-[#727973] flex items-center justify-between">
                <span>Doanh thu đơn hợp lệ</span>
                <TrendingUp className="w-4 h-4 text-[#727973]" strokeWidth={1.5} />
              </div>
              <div className="font-mono-spec text-2xl font-medium text-[#141715]">
                {formatVND(dashboard.kpis.total_revenue)}
              </div>
              <div className="font-mono-spec text-xs text-[#15803D]">
                Đã hoàn thành: {formatVND(dashboard.kpis.completed_revenue)}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#141715]/10 p-5 flex flex-col justify-between gap-3">
              <div className="text-xs font-medium text-[#727973] flex items-center justify-between">
                <span>Tổng đơn hàng</span>
                <ShoppingCart className="w-4 h-4 text-[#727973]" strokeWidth={1.5} />
              </div>
              <div className="font-mono-spec text-2xl font-medium text-[#141715]">
                {dashboard.kpis.total_orders}
              </div>
              <div className="font-mono-spec text-xs text-[#92400E]">
                {dashboard.kpis.pending_orders} đơn chờ xác nhận
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#141715]/10 p-5 flex flex-col justify-between gap-3">
              <div className="text-xs font-medium text-[#727973] flex items-center justify-between">
                <span>Khách hàng đăng ký</span>
                <Users className="w-4 h-4 text-[#727973]" strokeWidth={1.5} />
              </div>
              <div className="font-mono-spec text-2xl font-medium text-[#141715]">
                {dashboard.kpis.total_customers}
              </div>
              <div className="text-xs text-[#727973]">Tài khoản đang hoạt động</div>
            </div>

            <div className="bg-white rounded-2xl border border-[#141715]/10 p-5 flex flex-col justify-between gap-3">
              <div className="text-xs font-medium text-[#727973] flex items-center justify-between">
                <span>Cảnh báo tồn kho</span>
                <AlertTriangle className="w-4 h-4 text-[#727973]" strokeWidth={1.5} />
              </div>
              <div className="font-mono-spec text-2xl font-medium text-[#DC2626]">
                {dashboard.kpis.low_stock_count} SKU
              </div>
              <div className="font-mono-spec text-xs text-[#727973]">Số lượng tồn ≤ 5</div>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Primary revenue column chart on muted grid */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#141715]/10 p-6 flex flex-col justify-between gap-6">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-[#141715]">Doanh thu theo ngày</h3>
                  <p className="text-xs text-[#727973] mt-0.5">
                    Cột đậm đánh dấu ngày đạt doanh thu cao nhất trong kỳ
                  </p>
                </div>
                <span className="font-mono-spec text-xs text-[#4E544F]">
                  Đỉnh: {formatVND(maxRev)}
                </span>
              </div>

              {revenueSeries.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-[#727973]">
                  Chưa có dữ liệu doanh thu theo ngày.
                </div>
              ) : (
                <div className="relative h-64 pt-6">
                  {/* Horizontal grid lines */}
                  <div className="absolute inset-x-0 top-6 bottom-8 flex flex-col justify-between pointer-events-none">
                    {[1, 0.75, 0.5, 0.25, 0].map((step) => (
                      <div key={step} className="w-full border-b border-dashed border-[#141715]/10 relative">
                        <span className="font-mono-spec text-[11px] text-[#727973] bg-white pr-2 -top-2 relative">
                          {step === 0 ? '0' : `${Math.round((maxRev * step) / 1000000 * 10) / 10}M`}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Bars */}
                  <div className="relative h-full pl-10 pb-8 flex items-end gap-3">
                    {revenueSeries.map((row) => {
                      const pct = Math.max(6, Math.round((row.revenue / maxRev) * 100));
                      const isPeak = row.revenue === maxRev;
                      return (
                        <div key={row.date} className="flex-1 h-full flex flex-col items-center justify-end group">
                          <div className="font-mono-spec text-[11px] text-[#141715] opacity-0 group-hover:opacity-100 transition-opacity duration-150 mb-1 whitespace-nowrap">
                            {formatVND(row.revenue)}
                          </div>
                          <div
                            className={`w-full max-w-12 rounded-t-md transition-colors duration-150 ${
                              isPeak
                                ? 'bg-[#111315] border-t-4 border-[#B8FF2C]'
                                : 'bg-[#D6DBD6] group-hover:bg-[#A5ABA6]'
                            }`}
                            style={{ height: `${pct}%` }}
                            title={`${row.date}: ${formatVND(row.revenue)} (${row.order_count} đơn)`}
                          />
                          <div className="font-mono-spec text-[11px] text-[#727973] mt-2 truncate max-w-full">
                            {row.date.slice(5)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Narrower ranked list + status distribution */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white rounded-2xl border border-[#141715]/10 p-6 space-y-3">
                <h3 className="text-lg font-semibold text-[#141715]">Top sản phẩm bán chạy</h3>
                <div className="divide-y divide-[#141715]/8">
                  {dashboard.top_products.map((tp, idx) => (
                    <div key={tp.product_id} className="py-2.5 flex items-center justify-between text-sm gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono-spec w-6 h-6 rounded-md bg-[#EEF0EC] text-[#141715] text-xs font-medium flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-medium text-[#141715] truncate">{tp.product_name}</span>
                      </div>
                      <span className="font-mono-spec text-xs text-[#4E544F] shrink-0">
                        {tp.units_sold} sp · {formatVND(tp.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#141715]/10 p-6 space-y-3">
                <h3 className="text-lg font-semibold text-[#141715]">Phân bố trạng thái đơn</h3>
                <div className="divide-y divide-[#141715]/8 text-sm">
                  {dashboard.orders_by_status.map((s) => {
                    const metaSt = ORDER_STATUS_META[s.status];
                    return (
                      <div key={s.status} className="py-2 flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-[#4E544F]">
                          <span className={`w-2 h-2 rounded-full ${metaSt?.dot || 'bg-[#727973]'}`} />
                          {metaSt?.label || s.status}
                        </span>
                        <span className="font-mono-spec font-medium text-[#141715]">{s.count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS */}
      {tab === 'products' && (
        <div className="bg-white rounded-2xl border border-[#141715]/10 p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-[#141715]">
              Danh sách sản phẩm <span className="font-mono-spec text-[#727973]">({products.length})</span>
            </h2>
            <button
              onClick={() => setShowAddProduct(true)}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#111315] text-[#B8FF2C] text-sm font-medium hover:bg-[#22262B] cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} /> Thêm sản phẩm
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F6F7F5] text-xs font-medium text-[#4E544F] border-b border-[#141715]/10">
                <tr>
                  <th className="py-3 px-4">Sản phẩm</th>
                  <th className="py-3 px-4">Danh mục / Hãng</th>
                  <th className="py-3 px-4 text-right">Giá niêm yết</th>
                  <th className="py-3 px-4 text-right">Giá KM</th>
                  <th className="py-3 px-4 text-center">Tổng tồn</th>
                  <th className="py-3 px-4 text-center">Nổi bật</th>
                  <th className="py-3 px-4 text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141715]/8">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 flex items-center gap-3">
                      <img src={p.image_url} alt={p.name} className="w-10 h-10 rounded-lg object-contain bg-[#F1F3EF]" />
                      <div>
                        <div className="font-medium text-[#141715]">{p.name}</div>
                        <div className="text-xs text-[#727973] font-mono-spec">{p.sku_prefix}</div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4E544F]">
                      {p.category_name} · <span className="font-medium text-[#141715]">{p.brand_name}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-spec text-[#4E544F]">{formatVND(p.base_price)}</td>
                    <td className="py-3 px-4 text-right font-mono-spec font-medium text-[#141715]">
                      {p.sale_price ? formatVND(p.sale_price) : '—'}
                    </td>
                    <td className="py-3 px-4 text-center font-mono-spec font-medium text-[#141715]">{p.total_stock}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleToggleProduct(p, 'is_featured')}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                          p.is_featured ? 'bg-[#111315] text-[#B8FF2C]' : 'bg-[#EEF0EC] text-[#727973]'
                        }`}
                      >
                        {p.is_featured ? 'Nổi bật' : 'Thường'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleToggleProduct(p, 'is_active')}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                          p.is_active ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#FEE2E2] text-[#991B1B]'
                        }`}
                      >
                        {p.is_active ? 'Đang bán' : 'Đã ẩn'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: USERS & RBAC */}
      {tab === 'users' && (
        <div className="bg-white rounded-2xl border border-[#141715]/10 p-6 space-y-4 overflow-x-auto">
          <h2 className="text-lg font-semibold text-[#141715]">
            Quản lý người dùng & phân quyền RBAC
          </h2>
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F6F7F5] text-xs font-medium text-[#4E544F] border-b border-[#141715]/10">
              <tr>
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Họ tên & email</th>
                <th className="py-3 px-4">Số điện thoại</th>
                <th className="py-3 px-4">Vai trò</th>
                <th className="py-3 px-4 text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141715]/8">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 font-mono-spec text-xs text-[#727973]">#{u.id}</td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#141715]">{u.full_name}</div>
                    <div className="text-xs text-[#727973]">{u.email}</div>
                  </td>
                  <td className="py-3 px-4 font-mono-spec text-[#4E544F]">{u.phone || '—'}</td>
                  <td className="py-3 px-4">
                    <select
                      value={u.role}
                      onChange={(e) => handleUserChange(u.id, { role: e.target.value })}
                      className="h-8 border border-[#141715]/15 rounded-lg px-2.5 text-xs font-medium bg-white"
                    >
                      <option value="CUSTOMER">CUSTOMER (Khách hàng)</option>
                      <option value="STAFF">STAFF (Nhân viên Sale)</option>
                      <option value="WAREHOUSE">WAREHOUSE (Thủ kho)</option>
                      <option value="ADMIN">ADMIN (Quản trị viên)</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      onClick={() => handleUserChange(u.id, { is_active: u.is_active ? 0 : 1 })}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                        u.is_active ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#FEE2E2] text-[#991B1B]'
                      }`}
                    >
                      {u.is_active ? 'Hoạt động' : 'Đã khóa'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: VOUCHERS */}
      {tab === 'vouchers' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateVoucher}
            className="lg:col-span-4 bg-white rounded-2xl border border-[#141715]/10 p-6 space-y-3"
          >
            <h3 className="text-lg font-semibold text-[#141715]">Tạo mã giảm giá</h3>
            <input
              type="text"
              required
              placeholder="Mã code (VD: SUMMER20)"
              value={newVoucher.code}
              onChange={(e) => setNewVoucher({ ...newVoucher, code: e.target.value.toUpperCase() })}
              className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-mono-spec font-medium uppercase"
            />
            <input
              type="text"
              required
              placeholder="Mô tả ưu đãi"
              value={newVoucher.description}
              onChange={(e) => setNewVoucher({ ...newVoucher, description: e.target.value })}
              className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newVoucher.discount_type}
                onChange={(e) => setNewVoucher({ ...newVoucher, discount_type: e.target.value })}
                className="h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-medium bg-white"
              >
                <option value="PERCENT">Phần trăm (%)</option>
                <option value="FIXED">Số tiền cố định (đ)</option>
              </select>
              <input
                type="number"
                required
                placeholder="Giá trị giảm"
                value={newVoucher.discount_value}
                onChange={(e) => setNewVoucher({ ...newVoucher, discount_value: Number(e.target.value) })}
                className="h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-mono-spec font-medium"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Đơn tối thiểu"
                value={newVoucher.min_order_value}
                onChange={(e) => setNewVoucher({ ...newVoucher, min_order_value: Number(e.target.value) })}
                className="h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-mono-spec"
              />
              <input
                type="number"
                placeholder="Lượt dùng tối đa"
                value={newVoucher.usage_limit}
                onChange={(e) => setNewVoucher({ ...newVoucher, usage_limit: Number(e.target.value) })}
                className="h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-mono-spec"
              />
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[#111315] text-[#B8FF2C] font-medium text-sm cursor-pointer"
            >
              Phát hành voucher
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#141715]/10 p-6 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F6F7F5] text-xs font-medium text-[#4E544F] border-b border-[#141715]/10">
                <tr>
                  <th className="py-3 px-4">Mã code</th>
                  <th className="py-3 px-4">Mô tả</th>
                  <th className="py-3 px-4 text-center">Đã dùng</th>
                  <th className="py-3 px-4 text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141715]/8">
                {vouchers.map((v) => (
                  <tr key={v.id}>
                    <td className="py-3 px-4 font-mono-spec font-medium text-[#141715]">{v.code}</td>
                    <td className="py-3 px-4 text-xs text-[#4E544F]">{v.description}</td>
                    <td className="py-3 px-4 text-center font-mono-spec font-medium text-[#141715]">
                      {v.used_count} / {v.usage_limit}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleToggleVoucher(v)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                          v.is_active ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#FEE2E2] text-[#991B1B]'
                        }`}
                      >
                        {v.is_active ? 'Đang bật' : 'Đã tắt'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL ADD PRODUCT */}
      {showAddProduct && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateProduct}
            className="bg-white rounded-2xl border border-[#141715]/10 max-w-2xl w-full p-6 space-y-4 my-8"
          >
            <h3 className="text-lg font-semibold text-[#141715]">Thêm sản phẩm mới</h3>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4E544F] mb-1">Danh mục</label>
                <select
                  value={newProd.category_id}
                  onChange={(e) => setNewProd({ ...newProd, category_id: e.target.value })}
                  className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm bg-white"
                >
                  {meta.categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4E544F] mb-1">Thương hiệu</label>
                <select
                  value={newProd.brand_id}
                  onChange={(e) => setNewProd({ ...newProd, brand_id: e.target.value })}
                  className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm bg-white"
                >
                  {meta.brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#4E544F] mb-1">Tên sản phẩm *</label>
                <input
                  type="text"
                  required
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4E544F] mb-1">Mã SKU Prefix *</label>
                <input
                  type="text"
                  required
                  value={newProd.sku_prefix}
                  onChange={(e) => setNewProd({ ...newProd, sku_prefix: e.target.value.toUpperCase() })}
                  placeholder="TN-PRO1"
                  className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-mono-spec uppercase"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4E544F] mb-1">Giá gốc (đ) *</label>
                <input
                  type="number"
                  required
                  value={newProd.base_price}
                  onChange={(e) => setNewProd({ ...newProd, base_price: e.target.value })}
                  className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-mono-spec"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4E544F] mb-1">Giá khuyến mãi</label>
                <input
                  type="number"
                  value={newProd.sale_price}
                  onChange={(e) => setNewProd({ ...newProd, sale_price: e.target.value })}
                  className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-mono-spec"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4E544F] mb-1">Hình ảnh</label>
                <select
                  value={newProd.image_url}
                  onChange={(e) => setNewProd({ ...newProd, image_url: e.target.value })}
                  className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm bg-white"
                >
                  <option value="/images/racket-pro-1.jpg">Vợt Đen Volt</option>
                  <option value="/images/racket-pro-2.jpg">Vợt Trắng Cyan</option>
                  <option value="/images/racket-pro-3.jpg">Vợt Đỏ Crimson</option>
                  <option value="/images/shoes-pro-1.jpg">Giày Trắng Volt</option>
                  <option value="/images/shoes-pro-2.jpg">Giày Xanh Royal</option>
                  <option value="/images/bag-pro-1.jpg">Túi Vợt Carbon</option>
                </select>
              </div>
            </div>

            <input
              type="text"
              placeholder="Mô tả ngắn gọn về sản phẩm"
              value={newProd.short_desc}
              onChange={(e) => setNewProd({ ...newProd, short_desc: e.target.value })}
              className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm"
            />

            <div className="bg-[#F6F7F5] rounded-xl p-3 border border-[#141715]/10 grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4E544F] mb-1">SKU biến thể</label>
                <input
                  type="text"
                  required
                  value={newProd.variant_sku}
                  onChange={(e) => setNewProd({ ...newProd, variant_sku: e.target.value.toUpperCase() })}
                  placeholder="TN-PRO1-4UG5"
                  className="w-full h-9 bg-white border border-[#141715]/15 rounded-lg px-3 text-sm font-mono-spec uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4E544F] mb-1">Tên phân loại</label>
                <input
                  type="text"
                  required
                  value={newProd.variant_name}
                  onChange={(e) => setNewProd({ ...newProd, variant_name: e.target.value })}
                  className="w-full h-9 bg-white border border-[#141715]/15 rounded-lg px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4E544F] mb-1">Tồn kho ban đầu</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={newProd.stock_qty}
                  onChange={(e) => setNewProd({ ...newProd, stock_qty: e.target.value })}
                  className="w-full h-9 bg-white border border-[#141715]/15 rounded-lg px-3 text-sm font-mono-spec"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddProduct(false)}
                className="h-9 px-4 rounded-lg border border-[#141715]/15 text-sm font-medium text-[#4E544F] cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                className="h-9 px-5 rounded-lg bg-[#111315] text-[#B8FF2C] text-sm font-medium cursor-pointer"
              >
                Tạo sản phẩm
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
