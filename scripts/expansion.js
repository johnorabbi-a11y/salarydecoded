const families = {
  ukAnnual: {
    min: 10000, max: 250000, step: 10,
    route: value => `uk/${value}-salary`,
    approved: {
      12570: 'The standard Personal Allowance and annualised employee NI primary threshold meet here.',
      26900: 'Plan 1 student loan deductions start above this annualised earnings threshold.',
      29385: 'Plan 2 student loan deductions start above this annualised earnings threshold.',
      33795: 'Plan 4 student loan deductions start above this annualised earnings threshold.',
      50270: 'The standard UK higher-rate Income Tax threshold coincides with the upper employee National Insurance limit.',
      125140: 'The standard Personal Allowance is fully tapered away and the additional rate applies to income above this point.'
    }
  },
  ukHourly: {
    min: 8, max: 150, step: 0.05,
    route: value => `uk/hourly/${String(value).replace('.', '-')}-per-hour`,
    approved: {
      8: 'The April 2026 rate for eligible apprentices and workers under 18.',
      10.85: 'The April 2026 minimum hourly rate for workers aged 18 to 20.',
      12.71: 'The April 2026 National Living Wage for workers aged 21 and over.'
    }
  },
  ukWeekly: {
    min: 100, max: 3000, step: 5,
    route: value => `uk/weekly/${value}-per-week`,
    approved: {
      2250: 'A higher weekly gross-pay example equivalent to 117,000 a year, inside the Personal Allowance taper.',
      2500: 'A higher weekly gross-pay example equivalent to 130,000 a year, above the additional-rate threshold.',
      2750: 'A weekly offer equivalent to 143,000 a year, for comparing take-home pay beyond the allowance taper.',
      3000: 'A weekly offer equivalent to 156,000 a year, with separate weekly and calendar-month budget figures.'
    }
  },
  ukMonthly: {
    min: 500, max: 20000, step: 25,
    route: value => `uk/monthly/${value}-per-month`,
    approved: {
      8500: 'At 102,000 gross a year, this monthly amount crosses into the Personal Allowance taper.',
      10000: 'A five-figure monthly gross offer equivalent to 120,000 a year, with a reduced Personal Allowance.',
      10500: 'At 126,000 gross a year, this monthly amount crosses the additional-rate threshold.',
      12500: 'A 150,000 annual salary offer expressed as regular gross monthly pay.'
    }
  },
  usAnnual: {
    min: 20000, max: 300000, step: 25,
    route: value => `us/${value}-salary`,
    approved: {
      28500: 'The federal single-filer standard deduction plus the top of the 10% taxable bracket.',
      66500: 'The federal single-filer gross-pay equivalent of the start of the 22% taxable bracket.',
      121800: 'The federal single-filer gross-pay equivalent of the start of the 24% taxable bracket.',
      184500: 'The 2026 Social Security wage base. Medicare continues above this cap.',
      217875: 'The federal single-filer gross-pay equivalent of the start of the 32% taxable bracket.',
      272325: 'The federal single-filer gross-pay equivalent of the start of the 35% taxable bracket.'
    }
  }
};

function planExpansion(existing) {
  const eligible = Object.fromEntries(Object.keys(families).map(key => [key, []]));
  const routes = new Set();
  const totals = { candidates: 0, existing: 0, eligible: 0, interactiveOnly: 0 };
  for (const [key, family] of Object.entries(families)) {
    const count = Math.round((family.max - family.min) / family.step);
    const values = new Set(Object.keys(family.approved).map(Number));
    for (let index = 0; index <= count; index++) {
      values.add(Number((family.min + index * family.step).toFixed(2)));
    }
    const legacy = new Set(existing[key]);
    for (const value of values) {
      totals.candidates++;
      if (legacy.has(value)) {
        totals.existing++;
      } else if (Object.hasOwn(family.approved, value)) {
        const route = family.route(value);
        if (routes.has(route)) throw new Error(`Duplicate candidate route: ${route}`);
        routes.add(route);
        eligible[key].push(value);
        totals.eligible++;
      } else {
        totals.interactiveOnly++;
      }
    }
  }
  return { eligible, routes, totals };
}

module.exports = { families, planExpansion };
