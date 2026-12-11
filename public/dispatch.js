import { normalizeSearchApostrophes, statuses } from "./domain.js";
import { routeMap } from "./route-map.js";
import { openForm, openDetails } from "./forms.js";
import { esc, icon, code, tons, api, empty } from "./ui.js";
import { downloadShipments, renderAnalytics, summarize } from "./analytics.js";
import { themeButton, toggleTheme } from "./theme.js";

const pages = [
  ["/panel", "LayoutDashboard", "Umumiy ko‘rinish"],
  ["/yuklar", "Package", "Yuklar"],
  ["/avtopark", "Truck", "Avtopark"],
  ["/xarita", "Map", "Reyslar xaritasi"],
  ["/tahlil", "Activity", "Tahlil"],
];
const atHome = location.pathname === "/";
const page =
  pages.find((p) => p[0] === location.pathname.replace(/\/$/, "")) || pages[0];
const dashboard = page === pages[0],
  fleet = page === pages[2],
  mapPage = page === pages[3];
const analytics = page[0] === "/tahlil";
const filters = fleet ? { free: "Bo‘sh", busy: "Reysda" } : statuses;
const initialStatus = new URLSearchParams(location.search).get("status");
const state = {
  trips: [],
  vehicles: [],
  selected: null,
  zoom: 1,
  relief: true,
  query: "",
  filter: Object.hasOwn(filters, initialStatus) ? initialStatus : "all",
};
const app = document.getElementById("app");
document.title = atHome
  ? "Logistics & Mobility · Bosh sahifa"
  : page[2] + " · Logistics & Mobility";
const actionBtn = (label, action, ico, style = "btn") =>
  '<button class="' +
  style +
  '" data-action="' +
  action +
  '">' +
  (ico ? icon(ico, 17) : "") +
  label +
  "</button>";
const badge = (status) =>
  '<span class="badge ' +
  status +
  '"><i></i>' +
  esc(statuses[status] ?? status) +
  "</span>";
const [year, month, day] = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Tashkent",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})
  .format(new Date())
  .split("-");
const months = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentabr",
  "oktabr",
  "noyabr",
  "dekabr",
];
const date = Number(day) + "-" + months[Number(month) - 1] + " " + year;
function homePage() {
  return `<header class="home-head">
    <a class="home-brand" href="/"><img src="/favicon.svg" alt="" width="34" height="34"><strong>Logistics &amp; Mobility</strong></a>
    <nav class="home-nav" aria-label="Sahifalar"><a href="/yuklar">Yuklar</a><a href="/avtopark">Avtopark</a><a href="/tahlil">Tahlil</a></nav>
    <div id="theme-control">${themeButton(icon)}</div>
  </header>
  <main class="home-main">
    <section class="home-hero">
      <div class="home-intro">
        <h1>Har bir yukning<br><em>o‘z yo‘li bor.</em></h1>
        <p>Shaharlararo yuk uchun mos mashinani tanlang. Reysni yo‘lga chiqarishdan yetkazishgacha bitta panelda boshqaring.</p>
        <a class="btn home-cta" href="/panel">Dispetcher panelini ochish ${icon("ArrowUpRight", 18)}</a>
      </div>
      <section class="home-trips" aria-label="Faol reyslar">
        <div class="home-trips-head"><h2>Faol reyslar</h2><a href="/xarita">Xaritani ochish ${icon("ArrowUpRight", 15)}</a></div>
        <div id="home-trip-preview" aria-busy="true"><p role="status">Reyslar yuklanmoqda…</p></div>
      </section>
    </section>
    <nav class="home-directory" aria-label="Ish maydoni">
      <a href="/yuklar">${icon("Package", 21)} Yuklar ${icon("ArrowUpRight", 16)}</a>
      <a href="/avtopark">${icon("Truck", 21)} Avtopark ${icon("ArrowUpRight", 16)}</a>
      <a href="/tahlil">${icon("Activity", 21)} Tahlil ${icon("ArrowUpRight", 16)}</a>
    </nav>
  </main>`;
}

