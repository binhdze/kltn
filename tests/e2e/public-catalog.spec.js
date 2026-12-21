import { expect, test } from '@playwright/test';

const apiBase = process.env.E2E_API_URL || 'http://localhost:4000/api';

test('backend and database are healthy', async ({ request }) => {
  const response = await request.get(`${apiBase}/health`);
  expect(response.ok()).toBeTruthy();
  await expect(response.json()).resolves.toMatchObject({ status: 'UP', database: 'UP' });
});

test('hotel search renders real backend results without broken images', async ({ page }) => {
  await page.goto('/search?type=hotel&location=Nha%20Trang');
  await expect(page).toHaveURL(/\/search\?/);
  await expect(page.locator('body')).not.toContainText('Trang không tìm thấy');

  const resultCards = page.locator('main article, main [class*="card"], main a[href*="/service/"]');
  await expect(resultCards.first()).toBeVisible();

  const brokenImages = await page.locator('main img').evaluateAll((images) =>
    images.filter((image) => image.complete && image.naturalWidth === 0).length,
  );
  expect(brokenImages).toBe(0);
});

test('main public navigation does not lead to a 404 page', async ({ page }) => {
  for (const path of ['/', '/travel-guide', '/promotions', '/support']) {
    await page.goto(path);
    await expect(page.getByRole('main').first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Trang không tìm thấy');
  }
});

for (const type of ['tour', 'flight']) {
  test(`${type} detail displays the provider card with a service name`, async ({ page, request }) => {
    const response = await request.get(`${apiBase}/services?type=${type}&size=12`);
    expect(response.ok()).toBeTruthy();
    const payload = await response.json();
    const data = payload.data ?? payload;
    const results = data.content ?? data;
    const service = results.find((item) => item.partnerPublicId ?? item.partner_public_id);
    expect(service, `Expected an active ${type} with a provider`).toBeTruthy();

    const path = `/service/${type}/${service.publicId ?? service.public_id}`;
    await page.goto(`/search?type=${type}`);
    await page.locator(`a[href="${path}"]`).first().click();
    await expect(page).toHaveURL(new URL(path, page.url()).href);
    const label = type === 'flight' ? service.airline || service.name : service.name;
    await expect(page.getByRole('heading', { name: label, exact: true })).toBeVisible();
    await expect(page.getByText(/^Cung cấp:/)).toContainText(label);
    await expect(page.getByRole('button', { name: 'Nhắn tin', exact: true })).toBeVisible();
  });
}

test('home transport search uses the entered route', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Vé máy bay' }).click();
  await page.getByLabel('Điểm đi', { exact: true }).selectOption({ label: 'Hà Nội' });
  await page.getByLabel('Điểm đến', { exact: true }).selectOption({ label: 'Đà Nẵng' });
  await page.getByRole('button', { name: 'Tìm kiếm' }).click();
  await expect(page).toHaveURL(/type=flight/);
  expect(new URL(page.url()).searchParams.get('origin')).toBe('Hà Nội');
  expect(new URL(page.url()).searchParams.get('destination')).toBe('Đà Nẵng');
  await expect(page.getByRole('heading', { name: 'Tất cả Vé máy bay' })).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Trang không tìm thấy');
});

test('search layout has no horizontal overflow or broken images', async ({ page }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/search?type=hotel&location=Nha%20Trang');
    await page.locator('main img').first().waitFor({ state: 'visible' });
    const layout = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
      brokenImages: [...document.images].filter((image) => image.complete && image.naturalWidth === 0).length,
    }));
    expect(layout.content, `${viewport.width}px viewport overflows horizontally`).toBeLessThanOrEqual(layout.viewport + 1);
    expect(layout.brokenImages).toBe(0);
  }
});

test('Sa Pa guide opens directly even when the article list is unavailable', async ({ page }) => {
  await page.route('**/api/guides?**', (route) => route.fulfill({ status: 503, json: {} }));
  await page.route('**/api/guides/kinh-nghiem-du-lich-sapa-mua-lua', (route) => route.fulfill({
    json: {
      slug: 'kinh-nghiem-du-lich-sapa-mua-lua',
      title: 'Sapa mùa lúa chín',
      status: 'published',
      hero_image: '/images/catalog/sapa-terraces.webp',
      published_at: '2026-08-15T12:00:00',
    },
  }));
  await page.goto('/travel-guide/kinh-nghiem-du-lich-sapa-mua-lua');
  await expect(page.getByRole('heading', { level: 1, name: /Sapa mùa lúa chín/ })).toBeVisible();

  const cover = page.locator('img[src="/images/catalog/sapa-terraces.webp"]').first();
  await expect(cover).toBeVisible();
  await expect.poll(() => cover.evaluate((image) => image.naturalWidth)).toBeGreaterThan(1000);
  await page.getByRole('link', { name: 'Xem dịch vụ tại điểm đến' }).click();
  expect(new URL(page.url()).searchParams.get('location')).toBe('Sapa');
});

test('airport transfer shows its title and pickup details without a timetable', async ({ page, request }) => {
  const response = await request.get(apiBase + '/services?type=bus&size=12');
  expect(response.ok()).toBeTruthy();
  const payload = await response.json();
  const list = payload.data ?? payload;
  const transfer = (list.content ?? list).find((item) => item.slug === 'local-sample-airport-transfer');
  test.skip(!transfer, 'Airport transfer demo data is unavailable');

  await page.goto('/service/bus/' + (transfer.publicId ?? transfer.public_id));
  await expect(page.getByRole('heading', { level: 1, name: transfer.name })).toBeVisible();
  await expect(page.getByText('Giờ đón theo xác nhận')).toBeVisible();
  await expect(page.getByText('Giường nằm 40 chỗ', { exact: true })).toHaveCount(0);
});

test('flight and combo offers point to their matching service filters', async ({ page }) => {
  await page.route('**/api/vouchers', (route) => route.fulfill({
    json: [
      { code: 'TESTFLIGHT', title: 'Giảm giá vé máy bay', quantity: 10, discountType: 'percentage', discountValue: 10 },
      { code: 'TESTCOMBO', title: 'Combo khách sạn và tour', quantity: 10, discountType: 'percentage', discountValue: 10 },
    ],
  }));
  await page.goto('/promotions');
  const flight = page.locator('article').filter({ hasText: 'Giảm giá vé máy bay' });
  const combo = page.locator('article').filter({ hasText: 'Combo khách sạn và tour' });
  await expect(flight.getByRole('link', { name: /Xem dịch vụ áp dụng/ })).toHaveAttribute('href', '/search?type=flight');
  await expect(combo.getByRole('link', { name: /Xem dịch vụ áp dụng/ })).toHaveAttribute('href', '/search?type=combo');
});
