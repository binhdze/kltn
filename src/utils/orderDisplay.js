const ORDER_STATUS = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  upcoming: 'Sắp tới',
  completion_requested: 'Chờ xác nhận hoàn thành',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
};

const PAYMENT_STATUS = {
  pending: 'Chưa thanh toán',
  submitted: 'Chờ xác nhận chuyển khoản',
  paid: 'Đã thanh toán',
  partial: 'Đã thanh toán một phần',
  failed: 'Thanh toán thất bại',
  refunded: 'Đã hoàn tiền',
};

const PAYMENT_METHOD = {
  qr: 'Mã QR', banking: 'Chuyển khoản ngân hàng', momo: 'MoMo', vnpay: 'VNPay',
  cod: 'Thanh toán trực tiếp', no_payment_due: 'Không cần thanh toán',
};

export const orderStatusLabel = (status) => ORDER_STATUS[status] || 'Chưa xác định';
export const paymentStatusLabel = (status) => PAYMENT_STATUS[status] || 'Chưa xác định';
export const orderPaymentLabel = (order) => order.paymentMethod === 'no_payment_due'
  ? 'Không cần thanh toán' : paymentStatusLabel(order.paymentStatus);
export const paymentMethodLabel = (method) => method ? (PAYMENT_METHOD[method] || method) : '';
export const cabinClassLabel = (cabin) => ({
  economy: 'Phổ thông', business: 'Thương gia', premium_economy: 'Phổ thông đặc biệt', first: 'Hạng nhất',
}[cabin] || cabin || '');
export const formatOrderMoney = (value) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(value) || 0);

export function formatOrderDate(value) {
  if (!value) return '';
  const [date, time] = String(value).split('T');
  const [year, month, day] = date.split('-');
  return [day, month, year].filter(Boolean).join('/') + (time ? ` ${time.slice(0, 5)}` : '');
}
