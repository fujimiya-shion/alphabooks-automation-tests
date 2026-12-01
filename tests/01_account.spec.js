// Module: Account (ACC)
const { test, expect } = require('@playwright/test');
const { PATHS, openPage } = require('./helpers');

test('ACC30 - Password masking and HTTPS (NFR-04)', async ({ page, request }) => {
  await test.step('Visiting with http:// must redirect to https://', async () => {
    const response = await request.get('http://shop.alphabooks.vn' + PATHS.login, { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(response.status());
    expect(response.headers()['location']).toMatch(/^https:\/\//);
  });

  await test.step('Open the login page', async () => {
    await openPage(page, PATHS.login);
    expect(page.url()).toMatch(/^https:\/\//);
  });

  await test.step('Type a password: the field must mask characters (type="password")', async () => {
    const passwordInput = page.locator('input[name=password]');
    await expect(passwordInput).toBeVisible();
    await passwordInput.fill('Password123');
    await expect(passwordInput).toHaveAttribute('type', 'password');
  });
});
