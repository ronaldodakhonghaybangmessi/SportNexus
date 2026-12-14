import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Star,
  ShoppingBag,
  Check,
  ShieldCheck,
  Wrench,
  AlertCircle,
  ChevronRight,
  Minus,
  Plus,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatVND, formatDateTime } from '../utils/format';
import ProductCard from '../components/ProductCard';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [stringOptions, setStringOptions] = useState([]);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);

  // Stringing configurator
  const [enableStringing, setEnableStringing] = useState(false);
  const [stringId, setStringId] = useState('');
  const [tensionKg, setTensionKg] = useState(11.0);
  const [pattern, setPattern] = useState('4 nút');

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [metaError, setMetaError] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Review form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState(null);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    setMetaError(null);
    setFeedback(null);
    setReviewMsg(null);
    Promise.allSettled([apiRequest(`/catalog/products/${slug}`), apiRequest('/catalog/meta')])
      .then(([prodResult, metaResult]) => {
        if (!active) return;
        if (prodResult.status === 'rejected') {
          setProduct(null);
          setLoadError(
            prodResult.reason instanceof Error
              ? prodResult.reason.message
              : 'Không thể tải thông tin sản phẩm.'
          );
          return;
        }

        const prodRes = prodResult.value;
        if (!prodRes.product) {
          setProduct(null);
          setLoadError('Không tìm thấy sản phẩm.');
          return;
        }

        const loadedReviews = prodRes.product.reviews || [];
        const loadedRatingAvg = loadedReviews.length
          ? Number(
              (
                loadedReviews.reduce((total, review) => total + Number(review.rating), 0) /
                loadedReviews.length
              ).toFixed(2)
            )
          : prodRes.product.rating_avg;
        setProduct({
          ...prodRes.product,
          reviews: loadedReviews,
          review_count: loadedReviews.length,
          rating_avg: loadedRatingAvg,
        });
        setRelated(prodRes.related || []);
        if (metaResult.status === 'fulfilled') {
          const options = metaResult.value.stringing_options || [];
          setStringOptions(options);
          setStringId(options.length > 0 ? String(options[0].id) : '');
        } else {
          setStringOptions([]);
          setStringId('');
          setMetaError(
            metaResult.reason instanceof Error
              ? metaResult.reason.message
              : 'Không thể tải danh sách cước đan.'
          );
        }
        const firstInStock =
          prodRes.product.variants.find((v) => v.stock_qty > 0) || prodRes.product.variants[0] || null;
        setSelectedVariant(firstInStock);
        setQuantity(1);
        setEnableStringing(false);
      })
      .catch((err) => {
        if (active) {
          setProduct(null);
          setLoadError(err instanceof Error ? err.message : 'Không thể tải thông tin sản phẩm.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, loadAttempt]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="h-[520px] bg-[#EEF0EC] rounded-2xl" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto my-20 p-10 bg-white rounded-2xl border border-[#141715]/10 text-center">
        <h2 className="text-xl font-semibold text-[#141715] mb-3">
          {loadError || 'Không tìm thấy sản phẩm'}
        </h2>
        <div className="flex items-center justify-center gap-4 text-sm font-medium">
          {loadError && (
            <button
              type="button"
              onClick={() => setLoadAttempt((attempt) => attempt + 1)}
              className="text-[#3F6212] hover:underline cursor-pointer"
            >
              Thử tải lại
            </button>
          )}
          <Link to="/products" className="text-[#141715] hover:underline">
            Quay lại danh sách sản phẩm
          </Link>
        </div>
      </div>
    );
  }

  const isRacket = product.category_slug === 'vot-cau-long';
  const reviews = product.reviews || [];
  const baseUnitPrice = (product.sale_price ?? product.base_price) + (selectedVariant?.price_delta || 0);
  const selectedStringObj = enableStringing
    ? stringOptions.find((s) => String(s.id) === String(stringId))
    : null;
  const stringingPrice = selectedStringObj ? selectedStringObj.price : 0;
  const totalPerUnit = baseUnitPrice + stringingPrice;

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/auth', { state: { from: `/products/${slug}` } });
      return;
    }
    if (!selectedVariant) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      await addToCart({
        variant_id: selectedVariant.id,
        quantity,
        stringing_option_id: enableStringing && selectedStringObj ? selectedStringObj.id : null,
        string_tension_kg: enableStringing && selectedStringObj ? Number(tensionKg) : null,
        string_pattern: enableStringing && selectedStringObj ? pattern : null,
      });
      setFeedback({ type: 'success', text: 'Đã thêm vào giỏ hàng' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (reviewSubmitting) return;
    setReviewSubmitting(true);
    setReviewMsg(null);
    try {
      const res = await apiRequest(`/catalog/products/${product.id}/reviews`, {
        method: 'POST',
        body: { rating: reviewRating, comment: reviewComment },
      });
      setProduct((prev) => {
        if (!prev || prev.id !== product.id) return prev;
        const nextReviews = [res.review, ...(prev.reviews || [])];
        const nextRatingAvg =
          nextReviews.reduce((total, review) => total + Number(review.rating), 0) / nextReviews.length;
        return {
          ...prev,
          reviews: nextReviews,
          review_count: nextReviews.length,
          rating_avg: Number(nextRatingAvg.toFixed(2)),
        };
      });
      setReviewComment('');
      setReviewMsg({ type: 'success', text: 'Đã ghi nhận đánh giá của bạn' });
    } catch (err) {
      setReviewMsg({ type: 'error', text: err.message });
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[#727973] mb-6">
        <Link to="/" className="hover:text-[#141715]">Trang chủ</Link>
        <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
        <Link to={`/products?category=${product.category_slug}`} className="hover:text-[#141715]">
          {product.category_name}
        </Link>
        <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
        <span className="text-[#141715] font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Product Section */}
      <div className="grid lg:grid-cols-12 gap-8 bg-white rounded-2xl border border-[#141715]/10 p-6">
        {/* Image */}
        <div className="lg:col-span-5">
          <div className="aspect-square rounded-xl bg-[#F1F3EF] border border-[#141715]/8 p-6 flex items-center justify-center overflow-hidden">
            <img src={product.image_url} alt={product.name} className="w-full h-full object-contain" />
          </div>
        </div>

        {/* Info & Config */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <div className="flex items-center gap-3 text-xs mb-2">
              <span className="px-2 py-0.5 rounded bg-[#111315] text-[#B8FF2C] font-medium">
                {product.brand_name}
              </span>
              <span className="font-mono-spec text-[#727973]">
                SKU {selectedVariant?.sku || product.sku_prefix}
              </span>
              <span className="font-mono-spec flex items-center gap-1 text-[#4E544F] ml-auto">
                <Star className="w-4 h-4 text-[#D97706] fill-current" strokeWidth={1.5} />
                {Number(product.rating_avg).toFixed(1)} ({reviews.length})
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141715]">
              {product.name}
            </h1>
            <p className="text-[#4E544F] text-sm mt-2 leading-relaxed">{product.short_desc}</p>
          </div>

          {/* Price */}
          <div className="flex flex-wrap items-baseline gap-3 pb-4 border-b border-[#141715]/8">
            <span className="font-mono-spec text-3xl font-medium text-[#141715]">
              {formatVND(totalPerUnit)}
            </span>
            {product.sale_price && product.sale_price < product.base_price && (
              <span className="font-mono-spec text-sm text-[#727973] line-through">
                {formatVND(product.base_price + (selectedVariant?.price_delta || 0))}
              </span>
            )}
            {stringingPrice > 0 && (
              <span className="font-mono-spec text-xs px-2 py-0.5 rounded bg-[#EEF0EC] text-[#3F6212] border border-[#4D7C0F]/20">
                +{formatVND(stringingPrice)} công & cước
              </span>
            )}
          </div>

          {/* Variant selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#4E544F]">
                Phiên bản / Trọng lượng / Size
              </span>
              {selectedVariant && (
                <span
                  className={`font-mono-spec text-xs font-medium ${
                    selectedVariant.stock_qty > 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                  }`}
                >
                  {selectedVariant.stock_qty > 0
                    ? `Còn ${selectedVariant.stock_qty} sản phẩm`
                    : 'Tạm hết hàng'}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => {
                const isSelected = selectedVariant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariant(v);
                      setQuantity(1);
                    }}
                    className={`h-10 px-4 rounded-lg border text-sm font-medium transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-[#111315] text-[#B8FF2C] border-[#111315]'
                        : v.stock_qty === 0
                        ? 'bg-[#F6F7F5] text-[#727973] border-[#141715]/10 line-through'
                        : 'bg-white text-[#141715] border-[#141715]/15 hover:border-[#141715]/40'
                    }`}
                  >
                    {v.variant_name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Stringing Configurator (for Rackets) */}
          {isRacket && stringOptions.length > 0 && (
            <div className="rounded-xl bg-[#F6F7F5] border border-[#141715]/10 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#4E544F]" strokeWidth={1.5} />
                  <span className="font-medium text-sm text-[#141715]">Cấu hình đan vợt điện tử</span>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableStringing}
                    onChange={(e) => setEnableStringing(e.target.checked)}
                    className="w-4 h-4 accent-[#111315]"
                  />
                  <span className="text-xs font-medium text-[#141715]">Đan vợt ngay</span>
                </label>
              </div>

              {enableStringing && (
                <div className="space-y-4 pt-3 border-t border-[#141715]/8">
                  <div>
                    <label className="block text-xs text-[#4E544F] mb-1">Loại cước đan</label>
                    <select
                      value={stringId}
                      onChange={(e) => setStringId(e.target.value)}
                      className="w-full h-10 bg-white border border-[#141715]/15 rounded-lg px-3 text-sm font-medium text-[#141715]"
                    >
                      {stringOptions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.gauge}) — +{formatVND(s.price)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[#4E544F]">Lực căng</span>
                        <span className="font-mono-spec font-medium text-[#141715]">
                          {tensionKg.toFixed(1)} kg · {(tensionKg * 2.20462).toFixed(1)} lbs
                        </span>
                      </div>
                      <input
                        type="range"
                        min="9.0"
                        max="13.5"
                        step="0.5"
                        value={tensionKg}
                        onChange={(e) => setTensionKg(Number(e.target.value))}
                        className="w-full accent-[#111315]"
                      />
                      <div className="flex justify-between font-mono-spec text-[11px] text-[#727973] mt-1">
                        <span>9.0</span>
                        <span>10.5</span>
                        <span>12.0</span>
                        <span>13.5</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-[#4E544F] mb-1">Kiểu đan</label>
                      <div className="grid grid-cols-2 gap-2">
                        {['4 nút', '2 nút'].map((pt) => (
                          <button
                            key={pt}
                            type="button"
                            onClick={() => setPattern(pt)}
                            className={`h-9 rounded-lg text-xs font-medium border transition-colors duration-150 cursor-pointer ${
                              pattern === pt
                                ? 'bg-[#111315] text-[#B8FF2C] border-[#111315]'
                                : 'bg-white text-[#4E544F] border-[#141715]/15'
                            }`}
                          >
                            {pt} {pt === '4 nút' ? '(Pro)' : ''}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quantity & Add to cart */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center h-11 border border-[#141715]/15 rounded-xl bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="h-full px-3 text-[#4E544F] hover:text-[#141715] hover:bg-[#F6F7F5] rounded-l-xl cursor-pointer"
                aria-label="Giảm số lượng"
              >
                <Minus className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <span className="font-mono-spec px-4 text-sm font-medium text-[#141715]">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(selectedVariant?.stock_qty || 1, q + 1))}
                className="h-full px-3 text-[#4E544F] hover:text-[#141715] hover:bg-[#F6F7F5] rounded-r-xl cursor-pointer"
                aria-label="Tăng số lượng"
              >
                <Plus className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <button
              type="button"
              disabled={!selectedVariant || selectedVariant.stock_qty <= 0 || submitting}
              onClick={handleAddToCart}
              className="flex-1 min-w-[220px] h-11 inline-flex items-center justify-center gap-2 px-6 rounded-xl bg-[#111315] hover:bg-[#22262B] disabled:bg-[#EEF0EC] text-[#B8FF2C] disabled:text-[#727973] font-semibold text-sm transition-colors duration-150 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
              {submitting ? 'Đang xử lý' : selectedVariant?.stock_qty > 0 ? 'Thêm vào giỏ hàng' : 'Hết hàng'}
            </button>
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-xl text-sm font-medium flex items-center justify-between gap-2 ${
                feedback.type === 'success'
                  ? 'bg-[#DCFCE7]/80 text-[#166534] border border-[#15803D]/25'
                  : 'bg-[#FEE2E2]/80 text-[#991B1B] border border-[#DC2626]/25'
              }`}
            >
              <span className="flex items-center gap-2">
                {feedback.type === 'success' ? (
                  <Check className="w-4 h-4" strokeWidth={1.5} />
                ) : (
                  <AlertCircle className="w-4 h-4" strokeWidth={1.5} />
                )}
                {feedback.text}
              </span>
              {feedback.type === 'success' && (
                <Link to="/cart" className="underline font-semibold">
                  Xem giỏ hàng
                </Link>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-[#727973] pt-1">
            <ShieldCheck className="w-4 h-4 text-[#4E544F]" strokeWidth={1.5} />
            Chính hãng 100%, kiểm tra hàng trước khi thanh toán
          </div>
        </div>
      </div>

      {isRacket && metaError && (
        <p role="alert" className="mt-4 rounded-xl border border-[#D97706]/30 bg-[#FEF3C7]/70 p-3 text-sm text-[#92400E]">
          Không tải được tùy chọn đan vợt: {metaError}
        </p>
      )}

      {/* Technical Specs & Description */}
      <div className="grid lg:grid-cols-12 gap-8 mt-8">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#141715]/10 p-6 space-y-3">
          <h2 className="text-lg font-semibold text-[#141715]">Mô tả chi tiết</h2>
          <p className="text-[#4E544F] text-sm leading-relaxed">{product.description}</p>
        </div>

        {product.racket_spec && (
          <div className="lg:col-span-5 bg-[#111315] text-[#F2F4F2] rounded-2xl border border-white/10 p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#B8FF2C]">
              Thông số kỹ thuật vợt
            </h2>
            <dl className="divide-y divide-white/8 text-sm">
              {[
                ['Lối đánh phù hợp', product.racket_spec.play_style],
                ['Điểm cân bằng', product.racket_spec.balance_point],
                ['Độ cứng thân vợt', product.racket_spec.shaft_stiffness],
                ['Trọng lượng', product.racket_spec.weight_class],
                ['Mức căng tối đa', product.racket_spec.max_tension],
                ['Chiều dài tổng thể', `${product.racket_spec.length_mm} mm`],
                ['Vật liệu khung', product.racket_spec.frame_material],
                ['Vật liệu đũa', product.racket_spec.shaft_material],
              ].map(([k, v]) => (
                <div key={k} className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#A5ABA6]">{k}</dt>
                  <dd className="font-mono-spec text-right text-[#F2F4F2]">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      {/* Reviews */}
      <div className="bg-white rounded-2xl border border-[#141715]/10 p-6 mt-8 space-y-6">
        <h2 className="text-lg font-semibold text-[#141715]">
          Đánh giá từ khách hàng <span className="font-mono-spec text-[#727973]">({reviews.length})</span>
        </h2>

        {user && (
          <form onSubmit={handleReviewSubmit} className="bg-[#F6F7F5] rounded-xl p-4 border border-[#141715]/8 space-y-3">
            <div className="flex items-center gap-4">
              <span className="text-xs font-medium text-[#4E544F]">Đánh giá của bạn</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`${star} sao`}
                    aria-pressed={star === reviewRating}
                    className={`cursor-pointer ${star <= reviewRating ? 'text-[#D97706]' : 'text-[#B8BEB9]'}`}
                  >
                    <Star className="w-4 h-4 fill-current" strokeWidth={1.5} />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Chia sẻ cảm nhận thực tế về sản phẩm"
                required
                className="flex-1 h-10 bg-white border border-[#141715]/15 rounded-lg px-3 text-sm text-[#141715]"
              />
              <button
                type="submit"
                disabled={reviewSubmitting}
                className="h-10 px-5 rounded-lg bg-[#111315] text-[#B8FF2C] font-medium text-sm hover:bg-[#22262B] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {reviewSubmitting ? 'Đang gửi' : 'Gửi đánh giá'}
              </button>
            </div>
            {reviewMsg && (
              <p className={`text-xs font-medium ${reviewMsg.type === 'success' ? 'text-[#15803D]' : 'text-[#DC2626]'}`}>
                {reviewMsg.text}
              </p>
            )}
          </form>
        )}

        <div className="divide-y divide-[#141715]/8">
          {reviews.length === 0 ? (
            <p className="text-sm text-[#727973]">Chưa có đánh giá nào cho sản phẩm này.</p>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="py-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm text-[#141715]">{rev.author_name}</span>
                  <span className="font-mono-spec text-xs text-[#727973]">{formatDateTime(rev.created_at)}</span>
                </div>
                <div className="flex gap-1 text-[#D97706]">
                  {[...Array(rev.rating)].map((_, idx) => (
                    <Star key={idx} className="w-3.5 h-3.5 fill-current" strokeWidth={1.5} />
                  ))}
                </div>
                <p className="text-sm text-[#4E544F]">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <div className="mt-12">
          <h2 className="text-xl font-semibold text-[#141715] mb-6">
            Sản phẩm cùng danh mục
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
