const BEAM_CSV = "BEAM_Dashboard_-_Report_Data_20261206.csv";
const FDA_DATA = "data/fda-spending.json";
const OUTBREAK_DATA = "data/outbreak-graph-estimates.json";
const numberFormat = new Intl.NumberFormat("en-US");
let comparisonChart;
let outbreakChart;
let reporterChart;

function numeric(value) {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(String(value).replaceAll(",", "").trim());
  return Number.isFinite(parsed) ? parsed : 0;
}
function yearValue(value) {
  const year = Number(String(value ?? "").replaceAll(",", "").trim());
  return Number.isInteger(year) && year >= 1900 && year <= 2100 ? year : null;
}

async function loadData() {
  const status = document.getElementById("chart-status");
  try {
    status.textContent = "Loading BEAM, FDA, and outbreak reference data…";
    const [csvResponse, fdaResponse, outbreakResponse] = await Promise.all([
      fetch(BEAM_CSV), fetch(FDA_DATA), fetch(OUTBREAK_DATA)
    ]);
    if (!csvResponse.ok) throw new Error("Could not load the BEAM CSV.");
    if (!fdaResponse.ok) throw new Error("Could not load data/fda-spending.json.");
    if (!outbreakResponse.ok) throw new Error("Could not load data/outbreak-graph-estimates.json.");
    const [csvText, fda, outbreak] = await Promise.all([
      csvResponse.text(), fdaResponse.json(), outbreakResponse.json()
    ]);
    const parsed = Papa.parse(csvText, { header: true, skipEmptyLines: true });
    if (parsed.errors.length) console.warn("CSV parsing warnings:", parsed.errors.slice(0, 5));
    const filteredRows = selectComparableIsolates(parsed.data);
    const totals = aggregateSelectedIsolates(filteredRows);
    renderSummary(totals, parsed.data.length, filteredRows.length);
    renderTable(totals);
    renderComparisonChart(totals, fda);
    renderCorrelationAnalysis(totals, fda);
    renderOutbreakCharts(outbreak);
    status.textContent = "Loaded. BEAM includes human Salmonella and STEC O157:H7 isolates only. Outbreak reference charts are separate and approximate.";
  } catch (error) {
    console.error(error);
    status.textContent = error.message + " If opening locally, run a local web server rather than opening index.html directly.";
    document.getElementById("annual-table").innerHTML = '<tr><td colspan="4">Unable to load the dataset. See the message above.</td></tr>';
  }
}

// Keep only BEAM rows that correspond to named pathogen categories shared with Figure A.
// The source CSV remains untouched; this is a reproducible in-dashboard filter.
function selectComparableIsolates(rows) {
  return rows.filter(row => {
    if (String(row["Source Type"] ?? "").trim().toLowerCase() !== "human") return false;
    const pathogen = String(row.Pathogen ?? "").trim().toLowerCase();
    const serotype = String(row["Serotype/Species"] ?? "").trim().toUpperCase();
    return pathogen === "salmonella" ||
      (pathogen === "stec" && /^O157(?::|$)/.test(serotype));
  });
}

function aggregateSelectedIsolates(rows) {
  const annual = new Map();
  for (const row of rows) {
    const year = yearValue(row.Year);
    if (year === null) continue;
    const pathogen = String(row.Pathogen ?? "").trim();
    const serotype = String(row["Serotype/Species"] ?? "").trim();
    const isolates = numeric(row["Number of isolates"]);
    if (!annual.has(year)) annual.set(year, {
      year, isolates: 0, salmonella: 0, stecO157: 0, pathogens: new Set()
    });
    const item = annual.get(year);
    item.isolates += isolates;
    if (pathogen.toLowerCase() === "salmonella") item.salmonella += isolates;
    if (pathogen.toLowerCase() === "stec" && /^O157(?::|$)/i.test(serotype)) item.stecO157 += isolates;
    item.pathogens.add(pathogen.toLowerCase() === "stec" ? "STEC O157:H7" : "Salmonella");
  }
  return [...annual.values()].sort((a, b) => a.year - b.year);
}

