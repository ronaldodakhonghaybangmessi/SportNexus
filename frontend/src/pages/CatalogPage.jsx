import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, RotateCcw, Search } from 'lucide-react';
import { apiRequest } from '../api/client';
import ProductCard from '../components/ProductCard';

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [meta, setMeta] = useState({ categories: [], brands: [], racket_filters: {} });
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const category = searchParams.get('category') || 'all';
  const brand = searchParams.get('brand') || 'all';
  const q = searchParams.get('q') || '';
  const play_style = searchParams.get('play_style') || '';
  const balance_point = searchParams.get('balance_point') || '';
  const shaft_stiffness = searchParams.get('shaft_stiffness') || '';
  const sort = searchParams.get('sort') || 'newest';

  useEffect(() => {
    apiRequest('/catalog/meta').then(setMeta);
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category && category !== 'all') params.set('category', category);
    if (brand && brand !== 'all') params.set('brand', brand);
    if (q) params.set('q', q);
    if (play_style) params.set('play_style', play_style);
    if (balance_point) params.set('balance_point', balance_point);
    if (shaft_stiffness) params.set('shaft_stiffness', shaft_stiffness);
    if (sort) params.set('sort', sort);

    apiRequest(`/catalog/products?${params.toString()}`)
      .then((data) => setProducts(data.products))
      .finally(() => setLoading(false));
  }, [category, brand, q, play_style, balance_point, shaft_stiffness, sort]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="font-mono-spec text-xs text-[#727973]">Cửa hàng SportNexus</p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#141715] mt-1">
            Danh mục thiết bị cầu lông
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="h-10 bg-white border border-[#141715]/15 rounded-lg px-3 text-sm font-medium text-[#141715] focus:outline-none focus:border-[#141715]"
          >
            <option value="newest">Nổi bật & mới nhất</option>
            <option value="price_asc">Giá: thấp đến cao</option>
            <option value="price_desc">Giá: cao đến thấp</option>
            <option value="rating">Đánh giá cao nhất</option>
          </select>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Sidebar filters */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="bg-white rounded-2xl border border-[#141715]/10 p-5 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#141715]/8">
              <div className="flex items-center gap-2 font-medium text-sm text-[#141715]">
                <SlidersHorizontal className="w-4 h-4 text-[#4E544F]" strokeWidth={1.5} />
                Bộ lọc
              </div>
              <button
                onClick={resetFilters}
                className="text-xs font-medium text-[#727973] hover:text-[#141715] flex items-center gap-1 transition-colors duration-150 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                Đặt lại
              </button>
            </div>

            {/* Search in filter */}
            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-2">Từ khóa</label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#727973] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => updateFilter('q', e.target.value)}
                  placeholder="Tên vợt, mã SKU"
                  className="w-full h-9 border border-[#141715]/15 rounded-lg pl-9 pr-3 text-sm text-[#141715] placeholder:text-[#727973] focus:outline-none focus:border-[#141715]"
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-2">Danh mục</label>
              <div className="space-y-1">
                <button
                  onClick={() => updateFilter('category', 'all')}
                  className={`w-full text-left h-9 px-3 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer ${
                    category === 'all'
                      ? 'bg-[#111315] text-[#F2F4F2]'
                      : 'text-[#4E544F] hover:bg-[#EEF0EC] hover:text-[#141715]'
                  }`}
                >
                  Tất cả sản phẩm
                </button>
                {meta.categories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => updateFilter('category', c.slug)}
                    className={`w-full text-left h-9 px-3 rounded-lg text-sm font-medium flex justify-between items-center transition-colors duration-150 cursor-pointer ${
                      category === c.slug
                        ? 'bg-[#111315] text-[#F2F4F2]'
                        : 'text-[#4E544F] hover:bg-[#EEF0EC] hover:text-[#141715]'
                    }`}
                  >
                    <span>{c.name}</span>
                    <span className={`font-mono-spec text-xs ${category === c.slug ? 'text-[#B8FF2C]' : 'text-[#727973]'}`}>
                      {c.product_count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Brand */}
            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-2">Thương hiệu</label>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => updateFilter('brand', 'all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 cursor-pointer ${
                    brand === 'all'
                      ? 'bg-[#111315] text-[#F2F4F2] border-[#111315]'
                      : 'bg-white text-[#4E544F] border-[#141715]/12 hover:border-[#141715]/30'
                  }`}
                >
                  Tất cả
                </button>
                {meta.brands.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => updateFilter('brand', b.slug)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 cursor-pointer ${
                      brand === b.slug
                        ? 'bg-[#111315] text-[#B8FF2C] border-[#111315]'
                        : 'bg-white text-[#4E544F] border-[#141715]/12 hover:border-[#141715]/30'
                    }`}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Racket technical filters */}
            <div className="pt-4 border-t border-[#141715]/8 space-y-3">
              <div className="text-xs font-medium text-[#141715]">
                Thông số vợt cầu lông
              </div>

              <div>
                <label className="block text-xs text-[#727973] mb-1">Lối đánh</label>
                <select
                  value={play_style}
                  onChange={(e) => updateFilter('play_style', e.target.value)}
                  className="w-full h-9 border border-[#141715]/15 rounded-lg px-3 text-sm text-[#141715] bg-white"
                >
                  <option value="">Tất cả lối đánh</option>
                  {(meta.racket_filters?.play_styles || []).map((ps) => (
                    <option key={ps} value={ps}>
                      {ps}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#727973] mb-1">Điểm cân bằng</label>
                <select
                  value={balance_point}
                  onChange={(e) => updateFilter('balance_point', e.target.value)}
                  className="w-full h-9 border border-[#141715]/15 rounded-lg px-3 text-sm text-[#141715] bg-white"
                >
                  <option value="">Tất cả</option>
                  {(meta.racket_filters?.balance_points || []).map((bp) => (
                    <option key={bp} value={bp}>
                      {bp}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#727973] mb-1">Độ cứng thân vợt</label>
                <select
                  value={shaft_stiffness}
                  onChange={(e) => updateFilter('shaft_stiffness', e.target.value)}
                  className="w-full h-9 border border-[#141715]/15 rounded-lg px-3 text-sm text-[#141715] bg-white"
                >
                  <option value="">Tất cả</option>
                  {(meta.racket_filters?.shaft_stiffnesses || []).map((ss) => (
                    <option key={ss} value={ss}>
                      {ss}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          <div className="mb-4 text-sm text-[#4E544F]">
            Hiển thị <span className="font-mono-spec font-medium text-[#141715]">{products.length}</span> sản phẩm phù hợp
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-96 bg-[#EEF0EC] rounded-2xl" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#141715]/10 p-12 text-center space-y-3">
              <p className="text-base font-semibold text-[#141715]">Không tìm thấy sản phẩm phù hợp</p>
              <p className="text-sm text-[#727973]">Thử xóa bớt điều kiện lọc hoặc tìm với từ khóa khác.</p>
              <button
                onClick={resetFilters}
                className="h-10 px-4 rounded-lg bg-[#111315] text-[#F2F4F2] text-sm font-medium cursor-pointer"
              >
                Xem tất cả sản phẩm
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
