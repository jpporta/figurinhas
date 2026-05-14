// Simple confirm modal returning a Promise<boolean>.

export function showConfirm({ title, body, confirmLabel = "Confirmar", cancelLabel = "Cancelar", danger = false }) {
  return new Promise((resolve) => {
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    const modal = document.createElement("div");
    modal.className = "modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `
      <h3 class="modal__title"></h3>
      <p class="modal__body"></p>
      <div class="modal__actions">
        <button class="btn btn--secondary" data-act="cancel"></button>
        <button class="btn ${danger ? "btn--danger" : ""}" data-act="ok"></button>
      </div>
    `;
    modal.querySelector(".modal__title").textContent = title;
    modal.querySelector(".modal__body").textContent = body;
    modal.querySelector('[data-act="cancel"]').textContent = cancelLabel;
    modal.querySelector('[data-act="ok"]').textContent = confirmLabel;

    const close = (val) => {
      backdrop.remove();
      document.removeEventListener("keydown", onKey);
      resolve(val);
    };
    const onKey = (e) => {
      if (e.key === "Escape") close(false);
      if (e.key === "Enter") close(true);
    };
    document.addEventListener("keydown", onKey);
    modal.querySelector('[data-act="cancel"]').addEventListener("click", () => close(false));
    modal.querySelector('[data-act="ok"]').addEventListener("click", () => close(true));
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(false); });

    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);
    modal.querySelector('[data-act="ok"]').focus();
  });
}