async function loadHomeTrips() {
  const preview = document.querySelector("#home-trip-preview");
  try {
    const trips = (await api("shipments?status=transit")).slice(0, 5);
    if (!trips.length) {
      preview.innerHTML = '<p role="status">Hozir faol reys yo‘q.</p>';
      return;
    }
    preview.innerHTML = `<label class="sr" for="home-trip">Reysni tanlang</label>
      <select id="home-trip">${trips.map((t) => `<option value="${t.id}">${esc(t.origin)} → ${esc(t.destination)}</option>`).join("")}</select>
      <div id="home-trip-data"></div>`;
    const select = preview.querySelector("select");
    const update = () => {
      const trip = trips.find((t) => t.id === Number(select.value));
      const data = preview.querySelector("#home-trip-data");
      data.innerHTML = `<p>${esc(trip.cargo)}</p><div><span>${code(trip.id)} · ${tons(trip.weight)}</span><span class="home-status">Yo‘lda</span></div>`;
    };
    select.addEventListener("change", update);
    update();
  } catch {
    preview.innerHTML = '<p role="status">Reyslarni hozir yuklab bo‘lmadi.</p>';
  } finally {
    preview.setAttribute("aria-busy", "false");
  }
}

app.innerHTML = atHome
  ? homePage()
  : '<div class="scrim" data-action="menu"></div><aside><a class="brand" href="/"><img src="/favicon.svg" width="38" height="38" alt=""><span>Logistics<em>&amp; Mobility</em></span></a><div class="navlabel">ISH MAYDONI</div><nav><a href="/">' +
    icon("Globe2", 19) +
    "<span>Bosh sahifa</span></a>" +
    pages
      .map(
        ([href, i, label]) =>
          '<a href="' +
          href +
          '" ' +
          (href === page[0] ? 'class="current" aria-current="page"' : "") +
          ">" +
          icon(i, 19) +
          "<span>" +
          label +
          "</span></a>",
      )
      .join("") +
    '</nav><div class="aside-bottom"><div class="workspace-icon">' +
    icon("Warehouse", 21) +
    '</div><div><b>Demo markazi</b><small>Dispetcher ish joyi</small></div></div></aside><main><header class="top"><div class="crumb">' +
    '<button class="square mobileMenu" data-action="menu" aria-label="Menyuni ochish" aria-expanded="false">' +
    icon("Menu", 17) +
    "</button>" +
    '<span class="workspace">' +
    icon("PanelLeft", 17) +
    ' Ish maydoni</span><span class="slash">/</span><b>' +
    page[2] +
    '</b></div><div class="top-actions"><div class="region">' +
    icon("Globe2", 16) +
    ' O‘zbekiston</div><div id="theme-control">' +
    themeButton(icon) +
    '</div></div></header><div class="canvas"><section class="heading"><div><h1>' +
    (dashboard ? "Dispetcher paneli" : page[2]) +
    "</h1><p>" +
    {
      "/panel": "Yuklar, transport va faol reyslar bir joyda.",
      "/yuklar": "Yuklarni toping, reysga biriktiring va holatini yangilang.",
      "/avtopark": "Transport vositalari, haydovchilar va yuk sig‘imi.",
      "/xarita": "Shaharlararo faol reyslarni sxemada kuzating.",
      "/tahlil":
        "Yetkazmalar, avtopark sig‘imi va eng yuklama katta yo‘nalishlar.",
    }[page[0]] +
    "</p></div>" +
    actionBtn(
      analytics ? "CSV yuklash" : fleet ? "Transport qo‘shish" : "Yangi yuk",
      analytics ? "export" : "new",
      analytics ? "Download" : "Plus",
      "btn primary",
    ) +
    '</section><div id="content" aria-busy="true"><div class="empty" role="status">Ma’lumotlar yuklanmoqda…</div></div><footer><span>Logistics &amp; Mobility</span><span>' +
    icon("CalendarDays", 14) +
    " " +
    esc(date) +
    '</span></footer></div></main><dialog id="dialog" aria-labelledby="dialog-title"></dialog><div id="notice" role="status"></div>';
