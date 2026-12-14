export function formatVND(value) {
  const num = Number(value || 0);
  return num.toLocaleString('vi-VN') + 'đ';
}

export function formatDateTime(str) {
  if (!str) return '';
  const normalized = str.replace(' ', 'T');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return str;
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ORDER_STATUS_META = {
  PENDING: {
    label: 'Chờ xác nhận',
    dot: 'bg-[#D97706]',
    color: 'bg-[#FEF3C7]/70 text-[#92400E] border-[#D97706]/25',
  },
  CONFIRMED: {
    label: 'Đã xác nhận',
    dot: 'bg-[#141715]',
    color: 'bg-[#EEF0EC] text-[#141715] border-[#141715]/15',
  },
  PACKING: {
    label: 'Đang đan & đóng gói',
    dot: 'bg-[#4D7C0F]',
    color: 'bg-[#ECFCCB]/80 text-[#3F6212] border-[#4D7C0F]/25',
  },
  SHIPPING: {
    label: 'Đang giao hàng',
    dot: 'bg-[#4E544F]',
    color: 'bg-[#EEF0EC] text-[#4E544F] border-[#141715]/12',
  },
  COMPLETED: {
    label: 'Hoàn thành',
    dot: 'bg-[#15803D]',
    color: 'bg-[#DCFCE7]/80 text-[#166534] border-[#15803D]/25',
  },
  CANCELLED: {
    label: 'Đã hủy',
    dot: 'bg-[#DC2626]',
    color: 'bg-[#FEE2E2]/80 text-[#991B1B] border-[#DC2626]/25',
  },
};

export const ROLE_BADGE_META = {
  ADMIN: {
    label: 'Quản trị viên',
    dot: 'bg-[#DC2626]',
    color: 'bg-[#22262B] text-[#F2F4F2] border-white/10',
  },
  STAFF: {
    label: 'Nhân viên Sale',
    dot: 'bg-[#B8FF2C]',
    color: 'bg-[#22262B] text-[#F2F4F2] border-white/10',
  },
  WAREHOUSE: {
    label: 'Thủ kho',
    dot: 'bg-[#D97706]',
    color: 'bg-[#22262B] text-[#F2F4F2] border-white/10',
  },
  CUSTOMER: {
    label: 'Khách hàng',
    dot: 'bg-[#4CC38A]',
    color: 'bg-[#22262B] text-[#F2F4F2] border-white/10',
  },
};
