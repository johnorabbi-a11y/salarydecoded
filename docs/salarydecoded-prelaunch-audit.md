# Prelaunch Audit

Run after each build:

```
node scripts/build.js
node scripts/test-calculations.js
node scripts/audit-site.js
node scripts/audit-similarity.js
```

Targets: zero broken internal links, zero orphans, sitemap/canonical parity, one H1, unique metadata, valid JSON-LD and P95 depth <= 3.

Representative pages to inspect: /, /uk/, /uk/salary-calculator/, /uk/20000-salary/, /uk/35000-salary/, /uk/50000-salary/, /uk/100000-salary/, /uk/125000-salary/, /uk/250000-salary/, /uk/hourly/20-per-hour/, /uk/monthly/3000-per-month/, /uk/weekly/800-per-week/, /tools/salary-comparison/, /tools/bonus-calculator/, /tools/net-to-gross-calculator/, /uk/scotland/50000-salary/ and /us/salary-calculator/.
