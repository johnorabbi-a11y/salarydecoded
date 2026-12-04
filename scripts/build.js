const fs = require('fs');
const path = require('path');
const taxData = require('./tax-data');
const { createPayEngine } = require('./pay-engine');
const { planExpansion, families } = require('./expansion');
const { scenarioForm } = require('./scenario-form');
const { renderSitemap, renderIndex } = require('./sitemap');
const { options, cohortFor, categoryFor } = require('./publication');
const { placements } = require('./commercial');
const { planPhase2 } = require('./phase2-inventory');
const { createPhase2Pages } = require('./phase2-pages');
const engine = createPayEngine(taxData);

const SOURCE = path.resolve(__dirname, '..');
const publication = options(process.argv.slice(2), SOURCE);
const ROOT = publication.output;
const SITE = 'https://salarydecoded.com';
// Only record independently dated substantive revisions, never the build date.
const meaningfulUpdates = Object.fromEntries(['about', 'methodology', 'editorial-standards', 'tax-assumptions', 'privacy', 'disclaimer']
  .map(route => [route, '2026-12-04']));

function range(start, end, step) {
  const values = [];
  for (let v = start; v <= end + 0.0001; v += step) values.push(Number(v.toFixed(2)));
  return values;
}
const ukSalaries = [...range(10000,100000,500), ...range(101000,200000,1000), ...range(205000,500000,5000)];
const usSalaries = [30000,40000,50000,60000,70000,75000,80000,90000,100000,120000,125000,150000,175000,200000,250000];
const scotlandSalaries = [20000,25000,30000,35000,40000,45000,50000,60000,70000,80000,90000,100000,125000,150000,200000];
const hourlyRates = [...range(10,50,0.5), ...range(51,100,1)];
const monthlyGrosses = range(1000,8000,250);
const weeklyGrosses = range(250,2000,50);
const expansion = planExpansion({
  ukAnnual: ukSalaries, ukHourly: hourlyRates, ukMonthly: monthlyGrosses, ukWeekly: weeklyGrosses, usAnnual: usSalaries
});
for (const [values, family] of [[ukSalaries, 'ukAnnual'], [hourlyRates, 'ukHourly'], [monthlyGrosses, 'ukMonthly'],
  [weeklyGrosses, 'ukWeekly'], [usSalaries, 'usAnnual']]) {
  values.push(...expansion.eligible[family]);
  values.sort((a, b) => a - b);
}
const phase2 = planPhase2({
  'uk/salaries': ukSalaries, 'uk/scotland': scotlandSalaries, 'uk/hourly': hourlyRates,
  'uk/monthly': monthlyGrosses, 'uk/weekly': weeklyGrosses, 'us/salary-guides': usSalaries
});
const statePages = [
  ['california', 'California', 100000],
  ['california', 'California', 150000],
  ['new-york', 'New York', 100000],
  ['new-york', 'New York', 150000],
  ['texas', 'Texas', 100000],
  ['texas', 'Texas', 150000],
  ['florida', 'Florida', 100000],
  ['florida', 'Florida', 150000],
];
const states = [
  ['california','California','Progressive state income tax makes the state example materially different from the national estimate.'],
  ['new-york','New York','State income tax changes the paycheck result before any city-level or local assumptions are considered.'],
  ['texas','Texas','No broad individual state income tax means federal tax and FICA do most of the payroll work in this model.'],
  ['florida','Florida','No broad individual state income tax keeps the state estimate close to the national no-state-tax scenario.'],
];
const tools = [
  ['tools/salary-to-hourly','Salary to Hourly Calculator','Convert annual pay into hourly, weekly and monthly equivalents.','salaryToHourly'],
  ['tools/hourly-to-salary','Hourly to Salary Calculator','Convert hourly pay into annual, monthly and weekly equivalents.','hourlyToSalary'],
  ['tools/pay-rise-calculator','Pay Rise Calculator','Estimate how much extra take-home pay a raise may actually create.','payRise'],
  ['tools/salary-comparison','Salary Comparison Calculator','Compare two salary offers by gross, estimated net and monthly difference.','compare'],
  ['tools/bonus-calculator','Bonus Calculator','Estimate the take-home impact of a one-off bonus.','bonus'],
  ['tools/pay-difference-calculator','Pay Difference Calculator','Compare the monthly and annual take-home difference between two salary amounts.','payDifference'],
  ['tools/percentage-pay-rise-calculator','Percentage Pay Rise Calculator','Convert a percentage raise into gross and estimated take-home pay difference.','percentRaise'],
  ['tools/monthly-salary-calculator','Monthly Salary Calculator','Turn annual salary into estimated monthly take-home pay for UK and US planning.','monthly'],
  ['tools/weekly-salary-calculator','Weekly Salary Calculator','Convert annual salary into weekly and hourly equivalents before judging a pay offer.','weekly'],
  ['tools/biweekly-pay-calculator','Biweekly Pay Calculator','Estimate annual salary as biweekly pay and compare it with monthly or weekly figures.','biweekly'],
  ['tools/overtime-impact-calculator','Overtime Impact Calculator','Model how extra hours can change gross pay, estimated take-home pay and real hourly value.','overtime'],
  ['tools/salary-increase-take-home-comparison','Salary Increase Take-Home Comparison','Compare a current salary and new salary using estimated net pay rather than gross pay alone.','increaseComparison'],
  ['tools/net-to-gross-calculator','Net to Gross Salary Calculator','Estimate the gross salary needed for a target take-home amount.','netToGross'],
  ['tools/pro-rata-salary-calculator','Pro-Rata Salary Calculator','Convert full-time salary into part-time annual, monthly and weekly pay.','proRata'],
  ['tools/part-time-salary-calculator','Part-Time Salary Calculator','Estimate part-time gross pay and take-home pay from weekly hours.','proRata'],
  ['tools/pension-contribution-calculator','Pension Contribution Calculator','Estimate how pension contributions change take-home pay.','pension'],
  ['tools/salary-sacrifice-calculator','Salary Sacrifice Calculator','Model salary sacrifice pension scenarios using the shared UK estimate.','salarySacrifice'],
  ['tools/student-loan-salary-calculator','Student Loan Salary Calculator','Estimate student-loan deductions alongside tax and National Insurance.','studentLoan'],
  ['tools/tax-code-calculator','Tax Code Calculator','Understand common UK tax code scenarios and their take-home-pay effect.','taxCode'],
  ['tools/contractor-day-rate-calculator','Contractor Day Rate Calculator','Convert a day rate into annualised gross income and estimated take-home pay.','dayRate'],
  ['tools/salary-vs-day-rate-calculator','Salary vs Day Rate Calculator','Compare permanent salary with contractor day-rate scenarios using cautious assumptions.','salaryVsDayRate'],
];
const guidePages = [
  ['guides/biweekly-take-home-pay','Biweekly Take-Home Pay Explained','Understand biweekly pay from annual salary, including why it differs from monthly and weekly estimates.','biweekly'],
  ['guides/tax-on-salary-uk','Tax on Salary UK','A plain-English guide to how UK Income Tax and National Insurance reduce gross salary.','tax'],
  ['guides/uk-salary-bands-explained','UK Salary Bands Explained','How personal allowance, basic rate, higher rate and additional rate thresholds affect take-home pay.','thresholds'],
  ['guides/pension-impact-on-take-home-pay','Pension Impact on Take-Home Pay','How pension contributions can reduce immediate take-home pay while changing the salary calculation.','pension'],
  ['guides/student-loan-take-home-pay','Student Loan Take-Home Pay','How UK student loan plans can reduce monthly salary after tax and National Insurance.','student'],
  ['guides/effective-tax-rate-explained','Effective Tax Rate Explained','Why effective tax rate is usually more useful than a headline tax band for salary planning.','effective'],
  ['guides/marginal-tax-rate-explained','Marginal Tax Rate Explained','How the next pound of salary can be deducted differently from your average pay.','marginal'],
  ['guides/salary-thresholds-uk','Important UK Salary Thresholds','Salary thresholds that can materially change take-home pay, pension choices and student-loan deductions.','thresholds'],
  ['guides/how-to-use-a-salary-calculator','How to Use a Salary Calculator','How to read gross, net, monthly, weekly and hourly salary estimates without over-trusting them.','calculator'],
  ['guides/pay-rise-after-tax','Pay Rise After Tax Guide','How to judge a pay rise by monthly take-home difference rather than headline salary.','payrise'],
  ['guides/bonus-tax-guide','Bonus Tax Guide','Why one-off bonus pay can feel different from a normal salary increase after deductions.','bonus'],
  ['guides/gross-pay-vs-net-pay','Gross Pay vs Net Pay','The practical difference between salary on paper and money available after payroll deductions.','grossnet'],
  ['guides/annual-to-monthly-salary','Annual to Monthly Salary','How annual salary translates into monthly pay and why payslips may not divide neatly by twelve.','monthly'],
  ['guides/annual-to-weekly-salary','Annual to Weekly Salary','How to convert annual salary into weekly pay without confusing gross and take-home figures.','weekly'],
  ['guides/hourly-rate-from-salary','Hourly Rate from Salary','How to turn a salary into an hourly figure and why working hours matter.','hourly'],
  ['guides/take-home-pay-checklist','Take-Home Pay Checklist','A practical checklist for reviewing salary, pension, student loans, bonuses and tax assumptions.','checklist'],
  ['guides/salary-offer-comparison-checklist','Salary Offer Comparison Checklist','Compare two job offers using take-home pay, pay frequency, pension and bonus context.','comparison'],
  ['guides/why-take-home-pay-differs','Why Take-Home Pay Differs','Why two people on the same salary can receive different net pay.','differences'],
  ['guides/high-salary-tax-traps','High Salary Tax Traps','High-income salary thresholds that can make extra pay feel smaller than expected.','highsalary'],
  ['guides/low-salary-tax-and-ni','Low Salary Tax and NI','How lower salary levels interact with personal allowance and National Insurance thresholds.','lowsalary'],
  ['guides/uk-vs-us-take-home-pay','UK vs US Take-Home Pay','Why UK and US salary calculators use different deduction models and assumptions.','comparison'],
  ['guides/calculator-assumptions-guide','Calculator Assumptions Guide','Which assumptions matter most when comparing salary calculator results.','methodology'],
  ['guides/how-uk-income-tax-works','How UK Income Tax Works','How the UK salary calculator applies personal allowance and progressive Income Tax bands.','tax'],
  ['guides/how-national-insurance-works','How National Insurance Works','How employee National Insurance differs from Income Tax in salary calculations.','tax'],
  ['guides/how-take-home-pay-is-calculated','How Take-Home Pay Is Calculated','How gross salary becomes annual, monthly and weekly take-home pay.','calculator'],
  ['guides/how-paye-works','How PAYE Works','How UK payroll usually deducts tax and National Insurance before salary reaches your bank account.','tax'],
  ['guides/tax-codes-explained','Tax Codes Explained','How common UK tax codes can change the salary-after-tax estimate.','thresholds'],
  ['guides/personal-allowance-explained','Personal Allowance Explained','How the personal allowance affects lower, middle and high salary estimates.','thresholds'],
  ['guides/higher-rate-tax-explained','Higher-Rate Tax Explained','What happens when salary enters the UK higher-rate band.','thresholds'],
  ['guides/additional-rate-tax-explained','Additional-Rate Tax Explained','How additional-rate Income Tax affects very high salary estimates.','highsalary'],
  ['guides/personal-allowance-taper-over-100000','Personal Allowance Taper Over 100000','Why salaries over 100000 can have a sharper effective deduction rate.','highsalary'],
  ['guides/salary-sacrifice-explained','Salary Sacrifice Explained','How salary sacrifice can change taxable salary and immediate take-home pay.','pension'],
  ['guides/workplace-pensions-and-take-home-pay','Workplace Pensions and Take-Home Pay','How pension contributions appear in salary estimates and payslips.','pension'],
  ['guides/student-loans-and-salary','Student Loans and Salary','How UK student-loan plans affect take-home pay.','student'],
  ['guides/bonuses-and-tax','Bonuses and Tax','How to think about bonus pay as employment income.','bonus'],
  ['guides/overtime-and-tax','Overtime and Tax','How extra hours can change gross pay and estimated net pay.','hourly'],
  ['guides/scotland-income-tax-vs-england-wales-ni','Scotland Income Tax vs England, Wales and NI','Why Scotland needs separate salary estimates.','thresholds'],
  ['guides/weekly-monthly-payroll-deductions','Weekly and Monthly Payroll Deductions','Why weekly and monthly salary estimates do not always match a single payslip exactly.','weekly'],
  ['guides/how-to-compare-two-salaries','How to Compare Two Salaries','Compare gross pay, take-home pay, benefits and pay period before judging an offer.','comparison'],
  ['guides/calculating-hourly-rate-from-salary','Calculating Hourly Rate from Salary','Convert annual salary to hourly pay without hiding the hours assumption.','hourly'],
  ['guides/calculating-annual-salary-from-hourly-pay','Calculating Annual Salary from Hourly Pay','Annualise an hourly rate using realistic weekly-hours assumptions.','hourly'],
  ['guides/pro-rata-salary-explained','Pro-Rata Salary Explained','How full-time salary converts into part-time or reduced-hours pay.','hourly'],
  ['guides/take-home-pay-after-pay-rise','Take-Home Pay After a Pay Rise','Why the net value of a pay rise is smaller than the gross increase.','payrise'],
];
const comparisonPages = [
  [40000,50000,'GBP','uk'],
  [50000,60000,'GBP','uk'],
  [70000,75000,'GBP','uk'],
  [75000,90000,'GBP','uk'],
  [100000,125000,'GBP','uk'],
  [50000,75000,'USD','us'],
  [75000,100000,'USD','us'],
  [100000,150000,'USD','us'],
];
const trust = [
  ['about','About SalaryDecoded','What SalaryDecoded is for, who it helps and how to interpret its estimates.'],
  ['methodology','Methodology','How SalaryDecoded calculates take-home pay and salary equivalents.'],
  ['tax-assumptions','Tax Assumptions','The tax years, thresholds and simplifications used in the calculators.'],
  ['editorial-standards','Editorial Standards','How SalaryDecoded keeps calculation-led content useful and clear.'],
  ['privacy','Privacy Policy','What the site stores, what calculators do locally and how user privacy is handled.'],
  ['disclaimer','Disclaimer','Limits of the estimates and why the site is educational, not advice.'],
  ['accessibility','Accessibility','Accessibility principles used across SalaryDecoded.'],
];

