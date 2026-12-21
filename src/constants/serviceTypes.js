// =====================================================
// Service Type enum constants — đồng bộ với backend
// Backend: com.vintravel.modules.catalog.ServiceEntity.ServiceType
// =====================================================

export const SERVICE_TYPES = Object.freeze({
  HOTEL:    'hotel',
  TOUR:     'tour',
  ACTIVITY: 'activity',
  COMBO:    'combo',
  FLIGHT:   'flight',
  TRAIN:    'train',
  BUS:      'bus',
});

export const SERVICE_TYPE_OPTIONS = [
  { value: SERVICE_TYPES.HOTEL,    label: 'Khách sạn',     icon: '🏨', hint: 'Lưu trú theo phòng/đêm' },
  { value: SERVICE_TYPES.TOUR,     label: 'Tour',          icon: '🗺️',  hint: 'Hành trình có lịch trình' },
  { value: SERVICE_TYPES.ACTIVITY, label: 'Hoạt động',     icon: '🎭', hint: 'Trải nghiệm/vé tham gia' },
  { value: SERVICE_TYPES.COMBO,    label: 'Combo',         icon: '🎁', hint: 'Gói dịch vụ kết hợp' },
  { value: SERVICE_TYPES.FLIGHT,   label: 'Vé máy bay',    icon: '✈️', hint: 'Chuyến bay' },
  { value: SERVICE_TYPES.TRAIN,    label: 'Vé tàu hỏa',    icon: '🚂', hint: 'Chuyến tàu' },
  { value: SERVICE_TYPES.BUS,      label: 'Vé xe khách',   icon: '🚌', hint: 'Chuyến xe' },
];

export const PARTNER_SERVICE_TYPE_OPTIONS = SERVICE_TYPE_OPTIONS.filter(
  (t) => t.value !== SERVICE_TYPES.COMBO // partner không đăng combo ở flow này
);

export const SERVICE_TYPE_LABEL = Object.freeze(
  SERVICE_TYPE_OPTIONS.reduce((acc, t) => {
    acc[t.value] = t.label;
    return acc;
  }, {})
);

export const SERVICE_TYPE_ICON = Object.freeze(
  SERVICE_TYPE_OPTIONS.reduce((acc, t) => {
    acc[t.value] = t.icon;
    return acc;
  }, {})
);

export const isValidServiceType = (v) => Object.values(SERVICE_TYPES).includes(v);
