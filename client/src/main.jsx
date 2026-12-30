import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";

// Fase 7 — modo "browser-chrome": em browser mobile (NÃO PWA standalone) a
// página pode ser scrollável em landscape para o Safari/Chrome recolherem as
// barras ao arrastar (estilo Torofun). No iOS/iPadOS não existe API de
// fullscreen; este é o mecanismo disponível. Na PWA standalone não há barras
// do browser a recolher, por isso o modo não se aplica.
const standalone = (typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
if (!standalone) document.documentElement.classList.add("browser-chrome");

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
