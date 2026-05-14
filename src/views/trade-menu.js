// Trade menu: choose Send or Receive.

import { navigate } from "../router.js";

export function render({ mount }) {
  const screen = document.createElement("div");
  screen.className = "screen trade-menu";

  const sendBtn = document.createElement("button");
  sendBtn.className = "btn btn--big btn--block";
  sendBtn.textContent = "Enviar Lista (minhas faltantes)";
  sendBtn.addEventListener("click", () => navigate("/trade/send"));

  const recvBtn = document.createElement("button");
  recvBtn.className = "btn btn--secondary btn--big btn--block";
  recvBtn.textContent = "Receber Lista (cole um link)";
  recvBtn.addEventListener("click", () => {
    const v = prompt("Cole o link recebido:");
    if (!v) return;
    const hashIdx = v.indexOf("#");
    if (hashIdx >= 0) {
      // Extract hash and use it
      location.hash = v.slice(hashIdx + 1);
    } else {
      // Maybe just the d= payload
      const m = v.match(/d=([A-Za-z0-9_-]+)/);
      if (m) navigate("/trade/receive?d=" + m[1]);
      else alert("Link inválido");
    }
  });

  const hint = document.createElement("p");
  hint.className = "section__hint";
  hint.style.textAlign = "center";
  hint.style.marginTop = "16px";
  hint.textContent = "Para receber uma lista, normalmente você abre o link enviado pelo amigo diretamente.";

  screen.append(sendBtn, recvBtn, hint);
  mount.appendChild(screen);
}
