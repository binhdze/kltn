export const formatPrice = (price) => {
  if (!price && price !== 0) return '0đ';
  return new Intl.NumberFormat('vi-VN').format(price) + 'đ';
};
