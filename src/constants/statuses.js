// =====================================================
// Service Status enum constants — đồng bộ với backend
// Backend: com.vintravel.modules.catalog.ServiceEntity.Status
// =====================================================

export const SERVICE_STATUS = Object.freeze({
  DRAFT:    'draft',
  PENDING:  'pending',
  ACTIVE:   'active',
  INACTIVE: 'inactive',
  REJECTED: 'rejected',
});

// Status dùng cho UI badge + filter
export const SERVICE_STATUS_OPTIONS = [
  { value: SERVICE_STATUS.PENDING,  label: 'Chờ duyệt',  color: 'yellow' },
  { value: SERVICE_STATUS.ACTIVE,   label: 'Đã duyệt',   color: 'green'  },
  { value: SERVICE_STATUS.REJECTED, label: 'Từ chối',    color: 'red'    },
  { value: SERVICE_STATUS.INACTIVE, label: 'Tạm ẩn',    color: 'gray'   },
  { value: SERVICE_STATUS.DRAFT,    label: 'Bản nháp',   color: 'gray'   },
];

export const SERVICE_STATUS_LABEL = Object.freeze(
  SERVICE_STATUS_OPTIONS.reduce((acc, s) => {
    acc[s.value] = s.label;
    return acc;
  }, {})
);

// Định nghĩa status transitions được phép
export const ALLOWED_TRANSITIONS = Object.freeze({
  draft:    ['pending'],
  pending:  ['active', 'rejected', 'inactive'],
  active:   ['inactive', 'pending'], // active → pending khi partner sửa thông tin quan trọng
  inactive: ['active', 'pending'],
  rejected: ['pending'], // partner chỉnh sửa + submit lại
});

// User public chỉ thấy status này
export const PUBLIC_VISIBLE_STATUSES = [SERVICE_STATUS.ACTIVE];

export const isPublicVisible = (status) => PUBLIC_VISIBLE_STATUSES.includes(status);

// =====================================================
// Voucher Status enum constants — đồng bộ với backend
// Backend: com.vintravel.modules.catalog.Voucher.Status
// =====================================================

export const VOUCHER_STATUS = Object.freeze({
  ACTIVE:   'active',
  INACTIVE: 'inactive',
  EXPIRED:  'expired',
});

export const VOUCHER_STATUS_OPTIONS = [
  { value: VOUCHER_STATUS.ACTIVE,   label: 'Hoạt động',  color: 'green' },
  { value: VOUCHER_STATUS.INACTIVE, label: 'Tạm ngưng',  color: 'gray'  },
  { value: VOUCHER_STATUS.EXPIRED,  label: 'Hết hạn',    color: 'red'   },
];

export const VOUCHER_FILTER_OPTIONS = [
  { value: 'all',                     label: 'Tất cả trạng thái' },
  ...VOUCHER_STATUS_OPTIONS,
];

export const VOUCHER_STATUS_LABEL = Object.freeze(
  VOUCHER_STATUS_OPTIONS.reduce((acc, s) => {
    acc[s.value] = s.label;
    return acc;
  }, {})
);

export const VOUCHER_STATUS_COLOR = Object.freeze(
  VOUCHER_STATUS_OPTIONS.reduce((acc, s) => {
    acc[s.value] = s.color;
    return acc;
  }, {})
);
