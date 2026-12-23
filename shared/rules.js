// Shared game rules — pure functions used by both sides.
// The server is authoritative; the client uses these only for UI hints
// (e.g. showing whether a contra costs a penalty card).

import { TURN_ORDER } from "./constants.js";

// Who each seat may take a discard from WITHOUT penalty (the previous seat
// in turn order). Buying any other player's discard costs a penalty card.
export const FREE_DISCARD_FROM = Object.fromEntries(
  TURN_ORDER.map((seat, i) => [seat, TURN_ORDER[(i - 1 + TURN_ORDER.length) % TURN_ORDER.length]])
);

export function contraNeedsPenalty(buyer, discardedBy) {
  return !!buyer && !!discardedBy && FREE_DISCARD_FROM[buyer] !== discardedBy;
}
