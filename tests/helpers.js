// Shared helpers for the AlphaBooks test suite
const { expect } = require('@playwright/test');

const PATHS = {
  home: '/',
  login: '/user/signin',
  category: '/sach-tu-duy-ky-nang-pc376756.html',
  categoryEconomics: '/sach-kinh-te-tai-chinh-pc376758.html',
  productDetail: '/dau-va-mau-mohammed-bin-salman-va-tham-vong-tai-thiet-kinh-te-arap-p39105178.html',
  cart: '/cart/checkout',
  orderLookup: '/tra-cuu-don-hang',
  privacyPolicy: '/chinh-sach-bao-mat-n179289.html',
};

// Mobile emulation (375x812, iPhone-sized screen)
const MOBILE = {
  viewport: { width: 375, height: 812 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
};

// Open a page. The site runs tracking scripts continuously, so the network never goes idle:
// wait for the HTML to load, then give the page's JavaScript a few seconds to run.
// Network errors (e.g. ERR_NETWORK_CHANGED on unstable Wi-Fi) are retried up to 3 times.
async function openPage(page, path, extraWait = 3000) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(extraWait);
      return response;
    } catch (error) {
      if (attempt >= 3 || !/net::ERR_/.test(error.message)) throw error;
      console.log(`   Network error, retrying (${attempt}/3): ${error.message.split('\n')[0]}`);
      await page.waitForTimeout(3000);
    }
  }
}

// Convert a price string such as "135,200₫" or "199.200đ" to the number 135200
function parseMoney(text) {
  return Number(String(text).replace(/[^\d]/g, ''));
}

// Read the "Tổng cộng" (grand total) on the cart page as a number
async function getCartTotal(page) {
  const text = await page.locator('body').innerText();
  const match = text.match(/Tổng cộng:\s*([\d.,]+)đ/);
  return match ? parseMoney(match[1]) : null;
}

// Read the product cards on a category page: name, sale price, discount percent
async function readProductCards(page) {
  return page.$$eval('.product_container .box-product', (cards) =>
    cards.map((card) => ({
      name: (card.querySelector('.pro-name')?.innerText || '').trim(),
      price: (card.querySelector('.price')?.innerText || '').trim(),
      discount: Number((card.querySelector('.percent')?.innerText || '0').replace(/\D/g, '')) || 0,
    }))
  );
}

// Add books to the cart with the "Chọn mua" button inside the Quick View dialog of the category page.
// positions: card positions (0 = first book). Returns the names of the books that were added.
async function addBooksToCart(page, positions = [0]) {
  await openPage(page, PATHS.category);
  const names = [];
  for (const index of positions) {
    const card = page.locator('.product_container .box-product').nth(index);
    names.push((await card.locator('.pro-name').innerText()).trim());
    // The Quick View button only appears on hover; click it via JavaScript so the sticky header cannot block it
    await card.locator('.btn-quickview').evaluate((el) => el.click());
    await expect(page.locator('.modal.show .qv-add')).toBeVisible();
    await page.locator('.modal.show .qv-add').evaluate((el) => el.click());
    await page.waitForTimeout(2500);
    const closeButton = page.locator('.modal.show .btn-close');
    if (await closeButton.count()) await closeButton.first().evaluate((el) => el.click());
    await page.waitForTimeout(600);
  }
  return names;
}

// SAFETY: block order submission. Every non-GET request to the shop or to VNPAY is aborted inside
// the browser, so NO real order is ever created.
// Returns an array of the blocked requests (used to tell whether the form tried to submit an order).
async function blockOrderSubmission(page) {
  const blocked = [];
  await page.route('**/*', (route) => {
    const request = route.request();
    const host = new URL(request.url()).hostname;
    if (request.method() !== 'GET' && (host.endsWith('alphabooks.vn') || host.includes('vnpay'))) {
      blocked.push(`${request.method()} ${request.url()}`);
      return route.abort();
    }
    return route.continue();
  });
  return blocked;
}

// Fill the shipping form with test data (everything except the phone number)
async function fillShippingForm(page) {
  await page.fill('input[name=customerName]', 'Test User');
  await page.fill('input[name=customerAddress]', '1 Test Street');
  await page.selectOption('#cityId', { label: 'Hà Nội' });
  await page.waitForTimeout(2500);
  const districts = await page.$$eval('#districtId option', (opts) => opts.filter((o) => o.value).map((o) => o.value));
  await page.selectOption('#districtId', districts[0]);
  await page.waitForTimeout(2500);
  const wards = await page.$$eval('#wardId option', (opts) => opts.filter((o) => o.value).map((o) => o.value));
  await page.selectOption('#wardId', wards[0]);
  await page.waitForTimeout(800);
}

// Validation messages currently shown on the checkout form
async function getFormErrors(page) {
  return page.$$eval('.formError', (els) =>
    els.filter((el) => el.offsetParent !== null && el.innerText.trim()).map((el) => el.innerText.trim())
  );
}

module.exports = {
  PATHS, MOBILE, openPage, parseMoney, getCartTotal, readProductCards,
  addBooksToCart, blockOrderSubmission, fillShippingForm, getFormErrors,
};
