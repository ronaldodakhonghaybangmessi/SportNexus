import React, { useEffect, useState, useCallback } from 'react';
import { PackageCheck, Boxes, History, AlertTriangle, ArrowRight, Wrench, PlusCircle, Search } from 'lucide-react';
import { apiRequest } from '../api/client';
import { formatVND, formatDateTime, ORDER_STATUS_META } from '../utils/format';

export default function WarehousePortalPage() {
  const [tab, setTab] = useState('fulfillment'); // fulfillment | inventory | logs
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [logs, setLogs] = useState([]);
  const [invSearch, setInvSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);

  // Modal adjust stock
  const [adjustItem, setAdjustItem] = useState(null);
  const [adjustType, setAdjustType] = useState('IMPORT');
  const [adjustQty, setAdjustQty] = useState(10);
  const [adjustNote, setAdjustNote] = useState('');
  const [msg, setMsg] = useState('');

  const loadData = useCallback(async () => {
    const [ordRes, invRes, logRes] = await Promise.all([
      apiRequest('/orders'),
      apiRequest(`/warehouse/inventory?q=${encodeURIComponent(invSearch)}&low_stock=${lowOnly ? 1 : 0}`),
      apiRequest('/warehouse/inventory/logs'),
    ]);
    setOrders(ordRes.orders);
    setInventory(invRes.items);
    setLogs(logRes.logs);
  }, [invSearch, lowOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTransition = async (orderId, nextStatus, defaultNote) => {
    await apiRequest(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: { next_status: nextStatus, note: defaultNote },
    });
    setMsg(`Đã chuyển đơn hàng sang trạng thái ${ORDER_STATUS_META[nextStatus]?.label || nextStatus}`);
    loadData();
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    await apiRequest('/warehouse/inventory/adjust', {
      method: 'POST',
      body: {
        variant_id: adjustItem.variant_id,
        change_type: adjustType,
        qty_change: Number(adjustQty),
        note: adjustNote,
      },
    });
    setMsg(`Đã cập nhật tồn kho SKU ${adjustItem.sku}`);
    setAdjustItem(null);
    setAdjustNote('');
    loadData();
  };

  const warehouseOrders = orders.filter((o) => ['CONFIRMED', 'PACKING', 'SHIPPING'].includes(o.status));
  const lowStockCount = inventory.filter((i) => i.stock_qty <= 5).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono-spec text-xs text-[#727973]">Cổng Thủ kho</p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#141715] flex items-center gap-2.5 mt-1">
            <PackageCheck className="w-6 h-6 text-[#4E544F]" strokeWidth={1.5} />
            Quản lý kho & đóng gói giao vận
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab('fulfillment')}
            className={`h-9 px-4 rounded-lg text-sm font-medium flex items-center gap-2 border transition-colors duration-150 cursor-pointer ${
              tab === 'fulfillment'
                ? 'bg-[#111315] text-[#B8FF2C] border-[#111315]'
                : 'bg-white border-[#141715]/12 text-[#4E544F] hover:text-[#141715]'
            }`}
          >
            <PackageCheck className="w-4 h-4" strokeWidth={1.5} />
            Xuất kho
            <span className="font-mono-spec text-xs opacity-80">{warehouseOrders.length}</span>
          </button>
          <button
            onClick={() => setTab('inventory')}
            className={`h-9 px-4 rounded-lg text-sm font-medium flex items-center gap-2 border transition-colors duration-150 cursor-pointer ${
              tab === 'inventory'
                ? 'bg-[#111315] text-[#B8FF2C] border-[#111315]'
                : 'bg-white border-[#141715]/12 text-[#4E544F] hover:text-[#141715]'
            }`}
          >
            <Boxes className="w-4 h-4" strokeWidth={1.5} />
            Tồn kho SKU
            {lowStockCount > 0 && (
              <span className="font-mono-spec px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[11px]">
                {lowStockCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('logs')}
            className={`h-9 px-4 rounded-lg text-sm font-medium flex items-center gap-2 border transition-colors duration-150 cursor-pointer ${
              tab === 'logs'
                ? 'bg-[#111315] text-[#B8FF2C] border-[#111315]'
                : 'bg-white border-[#141715]/12 text-[#4E544F] hover:text-[#141715]'
            }`}
          >
            <History className="w-4 h-4" strokeWidth={1.5} />
            Lịch sử kho
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-[#DCFCE7]/80 border border-[#15803D]/25 text-[#166534] text-sm font-medium">
          {msg}
        </div>
      )}

      {/* TAB 1: FULFILLMENT */}
      {tab === 'fulfillment' && (
        <div className="space-y-4">
          {warehouseOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#141715]/10 p-10 text-center text-sm text-[#727973]">
              Hiện không có đơn hàng nào đang chờ kho xử lý.
            </div>
          ) : (
            warehouseOrders.map((order) => {
              const badge = ORDER_STATUS_META[order.status];
              return (
                <div key={order.id} className="bg-white rounded-2xl border border-[#141715]/10 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#141715]/8">
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-spec font-medium text-[#141715]">{order.order_code}</span>
                        <span className="text-xs text-[#4E544F]">
                          {order.receiver_name} · <span className="font-mono-spec">{order.receiver_phone}</span>
                        </span>
                      </div>
                      <div className="text-xs text-[#727973] mt-0.5">{order.shipping_address}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium ${badge.color}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                        {badge.label}
                      </span>

                      {order.status === 'CONFIRMED' && (
                        <button
                          onClick={() => handleTransition(order.id, 'PACKING', 'Kho tiếp nhận đan vợt & đóng gói')}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#111315] hover:bg-[#22262B] text-[#B8FF2C] text-xs font-medium cursor-pointer"
                        >
                          Bắt đầu đóng gói
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      )}
                      {order.status === 'PACKING' && (
                        <button
                          onClick={() => handleTransition(order.id, 'SHIPPING', 'Đã xuất kho bàn giao đơn vị vận chuyển')}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#111315] hover:bg-[#22262B] text-[#B8FF2C] text-xs font-medium cursor-pointer"
                        >
                          Bàn giao vận chuyển
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      )}
                      {order.status === 'SHIPPING' && (
                        <button
                          onClick={() => handleTransition(order.id, 'COMPLETED', 'Giao hàng thành công & hoàn tất đơn')}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-medium cursor-pointer"
                        >
                          Xác nhận đã giao
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    {order.items.map((it) => (
                      <div key={it.id} className="bg-[#F6F7F5] rounded-xl p-3 border border-[#141715]/8 text-sm">
                        <div className="font-medium text-[#141715]">
                          {it.product_name} × <span className="font-mono-spec">{it.quantity}</span>
                        </div>
                        <div className="text-xs text-[#727973] mt-0.5">
                          <span className="font-mono-spec">{it.sku}</span> · {it.variant_name}
                        </div>
                        {it.stringing_name && (
                          <div className="mt-2 px-2.5 py-1 rounded-md bg-white border border-[#141715]/10 text-[#141715] text-xs font-medium inline-flex items-center gap-1.5">
                            <Wrench className="w-3.5 h-3.5 text-[#4E544F]" strokeWidth={1.5} />
                            <span>Đan {it.stringing_name}</span>
                            <span className="font-mono-spec text-[#4E544F]">
                              ({it.string_tension_kg} kg · {it.string_pattern})
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: INVENTORY */}
      {tab === 'inventory' && (
        <div className="bg-white rounded-2xl border border-[#141715]/10 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-[#727973] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
              <input
                type="text"
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                placeholder="Tìm theo mã SKU hoặc tên sản phẩm"
                className="w-full h-10 border border-[#141715]/15 rounded-lg pl-9 pr-3 text-sm text-[#141715]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#991B1B] cursor-pointer">
              <input
                type="checkbox"
                checked={lowOnly}
                onChange={(e) => setLowOnly(e.target.checked)}
                className="w-4 h-4 accent-[#DC2626]"
              />
              <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
              Chỉ hiện SKU sắp hết (≤ 5)
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F6F7F5] text-xs font-medium text-[#4E544F] border-b border-[#141715]/10">
                <tr>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Sản phẩm & phân loại</th>
                  <th className="py-3 px-4">Thương hiệu</th>
                  <th className="py-3 px-4 text-right">Giá bán</th>
                  <th className="py-3 px-4 text-center">Tồn kho</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141715]/8">
                {inventory.map((item) => (
                  <tr key={item.variant_id} className="hover:bg-[#F6F7F5]/60">
                    <td className="py-3 px-4 font-mono-spec text-xs font-medium text-[#4E544F]">{item.sku}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#141715]">{item.product_name}</div>
                      <div className="text-xs text-[#727973]">{item.variant_name}</div>
                    </td>
                    <td className="py-3 px-4 text-[#4E544F]">{item.brand_name}</td>
                    <td className="py-3 px-4 text-right font-mono-spec font-medium text-[#141715]">
                      {formatVND(item.final_price)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`font-mono-spec px-2 py-0.5 rounded text-xs font-medium ${
                          item.stock_qty <= 5
                            ? 'bg-[#FEE2E2] text-[#991B1B]'
                            : 'bg-[#DCFCE7] text-[#166534]'
                        }`}
                      >
                        {item.stock_qty}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          setAdjustItem(item);
                          setAdjustType('IMPORT');
                          setAdjustQty(10);
                        }}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#111315] text-[#B8FF2C] text-xs font-medium hover:bg-[#22262B] cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" strokeWidth={1.5} /> Nhập / điều chỉnh
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: LOGS */}
      {tab === 'logs' && (
        <div className="bg-white rounded-2xl border border-[#141715]/10 p-6 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F6F7F5] text-xs font-medium text-[#4E544F] border-b border-[#141715]/10">
              <tr>
                <th className="py-3 px-4">Thời gian</th>
                <th className="py-3 px-4">Loại phiếu</th>
                <th className="py-3 px-4">SKU / Sản phẩm</th>
                <th className="py-3 px-4 text-center">Biến động</th>
                <th className="py-3 px-4 text-center">Tồn sau</th>
                <th className="py-3 px-4">Chứng từ & ghi chú</th>
                <th className="py-3 px-4">Người thực hiện</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141715]/8">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 px-4 font-mono-spec text-xs text-[#727973]">{formatDateTime(l.created_at)}</td>
                  <td className="py-3 px-4">
                    <span className="font-mono-spec px-2 py-0.5 rounded bg-[#EEF0EC] text-[#141715] text-xs font-medium">
                      {l.change_type}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#141715]">{l.product_name}</div>
                    <div className="text-xs text-[#727973] font-mono-spec">{l.sku}</div>
                  </td>
                  <td
                    className={`py-3 px-4 text-center font-mono-spec font-medium ${
                      l.qty_change > 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                    }`}
                  >
                    {l.qty_change > 0 ? `+${l.qty_change}` : l.qty_change}
                  </td>
                  <td className="py-3 px-4 text-center font-mono-spec font-medium text-[#141715]">{l.stock_after}</td>
                  <td className="py-3 px-4 text-xs text-[#4E544F]">
                    <span className="font-mono-spec font-medium text-[#141715]">{l.reference_id}</span> — {l.note}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#4E544F]">{l.actor_name || 'Hệ thống'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Adjust Stock */}
      {adjustItem && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleAdjustSubmit}
            className="bg-white rounded-2xl border border-[#141715]/10 max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-lg font-semibold text-[#141715]">
              Cập nhật kho <span className="font-mono-spec text-[#4E544F]">{adjustItem.sku}</span>
            </h3>
            <p className="text-xs text-[#727973]">
              {adjustItem.product_name} ({adjustItem.variant_name}) · Tồn hiện tại:{' '}
              <span className="font-mono-spec font-medium text-[#141715]">{adjustItem.stock_qty}</span>
            </p>

            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-1">Loại nghiệp vụ</label>
              <select
                value={adjustType}
                onChange={(e) => setAdjustType(e.target.value)}
                className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-medium bg-white"
              >
                <option value="IMPORT">Nhập thêm hàng (IMPORT)</option>
                <option value="ADJUST">Điều chỉnh kiểm kê +/- (ADJUST)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-1">
                Số lượng thay đổi {adjustType === 'ADJUST' ? '(âm hoặc dương)' : '(số dương)'}
              </label>
              <input
                type="number"
                required
                value={adjustQty}
                onChange={(e) => setAdjustQty(e.target.value)}
                className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-mono-spec font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-1">Ghi chú phiếu kho</label>
              <input
                type="text"
                value={adjustNote}
                onChange={(e) => setAdjustNote(e.target.value)}
                placeholder="VD: Nhập lô hàng Technist tháng 12"
                className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                className="h-9 px-4 rounded-lg border border-[#141715]/15 text-sm font-medium text-[#4E544F] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="h-9 px-5 rounded-lg bg-[#111315] text-[#B8FF2C] text-sm font-medium cursor-pointer"
              >
                Lưu phiếu kho
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
