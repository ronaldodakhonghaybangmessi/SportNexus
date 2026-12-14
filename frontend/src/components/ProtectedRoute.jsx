import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#111315]/20 border-t-[#111315] rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="max-w-xl mx-auto my-20 p-8 bg-white rounded-2xl border border-[#DC2626]/25 text-center space-y-2">
        <h2 className="text-xl font-semibold text-[#991B1B]">Không có quyền truy cập</h2>
        <p className="text-[#4E544F] text-sm">
          Tài khoản hiện tại có vai trò <span className="font-mono-spec font-medium text-[#141715]">{user.role}</span>, không thể truy cập khu vực dành cho{' '}
          <span className="font-mono-spec font-medium text-[#141715]">{roles.join(' / ')}</span>.
        </p>
      </div>
    );
  }

  return children;
}
