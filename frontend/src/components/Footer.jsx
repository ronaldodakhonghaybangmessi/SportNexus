import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, Award } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#111315] text-[#A5ABA6] border-t border-white/10 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="2" y="2" width="20" height="20" rx="5" stroke="#B8FF2C" strokeWidth="1.5" />
                <path d="M6.5 17.5L17.5 6.5" stroke="#B8FF2C" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
              <span className="text-base font-semibold text-[#F2F4F2] tracking-tight">
                SportNexus
              </span>
            </div>
            <p className="text-sm text-[#78807A] leading-relaxed">
              Phân phối thiết bị cầu lông chính hãng và dịch vụ đan vợt điện tử chính xác từng 0.5 kg trước khi xuất kho.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-medium text-[#F2F4F2] mb-4">Danh mục chính</h4>
            <ul className="space-y-2 text-sm text-[#78807A]">
              <li><Link to="/products?category=vot-cau-long" className="hover:text-[#F2F4F2] transition-colors duration-150">Vợt cầu lông</Link></li>
              <li><Link to="/products?category=giay-cau-long" className="hover:text-[#F2F4F2] transition-colors duration-150">Giày cầu lông</Link></li>
              <li><Link to="/products?category=cuoc-dan-vot" className="hover:text-[#F2F4F2] transition-colors duration-150">Cước đan vợt</Link></li>
              <li><Link to="/products?category=tui-balo-vot" className="hover:text-[#F2F4F2] transition-colors duration-150">Túi & balo thi đấu</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-medium text-[#F2F4F2] mb-4">Chính sách & dịch vụ</h4>
            <ul className="space-y-2 text-sm text-[#78807A]">
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#A5ABA6] shrink-0" strokeWidth={1.5} />
                Bảo hành khung vợt chính hãng
              </li>
              <li className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#A5ABA6] shrink-0" strokeWidth={1.5} />
                Freeship đơn từ 1.500.000đ
              </li>
              <li className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#A5ABA6] shrink-0" strokeWidth={1.5} />
                Máy đan điện tử Yonex / Victor
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-medium text-[#F2F4F2] mb-4">Cửa hàng</h4>
            <p className="text-sm text-[#78807A] leading-relaxed space-y-1">
              <span className="block">38 Lê Trung Đình, Ngũ Hành Sơn, Đà Nẵng</span>
              <span className="block">
                Hotline: <span className="font-mono-spec text-[#F2F4F2]">0355 621 629</span>
              </span>
              <span className="block">
                Email: <span className="text-[#F2F4F2]">trinh.24itb@vku.udn.vn</span>
              </span>
            </p>
          </div>
        </div>

        <div className="border-t border-white/8 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-[#78807A] gap-2">
          <p>© 2026 SportNexus Pro Badminton Lab · Đồ án Phân tích & Thiết kế Hệ thống</p>
          <p className="font-mono-spec">React · Express REST · SQLite 3NF RBAC</p>
        </div>
      </div>
    </footer>
  );
}