function renderSummary(totals, originalRows, filteredRows) {
  const years = totals.map(item => item.year);
  document.getElementById("years-range").textContent = years.length ? years[0] + "–" + years[years.length - 1] : "No years";
  document.getElementById("records-note").textContent =
    numberFormat.format(filteredRows) + " matching rows of " + numberFormat.format(originalRows) + " original CSV rows";
  const latest = totals[totals.length - 1];
  if (latest) {
    document.getElementById("latest-isolates").textContent = numberFormat.format(latest.isolates);
    document.getElementById("latest-year").textContent =
      "Calendar year " + latest.year + (latest.year === 2026 ? " · partial year" : "");
  }
}

function renderTable(totals) {
  const body = document.getElementById("annual-table");
  body.innerHTML = "";
  for (const item of totals) {
    const row = document.createElement("tr");
    const yearLabel = item.year === 2026 ? "2026 (partial)" : item.year;
    [yearLabel, numberFormat.format(item.salmonella), numberFormat.format(item.stecO157), numberFormat.format(item.isolates)]
      .forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });
    body.appendChild(row);
  }
}

function renderComparisonChart(totals, fda) {
  const beamByYear = new Map(totals.map(item => [item.year, item]));
  const shared = fda.years.filter(item => beamByYear.has(item.year));
  const labels = shared.map(item => String(item.year));
  const cpiBase = fda.years.find(item => item.year === fda.baseYear)?.cpi;
  const spending = shared.map(item => {
    const nominal = item.budgetAuthorityMillions + item.userFeesMillions;
    return nominal * (cpiBase / item.cpi) / 1000;
  });
  const isolates = shared.map(item => beamByYear.get(item.year).isolates);
  if (comparisonChart) comparisonChart.destroy();
  comparisonChart = new Chart(document.getElementById("comparison-chart"), {
    type: "line",
    data: { labels, datasets: [
      { label: "FDA total spending (2025 $ billions)", data: spending, yAxisID: "ySpending",
        borderColor: "#2864c5", backgroundColor: "rgba(40,100,197,.12)", borderWidth: 3,
        pointRadius: 4, pointHoverRadius: 7, tension: .25 },
      { label: "Human Salmonella + STEC O157:H7 isolates", data: isolates, yAxisID: "yIsolates",
        borderColor: "#e58a35", backgroundColor: "rgba(229,138,53,.12)", borderWidth: 3,
        pointRadius: 4, pointHoverRadius: 7, tension: .25 }
    ]},
    options: {
      responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
      plugins: { legend: { display: true, position: "bottom" }, tooltip: { callbacks: {
        label: item => item.datasetIndex === 0
          ? " FDA spending: $" + item.parsed.y.toFixed(2) + "B (2025 dollars)"
          : " Matching human isolates: " + numberFormat.format(item.parsed.y)
      }}},
      scales: {
        x: { grid: { display: false }, title: { display: true, text: "Year (FDA fiscal year / BEAM calendar year)" } },
        ySpending: { type: "linear", position: "left", beginAtZero: true,
          title: { display: true, text: "FDA spending (billions of 2025 dollars)", color: "#2864c5" },
          ticks: { color: "#2864c5", callback: value => "$" + value + "B" }, grid: { color: "#edf1f6" } },
        yIsolates: { type: "linear", position: "right", beginAtZero: true,
          title: { display: true, text: "Human isolates (Salmonella + STEC O157:H7)", color: "#c87525" },
          ticks: { color: "#c87525", callback: value => numberFormat.format(value) }, grid: { drawOnChartArea: false } }
      }
    }
  });
}


function pearsonCorrelation(x, y) {
  if (x.length !== y.length || x.length < 2) return null;
  const meanX = x.reduce((sum, value) => sum + value, 0) / x.length;
  const meanY = y.reduce((sum, value) => sum + value, 0) / y.length;
  let numerator = 0, sumSquaresX = 0, sumSquaresY = 0;
  for (let i = 0; i < x.length; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    numerator += dx * dy;
    sumSquaresX += dx * dx;
    sumSquaresY += dy * dy;
  }
  const denominator = Math.sqrt(sumSquaresX * sumSquaresY);
  return denominator === 0 ? null : numerator / denominator;
}

