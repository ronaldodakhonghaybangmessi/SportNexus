import React, { useEffect, useState, useCallback } from 'react';
import { ClipboardList, CheckCircle, XCircle, Wrench, Search } from 'lucide-react';
import { apiRequest } from '../api/client';
import { formatVND, formatDateTime, ORDER_STATUS_META } from '../utils/format';

const STATUS_FILTERS = ['ALL', 'PENDING', 'CONFIRMED', 'PACKING', 'SHIPPING', 'COMPLETED', 'CANCELLED'];

export default function StaffPortalPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');

  const loadOrders = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (search.trim()) params.set('q', search.trim());

    apiRequest(`/orders?${params.toString()}`)
      .then((d) => setOrders(d.orders))
      .finally(() => setLoading(false));
  }, [statusFilter, search]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleConfirm = async (orderId) => {
    const note = window.prompt('Ghi chú xác nhận gửi bộ phận Kho / Đan vợt:', 'Đã xác nhận thông số đơn hàng với khách.');
    if (note === null) return;
    await apiRequest(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: { next_status: 'CONFIRMED', note },
    });
    setActionMsg('Đã xác nhận đơn hàng và chuyển sang bộ phận Kho');
    loadOrders();
  };

  const handleCancel = async (orderId) => {
    const reason = window.prompt('Lý do hủy đơn hàng:', 'Khách hàng yêu cầu hủy qua điện thoại.');
    if (reason === null) return;
    await apiRequest(`/orders/${orderId}/cancel`, {
      method: 'POST',
      body: { reason },
    });
    setActionMsg('Đã hủy đơn hàng và hoàn trả tồn kho');
    loadOrders();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono-spec text-xs text-[#727973]">Cổng nhân viên Sale</p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#141715] flex items-center gap-2.5 mt-1">
            <ClipboardList className="w-6 h-6 text-[#4E544F]" strokeWidth={1.5} />
            Quản lý & xác nhận đơn hàng
          </h1>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#727973] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã đơn, tên, SĐT"
            className="w-full h-10 bg-white border border-[#141715]/15 rounded-lg pl-9 pr-3 text-sm text-[#141715]"
          />
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`h-9 px-3 rounded-lg text-xs font-medium border transition-colors duration-150 cursor-pointer ${
              statusFilter === st
                ? 'bg-[#111315] text-[#B8FF2C] border-[#111315]'
                : 'bg-white text-[#4E544F] border-[#141715]/12 hover:border-[#141715]/30'
            }`}
          >
            {st === 'ALL' ? 'Tất cả' : ORDER_STATUS_META[st]?.label || st}
          </button>
        ))}
      </div>

      {actionMsg && (
        <div className="p-3 rounded-xl bg-[#DCFCE7]/80 border border-[#15803D]/25 text-[#166534] text-sm font-medium">
          {actionMsg}
        </div>
      )}

      {loading ? (
        <div className="h-48 bg-[#EEF0EC] rounded-2xl" />
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#141715]/10 p-10 text-center text-sm text-[#727973]">
          Không có đơn hàng nào ở trạng thái này.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const badge = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.PENDING;
            return (
              <div key={order.id} className="bg-white rounded-2xl border border-[#141715]/10 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#141715]/8">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-spec text-base font-medium text-[#141715]">{order.order_code}</span>
                      <span className="font-mono-spec text-xs text-[#727973]">{formatDateTime(order.created_at)}</span>
                    </div>
                    <div className="text-xs text-[#4E544F] mt-1">
                      Khách: <span className="font-medium text-[#141715]">{order.receiver_name}</span> ·{' '}
                      <span className="font-mono-spec">{order.receiver_phone}</span> · {order.shipping_address}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium ${badge.color}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                      {badge.label}
                    </span>

                    {order.status === 'PENDING' && (
                      <button
                        onClick={() => handleConfirm(order.id)}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#111315] hover:bg-[#22262B] text-[#B8FF2C] text-xs font-medium cursor-pointer"
                      >
                        <CheckCircle className="w-3.5 h-3.5" strokeWidth={1.5} /> Xác nhận đơn
                      </button>
                    )}

                    {['PENDING', 'CONFIRMED'].includes(order.status) && (
                      <button
                        onClick={() => handleCancel(order.id)}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#FEE2E2]/80 hover:bg-[#FEE2E2] text-[#991B1B] border border-[#DC2626]/25 text-xs font-medium cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" strokeWidth={1.5} /> Hủy đơn
                      </button>
                    )}
                  </div>
                </div>

                {/* Items */}
                <div className="grid sm:grid-cols-2 gap-3">
                  {order.items.map((it) => (
                    <div key={it.id} className="bg-[#F6F7F5] rounded-xl p-3 border border-[#141715]/8 text-sm">
                      <div className="font-medium text-[#141715]">
                        {it.product_name} × <span className="font-mono-spec">{it.quantity}</span>
                      </div>
                      <div className="text-xs text-[#727973] mt-0.5">
                        {it.variant_name} · <span className="font-mono-spec">{it.sku}</span> ·{' '}
                        <span className="font-mono-spec text-[#141715]">{formatVND(it.line_total)}</span>
                      </div>
                      {it.stringing_name && (
                        <div className="mt-2 px-2.5 py-1 rounded-md bg-white border border-[#141715]/10 text-[#141715] text-xs font-medium inline-flex items-center gap-1.5">
                          <Wrench className="w-3.5 h-3.5 text-[#4E544F]" strokeWidth={1.5} />
                          <span>Đan {it.stringing_name}</span>
                          <span className="font-mono-spec text-[#4E544F]">
                            {it.string_tension_kg} kg · {it.string_pattern}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap justify-between items-center text-xs text-[#727973] pt-2 border-t border-[#141715]/8">
                  <div>
                    Ghi chú khách: <span className="text-[#4E544F]">{order.customer_note || 'Không có'}</span>
                  </div>
                  <div className="text-sm font-medium text-[#141715]">
                    Tổng thu: <span className="font-mono-spec font-semibold">{formatVND(order.total_amount)}</span>{' '}
                    <span className="font-mono-spec text-xs text-[#727973]">({order.payment_method} · {order.payment_status})</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
