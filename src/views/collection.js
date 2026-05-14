// Collection screen.

import { getAlbum, getCollection, getQty, increment, decrement, subscribe, replaceFromBytes, toBytes } from "../state.js";
import { isFirstRunDismissed, dismissFirstRun } from "../storage.js";
import { createRow } from "../ui/row.js";
import { encode, decode, isCodecAvailable } from "../codec.js";
import { showConfirm } from "./confirm.js";

const FILTERS = [
  { key: "all", label: "Todas" },
  { key: "owned", label: "Possuo" },
  { key: "missing", label: "Faltam" },
  { key: "repeated", label: "Repetidas" },
];

export function render({ mount }) {
  const album = getAlbum();
  const screen = document.createElement("div");
  screen.className = "screen";

  let filter = "all";
  let query = "";

  // First-run banner
  if (!isFirstRunDismissed()) {
    const banner = document.createElement("div");
    banner.className = "banner";
    banner.innerHTML = `<span>Toque <strong>+</strong> nas figurinhas que você tem. Use <strong>Trocar</strong> para combinar com amigos.</span>`;
    const close = document.createElement("button");
    close.className = "banner__close";
    close.setAttribute("aria-label", "Fechar aviso");
    close.textContent = "×";
    close.addEventListener("click", () => { dismissFirstRun(); banner.remove(); });
    banner.appendChild(close);
    screen.appendChild(banner);
  }

  // Search
  const search = document.createElement("input");
  search.type = "search";
  search.className = "search";
  search.placeholder = "Buscar por código ou nome…";
  search.setAttribute("aria-label", "Buscar");
  search.addEventListener("input", () => { query = search.value.trim().toLowerCase(); rerenderList(); rerenderCounts(); });
  screen.appendChild(search);

  // Filter chips
  const chips = document.createElement("div");
  chips.className = "chips";
  chips.setAttribute("role", "tablist");
  const chipEls = {};
  for (const f of FILTERS) {
    const b = document.createElement("button");
    b.className = "chip" + (f.key === filter ? " chip--active" : "");
    b.textContent = f.label;
    b.setAttribute("role", "tab");
    b.addEventListener("click", () => {
      filter = f.key;
      for (const k of Object.keys(chipEls)) chipEls[k].classList.toggle("chip--active", k === filter);
      rerenderList(); rerenderCounts();
    });
    chipEls[f.key] = b;
    chips.appendChild(b);
  }
  screen.appendChild(chips);

  // Counts
  const counts = document.createElement("div");
  counts.className = "counts";
  screen.appendChild(counts);

  // List container
  const list = document.createElement("div");
  list.className = "list";
  screen.appendChild(list);

  // Empty state element (built per-render)
  function rerenderCounts() {
    const cards = album.cards;
    const total = cards.length;
    let owned = 0, missing = 0, repeated = 0, dupes = 0;
    for (const c of cards) {
      const q = getQty(c.id);
      if (q === 0) missing++;
      else { owned++; if (q > 1) { repeated++; dupes += (q - 1); } }
    }
    counts.innerHTML = `<strong>${owned}</strong>/${total} possuídas · <strong>${missing}</strong> faltam · <strong>${repeated}</strong> repetidas (${dupes} extras)`;
  }

  function matchesFilter(card, q) {
    if (filter === "owned" && q === 0) return false;
    if (filter === "missing" && q !== 0) return false;
    if (filter === "repeated" && q < 2) return false;
    return true;
  }

  function matchesSearch(card) {
    if (!query) return true;
    return card.code.toLowerCase().includes(query) || card.name.toLowerCase().includes(query);
  }

  function rerenderList() {
    list.innerHTML = "";
    const cards = album.cards;
    let shown = 0;
    for (const c of cards) {
      const q = getQty(c.id);
      if (!matchesFilter(c, q)) continue;
      if (!matchesSearch(c)) continue;
      shown++;
      const row = createRow(c, {
        qty: q,
        mode: "edit",
        onInc: (id) => { increment(id); },
        onDec: (id) => { decrement(id); },
      });
      list.appendChild(row);
    }
    if (shown === 0) {
      const empty = document.createElement("div");
      empty.className = "empty";
      if (query) empty.textContent = `Nenhum resultado para "${search.value}"`;
      else if (filter === "owned") empty.textContent = "Nenhuma figurinha possuída ainda. Toque + nas que você tem.";
      else if (filter === "missing") empty.textContent = "Coleção completa! Nenhuma figurinha faltando. 🎉";
      else if (filter === "repeated") empty.textContent = "Nenhuma figurinha repetida.";
      else empty.textContent = "Nenhuma figurinha.";
      list.appendChild(empty);
    }
  }

  // Update a single row in place (faster than full rerender on +/-)
  let pendingUpdate = false;
  function updateRowInPlace(cardId) {
    const node = list.querySelector(`.row[data-card-id="${cardId}"]`);
    if (!node) return false;
    const card = album.cards[cardId - 1];
    const q = getQty(cardId);
    // If filter would now exclude it, do a full rerender
    if (!matchesFilter(card, q)) return false;
    const fresh = createRow(card, {
      qty: q,
      mode: "edit",
      onInc: increment,
      onDec: decrement,
    });
    node.replaceWith(fresh);
    return true;
  }

  // Subscribe with smart partial update
  let lastChangedId = null;
  const origInc = increment;
  // We can't intercept; use subscribe and schedule full rerender if needed.
  // For simplicity: full rerender on subscribe. 50 cards is trivial; for 630 it's still <50ms.
  const unsub = subscribe(() => {
    rerenderList();
    rerenderCounts();
  });

  // Import / Export section
  const section = document.createElement("div");
  section.className = "section";
  section.innerHTML = `
    <h2 class="section__title">Backup / Migração</h2>
    <p class="section__hint">Exporte sua coleção como uma string para fazer backup ou transferir para outro dispositivo. Importar substitui sua coleção atual.</p>
  `;

  if (!isCodecAvailable()) {
    const err = document.createElement("div");
    err.className = "error";
    err.textContent = "Atualize seu navegador para usar exportação/importação (CompressionStream não disponível).";
    section.appendChild(err);
  } else {
    const exportTa = document.createElement("textarea");
    exportTa.className = "io";
    exportTa.readOnly = true;
    exportTa.placeholder = "Toque em 'Exportar' para gerar a string…";
    exportTa.setAttribute("aria-label", "String exportada");
    section.appendChild(exportTa);

    const exportBtns = document.createElement("div");
    exportBtns.className = "btn-row";
    const exportBtn = document.createElement("button");
    exportBtn.className = "btn btn--secondary";
    exportBtn.textContent = "Exportar";
    exportBtn.addEventListener("click", async () => {
      try {
        const s = await encode(toBytes());
        exportTa.value = s;
        exportTa.select();
      } catch (e) {
        exportTa.value = "Erro: " + e.message;
      }
    });
    const copyBtn = document.createElement("button");
    copyBtn.className = "btn btn--secondary";
    copyBtn.textContent = "Copiar";
    copyBtn.addEventListener("click", async () => {
      if (!exportTa.value) return;
      try {
        await navigator.clipboard.writeText(exportTa.value);
        copyBtn.textContent = "Copiado!";
        setTimeout(() => (copyBtn.textContent = "Copiar"), 1500);
      } catch {
        exportTa.select();
      }
    });
    exportBtns.append(exportBtn, copyBtn);
    section.appendChild(exportBtns);

    const importLabel = document.createElement("p");
    importLabel.className = "section__hint";
    importLabel.style.marginTop = "16px";
    importLabel.textContent = "Cole uma string exportada para substituir sua coleção:";
    section.appendChild(importLabel);

    const importTa = document.createElement("textarea");
    importTa.className = "io";
    importTa.placeholder = "Cole a string aqui…";
    importTa.setAttribute("aria-label", "String para importar");
    section.appendChild(importTa);

    const importBtn = document.createElement("button");
    importBtn.className = "btn btn--danger";
    importBtn.style.marginTop = "8px";
    importBtn.textContent = "Substituir coleção";
    importBtn.addEventListener("click", async () => {
      const v = importTa.value.trim();
      if (!v) return;
      const ok = await showConfirm({
        title: "Substituir coleção?",
        body: "Sua coleção atual será apagada e substituída pelos dados importados. Esta ação não pode ser desfeita.",
        confirmLabel: "Substituir",
        danger: true,
      });
      if (!ok) return;
      try {
        const bytes = await decode(v);
        replaceFromBytes(bytes);
        importTa.value = "";
        importBtn.textContent = "Importado!";
        setTimeout(() => (importBtn.textContent = "Substituir coleção"), 1500);
      } catch (e) {
        const err = document.createElement("div");
        err.className = "error";
        err.textContent = "Falha ao importar: string inválida.";
        section.appendChild(err);
        setTimeout(() => err.remove(), 4000);
      }
    });
    section.appendChild(importBtn);
  }
  screen.appendChild(section);

  mount.appendChild(screen);
  rerenderList();
  rerenderCounts();

  return () => { unsub(); };
}
