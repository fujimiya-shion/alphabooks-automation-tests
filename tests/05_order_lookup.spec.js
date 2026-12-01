// Module: Order lookup (ORD)
const { test, expect } = require('@playwright/test');
const { PATHS, openPage } = require('./helpers');

// Only interact inside the lookup form (the header search box is also named "q")
const FORM = '#frmIndexOrder';

test('TC43 - Look up an email that never ordered (FR-ORD-04)', async ({ page }) => {
  await test.step('Open the order lookup page', async () => {
    await openPage(page, PATHS.orderLookup);
  });
  await test.step('Enter an email that never ordered and click "Kiểm tra" (check)', async () => {
    await page.fill(`${FORM} input[name=q]`, 'test.never.ordered.2026@example.com');
    await page.locator(`${FORM} button[type=submit]`).click();
    await page.waitForTimeout(3000);
  });
  await test.step('Shows "Không tìm thấy đơn hàng theo yêu cầu." (no order found)', async () => {
    await expect(page.locator('#pfView')).toContainText('Không tìm thấy đơn hàng theo yêu cầu.');
  });
});

test('TC46 - From date later than To date (FR-ORD-03, BR-17)', async ({ page }) => {
  const dialogs = [];
  page.on('dialog', async (dialog) => { dialogs.push(dialog.message()); await dialog.accept(); });
  await test.step('Open the order lookup page', async () => {
    await openPage(page, PATHS.orderLookup);
  });
  await test.step('From 20/11/2026, To 10/11/2026, click "Kiểm tra" (check)', async () => {
    await page.fill(`${FORM} input[name=fromDate]`, '20/11/2026');
    await page.keyboard.press('Escape');
    await page.fill(`${FORM} input[name=toDate]`, '10/11/2026');
    await page.keyboard.press('Escape');
    await page.fill(`${FORM} input[name=q]`, '0912345678');
    await page.locator(`${FORM} button[type=submit]`).click();
    await page.waitForTimeout(3000);
  });
  await test.step('Must show an invalid date range error', async () => {
    const text = await page.locator('#pfView').innerText();
    const hasError = dialogs.length > 0 || /không hợp lệ|phải nhỏ hơn|phải lớn hơn/i.test(text);
    console.log(`   Dialogs: ${JSON.stringify(dialogs)} | Page shows "Không tìm thấy": ${text.includes('Không tìm thấy')}`);
    expect(hasError, 'No error message when From date > To date').toBe(true);
  });
});
