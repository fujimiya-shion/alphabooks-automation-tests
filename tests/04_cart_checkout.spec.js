// Module: Cart and checkout (CHK)
// SAFETY: every test that clicks "ĐẶT MUA" (place order) enables blockOrderSubmission(),
// so no real order is created.
const { test, expect } = require('@playwright/test');
const {
  PATHS, openPage, parseMoney, getCartTotal, addBooksToCart, blockOrderSubmission, fillShippingForm, getFormErrors,
} = require('./helpers');

test('TC_CHK_01 - Change quantity, remove a book and continue shopping (FR-CHK-02)', async ({ page }) => {
  // Clicking "Xóa" (remove) opens a browser confirm dialog: accept it automatically
  page.on('dialog', async (dialog) => {
    console.log(`   Dialog: "${dialog.message()}"`);
    await dialog.accept();
  });

  let names, prices;
  await test.step('Add 2 books to the cart', async () => {
    names = await addBooksToCart(page, [0, 1]);
  });
  await test.step('Open the cart: total = price of book A + price of book B', async () => {
    await openPage(page, PATHS.cart, 4000);
    prices = (await page.$$eval('.sale-price', (els) => els.map((el) => el.innerText))).map(parseMoney);
    expect(await getCartTotal(page)).toBe(prices[0] + prices[1]);
  });
  const ids = await page.$$eval('.qty-up', (els) => els.map((el) => el.dataset.id));
  await test.step('Increase book A to 2: the total updates', async () => {
    await page.locator(`.qty-up[data-id="${ids[0]}"]`).click();
    await page.waitForTimeout(3500);
    await expect(page.locator(`input.qty[data-id="${ids[0]}"]`)).toHaveValue('2');
    expect(await getCartTotal(page)).toBe(prices[0] * 2 + prices[1]);
  });
  await test.step('Remove book B: it disappears and the total decreases', async () => {
    await page.locator(`.removeCart[data-id="${ids[1]}"]`).click();
    await page.waitForTimeout(4000);
    await expect(page.locator('body')).not.toContainText(names[1]);
    expect(await getCartTotal(page)).toBe(prices[0] * 2);
  });
  await test.step('Click "Mua thêm" (continue shopping): back to the home page, cart still holds book A', async () => {
    await page.locator('a.buyMore').click();
    await page.waitForTimeout(3000);
    await expect(page).toHaveURL('https://shop.alphabooks.vn/');
    await openPage(page, PATHS.cart);
    await expect(page.locator('body')).toContainText(names[0]);
    expect(await getCartTotal(page)).toBe(prices[0] * 2);
  });
});

test('TC_CHK_03 - Apply an invalid coupon (FR-CHK-03)', async ({ page }) => {
  let totalBefore;
  await test.step('Add 1 book and open the cart', async () => {
    await addBooksToCart(page, [0]);
    await openPage(page, PATHS.cart);
    totalBefore = await getCartTotal(page);
  });
  await test.step('Enter coupon "KHONGHOPLE" and click "Áp dụng" (apply)', async () => {
    await page.fill('#coupon', 'KHONGHOPLE');
    await page.locator('#getCoupon').click();
    await page.waitForTimeout(3000);
  });
  await test.step('Shows an invalid coupon message and the total is unchanged', async () => {
    await expect(page.locator('body')).toContainText('Mã Coupon không chính xác');
    expect(await getCartTotal(page)).toBe(totalBefore);
  });
});

test('TC_CHK_04 - Leave required fields empty at checkout (FR-CHK-04)', async ({ page }) => {
  let blocked;
  await test.step('Add 1 book, open the cart, enable order blocking', async () => {
    await addBooksToCart(page, [0]);
    await openPage(page, PATHS.cart);
    blocked = await blockOrderSubmission(page);
  });
  await test.step('Leave the form empty and click "ĐẶT MUA" (place order)', async () => {
    await page.locator('button.btn-checkout').click();
    await page.waitForTimeout(3000);
  });
  await test.step('Shows "Trường này bắt buộc" (required) and no order is submitted', async () => {
    const errors = await getFormErrors(page);
    console.log(`   Errors shown: ${JSON.stringify(errors)}`);
    expect(errors.join(' ')).toContain('Trường này bắt buộc');
    expect(blocked.filter((r) => r.includes('/order/'))).toHaveLength(0);
  });
});

// TC_CHK_05: each phone number case runs in a fresh browser session
const PHONE_CASES = [
  { phone: '093232995', label: '9 digits (lower boundary)', valid: false },
  { phone: '0912345678', label: '10 digits (valid)', valid: true },
  { phone: '09123456789', label: '11 digits (upper boundary)', valid: false },
  { phone: '0912abc678', label: 'contains letters', valid: false },
];
for (const tc of PHONE_CASES) {
  test(`TC_CHK_05 - Shipping phone ${tc.label}: ${tc.phone} (FR-CHK-04, BR-06)`, async ({ page }) => {
    let blocked;
    await test.step('Add 1 book, open the cart, fill the shipping form, enable order blocking', async () => {
      await addBooksToCart(page, [0]);
      await openPage(page, PATHS.cart);
      await fillShippingForm(page);
      blocked = await blockOrderSubmission(page);
    });
    await test.step(`Enter phone ${tc.phone} and click "ĐẶT MUA" (place order)`, async () => {
      await page.locator('input[name=customerMobile]').pressSequentially(tc.phone, { delay: 80 });
      await page.locator('button.btn-checkout').click();
      await page.waitForTimeout(3500);
    });
    await test.step(tc.valid ? 'Valid phone: the form submits the order (request blocked, no real order)'
                             : 'Invalid phone: must show an error and not submit', async () => {
      const errors = await getFormErrors(page);
      const submitted = blocked.some((r) => r.includes('/order/save'));
      console.log(`   Errors: ${JSON.stringify(errors)} | Form tried to submit: ${submitted}`);
      if (tc.valid) {
        expect(submitted).toBe(true);
      } else {
        expect(submitted, `Phone ${tc.phone} was not rejected; the form still submitted the order`).toBe(false);
        expect(errors.length).toBeGreaterThan(0);
      }
    });
  });
}
