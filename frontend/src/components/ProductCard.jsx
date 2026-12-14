import React from 'react';
import { Link } from 'react-router-dom';
import { Star, ArrowUpRight } from 'lucide-react';
import { formatVND } from '../utils/format';

export default function ProductCard({ product }) {
  const effectivePrice = product.sale_price ?? product.base_price;
  const hasDiscount = product.sale_price && product.sale_price < product.base_price;
  const discountPct = hasDiscount
    ? Math.round(((product.base_price - product.sale_price) / product.base_price) * 100)
    : 0;

  return (
    <Link
      to={`/products/${product.slug}`}
      className="group bg-white rounded-2xl border border-[#141715]/10 overflow-hidden hover:border-[#141715]/25 transition-colors duration-150 flex flex-col"
    >
      {/* Image tray */}
      <div className="relative aspect-square bg-[#F1F3EF] overflow-hidden p-4">
        <img
          src={product.image_url}
          alt={product.name}
          className="w-full h-full object-contain"
        />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1">
          {hasDiscount && (
            <span className="font-mono-spec px-2 py-0.5 rounded bg-[#111315] text-[#B8FF2C] text-xs font-medium">
              -{discountPct}%
            </span>
          )}
          {product.is_featured === 1 && (
            <span className="px-2 py-0.5 rounded bg-white/95 border border-[#141715]/10 text-[#141715] text-xs font-medium">
              Nổi bật
            </span>
          )}
        </div>

        <div className="absolute top-3 right-3">
          {product.total_stock <= 0 ? (
            <span className="px-2 py-0.5 rounded bg-[#FEE2E2] text-[#991B1B] text-xs font-medium">
              Hết hàng
            </span>
          ) : product.total_stock <= 5 ? (
            <span className="font-mono-spec px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-xs font-medium">
              Còn {product.total_stock}
            </span>
          ) : null}
        </div>

        <div className="absolute bottom-3 right-3 w-8 h-8 rounded-lg bg-white/95 border border-[#141715]/10 text-[#141715] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150">
          <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between text-xs text-[#727973] mb-1">
            <span className="font-medium text-[#4E544F]">{product.brand_name}</span>
            <span className="font-mono-spec flex items-center gap-1 text-[#4E544F]">
              <Star className="w-3.5 h-3.5 text-[#D97706] fill-current" strokeWidth={1.5} />
              {Number(product.rating_avg || 5).toFixed(1)}
            </span>
          </div>

          <h3 className="font-medium text-[#141715] text-base leading-snug line-clamp-2 group-hover:text-[#3F6212] transition-colors duration-150">
            {product.name}
          </h3>

          {product.play_style && (
            <div className="flex flex-wrap gap-2 mt-2">
              <span className="px-2 py-0.5 rounded bg-[#EEF0EC] text-[#4E544F] text-xs">
                {product.balance_point}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#EEF0EC] text-[#4E544F] text-xs">
                Thân {product.shaft_stiffness.toLowerCase()}
              </span>
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-[#141715]/8 flex items-baseline gap-2">
          <span className="font-mono-spec text-base font-medium text-[#141715]">
            {formatVND(effectivePrice)}
          </span>
          {hasDiscount && (
            <span className="font-mono-spec text-xs text-[#727973] line-through">
              {formatVND(product.base_price)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
