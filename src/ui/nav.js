// Bottom nav and top back-bar.

import { navigate, currentPath } from "../router.js";
import { getTheme, setTheme } from "../storage.js";

const ROOT_ROUTES = ["/collection", "/trocar"];
export function isRootRoute(path) { return ROOT_ROUTES.includes(path); }

export function renderBottomNav() {
  const path = currentPath();
  if (!isRootRoute(path)) return null;

  const nav = document.createElement("nav");
  nav.className = "bottomnav";
  nav.setAttribute("aria-label", "Navegação");

  const tabs = [
    { path: "/collection", label: "Coleção", icon: "📚" },
    { path: "/trocar", label: "Trocar", icon: "🔁" },
  ];
  for (const t of tabs) {
    const b = document.createElement("button");
    b.className = "bottomnav__btn" + (path === t.path ? " bottomnav__btn--active" : "");
    b.setAttribute("aria-label", t.label);
    b.innerHTML = `<span class="bottomnav__icon" aria-hidden="true">${t.icon}</span><span>${t.label}</span>`;
    b.addEventListener("click", () => navigate(t.path));
    nav.appendChild(b);
  }

  // Theme toggle
  const themeBtn = document.createElement("button");
  themeBtn.className = "bottomnav__theme";
  themeBtn.setAttribute("aria-label", "Alternar tema");
  const themes = ["auto", "light", "dark"];
  const icons = { auto: "🌗", light: "☀️", dark: "🌙" };
  const refreshIcon = () => { themeBtn.textContent = icons[getTheme()]; };
  refreshIcon();
  themeBtn.addEventListener("click", () => {
    const cur = getTheme();
    const next = themes[(themes.indexOf(cur) + 1) % themes.length];
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    refreshIcon();
  });
  nav.appendChild(themeBtn);

  return nav;
}

export function renderTopBar(title, backTo = "/trocar") {
  const bar = document.createElement("div");
  bar.className = "topbar";
  const back = document.createElement("button");
  back.className = "topbar__back";
  back.setAttribute("aria-label", "Voltar");
  back.textContent = "←";
  back.addEventListener("click", () => navigate(backTo));
  const t = document.createElement("div");
  t.className = "topbar__title";
  t.textContent = title;
  bar.append(back, t);
  return bar;
}
