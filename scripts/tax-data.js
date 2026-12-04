const federalRates = [0.1, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37];
const ukCommon = {
  allowance: 12570,
  taperStart: 100000,
  bands: [[37700, 0.2], [125140, 0.4], [null, 0.45]],
  ni: [[12570, 0], [50270, 0.08], [null, 0.02]]
};
const texas = { source: 'https://comptroller.texas.gov/taxes/property-tax/docs/96-298-25.pdf#page=85' };
const florida = { source: 'https://floridarevenue.com/faq/Pages/FAQDetails.aspx?FAQID=1466' };

module.exports = {
  uk: {
    '2025/26': {
      ...ukCommon,
      bands: {
        uk: ukCommon.bands,
        scotland: [[2827, 0.19], [14921, 0.2], [31092, 0.21], [62430, 0.42], [125140, 0.45], [null, 0.48]]
      },
      loans: { plan1: [26065, 0.09], plan2: [28470, 0.09], plan4: [32745, 0.09], postgraduate: [21000, 0.06] },
      sources: ['https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026']
    },
    '2026/27': {
      ...ukCommon,
      bands: {
        uk: ukCommon.bands,
        scotland: [[3967, 0.19], [16956, 0.2], [31092, 0.21], [62430, 0.42], [125140, 0.45], [null, 0.48]]
      },
      loans: { plan1: [26900, 0.09], plan2: [29385, 0.09], plan4: [33795, 0.09], plan5: [25000, 0.09], postgraduate: [21000, 0.06] },
      sources: [
        'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027',
        'https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past'
      ]
    }
  },
  us: {
    2025: {
      filing: {
        single: [15750, 200000, [11925, 48475, 103350, 197300, 250525, 626350, null]],
        joint: [31500, 250000, [23850, 96950, 206700, 394600, 501050, 751600, null]],
        separate: [15750, 125000, [11925, 48475, 103350, 197300, 250525, 375800, null]],
        head: [23625, 200000, [17000, 64850, 103350, 197300, 250500, 626350, null]]
      },
      payroll: { socialSecurityCap: 176100, socialSecurityRate: 0.062, medicareRate: 0.0145, additionalMedicareRate: 0.009 },
      federalRates,
      sources: [
        'https://www.irs.gov/forms-pubs/how-to-update-withholding-to-account-for-tax-law-changes-for-2025',
        'https://www.irs.gov/irb/2024-45_IRB',
        'https://www.ssa.gov/news/en/cola/factsheets/2026.html'
      ]
    },
    2026: {
      filing: {
        single: [16100, 200000, [12400, 50400, 105700, 201775, 256225, 640600, null]],
        joint: [32200, 250000, [24800, 100800, 211400, 403550, 512450, 768700, null]],
        separate: [16100, 125000, [12400, 50400, 105700, 201775, 256225, 384350, null]],
        head: [24150, 200000, [17700, 67450, 105700, 201750, 256200, 640600, null]]
      },
      payroll: { socialSecurityCap: 184500, socialSecurityRate: 0.062, medicareRate: 0.0145, additionalMedicareRate: 0.009 },
      federalRates,
      sources: [
        'https://www.irs.gov/irb/2025-45_IRB',
        'https://www.ssa.gov/news/en/cola/factsheets/2026.html',
        'https://www.irs.gov/taxtopics/tc560'
      ]
    }
  },
  states: {
    alabama: 'Alabama', alaska: 'Alaska', arizona: 'Arizona', arkansas: 'Arkansas',
    california: 'California', colorado: 'Colorado', connecticut: 'Connecticut', delaware: 'Delaware',
    'district-of-columbia': 'Washington, DC', florida: 'Florida', georgia: 'Georgia', hawaii: 'Hawaii',
    idaho: 'Idaho', illinois: 'Illinois', indiana: 'Indiana', iowa: 'Iowa', kansas: 'Kansas',
    kentucky: 'Kentucky', louisiana: 'Louisiana', maine: 'Maine', maryland: 'Maryland',
    massachusetts: 'Massachusetts', michigan: 'Michigan', minnesota: 'Minnesota', mississippi: 'Mississippi',
    missouri: 'Missouri', montana: 'Montana', nebraska: 'Nebraska', nevada: 'Nevada',
    'new-hampshire': 'New Hampshire', 'new-jersey': 'New Jersey', 'new-mexico': 'New Mexico',
    'new-york': 'New York', 'north-carolina': 'North Carolina', 'north-dakota': 'North Dakota',
    ohio: 'Ohio', oklahoma: 'Oklahoma', oregon: 'Oregon', pennsylvania: 'Pennsylvania',
    'rhode-island': 'Rhode Island', 'south-carolina': 'South Carolina', 'south-dakota': 'South Dakota',
    tennessee: 'Tennessee', texas: 'Texas', utah: 'Utah', vermont: 'Vermont', virginia: 'Virginia',
    washington: 'Washington', 'west-virginia': 'West Virginia', wisconsin: 'Wisconsin', wyoming: 'Wyoming'
  },
  stateModels: {
    2025: {
      texas, florida,
      california: {
        onlyGross: [100000, 150000],
        deduction: 5706,
        bands: [[11079, 0.01], [26264, 0.02], [41452, 0.04], [57542, 0.06], [72724, 0.08], [null, 0.093]],
        payrollRate: 0.012,
        source: 'https://www.ftb.ca.gov/forms/2025/2025-540-booklet.html',
        payrollSource: 'https://edd.ca.gov/en/Payroll_Taxes/rates_and_withholding/'
      },
      'new-york': {
        onlyGross: [100000, 150000],
        deduction: 8000,
        bands: [[8500, 0.04], [11700, 0.045], [13900, 0.0525], [80650, 0.055], [null, 0.06]],
        recapture: { start: 107650, width: 50000, rate: 0.06 },
        source: 'https://www.tax.ny.gov/forms/html-instructions/2025/it/it201i-2025.htm'
      }
    },
    2026: {
      texas, florida,
      illinois: {
        rate: 0.0495,
        deductions: { single: 2925, joint: 5850, separate: 2925, head: 2925 },
        deductionCutoffs: { single: 250000, joint: 500000, separate: 250000, head: 250000 },
        source: 'https://tax.illinois.gov/forms/withholding/currentyear/il-700-t-withholding-guide-tables.html',
        allowancesSource: 'https://tax.illinois.gov/questionsandanswers/answer.851.html',
        scope: 'Uses the Illinois personal exemption for the stated filing status. Other exemptions and credits are outside the estimate.'
      },
      indiana: {
        rate: 0.0295,
        deductions: { single: 1000, joint: 2000, separate: 1000, head: 1000 },
        source: 'https://secure.in.gov/dor/files/dn01.pdf',
        scope: 'Includes Indiana state income tax and the basic personal exemption. County income tax is separate and excluded.'
      },
      michigan: {
        rate: 0.0425,
        deductions: { single: 5900, joint: 11800, separate: 5900, head: 5900 },
        source: 'https://www.michigan.gov/taxes/business-taxes/withholding/calendar-year-tax-information',
        scope: 'Includes Michigan state income tax and the basic personal exemption. City income tax is excluded.'
      },
      'north-carolina': {
        rate: 0.0399,
        deductions: { single: 12750, joint: 25500, separate: 12750, head: 19125 },
        source: 'https://www.ncdor.gov/taxes-forms/individual-income-tax/tax-rate-schedules',
        allowancesSource: 'https://www.ncdor.gov/individual-estimated-income-tax/open#page=3',
        scope: 'Uses the North Carolina standard deduction. Dependants, state credits and other adjustments are outside the estimate.'
      },
      pennsylvania: {
        rate: 0.0307, payrollRate: 0.0007, payrollLabel: 'Pennsylvania employee unemployment contribution',
        source: 'https://www.pa.gov/agencies/revenue/resources/tax-rates',
        payrollSource: 'https://www.pa.gov/agencies/dli/resources/for-employers-and-educators/how-to-file/uc-tax/yearly-tax-highlights',
        scope: 'Includes Pennsylvania state income tax and employee unemployment contributions. Local earned income and services taxes are excluded.'
      }
    }
  }
};
