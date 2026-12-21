import { expect, test } from '@playwright/test';

const apiBase = process.env.E2E_API_URL || 'http://localhost:4000/api';
const mobileBase = process.env.MOBILE_E2E_BASE_URL || 'http://localhost:8082';
const moneyDigits = (value) => new Intl.NumberFormat('vi-VN').format(value);
const dataOf = (payload) => payload.data ?? payload;

async function routeOptions(request, type) {
  const catalog = await request.get(`${apiBase}/services?type=${type}&size=30`);
  expect(catalog.ok()).toBeTruthy();
  const records = dataOf(await catalog.json()).content;
  for (const service of records.filter((item) => Number(item.seatsAvailable ?? item.seats_available) >= 2)) {
    const id = service.publicId ?? service.public_id;
    const response = await request.get(`${apiBase}/services/${id}/${type}-fares`);
    expect(response.ok()).toBeTruthy();
    const fares = dataOf(await response.json());
    const first = fares[0];
    const upgrade = fares.find((fare) => fare.adult_price > first?.adult_price);
    if (upgrade) return { service, id, first, upgrade };
  }
  throw new Error(`No available ${type} with a higher-priced fare in the test catalog.`);
}

for (const type of ['flight', 'train']) {
  test(`website shows the selected ${type} fare in both adult price labels`, async ({ page, request }, testInfo) => {
    const { id, first, upgrade } = await routeOptions(request, type);
    await page.setViewportSize({ width: 1360, height: 900 });
    await page.goto(`/service/${type}/${id}`);
    await expect(page.getByTestId('transport-adult-fare')).toContainText(moneyDigits(first.adult_price));
    await page.getByRole('button', { name: new RegExp(`^${upgrade.label}`) }).click();
    await expect(page.getByTestId('transport-adult-fare')).toContainText(moneyDigits(upgrade.adult_price));
    await expect(page.getByTestId('transport-adult-unit-price')).toContainText(moneyDigits(upgrade.adult_price));
    if (type === 'flight') await expect(page.getByText('Loại toa', { exact: true })).toHaveCount(0);
    if (type === 'flight') {
      await page.getByText('Chọn hạng vé', { exact: true }).evaluate((heading) => {
        heading.scrollIntoView({ block: 'center' });
      });
    }
    await page.screenshot({ path: testInfo.outputPath(`${type}-price.png`), animations: 'disabled' });
  });
}

test('mobile submits separate adult and child counts and displays the quoted fare', async ({ page, request }) => {
  test.setTimeout(90_000);
  const { service, upgrade } = await routeOptions(request, 'flight');
  const login = await request.post(`${apiBase}/auth/login`, {
    data: { identifier: 'user@test.com', password: '123456' },
  });
  expect(login.ok()).toBeTruthy();
  const session = dataOf(await login.json());
  await page.addInitScript((auth) => {
    localStorage.setItem('vintravel.accessToken', auth.accessToken ?? auth.access_token ?? auth.token);
    localStorage.setItem('vintravel.user', JSON.stringify(auth.user));
  }, session);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(mobileBase);
  await page.getByText('Tìm kiếm', { exact: true }).last().click();
  await page.getByText('Máy bay', { exact: true }).click();
  await page.getByText('Tìm chuyến', { exact: true }).click();
  await page.getByText(service.name, { exact: true }).first().click();
  await page.getByRole('button', { name: new RegExp(upgrade.label) }).click();
  await page.getByRole('textbox', { name: 'Số trẻ em' }).fill('1');

  const pending = page.waitForResponse((response) => response.url().endsWith('/checkout/preview')
    && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Kiểm tra giá và chỗ trống' }).click();
  const response = await pending;
  expect(response.request().postDataJSON()).toMatchObject({
    quantity: 2, adults_count: 1, children_count: 1, cabin_class: upgrade.cabin_class,
  });
  expect(response.ok()).toBeTruthy();
  const total = upgrade.adult_price + upgrade.child_price;
  expect(dataOf(await response.json())).toMatchObject({ totalPrice: total });
  await expect(page.getByText('Tổng giá đặt chỗ')).toBeVisible();
  await expect(page.getByText(new RegExp(moneyDigits(total)))).toBeVisible();
});
