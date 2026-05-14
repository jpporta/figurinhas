// Hash router. Routes registered with patterns; on hashchange resolves and renders.
// Hash format: #/path?key=val&key=val

const routes = [];
let mountEl = null;
let currentCleanup = null;

export function registerRoute(pattern, handler) {
  routes.push({ pattern, handler });
}

export function init(el) {
  mountEl = el;
  window.addEventListener("hashchange", resolve);
  resolve();
}

export function navigate(path) {
  if (location.hash === "#" + path) resolve();
  else location.hash = path;
}

function parseHash() {
  const raw = location.hash.startsWith("#") ? location.hash.slice(1) : "";
  const [pathPart, queryPart] = raw.split("?");
  const path = pathPart || "/collection";
  const params = {};
  if (queryPart) {
    for (const kv of queryPart.split("&")) {
      const [k, v = ""] = kv.split("=");
      if (k) params[decodeURIComponent(k)] = decodeURIComponent(v);
    }
  }
  return { path, params };
}

function resolve() {
  const { path, params } = parseHash();
  if (currentCleanup) { try { currentCleanup(); } catch {} currentCleanup = null; }
  for (const r of routes) {
    if (r.pattern === path) {
      mountEl.innerHTML = "";
      const ret = r.handler({ params, mount: mountEl });
      if (typeof ret === "function") currentCleanup = ret;
      window.scrollTo(0, 0);
      return;
    }
  }
  // Default
  navigate("/collection");
}

export function currentParams() { return parseHash().params; }
export function currentPath() { return parseHash().path; }
