# SalaryDecoded

SalaryDecoded is a static salary, take-home-pay and pay-conversion site generated from scripts/build.js.

## Build

```
node scripts/build.js
node scripts/test-calculations.js
node scripts/test-monitoring.js
node scripts/audit-site.js
node scripts/audit-similarity.js
```

For browser checks, run `node scripts/test-browser.js` with Playwright and Chromium available. Set `PLAYWRIGHT_MODULE` or `CHROMIUM_PATH` to use a bundled test installation. The site itself has no runtime dependency on either.

## Prepare a release

```
node scripts/build.js --output release-full
node scripts/audit-site.js release-full
node scripts/build.js --output release-uk --cohorts original,uk,scotland
node scripts/audit-site.js release-uk
node scripts/test-browser.js release-full
```

Each output directory must be new. The directory itself is the deployable static site. An adjacent `.inventory.csv` identifies the published routes, categories and cohorts; it is not part of the deployable directory. Cohorts can be selected independently with `uk`, `scotland`, `us-federal`, `us-state` and `net-targets`. The original 700 routes are always included. Directories and ranges are output with their scenario cohort, not as an independent set of empty navigational pages.

Validate and publish only the selected output directory, not the entire source checkout or the parent of several releases. The index and generated child sitemaps are authoritative for that build. No build command deploys.

## Architecture

Edit `scripts/build.js` and its source modules, then rebuild the static site. The generator owns HTML, the canonical route inventory, sitemap, robots.txt and browser assets. It never clears the checkout. Intentional route removals need an explicit migration and verification against the previous sitemap.

## Updating tax rules

`scripts/tax-data.js` contains jurisdiction, tax-year and source data. `scripts/pay-engine.js` is used by the generator, the browser bundle and the tests. `scripts/phase2-inventory.js` defines the Phase 2 pay denominations and intent keys. `scripts/expansion.js` keeps the earlier approved threshold scenarios. All other pay inputs remain available in the calculators.

Review official thresholds before each tax-year refresh and add independent boundary fixtures. See [the calculation methodology](docs/salarydecoded-calculation-methodology.md) and [expansion governance](docs/salarydecoded-expansion-governance.md).

The [Phase 2 report](docs/expansion-phase-2-report.md) explains the publication criteria, state coverage and validation. The `audit-similarity.js` command checks the scenario intent manifest and worked results, and separately reports shared template structures.
See the [Phase 3 report](docs/phase-3-production-report.md) for release and rollback checks, and the [Search Console guide](docs/search-console-monitoring.md) for report inputs.
