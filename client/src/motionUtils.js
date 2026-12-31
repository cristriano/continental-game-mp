// D6 (Fase 7) — deteção da preferência «reduzir movimento» do sistema
// (prefers-reduced-motion). Usada por useFlights (suprimir voos de cartas)
// e OpeningFlipOverlay (modo estático do flip inicial).
export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
