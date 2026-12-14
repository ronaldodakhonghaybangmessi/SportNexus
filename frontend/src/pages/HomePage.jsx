import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { apiRequest } from '../api/client';
import ProductCard from '../components/ProductCard';

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([apiRequest('/catalog/products?featured=1'), apiRequest('/catalog/meta')])
      .then(([prodData, metaData]) => {
        setFeatured(prodData.products.slice(0, 8));
        setCategories(metaData.categories);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero section */}
      <section className="relative bg-[#111315] text-[#F2F4F2] overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <img
            src="/images/hero-badminton.jpg"
            alt="Vợt cầu lông khung carbon trên mặt sân tối"
            className="w-full h-full object-cover object-right opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#111315] via-[#111315]/88 to-[#111315]/20" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-xl space-y-6">
            <p className="font-mono-spec text-xs text-[#A5ABA6]">
              Technist × SportNexus · Bộ sưu tập 2026
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.06] tracking-[-0.025em] text-[#F2F4F2]">
              Vợt chuẩn thông số
              <br />
              Căng đúng từng nửa cân
            </h1>

            <p className="text-[#A5ABA6] text-base sm:text-lg leading-relaxed max-w-lg">
              Lọc vợt theo điểm cân bằng và độ cứng thân, sau đó đặt trước loại cước, lực căng từ 9.0 đến 13.5 kg và kiểu đan 4 nút ngay trong đơn hàng.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/products?category=vot-cau-long"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-[#B8FF2C] hover:bg-[#C6FF54] text-[#111315] font-semibold text-sm transition-colors duration-150"
              >
                Chọn vợt theo lối đánh
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>
              <Link
                to="/products"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-[#181B1F] hover:bg-[#22262B] border border-white/12 text-[#F2F4F2] font-medium text-sm transition-colors duration-150"
              >
                Xem toàn bộ cửa hàng
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Category strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/products?category=${cat.slug}`}
              className="bg-white rounded-xl p-4 border border-[#141715]/10 hover:border-[#141715]/30 transition-colors duration-150 group flex flex-col justify-between gap-2"
            >
              <span className="font-mono-spec text-xs text-[#727973]">
                {cat.product_count} mẫu
              </span>
              <div className="font-medium text-sm text-[#141715] flex items-center justify-between gap-2">
                <span>{cat.name}</span>
                <ArrowRight
                  className="w-4 h-4 text-[#727973] group-hover:text-[#141715] transition-colors duration-150 shrink-0"
                  strokeWidth={1.5}
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="font-mono-spec text-xs text-[#727973]">Bộ sưu tập nổi bật</p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141715] mt-1">
              Trang bị thi đấu hàng đầu
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#141715] hover:text-[#3F6212] transition-colors duration-150"
          >
            Xem tất cả sản phẩm
            <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-96 bg-[#EEF0EC] rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Stringing lab showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="bg-[#111315] rounded-2xl p-6 sm:p-10 text-[#F2F4F2] border border-white/10">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="font-mono-spec text-xs text-[#B8FF2C]">
                SportNexus Stringing Lab
              </p>
              <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-snug">
                Đan vợt 4 nút điện tử ngay khi đặt hàng
              </h3>
              <p className="text-[#A5ABA6] text-sm sm:text-base leading-relaxed">
                Chọn loại cước như Technist T-Blast 66, Yonex Exbolt 63 hoặc BG65 Ti, chỉnh lực căng từ 9.0 kg đến 13.5 kg theo bước 0.5 kg và kiểu đan 2 nút hoặc 4 nút. Kỹ thuật viên hoàn thiện trước khi bàn giao vận chuyển.
              </p>
              <div className="pt-2">
                <Link
                  to="/products?category=vot-cau-long"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#B8FF2C] hover:bg-[#C6FF54] text-[#111315] font-semibold text-sm transition-colors duration-150"
                >
                  Chọn vợt và cấu hình cước
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </Link>
              </div>
            </div>

            {/* Coded tension calibration preview */}
            <div className="lg:col-span-6 bg-[#181B1F] border border-white/10 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-white/8 pb-4">
                <div>
                  <div className="text-xs text-[#78807A]">Cấu hình mẫu trên máy đan</div>
                  <div className="text-sm font-medium text-[#F2F4F2] mt-0.5">
                    Exbolt 63 · 4 nút thi đấu
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono-spec text-2xl font-medium text-[#B8FF2C]">
                    11.5 kg
                  </div>
                  <div className="font-mono-spec text-xs text-[#78807A]">25.4 lbs</div>
                </div>
              </div>

              {/* Tension gauge bar */}
              <div className="space-y-2">
                <div className="relative h-2 rounded bg-[#22262B] overflow-hidden">
                  <div className="h-full w-[56%] bg-[#B8FF2C] rounded" />
                </div>
                <div className="flex justify-between font-mono-spec text-xs text-[#78807A]">
                  <span>9.0 kg</span>
                  <span>10.5 kg</span>
                  <span className="text-[#F2F4F2]">11.5 kg</span>
                  <span>13.5 kg</span>
                </div>
              </div>

              <dl className="divide-y divide-white/8 text-sm">
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="text-[#A5ABA6]">Sai số máy đan điện tử</dt>
                  <dd className="font-mono-spec text-[#F2F4F2]">±0.2 kg</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="text-[#A5ABA6]">Bảo hành khung vợt chính hãng</dt>
                  <dd className="font-mono-spec text-[#F2F4F2]">90 ngày</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="text-[#A5ABA6]">Mã ưu đãi toàn đơn</dt>
                  <dd className="font-mono-spec text-[#B8FF2C]">SPORTNEXUS10 (-10%)</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
