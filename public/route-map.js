// Schematic city positions. The map works offline and displays dispatch records, not GPS.
const places = {
  Buxoro: [79, 200],
  Navoiy: [204, 141],
  Samarqand: [346, 191],
  Qarshi: [224, 270],
  Jizzax: [447, 126],
  Guliston: [542, 112],
  Toshkent: [612, 52],
};
const roads = [
  [
    [-20, 230],
    [79, 200],
    [126, 181],
    [158, 152],
    [204, 141],
    [240, 148],
    [284, 177],
    [346, 191],
    [380, 176],
    [405, 158],
    [447, 126],
    [483, 129],
    [509, 121],
    [542, 112],
    [559, 90],
    [587, 86],
    [612, 52],
    [659, 33],
    [745, 25],
  ],
  [
    [10, 300],
    [79, 200],
    [115, 221],
    [168, 238],
    [224, 270],
    [283, 253],
    [312, 226],
    [346, 191],
  ],
  [
    [204, 141],
    [222, 110],
    [266, 98],
    [321, 88],
    [372, 84],
    [407, 103],
    [447, 126],
  ],
  [
    [346, 191],
    [397, 204],
    [450, 220],
    [491, 192],
    [516, 170],
    [542, 112],
  ],
  [
    [430, -20],
    [447, 18],
    [489, 40],
    [535, 61],
    [574, 57],
    [612, 52],
    [660, 75],
    [714, 77],
  ],
  [
    [224, 270],
    [250, 305],
    [280, 334],
  ],
  [
    [79, 200],
    [52, 160],
    [65, 104],
    [99, 82],
    [133, 30],
  ],
  [
    [447, 126],
    [455, 84],
    [483, 61],
    [489, 40],
  ],
  [
    [542, 112],
    [589, 122],
    [621, 117],
    [669, 141],
    [735, 138],
  ],
];
function terrain() {
  const altitude = (x, y) =>
    Math.sin(x * 0.012 + y * 0.018) * 0.68 +
    Math.cos(x * 0.024 - y * 0.014) * 0.46 +
    Math.sin(x * 0.036 + y * 0.031) * 0.2 +
    Math.sin(y * 0.047 - x * 0.013) * 0.14 +
    0.52 * Math.cos(x * 0.008 + y * 0.024);
  const segments = [];
  for (let a = -1.8; a < 2; a += 0.105) {
    let d = "";
    for (let y = 0; y < 320; y += 7)
      for (let x = 0; x < 740; x += 7) {
        const edges = [
            [x, y],
            [x + 7, y],
            [x + 7, y + 7],
            [x, y + 7],
          ],
          hits = [];
        for (let i = 0; i < 4; i++) {
          const [x0, y0] = edges[i],
            [x1, y1] = edges[(i + 1) % 4],
            v0 = altitude(x0, y0),
            v1 = altitude(x1, y1);
          if (v0 < a !== v1 < a) {
            const t = (a - v0) / (v1 - v0);
            hits.push([
              (x0 + (x1 - x0) * t).toFixed(1),
              (y0 + (y1 - y0) * t).toFixed(1),
            ]);
          }
        }
        for (let i = 0; i + 1 < hits.length; i += 2)
          d += "M" + hits[i].join(" ") + "L" + hits[i + 1].join(" ");
      }
    segments.push('<path d="' + d + '"/>');
  }
  return segments.join("");
}
let contourArt;
function arc(trip) {
  const [x, y] = places[trip.origin],
    [u, v] = places[trip.destination];
  return (
    "M" +
    x +
    " " +
    y +
    " C" +
    (x + (u - x) * 0.23) +
    " " +
    (y - 30) +
    " " +
    (x + (u - x) * 0.74) +
    " " +
    (v + 25) +
    " " +
    u +
    " " +
    v
  );
}
export function routeMap(trips, selected, zoom = 1) {
  contourArt ??= terrain();
  const paths = trips.filter((t) => places[t.origin] && places[t.destination]);
  const focus = paths.find((t) => t.id === selected);
  const center = focus ? routeCenter(focus) : [370, 155];
  const width = 740 / zoom,
    height = 318 / zoom;
  const x = Math.max(0, Math.min(740 - width, center[0] - width / 2)),
    y = Math.max(0, Math.min(318 - height, center[1] - height / 2));
  const points = new Set(paths.flatMap((t) => [t.origin, t.destination]));
  return (
    '<svg class="route-art" viewBox="' +
    [x, y, width, height].join(" ") +
    '" role="img" aria-label="O‘zbekiston shaharlari orasidagi reyslar sxemasi" preserveAspectRatio="xMidYMid meet"><defs><pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="#6a9c8d" stroke-width=".5" opacity=".22"/></pattern><radialGradient id="land"><stop stop-color="#1e4b40"/><stop offset="1" stop-color="#122f2c"/></radialGradient></defs><rect width="740" height="318" fill="url(#land)"/><rect width="740" height="318" fill="url(#grid)"/><g stroke="#83b398" opacity=".21" fill="none" stroke-width=".7">' +
    contourArt +
    '</g><g fill="none" stroke-linejoin="round" stroke="#8bad9e" opacity=".35" stroke-width="1.3">' +
    roads
      .map(
        (r) =>
          '<polyline points="' + r.map((p) => p.join(",")).join(" ") + '"/>',
      )
      .join("") +
    '</g><path d="M120 -10Q155 25 209 32T310 65Q344 79 397 52T470 33Q543 43 608 4" stroke="#5b9a92" stroke-width="3" opacity=".34" fill="none"/><g font-family="Arial,sans-serif" fill="#95b2a7" font-size="9" letter-spacing="3" opacity=".65"><text x="265" y="34">QIZILQUM</text><text x="465" y="248">TURKISTON TIZMASI</text></g>' +
    paths
      .map(
        (t) =>
          '<path d="' +
          arc(t) +
          '" fill="none" stroke="' +
          (t.id === selected ? "#ffd176" : "#70cda8") +
          '" stroke-width="' +
          (t.id === selected ? 4 : 2.8) +
          '" stroke-linecap="round" ' +
          (t.id === selected
            ? 'class="picked-route" pathLength="1"'
            : 'stroke-dasharray="6 4"') +
          "/>",
      )
      .join("") +
    Object.entries(places)
      .map(
        ([name, [cx, cy]]) =>
          '<g transform="translate(' +
          cx +
          " " +
          cy +
          ')">' +
          (points.has(name)
            ? '<circle r="9" fill="#c0fc7e" opacity=".17"/><circle r="4.3" stroke="#d4f5aa" stroke-width="2" fill="#284f40"/>'
            : '<circle r="2.5" fill="#88a89b"/>') +
          '<text x="0" y="' +
          (name === "Toshkent" ? -13 : 20) +
          '" class="map-city" text-anchor="middle" font-weight="600" font-size="14" font-family="Arial,sans-serif" fill="' +
          (points.has(name) ? "#f5f9e9" : "#a1b8ad") +
          '" stroke="#173930" stroke-width="4" paint-order="stroke">' +
          name +
          "</text></g>",
      )
      .join("") +
    (focus ? truckMarker(focus) : "") +
    "</svg>"
  );
}
function routeCenter(t) {
  const [x, y] = places[t.origin],
    [u, v] = places[t.destination];
  return [x + (u - x) * 0.489, (y + v) / 2 - 1.875];
}
function truckMarker(t) {
  const [midX, midY] = routeCenter(t);
  return (
    '<g transform="translate(' +
    midX +
    " " +
    midY +
    ')"><circle r="23" fill="#ffd176" opacity=".17"/><rect x="-14" y="-14" width="28" height="28" rx="8" fill="#ffd176"/><svg x="-9" y="-9" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#402f13" stroke-width="2"><use href="/icons.svg#Truck"/></svg></g>'
  );
}
