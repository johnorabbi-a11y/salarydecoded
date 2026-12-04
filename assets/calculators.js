(() => {
  const engine = globalThis.SalaryDecodedPay;
  const pounds = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 2 });
  const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
  const row = (label, value) => `<strong>${label}:</strong> ${value}`;

  for (const box of document.querySelectorAll('[data-calculator]')) {
    const output = box.querySelector('[data-output]');
    const kind = box.dataset.calculator;
    const field = name => box.querySelector(`[data-input="${name}"]`);
    box.querySelector('[data-action]').addEventListener('click', () => {
      if ([...box.querySelectorAll('input')].some(input => !input.reportValidity())) return;
      const amount = Number(field('amount').value);
      const comparison = Number(field('compare').value);
      const pensionPct = Number(field('pension').value);
      const us = field('region').value === 'us';
      const fmt = value => (us ? dollars : pounds).format(value);
      const calculate = gross => us ? engine.us(gross) : engine.uk(gross, { pensionPct });
      const base = calculate(amount);
      let rows;
      if (kind === 'salaryToHourly') {
        rows = [row('Gross per paid hour', fmt(base.gross / (comparison * 52))), row('Net per paid hour', fmt(base.net / (comparison * 52))),
          row('Monthly net', fmt(base.monthly)), row('Weekly net', fmt(base.weekly))];
      } else if (['monthly', 'weekly', 'biweekly'].includes(kind)) {
        const periods = { monthly: 12, weekly: 52, biweekly: 26 };
        const names = { monthly: 'Monthly', weekly: 'Weekly', biweekly: 'Every two weeks' };
        const order = [kind, ...Object.keys(periods).filter(key => key !== kind)];
        rows = order.flatMap(key => [row(names[key] + ' gross', fmt(base.gross / periods[key])), row(names[key] + ' take-home', fmt(base[key]))]);
        if (kind === 'biweekly') rows.push(row('Two-check month (net)', fmt(base.biweekly * 2)), row('Three-check month (net)', fmt(base.biweekly * 3)));
      } else if (kind === 'hourlyToSalary') {
        const result = calculate(engine.annualise(amount, 'hourly', comparison));
        rows = [row('Annual gross', fmt(result.gross)), row('Monthly gross', fmt(result.gross / 12)), row('Weekly gross', fmt(result.gross / 52)),
          row('Annual take-home estimate', fmt(result.net)), row('Monthly take-home estimate', fmt(result.monthly))];
      } else if (kind === 'overtime') {
        const extra = comparison * 52 * Number(field('overtimeRate').value);
        const result = calculate(amount + extra);
        rows = [row('Additional annual gross', fmt(extra)), row('Additional annual take-home', fmt(result.net - base.net)),
          row('With overtime: monthly take-home', fmt(result.monthly)),
          row('Net per extra paid hour', comparison ? fmt((result.net - base.net) / (comparison * 52)) : 'No overtime')];
      } else if (['compare', 'payRise', 'percentRaise', 'payDifference', 'increaseComparison'].includes(kind)) {
        const result = calculate(kind === 'percentRaise' ? amount * (1 + comparison / 100) : comparison);
        const gap = result.gross - base.gross;
        const netGap = result.net - base.net;
        rows = [row('Starting annual gross', fmt(base.gross)), row('New annual gross', fmt(result.gross)),
          row('Starting monthly net', fmt(base.monthly)), row('New monthly net', fmt(result.monthly)),
          row('Monthly net difference', fmt(netGap / 12)), row('Annual net difference', fmt(netGap))];
        if (kind === 'payDifference') rows.push(row('Difference as a share of starting gross', amount ? (gap / amount * 100).toFixed(2) + '%' : 'Not applicable'));
        if (kind === 'increaseComparison') rows.push(row('Share of gross increase retained', gap > 0 ? (netGap / gap * 100).toFixed(2) + '%' : 'Not a gross increase'));
      } else if (kind === 'bonus') {
        const result = calculate(amount + comparison);
        rows = [row('Gross with bonus', fmt(result.gross)), row('Estimated retained bonus', fmt(result.net - base.net))];
      } else if (kind === 'proRata') {
        const result = engine.uk(amount * comparison / 37.5, { pensionPct });
        rows = [row('Annual gross at ' + comparison + ' weekly hours', fmt(result.gross)), row('Monthly take-home estimate', fmt(result.monthly)),
          row('Weekly take-home estimate', fmt(result.weekly))];
      } else if (kind === 'pension' || kind === 'salarySacrifice') {
        const model = engine.uk(amount, { pensionPct, pensionMode: kind === 'salarySacrifice' ? 'sacrifice' : 'net-pay' });
        rows = [row('Monthly net without pension', fmt(engine.uk(amount).monthly)), row('Monthly net with pension', fmt(model.monthly)),
          row('Annual employee NI', fmt(model.ni)), row('Annual pension', fmt(model.pension))];
      } else if (kind === 'studentLoan') {
        rows = [['plan1', 'Plan 1'], ['plan2', 'Plan 2'], ['plan4', 'Plan 4'], ['plan5', 'Plan 5'], ['postgraduate', 'Postgraduate']]
          .map(([loan, label]) => row(label + ' annual deduction', fmt(engine.uk(amount, { pensionPct, loan }).student)));
      } else if (kind === 'taxCode') {
        const taxablePay = amount * (1 - pensionPct / 100);
        rows = [row('Standard allowance estimate', fmt(base.incomeTax)), row('BR-style estimate', fmt(taxablePay * 0.2)),
          row('0T-style estimate', fmt(engine.uk(taxablePay, { noAllowance: true }).incomeTax))];
      }
      output.innerHTML = rows.join('<br>');
    });
  }

  for (const form of document.querySelectorAll('[data-day-rate]')) {
    form.querySelector('button[type="submit"]').disabled = false;
    const mode = form.elements.namedItem('employment');
    const costs = form.elements.namedItem('costs');
    const output = form.querySelector('[data-pay-output]');
    function syncCosts() {
      costs.disabled = !['self-employed', 'umbrella'].includes(mode.value);
      costs.closest('label').hidden = costs.disabled;
      costs.closest('label').querySelector('span').textContent = mode.value === 'umbrella'
        ? 'Annual assignment costs from your statement' : 'Annual allowable expenses';
    }
    mode.addEventListener('change', syncCosts);
    syncCosts();
    form.addEventListener('submit', event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form));
      const gross = engine.annualise(Number(values.rate), 'daily', 37.5, 52, Number(values.days));
      const deductions = Number(values.costs ?? 0);
      if (mode.value === 'umbrella' && deductions > gross) {
        output.textContent = 'Assignment costs cannot exceed the total assignment income.';
        return;
      }
      const fmt = value => pounds.format(value);
      const rows = [];
      if (mode.value === 'contractor') {
        rows.push(row('Annual invoiced revenue before expenses and tax', fmt(gross)));
      } else if (mode.value === 'self-employed') {
        rows.push(row('Annual turnover', fmt(gross)), row('Estimated profit or loss before tax', fmt(gross - deductions)));
      } else {
        const result = engine.uk(gross - deductions);
        if (mode.value === 'umbrella') rows.push(row('Annual umbrella assignment income', fmt(gross)));
        rows.push(row('Annual employee gross pay', fmt(result.gross)), row('Estimated annual employee take-home', fmt(result.net)));
        if (values.permanent) rows.push(row('Estimated take-home from permanent salary', fmt(engine.uk(Number(values.permanent)).net)));
      }
      output.innerHTML = rows.join('<br>');
    });
  }
})();

