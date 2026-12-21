import { expect, test } from '@playwright/test';

const mobileBase = process.env.MOBILE_E2E_BASE_URL || 'http://localhost:8082';

test('mobile AI requires hotel selection and forwards future dates to booking form', async ({ page }) => {
  test.setTimeout(90_000);
  const future = (offset) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return date;
  };
  const iso = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const vi = (date) => `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
  const checkIn = future(30);
  const checkOut = future(32);
  await page.goto(mobileBase);
  await page.getByRole('button', { name: 'Mở trợ lý AI' }).click();
  await expect(page.getByText('VinTravel Smart Assistant')).toBeVisible();

  const input = page.getByRole('textbox', { name: 'Tin nhắn cho trợ lý' });
  await input.fill('Khách sạn Nha Trang dưới 3 triệu');
  await page.getByRole('button', { name: 'Gửi tin nhắn cho trợ lý' }).click();

  const choices = page.getByRole('button', { name: /^Chọn khách sạn / });
  await expect(choices.first()).toBeVisible({ timeout: 20_000 });
  expect(await choices.count()).toBeGreaterThan(1);
  await expect(page.getByText('AI đã chuẩn bị đặt chỗ')).toHaveCount(0);

  await expect(choices.first()).toBeEnabled();
  await choices.first().click();
  await expect(page.getByText(/^Tôi chọn /).last()).toBeVisible();
  await expect(page.getByText(/Vui lòng cho tôi.*ngày nhận phòng/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gửi tin nhắn cho trợ lý' })).toBeEnabled();
  await input.fill(`Từ ${vi(checkIn)} đến ${vi(checkOut)} cho 2 người`);
  await page.getByRole('button', { name: 'Gửi tin nhắn cho trợ lý' }).click();

  await expect(page.getByText('AI đã chuẩn bị đặt chỗ')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(`${iso(checkIn)} → ${iso(checkOut)}`)).toBeVisible();
  await page.getByText('Kiểm tra và xác nhận đặt chỗ').click();

  await expect(page.getByText(iso(checkIn), { exact: true })).toBeVisible();
  await expect(page.getByText(iso(checkOut), { exact: true })).toBeVisible();
  await expect(page.locator('input[value="2"]')).toBeVisible();
});
