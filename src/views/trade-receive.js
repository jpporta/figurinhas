// Receive list: decode sender's missing list, cross-reference with my collection, let me select dupes to send.

import { getAlbum, getCollection, getQty, subtractFromBytes } from "../state.js";
import { decode, encode, isCodecAvailable } from "../codec.js";
import { renderTopBar } from "../ui/nav.js";
import { createRow } from "../ui/row.js";
import { showConfirm } from "./confirm.js";
import { navigate } from "../router.js";

export function render({ params, mount }) {
  mount.appendChild(renderTopBar("Receber Lista", "/trocar"));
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

  decode(d).then((senderMissing) => {
    // tradeable: card i where senderMissing[i] > 0 AND my qty >= 2
    const tradeable = [];
    for (let i = 0; i < album.cards.length; i++) {
      if ((senderMissing[i] || 0) > 0 && getQty(i + 1) >= 2) {
        tradeable.push(album.cards[i]);
      }
    }

    if (tradeable.length === 0) {
      const c = document.createElement("div");
      c.className = "celebrate";
      c.innerHTML = `<div class="celebrate__emoji">😕</div><div class="celebrate__msg">Nenhuma troca possível</div><p class="section__hint">Você não tem figurinhas repetidas que esse amigo precisa.</p>`;
      screen.appendChild(c);
      return;
    }

    // selected = all by default
    const selected = new Set(tradeable.map((c) => c.id));

    // Sticky summary
    const summary = document.createElement("div");
    summary.className = "summary";
    screen.appendChild(summary);

    function refreshSummary() {
      let total = 0, special = 0;
      for (const id of selected) {
        total++;
        if (album.cards[id - 1].special) special++;
      }
      const common = total - special;
      summary.innerHTML = `<div class="summary__row"><span class="summary__big">${total} selecionadas</span><span>${special} especiais · ${common} comuns</span></div><div class="summary__row" style="margin-top:4px;color:var(--text-dim)"><span>${tradeable.length} disponíveis</span><span><button class="chip" id="all">Todas</button> <button class="chip" id="none">Nenhuma</button></span></div>`;
      summary.querySelector("#all").addEventListener("click", () => { for (const c of tradeable) selected.add(c.id); rerenderList(); refreshSummary(); refreshConcluir(); });
      summary.querySelector("#none").addEventListener("click", () => { selected.clear(); rerenderList(); refreshSummary(); refreshConcluir(); });
    }

    const list = document.createElement("div");
    list.style.padding = "8px 0";
    screen.appendChild(list);

    function rerenderList() {
      list.innerHTML = "";
      for (const c of tradeable) {
        const row = createRow(c, {
          mode: "select",
          selected: selected.has(c.id),
          badgeQty: getQty(c.id),
          onToggle: (id, on) => {
            if (on) selected.add(id); else selected.delete(id);
            refreshSummary();
            refreshConcluir();
          },
        });
        list.appendChild(row);
      }
    }

    // Sticky concluir bar
    const actionbar = document.createElement("div");
    actionbar.className = "actionbar";
    const concluir = document.createElement("button");
    concluir.className = "btn btn--block btn--big";
    concluir.textContent = "Concluir Troca";
    actionbar.appendChild(concluir);
    screen.appendChild(actionbar);

    function refreshConcluir() { concluir.disabled = selected.size === 0; }

    concluir.addEventListener("click", async () => {
      if (selected.size === 0) return;
      const ok = await showConfirm({
        title: "Concluir troca?",
        body: `${selected.size} figurinha(s) serão removidas da sua coleção. Esta ação é definitiva (não há servidor — se precisar reverter, abra o link de resposta gerado).`,
        confirmLabel: "Concluir",
        danger: true,
      });
      if (!ok) return;

      // Build response bytes (1 per selected card)
      const respBytes = new Uint8Array(album.cards.length);
      for (const id of selected) respBytes[id - 1] = 1;

      // Mutate collection (subtract 1 each)
      subtractFromBytes(respBytes);

      // Encode + go to send-result-style screen inline
      try {
        const s = await encode(respBytes);
        const url = location.origin + location.pathname + "#/trade/incoming?d=" + s;
        showResultScreen(url, selected.size);
      } catch (e) {
        alert("Erro ao gerar link: " + e.message);
      }
    });

    function showResultScreen(url, count) {
      mount.innerHTML = "";
      mount.appendChild(renderTopBar("Troca Concluída", "/trocar"));
      const r = document.createElement("div");
      r.className = "screen screen--no-nav";

      const summary2 = document.createElement("div");
      summary2.className = "summary";
      summary2.style.position = "static";
      summary2.innerHTML = `<div class="summary__row"><span class="summary__big">✓ ${count} figurinha(s) enviadas</span></div>`;
      r.appendChild(summary2);

      const hint = document.createElement("p");
      hint.className = "section__hint";
      hint.style.marginTop = "12px";
      hint.textContent = "Envie este link de volta para o amigo. Ele abrirá e adicionará as figurinhas à coleção dele.";
      r.appendChild(hint);

      const ta = document.createElement("textarea");
      ta.className = "io";
      ta.readOnly = true;
      ta.value = url;
      r.appendChild(ta);

      const btns = document.createElement("div");
      btns.className = "btn-row";
      const copy = document.createElement("button");
      copy.className = "btn btn--secondary";
      copy.textContent = "Copiar link";
      copy.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(url); copy.textContent = "Copiado!"; setTimeout(() => copy.textContent = "Copiar link", 1500); }
        catch { ta.select(); }
      });
      const share = document.createElement("button");
      share.className = "btn";
      share.textContent = "Compartilhar";
      share.addEventListener("click", async () => {
        if (navigator.share) {
          try { await navigator.share({ title: "Troca de figurinhas", text: `Te enviei ${count} figurinha(s)!`, url }); } catch {}
        } else {
          try { await navigator.clipboard.writeText(url); share.textContent = "Link copiado!"; setTimeout(() => share.textContent = "Compartilhar", 1500); }
          catch { ta.select(); }
        }
      });
      btns.append(copy, share);
      r.appendChild(btns);

      const back = document.createElement("button");
      back.className = "btn btn--secondary btn--block";
      back.style.marginTop = "16px";
      back.textContent = "Voltar para Coleção";
      back.addEventListener("click", () => navigate("/collection"));
      r.appendChild(back);

      mount.appendChild(r);
    }

    rerenderList();
    refreshSummary();
    refreshConcluir();
  }).catch((e) => {
    const err = document.createElement("div");
    err.className = "error";
    err.textContent = "Link inválido ou corrompido: " + e.message;
    screen.appendChild(err);
  });
}
