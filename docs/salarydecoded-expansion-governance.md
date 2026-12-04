# Expansion Governance

SalaryDecoded now uses a broad but controlled UK architecture. Future expansion should follow evidence from Search Console and avoid publishing weak permutations.

Do not create fake local UK salary pages for cities where PAYE calculations do not differ. Scotland can justify separate pages because the Income Tax calculation is different.

Good future candidates: tax-year comparison features, reliable ONS-supported occupation data, or deeper calculator UX. Poor candidates: thousands of arbitrary salary pairs or location doorway pages.

## Deciding which scenarios get URLs

`scripts/phase2-inventory.js` defines ranges of credible denominations by pay family and keeps the original approved values. One scenario owns each country, jurisdiction, amount, pay unit and gross-versus-net direction. A change of spelling or equivalent wording keeps the same route. A different pay cadence can justify a separate worked answer when the pay-per-check and budgeting comparisons actually change. A new Scottish example requires at least GBP 24 a year of modelled difference from the corresponding England, Wales and Northern Ireland result. New state examples require verified applicable state deductions and an explicit baseline comparison.

Keep working hours, tax year, optional deductions, filing status and unsupported geographic combinations in calculator controls by default. Extend geography only after the applicable tax and employee payroll rules are sourced, tested and integrated. Federal-only results explicitly identify excluded state tax. A populated jurisdiction name is an identifier, not evidence of calculation coverage.

Use the crawl and scenario audits together. The scenario audit checks unique intent keys, compares rendered outputs with the named assumptions, and flags exact worked-example duplicates. It separately counts shared structures and equivalent annual totals across pay units. Template repetition alone does not indicate duplicate intent. Preserve existing URLs unless there is evidence and a migration plan for consolidation.
