const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const root = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname, '..');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.xml': 'application/xml', '.txt': 'text/plain' };
const server = http.createServer((request, response) => {
  let file;
  try {
    const route = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const candidate = path.resolve(root, '.' + route);
    if (!candidate.startsWith(root + path.sep) && candidate !== root) throw new Error('Unsupported path');
    if (!route.endsWith('/') && fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
      response.writeHead(301, { Location: route + '/' }).end();
      return;
    }
    file = path.resolve(root, '.' + route + (route.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep) || !mime[path.extname(file)]) throw new Error('Unsupported path');
    response.setHeader('Content-Type', mime[path.extname(file)]);
    response.end(fs.readFileSync(file));
  } catch {
    response.writeHead(404, { 'Content-Type': mime['.html'] }).end(fs.readFileSync(path.join(root, '404.html')));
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
    await page.getByLabel('Type of daily amount').selectOption('self-employed');
    await page.getByLabel('Annual allowable expenses').fill('5000');
    await calculate(/profit or loss before tax.*£72,000/s);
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
    await open('/tools/percentage-pay-rise-calculator/');
    await page.getByRole('button', { name: 'Decode result' }).click();
    assert.match(await page.locator('[data-output]').textContent(), /New annual gross: £63,000/);
    await open('/tools/overtime-impact-calculator/');
    await page.getByRole('button', { name: 'Decode result' }).click();
    assert.match(await page.locator('[data-output]').textContent(), /Additional annual gross: £7,800/);
    const response = await page.request.get(base + '/not-a-salary/', { maxRedirects: 0 });
    assert.equal(response.status(), 404);
    assert.match(await response.text(), /<meta name="robots" content="noindex">/);
    const redirect = await page.request.get(base + '/uk', { maxRedirects: 0 });
    assert.equal(redirect.status(), 301);
    assert.equal(redirect.headers().location, '/uk/');
    await open('/uk/40000-salary/?amount=1');
    assert.equal(await page.locator('[rel="canonical"]').getAttribute('href'), 'https://salarydecoded.com/uk/40000-salary/');

    const sample = [
      '/', '/uk/40000-salary/', '/uk/scotland/49750-salary/', '/uk/hourly/12-71-per-hour/', '/uk/weekly/800-per-week/',
      '/uk/monthly/3000-per-month/', '/uk/daily/350-per-day/', '/uk/monthly-net-targets/3000-take-home/',
      '/uk/salaries/', '/uk/salaries/amount-from-30000/', '/us/75000-salary/', '/us/hourly/25-per-hour/',
      '/us/weekly/1000-per-week/', '/us/biweekly/2050-per-two-weeks/', '/us/semimonthly/2050-per-semimonthly-paycheck/',
      '/us/monthly/5000-per-month/', '/us/monthly-net-targets/5000-take-home/', '/us/pennsylvania/100000-salary/',
      '/us/illinois/100000-salary/', '/us/indiana/100000-salary/', '/us/michigan/100000-salary/', '/us/north-carolina/100000-salary/',
      '/tools/percentage-pay-rise-calculator/', '/tools/contractor-day-rate-calculator/', '/tax-assumptions/'
    ];
    await page.addInitScript(() => {
      window.lab = { lcp: null, cls: 0 };
      new PerformanceObserver(list => {
        window.lab.lcp = list.getEntries().at(-1)?.startTime ?? null;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver(list => {
        window.lab.cls += list.getEntries().filter(entry => !entry.hadRecentInput)
          .reduce((score, entry) => score + entry.value, 0);
      }).observe({ type: 'layout-shift', buffered: true });
    });
    const lab = [];
    for (const width of [375, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of sample) {
        await open(route);
        assert.equal(await page.locator('h1').count(), 1, route);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${route} at ${width}`);
        assert.equal(await page.locator('[data-commercial]').count(), 0);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        lab.push({ route, width, ...await page.evaluate(() => window.lab) });
      }
    }
    const noJs = await browser.newPage({ javaScriptEnabled: false });
    await noJs.goto(base + '/uk/daily/350-per-day/');
    assert.match(await noJs.locator('h1').textContent(), /350/);
    assert.match(await noJs.locator('main').textContent(), /Estimated annual deductions/);
    assert.equal(await noJs.getByRole('button', { name: 'Calculate', exact: true }).isDisabled(), true);
    await noJs.close();
    const inputSamples = [];
    for (const width of [375, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await open('/uk/salary-calculator/');
      await page.evaluate(() => {
        const form = document.querySelector('[data-pay-scenario]');
        form.addEventListener('submit', event => { window.lastSubmitMs = performance.now() - event.timeStamp; }, { once: true });
      });
      await calculate(/Annual gross£60,000\.00/);
      inputSamples.push(await page.evaluate(() => window.lastSubmitMs));
    }
    const labLcp = lab.filter(row => row.lcp !== null);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ samplePages: sample.length, widths: [375, 768, 1280],
      errors, lcpSamples: labLcp.length, maxLcpMs: Math.max(0, ...labLcp.map(row => row.lcp)),
      maxObservedCls: Math.max(0, ...lab.map(row => row.cls)),
      maxSubmitHandlerElapsedMs: Math.max(...inputSamples) }, null, 2));
  } finally {
    await browser.close();
  }
}

check().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => server.close());
