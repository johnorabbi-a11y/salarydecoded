# SalaryDecoded Phase 2

Phase 2 expands the static site from 700 to 5,423 canonical pages. The 4,723 additions comprise 4,439 worked calculations and 284 pay directory or range pages. Every original URL remains in the sitemap.

| New worked calculations | Pages |
| --- | ---: |
| England, Wales and Northern Ireland annual salaries | 270 |
| Scottish annual salaries | 493 |
| UK hourly, weekly, monthly and PAYE daily pay | 721 |
| UK monthly take-home targets | 63 |
| US federal annual salaries | 427 |
| US hourly, weekly, biweekly, semimonthly and monthly pay | 1,189 |
| US monthly take-home targets | 121 |
| Illinois, Indiana, Michigan, North Carolina and Pennsylvania salaries | 1,155 |

## Admission and scope

The currency amounts and pay intervals are declared in `scripts/phase2-inventory.js`. Annual salary, gross pay per cheque, hourly rate and desired monthly net pay answer different budgeting questions. Similar wording shares one URL per question. Filing status, custom hours, alternative tax years, pensions and other deductions remain calculator inputs rather than extra indexed variations.

Every new worked page gives the answer in the input unit, annualised gross or net totals, itemised deductions and at least one decision comparison. Examples compare hours, paid days, contribution choices, filing status or state liability as appropriate. Different pay periods can share an annual equivalent and still give different pay-per-check answers. Reused page structure is reported independently.

New Scottish pages are omitted where they differ from the corresponding England, Wales and Northern Ireland estimate by less than GBP 24 a year. The 39 screened denominations include one existing URL, which remains live. The generator adds state pages only for verified state-level calculations. The current state models exclude local taxes, credits and special circumstances. There are no new zero-tax state clones. Existing historical California and New York examples remain.

## Verification

- Scenario intent audit checks every generated worked calculation against the selected inputs and scope. It reports duplicate intent keys, identical worked examples, recurring templates and coincident annual equivalents separately.
- The crawler checks sitemap/canonical parity, unique metadata, valid JSON-LD, local assets, internal navigation and reachability. Pay ranges provide bounded link sets, with examples reachable from the homepage in at most three clicks.
- Financial fixtures check independent state tax values, payroll contributions, unsupported state years, UK deductions and US inverse calculations around Illinois's exemption cutoff. Desktop and 375px Chrome checks exercise old and new calculators, geographic and tax-year changes, pay schedules, scale inputs, and navigation through the catalog.
- Google Search Console data was unavailable for Phase 2. The ranges use practical denominations and independently modeled questions, without claims of measured query volume or live indexing. Page counts describe the generated canonical inventory.

## References

- [Google Search spam policies](https://developers.google.com/search/docs/essentials/spam-policies#scaled-content) and [canonicalisation guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
- [HMRC tax and payroll thresholds](https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027) and [UK and Scottish Income Tax rules](https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past)
- [IRS federal brackets](https://www.irs.gov/irb/2025-45_IRB), [SSA payroll thresholds](https://www.ssa.gov/news/en/cola/factsheets/2026.html) and [state sources and assumptions](salarydecoded-calculation-methodology.md)
