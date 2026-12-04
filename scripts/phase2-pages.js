const taxData = require('./tax-data');

const periods = {
  annual: ['a year', 'Annual', 1],
  monthly: ['a month', 'Monthly', 12],
  weekly: ['a week', 'Weekly', 52],
  biweekly: ['every two weeks', 'Biweekly', 26],
  semimonthly: ['twice a month', 'Semimonthly', 24],
  hourly: ['an hour', 'Hourly'],
  daily: ['a day', 'Daily']
};

const formatters = Object.fromEntries([['uk', 'en-GB', 'GBP'], ['us', 'en-US', 'USD']].map(([country, locale, currency]) => [
  country, new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 2 })
]));

function amountLabel(family, value) {
  return formatters[family.country].format(value);
}

function bandFor(family, amount) {
  const widths = {
    annual: amount < 150000 ? 10000 : amount < 300000 ? 50000 : 100000,
    hourly: 10, daily: amount < 300 ? 100 : amount < 1000 ? 200 : 500,
    weekly: amount < 1000 ? 250 : amount < 3500 ? 500 : 1000,
    monthly: amount < 5000 ? 1000 : amount < 15000 ? 2500 : 5000,
    biweekly: amount < 2000 ? 500 : amount < 7000 ? 1000 : 2000,
    semimonthly: amount < 2000 ? 500 : amount < 7000 ? 1000 : 2000
  };
  const floor = Math.floor(amount / widths[family.period]) * widths[family.period];
  return `${family.directory}/amount-from-${floor}`;
}

function getBands(family) {
  const bands = new Map();
  for (const entry of family.entries) {
    const route = bandFor(family, entry.amount);
    if (!bands.has(route)) bands.set(route, []);
    bands.get(route).push(entry);
  }
  return bands;
}