function ensureDir(file) { fs.mkdirSync(path.dirname(file), { recursive: true }); }
function write(file, text) {
  const full = path.join(ROOT, file);
  if (fs.existsSync(full) && fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n') === text) return;
  ensureDir(full);
  fs.writeFileSync(full, text);
}
function url(route) { return `${SITE}/${route ? route.replace(/\/?$/, '/') : ''}`; }
function fileFor(route) { return route ? `${route}/index.html` : 'index.html'; }
function money(n, currency) {
  const sym = currency === 'GBP' ? '&pound;' : '$';
  return sym + Math.round(n).toLocaleString('en-US');
}
function pct(n) { return `${(n * 100).toFixed(1)}%`; }
function plainMoney(n, currency) { return (currency === 'GBP' ? '£' : '$') + Math.round(n).toLocaleString('en-US'); }
function rateMoney(n) {
  return '&pound;' + (Number.isInteger(n) ? n.toLocaleString('en-GB') : n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
}
function usdRate(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}
function nearestAnnualRoute(gross) {
  return ukSalaries.reduce((best, s) => Math.abs(s - gross) < Math.abs(best - gross) ? s : best, ukSalaries[0]);
}
function rateSlug(rate) { return Number.isInteger(rate) ? `${rate}` : `${String(rate).replace('.', '-')}`; }
function bandedLinks(values, routeForValue, labelForValue, groupForValue) {
  const groups = new Map();
  for (const value of values) {
    const group = groupForValue(value);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(value);
  }
  return [...groups.entries()].map(([group, vals]) => `<section class="section"><h2>${group}</h2><div class="link-cloud">${vals.map(v=>a(routeForValue(v), labelForValue(v))).join('')}</div></section>`).join('');
}
function ukCalc(salary, pensionPct = 0, studentPlan = 'none') {
  return engine.uk(salary, { pensionPct, loan: studentPlan });
}
function scotlandCalc(salary, pensionPct = 0, studentPlan = 'none') {
  return engine.uk(salary, { region: 'scotland', pensionPct, loan: studentPlan });
}
function usCalc(salary, state = null) {
  const year = taxData.stateModels[2025][state]?.onlyGross ? '2025' : '2026';
  return engine.us(salary, { state, year });
}
function a(route, label) { return `<a href="/${route ? route.replace(/\/?$/, '/') : ''}">${label}</a>`; }
function crumbs(items) {
  const schema = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement:
    items.map(([route, name], index) => ({ '@type': 'ListItem', position: index + 1, name, item: url(route) })) };
  return `<nav class="breadcrumbs" aria-label="Breadcrumb">${items.map(([r,l],i)=> i === items.length-1 ? `<span aria-current="page">${l}</span>` : a(r,l)).join('<span aria-hidden="true">/</span>')}</nav><script type="application/ld+json">${JSON.stringify(schema)}</script>`;
}
function table(rows) {
  const headers = rows[0] || [];
  return `<div class="table-wrap" tabindex="0" role="region" aria-label="Comparison table"><table>${rows.map((r,i)=>`<tr>${r.map((c,j)=> i===0 ? `<th scope="col">${c}</th>` : `<td data-label="${headers[j] || ''}">${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
}
function metric(label, value, note = '') {
  return `<div class="metric"><span>${label}</span><strong>${value}</strong>${note ? `<small>${note}</small>` : ''}</div>`;
}
function resultPanel(items, trust) {
  return `<section class="result-panel" aria-label="Calculation summary">
    <div class="result-panel__intro"><p class="eyebrow">Decoded summary</p><p>${trust}</p></div>
    <div class="metric-grid">${items.map(([label,value,note]) => metric(label,value,note)).join('')}</div>
  </section>`;
}
function deductionBar(parts) {
  const total = parts.reduce((sum, p) => sum + Math.max(0, p.value), 0) || 1;
  return `<div class="deduction-bar" aria-label="Gross pay composition">${parts.filter(p => p.value > 0).map(p => `<span class="${p.class}" style="--w:${Math.max(4, (p.value / total) * 100).toFixed(2)}%">${p.label}</span>`).join('')}</div>`;
}
function faq(items, route) {
  const html = `<section class="section faq"><h2>FAQ</h2>${items.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`;
  const schema = { '@context':'https://schema.org', '@type':'FAQPage', mainEntity: items.map(([name, text]) => ({ '@type':'Question', name, acceptedAnswer:{ '@type':'Answer', text: text.replace(/<[^>]*>/g,'') } })) };
  return html + `<script type="application/ld+json">${JSON.stringify(schema)}</script>`;
}
function layout(page) {
  const canonical = url(page.route);
  const scope = page.route === '' ? 'scope-home' : page.route.startsWith('uk') ? 'scope-uk' : page.route.startsWith('us') ? 'scope-us' : page.route.startsWith('tools') ? 'scope-tools' : 'scope-trust';
  const lang = scope === 'scope-uk' || scope === 'scope-tools' ? 'en-GB' : scope === 'scope-us' ? 'en-US' : 'en';
  const interactive = /<form data-(?:pay-scenario=|day-rate\b)|data-calculator=/.test(page.body);
  const commercial = placements(page.route);
  const wordmark = `<svg class="wordmark" viewBox="0 0 284 48" role="img" aria-label="SalaryDecoded"><g class="wordmark-mark"><rect x="2" y="6" width="36" height="36" rx="10"/><path d="M10 31h20" class="mark-line"/><path d="M11 25l5-10 6 10 7-15" class="mark-zig"/></g><text x="50" y="31" class="wordmark-text">SalaryDecoded</text></svg>`;
  const org = { '@context':'https://schema.org', '@graph': [
    { '@type':'Organization', '@id':`${SITE}/#organization`, name:'SalaryDecoded', url:SITE+'/', description:'SalaryDecoded is an independent salary and take-home-pay calculation product.' },
    { '@type':'WebSite', '@id':`${SITE}/#website`, url:SITE+'/', name:'SalaryDecoded', publisher:{ '@id':`${SITE}/#organization` } },
    { '@type':'WebPage', '@id':canonical + '#webpage', url:canonical, name:page.title, inLanguage:lang, isPartOf:{ '@id':`${SITE}/#website` } },
    ...(interactive ? [{ '@type':'WebApplication', url:canonical, name:page.title, applicationCategory:'FinanceApplication', browserRequirements:'JavaScript' }] : [])
  ]};
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${page.title}</title>
  <meta name="description" content="${page.description}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="SalaryDecoded">
  <meta property="og:title" content="${page.title}">
  <meta property="og:description" content="${page.description}">
  <meta property="og:url" content="${canonical}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${page.title}">
  <meta name="twitter:description" content="${page.description}">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/style.css">
  <link rel="stylesheet" href="/assets/release.css">
  <script type="application/ld+json">${JSON.stringify(org)}</script>
</head>
<body class="${scope}">
  <header class="site-header">
    <a class="brand" href="/">${wordmark}</a>
    <nav aria-label="Primary">
      ${a('uk','UK')} ${a('us','US')} ${a('tools/salary-to-hourly','Tools')} ${a('methodology','Methodology')}
    </nav>
  </header>
  <a class="skip-link" href="#main-content">Skip to content</a>
  <main id="main-content">${page.body}${commercial}</main>
  <footer class="site-footer">
    <p>SalaryDecoded provides educational salary estimates, not payroll, tax, legal or financial advice.</p>
    <nav aria-label="Site information">${a('about','About')} <a href="/about/#contact">Contact</a> ${a('tax-assumptions','Tax assumptions')} ${a('editorial-standards','Editorial standards')} ${a('privacy','Privacy')} ${a('disclaimer','Disclaimer')} ${a('accessibility','Accessibility')}</nav>
  </footer>
${interactive ? '  <script defer src="/assets/pay-engine.js"></script>\n  <script defer src="/assets/calculators.js"></script>\n' : ''}${commercial ? '  <script defer src="/assets/commercial.js"></script>\n' : ''}</body>
</html>`;
}
function hero(h1, lead, cta = '') { return `<section class="hero"><div class="hero-copy"><p class="eyebrow">Understand what your salary is really worth</p><h1>${h1}</h1><p class="lead">${lead}</p>${cta}</div></section>`; }
function cards(items) { return `<div class="card-grid">${items.map(([r,t,d])=>`<article class="card"><h3>${a(r,t)}</h3><p>${d}</p></article>`).join('')}</div>`; }
function calcBox(kind) {
  if (kind === 'netToGross') return scenarioForm({ country: 'uk', amount: 3000, period: 'monthly', mode: 'net' });
  if (kind === 'dayRate' || kind === 'salaryVsDayRate') return dayRateBox(kind === 'salaryVsDayRate');
  const payCadences = { monthly: 'Monthly', weekly: 'Weekly', biweekly: 'Every two weeks' };
  const isCadence = Object.hasOwn(payCadences, kind);
  const isHourly = kind === 'hourlyToSalary';
  const title = {
    salaryToHourly:'Convert salary into usable pay figures',
    hourlyToSalary:'Convert hourly pay into salary',
    payRise:'Estimate the value of a raise',
    compare:'Compare two salary outcomes',
    payDifference:'Measure the difference between salary amounts',
    percentRaise:'Calculate a percentage raise',
    increaseComparison:'Compare a pay rise before and after deductions',
    overtime:'Estimate the take-home value of overtime',
    bonus:'Estimate a bonus impact',
    netToGross:'Estimate gross salary from target net pay',
    proRata:'Convert full-time pay into part-time pay',
    pension:'Estimate pension impact on take-home pay',
    salarySacrifice:'Model salary sacrifice take-home impact',
    studentLoan:'Estimate student-loan deductions',
    taxCode:'Test common tax code assumptions',
    dayRate:'Convert day rate into annual salary',
    salaryVsDayRate:'Compare salary with day-rate work'
  }[kind] || `${payCadences[kind]} pay estimate`;
  const copy = {
    salaryToHourly: 'Turn an annual salary into hourly, monthly and weekly equivalents for quick pay planning.',
    hourlyToSalary: 'Convert an hourly rate into annual salary equivalents before comparing offers or schedules.',
    payRise: 'Estimate how a higher salary changes take-home pay rather than only looking at gross income.',
    compare: 'Compare two salaries side by side using estimated net pay and monthly difference.',
    payDifference: 'Compare the gross and net gap as an annual amount, a monthly amount and a percentage of the starting salary.',
    percentRaise: 'Enter a percentage increase, not a second salary.',
    increaseComparison: 'Enter the current and proposed salaries to see how much of the gross increase is retained.',
    overtime: 'Enter regular annual salary, extra paid hours in a week and the actual overtime rate. The example assumes the same overtime every week.',
    bonus: 'Model a one-off bonus separately from recurring salary so the result is easier to interpret.',
    netToGross: 'Enter a target annual take-home amount and estimate the gross salary that may be needed.',
    proRata: 'Adjust a full-time salary by weekly hours and inspect the estimated take-home pay.',
    pension: 'Compare no-pension and pension-contribution scenarios from the same salary.',
    salarySacrifice: 'Estimate how reducing gross salary for pension sacrifice changes tax, NI and take-home pay.',
    studentLoan: 'Compare student-loan plan scenarios without sending personal details anywhere.',
    taxCode: 'Use common allowance assumptions to understand why tax code differences can change net pay.',
    dayRate: 'Annualise a contractor day rate using working-day assumptions, then estimate PAYE-style take-home pay.',
    salaryVsDayRate: 'Compare a permanent salary with an annualised day-rate scenario using clear assumptions.'
  }[kind] || 'Enter annual gross pay and compare how it is spread across payroll schedules.';
  const amountLabel = isHourly ? 'Gross hourly rate' : 'Annual gross salary';
  const compareLabel = { bonus: 'Gross bonus', proRata: 'Actual weekly hours', salaryToHourly: 'Paid hours per week',
    hourlyToSalary: 'Paid hours per week', percentRaise: 'Gross increase (%)', overtime: 'Overtime hours per week' }[kind] || 'New annual gross salary';
  const ukOnly = ['proRata', 'pension', 'salarySacrifice', 'studentLoan', 'taxCode'].includes(kind);
  const needsComparison = !isCadence && !['pension', 'salarySacrifice', 'studentLoan', 'taxCode'].includes(kind);
  const comparisonDefault = { proRata: 30, bonus: 5000, percentRaise: 5, overtime: 5, salaryToHourly: 37.5, hourlyToSalary: 37.5 }[kind] ?? 75000;
  const comparisonMax = { proRata: 37.5, percentRaise: 1000, overtime: 168, salaryToHourly: 168, hourlyToSalary: 168 }[kind] ?? 10000000;
  return `<section class="calculator app-surface calculator--${kind}" data-calculator="${kind}">
    <div class="tool-heading"><p class="eyebrow">Interactive estimate</p><h2>${title}</h2><p>${copy}</p></div>
    <div class="form-grid">
      <label>${amountLabel} <input data-input="amount" type="number" value="${isHourly ? 25 : 60000}" min="0" max="10000000" step="0.01" required></label>
      <label${needsComparison ? '' : ' hidden'}>${compareLabel} <input data-input="compare" type="number" value="${comparisonDefault}" min="${isHourly || kind === 'salaryToHourly' ? 0.01 : 0}" max="${comparisonMax}" step="0.01"${needsComparison ? ' required' : ' disabled'}></label>
${kind === 'overtime' ? '      <label>Gross overtime rate per hour <input data-input="overtimeRate" type="number" value="30" min="0" max="10000" step="0.01" required></label>\n' : ''}      <label${ukOnly ? ' hidden' : ''}>Region <select data-input="region"><option value="uk">UK</option><option value="us">US (federal only)</option></select></label>
      <label>Pension % (UK only) <input data-input="pension" type="number" value="5" min="0" max="30" step="0.1" required></label>
    </div>
    <button type="button" data-action="calculate">Decode result</button>
    <div class="result" role="status" data-output>Enter your figures to see a breakdown.</div>
    <p>${ukOnly ? 'UK figures are in pounds and use 2026/27 England, Wales and Northern Ireland Income Tax and annualised employee NI.' : 'UK figures are in pounds (2026/27); US figures are in dollars (2026 federal tax and FICA, single filer).'} Take-home is an annual estimate, not exact withholding. Optional pension contributions use the net-pay arrangement unless this tool models salary sacrifice.</p>
  </section>`;
}
function dayRateBox(compare) {
  return `<section class="calculator app-surface">
    <h2>Annualise a UK day rate</h2>
    <form data-day-rate>
      <div class="form-grid">
        <label>Daily amount (&pound;) <input type="number" name="rate" value="350" min="0" max="100000" step="0.01" required></label>
        <label>Paid or billable days <input type="number" name="days" value="220" min="1" max="366" step="1" required></label>
        <label>Type of daily amount <select name="employment">
          <option value="paye">PAYE employee gross pay</option>
          <option value="contractor">Contractor invoiced revenue</option>
          <option value="self-employed">Self-employed turnover</option>
          <option value="umbrella">Umbrella assignment rate</option>
        </select></label>
        <label hidden><span>Annual costs</span> (&pound;) <input type="number" name="costs" value="0" min="0" max="36600000" step="0.01" disabled required></label>
${compare ? '        <label>Permanent annual gross salary (&pound;) <input type="number" name="permanent" value="60000" min="0" max="10000000" step="0.01" required></label>\n' : ''}      </div>
      <button type="submit" disabled>Calculate</button>
      <div class="result" role="status" data-pay-output>Enter your figures to see a breakdown.</div>
    </form>
    <p>Contractor revenue and self-employment profit are before tax. For umbrella work, use the annual assignment costs shown in your reconciliation statement, accounting for holiday pay actually received during the year. PAYE estimates use 2026/27 standard employment assumptions for England, Wales and Northern Ireland, before pension and student loans.</p>
    <p><a href="https://www.gov.uk/guidance/work-out-pay-from-an-umbrella-company">HMRC umbrella pay calculator</a> &middot; <a href="https://www.gov.uk/guidance/help-with-self-employment-on-your-self-assessment-tax-return">HMRC self-employment guidance</a></p>
  </section>`;
}
function home() {
  const popular = [...ukSalaries.filter(s => [30000,34000,50000,70000,75000,90000,100000].includes(s)).map(s=>[`uk/${s}-salary`, `${money(s,'GBP')} UK salary`]), ...usSalaries.filter(s => [50000,70000,75000,90000,100000,150000].includes(s)).map(s=>[`us/${s}-salary`, `${money(s,'USD')} US salary`])];
  return layout({ route:'', title:'SalaryDecoded | Salary and Take-Home Pay Calculators', description:'Understand salary, take-home pay, hourly equivalents, pay rises and tax deductions with clear UK and US salary calculators.', body:
    `<section class="home-hero"><div class="hero-copy"><p class="eyebrow">SalaryDecoded</p><h1>Understand what your salary is really worth.</h1><p class="lead">Estimate take-home pay, monthly income, weekly pay and hourly equivalents with clear UK and US salary calculations.</p><p class="actions">${a('uk/salary-calculator','Start with UK salary')} ${a('us/salary-calculator','Start with US salary')}</p></div>${calcBox('salaryToHourly')}</section>` +
    `<section class="section"><h2>Start with the answer, then inspect the calculation</h2><p>SalaryDecoded is built around the calculation first. Each guide shows gross pay, estimated deductions, take-home pay and the assumptions used, then routes you to the next useful comparison.</p>${cards([['uk','UK salary tools','Income Tax, National Insurance, pension examples and selected salary guides.'],['us','US salary tools','Federal tax, FICA, selected state examples and national salary guides.'],['tools/salary-comparison','Decision tools','Compare salaries, pay rises, bonuses and hourly equivalents.']])}</section>` +
    `<section class="section"><h2>Popular salary examples</h2><div class="link-cloud">${popular.map(([r,l])=>a(r,l)).join('')}</div></section>` +
    `<section class="section"><h2>Browse pay examples</h2>
    <h3>United Kingdom</h3><div class="link-cloud">${phase2.filter(family => family.country === 'uk').map(family => a(family.directory, family.title)).join(' ')}</div>
    <h3>United States</h3><div class="link-cloud">${phase2.filter(family => family.country === 'us').map(family => a(family.directory, family.title)).join(' ')}</div>
    </section>` +
    `<section class="section"><h2>Calculation tools</h2>${cards(tools.map(([r,t,d])=>[r,t,d]))}</section>` +
    `<section class="section"><h2>New salary decision routes</h2>${cards([['guides','Salary guides','Tax, pay-period, pay-rise and deduction explainers.'],['uk/scotland','Scotland salary after tax','Scottish income-tax salary examples with separate calculation context.'],['tools/pay-difference-calculator','Pay difference calculator','Compare two salary outcomes by estimated take-home pay.']])}</section>` +
    `<section class="section"><h2>Trust and assumptions</h2><p>Every result is an estimate, not a payslip replacement. Read the ${a('methodology','methodology')} and ${a('tax-assumptions','tax assumptions')} before using results for decisions.</p></section>` +
    faq([
      ['What does SalaryDecoded calculate?','It estimates gross salary, tax deductions, take-home pay, monthly pay, weekly pay and hourly equivalents for selected UK and US examples.'],
      ['Is the calculator exact?','No. It is an educational estimate based on documented assumptions and simplified scenarios. Actual payroll can differ.'],
      ['What if my pay amount falls between examples?','Use the calculator for your country to enter your exact amount and timetable. The pay directories group worked examples by pay unit and jurisdiction.']
    ], '')
  });
}
function hub(route, title, desc, h1, lead, sections) {
  return layout({ route, title, description: desc, body: crumbs([['','Home'],[route,h1]]) + hero(h1, lead) + sections + commonNext() });
}
function commonNext() {
  return `<section class="section next"><h2>Useful next routes</h2>${cards([['methodology','Methodology','See how estimates are calculated.'],['tax-assumptions','Tax assumptions','Check rates, thresholds and simplifications.'],['tools/salary-comparison','Compare salaries','Compare two salary amounts side by side.']])}</section>`;
}
function expansionDetails(family, value, config) {
  const reason = families[family].approved[value];
  if (!reason) return '';
  const isUs = config.country === 'us';
  const isWage = family === 'ukHourly';
  const related = isWage ? ' <a href="https://www.gov.uk/national-minimum-wage-rates">Check current minimum wage rates and age rules on GOV.UK.</a>' : '';
  return `<section class="section"><h2>Why this pay figure matters</h2><p>${reason}${related}</p>${isUs ?
    '<p>These thresholds use the single-filer standard deduction. Use the calculator to compare filing statuses and pay periods.</p>' : ''}</section>` + scenarioForm(config);
}
function ukSalaryPage(salary) {
  const c = ukCalc(salary, 0);
  const p5 = ukCalc(salary, 5);
  const index = ukSalaries.indexOf(salary);
  const below = ukSalaries[index - 1];
  const above = ukSalaries[index + 1];
  const nearby = [below, salary, above].filter(Boolean).map(s => {
    const x = ukCalc(s);
    return [money(s,'GBP'), money(x.net,'GBP'), s===salary ? 'Current page' : `${money(Math.abs(x.net-c.net),'GBP')} ${x.net>c.net?'more':'less'}`];
  });
  const marginal = ukCalc(salary + 5000);
  const threshold = salary >= 125140 ? 'The standard Personal Allowance has fully tapered away. Earnings above this point reach the additional rate.' : salary > 100000 ? 'This salary is inside the personal allowance taper zone, where additional gross pay can also reduce the allowance.' : salary >= 50270 ? 'Earnings above this threshold face higher-rate Income Tax and the lower employee NI rate.' : 'This salary is mainly shaped by the personal allowance, basic-rate Income Tax and Class 1 National Insurance.';
  return layout({ route:`uk/${salary}-salary`, title:`${money(salary,'GBP')} Salary After Tax UK | SalaryDecoded`, description:`Estimate ${money(salary,'GBP')} after tax in the UK, including Income Tax, National Insurance, monthly pay, weekly pay and pension scenarios.`, body:
    crumbs([['','Home'],['uk','UK'],['uk/salary-guides','Salary Guides'],[`uk/${salary}-salary`,`${money(salary,'GBP')} salary`]]) +
    hero(`${money(salary,'GBP')} Salary After Tax UK`, `A ${money(salary,'GBP')} gross salary is estimated at about ${money(c.net,'GBP')} take-home pay before optional pension or student-loan deductions.`) +
    resultPanel([
      ['Gross salary', money(c.gross,'GBP'), 'annual'],
      ['Take-home pay', money(c.net,'GBP'), 'estimated annual net'],
      ['Monthly', money(c.monthly,'GBP'), 'after tax and NI'],
      ['Weekly', money(c.weekly,'GBP'), 'planning estimate'],
      ['Income Tax', money(c.incomeTax,'GBP'), 'annual estimate'],
      ['National Insurance', money(c.ni,'GBP'), 'employee NI'],
      ['Effective rate', pct(c.effective), 'deductions / gross']
    ], 'UK V1 estimate using England, Wales and Northern Ireland Income Tax and employee National Insurance assumptions.') +
    deductionBar([{ label:'Take-home', value:c.net, class:'net' }, { label:'Income Tax', value:c.incomeTax, class:'tax' }, { label:'NI', value:c.ni, class:'ni' }]) +
    `<section class="answer"><h2>Direct answer</h2><p>On the standard UK V1 assumptions, ${money(salary,'GBP')} gives about <strong>${money(c.monthly,'GBP')} per month</strong>, <strong>${money(c.biweekly,'GBP')} every two weeks</strong> or <strong>${money(c.weekly,'GBP')} per week</strong> after Income Tax and employee National Insurance.</p></section>` +
    `<section class="section"><h2>Your ${money(salary,'GBP')} salary breakdown</h2>${table([['Item','Annual estimate'],['Gross salary',money(c.gross,'GBP')],['Income Tax',money(c.incomeTax,'GBP')],['National Insurance',money(c.ni,'GBP')],['Estimated take-home',money(c.net,'GBP')],['Effective deduction rate',pct(c.effective)]])}<p>${threshold}</p></section>` +
    `<section class="section"><h2>Monthly, biweekly, weekly and hourly view</h2>${table([['Period','Gross equivalent','Estimated net'],['Annual',money(c.gross,'GBP'),money(c.net,'GBP')],['Monthly',money(c.gross/12,'GBP'),money(c.monthly,'GBP')],['Biweekly',money(c.gross/26,'GBP'),money(c.biweekly,'GBP')],['Weekly',money(c.gross/52,'GBP'),money(c.weekly,'GBP')],['Hourly equivalent',money(c.hourly,'GBP'),'Based on 37.5 hours/week']])}</section>` +
    `<section class="section"><h2>Pension scenarios</h2>${table([['Pension choice','Take-home estimate','What changes'],['0%',money(c.net,'GBP'),'No pension deduction modelled'],['5%',money(p5.net,'GBP'),`${money(p5.pension,'GBP')} gross pension contribution`],['8%',money(ukCalc(salary,8).net,'GBP'),'Higher contribution, lower immediate take-home'],['10%',money(ukCalc(salary,10).net,'GBP'),'Useful for sensitivity checking']])}</section>` +
    `<section class="section"><h2>Nearby salary comparison</h2>${table([['Salary','Estimated take-home','Difference'],...nearby])}<p>The next ${money(5000,'GBP')} of gross pay is estimated to add about ${money(marginal.net-c.net,'GBP')} of take-home pay.</p></section>` +
    expansionDetails('ukAnnual', salary, { country: 'uk', amount: salary }) +
    `<section class="section"><h2>Related calculations</h2><p>${a('uk/salary-calculator','Use the UK calculator')}, compare with ${a('tools/pay-rise-calculator','a pay rise')}, or convert this salary using the ${a('tools/salary-to-hourly','salary to hourly calculator')}.</p></section>` +
    faq([
      [`What is ${money(salary,'GBP')} after tax in the UK?`, `The V1 estimate is about ${money(c.net,'GBP')} per year after Income Tax and employee National Insurance.`],
      ['Does pension change the result?','Yes. Pension contributions reduce immediate take-home pay and may also change taxable pay depending on the arrangement.'],
      ['Does this include Scotland?','No. V1 UK salary pages use the England, Wales and Northern Ireland Income Tax structure unless a page says otherwise.']
    ], `uk/${salary}-salary`)
  });
}
function salaryBandLabel(salary) {
  if (salary < 20000) return '£10k-£20k salary pages';
  if (salary < 30000) return '£20k-£30k salary pages';
  if (salary < 40000) return '£30k-£40k salary pages';
  if (salary < 50000) return '£40k-£50k salary pages';
  if (salary < 75000) return '£50k-£75k salary pages';
  if (salary < 100000) return '£75k-£100k salary pages';
  if (salary < 150000) return '£100k-£150k salary pages';
  if (salary < 200000) return '£150k-£200k salary pages';
  return '£200k+ salary pages';
}
function ukSalariesHubPage() {
  return hub('uk/salaries','UK Salary After Tax Pages | SalaryDecoded','Browse UK salary-after-tax pages from 10000 to 500000 with annual, monthly, weekly and hourly estimates.','UK Salary After Tax Pages','SalaryDecoded publishes a controlled UK salary grid where each page has calculation tables, pay-period views, nearby comparisons and threshold context.',
    `<section class="section"><h2>How this salary library is built</h2><p>The annual salary grid uses &pound;500 intervals through &pound;100,000, &pound;1,000 intervals through &pound;200,000, then &pound;5,000 intervals through &pound;500,000. That keeps common salary searches precise without creating unnecessary one-pound variants.</p>${table([['Range','Increment','Reason'],['&pound;10,000-&pound;100,000','&pound;500','Common salary and pay-rise searches'],['&pound;101,000-&pound;200,000','&pound;1,000','High-income and taper-zone interpretation'],['&pound;205,000-&pound;500,000','&pound;5,000','Very high income context without excessive pages']])}</section>` +
    bandedLinks(ukSalaries, s=>`uk/${s}-salary`, s=>`${money(s,'GBP')} salary`, salaryBandLabel)
  );
}
function hourlyBandLabel(rate) {
  if (rate < 15) return '£10-£15 per hour';
  if (rate < 20) return '£15-£20 per hour';
  if (rate < 30) return '£20-£30 per hour';
  if (rate < 50) return '£30-£50 per hour';
  return '£50-£100 per hour';
}
function hourlyRoute(rate) { return `uk/hourly/${rateSlug(rate)}-per-hour`; }
function hourlyPage(rate) {
  const defaultHours = 37.5;
  const annual = rate * defaultHours * 52;
  const c = ukCalc(annual);
  const alternatives = [20, 24, 25, 30, 35, 36, 37, 37.5, 40, 42, 48, 60].map(h => {
    const gross = rate * h * 52;
    const calc = ukCalc(gross);
    return [`${h} hours`, money(gross,'GBP'), money(calc.net,'GBP'), money(calc.monthly,'GBP'), money(calc.weekly,'GBP'), rateMoney(calc.net / (h * 52))];
  });
  const nearest = nearestAnnualRoute(annual);
  return layout({ route:hourlyRoute(rate), title:`${rateMoney(rate)} Per Hour After Tax UK | SalaryDecoded`, description:`Convert ${rateMoney(rate)} per hour into annual salary, monthly pay, weekly pay and estimated UK take-home pay.`, body:
    crumbs([['','Home'],['uk','UK'],['uk/hourly','Hourly Pay'],[hourlyRoute(rate),`${rateMoney(rate)} per hour`]]) +
    hero(`${rateMoney(rate)} Per Hour After Tax UK`, `${rateMoney(rate)} per hour is about ${money(annual,'GBP')} gross per year on a 37.5-hour week, with estimated take-home pay of ${money(c.net,'GBP')}.`) +
    resultPanel([
      ['Hourly rate', rateMoney(rate), 'gross before tax'],
      ['Annual gross', money(annual,'GBP'), '37.5 hours/week'],
      ['Annual take-home', money(c.net,'GBP'), 'estimated'],
      ['Monthly take-home', money(c.monthly,'GBP'), 'estimated'],
      ['Weekly take-home', money(c.weekly,'GBP'), 'estimated'],
      ['Nearest salary page', a(`uk/${nearest}-salary`, money(nearest,'GBP')), 'annual route']
    ], 'Hourly page estimate using 37.5 hours per week as the default, with alternatives shown below.') +
    `<section class="answer"><h2>Direct answer</h2><p>At ${rateMoney(rate)} per hour, a 37.5-hour week gives about <strong>${money(annual,'GBP')} gross per year</strong>. The estimated monthly take-home pay is <strong>${money(c.monthly,'GBP')}</strong> before optional pension or student-loan deductions.</p></section>` +
    `<section class="section"><h2>Hours comparison</h2>${table([['Weekly hours','Annual gross','Annual net','Monthly net','Weekly net','Net per paid hour'],...alternatives])}</section>` +
    expansionDetails('ukHourly', rate, { country: 'uk', amount: rate, period: 'hourly' }) +
    `<section class="section"><h2>Related routes</h2><div class="link-cloud">${a('tools/hourly-to-salary','Hourly to salary calculator')} ${a('tools/salary-to-hourly','Salary to hourly calculator')} ${a(`uk/${nearest}-salary`,`${money(nearest,'GBP')} salary page`)} ${a('guides/calculating-annual-salary-from-hourly-pay','Annual salary from hourly pay')}</div></section>` +
    faq([
      [`What is ${rateMoney(rate)} per hour as a salary?`, `At 37.5 hours per week, it is about ${money(annual,'GBP')} gross per year.`],
      ['Why do hours matter?','Hourly-to-salary conversion depends directly on weekly hours and working weeks.'],
      ['Is this exact payroll?','No. It is an educational estimate using simplified UK PAYE assumptions.']
    ], hourlyRoute(rate))
  });
}
function monthlyRoute(amount) { return `uk/monthly/${amount}-per-month`; }
function monthlyPage(amount) {
  const annual = amount * 12;
  const c = ukCalc(annual);
  const nearest = nearestAnnualRoute(annual);
  return layout({ route:monthlyRoute(amount), title:`${money(amount,'GBP')} Per Month After Tax UK | SalaryDecoded`, description:`Convert ${plainMoney(amount,'GBP')} gross per month into annual salary, weekly pay and estimated UK take-home pay.`, body:
    crumbs([['','Home'],['uk','UK'],['uk/monthly','Monthly Pay'],[monthlyRoute(amount),`${money(amount,'GBP')} per month`]]) +
    hero(`${money(amount,'GBP')} Per Month After Tax UK`, `${money(amount,'GBP')} gross per month is ${money(annual,'GBP')} gross per year, with estimated monthly take-home pay of ${money(c.monthly,'GBP')}.`) +
    resultPanel([
      ['Monthly gross', money(amount,'GBP'), 'before tax'],
      ['Annual gross', money(annual,'GBP'), 'annualised'],
      ['Monthly take-home', money(c.monthly,'GBP'), 'estimated'],
      ['Weekly take-home', money(c.weekly,'GBP'), 'estimated'],
      ['Income Tax', money(c.incomeTax,'GBP'), 'annual estimate'],
      ['National Insurance', money(c.ni,'GBP'), 'annual estimate']
    ], 'Monthly gross pay annualised and estimated through the same UK salary engine.') +
    `<section class="section"><h2>Monthly pay breakdown</h2>${table([['Item','Estimate'],['Gross per month',money(amount,'GBP')],['Annualised gross',money(annual,'GBP')],['Estimated annual take-home',money(c.net,'GBP')],['Estimated monthly take-home',money(c.monthly,'GBP')],['Estimated weekly take-home',money(c.weekly,'GBP')],['Hourly gross equivalent',money(annual/(37.5*52),'GBP')]])}</section>` +
    expansionDetails('ukMonthly', amount, { country: 'uk', amount, period: 'monthly' }) +
    `<section class="section"><h2>Related routes</h2><div class="link-cloud">${a('uk/monthly-take-home-pay','Monthly take-home hub')} ${a('tools/monthly-salary-calculator','Monthly salary calculator')} ${a(`uk/${nearest}-salary`,`${money(nearest,'GBP')} salary page`)} ${a('guides/annual-to-monthly-salary','Annual to monthly salary')}</div></section>` +
    faq([
      [`What annual salary is ${money(amount,'GBP')} per month?`, `It annualises to ${money(annual,'GBP')} gross salary.`],
      ['Is monthly gross the same as monthly take-home?','No. Take-home pay is after estimated Income Tax and employee National Insurance.'],
      ['Why link to an annual salary page?','Most contracts are annual salaries, so the nearest annual page gives fuller tax-band context.']
    ], monthlyRoute(amount))
  });
}
function weeklyRoute(amount) { return `uk/weekly/${amount}-per-week`; }
function weeklyPage(amount) {
  const annual = amount * 52;
  const monthlyGross = annual / 12;
  const c = ukCalc(annual);
  const nearest = nearestAnnualRoute(annual);
  return layout({ route:weeklyRoute(amount), title:`${money(amount,'GBP')} Per Week After Tax UK | SalaryDecoded`, description:`Convert ${plainMoney(amount,'GBP')} gross per week into annual salary, monthly pay and estimated UK take-home pay.`, body:
    crumbs([['','Home'],['uk','UK'],['uk/weekly','Weekly Pay'],[weeklyRoute(amount),`${money(amount,'GBP')} per week`]]) +
    hero(`${money(amount,'GBP')} Per Week After Tax UK`, `${money(amount,'GBP')} gross per week is ${money(annual,'GBP')} gross per year, with estimated weekly take-home pay of ${money(c.weekly,'GBP')}.`) +
    resultPanel([
      ['Weekly gross', money(amount,'GBP'), 'before tax'],
      ['Annual gross', money(annual,'GBP'), 'annualised'],
      ['Weekly take-home', money(c.weekly,'GBP'), 'estimated'],
      ['Monthly take-home', money(c.monthly,'GBP'), 'estimated'],
      ['Income Tax', money(c.incomeTax,'GBP'), 'annual estimate'],
      ['National Insurance', money(c.ni,'GBP'), 'annual estimate']
    ], 'Weekly gross pay annualised through the same UK salary engine.') +
    `<section class="section"><h2>Weekly pay breakdown</h2>${table([['Item','Estimate'],['Gross per week',money(amount,'GBP')],['Gross per month equivalent',money(monthlyGross,'GBP')],['Annualised gross',money(annual,'GBP')],['Estimated annual take-home',money(c.net,'GBP')],['Estimated weekly take-home',money(c.weekly,'GBP')],['Hourly gross equivalent',money(annual/(37.5*52),'GBP')]])}</section>` +
    expansionDetails('ukWeekly', amount, { country: 'uk', amount, period: 'weekly' }) +
    `<section class="section"><h2>Related routes</h2><div class="link-cloud">${a('uk/weekly-take-home-pay','Weekly take-home hub')} ${a('tools/weekly-salary-calculator','Weekly salary calculator')} ${a(`uk/${nearest}-salary`,`${money(nearest,'GBP')} salary page`)} ${a('guides/annual-to-weekly-salary','Annual to weekly salary')}</div></section>` +
    faq([
      [`What annual salary is ${money(amount,'GBP')} per week?`, `It annualises to ${money(annual,'GBP')} gross salary.`],
      ['Is weekly gross the same as weekly take-home?','No. Take-home pay is after estimated Income Tax and employee National Insurance.'],
      ['Why can payslips differ?','Real payroll can include tax-code adjustments, pension, student-loan deductions and timing differences.']
    ], weeklyRoute(amount))
  });
}
function scotlandSalaryPage(salary) {
  const sc = scotlandCalc(salary, 0);
  const standard = ukCalc(salary, 0);
  const p5 = scotlandCalc(salary, 5);
  const nearby = scotlandSalaries.filter(s => s !== salary).sort((a,b) => Math.abs(a - salary) - Math.abs(b - salary)).slice(0,3);
  const threshold = salary >= 75000 ? 'At this level, Scottish higher and advanced-rate structure becomes central to the take-home-pay interpretation.' : salary >= 43662 ? 'This salary moves beyond the Scottish intermediate band, so the next slice of pay is affected more sharply.' : 'This salary is mainly shaped by the starter, basic and intermediate Scottish bands, plus UK-wide employee National Insurance.';
  return layout({ route:`uk/scotland/${salary}-salary`, title:`${money(salary,'GBP')} After Tax Scotland | SalaryDecoded`, description:`Estimate ${money(salary,'GBP')} after tax in Scotland, including Scottish Income Tax, National Insurance, monthly pay and biweekly pay.`, body:
    crumbs([['','Home'],['uk','UK'],['uk/scotland','Scotland'],[`uk/scotland/${salary}-salary`,`${money(salary,'GBP')} salary`]]) +
    hero(`${money(salary,'GBP')} After Tax Scotland`, `A ${money(salary,'GBP')} gross salary in Scotland is estimated at about ${money(sc.net,'GBP')} take-home pay before optional pension or student-loan deductions.`) +
    resultPanel([
      ['Gross salary', money(sc.gross,'GBP'), 'annual'],
      ['Take-home pay', money(sc.net,'GBP'), 'estimated annual net'],
      ['Monthly', money(sc.monthly,'GBP'), 'after Scottish tax and NI'],
      ['Biweekly', money(sc.biweekly,'GBP'), '26 pay periods'],
      ['Scottish Income Tax', money(sc.incomeTax,'GBP'), 'annual estimate'],
      ['National Insurance', money(sc.ni,'GBP'), 'UK-wide employee NI'],
      ['Effective rate', pct(sc.effective), 'deductions / gross']
    ], 'Scotland estimate using Scottish Income Tax bands and UK-wide employee National Insurance assumptions.') +
    deductionBar([{ label:'Take-home', value:sc.net, class:'net' }, { label:'Scottish tax', value:sc.incomeTax, class:'tax' }, { label:'NI', value:sc.ni, class:'ni' }]) +
    `<section class="answer"><h2>Direct answer</h2><p>On the Scotland V1 assumptions, ${money(salary,'GBP')} gives about <strong>${money(sc.monthly,'GBP')} per month</strong>, <strong>${money(sc.biweekly,'GBP')} every two weeks</strong> or <strong>${money(sc.weekly,'GBP')} per week</strong> after Scottish Income Tax and employee National Insurance.</p></section>` +
    `<section class="section"><h2>Why Scotland is different</h2><p>${threshold}</p>${table([['Scenario','Estimated take-home','Difference from standard UK page'],['Scotland',money(sc.net,'GBP'),'Current page'],['Standard UK page',money(standard.net,'GBP'),money(standard.net - sc.net,'GBP')]])}</section>` +
    `<section class="section"><h2>Pension and pay-period view</h2>${table([['Scenario','Monthly take-home','Biweekly take-home','Annual net'],['No pension',money(sc.monthly,'GBP'),money(sc.biweekly,'GBP'),money(sc.net,'GBP')],['5% pension',money(p5.monthly,'GBP'),money(p5.biweekly,'GBP'),money(p5.net,'GBP')],['10% pension',money(scotlandCalc(salary,10).monthly,'GBP'),money(scotlandCalc(salary,10).biweekly,'GBP'),money(scotlandCalc(salary,10).net,'GBP')]])}</section>` +
    `<section class="section"><h2>Nearby Scottish salary routes</h2><div class="link-cloud">${nearby.map(s=>a(`uk/scotland/${s}-salary`,`${money(s,'GBP')} Scotland`)).join('')} ${a('uk/salary-calculator','UK salary calculator')} ${a('guides/uk-salary-bands-explained','UK salary bands')}</div></section>` +
    faq([
      [`What is ${money(salary,'GBP')} after tax in Scotland?`, `The Scotland V1 estimate is about ${money(sc.net,'GBP')} per year after Scottish Income Tax and employee National Insurance.`],
      ['Why does this differ from the UK salary page?','Scotland has different Income Tax bands and rates, while National Insurance remains UK-wide.'],
      ['Is this exact payroll advice?','No. It is an educational estimate based on published assumptions and simplified inputs.']
    ], `uk/scotland/${salary}-salary`)
  });
}
function usSalaryPage(salary, stateSlug = null, stateName = null) {
  const c = usCalc(salary, stateSlug);
  const noState = engine.us(salary, { year: c.year });
  const route = stateSlug ? `us/${stateSlug}/${salary}-salary` : `us/${salary}-salary`;
  const label = stateSlug ? `${money(salary,'USD')} Salary in ${stateName}` : `${money(salary,'USD')} Salary After Tax US`;
  const geo = stateSlug ? `Includes ${stateName} state income tax for ${c.year}. State payroll deductions shown are limited to modelled items. Local taxes and individual credits are excluded.` : 'This national estimate uses federal income tax and FICA, with state and local taxes excluded.';
  return layout({ route, title:`${label} | SalaryDecoded`, description:`Estimate ${label.toLowerCase()}, with federal tax, FICA, monthly pay, weekly pay and clear calculation assumptions.`, body:
    crumbs(stateSlug ? [['','Home'],['us','US'],[`us/${stateSlug}`,stateName],[route,`${money(salary,'USD')} salary`]] : [['','Home'],['us','US'],['us/salary-guides','Salary Guides'],[route,`${money(salary,'USD')} salary`]]) +
    hero(label, `${money(salary,'USD')} gross pay is estimated at about ${money(c.net,'USD')} take-home pay under ${c.year} single-filer assumptions.`) +
    resultPanel([
      ['Gross salary', money(c.gross,'USD'), 'annual'],
      ['Take-home pay', money(c.net,'USD'), 'estimated annual net'],
      ['Monthly', money(c.monthly,'USD'), 'after modelled deductions'],
      ['Weekly', money(c.weekly,'USD'), 'planning estimate'],
      ['Federal tax', money(c.federal,'USD'), 'annual estimate'],
      ['FICA', money(c.socialSecurity + c.medicare,'USD'), 'Social Security + Medicare'],
      ['Effective rate', pct(c.effective), 'deductions / gross']
    ], stateSlug ? `${stateName} ${c.year} estimate using federal tax, FICA and selected state deductions.` : '2026 US estimate using single-filer federal tax and employee FICA assumptions.') +
    deductionBar([{ label:'Take-home', value:c.net, class:'net' }, { label:'Federal', value:c.federal, class:'tax' }, { label:'FICA', value:c.socialSecurity + c.medicare, class:'ni' }, { label:'State', value:(c.stateTax ?? 0) + c.statePayroll, class:'state' }]) +
    `<section class="answer"><h2>Direct answer</h2><p>${label} works out at about <strong>${money(c.monthly,'USD')} per month</strong> or <strong>${money(c.weekly,'USD')} per week</strong> after modelled payroll deductions.</p></section>` +
    `<section class="section"><h2>Tax and payroll breakdown</h2>${table([['Item','Annual estimate'],['Gross salary',money(c.gross,'USD')],['Federal income tax',money(c.federal,'USD')],['Social Security',money(c.socialSecurity,'USD')],['Medicare',money(c.medicare,'USD')],['State income tax',c.stateTax === null ? 'Not modelled' : money(c.stateTax,'USD')],...(c.statePayroll ? [['California SDI',money(c.statePayroll,'USD')]] : []),['Estimated take-home',money(c.net,'USD')],['Effective deduction rate',pct(c.effective)]])}<p>${geo}</p></section>` +
    `<section class="section"><h2>Pay-period view</h2>${table([['Period','Gross equivalent','Estimated net'],['Annual',money(c.gross,'USD'),money(c.net,'USD')],['Monthly',money(c.gross/12,'USD'),money(c.monthly,'USD')],['Twice a month',money(c.gross/24,'USD'),money(c.semimonthly,'USD')],['Every two weeks',money(c.gross/26,'USD'),money(c.biweekly,'USD')],['Weekly',money(c.gross/52,'USD'),money(c.weekly,'USD')],['Hourly equivalent',usdRate(c.hourly),usdRate(c.netHourly)]])}<p>Estimates are annual tax divided into pay periods. Actual withholding can differ. Hourly figures use 40 hours a week.</p></section>` +
    (!stateSlug ? expansionDetails('usAnnual', salary, { country: 'us', amount: salary }) : '') +
    `${stateSlug ? `<section class="section"><h2>${stateName} versus no-state-tax estimate</h2>${table([['Scenario','Estimated take-home','Difference'],[stateName,money(c.net,'USD'),'Current page'],['No state income tax model',money(noState.net,'USD'),money(noState.net-c.net,'USD') + ' higher']])}</section>` : `<section class="section"><h2>State context</h2><p>State income tax can materially change take-home pay. Compare selected examples in ${a('us/california','California')}, ${a('us/new-york','New York')}, ${a('us/texas','Texas')} and ${a('us/florida','Florida')}.</p></section>`}` +
    `<section class="section"><h2>Related calculations</h2><p>${a('us/salary-calculator','Use the US calculator')}, compare offers with ${a('tools/salary-comparison','salary comparison')}, or review ${a('tax-assumptions','tax assumptions')}.</p></section>` +
    faq([
      [`What is ${money(salary,'USD')} after tax?`, `The ${c.year} estimate is about ${money(c.net,'USD')} per year after federal tax, FICA and modelled state deductions.`],
      ['Does this include filing status choices?','The worked example uses single filing status. The interactive US salary calculator supports other common filing statuses for federal estimates.'],
      ['Why can state results differ?','States may apply different income-tax systems, deductions and rates, while Texas and Florida do not have broad individual state income tax.']
    ], route)
  });
}
function toolPage(route, title, desc, kind) {
  return layout({ route, title:`${title} | SalaryDecoded`, description:desc, body:
    crumbs([['','Home'],['tools/salary-to-hourly','Tools'],[route,title]]) +
    hero(title, desc) + calcBox(kind) +
    `<section class="section"><h2>How to read the result</h2><p>The calculator is designed for fast scenario work. It gives an estimate based on documented assumptions, then points you to salary pages where the same logic is shown in more detail.</p>${table([['Use case','Best next page'],['UK salary after tax',a('uk/salary-calculator','UK salary calculator')],['US salary after tax',a('us/salary-calculator','US salary calculator')],['Compare offers',a('tools/salary-comparison','Salary comparison')]])}</section>` +
    `<section class="section"><h2>Example</h2><p>A ${money(60000,'GBP')} salary is not the same as ${money(60000/2080,'GBP')} per hour after tax. Convert gross first, then check take-home pay separately.</p></section>` +
    faq([
      ['Does this replace payroll software?','No. It is an educational estimate for planning and comparison.'],
      ['Are UK and US assumptions different?','Yes. UK examples use Income Tax and National Insurance, while US examples use federal tax and FICA.'],
      ['Where are the assumptions explained?',`See the ${a('methodology','methodology')} and ${a('tax-assumptions','tax assumptions')} pages.`]
    ], route)
  });
}
function usNetToGrossPage() {
  const route = 'us/net-to-gross-calculator';
  const title = 'US Net-to-Gross Pay Calculator';
  const calculate = gross => engine.us(gross);
  const needed = engine.grossForNet(5000 * 12, calculate);
  return layout({ route, title: `${title} | SalaryDecoded`,
    description: 'Convert a US target take-home paycheck to estimated gross pay using 2026 federal tax and FICA. Compare filing statuses and pay periods.',
    body: crumbs([['', 'Home'], ['us', 'US'], [route, title]]) +
      hero(title, 'Enter the take-home amount you are budgeting for and estimate the gross pay needed to reach it.') +
      scenarioForm({ country: 'us', amount: 5000, period: 'monthly', mode: 'net' }) +
      `<section class="section"><h2>Example: a ${usdRate(5000)} monthly take-home target</h2><p>With one wage earner filing single and no state income-tax layer, the 2026 model estimates about <strong>${usdRate(needed)} gross per year</strong>. Monthly means 12 payments per year. Twice a month means 24, and every two weeks means 26.</p><p>When you know the gross pay on an offer, use the ${a('us/salary-calculator', 'US salary calculator')} to estimate net pay directly.</p></section>` +
      commonNext()
  });
}
function guidePage(route, title, desc, topic) {
  const links = {
    biweekly: [['tools/biweekly-pay-calculator','Biweekly pay calculator'],['uk/75000-salary','£75,000 salary example']],
    tax: [['uk/34000-salary','£34,000 salary tax example'],['uk/salary-calculator','UK salary calculator']],
    thresholds: [['uk/60000-salary','£60,000 threshold example'],['uk/125000-salary','£125,000 taper example']],
    pension: [['uk/50000-salary','£50,000 pension scenarios'],['tools/pay-rise-calculator','Pay rise calculator']],
    student: [['uk/30000-salary','£30,000 salary example'],['guides/take-home-pay-checklist','Take-home pay checklist']],
    effective: [['uk/90000-salary','£90,000 salary example'],['us/100000-salary','$100,000 US salary example']],
    marginal: [['uk/125000-salary','UK allowance taper example'],['tools/salary-increase-take-home-comparison','Salary increase comparison']],
    calculator: [['tools/monthly-salary-calculator','Monthly salary calculator'],['tools/weekly-salary-calculator','Weekly salary calculator']],
    payrise: [['tools/percentage-pay-rise-calculator','Percentage pay rise calculator'],['tools/pay-difference-calculator','Pay difference calculator']],
    bonus: [['tools/bonus-calculator','Bonus calculator'],['guides/gross-pay-vs-net-pay','Gross pay vs net pay']],
    monthly: [['tools/monthly-salary-calculator','Monthly salary calculator'],['uk/monthly-take-home-pay','Monthly take-home hub']],
    weekly: [['tools/weekly-salary-calculator','Weekly salary calculator'],['uk/weekly-take-home-pay','Weekly take-home hub']],
    hourly: [['tools/salary-to-hourly','Salary to hourly calculator'],['tools/hourly-to-salary','Hourly to salary calculator']],
    comparison: [['tools/salary-comparison','Salary comparison calculator'],['comparisons/50000-vs-60000-uk','£50k vs £60k UK']],
    highsalary: [['uk/100000-salary','£100,000 salary example'],['uk/150000-salary','£150,000 salary example']],
    lowsalary: [['uk/22000-salary','£22,000 salary example'],['uk/28000-salary','£28,000 salary example']],
    differences: [['guides/calculator-assumptions-guide','Calculator assumptions'],['tax-assumptions','Tax assumptions']],
    grossnet: [['uk/salary-calculator','UK salary calculator'],['us/salary-calculator','US salary calculator']],
    methodology: [['methodology','Methodology'],['tax-assumptions','Tax assumptions']]
  }[topic] || [['uk/salary-calculator','UK salary calculator'],['methodology','Methodology']];
  const detail = {
    biweekly: ['Biweekly pay is usually one twenty-sixth of annual pay before deductions. It does not equal half a monthly payslip, which is why annual, monthly and biweekly views can feel inconsistent.', [['Annual salary','Divided by 26 for a simple gross biweekly figure'],['Take-home pay','Estimated annually, then divided by 26'],['Useful caution','Actual payroll dates and deductions can change individual payslips']]],
    tax: ['Tax on salary is not a single flat deduction. Personal allowance, tax bands and National Insurance each apply to different slices of pay.', [['Personal allowance','Reduces taxable income before Income Tax'],['Income Tax bands','Apply progressively to taxable salary'],['National Insurance','Calculated separately from Income Tax']]],
    thresholds: ['Thresholds matter because the next part of salary can be taxed differently from the first part. A salary page should explain the threshold context, not just the final net number.', [['£12,570','Personal allowance reference point'],['£50,270','Higher-rate boundary for standard UK pages'],['£100,000','Personal allowance taper begins']]],
    pension: ['Pension contributions reduce immediate take-home pay, but they are not the same as tax. SalaryDecoded treats them as a planning scenario, not a recommendation.', [['Lower immediate pay','More salary is diverted before reaching the bank account'],['Tax interaction','Some arrangements reduce taxable pay'],['Comparison use','Useful when judging a pay rise or benefits package']]],
    student: ['Student loan deductions can make two people on the same salary take home different amounts. The plan type and threshold matter more than the salary headline alone.', [['Plan threshold','Repayments usually begin above a plan-specific threshold'],['Deduction rate','Most plans use a percentage of income above the threshold'],['Payslip impact','Monthly deductions can vary with pay timing']]],
    effective: ['Effective tax rate shows total deductions as a share of gross salary. It is often easier to understand than the marginal rate because it describes the whole salary.', [['Gross salary','Starting amount before deductions'],['Total deductions','Tax, NI/FICA and modelled deductions'],['Effective rate','Total deductions divided by gross salary']]],
    marginal: ['Marginal rate is about the next slice of income. It helps explain why a raise can feel smaller than expected even when total take-home pay still rises.', [['Average rate','Across the whole salary'],['Marginal rate','On the next slice of income'],['Planning use','Useful for raises, bonuses and threshold salaries']]],
    calculator: ['A salary calculator is most useful when you know what it assumes. Region, pay period, pension, student loans and state tax can change the answer.', [['Input quality','Use annual gross salary where possible'],['Output reading','Compare annual, monthly and weekly views'],['Assumption check','Review tax assumptions before making decisions']]],
    payrise: ['A pay rise should be judged by the take-home difference as well as the headline gross increase. Monthly net change is usually the clearest decision number.', [['Current salary','Baseline estimate'],['New salary','Post-raise estimate'],['Decision number','Monthly net difference']]],
    bonus: ['Bonus pay can feel different from normal salary because it is paid in one period, but the useful comparison is still the extra estimated take-home amount.', [['Base salary','Normal annual income'],['Bonus amount','One-off extra gross pay'],['Retained amount','Difference between salary alone and salary plus bonus']]],
    monthly: ['Monthly salary estimates are practical for rent, bills and regular commitments. They should still be tied back to annual gross salary and annual net pay.', [['Annual gross','Contract salary'],['Annual net','Estimated take-home across the year'],['Monthly net','Annual net divided by 12 for planning']]],
    weekly: ['Weekly salary estimates are useful for shift comparisons and short-term budgeting. They can mislead if confused with hourly or daily rates.', [['Annual gross','Starting salary'],['Weekly gross','Annual gross divided by 52'],['Weekly net','Estimated annual net divided by 52']]],
    hourly: ['Hourly value depends on hours. A salary based on 37.5 hours a week and the same salary based on 45 hours a week do not represent the same time value.', [['Annual salary','Gross pay before deductions'],['Hours assumption','The divisor used for hourly conversion'],['Real value','Affected by unpaid overtime and commuting time']]],
    comparison: ['Salary comparisons should isolate the difference that matters: gross increase, estimated net increase and monthly budget impact.', [['Offer A','Current or lower salary'],['Offer B','New or higher salary'],['Net difference','Estimated extra take-home pay']]],
    highsalary: ['High salaries can trigger sharper threshold effects, especially where allowances taper or additional rates begin. The result should be interpreted with caution.', [['Threshold pressure','Higher slices of income can face higher deduction rates'],['Monthly impact','Still the key planning number'],['Assumptions','Especially important at high income']]],
    lowsalary: ['Lower salary pages are often shaped by personal allowance and National Insurance thresholds. Small changes can matter when income is close to deduction boundaries.', [['Allowance effect','Can remove some or all Income Tax'],['NI threshold','Can change employee NI deductions'],['Budget use','Monthly net is often more useful than annual gross']]],
    differences: ['Two people on the same gross salary can have different take-home pay because payroll is personal to deductions, location and timing.', [['Location','UK/US/state or Scotland assumptions'],['Personal deductions','Pension, student loans or benefits'],['Payroll timing','Monthly, weekly or irregular payments']]],
    grossnet: ['Gross pay is the salary headline. Net pay is the amount left after modelled deductions. Salary decisions usually need both.', [['Gross pay','Before deductions'],['Net pay','After modelled deductions'],['Useful comparison','Net monthly difference']]],
    methodology: ['Assumptions are the boundary around every calculator result. If an assumption does not match your situation, the estimate should be treated as directional only.', [['Tax year','Defines rates and thresholds'],['Filing/location model','Controls which deductions apply'],['Simplification','Keeps pages understandable but not exact']]]
  }[topic] || ['This guide explains how to interpret salary calculator results cautiously.', [['Concept','Why it matters'],['Estimate','Use as a planning figure'],['Assumptions','Check before decisions']]];
  const examples = [
    ['Salary input', 'A gross salary is the starting point, not the amount available to spend.'],
    ['Deductions', 'Income Tax, National Insurance, FICA, pension, student loans or state tax can change the net result.'],
    ['Pay period', 'Monthly, weekly and biweekly figures are useful planning views, but real payroll dates can vary.'],
    ['Assumptions', 'A calculator result should be read alongside the tax assumptions and methodology.']
  ];
  return layout({ route, title:`${title} | SalaryDecoded`, description:desc, body:
    crumbs([['','Home'],['guides','Guides'],[route,title]]) +
    hero(title, desc) +
    `<section class="answer"><h2>Direct answer</h2><p>${detail[0]}</p></section>` +
    `<section class="section"><h2>How to use this guide</h2><p>This page supports SalaryDecoded's calculator-led pages by explaining a specific salary decision or payroll concept in more detail. Use it to interpret results, not as personal tax or financial advice.</p>${table([['Concept','How to read it'],...detail[1]])}</section>` +
    `<section class="section"><h2>Worked planning example</h2><p>For a ${money(50000,'GBP')} UK salary, the same gross number can look different when shown annually, monthly, weekly or biweekly. Pension contributions, student-loan plan and payroll timing can then move the final figure again.</p>${table([['Question','Useful route'],['What is my net salary?',a('uk/50000-salary','£50,000 UK salary page')],['What changes after a raise?',a('tools/pay-rise-calculator','Pay rise calculator')],['How do I compare two offers?',a('tools/salary-comparison','Salary comparison calculator')]])}</section>` +
    `<section class="section"><h2>Related salary routes</h2><div class="link-cloud">${links.map(([r,l])=>a(r,l)).join('')} ${a('methodology','Methodology')} ${a('tax-assumptions','Tax assumptions')}</div></section>` +
    faq([
      ['Is this personal tax advice?','No. SalaryDecoded is educational and uses simplified assumptions.'],
      ['Should I use annual or monthly pay?','Use annual pay to understand the salary contract and monthly pay to understand household budget impact.'],
      ['Why might my payslip differ?','Payroll frequency, tax code, filing status, local taxes, pension, student loans and benefits can all change the final result.']
    ], route)
  });
}
function guideHubPage() {
  return hub('guides','Salary and Take-Home Pay Guides | SalaryDecoded','Educational guides for salary, tax, pay-period and compensation decisions.','Salary and Take-Home Pay Guides','Use these guides to interpret calculator results and choose the right salary route.', `<section class="section"><h2>Guide library</h2>${cards(guidePages.map(([r,t,d])=>[r,t,d]))}</section><section class="section"><h2>Related comparison pages</h2>${cards(comparisonPages.map(([a1,b1,country,scope])=>[comparisonRoute(a1,b1,country,scope),comparisonTitle(a1,b1,country,scope),'Compare the estimated take-home difference between two salary points.']))}</section>`);
}
function comparisonRoute(aSalary, bSalary, currency, scope) {
  return `comparisons/${aSalary}-vs-${bSalary}-${scope}`;
}
function comparisonTitle(aSalary, bSalary, currency, scope) {
  return `${money(aSalary,currency)} vs ${money(bSalary,currency)} ${scope.toUpperCase()} Salary`;
}
function comparisonPage(aSalary, bSalary, currency, scope) {
  const calc = scope === 'uk' ? ukCalc : usCalc;
  const aCalc = calc(aSalary);
  const bCalc = calc(bSalary);
  const route = comparisonRoute(aSalary,bSalary,currency,scope);
  const title = comparisonTitle(aSalary,bSalary,currency,scope);
  const spread = bSalary - aSalary;
  const context = spread <= 5000 ? 'This is a narrow salary comparison, so the decision may depend heavily on commuting costs, hours, pension and job security rather than the headline increase alone.' :
    spread <= 15000 ? 'This is a meaningful job-offer or pay-rise comparison where monthly take-home difference is usually more useful than the annual gross gap.' :
    'This is a larger salary jump, so tax bands and payroll deductions become important when judging how much of the increase actually reaches take-home pay.';
  const thresholdContext = scope === 'uk' && (aSalary < 50270 && bSalary >= 50270) ? 'The comparison crosses the standard UK higher-rate threshold, so part of the increase is treated differently from the lower salary.' :
    scope === 'uk' && (aSalary < 100000 && bSalary >= 100000) ? 'The comparison approaches or crosses the UK personal allowance taper area, which can make the marginal result feel sharper.' :
    scope === 'us' && (aSalary < 100000 && bSalary >= 100000) ? 'The comparison moves into a six-figure US salary range, where federal brackets and FICA remain central to the estimate.' :
    'The comparison is still an estimate: the useful output is the net difference, not a promise about payroll.';
  return layout({ route, title:`${title} | SalaryDecoded`, description:`Compare ${money(aSalary,currency)} and ${money(bSalary,currency)} by estimated take-home pay, monthly difference and pay-period impact.`, body:
    crumbs([['','Home'],['guides','Guides'],[route,title]]) +
    hero(title, `Compare ${money(aSalary,currency)} and ${money(bSalary,currency)} using estimated annual, monthly, biweekly and weekly take-home pay.`) +
    `<section class="answer"><h2>Direct answer</h2><p>The higher salary is estimated to add about <strong>${money(bCalc.net - aCalc.net,currency)} per year</strong>, or <strong>${money((bCalc.net - aCalc.net)/12,currency)} per month</strong>, after modelled deductions.</p></section>` +
    `<section class="section"><h2>Comparison table</h2>${table([['Salary','Estimated annual net','Monthly net','Weekly net','Effective deduction rate'],[money(aSalary,currency),money(aCalc.net,currency),money(aCalc.monthly,currency),money(aCalc.weekly,currency),pct(aCalc.effective)],[money(bSalary,currency),money(bCalc.net,currency),money(bCalc.monthly,currency),money(bCalc.weekly,currency),pct(bCalc.effective)]])}</section>` +
    `<section class="section"><h2>What changes in practice</h2><p>${context}</p><p>${thresholdContext}</p>${table([['Difference view','Estimated amount'],['Gross annual difference',money(spread,currency)],['Net annual difference',money(bCalc.net-aCalc.net,currency)],['Net monthly difference',money((bCalc.net-aCalc.net)/12,currency)],['Net weekly difference',money((bCalc.net-aCalc.net)/52,currency)]])}</section>` +
    `<section class="section"><h2>Related calculators</h2><div class="link-cloud">${a(scope === 'uk' ? `uk/${aSalary}-salary` : `us/${aSalary}-salary`,`${money(aSalary,currency)} salary page`)} ${a(scope === 'uk' ? `uk/${bSalary}-salary` : `us/${bSalary}-salary`,`${money(bSalary,currency)} salary page`)} ${a('tools/salary-comparison','Salary comparison calculator')} ${a('tools/pay-difference-calculator','Pay difference calculator')}</div></section>` +
    faq([
      ['Is the higher salary always better?','Not automatically. Commute, hours, pension, benefits and risk can matter as much as the monthly net difference.'],
      ['Why is the net difference lower than the gross difference?','Extra income is also subject to tax and payroll deductions under the modelled assumptions.'],
      ['Can real payroll differ?','Yes. The page is an educational estimate, not a payslip forecast.']
    ], route)
  });
}
function trustPage(route, title, desc) {
  const extra = {
    about: `<section class="section"><h2>What SalaryDecoded does</h2><p>SalaryDecoded is an independent educational resource for comparing gross pay, estimated deductions and take-home pay in the UK and US. It is not operated by a tax authority, employer or payroll provider.</p><p>Worked examples are generated from the same versioned tax rules as the browser calculators. Amounts and views are grouped by the question they answer: for example, a biweekly US paycheck and a monthly UK take-home target use different inputs or tax rules.</p></section>
      <section class="section" id="contact"><h2>Contact and report a calculation error</h2><p><a href="https://github.com/johnorabbi-a11y/salarydecoded/issues/new">Open a SalaryDecoded issue on GitHub</a>. Include the page URL, tax year, a hypothetical input that reproduces the problem, and a link to an official source if available. Issues are public and require a GitHub account. Do not include payslips, tax IDs, names or other personal details.</p><p>See the <a href="/editorial-standards/#corrections">corrections policy</a> for how reports are evaluated.</p></section>`,
    methodology: `<section class="section"><h2>From gross pay to take-home</h2><ol><li>Annualise the input using the selected pay period or hours and paid weeks.</li><li>Apply the selected tax year's bands, allowances and modelled employee deductions.</li><li>Subtract deductions and divide annual net pay into the requested pay periods. These averages are not employer withholding.</li></ol><p>The net-to-gross tools find the lowest gross amount, to the nearest penny or cent, that meets the target under the chosen model. Where a state exemption can disappear above a threshold, the search checks the lower bracket first.</p><p>Regular UK employment uses annualised employee NI and simplified net-pay or salary-sacrifice pension options. Individual tax codes, relief at source and irregular payroll are not modelled. Contractor invoice rates and self-employed profit estimates are before tax; umbrella examples require the user's actual assignment costs. For US wages, local taxes, credits, itemised deductions and split household earnings are outside this model.</p></section>`,
    'tax-assumptions': `<section class="section"><h2>Effective years and source check</h2><p>Current worked examples use UK 2026/27 (6 April 2026 to 5 April 2027) and US calendar year 2026. Historical UK 2025/26 and US 2025 remain in the calculators; four California and New York salary pages are explicitly historical. Announced future tax changes are not applied. UK and US core datasets and the supported state rules were checked against the linked sources on <time datetime="2026-12-04">4 December 2026</time>.</p><p>The US estimate assumes one wage earner and the standard deduction. The federal-only estimate excludes state and local taxes; selected state estimates disclose the applicable modelled taxes and exclusions. For UK examples, Income Tax rules differ in Scotland, but employee National Insurance is UK-wide.</p></section>`,
    'editorial-standards': `<section class="section"><h2>How examples are produced</h2><p>SalaryDecoded uses a shared calculation engine and common templates. The amount, units, jurisdiction and gross-to-net or net-to-gross question must determine useful results, not just a different URL. Search wording alone is not a reason to publish a new example. Calculators are tested against independent expected results, and representative pages are checked in a browser; this is not an assertion that every generated page was individually reviewed or professionally certified.</p></section>
      <section class="section" id="corrections"><h2>Corrections policy</h2><p><a href="/about/#contact">Report the issue</a> with a reproducible example and relevant tax year. To investigate a material error, compare the model with the applicable official rules, add a regression test and regenerate affected pages. If a correction cannot be verified, withhold the affected examples from publication rather than present them as reliable.</p></section>`,
    privacy: `<section class="section"><h2>Calculator inputs</h2><p>SalaryDecoded calculators run in your browser. The site does not submit calculator inputs, store them in cookies or local storage, or require an account. The hosting provider can receive standard request information such as the requested URL and IP address. See the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub privacy statement</a> for information about the hosting provider.</p></section>
      <section class="section" id="cookies"><h2>Cookie policy</h2><p>This version does not set SalaryDecoded cookies or load advertising or analytics scripts. External websites, including GitHub when you follow a report link, operate under their own policies. Any future nonessential tracking would require an appropriate consent mechanism and updated disclosure before launch.</p></section>`,
    disclaimer: `<section class="section"><h2>Limits of the estimates</h2><p>SalaryDecoded is for general education and comparison. It is not financial, tax, payroll or legal advice. Published rates can change and actual calculations may depend on information this site does not ask for. Check current official guidance and use your employer's payroll figures or qualified help when making consequential decisions.</p></section>
      <section class="section" id="terms"><h2>Terms of use</h2><p>Use the site for illustrative estimates, not to file a return, operate payroll or represent a figure as a quote or guarantee. No account or payment is required to use the calculators. Third-party websites have their own terms.</p></section>`,
    accessibility: `<section class="section"><h2>Using the site</h2><p>Worked examples are readable without JavaScript. The interactive calculators run with JavaScript enabled. Use the skip link to move to the main content and the scrollable tables to compare results on a small screen. <a href="/about/#contact">Report an accessibility problem</a> with the page and affected browser or assistive technology, without sharing personal data.</p></section>`
  }[route];
  const sources = route === 'tax-assumptions' ? `<section class="section"><h2>Official tax sources</h2><ul>
    <li><a href="${taxData.uk['2026/27'].sources[0]}">HMRC employer rates and thresholds</a></li>
    <li><a href="${taxData.uk['2026/27'].sources[1]}">UK and Scottish Income Tax rates</a></li>
    <li><a href="${taxData.uk['2025/26'].sources[0]}">Historical UK 2025/26 payroll thresholds</a> and <a href="https://www.gov.uk/repaying-your-student-loan/what-you-pay">Student Loans Company repayment guidance</a></li>
    <li><a href="${taxData.us[2026].sources[0]}">IRS 2026 federal brackets and deductions</a></li>
    <li><a href="${taxData.us[2026].sources[1]}">Social Security wage base and payroll rates</a></li>
    <li><a href="${taxData.us[2026].sources[2]}">IRS Additional Medicare Tax</a></li>
    <li><a href="${taxData.us[2025].sources[0]}">IRS revised 2025 standard deductions</a> and <a href="${taxData.us[2025].sources[1]}">2025 federal brackets</a></li>
    <li><a href="${taxData.stateModels[2025].california.source}">California 2025 state tax</a> and <a href="${taxData.stateModels[2025].california.payrollSource}">California SDI rates</a></li>
    <li><a href="${taxData.stateModels[2025]['new-york'].source}">New York 2025 state tax and recapture</a></li>
    <li><a href="${taxData.stateModels[2026].texas.source}">Texas constitution</a> and <a href="${taxData.stateModels[2026].florida.source}">Florida personal income tax guidance</a></li>
    ${phase2.filter(family => family.state).map(({ state, jurisdiction }) => {
      const rule = taxData.stateModels[2026][state];
      const documents = [[rule.source, 'Tax rate and rules'], [rule.allowancesSource, 'Deduction rules'], [rule.payrollSource, 'Employee payroll contributions']];
      return `<li>${jurisdiction} (2026): ${documents.filter(([href]) => href).map(([href, label]) => `<a href="${href}">${label}</a>`).join(' &middot; ')}</li>`;
    }).join('')}
    </ul></section>` : '';
  return layout({ route, title:`${title} | SalaryDecoded`, description:desc, body:
    crumbs([['','Home'],[route,title]]) + hero(title, desc) +
    extra +
    sources + `<section class="section"><h2>Useful routes</h2>${cards([['uk/salary-calculator','UK calculator','Estimate UK take-home pay.'],['us/salary-calculator','US calculator','Estimate US take-home pay.'],['tools/salary-comparison','Comparison tool','Compare two salary outcomes.']])}</section>` +
    faq([
      ['Is SalaryDecoded regulated financial advice?','No. It is an educational calculation product and does not provide personal tax, legal or financial advice.'],
      ['Can actual payslips differ?','Yes. Payroll frequency, benefits, tax codes, filing status, local taxes and deductions can change real outcomes.']
    ], route)
  });
}
function premiumCss() {
  return `:root{--ink:#111827;--soft-ink:#273241;--muted:#667085;--line:#d8e0e8;--line-strong:#b8c4d2;--bg:#f5f7fa;--panel:#ffffff;--panel-soft:#fbfcfe;--teal:#0f766e;--teal-dark:#0b4f4a;--blue:#2454a6;--gold:#b7791f;--coral:#b5473b;--green:#12715b;--shadow:0 18px 48px rgba(17,24,39,.10);--shadow-soft:0 10px 28px rgba(17,24,39,.07);--radius:8px;--max:1120px}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,Arial,sans-serif;color:var(--ink);background:radial-gradient(circle at top left,#e9f7f4 0,#f5f7fa 32rem);line-height:1.6}a{color:var(--teal-dark);text-decoration-thickness:.08em;text-underline-offset:.2em}a:hover{color:var(--blue)}a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid rgba(36,84,166,.35);outline-offset:3px}.site-header{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:24px;padding:14px clamp(18px,4vw,56px);background:rgba(255,255,255,.88);border-bottom:1px solid rgba(216,224,232,.85);backdrop-filter:blur(14px)}.brand{display:inline-flex;align-items:center;gap:10px;color:var(--ink);font-weight:850;text-decoration:none;letter-spacing:.01em}.brand-mark{display:grid;place-items:center;width:36px;height:36px;border-radius:8px;color:#fff;background:linear-gradient(135deg,var(--teal),var(--blue));box-shadow:0 10px 24px rgba(15,118,110,.24);font-size:.78rem}.site-header nav{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}.site-header nav a{display:inline-flex;align-items:center;min-height:36px;padding:7px 11px;border-radius:999px;color:var(--soft-ink);font-weight:750;text-decoration:none}.site-header nav a:hover{background:#eef5f5;color:var(--teal-dark)}.breadcrumbs{max-width:var(--max);margin:18px auto 0;padding:0 20px;color:var(--muted);font-size:.92rem}.breadcrumbs a{font-weight:700}.breadcrumbs span{margin-right:8px}.home-hero,.hero{position:relative;overflow:hidden}.home-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(330px,460px);gap:28px;align-items:center;max-width:1280px;margin:0 auto;padding:64px clamp(18px,5vw,72px) 50px}.hero{padding:54px clamp(18px,6vw,84px) 40px;border-bottom:1px solid rgba(216,224,232,.8);background:linear-gradient(135deg,#f7fbfa,#fffaf3)}.hero-copy{max-width:760px}.eyebrow{margin:0 0 10px;color:var(--gold);font-size:.76rem;font-weight:850;letter-spacing:.08em;text-transform:uppercase}h1{margin:0 0 16px;font-size:clamp(2.35rem,5vw,5.6rem);line-height:.98;letter-spacing:0}h2{margin:0 0 12px;font-size:clamp(1.35rem,2.1vw,2rem);line-height:1.15}h3{margin:0 0 8px;font-size:1.05rem}.lead{max-width:760px;margin:0 0 22px;color:var(--soft-ink);font-size:clamp(1.05rem,1.6vw,1.28rem)}.actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}.actions a,.calculator button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:11px 16px;border-radius:8px;border:1px solid transparent;background:var(--ink);color:#fff;font-weight:850;text-decoration:none;box-shadow:var(--shadow-soft)}.actions a+ a{background:#fff;color:var(--teal-dark);border-color:var(--line)}.section,.answer,.calculator,.result-panel{max-width:var(--max);margin:0 auto;padding:34px 20px}.section>p,.answer>p{max-width:780px;color:var(--soft-ink)}.answer{margin-top:24px;padding:24px;background:#fff;border:1px solid var(--line);border-left:5px solid var(--teal);border-radius:var(--radius);box-shadow:var(--shadow-soft)}.card-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px}.card{position:relative;min-height:142px;padding:20px;background:linear-gradient(180deg,#fff,#fbfcfe);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow-soft)}.card:before{content:"";position:absolute;left:20px;right:20px;top:0;height:3px;background:linear-gradient(90deg,var(--teal),var(--blue),var(--gold));border-radius:999px}.card p{margin:0;color:var(--muted)}.card h3 a{text-decoration:none;color:var(--ink)}.app-surface{background:linear-gradient(180deg,#10212f,#17364a);border:1px solid rgba(255,255,255,.12);border-radius:var(--radius);box-shadow:var(--shadow);color:#fff}.home-hero .app-surface{padding:22px}.tool-heading h2{color:#fff}.tool-heading .eyebrow{color:#f0bd67}.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}label{display:grid;gap:6px;color:inherit;font-weight:800;font-size:.9rem}input,select{width:100%;min-height:46px;padding:11px 12px;border:1px solid var(--line-strong);border-radius:8px;background:#fff;color:var(--ink);font:inherit}button{cursor:pointer}.calculator button{width:100%;margin-top:14px;background:linear-gradient(135deg,var(--teal),var(--blue))}.result{margin-top:14px;padding:15px;border-radius:8px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);color:#fff}.result-panel{margin-top:-8px}.result-panel__intro{display:flex;justify-content:space-between;gap:24px;align-items:end;padding:18px 0}.result-panel__intro p:last-child{max-width:520px;margin:0;color:var(--muted)}.metric-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.metric{padding:16px;background:#fff;border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow-soft)}.metric span,.metric small{display:block;color:var(--muted);font-size:.82rem}.metric strong{display:block;margin:5px 0;color:var(--ink);font-size:clamp(1.35rem,2.2vw,2rem);line-height:1.05}.metric:nth-child(2){grid-column:span 2;background:linear-gradient(135deg,#0e6f68,#2454a6);color:#fff}.metric:nth-child(2) span,.metric:nth-child(2) small,.metric:nth-child(2) strong{color:#fff}.deduction-bar{display:flex;max-width:var(--max);height:42px;margin:8px auto 22px;padding:0 20px}.deduction-bar span{display:flex;align-items:center;justify-content:center;min-width:var(--w);width:var(--w);color:#fff;font-size:.78rem;font-weight:850;white-space:nowrap;overflow:hidden}.deduction-bar .net{background:var(--green);border-radius:8px 0 0 8px}.deduction-bar .tax{background:var(--coral)}.deduction-bar .ni{background:var(--gold)}.deduction-bar .state{background:var(--blue);border-radius:0 8px 8px 0}.table-wrap{overflow:auto;background:#fff;border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow-soft)}table{width:100%;border-collapse:collapse;min-width:560px}th,td{padding:12px 14px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}th{background:#eef5f5;color:var(--soft-ink);font-size:.83rem;text-transform:uppercase;letter-spacing:.04em}tr:last-child td{border-bottom:0}.link-cloud{display:flex;flex-wrap:wrap;gap:10px}.link-cloud a{display:inline-flex;align-items:center;min-height:38px;padding:8px 12px;background:#fff;border:1px solid var(--line);border-radius:999px;color:var(--soft-ink);font-weight:780;text-decoration:none}.link-cloud a:hover{border-color:var(--teal);box-shadow:var(--shadow-soft)}.faq details{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:14px 16px;margin:10px 0}.faq summary{cursor:pointer;font-weight:850}.site-footer{margin-top:36px;padding:28px clamp(18px,4vw,56px);background:#111827;color:#d7dee8}.site-footer p{max-width:760px}.site-footer a{color:#fff;margin-right:14px;font-weight:760}.next{border-top:1px solid var(--line)}@media(max-width:900px){.home-hero{grid-template-columns:1fr;padding-top:42px}.metric-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.metric:nth-child(2){grid-column:span 1}.result-panel__intro{display:block}.form-grid{grid-template-columns:1fr}}@media(max-width:560px){.site-header{position:static;align-items:flex-start;display:block}.site-header nav{justify-content:flex-start;margin-top:12px}.site-header nav a{padding-left:0}.home-hero,.hero{padding:32px 18px}.section,.answer,.calculator,.result-panel{padding:26px 16px}.metric-grid{grid-template-columns:1fr}.metric strong{font-size:1.55rem}.deduction-bar{display:grid;height:auto;gap:4px}.deduction-bar span{width:100%;min-width:0;min-height:34px;border-radius:8px!important}table{min-width:0}thead,tbody,tr,th,td{display:block}tr{border-bottom:1px solid var(--line)}th{display:none}td{display:grid;grid-template-columns:minmax(110px,40%) 1fr;gap:10px;border:0;padding:8px 12px}td:before{content:attr(data-label);font-weight:850;color:var(--muted)}.card{min-height:0}}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*:before,*:after{transition:none!important;animation:none!important}}`;
}
function brandCss() {
  return `:root{--brand-ink:#101820;--brand-slate:#243142;--brand-mint:#2fb7a3;--brand-mint-dark:#0b6b61;--brand-cobalt:#3157d5;--brand-aubergine:#37234d;--brand-amber:#d9962b;--brand-rose:#bd4c45;--brand-success:#14745f;--brand-warning:#a86610;--brand-error:#b42318;--brand-paper:#fbfaf7;--brand-canvas:#f4f7f5;--brand-line:#d7dfda;--radius:10px;--shadow:0 22px 54px rgba(16,24,32,.12);--shadow-soft:0 12px 30px rgba(16,24,32,.08)}body{color:var(--brand-ink);background:linear-gradient(180deg,rgba(251,250,247,.96),rgba(244,247,245,.98)),radial-gradient(circle at 8% 0,rgba(47,183,163,.17),transparent 31rem),radial-gradient(circle at 95% 15%,rgba(217,150,43,.14),transparent 25rem)}body:before{content:"";position:fixed;inset:0;z-index:-1;background-image:linear-gradient(rgba(16,24,32,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(16,24,32,.035) 1px,transparent 1px);background-size:42px 42px;mask-image:linear-gradient(to bottom,rgba(0,0,0,.5),transparent 42rem);pointer-events:none}.site-header{background:rgba(251,250,247,.9);border-bottom:1px solid rgba(36,49,66,.12)}.wordmark{display:block;width:clamp(184px,18vw,244px);height:auto}.wordmark-mark rect{fill:var(--brand-ink)}.mark-line{stroke:var(--brand-mint);stroke-width:4.5;stroke-linecap:round}.mark-zig{fill:none;stroke:var(--brand-amber);stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round}.wordmark-text{fill:var(--brand-ink);font:800 23px ui-sans-serif,system-ui,-apple-system,Segoe UI,Arial,sans-serif;letter-spacing:-.01em}.site-header nav a{border:1px solid transparent}.site-header nav a:hover{background:#fff;border-color:var(--brand-line);box-shadow:var(--shadow-soft);color:var(--brand-mint-dark)}.home-hero:before,.hero:before{content:"";position:absolute;right:clamp(18px,5vw,80px);top:34px;width:min(34vw,360px);height:168px;background:linear-gradient(90deg,rgba(47,183,163,.20) 0 28%,rgba(217,150,43,.20) 28% 43%,rgba(189,76,69,.16) 43% 58%,rgba(49,87,213,.14) 58%);border-radius:18px;transform:skewY(-4deg);opacity:.55}.home-hero>*{position:relative}.home-hero .app-surface,.calculator.app-surface{background:linear-gradient(155deg,var(--brand-ink),#173841 58%,var(--brand-aubergine));border:1px solid rgba(255,255,255,.16);box-shadow:0 24px 60px rgba(16,24,32,.20)}.scope-uk .hero,.scope-uk .answer{border-left-color:var(--brand-mint)}.scope-us .hero,.scope-us .answer{border-left-color:var(--brand-cobalt)}.scope-tools .hero,.scope-tools .answer{border-left-color:var(--brand-amber)}.scope-trust .hero,.scope-trust .answer{border-left-color:var(--brand-aubergine)}.eyebrow{color:var(--brand-warning)}h1{letter-spacing:-.02em}.actions a,.calculator button{background:linear-gradient(135deg,var(--brand-ink),var(--brand-aubergine));border-radius:10px}.actions a:first-child:before,.calculator button:before{content:"";width:10px;height:10px;margin-right:9px;border-radius:2px;background:linear-gradient(135deg,var(--brand-mint),var(--brand-amber));box-shadow:10px 0 0 rgba(47,183,163,.55),20px 0 0 rgba(217,150,43,.55)}.actions a+ a{background:#fff;color:var(--brand-mint-dark);border-color:var(--brand-line)}.card{border-color:var(--brand-line);background:linear-gradient(180deg,#fff,var(--brand-paper))}.card:before{height:4px;background:linear-gradient(90deg,var(--brand-mint),var(--brand-amber),var(--brand-rose),var(--brand-cobalt))}.answer{background:linear-gradient(180deg,#fff,var(--brand-paper));border-color:var(--brand-line);border-left-color:var(--brand-mint)}.result-panel{position:relative}.result-panel:before{content:"";display:block;max-width:var(--max);height:7px;margin:0 auto 10px;border-radius:999px;background:linear-gradient(90deg,var(--brand-mint),var(--brand-amber),var(--brand-rose),var(--brand-cobalt));box-shadow:var(--shadow-soft)}.metric{border-color:var(--brand-line)}.metric:nth-child(2){background:linear-gradient(135deg,var(--brand-mint-dark),var(--brand-cobalt) 58%,var(--brand-aubergine))}.deduction-bar{height:46px}.deduction-bar span{font-size:.72rem;letter-spacing:.03em;text-transform:uppercase}.deduction-bar .net{background:var(--brand-success)}.deduction-bar .tax{background:var(--brand-rose)}.deduction-bar .ni{background:var(--brand-amber)}.deduction-bar .state{background:var(--brand-cobalt)}.table-wrap{border-color:var(--brand-line)}th{background:#edf6f3;color:var(--brand-slate)}input,select{border-color:#c8d4cf;background:#fffdf9}input:focus,select:focus{border-color:var(--brand-mint-dark);box-shadow:0 0 0 4px rgba(47,183,163,.12)}.result{background:rgba(47,183,163,.12);border-color:rgba(47,183,163,.24)}.link-cloud a{border-color:var(--brand-line);background:rgba(255,255,255,.88)}.faq details{border-color:var(--brand-line)}.site-footer{background:linear-gradient(135deg,var(--brand-ink),#162536 62%,var(--brand-aubergine));border-top:5px solid var(--brand-mint)}@media(max-width:560px){.wordmark{width:196px}.home-hero:before,.hero:before{right:-60px;top:18px;width:240px;height:120px;opacity:.32}.actions a:first-child:before,.calculator button:before{box-shadow:8px 0 0 rgba(47,183,163,.55),16px 0 0 rgba(217,150,43,.55)}}`;
}
function generate() {
  write('assets/style.css', premiumCss() + brandCss() + '\n[hidden]{display:none!important}.scenario-results{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.35rem 1rem;margin:0}.scenario-results dd{margin:0;text-align:right;font-weight:700}\n');
  const releaseCss = fs.readFileSync(path.join(__dirname, 'release.css'), 'utf8').replace(/\r\n/g, '\n');
  write('assets/release.css', releaseCss);
  write('assets/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#101820"/><path d="M13 42h38" stroke="#2fb7a3" stroke-width="6" stroke-linecap="round"/><path d="M15 34l8-17 9 17 11-25" fill="none" stroke="#d9962b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 49h12M30 49h8M43 49h8" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/></svg>`);
  write('assets/pay-engine.js', `globalThis.SalaryDecodedPay = (${createPayEngine.toString()})(${JSON.stringify(taxData)});\n`);
  write('assets/calculators.js', ['legacy-calculators.js', 'pay-browser.js']
    .map(file => fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/\r\n/g, '\n')).join('\n'));
  const inventory = new Map();
  const add = (route, html) => {
    if (inventory.has(route)) throw new Error(`Duplicate route: ${route}`);
    inventory.set(route, html);
  };
  add('', home());
  const popularUk = [20000,25000,30000,35000,40000,45000,50000,60000,70000,75000,90000,100000,125000,150000,200000,250000,500000];
  add('uk', hub('uk','UK Salary and Take-Home Pay | SalaryDecoded','UK salary calculators, salary guides, Scottish salary pages and take-home-pay explanations using transparent assumptions.','UK Salary and Take-Home Pay','Start with UK gross salary, then inspect estimated Income Tax, National Insurance, pension scenarios and pay-period equivalents.', `<section class="section"><h2>UK calculator routes</h2>${cards([['uk/salary-calculator','UK salary calculator','Interactive UK take-home-pay estimate.'],['uk/salaries','UK salary pages','Annual salary pages from &pound;10,000 to &pound;500,000.'],['uk/hourly','Hourly pay pages','Convert hourly rates into salary and take-home estimates.'],['uk/monthly','Monthly gross pay pages','Convert gross monthly pay into annual and net estimates.'],['uk/weekly','Weekly gross pay pages','Convert weekly pay into annual and net estimates.'],['uk/calculators','UK calculator library','Net-to-gross, pro-rata, pension, student loan and day-rate calculators.'],['uk/guides','UK tax and pay guides','Income Tax, NI, PAYE, tax codes and pay-period explainers.'],['uk/scotland','Scotland salary after tax','Separate Scottish Income Tax examples where the calculation differs.']])}</section>`));
  add('uk/salary-calculator', hub('uk/salary-calculator','UK Salary Calculator | SalaryDecoded','Estimate UK salary after tax, including Income Tax, National Insurance and pension contribution examples.','UK Salary Calculator','Use the calculator for a fast UK take-home-pay estimate, then compare against salary guide pages.', scenarioForm({ country: 'uk' }) + `<section class="section"><h2>Popular salary guides</h2><div class="link-cloud">${popularUk.map(s=>a(`uk/${s}-salary`,money(s,'GBP'))).join('')} ${a('uk/salaries','Browse all UK salary pages')} ${a('uk/scotland','Scotland salary pages')}</div></section>`));
  add('uk/salary-guides', hub('uk/salary-guides','UK Salary Guides | SalaryDecoded','UK salary-after-tax examples chosen for common salary levels, threshold usefulness and high-income interpretation.','UK Salary Guides','Use this entry point for common salary examples, or browse the full salary library by band.', `<section class="section"><h2>Common UK salaries</h2><div class="link-cloud">${popularUk.map(s=>a(`uk/${s}-salary`,`${money(s,'GBP')} salary`)).join('')} ${a('uk/salaries','Full UK salary library')}</div></section>`));
  add('uk/salaries', ukSalariesHubPage());
  add('uk/hourly', hub('uk/hourly','Hourly Pay After Tax UK | SalaryDecoded','Convert hourly rates from 8 to 100 per hour into annual salary, monthly pay and estimated UK take-home pay.','Hourly Pay After Tax UK','Hourly pay depends on weekly hours. These pages show annualised gross salary, estimated deductions and alternative weekly-hours scenarios.', bandedLinks(hourlyRates, hourlyRoute, r=>`${rateMoney(r)}/hour`, hourlyBandLabel)));
  add('uk/monthly', hub('uk/monthly','Monthly Pay After Tax UK | SalaryDecoded','Convert gross monthly pay into annual salary, weekly pay and estimated UK take-home pay.','Monthly Pay After Tax UK','Monthly gross pay is useful for budgets, but annualising it makes the tax and National Insurance estimate clearer.', bandedLinks(monthlyGrosses, monthlyRoute, m=>`${money(m,'GBP')}/month`, m => m < 2500 ? '£1,000-£2,500 per month' : m < 5000 ? '£2,500-£5,000 per month' : m <= 8000 ? '£5,000-£8,000 per month' : 'Above £8,000 per month')));
  add('uk/weekly', hub('uk/weekly','Weekly Pay After Tax UK | SalaryDecoded','Convert weekly gross pay into annual salary, monthly equivalent and estimated UK take-home pay.','Weekly Pay After Tax UK','Weekly pay pages help with shift, hourly and shorter pay-period searches without pretending every payslip is identical.', bandedLinks(weeklyGrosses, weeklyRoute, w=>`${money(w,'GBP')}/week`, w => w < 600 ? '£250-£600 per week' : w < 1200 ? '£600-£1,200 per week' : w <= 2000 ? '£1,200-£2,000 per week' : 'Above £2,000 per week')));
  add('uk/calculators', hub('uk/calculators','UK Salary Calculators | SalaryDecoded','UK salary calculators for take-home pay, net-to-gross, pro-rata salary, student loans, pensions and day rates.','UK Salary Calculators','These tools share the same UK calculation assumptions so users can move from salary-after-tax into more specific pay decisions.', `<section class="section"><h2>UK calculator library</h2>${cards(tools.map(([r,t,d])=>[r,t,d]))}</section>`));
  add('uk/guides', hub('uk/guides','UK Salary and Payroll Guides | SalaryDecoded','Guides to UK Income Tax, National Insurance, PAYE, tax codes, pension, student loans and pay-period calculations.','UK Salary and Payroll Guides','Use these guides to understand why a salary calculator result looks the way it does.', `<section class="section"><h2>UK pay knowledge hub</h2>${cards(guidePages.map(([r,t,d])=>[r,t,d]))}</section>`));
  add('uk/monthly-take-home-pay', hub('uk/monthly-take-home-pay','Monthly Take-Home Pay UK | SalaryDecoded','Understand monthly take-home pay from annual salary using UK tax and National Insurance assumptions.','Monthly Take-Home Pay UK','Monthly pay is often the budget number that matters most. This hub links annual salary examples to monthly take-home estimates.', `<section class="section"><h2>Monthly examples</h2>${table([['Salary','Estimated monthly take-home','Guide'],...ukSalaries.slice(4,12).map(s=>[money(s,'GBP'),money(ukCalc(s).monthly,'GBP'),a(`uk/${s}-salary`,'View guide')])])}</section>`));
  add('uk/weekly-take-home-pay', hub('uk/weekly-take-home-pay','Weekly Take-Home Pay UK | SalaryDecoded','Convert annual UK salary into estimated weekly take-home pay and payroll planning figures.','Weekly Take-Home Pay UK','Weekly estimates are useful when comparing shifts, hours and short-term budget commitments.', `<section class="section"><h2>Weekly examples</h2>${table([['Salary','Estimated weekly take-home','Guide'],...ukSalaries.slice(2,10).map(s=>[money(s,'GBP'),money(ukCalc(s).weekly,'GBP'),a(`uk/${s}-salary`,'View guide')])])}</section>`));
  add('uk/scotland', hub('uk/scotland','Scotland Salary After Tax | SalaryDecoded','Scottish salary after tax examples using Scottish Income Tax and UK-wide National Insurance assumptions.','Scotland Salary After Tax','Scottish salary pages are included because the income-tax calculation is genuinely different from the standard UK salary pages.', `<section class="section"><h2>Selected Scottish salaries</h2><div class="link-cloud">${scotlandSalaries.map(s=>a(`uk/scotland/${s}-salary`,`${money(s,'GBP')} Scotland`)).join('')}</div></section><section class="section"><h2>Compare with standard UK pages</h2><p>Use ${a('uk/salary-guides','UK salary guides')} for England, Wales and Northern Ireland assumptions, or read ${a('guides/uk-salary-bands-explained','UK salary bands explained')} for threshold context.</p></section>`));
  for (const s of ukSalaries) add(`uk/${s}-salary`, ukSalaryPage(s));
  for (const r of hourlyRates) add(hourlyRoute(r), hourlyPage(r));
  for (const m of monthlyGrosses) add(monthlyRoute(m), monthlyPage(m));
  for (const w of weeklyGrosses) add(weeklyRoute(w), weeklyPage(w));
  for (const s of scotlandSalaries) add(`uk/scotland/${s}-salary`, scotlandSalaryPage(s));
  add('us', hub('us','US Salary and Take-Home Pay | SalaryDecoded','US salary calculators, national salary examples and selected state salary guides.','US Salary and Take-Home Pay','Estimate federal tax, FICA, monthly pay, weekly pay and selected state-tax differences.', `<section class="section"><h2>US calculator routes</h2>${cards([['us/salary-calculator','US salary calculator','Estimate federal tax and FICA.'],['us/salary-guides','US salary guides','Selected national salary examples.'],['us/state-salary-guides','State salary guides','Selected state examples where geography changes the answer.'],['guides/uk-vs-us-take-home-pay','UK vs US take-home pay','Understand why the two calculator systems differ.']])}</section>`));
  add('us/salary-calculator', hub('us/salary-calculator','US Salary Calculator | SalaryDecoded','Estimate US salary after federal tax and FICA, with selected state context.','US Salary Calculator','Use the calculator to estimate US take-home pay for a single wage earner, with a choice of filing status and pay period.', scenarioForm({ country: 'us' }) + `<section class="section"><h2>Selected US salaries</h2><p>${a('us/net-to-gross-calculator','Work back from a take-home target')}</p><div class="link-cloud">${usSalaries.map(s=>a(`us/${s}-salary`,money(s,'USD'))).join('')}</div></section>`));
  add('us/salary-guides', hub('us/salary-guides','US Salary Guides | SalaryDecoded','Selected US salary-after-tax examples with federal tax, FICA and pay-period interpretation.','US Salary Guides','A small national cohort gives useful salary anchors without publishing every salary permutation.', `<section class="section"><h2>Selected national salaries</h2><div class="link-cloud">${usSalaries.map(s=>a(`us/${s}-salary`,`${money(s,'USD')} salary`)).join('')}</div></section>`));
  add('us/state-salary-guides', hub('us/state-salary-guides','State Salary Guides | SalaryDecoded','Selected US state salary examples where state tax changes take-home pay interpretation.','State Salary Guides','V1 includes only a few state pages where geography changes the calculation enough to justify separate URLs.', `<section class="section"><h2>Selected states</h2>${cards(states.map(([slug,name,desc])=>[`us/${slug}`,name,desc]))}</section>`));
  for (const [slug,name,desc] of states) add(`us/${slug}`, hub(`us/${slug}`,`${name} Salary After Tax | SalaryDecoded`,`Selected ${name} salary after tax examples with state-specific payroll interpretation.`,`${name} Salary After Tax`,desc, `<section class="section"><h2>${name} salary examples</h2><div class="link-cloud">${statePages.filter(p=>p[0]===slug).map(p=>a(`us/${slug}/${p[2]}-salary`,`${money(p[2],'USD')} in ${name}`)).join('')}</div></section>`));
  for (const s of usSalaries) add(`us/${s}-salary`, usSalaryPage(s));
  for (const [slug,name,salary] of statePages) add(`us/${slug}/${salary}-salary`, usSalaryPage(salary, slug, name));
  add('us/net-to-gross-calculator', usNetToGrossPage());
  for (const [r,t,d,k] of tools) add(r, toolPage(r,t,d,k));
  add('guides', guideHubPage());
  for (const [r,t,d,topic] of guidePages) add(r, guidePage(r,t,d,topic));
  for (const [aSalary,bSalary,currency,scope] of comparisonPages) add(comparisonRoute(aSalary,bSalary,currency,scope), comparisonPage(aSalary,bSalary,currency,scope));
  for (const [r,t,d] of trust) add(r, trustPage(r,t,d));
  for (const route of expansion.routes) {
    if (!inventory.has(route)) throw new Error(`Approved scenario was not rendered: ${route}`);
  }
  const original = new Set(inventory.keys());
  if (original.size !== 700) throw new Error(`Original publication inventory changed: ${original.size}`);
  const routeInfo = new Map([...original].map(route => [route, {
    cohort: 'original', category: route.split('/')[0] || 'homepage', segment: 'original'
  }]));
  const activeFamilies = phase2.filter(family => publication.active.has(cohortFor(family)));
  const stateLinks = activeFamilies.filter(family => family.state);
  const stateDirectory = inventory.get('us/state-salary-guides');
  if (stateLinks.length) inventory.set('us/state-salary-guides', stateDirectory.replace('</main>', `<section class="section"><h2>2026 state income tax examples</h2>
    <div class="link-cloud">${stateLinks.map(family => a(family.directory, family.jurisdiction)).join(' ')}</div></section></main>`));
  const navigableFamilies = phase2.map(family => publication.active.has(cohortFor(family)) ? family :
    { ...family, entries: family.entries.filter(entry => entry.legacy) });
  const phase2Pages = createPhase2Pages({ a, crumbs, hero, hub, layout, scenarioForm, table, resultPanel }, engine, navigableFamilies);
  const intentRows = [];
  const withheld = new Set();
  for (const family of phase2) {
    const cohort = cohortFor(family);
    const category = categoryFor(family);
    for (const entry of family.entries.filter(item => item.legacy)) {
      if (!original.has(entry.route)) throw new Error(`Missing previous scenario: ${entry.route}`);
      routeInfo.get(entry.route).category = category;
      const html = inventory.get(entry.route);
      const form = html.includes('data-pay-scenario=') ? '' : scenarioForm({
        country: family.country, period: family.period, amount: entry.amount, region: family.region, state: family.state
      });
      const details = phase2Pages.legacyDetails(family, entry, publication.active.has(cohort));
      inventory.set(entry.route, html.replace('</main>', `${form}${details}</main>`).replace('</body>',
        form ? '<script defer src="/assets/pay-engine.js"></script><script defer src="/assets/calculators.js"></script></body>' : '</body>'));
      intentRows.push({ route: entry.route, intent: entry.intent, family: family.directory, legacy: true });
    }
    if (!publication.active.has(cohort)) {
      if (!family.existingDirectory) withheld.add(family.directory);
      continue;
    }
    const bands = phase2Pages.getBands(family);
    const directory = phase2Pages.directory(family, bands);
    if (family.existingDirectory) {
      if (!inventory.has(family.directory)) throw new Error(`Expected legacy directory: ${family.directory}`);
      inventory.set(family.directory, directory);
    } else {
      add(family.directory, directory);
      routeInfo.set(family.directory, { cohort, category, segment: 'directories' });
    }
    for (const [route, entries] of bands) {
      add(route, phase2Pages.bandPage(family, route, entries));
      routeInfo.set(route, { cohort, category, segment: 'directories' });
    }
    for (const [index, entry] of family.entries.entries()) {
      if (!entry.legacy) {
        add(entry.route, phase2Pages.scenario(family, entry, index));
        routeInfo.set(entry.route, { cohort, category, segment: category });
        intentRows.push({ route: entry.route, intent: entry.intent, family: family.directory, legacy: false });
      }
    }
  }
  const pages = [...inventory.keys()];
  const segments = new Map();
  for (const [route, info] of routeInfo) {
    if (!segments.has(info.segment)) segments.set(info.segment, []);
    segments.get(info.segment).push(route);
  }
  for (const [route, html] of inventory) write(fileFor(route), html.replace(/<a href="\/([^"]+)\/">[^<]*<\/a>/g,
    (link, destination) => withheld.has(destination) ? '' : link));
  if ([...inventory.values()].some(html => html.includes('src="/assets/commercial.js"'))) {
    write('assets/commercial.js', fs.readFileSync(path.join(__dirname, 'commercial-browser.js'), 'utf8').replace(/\r\n/g, '\n'));
  }
  for (const [segment, routes] of segments) write(`sitemaps/${segment}.xml`, renderSitemap(routes.sort(), url, meaningfulUpdates));
  write('sitemap.xml', renderIndex(segments.keys(), SITE));
  write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  write('404.html', '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | SalaryDecoded</title><link rel="stylesheet" href="/assets/style.css"></head><body><main class="section"><h1>Page not found</h1><p>This address does not point to a published SalaryDecoded page.</p><p><a href="/">Go to the homepage</a> or open the <a href="/uk/salary-calculator/">UK calculator</a> or <a href="/us/salary-calculator/">US calculator</a>.</p></main></body></html>\n');
  write('.nojekyll', '');
  if (publication.isolated) write('CNAME', fs.readFileSync(path.join(SOURCE, 'CNAME'), 'utf8'));
  const catalogue = 'route,canonical,cohort,category,segment\n' + pages.map(r => {
    const { cohort, category, segment } = routeInfo.get(r);
    return [r || '/', url(r), cohort, category, segment].join(',');
  }).join('\n') + '\n';
  console.log(JSON.stringify({ pages: pages.length, original: original.size, segments: Object.fromEntries(
    [...segments].map(([name, routes]) => [name, routes.length])
  ), cohorts: Object.fromEntries(['original', ...publication.active].map(cohort => [
    cohort, [...routeInfo.values()].filter(info => info.cohort === cohort).length
  ])) }, null, 2));
  if (publication.isolated) {
    fs.writeFileSync(ROOT + '.inventory.csv', catalogue, { flag: 'wx' });
    return;
  }
  write('docs/salarydecoded-publication-inventory.csv', catalogue);
  write('docs/salarydecoded-v1-url-manifest.csv', 'route,canonical,family\n' + pages.map(r=>`${r || '/'},${url(r)},${r.split('/')[0] || 'homepage'}`).join('\n') + '\n');
  write('docs/salarydecoded-scenario-intents.csv', 'route,intent,directory,legacy\n' +
    intentRows.map(row => [row.route, row.intent, row.family, row.legacy].join(',')).join('\n') + '\n');
  write('docs/salarydecoded-v1-architecture.md', `# SalaryDecoded platform architecture\n\nThe static build publishes ${pages.length} canonical pages. The root links to per-country directories, which link to bounded pay ranges and then to exact scenarios. The sitemap lists the same canonical routes.\n\n## Scenario families\n\n| Directory | Worked examples | New in Phase 2 |\n| --- | ---: | ---: |\n${phase2.map(family => `| /${family.directory}/ | ${family.entries.length} | ${family.entries.filter(entry => !entry.legacy).length} |`).join('\n')}\n\nCurrency amounts, pay units, jurisdiction and gross versus net direction identify each scenario. Tax years, filing choices, custom schedules and optional deductions remain interactive. The exact route-to-intent inventory is in salarydecoded-scenario-intents.csv.\n`);
  write('docs/salarydecoded-prelaunch-audit.md', `# Prelaunch Audit\n\nRun after each build:\n\n\`\`\`\nnode scripts/build.js\nnode scripts/test-calculations.js\nnode scripts/audit-site.js\nnode scripts/audit-similarity.js\n\`\`\`\n\nTargets: zero broken internal links, zero orphans, sitemap/canonical parity, one H1, unique metadata, valid JSON-LD and P95 depth <= 3.\n\nRepresentative pages to inspect: /, /uk/, /uk/salary-calculator/, /uk/20000-salary/, /uk/35000-salary/, /uk/50000-salary/, /uk/100000-salary/, /uk/125000-salary/, /uk/250000-salary/, /uk/hourly/20-per-hour/, /uk/monthly/3000-per-month/, /uk/weekly/800-per-week/, /tools/salary-comparison/, /tools/bonus-calculator/, /tools/net-to-gross-calculator/, /uk/scotland/50000-salary/ and /us/salary-calculator/.\n`);
  console.log(JSON.stringify({ pages: pages.length, expansion: expansion.totals,
    phase2: phase2.map(family => ({
      directory: family.directory, scenarios: family.entries.length, added: family.entries.filter(entry => !entry.legacy).length,
      regionalEquivalentsHeld: family.regionalEquivalentsHeld
    }))
  }, null, 2));
}
generate();
