// Module: Product category (CAT) and Quick View (PDP)
const { test, expect } = require('@playwright/test');
const { PATHS, openPage, readProductCards } = require('./helpers');

// Sort links on the category page; the labels are the Vietnamese texts shown on the site
const sortLink = (page, label) => page.locator('.sort-list a', { hasText: label });

test('TC48 - Sort products: Default (FR-CAT-04)', async ({ page }) => {
  let initialOrder;
  await test.step('Open the "Sách Tư Duy - Kỹ Năng" category and record the default order', async () => {
    await openPage(page, PATHS.category);
    initialOrder = (await readProductCards(page)).map((book) => book.name);
    expect(initialOrder.length).toBeGreaterThan(0);
  });
  await test.step('Choose "Giá tăng dần" (price ascending)', async () => {
    await sortLink(page, 'Giá tăng dần').click();
    await page.waitForTimeout(3000);
    await expect(page).toHaveURL(/show=priceAsc/);
  });
  await test.step('Choose "Mặc định" (default) again: the list must return to the initial order', async () => {
    await sortLink(page, 'Mặc định').click();
    await page.waitForTimeout(3000);
    await expect(page.locator('.sort-list a.active')).toHaveText('Mặc định');
    const orderAfter = (await readProductCards(page)).map((book) => book.name);
    expect(orderAfter).toEqual(initialOrder);
  });
});

test('TC49 - Sort products: Promotion (FR-CAT-04)', async ({ page }) => {
  // Expected: books with the highest discount come first and no book disappears
  let defaultCards;
  await test.step('Open the category and record the discounted books on the default page', async () => {
    await openPage(page, PATHS.category);
    defaultCards = await readProductCards(page);
  });
  await test.step('Choose "Khuyến mãi" (promotion)', async () => {
    await sortLink(page, 'Khuyến mãi').click();
    await page.waitForTimeout(3000);
    await expect(page.locator('.sort-list a.active')).toHaveText('Khuyến mãi');
  });
  await test.step('Check: discounts are in descending order and no book is missing', async () => {
    const promoCards = await readProductCards(page);
    const discounts = promoCards.map((book) => book.discount);
    console.log(`   Default: ${defaultCards.length} books | Promotion: ${promoCards.length} books, discounts: [${discounts}]`);
    for (let i = 0; i + 1 < discounts.length; i++) expect.soft(discounts[i]).toBeGreaterThanOrEqual(discounts[i + 1]);
    const maxDiscount = Math.max(...defaultCards.map((book) => book.discount));
    expect.soft(promoCards.length, 'Number of books after choosing Promotion must equal the default page').toBe(defaultCards.length);
    expect.soft(discounts[0], `The most discounted book (${maxDiscount}%) must come first`).toBe(maxDiscount);
  });
  await test.step('Repeat on the "Sách Kinh Tế - Tài Chính" category', async () => {
    await openPage(page, PATHS.categoryEconomics + '?show=discount');
    const economicsCards = await readProductCards(page);
    console.log(`   Economics category, Promotion: ${economicsCards.length} books`);
    expect.soft(economicsCards.length, 'The economics category must not be empty when sorted by Promotion').toBeGreaterThan(0);
  });
});

test('TC50 - Quick View from a product card (FR-PDP-02)', async ({ page }) => {
  let book;
  await test.step('Open the category and read the first book', async () => {
    await openPage(page, PATHS.category);
    book = (await readProductCards(page))[0];
  });
  const initialUrl = page.url();
  await test.step('Click "Xem nhanh" (Quick View) on the first card', async () => {
    await page.locator('.product_container .box-product .btn-quickview').first().evaluate((el) => el.click());
  });
  await test.step('The Quick View dialog shows the cover, name, price and the "Chọn mua" button', async () => {
    const dialog = page.locator('.modal.show');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(book.name);
    await expect(dialog.locator('img').first()).toBeVisible();
    await expect(dialog).toContainText(book.price.replace(/,/g, '.').replace(/\s*₫/, 'đ'));
    await expect(dialog.locator('.qv-add')).toContainText('Chọn mua');
    await page.waitForTimeout(1500);
  });
  await test.step('Close the dialog: still on the category page', async () => {
    await page.locator('.modal.show .btn-close').evaluate((el) => el.click());
    await expect(page.locator('.modal.show')).toHaveCount(0);
    expect(page.url()).toBe(initialUrl);
  });
});
