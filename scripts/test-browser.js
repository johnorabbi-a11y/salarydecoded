const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((request, response) => {
  let file;
  try {
    const route = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    file = path.resolve(root, '.' + route + (route.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep) || !mime[path.extname(file)]) throw new Error('Unsupported path');
    response.setHeader('Content-Type', mime[path.extname(file)]);
    response.end(fs.readFileSync(file));
  } catch {
    response.writeHead(404).end();
  }
});

async function check() {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    async function open(route) {
      const response = await page.goto(base + route);
      assert.equal(response.status(), 200);
    }
    async function calculate(expected) {
      await page.getByRole('button', { name: 'Calculate', exact: true }).click();
      assert.match(await page.locator('[data-pay-output]').textContent(), expected);
    }

    await open('/uk/salary-calculator/');
    await page.getByLabel('Gross pay').fill('50270');
    await calculate(/£7,540\.00/);
    await page.getByLabel('Pay period').selectOption('hourly');
    await page.getByLabel('Gross pay').fill('12.71');
    await page.getByLabel('Hours per week').fill('24');
    await calculate(/£15,862\.08/);
    assert.equal(await page.getByLabel('Paid days per year').isVisible(), false);
    await page.getByLabel('Student loan').selectOption('plan5');
    await page.getByLabel('Tax year').selectOption('2025/26');
    assert.equal(await page.getByLabel('Student loan').inputValue(), 'none');
    assert.equal(await page.locator('[name="loan"] option[value="plan5"]').getAttribute('disabled'), '');

    await page.setViewportSize({ width: 375, height: 812 });
    await open('/us/salary-calculator/');
    await page.getByLabel('State income-tax coverage').selectOption('california');
    await calculate(/Excluded from this estimate/);
    await page.getByLabel('State income-tax coverage').selectOption('texas');
    await calculate(/State income tax\$0\.00/);
    await page.getByLabel('Filing status').selectOption('joint');
    await page.getByLabel('Gross pay').fill('133000');
    await calculate(/\$11,600\.00/);
    await page.getByLabel('Tax year').selectOption('2025');
    await page.getByLabel('Gross pay').fill('128450');
    await calculate(/\$11,157\.00/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    await open('/us/net-to-gross-calculator/');
    await calculate(/Annual take-home estimate\$60,000\.00/);
    await open('/tools/contractor-day-rate-calculator/');
    await page.getByLabel('Type of daily amount').selectOption('contractor');
    await calculate(/invoiced revenue before expenses and tax.*£77,000/s);
    await page.getByLabel('Type of daily amount').selectOption('umbrella');
    await page.getByLabel('Annual assignment costs').fill('5000');
    await calculate(/employee gross pay.*£72,000/s);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    await open('/uk/hourly/12-71-per-hour/');
    await calculate(/£24,784\.50/);
    await open('/tools/salary-sacrifice-calculator/');
    await page.getByRole('button', { name: 'Decode result' }).click();
    assert.match(await page.locator('[data-output]').textContent(), /£3,150\.6/);
    await open('/us/new-york/150000-salary/');
    assert.match(await page.locator('main').textContent(), /2025 single-filer/);
    await open('/us/pennsylvania/100000-salary/');
    assert.equal(await page.getByLabel('State income-tax coverage').inputValue(), 'pennsylvania');
    await calculate(/State income tax\$3,070\.00.*Pennsylvania employee unemployment contribution\$70\.00/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.getByLabel('Tax year').selectOption('2025');
    await calculate(/Excluded from this estimate/);

    await open('/us/biweekly/2050-per-two-weeks/');
    assert.equal(await page.getByLabel('Pay period').inputValue(), 'biweekly');
    await calculate(/Every two weeks\$1,731\.02/);
    await open('/us/semimonthly/2050-per-semimonthly-paycheck/');
    await calculate(/Twice a month\$1,738\.01/);
    await open('/uk/scotland/49750-salary/');
    assert.equal(await page.getByLabel('Income Tax region').inputValue(), 'scotland');
    await calculate(/£8,877\.05/);
    await open('/uk/daily/350-per-day/');
    await calculate(/£77,000\.00/);
    await page.getByLabel('Paid days per year').fill('200');
    await calculate(/£70,000\.00/);
    await open('/us/monthly-net-targets/5000-take-home/');
    await calculate(/Annual take-home estimate\$60,000\.00/);
    await open('/uk/salaries/amount-from-30000/');
    await page.getByRole('link', { name: '£30,250', exact: true }).click();
    assert.match(await page.locator('h1').textContent(), /£30,250/);
    await calculate(/£25,299\.60/);
    assert.deepEqual(errors, []);
    console.log('Desktop and 375px browser checks passed with no console errors.');
  } finally {
    await browser.close();
  }
}

check().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => server.close());
