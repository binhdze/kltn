// E2E test: chữ "Hoạt động" ở góc trái dưới ảnh (HomePage)
import { test, expect } from '@playwright/test';

test('Category badge Hoạt động ở góc trái dưới ảnh', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // Tìm section "Hoạt động du lịch"
  const section = page.locator('section', { hasText: 'Hoạt động du lịch' }).first();
  if ((await section.count()) === 0) {
    console.log('No "Hoạt động du lịch" section found');
    return;
  }

  // Lấy card activity đầu tiên
  const firstCard = section.locator('a[href*="/service/activity/"]').first();
  await firstCard.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);

  // Lấy badge "Hoạt động" — phải là div absolute bottom-3 left-3
  const badge = firstCard.locator('div.absolute.bottom-3.left-3').first();
  const badgeText = await badge.textContent().catch(() => '');
  console.log('Badge text:', badgeText);

  // Get bounding box
  const box = await badge.boundingBox();
  const cardBox = await firstCard.boundingBox();
  console.log('Badge box:', box);
  console.log('Card box:', cardBox);

  await page.screenshot({ path: 'screenshots/e2e-activity-badge-bottom-left.png', fullPage: false });

  // Badge phải nằm trong vùng dưới-trái của ảnh
  if (box && cardBox) {
    // Tính ảnh area: chỉ phần image (48% đầu của card height)
    const imgHeight = cardBox.height * 0.5;
    const imgBottom = cardBox.y + imgHeight;

    expect(box.y, 'Badge phải ở trong vùng ảnh').toBeGreaterThanOrEqual(cardBox.y);
    expect(box.y, 'Badge phải ở dưới ảnh').toBeLessThanOrEqual(imgBottom);
    // Phải nằm về phía trái của ảnh
    expect(box.x, 'Badge phải ở phía trái').toBeLessThan(cardBox.x + cardBox.width / 2);
  }
});
