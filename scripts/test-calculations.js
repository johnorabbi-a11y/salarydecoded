const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const taxData = require('./tax-data');
const { createPayEngine } = require('./pay-engine');
const { planExpansion } = require('./expansion');
const { renderSitemap } = require('./sitemap');
const engine = createPayEngine(taxData);

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.011, `Expected ${expected}, got ${actual}`);
}

close(engine.uk(0).effective, 0);
close(engine.uk(12570).incomeTax, 0);
close(engine.uk(12570).ni, 0);
close(engine.uk(50270).incomeTax, 7540);
close(engine.uk(50270).ni, 3016);
close(engine.uk(110000).allowance, 7570);
close(engine.uk(125140).incomeTax, 42516);
close(engine.uk(125141).incomeTax - engine.uk(125140).incomeTax, 0.45);
close(engine.uk(50000, { region: 'scotland' }).incomeTax, 8982.05);
close(engine.uk(50000, { region: 'scotland', year: '2025/26' }).incomeTax, 9013.80);
close(engine.uk(50000, { region: 'scotland' }).net, 38023.55);
close(engine.uk(40000).net, 32319.60);
close(engine.uk(60000, { noAllowance: true }).incomeTax, 16460);
close(engine.uk(50000, { loan: 'plan4' }).student, 1458.45);
close(engine.uk(30000, { loan: 'plan5' }).student, 450);
assert.throws(() => engine.uk(30000, { loan: 'plan5', year: '2025/26' }), RangeError);
close(engine.uk(30000, { loan: 'plan2', postgraduate: true }).student, 595.35);
close(engine.uk(30000, { year: '2025/26', loan: 'plan2' }).student, 137.70);
close(engine.uk(60000, { pensionPct: 5, pensionMode: 'net-pay' }).ni, 3210.60);
close(engine.uk(60000, { pensionPct: 5, pensionMode: 'sacrifice' }).ni, 3150.60);
close(engine.uk(60000, { pensionPct: 5, pensionMode: 'net-pay' }).net, 43557.40);
close(engine.uk(60000, { pensionPct: 5, pensionMode: 'sacrifice' }).net, 43617.40);
close(engine.uk(60000, { pensionPct: 5, pensionMode: 'sacrifice', loan: 'plan2' }).student, 2485.35);
close(engine.annualise(12.71, 'hourly', 37.5), 24784.50);
close(engine.annualise(8500, 'monthly'), 102000);
close(engine.annualise(350, 'daily', 37.5, 52, 220), 77000);
close(engine.annualise(2500, 'biweekly'), 65000);
close(engine.annualise(2500, 'semimonthly'), 60000);

close(engine.us(16100).federal, 0);
close(engine.us(66500).federal, 5800);
close(engine.us(66500).net, 55612.75);
close(engine.us(100000, { year: '2025' }).federal, 13449);
close(engine.us(133000, { filing: 'joint' }).federal, 11600);
close(engine.us(128450, { year: '2025', filing: 'joint' }).federal, 11157);
close(engine.us(91600, { filing: 'head' }).federal, 7740);
close(engine.us(200000).socialSecurity, 11439);
close(engine.us(200000).additionalMedicare, 0);
close(engine.us(300000, { filing: 'joint' }).additionalMedicare, 450);
close(engine.us(150000, { filing: 'separate' }).additionalMedicare, 225);
close(engine.us(100000, { state: 'texas' }).stateTax, 0);
close(engine.us(100000, { state: 'florida' }).stateTax, 0);
close(engine.us(100000, { state: 'illinois' }).stateTax, 4805.2125);
close(engine.us(100000, { state: 'indiana' }).stateTax, 2920.5);
close(engine.us(100000, { state: 'michigan' }).stateTax, 3999.25);
close(engine.us(100000, { state: 'north-carolina' }).stateTax, 3481.275);
close(engine.us(100000, { state: 'pennsylvania' }).stateTax, 3070);
close(engine.us(100000, { state: 'pennsylvania' }).statePayroll, 70);
close(engine.us(100000, { state: 'pennsylvania' }).net, 76040);
close(engine.us(100000, { state: 'north-carolina', filing: 'joint' }).stateTax, 2972.55);
close(engine.us(250000, { state: 'illinois' }).stateTax, 12230.2125);
close(engine.us(250001, { state: 'illinois' }).stateTax, 12375.0495);
const illinoisTarget = engine.us(249900, { state: 'illinois' }).net;
close(engine.usGrossForNet(illinoisTarget, { state: 'illinois' }), 249900);
assert.equal(engine.us(100000, { year: '2025', state: 'pennsylvania' }).stateTax, null);
assert.equal(engine.stateIsInteractive('2026', 'pennsylvania'), true);
assert.equal(engine.stateIsInteractive('2025', 'pennsylvania'), false);
assert.equal(engine.stateIsInteractive('2025', 'california'), false);
close(engine.us(150000, { year: '2025', state: 'california' }).statePayroll, 1800);
close(engine.us(150000, { year: '2025', state: 'new-york' }).stateTax, 8433.06);
close(engine.grossForNet(33000, engine.uk), 40945);
assert.equal(engine.grossForNet(12570, engine.uk), 12570);
assert.equal(engine.grossForNet(1000.01, engine.uk), 1000.01);
assert.equal(engine.us(100000, { state: 'california' }).stateTax, null);
assert.equal(engine.us(175000, { year: '2025', state: 'new-york' }).stateTax, null);
assert.equal(Object.keys(taxData.states).length, 51);

for (const fn of [engine.uk, x => engine.uk(x, { region: 'scotland', pensionPct: 8 }), engine.us]) {
  const gross = engine.grossForNet(60000, fn);
  close(fn(gross).net, 60000);
  close(engine.grossForNet(0, fn), 0);
  close(fn(gross).biweekly * 26, fn(gross).semimonthly * 24);
}
assert.throws(() => engine.uk(-1), RangeError);
assert.throws(() => engine.uk(40000, { year: '2030' }), RangeError);
assert.throws(() => engine.annualise(100, 'hourly', 0), RangeError);
assert.throws(() => engine.us(50000, { state: 'missing' }), RangeError);

const plan = planExpansion({ ukAnnual: [], ukHourly: [], ukMonthly: [], ukWeekly: [], usAnnual: [] });
assert.ok(plan.totals.candidates >= 25000 && plan.totals.candidates <= 50000);
assert.ok(plan.totals.interactiveOnly > plan.totals.eligible);
assert.equal(plan.routes.size, plan.totals.eligible);
assert.throws(() => renderSitemap(['example', 'example'], route => 'https://salarydecoded.com/' + route));

const context = vm.createContext({});
const bundle = path.join(__dirname, '..', 'assets', 'pay-engine.js');
vm.runInContext(fs.readFileSync(bundle, 'utf8'), context);
close(context.SalaryDecodedPay.uk(125140).incomeTax, engine.uk(125140).incomeTax);
close(context.SalaryDecodedPay.us(150000).net, engine.us(150000).net);
close(context.SalaryDecodedPay.us(150000, { state: 'pennsylvania' }).net, engine.us(150000, { state: 'pennsylvania' }).net);
console.log('Calculation, candidate eligibility, sitemap, and browser engine parity checks passed.');
