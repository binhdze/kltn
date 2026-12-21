import { expect, test } from '@playwright/test';

const apiBase = process.env.E2E_API_URL || 'http://localhost:4000/api';

const roleRoutes = {
  user: ['/profile', '/orders', '/favorites', '/messages', '/my-orders', '/notifications'],
  partner: [
    '/partner', '/partner/analytics', '/partner/services', '/partner/services/create',
    '/partner/bookings', '/partner/reviews',
    '/partner/payouts', '/partner/revenue', '/partner/messages',
    '/partner/notifications', '/partner/settings',
  ],
  admin: [
    '/admin', '/admin/users', '/admin/partners', '/admin/services',
    '/admin/orders', '/admin/refunds', '/admin/withdrawals', '/admin/reviews',
    '/admin/promotions', '/admin/banners', '/admin/guides', '/admin/reports',
    '/admin/audit-log', '/admin/support', '/admin/settings',
  ],
};

async function authenticate(request, page, role) {
  const response = await request.post(`${apiBase}/auth/login`, {
    data: { identifier: `${role}@test.com`, password: '123456' },
  });
  expect(response.ok()).toBeTruthy();
  const payload = await response.json();
  const auth = payload.data ?? payload;
  const accessToken = auth.accessToken ?? auth.access_token ?? auth.token;
  const refreshToken = auth.refreshToken ?? auth.refresh_token;
  expect(accessToken).toBeTruthy();
  expect(auth.user).toBeTruthy();
  await page.addInitScript((session) => {
    localStorage.setItem('token', session.accessToken);
    if (session.refreshToken) localStorage.setItem('refreshToken', session.refreshToken);
    localStorage.setItem('user', JSON.stringify({
      ...session.user,
      name: session.user.fullName ?? session.user.full_name,
    }));
  }, { accessToken, refreshToken, user: auth.user });
}

for (const [role, path] of [['user', '/notifications'], ['partner', '/partner/notifications']]) {
  test(`the notification bell opens the ${role} inbox`, async ({ page, request }) => {
    await authenticate(request, page, role);
    await page.goto('/');
    await page.getByRole('link', { name: 'Thông báo', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole('heading', { name: 'Thông báo', exact: true })).toBeVisible();
    if (role === 'partner') {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/partner');
      await page.getByRole('link', { name: 'Thông báo', exact: true }).click();
      await expect(page).toHaveURL(/\/partner\/notifications$/);
    }
  });
}

test('customer notifications only open customer pages', async ({ page, request }) => {
  await authenticate(request, page, 'user');
  await page.route('**/api/notifications/me', (route) => route.fulfill({
    json: [
      { id: 1, read: true, title: 'Tin nhắn mới', link: '/messages/demo-conversation' },
      { id: 2, read: true, title: 'Cập nhật hỗ trợ', link: '/support/demo-ticket' },
      { id: 3, read: true, title: 'Thông báo cũ', link: '/partner/bookings/demo-order' },
    ],
  }));
  await page.goto('/notifications');
  await expect(page.getByRole('link', { name: /Tin nhắn mới/ })).toHaveAttribute('href', '/messages/demo-conversation');
  await expect(page.getByRole('link', { name: /Cập nhật hỗ trợ/ })).toHaveAttribute('href', '/support/demo-ticket');
  await page.getByRole('button', { name: /Thông báo cũ/ }).click();
  await expect(page).toHaveURL(/\/notifications$/);
});

for (const [role, routes] of Object.entries(roleRoutes)) {
  test(`${role} routes render without runtime or server errors`, async ({ page, request }) => {
    test.setTimeout(120_000);
    await authenticate(request, page, role);
    const failures = [];
    page.on('pageerror', (error) => failures.push(`page error: ${error.message}`));
    page.on('response', (response) => {
      if (response.url().startsWith(apiBase) && response.status() >= 400) {
        failures.push(`${response.status()} ${response.url()}`);
      }
    });

    for (const route of routes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).not.toContainText('Đang tải nội dung...', { timeout: 15_000 });
      await expect(page.locator('.animate-spin')).toHaveCount(0, { timeout: 15_000 });
      await expect(page).toHaveURL(new RegExp(route.replaceAll('/', '\\/')));
      await expect(page.locator('body')).not.toContainText('Trang không tìm thấy');
      await expect(page.locator('body')).not.toContainText('Đã có lỗi xảy ra');
      expect((await page.locator('body').innerText()).trim().length, `${route} rendered blank`).toBeGreaterThan(40);
    }
    expect(failures, failures.join('\n')).toEqual([]);
  });
}
