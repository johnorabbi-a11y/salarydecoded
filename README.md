# SalaryDecoded

SalaryDecoded is a static salary, take-home-pay and pay-conversion site generated from scripts/build.js.

## Build

```
node scripts/build.js
node scripts/test-calculations.js
node scripts/audit-site.js
node scripts/audit-similarity.js
```

For browser checks, run `node scripts/test-browser.js` with Playwright and Chromium available. Set `PLAYWRIGHT_MODULE` or `CHROMIUM_PATH` to use a bundled test installation. The site itself has no runtime dependency on either.

## Architecture

Edit `scripts/build.js` and its source modules, then rebuild the static site. The generator owns HTML, the canonical route inventory, sitemap, robots.txt and browser assets. It never clears the checkout. Intentional route removals need an explicit migration and verification against the previous sitemap.

## Updating tax rules

`scripts/tax-data.js` contains jurisdiction, tax-year and source data. `scripts/pay-engine.js` is used by the generator, the browser bundle and the tests. `scripts/phase2-inventory.js` defines the Phase 2 pay denominations and intent keys. `scripts/expansion.js` keeps the earlier approved threshold scenarios. All other pay inputs remain available in the calculators.

Review official thresholds before each tax-year refresh and add independent boundary fixtures. See [the calculation methodology](docs/salarydecoded-calculation-methodology.md) and [expansion governance](docs/salarydecoded-expansion-governance.md).

The [Phase 2 report](docs/expansion-phase-2-report.md) explains the publication criteria, state coverage and validation. The `audit-similarity.js` command checks the scenario intent manifest and worked results, and separately reports shared template structures.
