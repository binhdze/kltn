-- Chuẩn hóa các mô tả voucher mẫu từng bị lưu sai encoding.
UPDATE vouchers
SET description = 'Chỉ áp dụng cho đơn đầu tiên'
WHERE code = 'NEWUSER10';

UPDATE vouchers
SET description = 'Áp dụng dịch vụ khách sạn'
WHERE code = 'VIP20';