(() => {
  const engine = globalThis.SalaryDecodedPay;
  const periodCounts = { annual: 1, monthly: 12, weekly: 52, biweekly: 26, semimonthly: 24 };

  for (const form of document.querySelectorAll('[data-pay-scenario]')) {
    const output = form.querySelector('[data-pay-output]');
    const period = form.elements.namedItem('period');
    const year = form.elements.namedItem('year');
    const loan = form.elements.namedItem('loan');
    const state = form.elements.namedItem('state');

    function showSchedule() {
      for (const label of form.querySelectorAll('[data-period-field]')) {
        label.hidden = label.dataset.periodField !== period.value;
        label.querySelector('input').disabled = label.hidden;
      }
    }

    period.addEventListener('change', showSchedule);
    showSchedule();
    if (loan) {
      year.addEventListener('change', () => {
        const historical = year.value === '2025/26';
        if (historical && loan.value === 'plan5') loan.value = 'none';
        loan.querySelector('[value="plan5"]').disabled = historical;
      });
    }
    if (state) {
      const updateCoverage = () => {
        for (const option of state.options) {
          if (option.value) {
            const name = option.dataset.stateName ?? option.textContent.replace(/ \(federal only\)$/, '');
            option.dataset.stateName = name;
            option.textContent = engine.stateIsInteractive(year.value, option.value) ? name : `${name} (federal only)`;
          }
        }
      };
      year.addEventListener('change', updateCoverage);
      updateCoverage();
    }

    form.querySelector('button[type="submit"]').disabled = false;
    form.addEventListener('submit', event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form));
      const uk = form.dataset.payScenario === 'uk';
      const money = new Intl.NumberFormat(uk ? 'en-GB' : 'en-US', { style: 'currency', currency: uk ? 'GBP' : 'USD' });
      const usOptions = {
        year: values.year, filing: values.filing,
        state: engine.stateIsInteractive(values.year, values.state) ? values.state : null
      };
      const calculate = uk ? gross => engine.uk(gross, {
        region: values.region, year: values.year, pensionPct: Number(values.pension), pensionMode: values.pensionMode,
        loan: values.loan, postgraduate: values.postgraduate === 'yes'
      }) : gross => engine.us(gross, usOptions);

      try {
        const annual = engine.annualise(Number(values.amount), values.period, Number(values.hours || (uk ? 37.5 : 40)),
          Number(values.weeks || 52), Number(values.days || 220));
        let gross = annual;
        if (form.dataset.mode === 'net') {
          gross = uk ? engine.grossForNet(annual, calculate) : engine.usGrossForNet(annual, usOptions);
        }
        const calc = calculate(gross);
        const rows = [
          ['Annual gross', calc.gross],
          [uk ? 'Income Tax' : 'Federal income tax', uk ? calc.incomeTax : calc.federal],
          ...(uk ? [['Employee National Insurance', calc.ni], ['Pension', calc.pension], ['Student loans', calc.student]]
            : [['Social Security', calc.socialSecurity], ['Medicare including any additional tax', calc.medicare]]),
          ['Annual take-home estimate', calc.net],
          ...Object.entries({ monthly: 'Monthly', weekly: 'Weekly', biweekly: 'Every two weeks', semimonthly: 'Twice a month' })
            .map(([key, label]) => [label, calc.net / periodCounts[key]])
        ];
        if (!uk && values.state) {
          rows.splice(4, 0, ['State income tax', calc.stateTax === null ? 'Excluded from this estimate' : money.format(calc.stateTax)]);
          if (calc.statePayroll) rows.splice(5, 0, [calc.statePayrollLabel || 'State payroll contribution', calc.statePayroll]);
        }
        if (values.period === 'hourly') {
          rows.push(['Take-home per paid hour', calc.net / (Number(values.hours) * Number(values.weeks))]);
        }
        if (values.period === 'daily') rows.push(['Take-home per paid day', calc.net / Number(values.days)]);

        const list = document.createElement('dl');
        list.className = 'scenario-results';
        for (const [label, value] of rows) {
          const term = document.createElement('dt');
          const detail = document.createElement('dd');
          term.textContent = label;
          detail.textContent = typeof value === 'number' ? money.format(value) : value;
          list.append(term, detail);
        }
        output.replaceChildren(list);
      } catch (error) {
        output.textContent = error instanceof RangeError ? error.message : 'Unable to calculate this estimate.';
      }
    });
  }
})();