// Assign average ranks when tied values occur; Spearman is Pearson correlation
// applied to the ranked observations.
function averageRanks(values) {
  const sorted = values.map((value, index) => ({ value, index }))
    .sort((a, b) => a.value - b.value);
  const ranks = Array(values.length);
  let start = 0;
  while (start < sorted.length) {
    let end = start;
    while (end + 1 < sorted.length && sorted[end + 1].value === sorted[start].value) end++;
    const averageRank = (start + 1 + end + 1) / 2;
    for (let i = start; i <= end; i++) ranks[sorted[i].index] = averageRank;
    start = end + 1;
  }
  return ranks;
}

function renderCorrelationAnalysis(totals, fda) {
  const beamByYear = new Map(totals.map(item => [item.year, item]));
  // Use only complete shared years. The 2026 BEAM data is partial and has no
  // corresponding FDA FY2026 observation in the supplied spending graph.
  const paired = fda.years
    .filter(item => item.year <= 2025 && beamByYear.has(item.year))
    .sort((a, b) => a.year - b.year);
  const cpiBase = fda.years.find(item => item.year === fda.baseYear)?.cpi;
  const spending = paired.map(item =>
    (item.budgetAuthorityMillions + item.userFeesMillions) * (cpiBase / item.cpi)
  );
  const isolates = paired.map(item => beamByYear.get(item.year).isolates);
  const pearson = pearsonCorrelation(spending, isolates);
  const spearman = pearsonCorrelation(averageRanks(spending), averageRanks(isolates));
  const fmt = value => value === null ? "Not available" : value.toFixed(3);

  document.getElementById("pearson-value").textContent = fmt(pearson);
  document.getElementById("spearman-value").textContent = fmt(spearman);
  document.getElementById("correlation-n").textContent = String(paired.length);
  document.getElementById("correlation-years").textContent = paired.length
    ? paired[0].year + "–" + paired[paired.length - 1].year
    : "No overlapping years";

  let description = "Not enough matching annual observations to calculate a reliable correlation.";
  if (pearson !== null && spearman !== null) {
    const direction = pearson > 0 ? "positive" : pearson < 0 ? "negative" : "approximately zero";
    description = "In these " + paired.length + " paired years, the Pearson coefficient indicates a " +
      direction + " linear association. Correlation describes co-movement only; it does not establish cause and effect.";
  }
  document.getElementById("correlation-description").textContent = description;
}

function renderOutbreakCharts(data) {
  const years = data.figureA.years.map(String);
  if (outbreakChart) outbreakChart.destroy();
  outbreakChart = new Chart(document.getElementById("outbreak-chart"), {
    type: "line",
    data: { labels: years, datasets: data.figureA.series.map(series => ({
      label: series.label, data: series.values, borderColor: series.color,
      backgroundColor: series.color, borderWidth: 2.5, pointRadius: 3, tension: .15
    }))},
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { position: "bottom" } },
      scales: {
        x: { title: { display: true, text: "Year" }, grid: { display: false } },
        y: { beginAtZero: true, title: { display: true, text: "Reported outbreaks (approximate graph readings)" } }
      }
    }
  });
  if (reporterChart) reporterChart.destroy();
  reporterChart = new Chart(document.getElementById("reporter-chart"), {
    type: "line",
    data: { labels: years, datasets: data.figureB.series.map(series => ({
      label: series.label, data: series.values, borderColor: series.color,
      backgroundColor: series.color, borderWidth: 2.5, pointRadius: 3, tension: .15
    }))},
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { position: "bottom" } },
      scales: {
        x: { title: { display: true, text: "Year" }, grid: { display: false } },
        y: { beginAtZero: true, title: { display: true, text: "Average outbreaks per state" } }
      }
    }
  });
}
loadData();
