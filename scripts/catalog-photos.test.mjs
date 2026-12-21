import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import photos from '../src/services/catalogPhotos.json' with { type: 'json' };
import { sampleImages, photoForSource } from '../src/services/catalogMedia.js';
import { mockHotels, mockTours, mockActivities, mockCombos, mockFlights, mockTrains, mockBuses, mockDestinations } from '../src/services/mockData.js';
const root = resolve(import.meta.dirname, '..');

test('Every catalog asset is a real, nonempty WebP with source attribution', async () => {
  assert.equal(new Set(photos.map(p => p.key)).size, photos.length);
  for (const photo of photos) {
    const data = await readFile(resolve(root, `public${photo.path}`));
    assert.equal(data.toString('ascii', 0, 4), 'RIFF', photo.key);
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', photo.key);
    assert.ok(data.length > 1000, photo.key);
    assert.ok(photo.source.startsWith('https://') && photo.credit && photo.license);
  }
});
test('All 28 seeded services use only the mapped local gallery', () => {
  const rows = [...mockHotels, ...mockTours, ...mockActivities, ...mockCombos, ...mockFlights, ...mockTrains, ...mockBuses];
  assert.equal(rows.length, 28);
  for (const row of rows) {
    assert.deepEqual(row.images, sampleImages(row.id));
    assert.ok(row.images.length > 0, row.id);
    assert.ok(row.images.every(src => photoForSource(src)), row.id);
  }
});
test('Approved hotel identities and unknown airport provider are honest', () => {
  assert.equal(mockHotels.find(h => h.id === 'hotel-2').location, 'TP. Hồ Chí Minh');
  assert.equal(mockHotels.find(h => h.id === 'hotel-2').name, 'Vinpearl Landmark 81, Autograph Collection');
  assert.equal(mockHotels.find(h => h.id === 'hotel-5').name, 'Vinpearl Resort & Golf Nam Hội An');
  assert.deepEqual(sampleImages('airport-transfer'), []);
  assert.equal(sampleImages('partner-upload'), undefined);
  assert.equal(photoForSource('/uploads/customer-photo.jpg'), undefined);
  assert.equal(mockDestinations[0].image, '/images/catalog/nha-trang.webp');
});
test('Attribution page includes the CC license and each source', async () => {
  const html = await readFile(resolve(root, 'public/images/catalog/SOURCES.html'), 'utf8');
  assert.ok(html.includes('https://creativecommons.org/licenses/by-sa/4.0/'));
  for (const photo of photos) assert.ok(html.includes(`id="${photo.key}"`), photo.key);
});
