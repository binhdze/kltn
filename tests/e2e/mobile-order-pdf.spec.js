import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const apiBase = process.env.E2E_API_URL || 'http://localhost:4000/api';
const mobileBase = process.env.MOBILE_E2E_BASE_URL || 'http://localhost:8082';

test('customer downloads a private booking PDF from Expo Web', async ({ page, request }) => {
  test.setTimeout(75_000);
  const login = await request.post(`${apiBase}/auth/login`, {
    data: { identifier: 'user@test.com', password: '123456' },
  });
  expect(login.ok()).toBeTruthy();
  const payload = await login.json();
  const session = payload.data ?? payload;
  const token = session.accessToken ?? session.access_token ?? session.token;
  const headers = { Authorization: 'Bearer ' + token };
  const orders = await request.get(`${apiBase}/orders/me`, { headers });
  expect(orders.ok()).toBeTruthy();
  const records = await orders.json();
  const order = (records.data ?? records).find((item) => item.status === 'completed');
  expect(order, 'Requires a completed customer booking in the test fixtures').toBeTruthy();
  const orderId = order.publicId ?? order.public_id;
  const orderCode = order.orderCode ?? order.order_code;
  const unauthenticated = await request.get(`${apiBase}/orders/${orderId}/confirmation.pdf`);
  expect([401, 403]).toContain(unauthenticated.status());

  await page.addInitScript(({ accessToken, user }) => {
    localStorage.setItem('vintravel.accessToken', accessToken);
    localStorage.setItem('vintravel.user', JSON.stringify(user));
  }, { accessToken: token, user: session.user });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(mobileBase);
  await page.getByText('Đơn hàng', { exact: true }).last().click();
  await page.getByText(orderCode, { exact: true }).first().click();

  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Tải PDF', exact: true }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe(`VinTravel-${orderCode}.pdf`);
  const bytes = await readFile(await download.path());
  expect(bytes.toString('ascii', 0, 5)).toBe('%PDF-');
});
