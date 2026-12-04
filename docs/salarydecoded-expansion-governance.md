# Expansion Governance

SalaryDecoded now uses a broad but controlled UK architecture. Future expansion should follow evidence from Search Console and avoid publishing weak permutations.

Do not create fake local UK salary pages for cities where PAYE calculations do not differ. Scotland can justify separate pages because the Income Tax calculation is different.

Good future candidates: tax-year comparison features, reliable ONS-supported occupation data, or deeper calculator UX. Poor candidates: thousands of arbitrary salary pairs or location doorway pages.

## Deciding which scenarios get URLs

`scripts/expansion.js` enumerates candidates across separate pay-period families. Approve a value only when it provides a useful worked answer, such as a published wage floor, a tax or payroll boundary, or a distinct pay-period budgeting scenario. An approved entry carries the reason in its rendered page and starts its calculator with the corresponding amount and unit. The generator links these URLs from their pay directories and puts only rendered canonical URLs in the sitemap.

Keep working hours, tax year, optional deductions, filing status and unsupported geographic combinations in calculator controls by default. Extend geography only after the applicable tax and employee payroll rules are sourced, tested and integrated. Federal-only results explicitly identify excluded state tax. A populated jurisdiction name is an identifier, not evidence of calculation coverage.

Use the crawl, duplicate metadata and similarity reports together. Similarity is a review signal, particularly for legacy templates that share navigation and vocabulary. Link reports and independently checked calculations should remain clean. Preserve historic URLs until there is evidence and a migration plan for consolidation.
