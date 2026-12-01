# AlphaBooks Automation Tests

Automated UI tests for the online bookstore [shop.alphabooks.vn](https://shop.alphabooks.vn/), written with [Playwright](https://playwright.dev/) for Node.js.

## Run

Requirements: [Node.js](https://nodejs.org/) 18 or newer, and an internet connection.

```bash
npm start
```

That single command:

1. installs the dependencies (`@playwright/test`),
2. downloads the Chromium and Firefox browsers used by Playwright (first run only),
3. runs every test in a **visible browser window**, slowed down (400 ms per action) so you can follow each step,
4. opens the **HTML report** in your browser when finished (with steps, screenshots and a video of every test).

To open the last report again: `npm run report`.

To run without opening browser windows (e.g. on a machine without a display): set the environment variable `HEADLESS=1`
(macOS/Linux: `HEADLESS=1 npm start`, Windows PowerShell: `$env:HEADLESS=1; npm start`).

## Safety

The tests run against the **live production website**. Tests that click "ĐẶT MUA" (place order) block every
non-GET request to the shop and to VNPAY inside the browser (`blockOrderSubmission()` in `tests/helpers.js`),
so **no real order is ever created**. The cart only lives in the test browser session.

## Test cases

| Test case | Requirement | What it checks | Expected outcome |
| --- | --- | --- | --- |
| ACC30 | NFR-04 | http:// redirects to https://, password field is masked | Pass |
| TC48 | FR-CAT-04 | Sort "Mặc định" (default) restores the original order | Pass |
| TC49 | FR-CAT-04 | Sort "Khuyến mãi" (promotion) orders by discount without dropping books | **Fail** – BUG-010 |
| TC50 | FR-PDP-02 | Quick View dialog shows cover, name, price, buy button | Pass |
| TC_PDP_14 | FR-PDP-05, BR-05 | 249,000đ − 20% = 199,200đ, savings 49,800đ | Pass |
| TC_PDP_15 | FR-PDP-08 | Mobile sticky bar: Call, Buy now, Consult; hotline and opening hours | **Fail** – BUG-011 |
| TC_PDP_16 | FR-PDP-10 | Reader reviews block: 5/5 (2 reviews), author and timestamp | Pass |
| TC_CHK_01 | FR-CHK-02 | Cart: change quantity, remove with confirmation, continue shopping | Pass |
| TC_CHK_03 | FR-CHK-03 | Invalid coupon shows an error, total unchanged | Pass |
| TC_CHK_04 | FR-CHK-04 | Empty checkout form shows "required" errors, nothing submitted | Pass |
| TC_CHK_05 (4 cases) | FR-CHK-04, BR-06 | Shipping phone: 9 digits, 10 digits, 11 digits, letters | 10 digits and letters Pass; **9 and 11 digits Fail** – BUG-012 |
| TC43 | FR-ORD-04 | Order lookup with an email that never ordered | Pass |
| TC46 | FR-ORD-03, BR-17 | Order lookup with From date later than To date | **Fail** – BUG-013 |
| TC_NFR_01 | NFR-12 | Privacy policy content | Pass |
| TC_NFR_03 | NFR-09 | Five main pages on Chromium **and** Firefox, no JavaScript errors | Pass |
| TC_NFR_04 | NFR-10 | No horizontal scrolling on a 375×812 phone screen | **Fail** – BUG-014 |

Last full run: **14 passed, 6 failed** (20 runs: TC_CHK_05 has 4 phone cases and TC_NFR_03 runs on two browsers).
Every failure is a real defect of the website, not a script error. Because the site is live, data such as reviews
or promotions may change over time and affect the results.

## Project structure

```
package.json            npm start = install + run all tests
playwright.config.js    browser, slow motion, report, Chromium/Firefox projects
tests/
  helpers.js            shared helpers (open page, add to cart, block order submission, ...)
  01_account.spec.js        ACC30
  02_category.spec.js       TC48, TC49, TC50
  03_product_detail.spec.js TC_PDP_14, TC_PDP_15, TC_PDP_16
  04_cart_checkout.spec.js  TC_CHK_01, TC_CHK_03, TC_CHK_04, TC_CHK_05
  05_order_lookup.spec.js   TC43, TC46
  06_non_functional.spec.js TC_NFR_01, TC_NFR_03, TC_NFR_04
materials/              project documents (requirements, test cases, evidence screenshots)
```
