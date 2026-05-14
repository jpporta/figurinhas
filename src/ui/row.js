// Single card row component.
// Modes: "edit" (Collection: +/-), "select" (Trade-receive: checkbox), "view" (Incoming: read-only).

export function createRow(card, opts) {
  const { qty = 0, mode = "view", onInc, onDec, onToggle, selected = false, badgeQty = null } = opts || {};

  const row = document.createElement("div");
  row.className = "row";
  if (mode === "edit") {
    if (qty === 0) row.classList.add("row--missing");
    else if (qty === 1) row.classList.add("row--owned");
    else row.classList.add("row--repeated");
  } else {
    row.classList.add("row--owned");
  }
  row.dataset.cardId = String(card.id);

  const code = document.createElement("span");
  code.className = "row__code";
  code.textContent = card.code;
  row.appendChild(code);

  if (card.special) {
    const star = document.createElement("span");
    star.className = "row__star";
    star.setAttribute("aria-label", "Especial");
    star.textContent = "★";
    row.appendChild(star);
  }

  const name = document.createElement("span");
  name.className = "row__name";
  name.textContent = card.name;
  row.appendChild(name);

  if (mode === "edit") {
    if (qty >= 2) {
      const pill = document.createElement("span");
      pill.className = "row__pill";
      pill.textContent = "×" + qty;
      row.appendChild(pill);
    }
    const ctrl = document.createElement("div");
    ctrl.className = "row__qty";
    const minus = document.createElement("button");
    minus.className = "row__btn";
    minus.setAttribute("aria-label", "Diminuir");
    minus.textContent = "−";
    minus.disabled = qty <= 0;
    minus.addEventListener("click", (e) => { e.stopPropagation(); onDec && onDec(card.id); });
    const num = document.createElement("span");
    num.className = "row__num";
    num.textContent = String(qty);
    const plus = document.createElement("button");
    plus.className = "row__btn";
    plus.setAttribute("aria-label", "Aumentar");
    plus.textContent = "+";
    plus.addEventListener("click", (e) => { e.stopPropagation(); onInc && onInc(card.id); });
    ctrl.append(minus, num, plus);
    row.appendChild(ctrl);
  } else if (mode === "select") {
    if (badgeQty != null && badgeQty > 1) {
      const pill = document.createElement("span");
      pill.className = "row__pill";
      pill.textContent = "×" + badgeQty;
      row.appendChild(pill);
    }
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.className = "row__check";
    cb.checked = selected;
    cb.setAttribute("aria-label", "Selecionar para troca");
    cb.addEventListener("change", () => onToggle && onToggle(card.id, cb.checked));
    row.appendChild(cb);
    // Tap row body toggles checkbox too
    row.addEventListener("click", (e) => {
      if (e.target === cb) return;
      cb.checked = !cb.checked;
      onToggle && onToggle(card.id, cb.checked);
    });
    row.style.cursor = "pointer";
  } else if (mode === "view") {
    if (badgeQty != null && badgeQty > 1) {
      const pill = document.createElement("span");
      pill.className = "row__pill";
      pill.textContent = "×" + badgeQty;
      row.appendChild(pill);
    }
  }

  return row;
}
