globalThis.SalaryDecodedPay = (function createPayEngine(data) {
  function bandTax(amount, bands) {
    let total = 0;
    let floor = 0;
    for (const [ceiling, rate] of bands) {
      total += Math.max(0, Math.min(amount, ceiling ?? amount) - floor) * rate;
      if (ceiling === null || ceiling >= amount) break;
      floor = ceiling;
    }
    return total;
  }

  function nonNegative(value, name) {
    if (!Number.isFinite(value) || value < 0) throw new RangeError(name + ' must be a non-negative number.');
    return value;
  }

  function payPeriods(gross, net, hours) {
    return {
      gross, net, monthly: net / 12, semimonthly: net / 24, biweekly: net / 26, weekly: net / 52,
      hourly: gross / (52 * hours), netHourly: net / (52 * hours),
      effective: gross ? (gross - net) / gross : 0
    };
  }

  function uk(gross, options = {}) {
    nonNegative(gross, 'Gross pay');
    const { year = '2026/27', region = 'uk', pensionPct = 0, pensionMode = 'net-pay', loan = 'none', postgraduate = false, noAllowance = false } = options;
    const rules = data.uk[year];
    if (!rules || !Object.hasOwn(rules.bands, region)) throw new RangeError('Unsupported UK tax year or region.');
    if (!['net-pay', 'sacrifice'].includes(pensionMode) || nonNegative(pensionPct, 'Pension') > 100) {
      throw new RangeError('Invalid pension arrangement or percentage.');
    }
    if (loan !== 'none' && !Object.hasOwn(rules.loans, loan)) throw new RangeError('Unsupported student loan plan.');

    const pension = gross * pensionPct / 100;
    const taxableIncome = gross - pension;
    const payrollEarnings = pensionMode === 'sacrifice' ? taxableIncome : gross;
    const allowance = noAllowance ? 0 : Math.max(0, rules.allowance - Math.max(0, taxableIncome - rules.taperStart) / 2);
    const taxable = Math.max(0, taxableIncome - allowance);
    const incomeTax = bandTax(taxable, rules.bands[region]);
    const ni = bandTax(payrollEarnings, rules.ni);
    const loanDeduction = ([threshold, rate]) => Math.max(0, payrollEarnings - threshold) * rate;
    const student = (loan === 'none' ? 0 : loanDeduction(rules.loans[loan]))
      + (postgraduate && loan !== 'postgraduate' ? loanDeduction(rules.loans.postgraduate) : 0);
    return {
      ...payPeriods(gross, gross - pension - incomeTax - ni - student, 37.5),
      pension, allowance, taxable, incomeTax, ni, student, year
    };
  }

  function us(gross, options = {}) {
    nonNegative(gross, 'Gross pay');
    const { year = '2026', filing = 'single', state = null } = options;
    const rules = data.us[year];
    if (!rules || !Object.hasOwn(rules.filing, filing)) throw new RangeError('Unsupported US tax year or filing status.');
    if (state && !Object.hasOwn(data.states, state)) throw new RangeError('Unknown state.');

    const [deduction, medicareThreshold, ceilings] = rules.filing[filing];
    const federal = bandTax(Math.max(0, gross - deduction), ceilings.map((limit, index) => [limit, rules.federalRates[index]]));
    const payroll = rules.payroll;
    const socialSecurity = Math.min(gross, payroll.socialSecurityCap) * payroll.socialSecurityRate;
    const additionalMedicare = Math.max(0, gross - medicareThreshold) * payroll.additionalMedicareRate;
    const medicare = gross * payroll.medicareRate + additionalMedicare;
    const stateModel = state ? data.stateModels[year]?.[state] : null;
    const supported = stateModel && (!stateModel.onlyGross || (filing === 'single' && stateModel.onlyGross.includes(gross)));
    let stateTax = supported ? 0 : null;
    const statePayroll = supported ? gross * (stateModel.payrollRate ?? 0) : 0;
    if (supported && stateModel.bands) {
      const taxable = Math.max(0, gross - stateModel.deduction);
      stateTax = bandTax(taxable, stateModel.bands);
      if (stateModel.recapture) {
        const { start, width, rate } = stateModel.recapture;
        const fraction = Math.min(1, Math.max(0, Math.round((gross - start) / width * 10000) / 10000));
        stateTax += (taxable * rate - stateTax) * fraction;
      }
    }
    if (supported && stateModel.rate !== undefined) {
      const cutoff = stateModel.deductionCutoffs?.[filing] ?? Infinity;
      const exemption = gross <= cutoff ? stateModel.deductions?.[filing] ?? 0 : 0;
      stateTax = Math.max(0, gross - exemption) * stateModel.rate;
    }
    return {
      ...payPeriods(gross, gross - federal - socialSecurity - medicare - (stateTax ?? 0) - statePayroll, 40),
      federal, socialSecurity, medicare, additionalMedicare, stateTax, statePayroll,
      statePayrollLabel: supported ? stateModel.payrollLabel : undefined, year
    };
  }

  function annualise(amount, period, hours = 37.5, weeks = 52, days = 220) {
    nonNegative(amount, 'Pay amount');
    const factors = { annual: 1, monthly: 12, weekly: 52, biweekly: 26, semimonthly: 24, hourly: hours * weeks, daily: days };
    if (!Object.hasOwn(factors, period) || !Number.isFinite(factors[period]) || factors[period] <= 0) {
      throw new RangeError('Choose a valid pay period and work schedule.');
    }
    return amount * factors[period];
  }

  function grossForNet(target, calculate, upperBoundary) {
    nonNegative(target, 'Target take-home pay');
    if (target === 0) return 0;
    let low = 0;
    const reaches = cents => calculate(cents / 100).net >= target - 1e-9;
    // Search integer cents and keep state exemption jumps outside each search segment.
    const cutoff = upperBoundary ? Math.floor(upperBoundary * 100) : 0;
    const belowCutoff = cutoff && reaches(cutoff);
    if (cutoff && !belowCutoff) low = cutoff;
    let high = belowCutoff ? cutoff : Math.max(low + 1, 100, Math.ceil(target * 100));
    while (!reaches(high)) {
      high *= 2;
      if (high > 1e11) throw new RangeError('The target is outside the supported calculation range.');
    }
    while (high - low > 1) {
      const mid = Math.floor((low + high) / 2);
      if (!reaches(mid)) low = mid;
      else high = mid;
    }
    return high / 100;
  }

  function usGrossForNet(target, options = {}) {
    const stateModel = data.stateModels[options.year ?? '2026']?.[options.state];
    return grossForNet(target, gross => us(gross, options), stateModel?.deductionCutoffs?.[options.filing ?? 'single']);
  }

  function stateIsInteractive(year, state) {
    const model = data.stateModels[year]?.[state];
    return Boolean(model && !model.onlyGross);
  }

  return { bandTax, uk, us, annualise, grossForNet, usGrossForNet, stateIsInteractive };
})({"uk":{"2025/26":{"allowance":12570,"taperStart":100000,"bands":{"uk":[[37700,0.2],[125140,0.4],[null,0.45]],"scotland":[[2827,0.19],[14921,0.2],[31092,0.21],[62430,0.42],[125140,0.45],[null,0.48]]},"ni":[[12570,0],[50270,0.08],[null,0.02]],"loans":{"plan1":[26065,0.09],"plan2":[28470,0.09],"plan4":[32745,0.09],"postgraduate":[21000,0.06]},"sources":["https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026"]},"2026/27":{"allowance":12570,"taperStart":100000,"bands":{"uk":[[37700,0.2],[125140,0.4],[null,0.45]],"scotland":[[3967,0.19],[16956,0.2],[31092,0.21],[62430,0.42],[125140,0.45],[null,0.48]]},"ni":[[12570,0],[50270,0.08],[null,0.02]],"loans":{"plan1":[26900,0.09],"plan2":[29385,0.09],"plan4":[33795,0.09],"plan5":[25000,0.09],"postgraduate":[21000,0.06]},"sources":["https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027","https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past"]}},"us":{"2025":{"filing":{"single":[15750,200000,[11925,48475,103350,197300,250525,626350,null]],"joint":[31500,250000,[23850,96950,206700,394600,501050,751600,null]],"separate":[15750,125000,[11925,48475,103350,197300,250525,375800,null]],"head":[23625,200000,[17000,64850,103350,197300,250500,626350,null]]},"payroll":{"socialSecurityCap":176100,"socialSecurityRate":0.062,"medicareRate":0.0145,"additionalMedicareRate":0.009},"federalRates":[0.1,0.12,0.22,0.24,0.32,0.35,0.37],"sources":["https://www.irs.gov/forms-pubs/how-to-update-withholding-to-account-for-tax-law-changes-for-2025","https://www.irs.gov/irb/2024-45_IRB","https://www.ssa.gov/news/en/cola/factsheets/2026.html"]},"2026":{"filing":{"single":[16100,200000,[12400,50400,105700,201775,256225,640600,null]],"joint":[32200,250000,[24800,100800,211400,403550,512450,768700,null]],"separate":[16100,125000,[12400,50400,105700,201775,256225,384350,null]],"head":[24150,200000,[17700,67450,105700,201750,256200,640600,null]]},"payroll":{"socialSecurityCap":184500,"socialSecurityRate":0.062,"medicareRate":0.0145,"additionalMedicareRate":0.009},"federalRates":[0.1,0.12,0.22,0.24,0.32,0.35,0.37],"sources":["https://www.irs.gov/irb/2025-45_IRB","https://www.ssa.gov/news/en/cola/factsheets/2026.html","https://www.irs.gov/taxtopics/tc560"]}},"states":{"alabama":"Alabama","alaska":"Alaska","arizona":"Arizona","arkansas":"Arkansas","california":"California","colorado":"Colorado","connecticut":"Connecticut","delaware":"Delaware","district-of-columbia":"Washington, DC","florida":"Florida","georgia":"Georgia","hawaii":"Hawaii","idaho":"Idaho","illinois":"Illinois","indiana":"Indiana","iowa":"Iowa","kansas":"Kansas","kentucky":"Kentucky","louisiana":"Louisiana","maine":"Maine","maryland":"Maryland","massachusetts":"Massachusetts","michigan":"Michigan","minnesota":"Minnesota","mississippi":"Mississippi","missouri":"Missouri","montana":"Montana","nebraska":"Nebraska","nevada":"Nevada","new-hampshire":"New Hampshire","new-jersey":"New Jersey","new-mexico":"New Mexico","new-york":"New York","north-carolina":"North Carolina","north-dakota":"North Dakota","ohio":"Ohio","oklahoma":"Oklahoma","oregon":"Oregon","pennsylvania":"Pennsylvania","rhode-island":"Rhode Island","south-carolina":"South Carolina","south-dakota":"South Dakota","tennessee":"Tennessee","texas":"Texas","utah":"Utah","vermont":"Vermont","virginia":"Virginia","washington":"Washington","west-virginia":"West Virginia","wisconsin":"Wisconsin","wyoming":"Wyoming"},"stateModels":{"2025":{"texas":{"source":"https://comptroller.texas.gov/taxes/property-tax/docs/96-298-25.pdf#page=85"},"florida":{"source":"https://floridarevenue.com/faq/Pages/FAQDetails.aspx?FAQID=1466"},"california":{"onlyGross":[100000,150000],"deduction":5706,"bands":[[11079,0.01],[26264,0.02],[41452,0.04],[57542,0.06],[72724,0.08],[null,0.093]],"payrollRate":0.012,"source":"https://www.ftb.ca.gov/forms/2025/2025-540-booklet.html","payrollSource":"https://edd.ca.gov/en/Payroll_Taxes/rates_and_withholding/"},"new-york":{"onlyGross":[100000,150000],"deduction":8000,"bands":[[8500,0.04],[11700,0.045],[13900,0.0525],[80650,0.055],[null,0.06]],"recapture":{"start":107650,"width":50000,"rate":0.06},"source":"https://www.tax.ny.gov/forms/html-instructions/2025/it/it201i-2025.htm"}},"2026":{"texas":{"source":"https://comptroller.texas.gov/taxes/property-tax/docs/96-298-25.pdf#page=85"},"florida":{"source":"https://floridarevenue.com/faq/Pages/FAQDetails.aspx?FAQID=1466"},"illinois":{"rate":0.0495,"deductions":{"single":2925,"joint":5850,"separate":2925,"head":2925},"deductionCutoffs":{"single":250000,"joint":500000,"separate":250000,"head":250000},"source":"https://tax.illinois.gov/forms/withholding/currentyear/il-700-t-withholding-guide-tables.html","allowancesSource":"https://tax.illinois.gov/questionsandanswers/answer.851.html","scope":"Uses the Illinois personal exemption for the stated filing status. Other exemptions and credits are outside the estimate."},"indiana":{"rate":0.0295,"deductions":{"single":1000,"joint":2000,"separate":1000,"head":1000},"source":"https://secure.in.gov/dor/files/dn01.pdf","scope":"Includes Indiana state income tax and the basic personal exemption. County income tax is separate and excluded."},"michigan":{"rate":0.0425,"deductions":{"single":5900,"joint":11800,"separate":5900,"head":5900},"source":"https://www.michigan.gov/taxes/business-taxes/withholding/calendar-year-tax-information","scope":"Includes Michigan state income tax and the basic personal exemption. City income tax is excluded."},"north-carolina":{"rate":0.0399,"deductions":{"single":12750,"joint":25500,"separate":12750,"head":19125},"source":"https://www.ncdor.gov/taxes-forms/individual-income-tax/tax-rate-schedules","allowancesSource":"https://www.ncdor.gov/individual-estimated-income-tax/open#page=3","scope":"Uses the North Carolina standard deduction. Dependants, state credits and other adjustments are outside the estimate."},"pennsylvania":{"rate":0.0307,"payrollRate":0.0007,"payrollLabel":"Pennsylvania employee unemployment contribution","source":"https://www.pa.gov/agencies/revenue/resources/tax-rates","payrollSource":"https://www.pa.gov/agencies/dli/resources/for-employers-and-educators/how-to-file/uc-tax/yearly-tax-highlights","scope":"Includes Pennsylvania state income tax and employee unemployment contributions. Local earned income and services taxes are excluded."}}}});
