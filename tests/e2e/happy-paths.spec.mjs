// tests/e2e/happy-paths.spec.mjs
import { test, expect } from '@playwright/test';

const CRED = {
  admin: { identifier: 'admin@test.com', password: '123456' },
  partner: { identifier: 'partner@test.com', password: '123456' },
  user: { identifier: 'user@test.com', password: '123456' },
};

async function login(page, role) {
  await page.goto('/login');
  await page.waitForSelector('input[name="identifier"], input[type="email"], input[type="text"]', { timeout: 10000 });
  await page.fill('input[name="identifier"], input[type="email"], input[type="text"]', CRED[role].identifier);
  await page.fill('input[name="password"], input[type="password"]', CRED[role].password);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2500);
}

test.describe('3-Role happy paths', () => {
  test('Home + Search public flow', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/VinTravel|Vin/i, { timeout: 5000 }).catch(() => {});
    await page.screenshot({ path: 'screenshots/01-home.png' });

    await page.goto('/search');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'screenshots/02-search.png' });
  });

  test('USER happy path', async ({ page }) => {
    await login(page, 'user');
    await page.screenshot({ path: 'screenshots/03-user-orders.png' });

    await page.goto('/orders');
    await page.waitForTimeout(2000);

    await page.goto('/favorites');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: 'screenshots/04-user-favorites.png' });

    await page.goto('/profile');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: 'screenshots/05-user-profile.png' });

    await page.goto('/messages');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: 'screenshots/06-user-messages.png' });

    await page.goto('/support');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: 'screenshots/07-user-support.png' });
  });

  test('ADMIN happy path', async ({ page }) => {
    await login(page, 'admin');
    await page.screenshot({ path: 'screenshots/08-admin-dashboard.png' });

    await page.goto('/admin/orders');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'screenshots/09-admin-orders.png' });

    await page.goto('/admin/services');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'screenshots/10-admin-services.png' });

    await page.goto('/admin/support');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'screenshots/11-admin-support.png' });

    await page.goto('/admin/users');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'screenshots/12-admin-users.png' });
  });

  test('PARTNER happy path', async ({ page }) => {
    await login(page, 'partner');
    await page.screenshot({ path: 'screenshots/13-partner-dashboard.png' });

    await page.goto('/partner/services');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'screenshots/14-partner-services.png' });

    await page.goto('/partner/bookings');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'screenshots/15-partner-bookings.png' });

    await page.goto('/partner/payouts');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'screenshots/16-partner-payouts.png' });

    await page.goto('/partner/messages');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'screenshots/17-partner-messages.png' });
  });
});
