const storageKey = "logistics-theme";
let preference;
try {
  preference = localStorage.getItem(storageKey);
} catch {
  // A browser can block persistent storage.
}
const system = matchMedia("(prefers-color-scheme: dark)");
const root = document.documentElement;
function applyTheme() {
  root.dataset.theme = preference || (system.matches ? "dark" : "light");
}
applyTheme();
system.addEventListener("change", applyTheme);

export function themeButton(icon) {
  const dark = root.dataset.theme === "dark";
  const text = dark ? "Yorug‘i" : "Qorong‘i";
  const label = dark ? "Yorug‘i rejimga o‘tish" : "Qorong‘i rejimga o‘tish";
  return `<button class="theme-button" type="button" data-action="theme" aria-label="${label}" title="${label}">${icon(dark ? "Sun" : "Moon", 18)}<span>${text}</span></button>`;
}

export function toggleTheme() {
  preference = root.dataset.theme === "dark" ? "light" : "dark";
  try {
    localStorage.setItem(storageKey, preference);
  } catch {
    // The selected theme still applies to this page.
  }
  applyTheme();
}
