import React, { Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/global.css";

// The rebuilt visual style lives in ui/ + styles/{theme,ui,table}.css.
// It is loaded LAZILY and only for ?preview, so the live game keeps its
// current styling untouched until we deliberately switch over.
const TablePreview = lazy(() => import("./ui/TablePreview.jsx"));

const isPreview = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("preview");

createRoot(document.getElementById("root")).render(
  isPreview ? (
    <Suspense fallback={<div style={{ color: "#7fd4d8", padding: 40, fontFamily: "Georgia" }}>A carregar preview…</div>}>
      <TablePreview />
    </Suspense>
  ) : (
    <App />
  )
);
