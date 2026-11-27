import { statuses } from "./domain.js";
import { code, empty, esc, icon, tons } from "./ui.js";

export function summarize(trips, vehicles) {
  const counts = { waiting: 0, transit: 0, delivered: 0 };
  const routes = new Map();
  let totalWeight = 0;
  let activeWeight = 0;
  for (const trip of trips) {
    counts[trip.status]++;
    totalWeight += trip.weight;
    if (trip.status === "transit") activeWeight += trip.weight;
    const name = trip.origin + " → " + trip.destination;
    const route = routes.get(name) || { name, count: 0, weight: 0 };
    route.count++;
    route.weight += trip.weight;
    routes.set(name, route);
  }
  const activeCapacity = vehicles.reduce(
    (sum, v) => sum + (v.busy ? v.capacity : 0),
    0,
  );
  return {
    counts,
    totalWeight,
    activeWeight,
    fleetUse: percent(activeWeight, activeCapacity),
    deliveryRate: percent(counts.delivered, trips.length),
    routes: [...routes.values()].sort(
      (a, b) => b.weight - a.weight || b.count - a.count,
    ),
  };
}

const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

export function renderAnalytics(trips, vehicles) {
  const report = summarize(trips, vehicles);
  const cards = [
    [
      "Yuklarning jami og‘irligi",
      tons(report.totalWeight),
      "Weight",
      "Barcha yozuvlar",
    ],
    [
      "Yetkazilgan yuklar",
      report.deliveryRate + "%",
      "CircleCheck",
      report.counts.delivered + " ta yuk",
    ],
    [
      "Yo‘ldagi yuk og‘irligi",
      tons(report.activeWeight),
      "Route",
      report.counts.transit + " ta faol reys",
    ],
    [
      "Faol transport bandligi",
      report.fleetUse + "%",
      "Gauge",
      "Yuk og‘irligi / faol transport sig‘imi",
    ],
  ];
  const metrics = cards
    .map(
      ([label, value, symbol, detail]) => `
    <article class="metric"><div class="metric-top"><span>${label}</span><span class="icon-tile mint">${icon(symbol, 18)}</span></div><strong>${value}</strong><small>${detail}</small></article>
  `,
    )
    .join("");
  const statusItems = Object.entries(statuses)
    .map(([value, label]) => {
      const count = report.counts[value];
      return `<div class="chart-item"><span><i class="chart-dot ${value}"></i>${label}</span><strong>${count} ta</strong></div><div class="chart-track"><div class="chart-fill ${value}" style="width:${percent(count, trips.length)}%"></div></div>`;
    })
    .join("");
  const routes = report.routes
    .slice(0, 6)
    .map(
      (route) => `
    <div class="chart-item"><span>${esc(route.name)}</span><strong>${tons(route.weight)}</strong></div>
    <div class="chart-track"><div class="chart-fill transit" style="width:${percent(route.weight, report.routes[0].weight)}%"></div></div>
    <small class="chart-caption">${route.count} ta yuk</small>
  `,
    )
    .join("");
  return `<div class="metrics">${metrics}</div><div class="insight-grid">
    <section class="panel"><div class="panel-title"><h2>${icon("Activity", 18)} Yuklar holati</h2></div><div class="chart">${trips.length ? statusItems : empty("Yuk yozuvi yo‘q", "Birinchi yuk qo‘shilganda tahlil ko‘rinadi.")}</div></section>
    <section class="panel"><div class="panel-title"><h2>${icon("Route", 18)} Eng yuklama katta yo‘nalishlar</h2></div><div class="chart">${routes || empty("Yo‘nalish yo‘q", "Yuk buyurtmalarini qo‘shing.")}</div></section>
  </div>`;
}

export function downloadShipments(trips) {
  const cell = (value) => {
    const text = String(value ?? "");
    return (
      '"' +
      (/^[\s\u0000-\u001f]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text)
        ? "'"
        : "") +
      text.replaceAll('"', '""') +
      '"'
    );
  };
  const rows = [
    [
      "Raqami",
      "Yuk nomi",
      "Qayerdan",
      "Qayerga",
      "Og‘irligi (kg)",
      "Holat",
      "Transport",
    ],
    ...trips.map((t) => [
      code(t.id),
      t.cargo,
      t.origin,
      t.destination,
      t.weight,
      statuses[t.status],
      t.plate,
    ]),
  ];
  const csv = rows.map((row) => row.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "logistics-yuklar.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
