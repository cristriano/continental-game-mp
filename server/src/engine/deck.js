import { randomInt } from "node:crypto";
import { SUITS, VALUES } from "../../../shared/constants.js";

export function buildDeck() {
  const deck = [];
  for (let d = 0; d < 3; d++) {
    for (const suit of SUITS) {
      for (const value of VALUES) {
        deck.push({ id: `${value}${suit}-${d}`, value, suit, isJoker: false });
      }
    }
  }
  deck.push({ id: "JOKER-0", value: "JKR", suit: "★", isJoker: true });
  deck.push({ id: "JOKER-1", value: "JKR", suit: "★", isJoker: true });
  return deck;
}

export function shuffle(cards) {
  // Fisher-Yates with a cryptographic RNG: Math.random() is predictable and
  // must never decide the order of a deck in a multiplayer game.
  const a = [...cards];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
