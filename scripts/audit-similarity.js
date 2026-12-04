const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { createPayEngine } = require('./pay-engine');
const taxData = require('./tax-data');

const root = path.resolve(__dirname, '..');
const engine = createPayEngine(taxData);
const issues = [];
const intents = new Map();
const shells = new Map();
const outcomes = new Map();
const mainText = new Map();
const exactMatches = [];
const intentFile = path.join(root, 'docs', 'salarydecoded-scenario-intents.csv');
const records = fs.readFileSync(intentFile, 'utf8').trim().split(/\r?\n/).slice(1);
let inspected = 0;
let oldOutcomes = 0;
const outcomeGroups = new Map();

function readRoute(route) {
  return fs.readFileSync(path.join(root, route, 'index.html'), 'utf8');
}

function countGroup(map, key) {
  map.set(key, (map.get(key) || 0) + 1);
}

function inspectOutcome(route, intent, html) {
  const [country, jurisdiction, mode, period, amountCents] = intent.split(':');
  const state = country === 'us' && jurisdiction !== 'national' ? jurisdiction : undefined;
  const region = jurisdiction === 'scotland' ? 'scotland' : 'uk';
  const annual = engine.annualise(Number(amountCents) / 100, period, country === 'uk' ? 37.5 : 40);
  const calculate = gross => country === 'uk' ? engine.uk(gross, { region }) : engine.us(gross, { state });
  const gross = mode === 'net' ? engine.grossForNet(annual, calculate) : annual;
  const expected = calculate(gross);
  const values = html.match(/data-pay-intent="([^"]+)" data-annual-gross="([^"]+)" data-annual-net="([^"]+)"/);
  if (!values || values[1] !== intent || values[2] !== gross.toFixed(2) || values[3] !== expected.net.toFixed(2)) {
    issues.push([route, 'Rendered calculation does not match its intent']);
  }
  if (state && !(expected.stateTax > 0)) issues.push([route, 'Regional estimate lacks a state tax difference']);
  if (mode === 'net' && !(expected.net >= annual - 0.001 && expected.net - annual < 0.011)) {
    issues.push([route, 'Gross salary does not achieve the target within a cent']);
  }
  const key = [country, jurisdiction, mode, gross.toFixed(2), expected.net.toFixed(2)].join(':');
  if (!outcomeGroups.has(key)) outcomeGroups.set(key, []);
  outcomeGroups.get(key).push([route, period]);
  return key;
}

for (const record of records) {
  const [route, intent, , legacy] = record.split(',');
  if (intents.has(intent)) issues.push([route, 'Same input question as ' + intents.get(intent)]);
  intents.set(intent, route);
  const html = readRoute(route);
  const outcome = inspectOutcome(route, intent, html);
  if (legacy === 'true') { oldOutcomes++; continue; }
  countGroup(outcomes, outcome);
  inspected++;
  const article = html.match(/<article data-pay-intent=[\s\S]*?<\/article>/)?.[0] || '';
  const readable = article.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const fingerprint = crypto.createHash('sha256').update(readable).digest('hex');
  if (mainText.has(fingerprint)) {
    const other = mainText.get(fingerprint);
    if (exactMatches.length < 10) exactMatches.push([route, other]);
    issues.push([route, 'Identical worked example text as ' + other]);
  }
  mainText.set(fingerprint, route);
  const tags = [...article.matchAll(/<\/?([a-z0-9]+)/g)].map(match => match[1]).join(',');
  countGroup(shells, tags);
}

const report = {
  scenarios: records.length,
  legacyScenarios: records.length - inspected,
  originalWorkedExamplesChecked: oldOutcomes,
  newWorkedExamplesChecked: inspected,
  duplicateIntentKeys: records.length - intents.size,
  exactWorkedExampleMatches: exactMatches,
  outcomesSharedByDifferentInputUnits: [...outcomes.values()].filter(count => count > 1).length,
  outcomesSharedIncludingOriginal: [...outcomeGroups.values()].filter(group => group.length > 1).length,
  repeatedTemplateStructures: [...shells.values()].filter(count => count > 1).length,
  largestSharedTemplate: Math.max(0, ...shells.values()),
  issues,
  note: 'Structural repeats are expected. A distinct pay amount, pay unit, gross-versus-net question, or jurisdiction with an applicable tax change has a separate intent. Equal annual equivalents across pay periods are advisory.'
};
fs.writeFileSync(path.join(root, 'docs', 'salarydecoded-cross-unit-outcomes.csv'),
  'outcome,route,inputPeriod\n' + [...outcomeGroups].filter(([, rows]) => rows.length > 1)
    .flatMap(([outcome, rows]) => rows.map(([route, period]) => [outcome, route, period].join(','))).join('\n') + '\n');
fs.writeFileSync(path.join(root, 'docs', 'salarydecoded-intent-audit.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
if (issues.length) process.exitCode = 1;
