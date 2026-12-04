# Calculation Methodology

The Node generator and browser use the same engine from `scripts/pay-engine.js` and the versioned rules in `scripts/tax-data.js`. Calculations retain precision until presentation. Pay-period results divide annual estimates rather than simulate withholding for each payroll run.

## UK assumptions

The UK defaults to 2026/27 Income Tax and standard Class 1 employee NI. Interactive tools also offer 2025/26. The 45% rate begins when taxable income exceeds GBP 125,140, where the standard allowance has already tapered to zero. Pension net pay reduces taxable earnings. Modelled salary sacrifice reduces the earnings used for Income Tax, NI and student loans. Relief at source is outside this model. Student loans use annualised thresholds. [HMRC 2026/27 rates](https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027) · [HMRC 2025/26 rates](https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026)

## Scotland assumptions

Scotland uses the published 2026/27 Scottish Income Tax bands with UK-wide employee NI. [UK and Scottish rates](https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past)

## US assumptions

US national estimates default to 2026 federal brackets, filing-status standard deductions, Social Security and Medicare. Interactive tools also offer 2025. Additional Medicare is modelled as annual tax liability, with status-specific thresholds. Joint examples assume one wage earner. Credits, special deductions, spouse income, local taxes, and supplementary withholding are outside the general model. [IRS 2026 tables](https://www.irs.gov/irb/2025-45_IRB) · [IRS 2025 tables](https://www.irs.gov/irb/2024-45_IRB) · [SSA payroll figures](https://www.ssa.gov/news/en/cola/factsheets/2026.html) · [Additional Medicare](https://www.irs.gov/taxtopics/tc560)

Texas and Florida have zero individual state income tax. In 2026, Illinois, Indiana, Michigan and North Carolina estimates include state income tax with the relevant basic deduction or exemption. Illinois applies its federal AGI exemption cutoffs. Pennsylvania adds the employee unemployment contribution to its state income tax. The model assumes ordinary wages, full-year residence, one earner and no state-specific credits or additional exemptions. County, city and other local levies are excluded. Changing the tax year to an unsupported state-year combination produces a federal-only estimate. [Illinois](https://tax.illinois.gov/forms/withholding/currentyear/il-700-t-withholding-guide-tables.html) · [Indiana](https://secure.in.gov/dor/files/dn01.pdf) · [Michigan](https://www.michigan.gov/taxes/business-taxes/withholding/calendar-year-tax-information) · [North Carolina](https://www.ncdor.gov/taxes-forms/individual-income-tax/tax-rate-schedules) · [Pennsylvania tax](https://www.pa.gov/agencies/revenue/resources/tax-rates) · [Pennsylvania unemployment contributions](https://www.pa.gov/agencies/dli/resources/for-employers-and-educators/how-to-file/uc-tax/yearly-tax-highlights)

Existing California and New York URLs remain 2025 worked examples at the original amounts. California includes SDI and uses a rate-schedule estimate before credits. New York includes the applicable recapture for its higher example.

## Daily pay

The daily employee input annualises gross wages by paid days. The contractor tool separates invoiced revenue and self-employed profit before tax from employee gross and net. For umbrella comparisons it requires the assignment deductions rather than assuming the quoted assignment rate is the worker's gross wage. [HMRC umbrella guidance](https://www.gov.uk/guidance/work-out-pay-from-an-umbrella-company) · [HMRC allowable expenses](https://www.gov.uk/guidance/help-with-self-employment-on-your-self-assessment-tax-return)

All outputs are educational estimates, not payslip, tax, legal or financial advice.
