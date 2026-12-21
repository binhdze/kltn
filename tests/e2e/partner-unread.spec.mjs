import { expect, test } from '@playwright/test';

test('partner sees new messages in navigation and clears only the opened conversation', async ({ page }) => {
  test.setTimeout(45_000);
  const conversations = [
    { id: 'guest-a', name: 'Khách thử nghiệm A', texts: [] },
    { id: 'guest-b', name: 'Khách thử nghiệm B', texts: [] },
  ];
  const markedRead = [];
  const unreadIn = (conversation) => conversation.texts.filter((message) => !message.is_read).length;
  const addMessage = (conversation, text) => conversation.texts.push({
    public_id: conversation.id + '-' + conversation.texts.length,
    sender_role: 'user',
    body: text,
    is_read: false,
    created_at: new Date().toISOString(),
  });
  let countRequests = 0;

  await page.route((url) => url.pathname.startsWith('/api/partner/chat/'), async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === '/api/partner/chat/unread-count') {
      countRequests++;
      await route.fulfill({ json: { count: conversations.reduce((sum, item) => sum + unreadIn(item), 0) } });
      return;
    }
    if (path === '/api/partner/chat/conversations') {
      await route.fulfill({ json: {
        items: conversations.map((conversation) => ({
          public_id: conversation.id,
          user_name: conversation.name,
          partner_unread: unreadIn(conversation),
          last_message: conversation.texts.at(-1),
        })),
      } });
      return;
    }
    const conversation = conversations.find(({ id }) =>
      path.startsWith('/api/partner/chat/conversations/' + id + '/'),
    );
    if (conversation && path.endsWith('/messages') && request.method() === 'GET') {
      await route.fulfill({ json: { items: conversation.texts } });
    } else if (conversation && path.endsWith('/read') && request.method() === 'PUT') {
      markedRead.push(conversation.id);
      conversation.texts.forEach((message) => { message.is_read = true; });
      await route.fulfill({ json: { success: true } });
    } else {
      await route.fulfill({ status: 404, json: { message: 'Unexpected chat request in test' } });
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/login');
  await page.getByPlaceholder('email@example.com', { exact: true }).fill('partner@test.com');
  await page.getByPlaceholder('Nhập mật khẩu', { exact: true }).fill('123456');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await page.waitForURL((url) => url.pathname === '/partner');
  const sidebar = page.locator('aside');
  const messagesLink = sidebar.getByRole('link', { name: /^Tin nhắn/ });
  await expect.poll(() => countRequests).toBeGreaterThan(0);
  await expect(messagesLink).toHaveAccessibleName('Tin nhắn');

  addMessage(conversations[0], 'Mình muốn hỏi giờ nhận phòng.');
  addMessage(conversations[0], 'Mình đến vào buổi tối.');
  addMessage(conversations[1], 'Khách sạn có bãi đỗ xe không?');
  await expect(messagesLink).toHaveAccessibleName('Tin nhắn, 3 chưa đọc', { timeout: 12_000 });
  await expect(messagesLink.getByText('3', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Thu gọn menu' }).click();
  await expect(messagesLink.getByText('3', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mở rộng menu' }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('link', { name: 'Tin nhắn, 3 chưa đọc' })).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });

  await messagesLink.click();
  const guestA = page.getByRole('button', { name: /^Khách thử nghiệm A/ });
  await expect(guestA).toBeVisible();
  expect(markedRead).toEqual([]);
  await guestA.click();
  const messageHistory = page.getByRole('log', { name: 'Nội dung cuộc trò chuyện' });
  await expect(messageHistory.getByText('Mình muốn hỏi giờ nhận phòng.', { exact: true })).toBeVisible();
  await expect(messagesLink).toHaveAccessibleName('Tin nhắn, 1 chưa đọc');
  expect(markedRead).toEqual(['guest-a']);

  const guestB = page.getByRole('button', { name: /^Khách thử nghiệm B/ });
  await guestB.click();
  await expect(messageHistory.getByText('Khách sạn có bãi đỗ xe không?', { exact: true })).toBeVisible();
  await expect(messagesLink).toHaveAccessibleName('Tin nhắn');
  expect(markedRead).toEqual(['guest-a', 'guest-b']);
});
