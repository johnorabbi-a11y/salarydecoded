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
