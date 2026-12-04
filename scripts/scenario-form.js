const data = require('./tax-data');

const periods = [
  ['annual', 'Annual'], ['monthly', 'Monthly'], ['weekly', 'Weekly'],
  ['biweekly', 'Every two weeks'], ['semimonthly', 'Twice a month'],
  ['hourly', 'Hourly'], ['daily', 'Daily']
];

function options(choices, selected) {
  return choices.map(([value, label]) =>
    `<option value="${value}"${value === selected ? ' selected' : ''}>${label}</option>`
  ).join('');
}

function field(label, name, choices, selected) {
  return `<label>${label} <select name="${name}">${options(choices, selected)}</select></label>`;
}

function scenarioForm({ country, amount = 60000, period = 'annual', region = 'uk', state = '', mode = 'gross' }) {
  const uk = country === 'uk';
  const hourly = mode === 'gross' && period === 'hourly';
  const daily = mode === 'gross' && period === 'daily';
  const availablePeriods = mode === 'net' ? periods.slice(0, 5) : periods;
  const stateOptions = [['', 'Federal only'], ...Object.entries(data.states).map(([id, label]) => [
    id, data.stateModels[2026][id] ? label : `${label} (federal only)`
  ])];
  return `<section class="calculator app-surface">
    <h2>${mode === 'net' ? 'Gross pay needed' : 'Estimate your take-home pay'}</h2>
    <form data-pay-scenario="${country}" data-mode="${mode}">
      <div class="form-grid">
        <label>${mode === 'net' ? 'Target take-home' : 'Gross pay'} (${uk ? '&pound;' : '$'})
          <input type="number" name="amount" min="0" max="10000000" step="0.01" value="${amount}" required>
        </label>
        ${field('Pay period', 'period', availablePeriods, period)}
        ${uk ? field('Income Tax region', 'region', [['uk', 'England, Wales and Northern Ireland'], ['scotland', 'Scotland']], region) :
          field('Filing status', 'filing', [['single', 'Single'], ['joint', 'Married filing jointly (one earner)'],
            ['separate', 'Married filing separately'], ['head', 'Head of household']], 'single')}
        ${uk ? field('Tax year', 'year', [['2026/27', '2026/27'], ['2025/26', '2025/26']], '2026/27') :
          field('Tax year', 'year', [['2026', '2026'], ['2025', '2025']], '2026')}
        <label data-period-field="hourly"${hourly ? '' : ' hidden'}>Hours per week
          <input type="number" name="hours" min="0.25" max="168" step="0.25" value="${uk ? 37.5 : 40}" required${hourly ? '' : ' disabled'}>
        </label>
        <label data-period-field="hourly"${hourly ? '' : ' hidden'}>Paid weeks per year
          <input type="number" name="weeks" min="1" max="52" step="1" value="52" required${hourly ? '' : ' disabled'}>
        </label>
        <label data-period-field="daily"${daily ? '' : ' hidden'}>Paid days per year
          <input type="number" name="days" min="1" max="366" step="1" value="220" required${daily ? '' : ' disabled'}>
        </label>
        ${uk ? `<label>Pension (% of gross)
          <input type="number" name="pension" min="0" max="30" step="0.1" value="0" required>
        </label>
        ${field('Pension arrangement', 'pensionMode', [['net-pay', 'Net pay arrangement'], ['sacrifice', 'Salary sacrifice']], 'net-pay')}
        ${field('Student loan', 'loan', [['none', 'None'], ['plan1', 'Plan 1'], ['plan2', 'Plan 2'], ['plan4', 'Plan 4'], ['plan5', 'Plan 5']], 'none')}
        ${field('Postgraduate loan', 'postgraduate', [['no', 'No'], ['yes', 'Yes']], 'no')}` :
          field('State income-tax coverage', 'state', stateOptions, state)}
      </div>
      <button type="submit" disabled>Calculate</button>
      <div class="result" role="status" aria-live="polite" data-pay-output>Enter your figures to see a breakdown.</div>
    </form>
    <p>${uk ? 'Assumes regular employment pay, one job and standard allowances. Daily inputs are employee gross wages. Relief at source, benefits, other income and individual tax codes are outside the model.' :
      'One wage earner, standard deduction, federal income tax and employee FICA. Excludes credits, special deductions, benefits, state or local items unless stated, and pay-period withholding rules.'}</p>
    <noscript><p>Interactive estimates need JavaScript. The worked examples are available below.</p></noscript>
  </section>`;
}

module.exports = { scenarioForm };
