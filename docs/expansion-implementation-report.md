# SalaryDecoded expansion implementation

The baseline audit is in [expansion-baseline.md](expansion-baseline.md). This build has 700 canonical pages, up from 676. All 676 original URLs remain present. The generated inventory includes 23 approved scenarios and one new US net-to-gross calculator.

| Family | Added | Purpose |
| --- | ---: | --- |
| UK annual | 6 | Personal Allowance, National Insurance, three student-loan boundaries and additional-rate entry |
| UK hourly | 3 | Published April 2026 age and apprentice wage rates with contracted-hours comparisons |
| UK weekly | 4 | Higher weekly pay examples across the allowance taper and additional-rate range |
| UK monthly | 4 | Gross monthly offers with annualised tax and pay-period breakdowns |
| US annual | 6 | Federal bracket entry points and the Social Security earnings cap |
| US calculator | 1 | Gross salary required to reach a take-home pay target |

The candidate pass evaluated 39,408 distinct family/value pairs. It found 502 existing examples within those families and reserved 38,883 additional candidate values for interactive calculations. A larger published cohort was deferred because the historical GSC sample and overlap audit do not establish distinct value for thousands of additional endpoints.

## What changed

- The Node generator and browser bundle use a shared calculation engine and versioned source data. Calculation tests import the real engine and compare it with the browser bundle.
- UK calculators support annual, monthly, weekly, twice monthly, every two weeks, hourly and daily gross inputs, plus Scotland, optional pension and student loans. Employee hourly estimates support editable hours and paid weeks. Existing hourly pages now show annual, monthly, weekly and hourly take-home across common schedules.
- UK and US calculators can switch between 2025/26 and 2026/27, or calendar years 2025 and 2026, respectively. The US calculators support four filing statuses for one wage earner and distinguish federal income tax, Social Security and Medicare.
- Texas and Florida have verified zero state income-tax models. California and New York keep their existing 2025 historical examples, with California SDI and New York recapture where applicable. The UI and configuration include all 50 states and Washington, DC. Unverified state selections show a federal-only estimate. Full tax and payroll coverage for the remaining jurisdictions is pending.
- The existing UK contractor tools now distinguish employee pay, contractor invoicing, self-employed profit before tax and umbrella assignment rates. Umbrella estimates depend on actual assignment deductions. The models and source links are explained on the [calculation methodology](salarydecoded-calculation-methodology.md) page.
- The build preserves static hosting and existing canonicals. Approved pages link from the appropriate pay hubs. The sitemap derives from the emitted route inventory, rejects duplicate canonicals and guards the protocol size limit. The generator no longer clears the checkout root.

## Verification

- Calculation fixtures cover the UK and Scottish brackets, allowance taper, pension and loan treatment, conversions, US filing statuses, Social Security and Medicare, state examples, and gross-to-net round trips.
- The crawler checks canonical and sitemap parity, duplicate metadata, schema, links and assets. It found zero broken internal references or orphans. All 700 pages were reachable and P95 crawl depth was three.
- Headless Chrome exercises the calculators, tax-year changes, historical state labels and a 375px viewport. The test fails for JS errors, logged console errors, unexpected results or horizontal document overflow in the tested layouts.
- The similarity report flagged 668 pages at its advisory threshold, compared with 645 at baseline. Shared navigation and vocabulary influence that measure. The threshold, wage and pay-period examples received individual explanations and prefilled working calculations. No automatic redirects, noindex changes or URL removals were applied.

## Release and measurement

Build and test the repository before releasing through its existing GitHub Pages workflow. Retain the previous sitemap to compare URL preservation. Use a current Search Console export to evaluate URL inspection, canonical selection, query overlap, positions 4 to 20 and cohort impressions after deployment. No fresh Search Console figures were available for this implementation. No ad, affiliate or tracking integrations were added.
