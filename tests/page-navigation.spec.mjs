import { test, expect } from '@playwright/test';

const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:4321';
test.use({ channel: 'chrome' });

test('all four sections share one page and navigation follows scrolling', async ({ page }) => {
  await page.goto(base);
  await expect(page.locator('main > .site-section')).toHaveCount(4);
  await page.locator('.nav-links a[data-section="research"]').click();
  await expect(page).toHaveURL(/#research$/);
  await expect(page.locator('.nav-links a[aria-current="page"]')).toHaveAttribute('data-section', 'research');
  await expect(page.locator('#research .paper-record')).toHaveCount(18);
  for (const id of ['project', 'cv', 'home']) {
    await page.evaluate(section => document.getElementById(section).scrollIntoView({ behavior: 'instant', block: 'start' }), id);
    await expect(page.locator('.nav-links a[aria-current="page"]')).toHaveAttribute('data-section', id);
  }
  await expect(page).toHaveURL(/\/#research$/);
});

test('long research content retains the Research highlight', async ({ page }) => {
  await page.goto(`${base}/#research`);
  await page.locator('#research .paper-record').nth(9).scrollIntoViewIfNeeded();
  await expect(page.locator('.nav-links a[aria-current="page"]')).toHaveAttribute('data-section', 'research');
});

test('mouse wheel changes the active section without changing routes', async ({ page }) => {
  await page.goto(base);
  await page.mouse.wheel(0, 1400);
  await expect(page.locator('.nav-links a[aria-current="page"]')).toHaveAttribute('data-section', 'research');
  await expect(page).toHaveURL(/\/$/);
});

test('old routes and paper permalinks land in the correct section', async ({ page }) => {
  await page.goto(`${base}/research/#pmid-41691569`);
  await expect(page).toHaveURL(/\/#pmid-41691569$/);
  await expect(page.locator('#pmid-41691569 .paper-abstract')).toHaveAttribute('open', '');
  await expect(page.locator('.nav-links a[aria-current="page"]')).toHaveAttribute('data-section', 'research');
  await page.goto(`${base}/cv/#contact`);
  await expect(page).toHaveURL(/\/#contact$/);
  await expect(page.locator('.nav-links a[aria-current="page"]')).toHaveAttribute('data-section', 'cv');
});

test('mobile scrolling and anchor links stay on the same page', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto(base);
  await page.locator('.nav-links a[data-section="project"]').click();
  await expect(page.locator('.nav-links a[aria-current="page"]')).toHaveAttribute('data-section', 'project');
  await expect(page).toHaveURL(/\/#project$/);
  await page.evaluate(() => document.getElementById('cv').scrollIntoView({ behavior: 'instant', block: 'start' }));
  await expect(page.locator('.nav-links a[aria-current="page"]')).toHaveAttribute('data-section', 'cv');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await context.close();
});

test('section links work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(base);
  await page.locator('.nav-links a[data-section="research"]').click();
  await expect(page).toHaveURL(/\/#research$/);
  await expect(page.locator('#research .paper-record')).toHaveCount(18);
  await context.close();
});

test('CV print action shows only the CV section', async ({ page }) => {
  await page.goto(`${base}/#cv`);
  await page.locator('#print-cv').click();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#cv')).toBeVisible();
  await expect(page.locator('#research')).toBeHidden();
  await expect(page.locator('#project')).toBeHidden();
});
