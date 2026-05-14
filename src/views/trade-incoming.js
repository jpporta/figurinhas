// Incoming: open response link, see what someone is sending you, add to collection.

import { getAlbum, addFromBytes } from "../state.js";
import { decode, isCodecAvailable } from "../codec.js";
import { renderTopBar } from "../ui/nav.js";
import { createRow } from "../ui/row.js";
import { navigate } from "../router.js";

export function render({ params, mount }) {
  mount.appendChild(renderTopBar("Figurinhas Recebidas", "/collection"));
  const screen = document.createElement("div");
  screen.className = "screen screen--no-nav";
  mount.appendChild(screen);

  if (!isCodecAvailable()) {
    const err = document.createElement("div");
    err.className = "error";
    err.textContent = "Atualize seu navegador para usar esta funcionalidade.";
    screen.appendChild(err);
    return;
  }

  const d = params.d;
  if (!d) {
    const err = document.createElement("div");
    err.className = "error";
    err.textContent = "Link inválido: faltam dados.";
    screen.appendChild(err);
    return;
  }

  const album = getAlbum();

  decode(d).then((bytes) => {
    const incoming = [];
    let total = 0, special = 0;
    for (let i = 0; i < album.cards.length; i++) {
      const q = bytes[i] || 0;
      if (q > 0) {
        incoming.push({ card: album.cards[i], qty: q });
        total += q;
        if (album.cards[i].special) special += q;
      }
    }
    const common = total - special;

    if (incoming.length === 0) {
      const c = document.createElement("div");
      c.className = "celebrate";
      c.innerHTML = `<div class="celebrate__emoji">📭</div><div class="celebrate__msg">Nada para receber</div>`;
      screen.appendChild(c);
      return;
    }

    const summary = document.createElement("div");
    summary.className = "summary";
    summary.innerHTML = `<div class="summary__row"><span class="summary__big">${total} figurinha(s)</span><span>${special} especiais · ${common} comuns</span></div>`;
    screen.appendChild(summary);

    const list = document.createElement("div");
    list.style.padding = "8px 0";
    for (const { card, qty } of incoming) {
      list.appendChild(createRow(card, { mode: "view", badgeQty: qty }));
    }
    screen.appendChild(list);

    const actionbar = document.createElement("div");
    actionbar.className = "actionbar";
    const addBtn = document.createElement("button");
    addBtn.className = "btn btn--block btn--big";
    addBtn.textContent = "Adicionar à minha coleção";
    addBtn.addEventListener("click", () => {
      addFromBytes(bytes);
      addBtn.disabled = true;
      addBtn.textContent = "Adicionadas! ✓";
      setTimeout(() => navigate("/collection"), 800);
    });
    actionbar.appendChild(addBtn);
    screen.appendChild(actionbar);
  }).catch((e) => {
    const err = document.createElement("div");
    err.className = "error";
    err.textContent = "Link inválido ou corrompido: " + e.message;
    screen.appendChild(err);
  });
}