function createPhase2Pages(ui, engine) {
  const { a, crumbs, hero, hub, layout, scenarioForm, table, resultPanel } = ui;
  const ukRules = taxData.uk['2026/27'];
  const usRules = taxData.us[2026];

  function directory(family, bands) {
    const n = x => amountLabel(family, x);
    const title = family.title;
    const bandRows = [...bands].map(([route, entries]) => [
      a(route, `${n(entries[0].amount)} to ${n(entries.at(-1).amount)}`), String(entries.length)
    ]);
    const calculateRoute = family.mode === 'net'
      ? (family.country === 'uk' ? 'tools/net-to-gross-calculator' : 'us/net-to-gross-calculator')
      : `${family.country}/salary-calculator`;
    return hub(family.directory, `${title} | SalaryDecoded`,
      `Browse ${title.toLowerCase()} from ${n(family.entries[0].amount)} to ${n(family.entries.at(-1).amount)}, with detailed estimates and editable calculations.`,
      title, family.mode === 'net' ? 'Choose your monthly take-home target to see the estimated gross salary needed.'
        : `Choose an amount to see estimated deductions and take-home pay. ${family.state ? taxData.stateModels[2026][family.state].scope : ''}`,
      `<section class="section"><h2>Browse by amount</h2>${table([['Pay range', 'Examples'], ...bandRows])}
        <p>${a(calculateRoute, 'Calculate a different amount')}</p></section>`);
  }

  function bandPage(family, route, entries) {
    const n = x => amountLabel(family, x);
    const title = `${family.title}: ${n(entries[0].amount)} to ${n(entries.at(-1).amount)}`;
    const rows = entries.map(({ amount, route: entryRoute }) => [a(entryRoute, n(amount))]);
    return hub(route, `${title} | SalaryDecoded`,
      `Find worked estimates for ${family.title.toLowerCase()} between ${n(entries[0].amount)} and ${n(entries.at(-1).amount)}.`,
      title, `Amounts are ${family.mode === 'net' ? 'take-home targets' : 'before tax'} ${periods[family.period][0]}.`,
      `<section class="section"><h2>Pay examples</h2>${table([['Amount'], ...rows])}<p>${a(family.directory, 'All ranges')}</p></section>`);
  }

  function scenario(family, entry, index) {
    const { amount, route, intent } = entry;
    const { country, period, mode, region, state } = family;
    const uk = country === 'uk';
    const n = value => amountLabel(family, value);
    const hours = uk ? 37.5 : 40;
    const isInverse = mode === 'net';
    const payUnits = periods[period][2] ?? (period === 'hourly' ? hours * 52 : 220);
    const jurisdiction = family.jurisdiction || (uk ? 'UK' : 'US');
    const calculate = gross => uk ? engine.uk(gross, { region }) : engine.us(gross, { state });
    const annualInput = engine.annualise(amount, period, hours);
    const salary = isInverse ? engine.grossForNet(annualInput, calculate) : annualInput;
    const result = calculate(salary);
    const netInPeriod = result.net / payUnits;
    const baseDeductions = uk ? result.incomeTax + result.ni : result.federal + result.socialSecurity + result.medicare +
      (result.stateTax ?? 0) + result.statePayroll;
    if (![salary, netInPeriod, baseDeductions].every(Number.isFinite) || Math.abs(salary - baseDeductions - result.net) > 0.01) {
      throw new Error(`Unbalanced calculation for ${route}`);
    }
    if (state && (!taxData.stateModels[2026][state]?.source || !result.stateTax)) {
      throw new Error(`State page lacks a distinct verified state calculation: ${route}`);
    }

    const place = family.jurisdiction || `the ${jurisdiction}`;
    const name = period === 'annual' ? `${n(amount)} salary after tax in ${place}`
      : isInverse ? `What gross salary gives ${n(amount)} a month after tax in ${place}?`
        : `${n(amount)} ${periods[period][0]} after tax in ${place}`;
    const summary = isInverse ? `A monthly take-home target of ${n(amount)} needs approximately ${n(salary)} in annual gross pay.`
      : `${n(amount)} gross ${periods[period][0]} is approximately ${n(netInPeriod)} after the deductions shown below.`;
    const scope = state ? taxData.stateModels[2026][state].scope : uk
      ? `${region === 'scotland' ? 'Scottish' : 'England, Wales and Northern Ireland'} Income Tax and Class 1 employee National Insurance. Base estimate excludes pensions and student loans.`
      : 'Federal income tax and employee Social Security and Medicare for a single filer. State and local taxes, credits and benefits are outside the base estimate.';
    const schedule = period === 'hourly' ? `${hours} paid hours a week and 52 paid weeks`
      : period === 'daily' ? `${payUnits} paid days in the year` : period === 'annual' ? 'annual salary' : `${payUnits} payments per year`;
    const details = [['Line item', 'Annual estimate'], ['Gross pay', n(salary)]];
    if (uk) {
      details.push(['Personal Allowance', n(result.allowance)], ['Income Tax', n(result.incomeTax)], ['Employee National Insurance', n(result.ni)]);
    } else {
      details.push(['Federal income tax', n(result.federal)], ['Social Security', n(result.socialSecurity)], ['Medicare', n(result.medicare)]);
      if (result.stateTax !== null) details.push([`${jurisdiction} income tax`, n(result.stateTax)]);
      if (result.statePayroll) details.push([result.statePayrollLabel, n(result.statePayroll)]);
    }
    details.push(['Estimated take-home', n(result.net)]);
    const periodRows = [['Pay schedule', 'Gross', 'Estimated take-home']];
    for (const [id, [, label, periodsPerYear]] of Object.entries(periods)) {
      if (!periodsPerYear && id !== period) continue;
      const divisor = periodsPerYear || payUnits;
      periodRows.push([label, n(salary / divisor), n(result.net / divisor)]);
    }
    let comparisonTitle;
    let comparisonRows;
    let comparisonNote = '';
    if (period === 'hourly' || period === 'daily') {
      const hourly = period === 'hourly';
      comparisonTitle = hourly ? 'How weekly hours change your take-home pay' : 'How paid days change your take-home pay';
      comparisonRows = [[hourly ? 'Paid hours per week' : 'Paid days per year', 'Annual gross', 'Monthly take-home']];
      const schedules = hourly ? [20, 30, 37.5, 40] : [180, 200, 220, 240];
      for (const units of schedules) {
        const gross = hourly ? engine.annualise(amount, period, units) : engine.annualise(amount, period, hours, 52, units);
        comparisonRows.push([String(units), n(gross), n(calculate(gross).monthly)]);
      }
      comparisonNote = hourly
        ? `Figures hold the hourly rate constant and assume 52 paid weeks. Overtime and unpaid time can change the result. Check the applicable <a href="${uk ? 'https://www.gov.uk/national-minimum-wage-rates' : 'https://www.dol.gov/agencies/whd/minimum-wage/faq'}">minimum wage rules</a> for the job.`
        : `Use the employee gross day rate from the offer. If the amount is an umbrella assignment rate or contractor invoice rate, use the ${a('tools/contractor-day-rate-calculator', 'contractor day-rate calculator')} instead.`;
    } else if (state || region === 'scotland') {
      const benchmark = uk ? engine.uk(salary) : engine.us(salary);
      comparisonTitle = uk ? 'Compare with England, Wales and Northern Ireland' : 'Compare with the federal-only estimate';
      comparisonRows = [['Same salary', 'Annual take-home', 'Monthly take-home'], [jurisdiction, n(result.net), n(result.monthly)],
        [uk ? 'England, Wales and Northern Ireland' : 'Federal only', n(benchmark.net), n(benchmark.monthly)]];
      comparisonNote = `The modelled jurisdiction difference is ${n(Math.abs(result.monthly - benchmark.monthly))} a month at this salary.`;
    } else if (uk) {
      const plan2 = engine.uk(salary, { loan: 'plan2' });
      const pension = engine.uk(salary, { pensionPct: 5, pensionMode: 'sacrifice' });
      comparisonTitle = 'How pension and student loans change the result';
      comparisonRows = [['Scenario', 'Annual take-home', 'Monthly take-home'], ['Base estimate', n(result.net), n(result.monthly)],
        ['Plan 2 loan only', n(plan2.net), n(plan2.monthly)], ['5% pension salary sacrifice only', n(pension.net), n(pension.monthly)]];
      comparisonNote = 'The examples apply each optional deduction separately. Salary sacrifice results assume the arrangement is available and the employee can lawfully reduce pay by that amount.';
    } else {
      const joint = engine.us(salary, { filing: 'joint' });
      const head = engine.us(salary, { filing: 'head' });
      comparisonTitle = 'How filing status changes estimated take-home pay';
      comparisonRows = [['Filing status', 'Federal income tax', 'Take-home ' + periods[period][0]], ['Single', n(result.federal), n(netInPeriod)],
        ['Married filing jointly', n(joint.federal), n(joint.net / payUnits)], ['Head of household', n(head.federal), n(head.net / payUnits)]];
      comparisonNote = 'These are comparisons for one wage earner with the standard deduction. Eligibility for each filing status depends on your household.';
    }
    const sources = uk
      ? [[ukRules.sources[0], 'HMRC payroll thresholds'], [ukRules.sources[1], 'UK and Scottish Income Tax rates']]
      : [[usRules.sources[0], 'IRS federal tax tables'], [usRules.sources[1], 'SSA payroll thresholds']];
    if (state) {
      const rule = taxData.stateModels[2026][state];
      sources.push([rule.source, `${jurisdiction} tax rules`]);
      if (rule.allowancesSource) sources.push([rule.allowancesSource, `${jurisdiction} deduction rules`]);
      if (rule.payrollSource) sources.push([rule.payrollSource, `${jurisdiction} payroll contributions`]);
    }
    const neighbours = [family.entries[index - 1], family.entries[index + 1]].filter(Boolean);
    const dir = bandFor(family, amount);
    const cadenceNote = period === 'biweekly'
      ? 'This estimate assumes 26 checks and budgets the calendar-month average across 12 months. A two-check month is lower than that average, and an occasional 27-check year changes the calculation.'
      : period === 'semimonthly'
        ? 'A semimonthly salary has 24 checks, with two scheduled checks in each calendar month. A biweekly schedule generally has 26 checks.'
        : 'Pay-period figures distribute an annual estimate. Actual payroll deductions and pay dates can change individual checks.';
    return layout({
      route, title: `${name} | SalaryDecoded`,
      description: `${summary} View the ${result.year} ${jurisdiction} breakdown and compare the assumptions.`,
      body: crumbs([['', 'Home'], [family.directory, family.title], [route, n(amount)]]) +
        `<article data-pay-intent="${intent}" data-annual-gross="${salary.toFixed(2)}" data-annual-net="${result.net.toFixed(2)}">` +
        hero(name, summary) +
        resultPanel([
          [isInverse ? 'Gross needed each month' : 'Annual gross pay', n(isInverse ? Math.ceil(salary / 12 * 100) / 100 : salary), schedule],
          [isInverse ? 'Annual gross needed' : 'Estimated take-home', n(isInverse ? salary : netInPeriod), isInverse ? 'before deductions' : periods[period][0]],
          ['Average monthly take-home', n(result.monthly), result.year]
        ], scope) +
        scenarioForm({ country, amount, period, region, state, mode }) +
        `<section class="section"><h2>Estimated annual deductions</h2>${table(details)}<p>Pay basis: ${schedule}. ${scope}</p></section>
        <section class="section"><h2>Compare pay schedules</h2>${table(periodRows)}<p>${cadenceNote}</p></section>
        <section class="section"><h2>${comparisonTitle}</h2>${table(comparisonRows)}<p>${comparisonNote}</p></section>
        <section class="section"><h2>Sources and nearby amounts</h2><p>${sources.map(([href, label]) => `<a href="${href}">${label}</a>`).join(' &middot; ')}</p>
        <p>${a('tax-assumptions', 'Read the tax assumptions')}</p><div class="link-cloud">${a(dir, 'Browse this pay range')}
        ${neighbours.map(next => a(next.route, n(next.amount))).join(' ')}</div></section></article>`
    });
  }

  return { directory, bandPage, scenario, getBands };
}

module.exports = { createPhase2Pages };
