const BEAM_CSV = "BEAM_Dashboard_-_Report_Data_20261206.csv";
const FDA_DATA = "data/fda-spending.json";
const numberFormat = new Intl.NumberFormat("en-US");
let comparisonChart;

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
    status.textContent = "Loading BEAM CSV and FDA reference data…";
    const [csvResponse, fdaResponse] = await Promise.all([
      fetch(BEAM_CSV),
      fetch(FDA_DATA)
    ]);
    if (!csvResponse.ok) throw new Error("Could not load the BEAM CSV. Check that the CSV is in the project root.");
    if (!fdaResponse.ok) throw new Error("Could not load data/fda-spending.json.");
    const [csvText, fda] = await Promise.all([csvResponse.text(), fdaResponse.json()]);
    const parsed = Papa.parse(csvText, { header: true, skipEmptyLines: true });
    if (parsed.errors.length) console.warn("CSV parsing warnings:", parsed.errors.slice(0, 5));
    const totals = aggregateHumanIsolates(parsed.data);
    renderSummary(totals, parsed.data.length);
    renderTable(totals);
    renderChart(totals, fda);
    status.textContent = "Loaded successfully. FDA and BEAM series are compared for shared years 2018–2025.";
  } catch (error) {
    console.error(error);
    status.textContent = error.message + " If opening locally, run a local web server rather than opening index.html directly.";
    document.getElementById("annual-table").innerHTML = '<tr><td colspan="3">Unable to load the dataset. See the message above.</td></tr>';
  }
}

function aggregateHumanIsolates(rows) {
  const annual = new Map();
  for (const row of rows) {
    if (String(row["Source Type"] ?? "").trim().toLowerCase() !== "human") continue;
    const year = yearValue(row.Year);
    if (year === null) continue;
    const pathogen = String(row.Pathogen ?? "").trim();
    const isolates = numeric(row["Number of isolates"]);
    if (!annual.has(year)) annual.set(year, { year, isolates: 0, pathogens: new Set(), records: 0 });
    const item = annual.get(year);
    item.isolates += isolates;
    if (pathogen) item.pathogens.add(pathogen);
    item.records += 1;
  }
  return [...annual.values()].sort((a, b) => a.year - b.year);
}

function renderSummary(totals, recordCount) {
  const years = totals.map(item => item.year);
  document.getElementById("years-range").textContent = years.length ? years[0] + "–" + years[years.length - 1] : "No years";
  document.getElementById("records-note").textContent = numberFormat.format(recordCount) + " CSV rows reviewed";
  const latest = totals[totals.length - 1];
  if (latest) {
    document.getElementById("latest-isolates").textContent = numberFormat.format(latest.isolates);
    document.getElementById("latest-year").textContent = "Calendar year " + latest.year + " · " + latest.pathogens.size + " pathogen categories" + (latest.year === 2026 ? " · Jan–Oct only (partial year)" : "");
  }
}

function renderTable(totals) {
  const body = document.getElementById("annual-table");
  body.innerHTML = "";
  for (const item of totals) {
    const row = document.createElement("tr");
    [(item.year === 2026 ? "2026 (Jan–Oct, partial)" : item.year), numberFormat.format(item.isolates), [...item.pathogens].sort().join(", ") || "—"].forEach(value => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });
    body.appendChild(row);
  }
}

function renderChart(totals, fda) {
  const beamByYear = new Map(totals.map(item => [item.year, item]));
  const shared = fda.years.filter(item => beamByYear.has(item.year));
  const labels = shared.map(item => String(item.year));
  const cpiBase = fda.years.find(item => item.year === fda.baseYear)?.cpi;
  const spending = shared.map(item => {
    const totalNominal = item.budgetAuthorityMillions + item.userFeesMillions;
    return totalNominal * (cpiBase / item.cpi) / 1000;
  });
  const isolates = shared.map(item => beamByYear.get(item.year).isolates);
  const context = document.getElementById("comparison-chart");
  if (comparisonChart) comparisonChart.destroy();
  comparisonChart = new Chart(context, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "FDA total spending (2025 $ billions)",
          data: spending,
          yAxisID: "ySpending",
          borderColor: "#2864c5",
          backgroundColor: "rgba(40,100,197,.12)",
          borderWidth: 3,
          pointRadius: 4,
          pointHoverRadius: 7,
          tension: .25
        },
        {
          label: "Human pathogen isolates",
          data: isolates,
          yAxisID: "yIsolates",
          borderColor: "#e58a35",
          backgroundColor: "rgba(229,138,53,.12)",
          borderWidth: 3,
          pointRadius: 4,
          pointHoverRadius: 7,
          tension: .25
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#142440",
          padding: 12,
          callbacks: {
            label: item => item.datasetIndex === 0
              ? " FDA spending: $" + item.parsed.y.toFixed(2) + "B (2025 dollars)"
              : " Human isolates: " + numberFormat.format(item.parsed.y)
          }
        }
      },
      scales: {
        x: { grid: { display: false }, title: { display: true, text: "Year (FDA fiscal year / BEAM calendar year)" } },
        ySpending: {
          type: "linear", position: "left", beginAtZero: true,
          title: { display: true, text: "FDA spending (billions of 2025 dollars)", color: "#2864c5" },
          ticks: { color: "#2864c5", callback: value => "$" + value + "B" },
          grid: { color: "#edf1f6" }
        },
        yIsolates: {
          type: "linear", position: "right", beginAtZero: true,
          title: { display: true, text: "Human pathogen isolates", color: "#c87525" },
          ticks: { color: "#c87525", callback: value => numberFormat.format(value) },
          grid: { drawOnChartArea: false }
        }
      }
    }
  });
}

loadData();
