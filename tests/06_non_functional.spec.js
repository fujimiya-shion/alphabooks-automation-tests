// Non-functional requirements (NFR)
const { test, expect } = require('@playwright/test');
const { PATHS, MOBILE, openPage, addBooksToCart } = require('./helpers');

test('TC_NFR_01 - Privacy policy page (NFR-12)', async ({ page }) => {
  await test.step('Open the privacy policy page', async () => {
    await openPage(page, PATHS.privacyPolicy);
  });
  await test.step('Contains the operator, collected data, purposes and third parties', async () => {
    const body = page.locator('body');
    await expect(body).toContainText('CÔNG TY CỔ PHẦN SÁCH ALPHA');
    await expect(body).toContainText('Thông tin cá nhân có thể được thu thập');
    await expect(body).toContainText('Mục đích sử dụng thông tin');
    const text = (await body.innerText()).toLowerCase();
    expect(text).toContain('đơn vị vận chuyển');
    expect(text).toContain('đơn vị thanh toán');
  });
  await test.step('Scroll through the content', async () => {
    await page.mouse.wheel(0, 1500);
    await page.waitForTimeout(1500);
  });
});

// Runs on both Chromium and Firefox (see projects in playwright.config.js)
test('TC_NFR_03 - Browser compatibility: Chromium and Firefox (NFR-09)', async ({ page, browserName }) => {
  const jsErrors = [];
  page.on('pageerror', (error) => jsErrors.push(error.message));
  console.log(`   Browser: ${browserName}`);

  await test.step('Add 1 book to the cart: the cart badge increases', async () => {
    await addBooksToCart(page, [0]);
    await expect(page.locator('header')).toContainText(/1\s*Giỏ hàng/);
  });
  const pages = [
    ['Home', PATHS.home, 'header'],
    ['Category', PATHS.category, '.product_container .box-product'],
    ['Product detail', PATHS.productDetail, 'text=Chọn mua'],
    ['Cart', PATHS.cart, 'button.btn-checkout'],
    ['Order lookup', PATHS.orderLookup, '#frmIndexOrder'],
  ];
  for (const [name, path, element] of pages) {
    await test.step(`${name}: loads successfully and renders correctly`, async () => {
      const response = await openPage(page, path);
      expect(response.status()).toBe(200);
      await expect(page.locator(element).first()).toBeVisible();
    });
  }
  await test.step('No JavaScript errors', async () => {
    expect(jsErrors).toEqual([]);
  });
});

test.describe('On mobile', () => {
  test.use(MOBILE);

  test('TC_NFR_04 - Responsive layout on a 375x812 screen (NFR-10)', async ({ page }) => {
    await test.step('Add 1 book so the cart page has content', async () => {
      await addBooksToCart(page, [0]);
    });
    await test.step('The menu collapses into a ☰ button on mobile', async () => {
      await openPage(page, PATHS.home);
      // The page has several ☰ icons (some hidden); check that at least one is visible
      await expect(page.locator('header .ph-list:visible').first()).toBeVisible();
    });
    const pages = [
      ['Home', PATHS.home],
      ['Category', PATHS.category],
      ['Product detail', PATHS.productDetail],
      ['Cart', PATHS.cart],
      ['Order lookup', PATHS.orderLookup],
    ];
    for (const [name, path] of pages) {
      await test.step(`${name}: no horizontal scrollbar (width at most 375px)`, async () => {
        await openPage(page, path);
        await page.mouse.wheel(0, 800);
        await page.waitForTimeout(800);
        const width = await page.evaluate(() =>
          Math.max(document.documentElement.scrollWidth, document.body.scrollWidth));
        console.log(`   ${name}: page width = ${width}px`);
        expect.soft(width, `${name} is ${width}px wide, wider than the 375px screen`).toBeLessThanOrEqual(375);
      });
    }
  });
});
