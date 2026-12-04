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
        rows = [row('Gross per hour', fmt(base.hourly)), row('Monthly net', fmt(base.monthly)), row('Weekly net', fmt(base.weekly)),
          row('Every two weeks', fmt(base.biweekly)), row('Twice per month', fmt(base.semimonthly)),
          row('Comparison annual net', fmt(calculate(comparison).net))];
      } else if (kind === 'hourlyToSalary') {
        const result = calculate(engine.annualise(amount, 'hourly', us ? 40 : 37.5));
        rows = [row('Annual gross', fmt(result.gross)), row('Annual take-home estimate', fmt(result.net)), row('Monthly take-home estimate', fmt(result.monthly))];
      } else if (kind === 'compare' || kind === 'payRise') {
        const result = calculate(comparison);
        rows = [row('Starting monthly net', fmt(base.monthly)), row('Comparison monthly net', fmt(result.monthly)), row('Annual net difference', fmt(result.net - base.net))];
      } else if (kind === 'bonus') {
        const result = calculate(amount + comparison);
        rows = [row('Gross with bonus', fmt(result.gross)), row('Estimated retained bonus', fmt(result.net - base.net))];
      } else if (kind === 'proRata') {
        const result = engine.uk(amount * comparison / 37.5, { pensionPct });
        rows = [row('Gross pay at ' + comparison + ' weekly hours', fmt(result.gross)), row('Monthly take-home estimate', fmt(result.monthly))];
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
          row('0T-style estimate', fmt(engine.bandTax(taxablePay, [[37700, 0.20], [125140, 0.40], [null, 0.45]])))];
      }
      output.innerHTML = rows.join('<br>');
    });
  }

  for (const form of document.querySelectorAll('[data-day-rate]')) {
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
