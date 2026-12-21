# File uploads

## Endpoints

### Upload ảnh dùng chung (đã có sẵn - KHÔNG THAY ĐỔI)

`POST /api/files/upload/{subDir}` — multipart field `file`. Tự động route lên Cloudinary nếu có credentials, ngược lại fallback local.

**Whitelist subDir** (định nghĩa trong `FileController`):
- **ADMIN / PARTNER**: `avatars`, `partners`, `services`, `rooms`, `tours`, `destinations`, `banners`, `promotions`, `blogs`, `homepage`, `categories`, `transport`, `flights`, `buses`, `trains`, `partner-licenses`
- **USER**: chỉ `avatars`, `reviews`

**Response**: `{ "url": "https://res.cloudinary.com/.../vintravel/<subDir>/...", "publicId": "...", "originalName": "...", "size": 332 }`

**Ví dụ**:
```bash
curl -X POST http://localhost:4000/api/files/upload/services \
  -H "Authorization: Bearer <token>" \
  -F "file=@/path/to/image.jpg"
# → { "url": "https://res.cloudinary.com/knisavpl/image/upload/v.../vintravel/services/...", ... }
```

### Upload avatar user

`PUT /api/users/me/avatar` — multipart field `file`. Tự động upload lên Cloudinary folder `avatars`, lưu URL vào `user.avatar_url`, xóa avatar cũ trên Cloudinary (best-effort).

### Upload logo partner

`PUT /api/partner/me/logo` — multipart field `file`. Tự động upload lên Cloudinary folder `partners`, lưu URL vào `partner.logo_url`, xóa logo cũ.

### Legacy (giữ lại để tương thích code cũ, sẽ bỏ trong version sau)

`POST /api/uploads/images` — multipart field `file` (public, KHÔNG auth). Lưu local UUID file.
`POST /api/uploads/licenses` — multipart field `file` (public, KHÔNG auth). Lưu local UUID file.
`GET /api/uploads/files/<generated-name>` — serve file local.

⚠️ **Không khuyến khích dùng** endpoint legacy vì:
- Không có auth (ai cũng upload được)
- Chỉ lưu local (không qua Cloudinary)
- Vi phạm nguyên tắc "Mọi ảnh phải qua Cloudinary"

### Serve files

- Cloudinary URLs: serve trực tiếp qua Cloudinary CDN (`https://res.cloudinary.com/...`).
- Local files: `GET /api/files/{*path}` — public, serve từ local storage.

## Cloudinary

- Cloud name: `knisavpl` (đọc từ `application.yml` → `cloudinary.cloud-name`).
- Folder root: `vintravel/<subDir>/`.
- Public ID pattern: `vintravel_<subDir>_<UUID>`.
- Auto fallback: nếu credentials không có hoặc Cloudinary lỗi, hệ thống tự lưu local ở `server/uploads/`.

### Config

```yaml
# application.yml
cloudinary:
  enabled: true
  cloud-name: ${CLOUDINARY_CLOUD_NAME}
  api-key: ${CLOUDINARY_API_KEY}
  api-secret: ${CLOUDINARY_API_SECRET}
```

Đặt biến môi trường `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`; không ghi khóa thật vào mã nguồn.

## Validation

- File type: JPEG / PNG / WEBP (cũ: GIF, PDF cho license).
- Max size: 10 MB.
- Magic-bytes check phía backend (không chỉ tin Content-Type client gửi).

## Flow khuyến nghị

```
User chọn file
    ↓ (FE validate type + size)
FE preview (URL.createObjectURL)
    ↓
FE upload multipart FormData
    ↓
BE: FileStorageService → Cloudinary (hoặc local fallback)
    ↓
BE trả { url, publicId }
    ↓
FE lưu URL vào entity qua PUT /api/<entity>/<id>
    ↓
DB lưu URL → API trả về URL cho các client khác
    ↓
FE render <img src={entity.imageUrl} />
```

## Quy tắc bắt buộc

1. **KHÔNG** dùng mock URL (Unsplash, picsum, pravatar, random user, ...) cho ảnh nghiệp vụ.
2. **KHÔNG** hard-code URL Cloudinary trong source code. URL phải đến từ API.
3. **KHÔNG** lưu base64/blob vào DB.
4. **KHÔNG** upload trực tiếp từ FE lên Cloudinary (vì lộ api_secret). Luôn qua backend.
5. Khi xóa entity, BE tự gọi `fileStorage.delete(url)` để dọn Cloudinary (best-effort).

## Auto-migration khi boot

`DataFixRunner2` + `DataFixRunner3` chạy mỗi lần BE start:
- `DataFixRunner2`: thay URL Cloudinary lỗi (do seed demo cũ cloud `prod`) bằng `/placeholder.svg` local.
- `DataFixRunner3`: quét mọi URL ngoài (Unsplash, ...) trong DB và upload lên Cloudinary, lưu secure_url mới.
- `DataFixRunner5`: thêm `partners.logo_url` nếu chưa có (idempotent).

## Verification

- Backend unit tests: `mvn test` (UploadControllerTest, FileStorageServiceTest).
- E2E: `node scripts/e2e-upload-test.cjs` — upload service image, upload avatar, verify Cloudinary URL accessible, verify DB đã lưu URL.
- `node scripts/e2e-partner-logo-test.cjs` — upload logo partner.
- `node scripts/quick-image-check.cjs` — Playwright scan ảnh trên homepage, đếm từ Cloudinary / placeholder / unsplash.
