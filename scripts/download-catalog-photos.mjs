import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import photos from '../src/services/catalogPhotos.json' with { type: 'json' };

const require = createRequire(import.meta.url);
const sharp = require(process.env.SHARP_MODULE || 'sharp');
const root = resolve(import.meta.dirname, '..');
await mkdir(resolve(root, 'public/images/catalog'), { recursive: true });
const failures = [];
for (const photo of photos) {
  if (process.env.PHOTO_KEYS && !process.env.PHOTO_KEYS.split(',').includes(photo.key)) continue;
  const output = resolve(root, `public${photo.path}`);
  try {
    if (process.argv.includes('--force')) throw new Error('Refresh requested');
    await sharp(await readFile(output)).metadata();
    console.log(`Exists: ${photo.key}`);
    continue;
  } catch { /* Download missing or invalid assets. */ }
  try {
    const data = execFileSync('curl.exe', [
      '--fail', '--location', '--retry', '1', '--max-time', '35', '--silent', '--show-error',
      '--user-agent', 'Mozilla/5.0 (compatible; VinTravelCatalog/1.0; +http://localhost)',
      photo.url,
    ], { maxBuffer: 30 * 1024 * 1024 });
    const result = await sharp(data).rotate().resize({ width: 1550, withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
    await writeFile(output, result);
    console.log(`Saved: ${photo.key} (${result.length} bytes)`);
  } catch (error) {
    failures.push(photo.key);
    console.error(`Failed: ${photo.key}: ${error.message.slice(0, 200)}`);
  }
}
const lines = ['# Catalog photo sources', '', 'These are reference photos for the local graduation project, not evidence of live inventory or a particular departure/room.', 'Official-source images remain copyrighted. Obtain permission before public/commercial reuse. No claim of affiliation is made.', 'Images resized and converted to WebP; displayed crops may vary.', '', ...photos.map(p => `## ${p.key}\n- Subject: ${p.title}\n- Credit: ${p.credit}\n- Source: ${p.source}\n- Original: ${p.url}\n- License: ${p.license}${p.key === 'futa' ? '\n- License link: https://creativecommons.org/licenses/by-sa/4.0/; adapted image remains CC BY-SA 4.0.' : p.licenseUrl ? '\n- License link: ' + p.licenseUrl : ''}\n- Scope: ${p.scope}\n`)];
await writeFile(resolve(root, 'public/images/catalog/SOURCES.md'), lines.join('\n'));
const escape = value => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nguồn ảnh VinTravel</title><style>body{font:16px/1.6 system-ui;max-width:900px;margin:32px auto;padding:0 20px;color:#222}section{border-top:1px solid #ddd;padding:20px 0}img{width:240px;max-width:100%;height:160px;object-fit:contain}a{color:#0755b5}small{display:block}</style><a href="/">Về VinTravel</a><h1>Nguồn ảnh</h1><p>Ảnh tham khảo cho đồ án. Ảnh hãng không xác nhận phương tiện của chuyến; ảnh điểm đến không xác nhận nhà cung cấp tour. Giá và lịch trình mẫu chưa phải dữ liệu đặt chỗ trực tiếp.</p><p>Bản quyền thuộc nguồn ghi dưới đây. Cần xin phép trước khi sử dụng công khai hoặc thương mại nếu chưa có giấy phép phù hợp. Ảnh được thu nhỏ và chuyển WebP.</p>${photos.map(p => `<section id="${p.key}"><h2>${escape(p.title)}</h2><img src="${p.path}" alt="${escape(p.title)}"><p>${escape(p.credit)}</p><a href="${escape(p.source)}" rel="noreferrer">Trang nguồn</a> · <a href="${escape(p.url)}" rel="noreferrer">Ảnh gốc</a><small>${escape(p.license)}</small>${p.key === 'futa' ? '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a><p>Ảnh của Ilya Plekhanov, chụp năm 2013. Bản WebP đã thu nhỏ tiếp tục theo CC BY-SA 4.0.</p>' : p.licenseUrl ? `<a href="${escape(p.licenseUrl)}" rel="noreferrer">Giấy phép</a>` : ''}</section>`).join('')}</html>`;
await writeFile(resolve(root, 'public/images/catalog/SOURCES.html'), html);
if (failures.length) throw new Error(`Missing photos: ${failures.join(', ')}`);
