// Entry point: load album, init theme, init router, render bottom nav.

import { setAlbum, getAlbum } from "./state.js";
import { init as initRouter, registerRoute, currentPath } from "./router.js";
import { getTheme } from "./storage.js";
import { renderBottomNav, isRootRoute } from "./ui/nav.js";

import * as collection from "./views/collection.js";
import * as tradeMenu from "./views/trade-menu.js";
import * as tradeSend from "./views/trade-send.js";
import * as tradeReceive from "./views/trade-receive.js";
import * as tradeIncoming from "./views/trade-incoming.js";

const ALBUM_VERSION = 1;

function applyInitialTheme() {
  document.documentElement.setAttribute("data-theme", getTheme());
}

async function loadAlbum() {
  const res = await fetch(`./album.json?v=${ALBUM_VERSION}`, { cache: "no-cache" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json();
  if (!data || !data.id || !Array.isArray(data.cards) || data.cards.length === 0) {
    throw new Error("Álbum malformado");
  }
  // Validate card shape minimally
  for (const c of data.cards) {
    if (typeof c.id !== "number" || typeof c.name !== "string" || typeof c.code !== "string") {
      throw new Error("Card inválido: " + JSON.stringify(c));
    }
  }
  return data;
}

function showFatalError(msg) {
  const app = document.getElementById("app");
  app.innerHTML = `<div class="screen"><div class="error">Falha ao carregar o álbum: ${msg}. Verifique o console.</div></div>`;
}

function wrapView(viewModule) {
  return (ctx) => {
    const cleanup = viewModule.render(ctx);
    // Render bottom nav for root routes (after view content so it overlays correctly via CSS).
    if (isRootRoute(currentPath())) {
      const nav = renderBottomNav();
      if (nav) ctx.mount.appendChild(nav);
    }
    return cleanup;
  };
}

async function main() {
  applyInitialTheme();
  try {
    const album = await loadAlbum();
    setAlbum(album);
  } catch (e) {
    console.error(e);
    showFatalError(e.message);
    return;
  }

  registerRoute("/collection", wrapView(collection));
  registerRoute("/trocar", wrapView(tradeMenu));
  registerRoute("/trade/send", wrapView(tradeSend));
  registerRoute("/trade/receive", wrapView(tradeReceive));
  registerRoute("/trade/incoming", wrapView(tradeIncoming));

  initRouter(document.getElementById("app"));
}

main();
