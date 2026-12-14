import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, ClipboardList, PackageCheck, User, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    role: 'ADMIN',
    label: 'Quản trị viên (Admin)',
    email: 'admin@sportnexus.vn',
    pass: 'Admin@123',
    dest: '/admin',
    icon: ShieldCheck,
    dot: 'bg-[#DC2626]',
  },
  {
    role: 'STAFF',
    label: 'Nhân viên Sale',
    email: 'staff@sportnexus.vn',
    pass: 'Staff@123',
    dest: '/staff',
    icon: ClipboardList,
    dot: 'bg-[#B8FF2C]',
  },
  {
    role: 'WAREHOUSE',
    label: 'Thủ kho (Warehouse)',
    email: 'warehouse@sportnexus.vn',
    pass: 'Warehouse@123',
    dest: '/warehouse',
    icon: PackageCheck,
    dot: 'bg-[#D97706]',
  },
  {
    role: 'CUSTOMER',
    label: 'Khách hàng',
    email: 'customer@sportnexus.vn',
    pass: 'Customer@123',
    dest: '/',
    icon: User,
    dot: 'bg-[#4CC38A]',
  },
];

export default function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectFrom = location.state?.from;

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    address: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const routeAfterLogin = (userObj, preferredDest) => {
    if (redirectFrom) return navigate(redirectFrom, { replace: true });
    if (preferredDest) return navigate(preferredDest, { replace: true });
    if (userObj.role === 'ADMIN') return navigate('/admin', { replace: true });
    if (userObj.role === 'STAFF') return navigate('/staff', { replace: true });
    if (userObj.role === 'WAREHOUSE') return navigate('/warehouse', { replace: true });
    navigate('/', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const u = await login(form.email, form.password);
        routeAfterLogin(u);
      } else {
        const u = await register(form);
        routeAfterLogin(u, '/');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (acc) => {
    setError('');
    setSubmitting(true);
    try {
      const u = await login(acc.email, acc.pass);
      routeAfterLogin(u, acc.dest);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Form Card */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#141715]/10 p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="5" fill="#111315" />
              <path d="M6.5 17.5L17.5 6.5" stroke="#B8FF2C" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
            <h1 className="text-xl font-semibold text-[#141715]">
              Tài khoản SportNexus
            </h1>
          </div>

          <div className="grid grid-cols-2 bg-[#EEF0EC] p-1 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`h-9 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer ${
                mode === 'login' ? 'bg-[#111315] text-[#F2F4F2]' : 'text-[#4E544F] hover:text-[#141715]'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`h-9 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer ${
                mode === 'register' ? 'bg-[#111315] text-[#F2F4F2]' : 'text-[#4E544F] hover:text-[#141715]'
              }`}
            >
              Đăng ký mới
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-[#FEE2E2]/80 border border-[#DC2626]/25 text-[#991B1B] text-sm font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#4E544F] mb-1">Họ và tên *</label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    placeholder="Nguyễn Văn An"
                    className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm text-[#141715] focus:outline-none focus:border-[#141715]"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#4E544F] mb-1">Số điện thoại</label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="0901234567"
                      className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm text-[#141715] focus:outline-none focus:border-[#141715]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4E544F] mb-1">Địa chỉ giao hàng</label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="Quận 1, TP.HCM"
                      className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm text-[#141715] focus:outline-none focus:border-[#141715]"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-1">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="email@example.com"
                className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm text-[#141715] focus:outline-none focus:border-[#141715]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4E544F] mb-1">Mật khẩu *</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full h-10 border border-[#141715]/15 rounded-lg px-3 text-sm text-[#141715] focus:outline-none focus:border-[#141715]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-[#111315] hover:bg-[#22262B] text-[#B8FF2C] font-semibold text-sm transition-colors duration-150 cursor-pointer"
            >
              {submitting ? 'Đang xử lý' : mode === 'login' ? 'Đăng nhập vào hệ thống' : 'Tạo tài khoản khách hàng'}
            </button>
          </form>
        </div>

        {/* Demo Quick Role Switcher */}
        <div className="lg:col-span-5 bg-[#111315] text-[#F2F4F2] rounded-2xl p-6 space-y-4 border border-white/10">
          <div>
            <p className="font-mono-spec text-xs text-[#B8FF2C]">
              Kiểm thử phân quyền RBAC
            </p>
            <h2 className="text-lg font-semibold mt-1">
              Đăng nhập nhanh 4 vai trò
            </h2>
            <p className="text-xs text-[#A5ABA6] mt-1 leading-relaxed">
              Chọn một vai trò để kiểm thử luồng nghiệp vụ từ Khách hàng → Nhân viên Sale → Thủ kho → Quản trị viên.
            </p>
          </div>

          <div className="space-y-2 pt-2">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.role}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoLogin(acc)}
                  className="w-full text-left p-3 rounded-xl bg-[#181B1F] hover:bg-[#22262B] border border-white/10 transition-colors duration-150 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 text-[#A5ABA6] shrink-0" strokeWidth={1.5} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-medium text-sm text-[#F2F4F2]">
                        <span className={`w-1.5 h-1.5 rounded-full ${acc.dot} shrink-0`} />
                        <span className="truncate">{acc.label}</span>
                      </div>
                      <div className="font-mono-spec text-xs text-[#78807A] truncate mt-0.5">
                        {acc.email} · {acc.pass}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-spec text-xs text-[#B8FF2C] shrink-0">Vào →</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
