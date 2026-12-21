// E2E test: gửi đánh giá từ ReviewPage trong browser thật.
// Cần backend (localhost:4000) + Vite (localhost:5173) đang chạy.
import { test, expect } from '@playwright/test';

const apiBase = process.env.E2E_API_URL || 'http://localhost:4000/api';
const EMAIL = 'user@test.com';
const PASSWORD = '123456';

test('User gửi đánh giá thành công từ ReviewPage', async ({ page }) => {
  const networkLog = [];

  // 1) Login
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.locator('input[type="email"], input[name="identifier"]').first().fill(EMAIL);
  await page.locator('input[type="password"]').first().fill(PASSWORD);
  await page.getByRole('button', { name: /đăng nhập|login/i }).first().click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15_000 });

  // 2) Lấy token + 1 order completed chưa review
  const token = await page.evaluate(() => localStorage.getItem('token'));
  expect(token).toBeTruthy();

  const { order } = await page.evaluate(async ({ t, apiBase }) => {
    const headers = { Authorization: 'Bearer ' + t };
    const orders = await (await fetch(`${apiBase}/orders/me`, {
      headers,
    })).json();
    const completed = orders.filter((o) => o.status === 'completed');
    let reviewedFallback = null;
    for (const o of completed) {
      const r = await fetch(`${apiBase}/reviews/by-order/${o.public_id}`, {
        headers,
      });
      if (r.status === 404) {
        return { order: o };
      }
      if (!reviewedFallback && r.ok) reviewedFallback = { order: o, review: await r.json() };
    }
    // Bộ test phải chạy lại được nhiều lần. Nếu mọi đơn đã có review, xóa một
    // review của chính user rồi tạo lại qua UI bên dưới.
    if (reviewedFallback) {
      const reviewId = reviewedFallback.review.public_id || reviewedFallback.review.publicId;
      if (reviewId) {
        const removed = await fetch(`${apiBase}/reviews/${reviewId}`, {
          method: 'DELETE', headers,
        });
        if (removed.ok) return { order: reviewedFallback.order };
      }
    }
    return { order: null };
  }, { t: token, apiBase });
  expect(order, 'cần có order completed').toBeTruthy();
  console.log('Test order:', order.public_id, 'svc:', order.service_public_id);

  // 3) Track reviews POST
  const reviewRequestPromise = page
    .waitForRequest(
      (req) => req.url().includes('/api/reviews') && req.method() === 'POST',
      { timeout: 20_000 }
    )
    .catch(() => null);

  // 4) Mở trang review
  await page.goto(`/review/${order.public_id}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('textarea', { timeout: 10_000 });

  // 5) Click 5 sao
  const starBtns = page.locator('button:has(svg.lucide-star)');
  const count = await starBtns.count();
  expect(count).toBeGreaterThanOrEqual(5);
  await starBtns.nth(4).hover();
  await starBtns.nth(4).click({ force: true });
  await page.waitForTimeout(300);

  // 6) Gõ comment
  await page.locator('textarea').first().fill('E2E test từ Playwright — ' + new Date().toISOString());

  // 7) Click submit
  const submitBtn = page.locator('button', { hasText: /^Gửi đánh giá$/ }).first();
  await submitBtn.scrollIntoViewIfNeeded();
  await submitBtn.click();

  // 8) Chờ POST /reviews
  const req = await reviewRequestPromise;
  expect(req, 'POST /reviews phải fire trong 20s').toBeTruthy();
  console.log('POST /reviews body:', req.postData());

  // 9) Chờ success screen
  await page.waitForSelector('text=/Cảm ơn bạn!/i', { timeout: 15_000 });
  await page.screenshot({ path: 'screenshots/e2e-review-success.png', fullPage: true });
});
