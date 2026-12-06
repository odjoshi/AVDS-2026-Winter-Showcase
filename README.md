# AVDS-2026-Winter-Showcase

A small static dashboard comparing FDA spending with human-source foodborne pathogen isolates in the supplied BEAM surveillance export.

## Run the dashboard

Because the page loads a CSV with browser `fetch()`, serve the repository through a local web server rather than opening `index.html` as a file.

For example, in the Codespace terminal:

```bash
python3 -m http.server 8000
```

Then open the forwarded port 8000 in the Codespaces Ports panel.

The page can also be published with GitHub Pages: repository **Settings → Pages → Deploy from a branch → main (or the merged feature branch) → / (root)**.

## Files

- `index.html` — dashboard structure
- `styles.css` — responsive layout
- `app.js` — BEAM CSV parsing, annual aggregation, and Chart.js visualization
- `data/fda-spending.json` — FDA spending estimates and annual CPI-U values
- `BEAM_Dashboard_-_Report_Data_20261206.csv` — supplied BEAM data

## Methodology and limitations

- The BEAM dataset's `Source Type` is filtered to `Human`.
- The `Number of isolates` values are summed by year across all pathogen categories.
- Isolates are **not** confirmed individual illnesses, unique people, or a population illness rate. The chart and table use the term *human pathogen isolates* to avoid overstating what the source measures.
- The BEAM export has full January–December coverage for 2018–2025. 2026 currently contains January–October only and is marked as partial; it is excluded from the FDA comparison chart.
- FDA spending values for FY2018–FY2024 are approximate estimates read from the supplied CRS stacked-area chart. FY2025 is a rounded total based on FDA's published budget summary. Replace these with exact year-specific FDA budget authority and user-fee totals if a source table is supplied.
- FDA values are adjusted to 2025 dollars using annual-average CPI-U (U.S. city average, all items): nominal spending × (2025 CPI-U ÷ year CPI-U).
- FDA fiscal years and BEAM calendar years are aligned by year label for exploratory comparison. The periods are not identical.
- Correlation or visual co-movement does not establish that FDA spending caused changes in pathogen isolates.

## Sources

- BEAM Dashboard Report Data, supplied CSV.
- Congressional Research Service, [The Food and Drug Administration (FDA) Budget: Fact Sheet](https://www.everycrsreport.com/reports/R44576.html) and the user-supplied spending chart.
- U.S. Food and Drug Administration, [FDA at a Glance](https://www.fda.gov/media/190769/download).
- U.S. Bureau of Labor Statistics, [annual-average CPI-U data](https://www.bls.gov/regions/mid-atlantic/data/ConsumerPriceIndexAnnualandSemiAnnual_Table.htm).

## Libraries

Chart.js and Papa Parse are loaded from public CDNs in `index.html`.
