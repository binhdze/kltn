import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import photos from '../src/services/catalogPhotos.json' with { type: 'json' };
const require = createRequire(import.meta.url);
const sharp = require(process.env.SHARP_MODULE || 'sharp');
const root = resolve(import.meta.dirname, '..');
const tiles = [];
for (const [i, photo] of photos.entries()) {
  try {
    const input = await readFile(resolve(root, `public${photo.path}`));
    const metadata = await sharp(input).metadata();
    if (!metadata.width || !metadata.height) throw new Error('Invalid image');
    console.log(`${photo.key}: ${metadata.width}x${metadata.height}`);
    const tile = await sharp(input).resize(270, 175, { fit: 'contain', background: '#e5e7eb' }).extend({ bottom: 25, background: 'white' }).composite([{ input: Buffer.from(`<svg width="270" height="25"><text x="8" y="18" font-family="Arial" font-size="14">${photo.key}</text></svg>`), top: 175, left: 0 }]).png().toBuffer();
    tiles.push({ input: tile, left: (i % 5) * 270, top: Math.floor(i / 5) * 200 });
  } catch (e) { console.error(`${photo.key}: ${e.message}`); process.exitCode = 1; }
}
await mkdir(resolve(root, 'photo-check.local'), { recursive: true });
await sharp({ create: { width: 1350, height: Math.ceil(photos.length / 5) * 200, channels: 3, background: '#eee' } }).composite(tiles).png().toFile(resolve(root, 'photo-check.local/contact-sheet.png'));
