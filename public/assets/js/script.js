const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
const supportsDarkMode = CSS.supports("backdrop-filter: invert(1)") ||
    CSS.supports("-webkit-backdrop-filter: invert(1)");
const themeColor = document.querySelector("meta[name=theme-color]");

function setDarkMode(enabled) {
    document.body.classList.toggle("dark-mode", enabled);
    themeColor.content = enabled ? "#000000" : "#ffffff";
    const button = document.getElementById("dark-mode-btn");
    if (button) button.textContent = enabled ? "dark mode: on" : "dark mode: off";
}

function changeMode(event) {
    event.stopPropagation(); // Keep the navigation open while switching themes.
    const enabled = !document.body.classList.contains("dark-mode");
    setDarkMode(enabled);
    try {
        localStorage.setItem("dark-mode", enabled ? "1" : "0");
    } catch {
        // The toggle still works when the browser disables storage.
    }
}

let startDark = systemDark.matches;
let firstPage = false;
try {
    const saved = localStorage.getItem("dark-mode");
    if (saved !== null) startDark = saved === "1";
    firstPage = !sessionStorage.getItem("theme-initialized");
    sessionStorage.setItem("theme-initialized", "1");
} catch {
    firstPage = false;
}

// On subsequent pages the overlay starts in its final position.
if (supportsDarkMode && !firstPage) setDarkMode(startDark);

window.addEventListener("DOMContentLoaded", () => {
    const button = document.getElementById("dark-mode-btn");
    if (supportsDarkMode) {
        if (firstPage && startDark) {
            // Establish the starting position for the one entrance wipe per tab.
            document.getElementById("dark-mode").getBoundingClientRect();
        }
        setDarkMode(startDark);
        button.addEventListener("click", changeMode);
        const followSystem = event => setDarkMode(event.matches);
        if (systemDark.addEventListener) systemDark.addEventListener("change", followSystem);
        else systemDark.addListener(followSystem);
    } else {
        button.hidden = true;
    }

    const menu = document.getElementById("menu-btn");
    menu.addEventListener("keyup", event => {
        if (event.key === "Enter") menu.click();
    });
});
