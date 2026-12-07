# AVDS-2026-Winter-Showcase

An educational dashboard comparing FDA spending, selected human pathogen isolates in the BEAM surveillance export, and historical foodborne outbreak patterns.

## Run the dashboard

Because the page loads the CSV and JSON data with browser `fetch()`, serve the repository through a local web server rather than opening `index.html` directly.

In the Codespace terminal:

```bash
python3 -m http.server 8000
```

Then open forwarded port 8000 in the Codespaces Ports panel.

## Files

- `index.html` — dashboard structure and chart sections
- `styles.css` — responsive layout
- `app.js` — BEAM filtering, annual aggregation, and Chart.js visualizations
- `data/fda-spending.json` — FDA spending estimates and annual CPI-U values
- `data/outbreak-graph-estimates.json` — approximate values visually read from the supplied 2009–2018 outbreak graph
- `BEAM_Dashboard_-_Report_Data_20261206.csv` — original BEAM source data, retained unchanged

## Methodology and limitations

### BEAM isolate filter

- The original CSV is not overwritten.
- Dashboard calculations retain rows where `Source Type = Human`.
- Include all `Salmonella` records.
- Include `STEC` records where `Serotype/Species` begins with `O157` (the file identifies O157:H7).
- Sum `Number of isolates` by year and pathogen.
- BEAM `Number of isolates` are surveillance isolate counts, not confirmed individual illnesses, unique people, or a population illness rate.
- The BEAM export spans 2018–2026; 2026 is a partial year and is excluded from the FDA comparison when there is no matching FDA year.

### Supplied outbreak figures

- Figure A shows outbreak counts by cause from 2009–2018.
- Figure B shows average outbreaks per state for the highest 10, middle 31, and lowest 10 reporters.
- The image does not include a numeric source table. The plotted values in `data/outbreak-graph-estimates.json` are approximate visual digitizations and must not be cited as exact counts.
- Outbreak counts and average outbreaks per state are not BEAM isolate counts or individual illness counts. They are displayed in separate charts, not added to BEAM values.
- Only Salmonella and STEC O157 are pathogen categories shared between the BEAM CSV and Figure A. The BEAM export does not provide Norovirus, bacterial toxins, unknown, or other-known categories.

### FDA spending

- FDA budget authority and user-fee values are approximate readings from the supplied FY1992–FY2025 graph, rounded to the nearest $100 million.
- FDA values are adjusted to 2025 dollars using annual-average CPI-U (U.S. city average, all items): nominal spending × (2025 CPI-U ÷ year CPI-U).
- FDA fiscal years and BEAM calendar years are aligned by year label for exploratory comparison; they are not identical reporting periods.
- The comparison does not establish that changes in FDA spending caused changes in outbreaks or isolates.

## Sources

- BEAM Dashboard Report Data, supplied CSV.
- FDA spending-by-source graph supplied for this project (Figure 1, FY1992–FY2025).
- Foodborne outbreak graph supplied for this project (Figures A and B, 2009–2018).
- U.S. Bureau of Labor Statistics, [annual-average CPI-U data](https://www.bls.gov/regions/mid-atlantic/data/ConsumerPriceIndexAnnualandSemiAnnual_Table.htm).

## Libraries

Chart.js and Papa Parse are loaded from public CDNs in `index.html`.
