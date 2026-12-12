// Restore the saved palette before first paint on subsequent pages.
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const themeColor = document.querySelector("meta[name=theme-color]");
const root = document.documentElement;

function setDarkMode(enabled, animate = false) {
  const apply = () => {
    root.classList.toggle("dark-mode", enabled);
    themeColor.content = enabled ? "#151514" : "#f8f7f2";
    const button = document.getElementById("dark-mode-btn");
    if (button) {
      button.setAttribute("aria-checked", String(enabled));
      button.querySelector("span").textContent = enabled ? "On" : "Off";
    }
  };
  if (animate && !reducedMotion.matches && document.startViewTransition) {
    document.startViewTransition(apply);
  } else {
    apply();
  }
}

let saved = null;
let firstPage = false;
try {
  saved = localStorage.getItem("dark-mode");
  firstPage = !sessionStorage.getItem("theme-initialized");
  sessionStorage.setItem("theme-initialized", "1");
} catch {
  // Use the system palette when storage is unavailable.
}

const startDark = saved === null ? systemDark.matches : saved === "1";
const entrance = firstPage && startDark && !reducedMotion.matches && document.startViewTransition;
if (!entrance) setDarkMode(startDark);

document.addEventListener("DOMContentLoaded", () => {
  setDarkMode(startDark, entrance);
  document.getElementById("dark-mode-btn").addEventListener("click", () => {
    const enabled = !root.classList.contains("dark-mode");
    setDarkMode(enabled, true);
    saved = enabled ? "1" : "0";
    try {
      localStorage.setItem("dark-mode", saved);
    } catch {
      // The switch still works on this page.
    }
  });
  systemDark.addEventListener("change", event => {
    if (saved === null) setDarkMode(event.matches);
  });
});
