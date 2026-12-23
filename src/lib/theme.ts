export type Theme = "light" | "dark";

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function setDocumentTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  window.dispatchEvent(new CustomEvent("peterprum-theme", { detail: theme }));
}

export function applyTheme(theme: Theme) {
  try { localStorage.setItem("peterprum-theme", theme); } catch { /* Storage may be unavailable. */ }
  setDocumentTheme(theme);
}
