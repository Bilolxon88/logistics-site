export function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
export const icon = (name, size = 20) =>
  '<svg aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg#' +
  name +
  '"/></svg>';
export const code = (id) => "YK-" + String(id).padStart(4, "0");
export const tons = (kg) =>
  new Intl.NumberFormat("uz-UZ", { maximumFractionDigits: 3 }).format(
    kg / 1000,
  ) + " t";
export async function api(path, method = "GET", body) {
  const response = await fetch("/api/" + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "So‘rov bajarilmadi.");
  return result;
}
export function empty(title, help) {
  return (
    '<div class="empty">' +
    icon("Inbox", 30) +
    "<strong>" +
    title +
    "</strong><span>" +
    help +
    "</span></div>"
  );
}
