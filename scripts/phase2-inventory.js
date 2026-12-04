const { createPayEngine } = require('./pay-engine');
const engine = createPayEngine(require('./tax-data'));

// Each family fixes the question, jurisdiction, input unit and default tax year.
// Steps reflect pay denominations. Alternate spellings, tax years and deductions stay in the calculator.
const stateRanges = [[25000, 75000, 500], [76000, 175000, 1000], [177500, 250000, 2500]];
const gross = (country, directory, period, title, ranges, extra = {}) => ({
  country, directory, period, title, ranges, mode: 'gross', ...extra
});
const profile = (id, label) => gross('us', `us/${id}`, 'annual', `${label} salary after tax`,
  stateRanges, { state: id, jurisdiction: label, existingDirectory: false });

const families = [
  gross('uk', 'uk/salaries', 'annual', 'UK annual salaries',
    [[10000, 60000, 250], [60500, 150000, 500], [151000, 300000, 1000], [302500, 500000, 2500]], { existingDirectory: true }),
  gross('uk', 'uk/scotland', 'annual', 'Scottish annual salaries',
    [[10000, 55000, 250], [55500, 125000, 500], [126000, 250000, 1000], [252500, 500000, 2500]],
    { region: 'scotland', jurisdiction: 'Scotland', existingDirectory: true }),
  gross('uk', 'uk/hourly', 'hourly', 'UK hourly wages',
    [[8, 40, 0.25], [40.5, 100, 0.5], [101, 150, 1]], { existingDirectory: true }),
  gross('uk', 'uk/weekly', 'weekly', 'UK weekly pay',
    [[200, 1000, 10], [1025, 3500, 25], [3550, 6000, 50]], { existingDirectory: true }),
  gross('uk', 'uk/monthly', 'monthly', 'UK monthly pay',
    [[500, 5000, 50], [5100, 15000, 100], [15250, 25000, 250]], { existingDirectory: true }),
  gross('uk', 'uk/daily', 'daily', 'UK PAYE day rates',
    [[60, 300, 5], [310, 1000, 10], [1025, 2000, 25]]),
  gross('uk', 'uk/monthly-net-targets', 'monthly', 'UK monthly take-home targets',
    [[800, 5000, 100], [5250, 10000, 250]], { mode: 'net' }),
  gross('us', 'us/salary-guides', 'annual', 'US annual salaries',
    [[16000, 125000, 500], [126000, 250000, 1000], [252500, 500000, 2500]], { existingDirectory: true }),
  gross('us', 'us/hourly', 'hourly', 'US hourly wages',
    [[7.25, 7.25, 1], [8, 40, 0.25], [40.5, 100, 0.5], [101, 150, 1]]),
  gross('us', 'us/weekly', 'weekly', 'US weekly paychecks',
    [[200, 1000, 10], [1025, 3500, 25], [3550, 7000, 50]]),
  gross('us', 'us/biweekly', 'biweekly', 'US biweekly paychecks',
    [[400, 2000, 25], [2050, 7000, 50], [7100, 12000, 100]]),
  gross('us', 'us/semimonthly', 'semimonthly', 'US semimonthly paychecks',
    [[400, 2000, 25], [2050, 7000, 50], [7100, 12000, 100]]),
  gross('us', 'us/monthly', 'monthly', 'US monthly paychecks',
    [[750, 5000, 50], [5100, 12000, 100], [12250, 25000, 250]]),
  gross('us', 'us/monthly-net-targets', 'monthly', 'US monthly take-home targets',
    [[1200, 10000, 100], [10250, 18000, 250]], { mode: 'net' }),
  profile('illinois', 'Illinois'),
  profile('indiana', 'Indiana'),
  profile('michigan', 'Michigan'),
  profile('north-carolina', 'North Carolina'),
  profile('pennsylvania', 'Pennsylvania')
];

const unitSlugs = { hourly: 'hour', daily: 'day', weekly: 'week', monthly: 'month', biweekly: 'two-weeks', semimonthly: 'semimonthly-paycheck' };

function amountSlug(value) {
  return String(value).replace('.', '-');
}

function routeFor(family, amount) {
  const slug = amountSlug(amount);
  if (family.mode === 'net') return `${family.directory}/${slug}-take-home`;
  if (family.period !== 'annual') return `${family.directory}/${slug}-per-${unitSlugs[family.period]}`;
  const home = family.region || family.state ? family.directory : family.country;
  return `${home}/${slug}-salary`;
}

function intentFor(family, amount) {
  return [family.country, family.state || family.region || 'national', family.mode, family.period, Math.round(amount * 100)].join(':');
}

function valuesFor(ranges) {
  const values = new Set();
  for (const [first, last, step] of ranges) {
    const start = Math.round(first * 100);
    const limit = Math.round(last * 100);
    const interval = Math.round(step * 100);
    if (!Number.isSafeInteger(limit) || start <= 0 || start > limit || interval <= 0) throw new Error('Invalid pay denominations');
    for (let cents = start; cents <= limit; cents += interval) values.add(cents / 100);
  }
  return values;
}

function planPhase2(legacyValues) {
  const routes = new Set();
  const intents = new Set();
  return families.map(family => {
    const legacy = new Set(legacyValues[family.directory] || []);
    const candidates = [...valuesFor(family.ranges)];
    const eligible = candidates.filter(amount => family.region !== 'scotland' ||
      Math.abs(engine.uk(amount).net - engine.uk(amount, { region: 'scotland' }).net) >= 24);
    const values = [...new Set([...eligible, ...legacy])].sort((a, b) => a - b);
    const entries = values.map(amount => {
      const route = routeFor(family, amount);
      const intent = intentFor(family, amount);
      if (routes.has(route) || intents.has(intent)) throw new Error(`Duplicate scenario: ${route} (${intent})`);
      routes.add(route);
      intents.add(intent);
      return { amount, route, intent, legacy: legacy.has(amount) };
    });
    return { ...family, entries, regionalEquivalentsHeld: candidates.length - eligible.length };
  });
}

module.exports = { planPhase2 };
