# SalaryDecoded

SalaryDecoded is a static salary, take-home-pay and pay-conversion site generated from scripts/build.js.

## Build

```
node scripts/build.js
node scripts/test-calculations.js
node scripts/audit-site.js
node scripts/audit-similarity.js
```

## Architecture

The generator owns the complete URL inventory, canonical URLs, sitemap, robots.txt, shared CSS, browser calculator helper and documentation. Do not edit generated HTML directly; update scripts/build.js and rebuild.

## Updating tax rules

UK, Scotland, US federal and selected state assumptions currently live in scripts/build.js. Review official thresholds before each tax-year refresh, update the calculation functions and run the calculation tests around boundaries before deployment.
