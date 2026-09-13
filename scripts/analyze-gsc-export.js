const fs = require('fs');
const path = require('path');

const dir = process.argv[2];
if (!dir) {
  console.error('Usage: node scripts/analyze-gsc-export.js <extracted-gsc-folder>');
  process.exit(1);
}

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], next = text[i + 1];
    if (quoted && ch === '"' && next === '"') { field += '"'; i++; continue; }
    if (ch === '"') { quoted = !quoted; continue; }
    if (!quoted && ch === ',') { row.push(field); field = ''; continue; }
    if (!quoted && (ch === '\n' || ch === '\r')) {
      if (ch === '\r' && next === '\n') i++;
      row.push(field);
      if (row.some(Boolean)) rows.push(row);
      row = []; field = '';
      continue;
    }
    field += ch;
  }
  row.push(field);
  if (row.some(Boolean)) rows.push(row);
  const header = rows.shift() || [];
  return rows.map(r => Object.fromEntries(header.map((h, i) => [h, r[i] || ''])));
}

function readCsv(name) {
  return parseCsv(fs.readFileSync(path.join(dir, name), 'utf8'));
}

function num(value) {
  return Number(String(value || '0').replace(/,/g, '')) || 0;
}

function classify(query) {
  const q = query.toLowerCase();
  if (/bonus/.test(q)) return 'bonus';
  if (/\b(compare|comparison| vs |versus)\b/.test(q)) return 'salary comparison';
  if (/\bweekly|week\b/.test(q)) return 'weekly pay';
  if (/\bmonthly|month\b/.test(q)) return 'monthly pay';
  if (/\bhourly|hour\b/.test(q)) return 'hourly pay';
  if (/\b(scotland|scottish)\b/.test(q)) return 'scotland';
  if (/\b(us|usa|america|american)\b/.test(q)) return 'us salary';
  if (/\bafter tax|take home|take-home|tax on|salary tax\b/.test(q)) return 'salary after tax';
  if (/\b\d{2,3}k\b|\b\d{5,6}\b/.test(q)) return 'exact salary amount';
  return 'other';
}

const queries = readCsv('Queries.csv');
const pages = readCsv('Pages.csv');
const families = {};
for (const row of queries) {
  const family = classify(row['Top queries'] || '');
  families[family] ||= { queries: 0, impressions: 0, clicks: 0, positionWeighted: 0 };
  const impressions = num(row.Impressions);
  families[family].queries++;
  families[family].impressions += impressions;
  families[family].clicks += num(row.Clicks);
  families[family].positionWeighted += impressions * num(row.Position);
}

const summary = {
  visibleQueries: queries.length,
  visiblePages: pages.length,
  clicks: queries.reduce((sum, r) => sum + num(r.Clicks), 0),
  impressions: queries.reduce((sum, r) => sum + num(r.Impressions), 0),
  queryFamilies: Object.fromEntries(Object.entries(families).map(([name, f]) => [name, {
    queries: f.queries,
    impressions: f.impressions,
    clicks: f.clicks,
    weightedPosition: +(f.positionWeighted / Math.max(1, f.impressions)).toFixed(1)
  }])),
  topPages: pages.slice(0, 12)
};

console.log(JSON.stringify(summary, null, 2));
