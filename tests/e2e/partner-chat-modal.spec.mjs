import { expect, test } from '@playwright/test';

const apiBase = process.env.E2E_API_URL || 'http://localhost:4000/api';
const conversationPath = '/api/chat/conversations';
const conversationId = 'chat-modal-regression';
const firstMessage = 'Tôi muốn hỏi về giờ nhận phòng.';
const secondMessage = 'Khách sạn có giữ hành lý trước giờ nhận phòng không?';
const failureMessage = 'Chưa kết nối được với dịch vụ gửi tin nhắn.';

test('hotel partner chat sends with Enter and the send button without losing a failed draft', async ({ page, request }) => {
  const catalog = await request.get(apiBase + '/services?type=hotel&size=50');
  expect(catalog.ok()).toBeTruthy();
  const payload = await catalog.json();
  const hotel = (payload.data ?? payload).content.find(
    (service) => service.partnerPublicId ?? service.partner_public_id,
  );
  expect(hotel).toBeTruthy();
  const servicePublicId = hotel.publicId ?? hotel.public_id;

  const messages = [];
  const attempts = [];
  let failNextSend = false;
  await page.route((url) => url.pathname.startsWith(conversationPath), async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (path === conversationPath && req.method() === 'POST') {
      await route.fulfill({ json: { conversation: { public_id: conversationId }, items: [] } });
    } else if (path === conversationPath + '/' + conversationId + '/messages' && req.method() === 'POST') {
      const { body } = req.postDataJSON();
      attempts.push(body);
      if (failNextSend) {
        failNextSend = false;
        await route.fulfill({ status: 503, json: { message: failureMessage } });
        return;
      }
      const message = {
        public_id: 'chat-message-' + messages.length,
        sender_role: 'user',
        body,
        created_at: new Date().toISOString(),
      };
      messages.push(message);
      await route.fulfill({ json: { message } });
    } else {
      await route.fulfill({ json: { items: path === conversationPath ? [] : messages } });
    }
  });

  await page.goto('/login');
  await page.getByPlaceholder('email@example.com', { exact: true }).fill('user@test.com');
  await page.getByPlaceholder('Nhập mật khẩu', { exact: true }).fill('123456');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
  await page.goto('/service/hotel/' + servicePublicId);

  await page.getByRole('button', { name: 'Nhắn tin', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: /Trò chuyện với/ });
  const input = dialog.getByRole('textbox', { name: 'Tin nhắn' });
  const send = dialog.getByRole('button', { name: 'Gửi tin nhắn' });

  await input.fill(firstMessage);
  await expect(send).toBeEnabled();
  await input.press('Enter');
  await expect.poll(() => messages.map(({ body }) => body)).toEqual([firstMessage]);
  await expect(dialog.getByText(firstMessage, { exact: true })).toBeVisible();
  await expect(input).toHaveValue('');

  failNextSend = true;
  await input.fill(secondMessage);
  await send.click();
  await expect(dialog.getByRole('alert')).toHaveText(failureMessage);
  await expect(input).toHaveValue(secondMessage);
  await expect(dialog.getByText(secondMessage, { exact: true })).toHaveCount(0);

  await send.click();
  await expect.poll(() => messages.map(({ body }) => body)).toEqual([firstMessage, secondMessage]);
  await expect(dialog.getByText(secondMessage, { exact: true })).toBeVisible();
  await expect(input).toHaveValue('');
  expect(attempts).toEqual([firstMessage, secondMessage, secondMessage]);
});
