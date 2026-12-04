function createPayEngine(data) {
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
}

module.exports = { createPayEngine };
