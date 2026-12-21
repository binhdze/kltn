// E2E test filter cho trang /my-reviews
import { test, expect } from '@playwright/test';

test.setTimeout(120_000);

const apiBase = process.env.E2E_API_URL || 'http://localhost:4000/api';
const EMAIL = 'user@test.com';
const PASSWORD = '123456';

test('Filter đánh giá của tôi hoạt động đúng', async ({ page }) => {
  // 1) Login
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.locator('input[type="email"], input[name="identifier"]').first().fill(EMAIL);
  await page.locator('input[type="password"]').first().fill(PASSWORD);
  await page.getByRole('button', { name: /đăng nhập|login/i }).first().click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15_000 });

  // Test phải tự chuẩn bị dữ liệu, không phụ thuộc thứ tự chạy của review-flow.spec.
  const token = await page.evaluate(() => localStorage.getItem('token'));
  const reviewReady = await page.evaluate(async ({ accessToken, apiBase }) => {
    const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' };
    const current = await (await fetch(`${apiBase}/reviews/me`, { headers })).json();
    if (Array.isArray(current) && current.length > 0) return true;

    const orders = await (await fetch(`${apiBase}/orders/me`, { headers })).json();
    for (const order of orders.filter((item) => item.status === 'completed')) {
      const existing = await fetch(`${apiBase}/reviews/by-order/${order.public_id}`, { headers });
      if (existing.status !== 404) continue;
      const created = await fetch(`${apiBase}/reviews`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          service_public_id: order.service_public_id,
          order_public_id: order.public_id,
          rating: 5,
          comment: `Dữ liệu E2E bộ lọc — ${new Date().toISOString()}`,
        }),
      });
      return created.ok;
    }
    return false;
  }, { accessToken: token, apiBase });
  expect(reviewReady, 'cần có ít nhất một đánh giá để kiểm tra bộ lọc').toBeTruthy();

  // 2) Vào /my-reviews
  await page.goto('/my-reviews', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);

  // Đếm tổng reviews
  const totalText = await page.locator('text=/\\d+\\/\\d+ đánh giá/').first().textContent();
  const [, total] = totalText.match(/(\d+)\/(\d+)/).slice(1).map(Number);
  console.log('Total reviews:', total);
  expect(total).toBeGreaterThan(0);

  const cardSelector = 'div.space-y-4 > div.bg-white.rounded-2xl';
  expect(await page.locator(cardSelector).count()).toBe(total);

  // Helper: mở dropdown filter
  async function openFilter() {
    const overlay = page.locator('div.fixed.inset-0.z-10');
    if ((await overlay.count()) > 0) {
      await overlay.first().click({ force: true });
      await page.waitForTimeout(300);
    }
    const btn = page.locator('button').filter({ hasText: /^Lọc/ }).first();
    await btn.scrollIntoViewIfNeeded();
    await btn.click({ force: true });
    await page.waitForTimeout(300);
  }

  // ====== TEST 1: Rating filter "5" ======
  await openFilter();
  await page.locator('div.absolute button:has-text("5 ⭐")').first().click({ force: true });
  await page.waitForTimeout(800);

  const rating5Text = await page.locator('text=/\\d+\\/\\d+ đánh giá/').first().textContent();
  const [f1, t1] = rating5Text.match(/(\d+)\/(\d+)/).slice(1).map(Number);
  console.log('After rating=5:', f1, '/', t1);
  expect(f1).toBeLessThanOrEqual(t1);
  expect(await page.locator(cardSelector).count()).toBe(f1);
  expect(await page.locator('span:has-text("Từ 5 ⭐")').first().isVisible()).toBe(true);

  await page.screenshot({ path: 'screenshots/e2e-myreviews-rating5.png', fullPage: true });

  // ====== TEST 2: Reset filter ======
  await openFilter();
  await page.locator('button:has-text("Đặt lại bộ lọc")').click({ force: true });
  await page.waitForTimeout(500);

  const resetText = await page.locator('text=/\\d+\\/\\d+ đánh giá/').first().textContent();
  const [f2, t2] = resetText.match(/(\d+)\/(\d+)/).slice(1).map(Number);
  expect(f2).toBe(t2);

  // ====== TEST 3: Search filter ======
  const searchInput = page.locator('input[placeholder*="Tìm"]').first();
  await searchInput.scrollIntoViewIfNeeded();
  await searchInput.fill('Vinpearl');
  await page.waitForTimeout(800);

  const searchText = await page.locator('text=/\\d+\\/\\d+ đánh giá/').first().textContent();
  const [f3, t3] = searchText.match(/(\d+)\/(\d+)/).slice(1).map(Number);
  console.log('After search Vinpearl:', f3, '/', t3);
  expect(f3).toBeLessThanOrEqual(t3);
  expect(await page.locator(cardSelector).count()).toBe(f3);

  await page.screenshot({ path: 'screenshots/e2e-myreviews-search.png', fullPage: true });

  // ====== TEST 4: Empty state khi search không khớp ======
  await searchInput.fill('xyzabc-no-match-12345');
  await page.waitForTimeout(800);
  expect(
    await page.locator('text=/Không tìm thấy đánh giá phù hợp/').first().isVisible()
  ).toBe(true);
  await page.screenshot({ path: 'screenshots/e2e-myreviews-empty.png', fullPage: true });

  // ====== TEST 5: Sort by rating desc — first card phải có rating = 5 ======
  await searchInput.fill('');
  await page.waitForTimeout(500);
  const sortSelect = page.locator('select').first();
  await sortSelect.scrollIntoViewIfNeeded();
  await sortSelect.selectOption('rating_desc');
  await page.waitForTimeout(500);
  const cardsSorted = await page.locator(cardSelector).all();
  const firstCardYellow = await cardsSorted[0].locator('span.relative svg.text-yellow-400').count();
  console.log('First card yellow stars:', firstCardYellow);
  expect(firstCardYellow).toBe(5);
});
