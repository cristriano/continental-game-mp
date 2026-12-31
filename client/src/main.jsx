import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";
import { socket } from "./socket";

// Fase 7 — modo "browser-chrome": em browser mobile (NÃO PWA standalone) a
// página pode ser scrollável em landscape para o Safari/Chrome recolherem as
// barras ao arrastar (estilo Torofun). No iOS/iPadOS não existe API de
// fullscreen; este é o mecanismo disponível. Na PWA standalone não há barras
// do browser a recolher, por isso o modo não se aplica.
const standalone = (typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
if (!standalone) document.documentElement.classList.add("browser-chrome");

// No iOS/iPadOS standalone, o WebKit pode manter o layout e as media queries
// com a geometria da orientação anterior depois de rodar o dispositivo.
// Recarregar quando a rotação assenta força uma avaliação limpa; a sessão é
// recuperada pelo reconnect_room com as credenciais guardadas em storage.
// O disconnect explícito dá ao servidor tempo para libertar o socket antigo;
// sem ele, o reconnect poderia chegar primeiro e ser rejeitado como outro
// separador. Não aplicar no browser mobile: um reload aqui interromperia o
// scroll que recolhe as barras do Safari/Chrome.
const ios = /iPad|iPhone|iPod/.test(window.navigator.userAgent) ||
  (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
if (standalone && ios) {
  let rotationReloadTimer = 0;
  const reloadAfterRotation = () => {
    socket.disconnect();
    window.clearTimeout(rotationReloadTimer);
    rotationReloadTimer = window.setTimeout(() => window.location.reload(), 400);
  };
  window.addEventListener("orientationchange", reloadAfterRotation);
}

// E12: shared production ErrorBoundary — a render crash shows a fallback with
// a reload action instead of a blank screen.
createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

// PWA: register the service worker only in production builds (never in dev,
// so local Vite work is never affected by caching).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
