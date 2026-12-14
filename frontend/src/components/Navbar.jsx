import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Search,
  User,
  LogOut,
  ShieldCheck,
  PackageCheck,
  ClipboardList,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { ROLE_BADGE_META } from '../utils/format';

function BrandMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" stroke="#B8FF2C" strokeWidth="1.5" />
      <path d="M8 2V22M16 2V22M2 8H22M2 16H22" stroke="#F2F4F2" strokeOpacity="0.28" strokeWidth="1" />
      <path d="M6.5 17.5L17.5 6.5" stroke="#B8FF2C" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
    setMobileOpen(false);
  };

  const roleBadge = user ? ROLE_BADGE_META[user.role] : null;

  return (
    <header className="sticky top-0 z-50 bg-[#111315]/95 backdrop-blur-md border-b border-white/10 text-[#F2F4F2]">
      {/* Quiet specification announcement bar */}
      <div className="bg-[#0B0C0E] border-b border-white/8 text-[#A5ABA6] text-xs py-2 px-4 text-center">
        <span>Miễn phí vận chuyển đơn từ </span>
        <span className="font-mono-spec text-[#F2F4F2]">1.500.000đ</span>
        <span className="mx-2 text-white/20">·</span>
        <span>Đan vợt điện tử 4 nút </span>
        <span className="font-mono-spec text-[#F2F4F2]">±0.2 kg</span>
        <span className="mx-2 text-white/20">·</span>
        <span>Mã giảm 10% </span>
        <kbd className="font-mono-spec text-[11px] px-1.5 py-0.5 rounded bg-[#181B1F] border border-white/12 text-[#B8FF2C]">
          SPORTNEXUS10
        </kbd>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <BrandMark />
            <div className="leading-none">
              <span className="text-[17px] font-semibold tracking-tight text-[#F2F4F2]">
                SportNexus
              </span>
              <span className="hidden sm:block text-xs text-[#78807A] mt-0.5">
                Pro Badminton Lab
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#A5ABA6]">
            <Link to="/products" className="hover:text-[#F2F4F2] transition-colors duration-150">
              Sản phẩm
            </Link>
            <Link to="/products?category=vot-cau-long" className="hover:text-[#F2F4F2] transition-colors duration-150">
              Vợt cầu lông
            </Link>
            <Link to="/products?category=giay-cau-long" className="hover:text-[#F2F4F2] transition-colors duration-150">
              Giày
            </Link>
            <Link to="/products?category=cuoc-dan-vot" className="hover:text-[#F2F4F2] transition-colors duration-150">
              Cước & phụ kiện
            </Link>
            <Link to="/products?brand=technist" className="hover:text-[#F2F4F2] transition-colors duration-150">
              Technist Pro
            </Link>
          </nav>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xs relative">
            <Search className="w-4 h-4 text-[#78807A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm vợt, giày, cước"
              className="w-full h-9 bg-[#181B1F] border border-white/10 rounded-lg pl-9 pr-3 text-sm text-[#F2F4F2] placeholder:text-[#78807A] focus:outline-none focus:border-[#B8FF2C]/60 transition-colors duration-150"
            />
          </form>

          {/* Actions & Role Portals */}
          <div className="flex items-center gap-2">
            {user && user.role === 'ADMIN' && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#181B1F] border border-white/10 text-[#F2F4F2] hover:bg-[#22262B] text-xs font-medium transition-colors duration-150"
              >
                <ShieldCheck className="w-4 h-4 text-[#A5ABA6]" strokeWidth={1.5} />
                Admin
              </Link>
            )}
            {user && (user.role === 'STAFF' || user.role === 'ADMIN') && (
              <Link
                to="/staff"
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#181B1F] border border-white/10 text-[#F2F4F2] hover:bg-[#22262B] text-xs font-medium transition-colors duration-150"
              >
                <ClipboardList className="w-4 h-4 text-[#A5ABA6]" strokeWidth={1.5} />
                Sale
              </Link>
            )}
            {user && (user.role === 'WAREHOUSE' || user.role === 'ADMIN') && (
              <Link
                to="/warehouse"
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#181B1F] border border-white/10 text-[#F2F4F2] hover:bg-[#22262B] text-xs font-medium transition-colors duration-150"
              >
                <PackageCheck className="w-4 h-4 text-[#A5ABA6]" strokeWidth={1.5} />
                Kho
              </Link>
            )}

            {/* Cart */}
            <Link
              to="/cart"
              className="relative h-9 px-2.5 rounded-lg bg-[#181B1F] border border-white/10 hover:bg-[#22262B] flex items-center gap-2 transition-colors duration-150"
              title="Giỏ hàng"
            >
              <ShoppingBag className="w-4 h-4 text-[#A5ABA6]" strokeWidth={1.5} />
              {cart.total_items > 0 && (
                <span className="font-mono-spec text-xs font-medium text-[#B8FF2C]">
                  {cart.total_items}
                </span>
              )}
            </Link>

            {/* User */}
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/account"
                  className="flex items-center gap-2 h-9 px-3 rounded-lg bg-[#181B1F] border border-white/10 hover:bg-[#22262B] transition-colors duration-150"
                >
                  <User className="w-4 h-4 text-[#A5ABA6]" strokeWidth={1.5} />
                  <div className="hidden xl:flex items-center gap-2 text-left">
                    <span className="text-xs font-medium text-[#F2F4F2] max-w-[120px] truncate">
                      {user.full_name}
                    </span>
                    {roleBadge && (
                      <span className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded bg-[#22262B] border border-white/10 text-[#A5ABA6]">
                        <span className={`w-1.5 h-1.5 rounded-full ${roleBadge.dot}`} />
                        {roleBadge.label}
                      </span>
                    )}
                  </div>
                </Link>
                <button
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  title="Đăng xuất"
                  className="h-9 w-9 rounded-lg bg-[#181B1F] border border-white/10 hover:bg-[#22262B] text-[#A5ABA6] hover:text-[#F2F4F2] flex items-center justify-center transition-colors duration-150 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            ) : (
              <Link
                to="/auth"
                className="h-9 px-4 rounded-lg bg-[#B8FF2C] hover:bg-[#C6FF54] text-[#111315] text-sm font-semibold inline-flex items-center transition-colors duration-150"
              >
                Đăng nhập
              </Link>
            )}

            {/* Mobile toggle */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden h-9 w-9 rounded-lg bg-[#181B1F] border border-white/10 text-[#A5ABA6] flex items-center justify-center"
              aria-label="Menu"
            >
              {mobileOpen ? <X className="w-4 h-4" strokeWidth={1.5} /> : <Menu className="w-4 h-4" strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden pb-4 pt-3 border-t border-white/10 space-y-3">
            <form onSubmit={handleSearch} className="relative">
              <Search className="w-4 h-4 text-[#78807A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm kiếm sản phẩm"
                className="w-full h-10 bg-[#181B1F] border border-white/10 rounded-lg pl-9 pr-3 text-sm text-[#F2F4F2] placeholder:text-[#78807A]"
              />
            </form>
            <div className="grid grid-cols-2 gap-2 text-sm font-medium">
              <Link to="/products" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-[#181B1F] text-[#F2F4F2]">
                Sản phẩm
              </Link>
              <Link to="/products?category=vot-cau-long" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-[#181B1F] text-[#F2F4F2]">
                Vợt cầu lông
              </Link>
              <Link to="/products?category=giay-cau-long" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-[#181B1F] text-[#F2F4F2]">
                Giày cầu lông
              </Link>
              <Link to="/products?category=tui-balo-vot" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg bg-[#181B1F] text-[#F2F4F2]">
                Túi & balo
              </Link>
            </div>
            {user && (
              <div className="flex flex-wrap gap-2 pt-3 border-t border-white/10">
                {user.role === 'ADMIN' && (
                  <Link to="/admin" onClick={() => setMobileOpen(false)} className="px-3 py-1.5 rounded-lg bg-[#181B1F] border border-white/10 text-[#F2F4F2] text-xs font-medium">
                    Admin Dashboard
                  </Link>
                )}
                {(user.role === 'STAFF' || user.role === 'ADMIN') && (
                  <Link to="/staff" onClick={() => setMobileOpen(false)} className="px-3 py-1.5 rounded-lg bg-[#181B1F] border border-white/10 text-[#F2F4F2] text-xs font-medium">
                    Cổng Sale
                  </Link>
                )}
                {(user.role === 'WAREHOUSE' || user.role === 'ADMIN') && (
                  <Link to="/warehouse" onClick={() => setMobileOpen(false)} className="px-3 py-1.5 rounded-lg bg-[#181B1F] border border-white/10 text-[#F2F4F2] text-xs font-medium">
                    Kho hàng
                  </Link>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
