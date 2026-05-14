// Send list: encode my missing cards into a shareable URL.

import { getAlbum, missingBytes } from "../state.js";
import { encode, isCodecAvailable } from "../codec.js";
import { renderTopBar } from "../ui/nav.js";

export function render({ mount }) {
  mount.appendChild(renderTopBar("Enviar Lista", "/trocar"));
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

  const album = getAlbum();
  const bytes = missingBytes();

  // Counts of missing
  let total = 0, special = 0;
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] > 0) {
      total++;
      if (album.cards[i].special) special++;
    }
  }
  const common = total - special;

  if (total === 0) {
    const c = document.createElement("div");
    c.className = "celebrate";
    c.innerHTML = `<div class="celebrate__emoji">🎉</div><div class="celebrate__msg">Coleção completa!</div><p class="section__hint">Você não tem figurinhas faltando para trocar.</p>`;
    screen.appendChild(c);
    return;
  }

  const summary = document.createElement("div");
  summary.className = "summary";
  summary.style.position = "static";
  summary.innerHTML = `<div class="summary__row"><span class="summary__big">${total} faltantes</span><span>${special} especiais · ${common} comuns</span></div>`;
  screen.appendChild(summary);

  const ta = document.createElement("textarea");
  ta.className = "io";
  ta.readOnly = true;
  ta.style.marginTop = "12px";
  screen.appendChild(ta);

  const btnRow = document.createElement("div");
  btnRow.className = "btn-row";
  const copyBtn = document.createElement("button");
  copyBtn.className = "btn btn--secondary";
  copyBtn.textContent = "Copiar link";
  copyBtn.disabled = true;
  const shareBtn = document.createElement("button");
  shareBtn.className = "btn";
  shareBtn.textContent = "Compartilhar";
  shareBtn.disabled = true;
  btnRow.append(copyBtn, shareBtn);
  screen.appendChild(btnRow);

  const hint = document.createElement("p");
  hint.className = "section__hint";
  hint.style.marginTop = "12px";
  hint.textContent = "Envie este link para um amigo. Ele verá as figurinhas que ele tem repetidas e que você precisa.";
  screen.appendChild(hint);

  encode(bytes).then((s) => {
    const url = location.origin + location.pathname + "#/trade/receive?d=" + s;
    ta.value = url;
    copyBtn.disabled = false;
    shareBtn.disabled = false;
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(url);
        copyBtn.textContent = "Copiado!";
        setTimeout(() => (copyBtn.textContent = "Copiar link"), 1500);
      } catch {
        ta.select();
      }
    });
    shareBtn.addEventListener("click", async () => {
      if (navigator.share) {
        try { await navigator.share({ title: "Figurinhas que faltam", text: `Tenho ${total} figurinhas faltando. Confira:`, url }); } catch {}
      } else {
        try {
          await navigator.clipboard.writeText(url);
          shareBtn.textContent = "Link copiado!";
          setTimeout(() => (shareBtn.textContent = "Compartilhar"), 1500);
        } catch { ta.select(); }
      }
    });
  }).catch((e) => {
    const err = document.createElement("div");
    err.className = "error";
    err.textContent = "Erro ao gerar link: " + e.message;
    screen.appendChild(err);
  });
}
