import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Package, UserCheck, Wrench, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { formatVND, formatDateTime, ORDER_STATUS_META } from '../utils/format';

export default function AccountPage() {
  const { user, updateProfile } = useAuth();
  const location = useLocation();
  const newOrderCode = location.state?.newOrderCode;

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  const [profileMsg, setProfileMsg] = useState('');

  const loadOrders = () => {
    setLoadingOrders(true);
    apiRequest('/orders/my')
      .then((d) => setOrders(d.orders))
      .finally(() => setLoadingOrders(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    await updateProfile(profileForm);
    setProfileMsg('Đã cập nhật thông tin tài khoản');
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Bạn chắc chắn muốn hủy đơn hàng này?')) return;
    await apiRequest(`/orders/${orderId}/cancel`, {
      method: 'POST',
      body: { reason: 'Khách hàng chủ động hủy đơn' },
    });
    loadOrders();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {newOrderCode && (
        <div className="p-4 rounded-xl bg-[#DCFCE7]/80 border border-[#15803D]/25 text-[#166534] flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" strokeWidth={1.5} />
          <div>
            <div className="font-semibold text-sm">
              Đặt hàng thành công · Mã đơn <span className="font-mono-spec">{newOrderCode}</span>
            </div>
            <div className="text-xs mt-0.5">Đơn hàng đã được ghi nhận và giữ tồn kho tự động.</div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Profile Card */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#141715]/10 p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-[#141715]/8">
            <div className="w-10 h-10 rounded-xl bg-[#111315] text-[#B8FF2C] flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <h2 className="font-semibold text-[#141715] truncate">{user.full_name}</h2>
              <p className="text-xs text-[#727973] truncate">
                {user.email} · <span className="font-mono-spec text-[#141715]">{user.role}</span>
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-1">Họ và tên</label>
              <input
                type="text"
                required
                value={profileForm.full_name}
                onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm text-[#141715]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-1">Số điện thoại</label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-mono-spec text-[#141715]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-1">Địa chỉ mặc định</label>
              <textarea
                rows={2}
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                className="w-full border border-[#141715]/15 rounded-lg px-3 py-2 text-sm text-[#141715]"
              />
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[#111315] text-[#B8FF2C] font-medium text-sm hover:bg-[#22262B] transition-colors duration-150 cursor-pointer"
            >
              Lưu thay đổi
            </button>
            {profileMsg && <p className="text-xs font-medium text-[#15803D]">{profileMsg}</p>}
          </form>
        </div>

        {/* Orders List */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#4E544F]" strokeWidth={1.5} />
            <h1 className="text-2xl font-semibold tracking-tight text-[#141715]">Đơn hàng của tôi</h1>
          </div>

          {loadingOrders ? (
            <div className="h-48 bg-[#EEF0EC] rounded-2xl" />
          ) : orders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#141715]/10 p-8 text-center text-sm text-[#727973]">
              Bạn chưa có đơn hàng nào.
            </div>
          ) : (
            orders.map((order) => {
              const badge = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.PENDING;
              return (
                <div key={order.id} className="bg-white rounded-2xl border border-[#141715]/10 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#141715]/8">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-spec font-medium text-[#141715]">{order.order_code}</span>
                      <span className="font-mono-spec text-xs text-[#727973]">{formatDateTime(order.created_at)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium ${badge.color}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                        {badge.label}
                      </span>
                      {order.status === 'PENDING' && (
                        <button
                          onClick={() => handleCancelOrder(order.id)}
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[#FEE2E2]/80 text-[#991B1B] border border-[#DC2626]/25 text-xs font-medium hover:bg-[#FEE2E2] cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" strokeWidth={1.5} /> Hủy đơn
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {order.items.map((it) => (
                      <div key={it.id} className="flex justify-between text-sm gap-4">
                        <div>
                          <div className="font-medium text-[#141715]">
                            {it.product_name} × <span className="font-mono-spec">{it.quantity}</span>
                          </div>
                          <div className="text-xs text-[#727973]">
                            {it.variant_name} · <span className="font-mono-spec">{it.sku}</span>
                          </div>
                          {it.stringing_name && (
                            <div className="inline-flex items-center gap-1.5 text-xs text-[#4E544F] mt-1">
                              <Wrench className="w-3.5 h-3.5" strokeWidth={1.5} />
                              <span>{it.stringing_name}</span>
                              <span className="font-mono-spec">
                                ({it.string_tension_kg} kg · {it.string_pattern})
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="font-mono-spec font-medium text-[#141715] shrink-0">
                          {formatVND(it.line_total)}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-[#141715]/8 flex flex-wrap justify-between items-center gap-3 text-sm">
                    <div className="text-xs text-[#727973]">
                      Thanh toán: <span className="font-mono-spec text-[#141715]">{order.payment_method}</span> (
                      {order.payment_status})
                    </div>
                    <div className="font-medium text-[#141715]">
                      Tổng tiền: <span className="font-mono-spec text-base font-semibold">{formatVND(order.total_amount)}</span>
                    </div>
                  </div>

                  {/* Audit Timeline */}
                  {order.logs && order.logs.length > 0 && (
                    <div className="bg-[#F6F7F5] rounded-xl p-3 border border-[#141715]/8 space-y-1.5">
                      <div className="text-xs font-medium text-[#4E544F] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Tiến trình xử lý đơn hàng
                      </div>
                      {order.logs.map((log) => (
                        <div key={log.id} className="text-xs text-[#4E544F] flex justify-between gap-2">
                          <span>
                            <span className="font-mono-spec font-medium text-[#141715]">{log.new_status}</span> — {log.note}
                          </span>
                          <span className="font-mono-spec text-[#727973] shrink-0">{formatDateTime(log.created_at)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
