// Shared contract-search engine (A8, Phase 4 — approved report).
// One core used by BOTH validation paths:
//   mode "exact"  — partition ALL the given cards into the contract groups
//                   (human meld action, semantics of the old validateContract)
//   mode "subset" — find any subset of the hand that satisfies the contract,
//                   preferring smaller/cheaper groups (bot + auto-play,
//                   semantics of the old findContractMelds)
// Algorithm: exact-cover DFS anchored on the first uncovered card, with
// memoization of failed states and a BigInt bitmask (supports the full
// 158-card deck — never 32-bit bitwise). Replaces the old combinatorial
// recursion (NODE_BUDGET silent false negatives) and the bot candidate search
// (no budget at all — measured 5-6 s event-loop freezes).
//
// GATE RULES (approved report): no arbitrary cap and NO silent false
// negatives. The search is bounded by a WALL-CLOCK deadline; exhausting it is
// LOUD — callers get `exhausted: true` plus stats and must surface an explicit
// error (human path) or telemetry (bot paths), never a silent "invalid".
import { VALUE_RANK, SUITS } from "../../../shared/constants.js";
import { cardPoints } from "../../../shared/scoring.js";

// Approved range: 50-100 ms. Default at the top of the range to accept the
// most valid hands while bounding the synchronous event-loop block.
const DEFAULT_DEADLINE_MS = 100;
const ENV_DEADLINE_MS = Number(process.env.CONTRACT_SEARCH_DEADLINE_MS);
const envDeadline = Number.isFinite(ENV_DEADLINE_MS) && ENV_DEADLINE_MS > 0 ? ENV_DEADLINE_MS : DEFAULT_DEADLINE_MS;
let deadlineMs = envDeadline;

// Test hook (mirrors setContraMode/setDealShuffleForTests): pass a positive
// number to force a deadline, anything else to restore the env/default value.
export function setContractSearchDeadlineForTests(ms) {
  deadlineMs = Number.isFinite(ms) && ms > 0 ? ms : envDeadline;
}
export function getContractSearchDeadlineMs() { return deadlineMs; }

// Gate follow-up (Fase 6, user-approved): DETERMINISTIC mode for tests.
// The wall-clock deadline makes the same seed produce different trajectories
// under different CPU load (the deadline fires at different points), which
// broke the soak's reproducibility test intermittently. When a work budget is
// set, exhaustion is measured in WORK UNITS (dfs nodes + generator ticks)
// instead of wall-clock: the same input always yields the same outcome,
// regardless of machine load, and pathological searches stay bounded.
// Production keeps the wall-clock deadline (workBudget = null).
let workBudget = null;
export function setContractSearchWorkBudgetForTests(units) {
  workBudget = Number.isFinite(units) && units > 0 ? Math.floor(units) : null;
}
export function getContractSearchWorkBudget() { return workBudget; }

// Bound the memo so a pathological search cannot grow memory without limit.
// When full, new failures are simply not recorded (correctness is preserved:
// memo only avoids re-exploration); the wall-clock deadline still bounds time.
const MEMO_CAP = 50000;

// Internal sentinel: thrown the moment the wall-clock deadline is exceeded so
// the search unwinds IMMEDIATELY (a soft flag would keep enumerating).
class SearchDeadlineExceeded extends Error {}

const BIT = (i) => 1n << BigInt(i);
const CHECK_EVERY_NODES = 64;
const CHECK_EVERY_STEPS = 512;

