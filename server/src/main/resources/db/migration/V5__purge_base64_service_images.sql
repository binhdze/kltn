-- V5__purge_base64_service_images.sql
-- Dọn dẹp ảnh base64 cũ được lưu sai trong services.images_json từ thời FE dùng FileReader.readAsDataURL.
-- Backend hiện đã từ chối lưu "data:" URL — script này set về '[]' cho các hàng vi phạm.
-- KHÔNG ảnh hưởng tới URL http(s)://... (Cloudinary, v.v.).

UPDATE services
SET    images_json = '[]'
WHERE  images_json LIKE '%data:%';

-- Cùng pattern áp dụng cho hotel_rooms nếu có base64 (phòng trường hợp seed cũ):
UPDATE hotel_rooms
SET    images_json = '[]'
WHERE  images_json LIKE '%data:%';
