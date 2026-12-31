import { useEffect, useRef } from "react";

/**
 * useDialogA11y — D5 (Fase 7): acessibilidade de modais.
 *
 * - Focus trap: Tab/Shift+Tab circulam dentro do painel (nunca saem para o
 *   resto da página enquanto o modal está aberto).
 * - Escape fecha o modal quando existe onClose; modais de decisão forçada
 *   (sem onClose: contra, fim de mão, lugar tomado) mantêm o foco preso mas
 *   não fecham com Escape.
 * - Foco inicial no primeiro elemento focável (ou no próprio painel) e foco
 *   devolvido a quem abriu o modal quando fecha.
 * - Em pointer: coarse (toque) NÃO há foco inicial nem restauro de foco —
 *   evita reabrir o teclado mobile (bug já corrigido no popup de password
 *   com o FineFocusInput). O focus trap e o Escape continuam ativos.
 *
 * `active` permite usar o hook em componentes que ficam montados mas sem
 * painel visível (ex.: RoundEndModalNew, que retorna null fora do fim de
 * mão) sem violar as regras de hooks.
 */
const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useDialogA11y(panelRef, onClose, active = true, openerRef = null) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!active) return undefined;
    const panel = panelRef.current;
    if (!panel) return undefined;

    const fine = typeof window.matchMedia === "function" && window.matchMedia("(pointer: fine)").matches;
    // openerRef (capturado no clique que abre o modal) tem prioridade sobre
    // document.activeElement: filhos com foco automático (ex.: FineFocusInput)
    // correm antes do efeito do pai e senão o activeElement seria o input do
    // próprio modal, não quem o abriu.
    const previouslyFocused = (openerRef && openerRef.current) || document.activeElement;

    const focusables = () =>
      Array.from(panel.querySelectorAll(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);

    const focusPanel = () => {
      if (!panel.hasAttribute("tabindex")) panel.setAttribute("tabindex", "-1");
      panel.focus();
    };

    if (fine) {
      const first = focusables()[0];
      if (first) first.focus();
      else focusPanel();
    }

    const onKeyDown = (e) => {
      if (e.key === "Escape" && onCloseRef.current) {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const els = focusables();
      if (!els.length) {
        e.preventDefault();
        focusPanel();
        return;
      }
      const firstEl = els[0];
      const lastEl = els[els.length - 1];
      const active = document.activeElement;
      const inside = panel.contains(active);
      if (e.shiftKey && (active === firstEl || active === panel || !inside)) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && (active === lastEl || !inside)) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      if (
        fine &&
        previouslyFocused &&
        typeof previouslyFocused.focus === "function" &&
        document.contains(previouslyFocused)
      ) {
        previouslyFocused.focus();
      }
    };
  }, [panelRef, active]);
}
