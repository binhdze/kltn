// Gán ảnh catalog cho các dịch vụ mẫu còn thiếu ảnh.
// An toàn: chỉ áp dụng cho slug `local-sample-*`, không ghi đè ảnh do đối tác upload.
import { mkdir, writeFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { sampleImages, samplePhotoKeys } from '../src/services/catalogMedia.js';

const root = resolve(import.meta.dirname, '..');
const base = process.env.SEED_API_URL || 'http://localhost:4000/api';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname)) throw new Error('Local database only');

async function api(path, token, body, method = body ? 'POST' : 'GET') {
  const response = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status} ${await response.text()}`);
  return response.json();
}

// Đảm bảo mọi ảnh catalog được tham chiếu đều tồn tại trên đĩa.
for (const id of Object.keys(samplePhotoKeys)) {
  for (const path of sampleImages(id)) await access(resolve(root, `public${path}`));
}

const password = process.env.SEED_PASSWORD || '123456';
const admin = (await api('/auth/login', null, { identifier: 'admin@test.com', password })).access_token;
const partner = (await api('/auth/login', null, { identifier: 'partner@test.com', password })).access_token;
const existing = (await api('/partner/services?size=100', partner)).content;

const isSeedLike = (src) => typeof src !== 'string'
  || src.startsWith('/images/catalog/')
  || src.startsWith('https://images.unsplash.com/')
  || ['/images/resort.jpg', '/images/flight.jpg', '/images/train.jpg', '/images/bus.jpg'].includes(src);

const planned = [];
for (const item of existing) {
  if (!item.slug?.startsWith('local-sample-')) continue;
  const key = item.slug.slice('local-sample-'.length);
  const images = sampleImages(key);
  if (!images || images.length === 0) continue;
  const current = Array.isArray(item.images) ? item.images : [];
  // Không ghi đè ảnh thật do đối tác upload.
  if (current.length > 0 && !current.every(isSeedLike)) {
    console.log(`Preserved uploaded photos: ${item.slug}`);
    continue;
  }
  if (current.length === images.length && current.every((src, i) => src === images[i])) continue;
  planned.push({ before: item, images });
}

const folder = resolve(root, 'catalog-backup.local');
await mkdir(folder, { recursive: true });
if (planned.length) {
  await writeFile(resolve(folder, `photos-${Date.now()}.json`), JSON.stringify(planned, null, 2), { flag: 'wx' });
}

let updated = 0;
for (const { before, images } of planned) {
  const id = before.publicId ?? before.public_id;
  const saved = await api(`/admin/services/${id}`, admin, { images_json: JSON.stringify(images) }, 'PUT');
  const savedImages = Array.isArray(saved.images) ? saved.images : [];
  if (savedImages.length !== images.length || !savedImages.every((src, i) => src === images[i])) {
    throw new Error(`Update verification failed: ${before.slug}`);
  }
  const savedStatus = saved.status;
  if (savedStatus !== before.status) throw new Error(`Unrelated field changed: ${before.slug}.status`);
  console.log(`Updated ${before.slug}: ${saved.name}`);
  updated++;
}
console.log(`Updated ${updated} local samples; all other records preserved.`);
