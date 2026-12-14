import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, Tag, ShoppingBag, ArrowRight, Wrench, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiRequest } from '../api/client';
import { formatVND } from '../utils/format';

export default function CartCheckoutPage() {
  const { user } = useAuth();
  const { cart, updateItemQty, removeItem, refreshCart } = useCart();
  const navigate = useNavigate();

  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherMsg, setVoucherMsg] = useState(null);

  const [receiverName, setReceiverName] = useState(user?.full_name || '');
  const [receiverPhone, setReceiverPhone] = useState(user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [customerNote, setCustomerNote] = useState('');

  const [checkoutError, setCheckoutError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto my-20 p-8 bg-white rounded-2xl border border-[#141715]/10 text-center space-y-4">
        <ShoppingBag className="w-8 h-8 mx-auto text-[#727973]" strokeWidth={1.5} />
        <h2 className="text-xl font-semibold text-[#141715]">Đăng nhập để xem giỏ hàng</h2>
        <p className="text-sm text-[#4E544F]">Giỏ hàng của bạn được lưu đồng bộ trên hệ thống SportNexus.</p>
        <Link
          to="/auth"
          state={{ from: '/cart' }}
          className="inline-flex items-center h-10 px-6 rounded-xl bg-[#111315] text-[#B8FF2C] font-semibold text-sm"
        >
          Đăng nhập
        </Link>
      </div>
    );
  }

  const discountAmount = appliedVoucher ? appliedVoucher.discount_amount : 0;
  const afterDiscount = Math.max(0, cart.subtotal - discountAmount);
  const shippingFee = cart.items.length === 0 ? 0 : afterDiscount >= 1500000 ? 0 : 30000;
  const grandTotal = afterDiscount + shippingFee;

  const handleApplyVoucher = async () => {
    setVoucherMsg(null);
    try {
      const data = await apiRequest('/cart/validate-voucher', {
        method: 'POST',
        body: { code: voucherInput, subtotal: cart.subtotal },
      });
      setAppliedVoucher({ ...data.voucher, discount_amount: data.discount_amount });
      setVoucherMsg({ type: 'success', text: `Áp dụng mã ${data.voucher.code}: -${formatVND(data.discount_amount)}` });
    } catch (err) {
      setAppliedVoucher(null);
      setVoucherMsg({ type: 'error', text: err.message });
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setCheckoutError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/orders', {
        method: 'POST',
        body: {
          receiver_name: receiverName,
          receiver_phone: receiverPhone,
          shipping_address: shippingAddress,
          payment_method: paymentMethod,
          voucher_code: appliedVoucher?.code || null,
          customer_note: customerNote,
        },
      });
      await refreshCart();
      navigate('/account', { state: { newOrderCode: res.order.order_code } });
    } catch (err) {
      setCheckoutError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto my-20 p-10 bg-white rounded-2xl border border-[#141715]/10 text-center space-y-4">
        <ShoppingBag className="w-8 h-8 mx-auto text-[#727973]" strokeWidth={1.5} />
        <h2 className="text-xl font-semibold text-[#141715]">Giỏ hàng đang trống</h2>
        <p className="text-sm text-[#4E544F]">Chọn vợt cầu lông, giày thi đấu hoặc phụ kiện để bắt đầu đặt hàng.</p>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#111315] text-[#B8FF2C] font-semibold text-sm"
        >
          Tiếp tục mua sắm
          <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-semibold tracking-tight text-[#141715] mb-8">
        Giỏ hàng & thanh toán
      </h1>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Cart Items */}
        <div className="lg:col-span-7 space-y-4">
          {cart.items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-[#141715]/10 p-4 flex gap-4 items-center"
            >
              <Link to={`/products/${item.product_slug}`} className="w-24 h-24 rounded-xl bg-[#F1F3EF] p-2 shrink-0">
                <img src={item.image_url} alt={item.product_name} className="w-full h-full object-contain" />
              </Link>

              <div className="flex-1 min-w-0 space-y-1">
                <Link
                  to={`/products/${item.product_slug}`}
                  className="font-medium text-[#141715] hover:text-[#3F6212] line-clamp-1 transition-colors duration-150"
                >
                  {item.product_name}
                </Link>
                <div className="text-xs text-[#727973]">
                  <span>{item.variant_name}</span>
                  <span className="mx-1.5">·</span>
                  <span className="font-mono-spec">{item.sku}</span>
                </div>

                {item.stringing_name && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F6F7F5] border border-[#141715]/10 text-[#141715] text-xs font-medium mt-1">
                    <Wrench className="w-3.5 h-3.5 text-[#4E544F]" strokeWidth={1.5} />
                    <span>{item.stringing_name}</span>
                    <span className="font-mono-spec text-[#4E544F]">
                      · {item.string_tension_kg} kg · {item.string_pattern} (+{formatVND(item.stringing_price)})
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <div className="inline-flex items-center h-8 border border-[#141715]/15 rounded-lg">
                    <button
                      type="button"
                      onClick={() => (item.quantity > 1 ? updateItemQty(item.id, item.quantity - 1) : removeItem(item.id))}
                      className="h-full px-2 text-[#4E544F] hover:bg-[#F6F7F5] rounded-l-lg cursor-pointer"
                      aria-label="Giảm số lượng"
                    >
                      <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                    <span className="font-mono-spec px-3 text-sm font-medium text-[#141715]">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateItemQty(item.id, item.quantity + 1)}
                      disabled={item.quantity >= item.stock_qty}
                      className="h-full px-2 text-[#4E544F] hover:bg-[#F6F7F5] disabled:opacity-40 rounded-r-lg cursor-pointer"
                      aria-label="Tăng số lượng"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono-spec font-medium text-[#141715]">{formatVND(item.line_total)}</span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 text-[#727973] hover:text-[#DC2626] transition-colors duration-150 cursor-pointer"
                      title="Xóa"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Voucher box */}
          <div className="bg-white rounded-2xl border border-[#141715]/10 p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-[#141715]">
              <Tag className="w-4 h-4 text-[#4E544F]" strokeWidth={1.5} />
              <span>Mã giảm giá</span>
              <span className="font-mono-spec text-xs text-[#727973]">(SPORTNEXUS10, NEWPLAYER100K)</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={voucherInput}
                onChange={(e) => setVoucherInput(e.target.value)}
                placeholder="Nhập mã giảm giá"
                className="flex-1 h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-mono-spec uppercase text-[#141715]"
              />
              <button
                type="button"
                onClick={handleApplyVoucher}
                className="h-10 px-5 rounded-lg bg-[#111315] text-[#B8FF2C] font-medium text-sm hover:bg-[#22262B] transition-colors duration-150 cursor-pointer"
              >
                Áp dụng
              </button>
            </div>
            {voucherMsg && (
              <p
                className={`text-xs font-medium flex items-center gap-1.5 ${
                  voucherMsg.type === 'success' ? 'text-[#15803D]' : 'text-[#DC2626]'
                }`}
              >
                {voucherMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                ) : (
                  <AlertCircle className="w-4 h-4" strokeWidth={1.5} />
                )}
                {voucherMsg.text}
              </p>
            )}
          </div>
        </div>

        {/* Checkout Form */}
        <form onSubmit={handleCheckout} className="lg:col-span-5 bg-white rounded-2xl border border-[#141715]/10 p-6 space-y-5">
          <h2 className="text-lg font-semibold text-[#141715]">Thông tin giao hàng</h2>

          {checkoutError && (
            <div className="p-3 rounded-xl bg-[#FEE2E2]/80 border border-[#DC2626]/25 text-[#991B1B] text-sm font-medium">
              {checkoutError}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-1">Người nhận *</label>
              <input
                type="text"
                required
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm text-[#141715]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-1">Số điện thoại *</label>
              <input
                type="tel"
                required
                value={receiverPhone}
                onChange={(e) => setReceiverPhone(e.target.value)}
                className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-mono-spec text-[#141715]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-1">Địa chỉ nhận hàng *</label>
              <textarea
                rows={2}
                required
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                className="w-full border border-[#141715]/15 rounded-lg px-3 py-2 text-sm text-[#141715]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-1">Phương thức thanh toán</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm font-medium text-[#141715] bg-white"
              >
                <option value="COD">Thanh toán khi nhận hàng (COD)</option>
                <option value="BANK_TRANSFER">Chuyển khoản ngân hàng QR</option>
                <option value="VNPAY_MOCK">Ví điện tử / VNPAY (Thanh toán ngay)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-1">Ghi chú cho shop / thợ đan vợt</label>
              <input
                type="text"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="VD: Giao giờ hành chính, quấn thêm cốt"
                className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm text-[#141715]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#141715]/10 space-y-2 text-sm">
            <div className="flex justify-between text-[#4E544F]">
              <span>Tạm tính ({cart.total_items} sản phẩm)</span>
              <span className="font-mono-spec font-medium text-[#141715]">{formatVND(cart.subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#15803D] font-medium">
                <span>Giảm giá ({appliedVoucher.code})</span>
                <span className="font-mono-spec">-{formatVND(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#4E544F]">
              <span>Phí vận chuyển</span>
              <span className="font-mono-spec font-medium text-[#141715]">
                {shippingFee === 0 ? 'Miễn phí' : formatVND(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#141715] pt-3 border-t border-[#141715]/10">
              <span>Tổng thanh toán</span>
              <span className="font-mono-spec text-lg">{formatVND(grandTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-[#111315] hover:bg-[#22262B] text-[#B8FF2C] font-semibold text-sm transition-colors duration-150 cursor-pointer"
          >
            {submitting ? 'Đang tạo đơn hàng' : 'Xác nhận đặt hàng'}
          </button>
        </form>
      </div>
    </div>
  );
}
