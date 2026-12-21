// E2E test: badge yêu thích phải khớp với danh sách thật từ backend.
import { test, expect } from '@playwright/test';

const apiBase = process.env.E2E_API_URL || 'http://localhost:4000/api';
const EMAIL = 'user@test.com';
const PASSWORD = '123456';

test('Badge yêu thích khớp với danh sách', async ({ page }) => {
  // 1) Login
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.locator('input[type="email"], input[name="identifier"]').first().fill(EMAIL);
  await page.locator('input[type="password"]').first().fill(PASSWORD);
  await page.getByRole('button', { name: /đăng nhập|login/i }).first().click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15_000 });

  // 2) Lấy số favorites từ backend
  const token = await page.evaluate(() => localStorage.getItem('token'));
  const serverCount = await page.evaluate(async ({ t, apiBase }) => {
    const r = await fetch(`${apiBase}/favorites/me`, {
      headers: { Authorization: 'Bearer ' + t },
    });
    const data = await r.json();
    return Array.isArray(data) ? data.length : 0;
  }, { t: token, apiBase });
  console.log('Backend favorites count:', serverCount);

  // 3) Đợi FavoritesSync chạy + Redux update
  await page.waitForTimeout(2500);

  // 4) Lấy badge count từ Redux
  const reduxCount = await page.evaluate(() => {
    // Try to read Redux state
    const root = document.getElementById('root');
    return window.__REDUX_DEVTOOLS_EXTENSION__ ? 'devtools' : 'unknown';
  });
  console.log('Redux devtools:', reduxCount);

  // 5) Vào trang favorites và check
  await page.goto('/favorites', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // Lấy badge text
  const badgeText = await page.locator('span.bg-red-50').first().textContent();
  console.log('Badge text:', badgeText);
  const badge = parseInt(badgeText?.trim() || '0', 10);
  console.log('Badge number:', badge, 'Server number:', serverCount);

  // Empty state hay có items?
  const emptyState = await page.locator('text=/Chưa có yêu thích nào/').isVisible().catch(() => false);
  const serviceCards = await page.locator('.grid > *').count();
  console.log('Empty state visible:', emptyState, 'Service cards:', serviceCards);

  await page.screenshot({ path: 'screenshots/e2e-favorites.png', fullPage: true });

  // Assert: badge phải khớp với server
  expect(badge, `Badge (${badge}) phải khớp server (${serverCount})`).toBe(serverCount);

  // Nếu server = 0 → phải hiển thị empty state, không có cards
  if (serverCount === 0) {
    expect(emptyState, 'Phải hiển thị empty state khi server = 0').toBe(true);
  }
});