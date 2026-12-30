// A5 (Phase 3): dealRound now determines the starting player by flipping
// cards until a King of Hearts appears on round 0 — random per deal. Tests
// that assume a specific starter (usually seat1, the host) rig the deal
// shuffle so the FIRST flipped card is a King of Hearts, which is dealt to
// turnOrder[0] (seat1). Call once at the top of the test file; each test
// file runs in its own process, so the module-level hook stays scoped.
//
// Tests that exercise the flip itself must NOT use this helper — they set
// setDealShuffleForTests per test instead.

import { setDealShuffleForTests } from "../../src/engine/gameEngine.js";

export function rigStarterToSeat1() {
  setDealShuffleForTests((cards) => {
    const out = [...cards];
    const idx = out.findIndex(c => c.value === "K" && c.suit === "♥");
    if (idx > 0) {
      const [king] = out.splice(idx, 1);
      out.unshift(king);
    }
    return out;
  });
}

export function resetDealRig() {
  setDealShuffleForTests(null);
}
