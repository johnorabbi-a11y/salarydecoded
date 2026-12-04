const assert = require('node:assert/strict');
const { parseCsv, performance, compare, indexing } = require('./analyze-gsc-export');
const { placements } = require('./commercial');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const original = 'https://salarydecoded.com/uk/40000-salary/';
const newPage = 'https://salarydecoded.com/us/illinois/75000-salary/';
const catalogue = new Map([
  [original, { cohort: 'original', category: 'uk-annual' }],
  [newPage, { cohort: 'us-state', category: 'us-state' }]
]);
assert.deepEqual(parseCsv('\ufeffName,Number\r\n"one, ""two""","1,000"\r\n'), [{ Name: 'one, "two"', Number: '1,000' }]);
assert.throws(() => parseCsv('name\n"broken'), /Unclosed/);
for (const days of [7, 28]) {
  const fixture = (offset, clicks) => new Map([
    ['chart.csv', Array.from({ length: days }, (_, i) => ({ Date: new Date(Date.UTC(2026, 8, 1 + offset + i)).toISOString().slice(0, 10),
      Clicks: '3', Impressions: '50', Position: '10.5' }))],
    ['pages.csv', parseCsv(`Top pages,Clicks,Impressions,Position\n${original},${clicks},200,11.5\n${newPage},0,120,17\n`)],
    ['countries.csv', parseCsv('Country,Clicks,Impressions,Position\nUnited Kingdom,5,200,11.5\n')]
  ]);
  const now = performance(fixture(days, 2), catalogue);
  const prior = performance(fixture(0, 5), catalogue);
  assert.equal(now.propertyChart.impressions, days * 50);
  assert.equal(now.pageTable.cohorts.original.pagesWithClicks, 1);
  assert.equal(now.pageTable.cohorts['us-state'].pagesWithClicks, 0);
  assert.equal(now.pageTable.highImpressionsLowCtr.length, 2);
  assert.equal(now.pageTable.positions4To20.length, 2);
  assert.equal(now.countries[0].country, 'United Kingdom');
  assert.equal(compare(now, prior, days).originalPagesLosingClicks[0].clickChange, -3);
  assert.throws(() => compare(prior, now, days), /consecutive/);
}
const index = indexing(new Map([
  ['chart.csv', parseCsv('Date,Indexed,Not indexed\n2026-09-30,716,30\n')],
  ['critical issues.csv', parseCsv('Reason,Pages\n"Discovered - currently not indexed",10\n"Crawled - currently not indexed",8\nDuplicate without user-selected canonical,5\nSoft 404,2\n"Server error (5xx)",1\n')]
]), catalogue);
assert.equal(index.snapshot.indexed, 716);
assert.deepEqual(index.exclusions, { discovered: 10, crawled: 8, duplicateCanonical: 5, soft404: 2, serverError: 1 });

assert.equal(placements('uk/40000-salary'), '');
const settings = { enabled: true, ads: true, affiliates: true, engagement: true,
  offers: [{ route: 'uk/40000-salary', url: 'https://example.test/?a=1&b=2', label: '<sample>' }] };
assert.match(placements('uk/40000-salary', settings), /rel="sponsored noopener"/);
assert.match(placements('uk/40000-salary', settings), /&lt;sample&gt;/);
assert.throws(() => placements('uk/40000-salary', { ...settings,
  offers: [{ route: 'uk/40000-salary', url: 'javascript:void(0)' }] }), /HTTPS/);

const windowEvents = new EventTarget(), placement = new EventTarget();
const events = [];
const slot = { hidden: true, replaceChildren: () => events.push('cleared') };
placement.querySelector = () => slot;
placement.dataset = { engagement: 'on' };
windowEvents.addEventListener('salarydecoded:ad-slot', () => events.push('slot'));
windowEvents.addEventListener('salarydecoded:commercial-engagement', () => events.push('click'));
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'commercial-browser.js'), 'utf8'), {
  document: { querySelector: () => placement }, window: windowEvents, CustomEvent
});
placement.closest = () => true;
placement.dispatchEvent(new Event('click'));
assert.deepEqual(events, []);
windowEvents.dispatchEvent(new CustomEvent('salarydecoded:consent', { detail: { analytics: true, marketing: true } }));
placement.dispatchEvent(new Event('click'));
assert.equal(slot.hidden, false);
windowEvents.dispatchEvent(new CustomEvent('salarydecoded:consent', { detail: {} }));
placement.dispatchEvent(new Event('click'));
assert.equal(slot.hidden, true);
assert.deepEqual(events, ['slot', 'click', 'cleared']);
console.log('GSC CSV, cohort, 7/28-day, indexing and commercial consent fixtures passed.');