const content = document.querySelector("#content");
const active = () => state.trips.filter((t) => t.status === "transit");
function notify(msg) {
  const n = document.querySelector("#notice");
  n.textContent = msg;
  n.classList.add("show");
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => n.classList.remove("show"), 3000);
}
async function refresh() {
  try {
    const [trips, vehicles] = await Promise.all([
      api("shipments"),
      api("vehicles"),
    ]);
    Object.assign(state, { trips, vehicles });
    if (!active().some((t) => t.id === state.selected))
      state.selected = active()[0]?.id ?? null;
    render();
  } catch {
    content.innerHTML =
      '<div class="empty" role="alert">' +
      icon("TriangleAlert") +
      "<strong>Ma’lumotlarni yuklab bo‘lmadi</strong><span>Ulanishni tekshiring va qayta urinib ko‘ring.</span>" +
      actionBtn("Qayta urinish", "retry", "RotateCcw") +
      "</div>";
  } finally {
    content.setAttribute("aria-busy", "false");
  }
}
function stats() {
  const transit = active().length,
    waiting = state.trips.filter((t) => t.status === "waiting").length;
  const kpis = [
    [
      "Jami yuklar",
      state.trips.length,
      "Package",
      "blue",
      "Barcha buyurtmalar",
      "/yuklar",
    ],
    [
      "Yo‘ldagi yuklar",
      transit,
      "Route",
      "mint",
      "Faol reyslar",
      "/yuklar?status=transit",
    ],
    [
      "Kutilmoqda",
      waiting,
      "Clock3",
      "amber",
      "Jo‘natish navbatida",
      "/yuklar?status=waiting",
    ],
    [
      "Bo‘sh transport",
      state.vehicles.filter((v) => !v.busy).length,
      "Truck",
      "violet",
      state.vehicles.length + " ta transportdan",
      "/avtopark?status=free",
    ],
  ];
  return (
    '<div class="metrics">' +
    kpis
      .map(
        ([label, num, ico, color, desc, href]) =>
          '<a class="metric metric-link" href="' +
          href +
          '"><div class="metric-top"><span>' +
          label +
          '</span><span class="icon-tile ' +
          color +
          '">' +
          icon(ico, 19) +
          "</span></div><strong>" +
          num +
          "</strong><small>" +
          desc +
          "</small></a>",
      )
      .join("") +
    "</div>"
  );
}
function operations() {
  const { counts, fleetUse, activeWeight, deliveryRate } = summarize(
    state.trips,
    state.vehicles,
  );
  const next = state.trips.filter((t) => t.status === "waiting").at(-1);
  const recommended =
    next &&
    state.vehicles
      .filter((v) => !v.busy && v.capacity >= next.weight)
      .sort((a, b) => a.capacity - b.capacity || a.id - b.id)[0];
  const waiting = !next
    ? "<p>Barcha yuklar bo‘yicha reys belgilangan.</p>"
    : `<h3>${esc(next.cargo)}</h3><p>${esc(next.origin)} → ${esc(next.destination)} · ${tons(next.weight)}</p>
    <span class="queue-note">${icon(recommended ? "Truck" : "Info", 15)}
    ${recommended ? esc(recommended.model) + " mos keladi" : "Hozir mos bo‘sh transport yo‘q"}</span>
    <button class="btn queue-button" data-plan="${next.id}">${icon("Route", 16)} Reysni rejalash</button>`;
  return `<div class="insight-grid operations-grid">
    <section class="panel"><div class="panel-title"><h2>${icon("Clock3", 18)} Jo‘natish navbati</h2><span class="count">${counts.waiting} ta</span></div>
    <div class="queue-card">${waiting}</div></section>
    <section class="panel"><div class="panel-title"><h2>${icon("Gauge", 18)} Avtopark yuklamasi</h2><a class="text-link" href="/tahlil">Tahlil</a></div>
    <div class="chart"><div class="chart-item"><span>Faol transport sig‘imi bandligi</span><strong>${fleetUse}%</strong></div><div class="chart-track"><div class="chart-fill transit" style="width:${fleetUse}%"></div></div>
    <div class="chart-item"><span>Yetkazilgan yuklar ulushi</span><strong>${deliveryRate}%</strong></div><div class="chart-track"><div class="chart-fill delivered" style="width:${deliveryRate}%"></div></div>
    <small class="chart-caption">Yo‘lda ${tons(activeWeight)} yuk</small></div></section>
  </div>`;
}
function tripInspector(trip) {
  if (!trip) return "";
  const vehicle = state.vehicles.find((item) => item.id === trip.vehicle_id);
  const load = vehicle ? Math.round((trip.weight / vehicle.capacity) * 100) : 0;
  return `<div class="trip-inspector">
    <div class="inspector-heading"><span>${code(trip.id)}</span>${badge(trip.status)}</div>
    <h3>${esc(trip.cargo)}</h3>
    ${vehicle ? `<div class="inspector-load"><span>Sig‘im bandligi</span><strong>${load}%</strong></div><meter min="0" max="100" value="${load}" aria-label="Sig‘im bandligi"></meter>` : ""}
    <button class="text-link" data-detail="shipments:${trip.id}">Reys tafsilotlari</button>
  </div>`;
}
function mapPanel() {
  const trips = active(),
    focus = trips.find((t) => state.selected === t.id);
  return (
    '<div class="map-layout ' +
    (mapPage ? "large" : "dispatch-map") +
    '"><section class="panel map-panel"><div class="panel-title"><h2>' +
    icon("Map", 18) +
    ' Reyslar xaritasi</h2><button class="map-mode" type="button" data-action="map-mode" aria-label="Xaritani qiya ko‘rinishda ko‘rsatish" aria-pressed="' +
    state.relief +
    '">' +
    icon("Layers", 16) +
    ' 3D</button></div><div class="mapbox' +
    (state.relief ? " relief" : "") +
    '"><div class="map-surface">' +
    routeMap(trips, state.selected, state.zoom) +
    '</div><span class="maplabel">O‘ZBEKISTON · REYSLAR SXEMASI</span><div class="map-controls"><button data-action="zoom-in" aria-label="Xaritani yaqinlashtirish" ' +
    (state.zoom >= 2 ? "disabled" : "") +
    ">" +
    icon("Plus", 17) +
    '</button><button data-action="zoom-out" aria-label="Xaritani uzoqlashtirish" ' +
    (state.zoom <= 1 ? "disabled" : "") +
    ">" +
    icon("Minus", 17) +
    '</button></div><div class="map-legend"><i></i> Tanlangan reys</div></div><div class="map-foot">' +
    icon("CircleDot", 15) +
    " " +
    (focus
      ? esc(focus.origin) +
        " <span>—</span> " +
        esc(focus.destination) +
        '<strong class="map-route-code">' +
        code(focus.id) +
        "</strong>"
      : "Faol reys mavjud emas") +
    '</div></section><section class="panel active-panel"><div class="panel-title"><h2>' +
    icon("Activity", 19) +
    ' Faol reyslar</h2><span class="count">' +
    trips.length +
    '</span></div><div class="active-list">' +
    (trips.length
      ? trips
          .map(
            (t) =>
              '<button class="trip ' +
              (t.id === state.selected ? "chosen" : "") +
              '" data-trip="' +
              t.id +
              '" aria-pressed="' +
              (t.id === state.selected) +
              '"><span class="trip-top"><small>' +
              code(t.id) +
              "</small>" +
              badge(t.status) +
              "</span><b>" +
              esc(t.origin) +
              " " +
              icon("ArrowRight", 15) +
              " " +
              esc(t.destination) +
              '</b><span class="trip-detail">' +
              icon("Truck", 14) +
              " " +
              esc(t.plate) +
              " <i>·</i> " +
              tons(t.weight) +
              "</span></button>",
          )
          .join("")
      : empty(
          "Faol reys yo‘q",
          "Yukni yo‘lga chiqarsangiz, shu yerda ko‘rinadi.",
        )) +
    "</div>" +
    tripInspector(focus) +
    "</section></div>"
  );
}
function rows(items) {
  if (!items.length)
    return empty(
      "Yuklar topilmadi",
      state.query || state.filter !== "all"
        ? "Qidiruv yoki filtrni o‘zgartiring."
        : "Birinchi yukni qo‘shing.",
    );
  return (
    '<div class="table-scroll"><table><thead><tr><th>Yuk / raqam</th><th>Yo‘nalish</th><th>Og‘irligi</th><th>Holat</th><th><span class="sr">Batafsil</span></th></tr></thead><tbody>' +
    items
      .map(
        (t) =>
          '<tr><td><button class="cargo-link" data-detail="shipments:' +
          t.id +
          '"><span class="cargo-ico">' +
          icon("Box", 19) +
          "</span><span><b>" +
          esc(t.cargo) +
          "</b><small>" +
          code(t.id) +
          "</small></span></button></td><td>" +
          esc(t.origin) +
          ' <span class="inline-arrow">→</span> ' +
          esc(t.destination) +
          "</td><td>" +
          tons(t.weight) +
          "</td><td>" +
          badge(t.status) +
          '</td><td><button class="row-more" aria-label="' +
          code(t.id) +
          ' tafsilotlari" data-detail="shipments:' +
          t.id +
          '">' +
          icon("ChevronRight", 16) +
          "</button></td></tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function transportCards(items) {
  if (!items.length)
    return empty(
      "Transport topilmadi",
      "Filtrni o‘zgartiring yoki yangi transport qo‘shing.",
    );
  return (
    '<div class="fleet-grid">' +
    items
      .map(
        (v) =>
          '<button class="vehicle" data-detail="vehicles:' +
          v.id +
          '"><span class="vehicle-top"><span class="icon-tile mint">' +
          icon("Truck") +
          '</span><span class="badge ' +
          (v.busy ? "transit" : "delivered") +
          '"><i></i>' +
          (v.busy ? "Reysda" : "Bo‘sh") +
          "</span></span><b>" +
          esc(v.model) +
          '</b><span class="plate">' +
          esc(v.plate) +
          '</span><span class="vehicle-meta">' +
          icon("UserRound", 16) +
          esc(v.driver) +
          '</span><span class="vehicle-meta">' +
          icon("Weight", 16) +
          tons(v.capacity) +
          "</span></button>",
      )
      .join("") +
    "</div>"
  );
}
function filtered() {
  const raw = normalizeSearchApostrophes(state.query.trim()).toLocaleLowerCase(),
    list = fleet ? state.vehicles : state.trips;
  return list.filter((r) => {
    const status = fleet ? (r.busy ? "busy" : "free") : r.status;
    const searchable = fleet
      ? [r.model, r.driver, r.plate]
      : [r.cargo, r.origin, r.destination, r.driver, r.plate, code(r.id)];
    return (
      (state.filter === "all" || status === state.filter) &&
      normalizeSearchApostrophes(searchable.join(" ")).toLocaleLowerCase().includes(raw)
    );
  });
}
function filterPanel() {
  return (
    '<section class="panel directory"><div class="tools"><label class="search">' +
    icon("Search", 17) +
    '<input aria-label="Qidirish" placeholder="' +
    (fleet ? "Transport yoki haydovchi" : "Yuk yoki yo‘nalish") +
    ' bo‘yicha qidirish" value="' +
    esc(state.query) +
    '"></label><label class="filter">' +
    icon("SlidersHorizontal", 16) +
    '<select aria-label="Holat bo‘yicha filtr" id="filter"><option value="all">Barcha holatlar</option>' +
    Object.entries(filters)
      .map(
        ([v, label]) =>
          '<option value="' +
          v +
          '" ' +
          (state.filter === v ? "selected" : "") +
          ">" +
          label +
          "</option>",
      )
      .join("") +
    '</select></label></div><div id="results">' +
    (fleet ? transportCards(filtered()) : rows(filtered())) +
    "</div></section>"
  );
}
function render() {
  if (dashboard)
    content.innerHTML =
      operations() +
      mapPanel() +
      '<section class="panel"><div class="panel-title"><h2>' +
      icon("Package", 19) +
      ' So‘nggi yuklar</h2><a class="text-link" href="/yuklar">Barchasini ko‘rish</a></div>' +
      rows(state.trips.slice(0, 5)) +
      "</section>" +
      stats();
  else
    content.innerHTML = analytics
      ? renderAnalytics(state.trips, state.vehicles)
      : mapPage
        ? mapPanel()
        : filterPanel();
}
function open(kind, id, mode, status) {
  const record = (kind === "vehicles" ? state.vehicles : state.trips).find(
    (r) => r.id === id,
  );
  const ctx = {
    kind,
    record,
    state,
    notify,
    refresh,
    status,
    edit: () => open(kind, id, "edit"),
    complete: () => open(kind, id, "edit", "delivered"),
  };
  if (mode === "detail") openDetails(ctx);
  else openForm(ctx);
}
app.addEventListener("click", (e) => {
  const btn = e.target.closest("button,[data-action]");
  if (!btn) return;
  if (btn.dataset.plan) {
    open("shipments", Number(btn.dataset.plan), "edit", "transit");
    return;
  }
  if (btn.dataset.detail) {
    const [kind, id] = btn.dataset.detail.split(":");
    open(kind, +id, "detail");
    return;
  }
  if (btn.dataset.trip) {
    state.selected = Number(btn.dataset.trip);
    render();
    document
      .querySelector('[data-trip="' + state.selected + '"]')
      ?.focus({ preventScroll: true });
    return;
  }
  switch (btn.dataset.action) {
    case "theme": {
      toggleTheme();
      const control = document.querySelector("#theme-control");
      control.innerHTML = themeButton(icon);
      control.firstElementChild.focus();
      break;
    }
    case "export":
      if (state.trips.length) downloadShipments(state.trips);
      else notify("Eksport qilish uchun yuk yozuvi yo‘q.");
      break;
    case "menu":
      document
        .querySelector(".mobileMenu")
        .setAttribute(
          "aria-expanded",
          String(app.classList.toggle("nav-open")),
        );
      break;
    case "retry":
      refresh();
      break;
    case "new":
      open(fleet ? "vehicles" : "shipments", null, "edit");
      break;
    case "map-mode":
      state.relief = !state.relief;
      btn.setAttribute("aria-pressed", String(state.relief));
      document
        .querySelector(".mapbox")
        .classList.toggle("relief", state.relief);
      break;
    case "zoom-in":
      state.zoom = Math.min(2, state.zoom + 0.25);
      updateMapZoom("zoom-in", "zoom-out");
      break;
    case "zoom-out":
      state.zoom = Math.max(1, state.zoom - 0.25);
      updateMapZoom("zoom-out", "zoom-in");
      break;
  }
});
function updateMapZoom(action, fallback) {
  render();
  (
    document.querySelector(`[data-action="${action}"]:enabled`) ??
    document.querySelector(`[data-action="${fallback}"]`)
  )?.focus({ preventScroll: true });
}
app.addEventListener("input", (e) => {
  if (e.target.closest(".search")) state.query = e.target.value;
  else if (e.target.id === "filter") state.filter = e.target.value;
  else return;
  document.querySelector("#results").innerHTML = fleet
    ? transportCards(filtered())
    : rows(filtered());
});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  document.querySelector("#theme-control").innerHTML = themeButton(icon);
});
if (atHome) loadHomeTrips();
else refresh();