export function solveContract(cards, round, { mode = "exact", order = "default" } = {}) {
  const started = performance.now();
  let work = 0; // deterministic-mode counter (see setContractSearchWorkBudgetForTests)
  const stats = { nodes: 0, elapsedMs: 0, memoSize: 0, mode, order, work: 0 };
  const finish = (out) => {
    stats.elapsedMs = +(performance.now() - started).toFixed(2);
    stats.work = work;
    return { ...out, stats };
  };

  const { trios: tc, seqs: sc } = round;
  const minRequired = tc * 3 + sc * 4;
  if (!cards || cards.length < minRequired) {
    return finish({ valid: false, melds: [], exhausted: false, insufficient: true });
  }

  const n = cards.length;
  const FULL = (1n << BigInt(n)) - 1n;
  const realIdx = [];
  const jokerIdx = [];
  cards.forEach((c, i) => (c.isJoker ? jokerIdx : realIdx).push(i));
  const jokerMaskAll = jokerIdx.reduce((m, i) => m | BIT(i), 0n);

  // value -> real card indices; suit|mode|rank -> real card indices
  const byValue = new Map();
  const bySuitRank = new Map();
  for (const i of realIdx) {
    const c = cards[i];
    if (!byValue.has(c.value)) byValue.set(c.value, []);
    byValue.get(c.value).push(i);
    for (const m of ["low", "high"]) {
      const rank = m === "high" && c.value === "A" ? 13 : VALUE_RANK[c.value];
      const key = c.suit + "|" + m + "|" + rank;
      if (!bySuitRank.has(key)) bySuitRank.set(key, []);
      bySuitRank.get(key).push(i);
    }
  }
  const score = (i) => (cards[i].isJoker ? 35 : cardPoints(cards[i]));

  let steps = 0;
  const tick = () => {
    work++;
    if (workBudget !== null) {
      if (work > workBudget) throw new SearchDeadlineExceeded();
      return;
    }
    if (++steps >= CHECK_EVERY_STEPS) {
      steps = 0;
      if (performance.now() - started > deadlineMs) throw new SearchDeadlineExceeded();
    }
  };
  const nodeTick = () => {
    stats.nodes++;
    work++;
    if (workBudget !== null) {
      if (work > workBudget) throw new SearchDeadlineExceeded();
      return;
    }
    if (stats.nodes % CHECK_EVERY_NODES === 0 && performance.now() - started > deadlineMs) {
      throw new SearchDeadlineExceeded();
    }
  };

  // Lowest k FREE (uncovered) jokers; jokers are fungible so lowest-first is
  // canonical. Returns null when fewer than k are free.
  function takeJokers(mask, k) {
    if (k === 0) return 0n;
    let m = jokerMaskAll & ~mask;
    let taken = 0n;
    let count = 0;
    while (count < k && m !== 0n) {
      const low = m & (-m);
      taken |= low;
      m ^= low;
      count++;
    }
    return count === k ? taken : null;
  }

  // ---------- candidate generators (lazy, deadline-checked) ----------

  // Trios containing anchor `a`: every subset of the other uncovered real
  // cards of the same value, plus j free jokers, with total size >= 3.
  function* trioAnchored(a, mask) {
    const card = cards[a];
    const others = (byValue.get(card.value) || []).filter((i) => i !== a && !(mask & BIT(i)));
    const k = others.length;
    for (let sub = 0; sub < (1 << k); sub++) {
      tick();
      const reals = [a];
      for (let b = 0; b < k; b++) if (sub & (1 << b)) reals.push(others[b]);
      for (let j = 0; j <= jokerIdx.length; j++) {
        if (reals.length + j < 3) continue;
        yield { type: "trio", reals, jokerCount: j };
      }
    }
  }

  // Copy-choice variants of a sequence span: one real card per covered rank
  // (null = rank filled by a joker). No artificial cap — the wall-clock
  // deadline bounds the product and aborts LOUD if it explodes.
  function* seqVariants(choices, mode, start, end) {
    const lists = choices.map((ch) => (ch === null ? [null] : ch));
    const missing = lists.filter((l) => l[0] === null).length;
    const picked = new Array(lists.length).fill(null);
    function* rec(idx) {
      tick();
      if (idx === lists.length) {
        yield { type: "seq", mode, start, end, reals: picked.filter((x) => x !== null), jokerCount: missing };
        return;
      }
      for (const opt of lists[idx]) {
        picked[idx] = opt;
        yield* rec(idx + 1);
      }
    }
    yield* rec(0);
  }

  // Sequences containing anchor `a`: every span (low mode ranks 0-12, high
  // mode 1-13 with A=13) of length 4..13 that contains rank(a), with gaps
  // filled by free jokers.
  function* seqAnchored(a, mask) {
    const card = cards[a];
    for (const m of ["low", "high"]) {
      const rank = m === "high" && card.value === "A" ? 13 : VALUE_RANK[card.value];
      const minR = m === "low" ? 0 : 1;
      const maxR = m === "low" ? 12 : 13;
      for (let start = Math.max(minR, rank - 12); start <= rank; start++) {
        for (let end = Math.max(start + 3, rank); end <= Math.min(maxR, start + 12); end++) {
          tick();
          if (end - start + 1 < 4) continue;
          const choices = [];
          let missing = 0;
          for (let r = start; r <= end; r++) {
            if (r === rank) { choices.push([a]); continue; }
            const o = (bySuitRank.get(card.suit + "|" + m + "|" + r) || []).filter((i) => !(mask & BIT(i)));
            if (!o.length) { missing++; choices.push(null); } else choices.push(o);
          }
          if (missing > jokerIdx.length) continue;
          yield* seqVariants(choices, m, start, end);
        }
      }
    }
  }

  // ---------- mode "exact": partition of ALL the given cards ----------

  const memoExact = new Map();
  function dfsExact(typesLeft, mask, groups) {
    nodeTick();
    if (typesLeft.trio === 0 && typesLeft.seq === 0) return mask === FULL ? groups : null;
    let a = -1;
    for (const i of realIdx) if (!(mask & BIT(i))) { a = i; break; }
    if (a === -1) return null; // only jokers uncovered: no group is all-jokers
    const key = typesLeft.trio + "t" + typesLeft.seq + "s|" + mask.toString(36);
    if (memoExact.has(key)) return null;
    const tryType = (type) => {
      if (typesLeft[type] === 0) return null;
      const gen = type === "trio" ? trioAnchored(a, mask) : seqAnchored(a, mask);
      for (const cand of gen) {
        let add = 0n;
        for (const i of cand.reals) add |= BIT(i);
        const jm = takeJokers(mask, cand.jokerCount);
        if (jm === null) continue;
        add |= jm;
        if (add & mask) continue;
        const nextLeft = { trio: typesLeft.trio, seq: typesLeft.seq };
        nextLeft[type]--;
        const r = dfsExact(nextLeft, mask | add, [...groups, { cand, add }]);
        if (r) return r;
      }
      return null;
    };
    let r = tryType("trio");
    if (!r) r = tryType("seq");
    if (!r && memoExact.size < MEMO_CAP) memoExact.set(key, null);
    return r;
  }

  // ---------- mode "subset": any subset satisfying the contract ----------
  // Candidate DESCRIPTORS are built upfront and ordered, but concrete card
  // choices are enumerated LAZILY at apply time. Copy variants of the same
  // rank+suit have identical value, so descriptor points are exact; lazy
  // enumeration means duplicate-heavy inflated hands cannot explode memory or
  // time upfront (the old upfront generation exhausted the deadline on a
  // 30-card same-suit hand where the old bot answered in 0.6 ms).
  //
  // order "default" (unchanged): smaller groups first, then lower point cost —
  // the pre-Phase-5 bot/auto-play semantics.
  // order "points" (A9/A10, Phase 5 approved): highest HAND-POINT value first
  // (joker counts 50, its hand value) — the first solution found greedily moves
  // the most points out of the hand into melds, which minimizes the points left
  // in hand at scoring. Same deadline, same loud exhaustion.

  const descCache = {};
  function buildDescriptors(type, order) {
    const desc = [];
    if (type === "trio") {
      for (const [value, idxs] of byValue) {
        const R = idxs.length;
        const J = jokerIdx.length;
        const vp = cardPoints({ value, isJoker: false });
        for (let size = 3; size <= R + J; size++) {
          for (let j = Math.max(0, size - R); j <= Math.min(J, size - 1); j++) {
            const realCount = size - j;
            desc.push({ kind: "trio", value, realCount, jokerCount: j, size, points: realCount * vp + j * 35, handPoints: realCount * vp + j * 50 });
          }
        }
      }
    } else {
      for (const suit of SUITS) {
        for (const m of ["low", "high"]) {
          const minR = m === "low" ? 0 : 1;
          const maxR = m === "low" ? 12 : 13;
          for (let start = minR; start <= maxR; start++) {
            for (let end = start + 3; end <= Math.min(maxR, start + 12); end++) {
              tick();
              let missing = 0;
              let pts = 0;
              let handPts = 0;
              let reals = 0;
              for (let r = start; r <= end; r++) {
                const o = bySuitRank.get(suit + "|" + m + "|" + r) || [];
                if (!o.length) missing++;
                else { reals += o.length; pts += score(o[0]); handPts += cardPoints(cards[o[0]]); } // any copy: same value, same points
              }
              if (reals === 0 || missing > jokerIdx.length) continue;
              desc.push({ kind: "seq", suit, mode: m, start, end, size: end - start + 1, jokerCount: missing, points: pts + missing * 35, handPoints: handPts + missing * 50 });
            }
          }
        }
      }
    }
    if (order === "points") desc.sort((a, b) => (b.handPoints - a.handPoints) || (a.size - b.size));
    else desc.sort((a, b) => (a.size - b.size) || (a.points - b.points));
    return desc;
  }

  // Lazy concrete variants of a trio descriptor over the FREE reals of its
  // value (combinations in index order, deadline-checked).
  function* trioVariants(desc, mask) {
    const free = (byValue.get(desc.value) || []).filter((i) => !(mask & BIT(i)));
    const need = desc.realCount;
    if (need > free.length) return;
    const chosen = [];
    function* rec(start, left) {
      tick();
      if (left === 0) { yield { reals: [...chosen], jokerCount: desc.jokerCount }; return; }
      for (let i = start; i <= free.length - left; i++) {
        chosen.push(free[i]);
        yield* rec(i + 1, left - 1);
        chosen.pop();
      }
    }
    yield* rec(0, need);
  }

  // Lazy concrete variants of a seq descriptor over the FREE cards (copy
  // choices per rank; gaps filled by jokers — jokerCount recomputed here).
  function* seqVariantsAt(desc, mask) {
    const choices = [];
    let missing = 0;
    for (let r = desc.start; r <= desc.end; r++) {
      const o = (bySuitRank.get(desc.suit + "|" + desc.mode + "|" + r) || []).filter((i) => !(mask & BIT(i)));
      if (!o.length) { missing++; choices.push(null); } else choices.push(o);
    }
    if (missing > jokerIdx.length) return;
    yield* seqVariants(choices, desc.mode, desc.start, desc.end);
  }

  const memoSubset = new Map();
  function dfsSubset(typesLeft, mask, groups) {
    nodeTick();
    if (typesLeft.trio === 0 && typesLeft.seq === 0) return groups;
    const key = typesLeft.trio + "t" + typesLeft.seq + "s|" + mask.toString(36);
    if (memoSubset.has(key)) return null;
    const type = typesLeft.trio > 0 ? "trio" : "seq";
    const cacheKey = type + "|" + order;
    if (!descCache[cacheKey]) descCache[cacheKey] = buildDescriptors(type, order);
    for (const desc of descCache[cacheKey]) {
      const gen = type === "trio" ? trioVariants(desc, mask) : seqVariantsAt(desc, mask);
      for (const cand of gen) {
        let add = 0n;
        let clash = false;
        for (const i of cand.reals) {
          if (mask & BIT(i)) { clash = true; break; }
          add |= BIT(i);
        }
        if (clash) continue;
        const jm = takeJokers(mask, cand.jokerCount);
        if (jm === null) continue;
        add |= jm;
        const nextLeft = { trio: typesLeft.trio, seq: typesLeft.seq };
        nextLeft[type]--;
        const r = dfsSubset(nextLeft, mask | add, [...groups, { cand: { type, ...cand }, add }]);
        if (r) return r;
      }
    }
    if (memoSubset.size < MEMO_CAP) memoSubset.set(key, null);
    return null;
  }

  // ---------- run ----------

  let raw = null;
  let exhausted = false;
  try {
    raw = mode === "subset"
      ? dfsSubset({ trio: tc, seq: sc }, 0n, [])
      : dfsExact({ trio: tc, seq: sc }, 0n, []);
  } catch (e) {
    if (!(e instanceof SearchDeadlineExceeded)) throw e;
    exhausted = true;
  }
  stats.memoSize = memoExact.size + memoSubset.size;

  if (exhausted) {
    return finish({ valid: false, melds: [], exhausted: true });
  }
  if (!raw) {
    return finish({ valid: false, melds: [], exhausted: false });
  }
  // Materialize groups as card objects (index order); callers apply
  // normalizeMeldGroup for sequence ordering. Trios first, then sequences —
  // same output order as the old validateContract.
  const melds = raw.map(({ cand, add }) => {
    const groupCards = [];
    for (let i = 0; i < n; i++) if (add & BIT(i)) groupCards.push(cards[i]);
    return { type: cand.type, cards: groupCards };
  });
  melds.sort((a, b) => (a.type === b.type ? 0 : a.type === "trio" ? -1 : 1));
  return finish({ valid: true, melds, exhausted: false });
}
