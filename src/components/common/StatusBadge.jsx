const statusConfig = {
  // User statuses
  active: { label: 'Hoạt động', bg: 'bg-green-100', text: 'text-green-700' },
  new: { label: 'Mới', bg: 'bg-blue-100', text: 'text-blue-700' },
  blocked: { label: 'Bị khóa', bg: 'bg-red-100', text: 'text-red-700' },
  banned: { label: 'Bị cấm', bg: 'bg-red-100', text: 'text-red-700' },
  inactive: { label: 'Không hoạt động', bg: 'bg-gray-100', text: 'text-gray-700' },

  // Role badges
  user: { label: 'Người dùng', bg: 'bg-blue-100', text: 'text-blue-700' },
  partner: { label: 'Đối tác', bg: 'bg-orange-100', text: 'text-orange-700' },
  admin: { label: 'Admin', bg: 'bg-purple-100', text: 'text-purple-700' },

  // Partner statuses
  approved: { label: 'Đã duyệt', bg: 'bg-green-100', text: 'text-green-700' },
  pending: { label: 'Chờ duyệt', bg: 'bg-yellow-100', text: 'text-yellow-700' },
  rejected: { label: 'Từ chối', bg: 'bg-red-100', text: 'text-red-700' },
  suspended: { label: 'Tạm ngưng', bg: 'bg-gray-100', text: 'text-gray-700' },

  // Order statuses
  upcoming: { label: 'Sắp tới', bg: 'bg-purple-100', text: 'text-purple-700' },
  confirmed: { label: 'Đã xác nhận', bg: 'bg-blue-100', text: 'text-blue-700' },
  completion_requested: { label: 'Chờ Admin duyệt hoàn thành', bg: 'bg-purple-100', text: 'text-purple-700' },
  completed: { label: 'Hoàn thành', bg: 'bg-green-100', text: 'text-green-700' },
  cancelled: { label: 'Đã hủy', bg: 'bg-red-100', text: 'text-red-700' },

  // Service statuses
  draft: { label: 'Bản nháp', bg: 'bg-gray-100', text: 'text-gray-700' },
  published: { label: 'Đang hoạt động', bg: 'bg-green-100', text: 'text-green-700' },
  hidden: { label: 'Tạm ẩn', bg: 'bg-yellow-100', text: 'text-yellow-700' },

  // Payment statuses
  paid: { label: 'Đã thanh toán', bg: 'bg-green-100', text: 'text-green-700' },
  refunded: { label: 'Đã hoàn tiền', bg: 'bg-purple-100', text: 'text-purple-700' },

  // Voucher statuses
  expired: { label: 'Hết hạn', bg: 'bg-red-100', text: 'text-red-700' },
};

export default function StatusBadge({ status, label, size = 'md', className = '' }) {
  const config = statusConfig[status] || {
    label: status,
    bg: 'bg-gray-100',
    text: 'text-gray-700',
  };

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-xs',
    lg: 'px-4 py-1.5 text-sm',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${config.bg} ${config.text} ${sizeClasses[size]} ${className}`}
    >
      {label ?? config.label}
    </span>
  );
}