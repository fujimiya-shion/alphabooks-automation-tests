// Module: Product detail (PDP) - book "Dầu và Máu"
const { test, expect } = require('@playwright/test');
const { PATHS, MOBILE, openPage } = require('./helpers');

test('TC_PDP_14 - Price and savings on the product page (FR-PDP-05, BR-05)', async ({ page }) => {
  await test.step('Open the product page of "Dầu và Máu"', async () => {
    await openPage(page, PATHS.productDetail);
  });
  await test.step('Original 249,000đ with 20% off => sale price 199,200đ, savings 49,800đ', async () => {
    const originalPrice = 249000, discountPercent = 20;
    const salePrice = originalPrice * (1 - discountPercent / 100);
    const savings = originalPrice - salePrice;
    const format = (n) => n.toLocaleString('de-DE') + 'đ'; // 199200 -> "199.200đ"
    const body = page.locator('body');
    await expect(body).toContainText(`Giá bán: ${format(salePrice)}`);
    await expect(body).toContainText(format(originalPrice));
    await expect(body).toContainText(`Tiết kiệm: ${format(savings)}`);
    await expect(body).toContainText(`-${discountPercent}%`);
  });
});

test('TC_PDP_16 - Reader reviews block (FR-PDP-10)', async ({ page }) => {
  // Note: review data on the live site may change over time
  await test.step('Open the product page and scroll to the reviews block', async () => {
    await openPage(page, PATHS.productDetail);
    const reviews = page.getByText('ĐÁNH GIÁ CỦA ĐỘC GIẢ', { exact: false }).first();
    await reviews.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
  });
  await test.step('Shows the average 5/5 (2 reviews) and the breakdown per star level', async () => {
    const body = page.locator('body');
    await expect(body).toContainText('5/5');
    await expect(body).toContainText('(2 đánh giá)');
    await expect(body).toContainText('100%');
  });
  await test.step('Each review shows the author and the date/time', async () => {
    const text = await page.locator('body').innerText();
    const timestamps = text.match(/\d{2}-\d{2}-\d{4} \d{2}:\d{2}/g) || [];
    console.log(`   Reviews with a timestamp: ${timestamps.length}`);
    expect(timestamps.length).toBeGreaterThanOrEqual(2);
  });
});

test.describe('On mobile', () => {
  test.use(MOBILE);

  test('TC_PDP_15 - Call / Consult sticky bar and hotline (FR-PDP-08)', async ({ page }) => {
    await test.step('Open the product page on a phone and scroll down', async () => {
      await openPage(page, PATHS.productDetail);
      await page.mouse.wheel(0, 3000);
      await page.waitForTimeout(1500);
    });
    await test.step('The sticky bar shows "Gọi ngay", "Mua ngay" and "Tư vấn"', async () => {
      await expect(page.locator('a.mb_scroll_hotline')).toBeVisible();
      await expect(page.locator('.buy-now-mobile')).toBeVisible();
      await expect(page.locator('a.mb_scroll_fb')).toBeVisible();
    });
    await test.step('"Gọi ngay" calls the hotline 0932329959; opening hours Mon-Sat 8:00 - 17:00 are shown', async () => {
      await expect(page.locator('a.mb_scroll_hotline')).toHaveAttribute('href', 'tel:0932329959');
      const html = await page.content();
      expect(html).toContain('8:00 - 17:00');
    });
    await test.step('"Tư vấn" (Consult) must open a consultation channel (link must not be empty)', async () => {
      const href = await page.locator('a.mb_scroll_fb').getAttribute('href');
      console.log(`   href of the Consult button: "${href}"`);
      expect(href, 'The Consult button has an empty link, so it only reopens the same product page').not.toBe('');
    });
  });
});
