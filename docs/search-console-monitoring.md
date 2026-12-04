# Search Console monitoring

The report is local and read-only. It uses English-language Google Search Console CSV exports (single CSV, a directory of CSVs, or an original ZIP; ZIP support uses the platform's ZIP-capable `tar`). No Search Console credentials or network requests are needed. Do not commit exports or place them in the published site.

## Performance

Export the same Search type, property, geography and other filters for the current and previous complete windows. Do not use comparison-mode column names. Prefer the full CSV downloads with `Chart.csv`, `Pages.csv`, `Countries.csv` and `Queries.csv`. Use dates on which Search Console data has settled.

```text
node scripts/analyze-gsc-export.js performance performance-last-7.zip performance-prior-7.zip 7
node scripts/analyze-gsc-export.js performance performance-last-28.zip performance-prior-28.zip 28
```

One export also works for a snapshot; the prior period and comparison length are needed together for deltas. Chart dates must represent consecutive complete windows. Classification uses the build's canonical inventory, not keyword guessing. By default it uses the full inventory in `docs/`; set `SALARYDECODED_INVENTORY` to the adjacent manifest of the actual release if staged. Unknown addresses, host variants and query URLs appear under `unmatched`.

Use property chart totals for overall clicks/impressions and the visible page table for category or cohort observations. CTR is a ratio, and position is weighted by impressions where available. Review the 4–20 position group alongside query relevance, impressions and CTR, not just sitewide position. Low CTR pages have at least 100 visible impressions and below 2% observed CTR; that threshold is a triage rule, not a traffic forecast. Prior-only or current-only URLs can be missing because an export was truncated.

Optionally set `GSC_INDEXED_NOW` and `GSC_INDEXED_PRIOR` to consecutive, equally filtered indexed-URL example exports. This identifies newly observed sample URLs that gained impressions in both performance page tables. Without both exports the report does not claim an indexing event.

## Indexing

```text
node scripts/analyze-gsc-export.js indexing page-indexing.zip
node scripts/analyze-gsc-export.js indexing page-indexing.zip issue-examples.json
```

Provide the main Page indexing chart and issue exports. The optional JSON maps issue labels to their separate URL example exports, for example `{"Crawled - currently not indexed":"crawled-examples.zip"}`. Issue totals are distinct from the categorized URL samples. Missing totals show up as null. A sample is not a denominator for an exclusion rate. For reliable cohort totals, use Page indexing filters for submitted sitemaps and export each available cohort-relevant sitemap separately. The full inventory groups directory pages by dependent publication cohort even though they're in one sitemap.

Review the original and expansion cohorts separately each week and the 28-day trend before widening publication. Investigate soft 404s, server errors, unexpected Google-selected canonicals and sharp changes on original pages. Inspect a few URLs from each affected category and record decisions. For export limitations see [Google's export guide](https://support.google.com/webmasters/answer/12919797) and [Page indexing documentation](https://support.google.com/webmasters/answer/7440203).
