// words.js — the deck and the fusion rule for Word Alchemy.
// A hand is always built from whole compounds, so a valid fusion is
// always possible: deal 3 compounds whose 6 parts are all different,
// and after a correct fusion replace exactly those 2 tiles with the
// 2 parts of one fresh compound (again with no part already in hand).

import { COMPOUNDS, STAGE_OF, TUNING } from './config.js';

/** Shuffle a copy of an array (Fisher-Yates). */
export function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A tile in the hand: one part of one compound. */
export function makeTile(compoundIndex, partIndex) {
  const c = COMPOUNDS[compoundIndex];
  return {
    id: `${compoundIndex}-${partIndex}-${Math.random().toString(36).slice(2, 7)}`,
    text: c.parts[partIndex],
    zh: c.partsZh[partIndex],
    compoundIndex,
    partIndex,
  };
}

/** Find the compound made by fusing two tiles, either order. */
export function findFusion(tileA, tileB) {
  if (!tileA || !tileB || tileA.id === tileB.id) return null;
  const joined = tileA.text + tileB.text;
  const flipped = tileB.text + tileA.text;
  const index = COMPOUNDS.findIndex(
    (c) => c.word === joined || c.word === flipped,
  );
  return index === -1 ? null : COMPOUNDS[index];
}

/** All compounds currently fusable from this hand (used for hints). */
export function fusablePairs(hand) {
  const pairs = [];
  for (let i = 0; i < hand.length; i++) {
    for (let j = i + 1; j < hand.length; j++) {
      const hit = findFusion(hand[i], hand[j]);
      if (hit) pairs.push({ a: hand[i], b: hand[j], word: hit });
    }
  }
  return pairs;
}

/**
 * Deal a fresh hand for a stage: pick 3 compounds from that stage whose
 * parts do not repeat each other, shuffle the 6 tiles.
 */
export function dealHand(stage, usedIndices = new Set()) {
  const pool = shuffle(
    COMPOUNDS.map((_, i) => i).filter(
      (i) => STAGE_OF(i) === stage && !usedIndices.has(i),
    ),
  );
  const picked = [];
  const seenParts = new Set();
  for (const i of pool) {
    if (picked.length === 3) break;
    const parts = COMPOUNDS[i].parts;
    if (parts.some((p) => seenParts.has(p))) continue;
    picked.push(i);
    parts.forEach((p) => seenParts.add(p));
  }
  // Stage pool exhausted (late game): reuse compounds, still no repeats.
  if (picked.length < 3) {
    for (const i of shuffle(COMPOUNDS.map((_, k) => k).filter((k) => STAGE_OF(k) === stage))) {
      if (picked.length === 3) break;
      if (picked.includes(i)) continue;
      const parts = COMPOUNDS[i].parts;
      if (parts.some((p) => seenParts.has(p))) continue;
      picked.push(i);
      parts.forEach((p) => seenParts.add(p));
    }
  }
  const hand = picked.flatMap((i) => [makeTile(i, 0), makeTile(i, 1)]);
  return { hand: shuffle(hand), used: new Set([...usedIndices, ...picked]) };
}

/**
 * Replace two spent tiles with the parts of one fresh compound from the
 * same stage, keeping every part in the hand unique. Falls back to any
 * stage's compound when the stage pool is dry.
 */
export function refillHand(hand, stage, usedIndices) {
  const inHand = new Set(hand.map((t) => t.text));
  const tryPool = (stageToTry) =>
    shuffle(
      COMPOUNDS.map((_, i) => i).filter(
        (i) => STAGE_OF(i) === stageToTry && !usedIndices.has(i),
      ),
    );
  for (const stageToTry of [stage, 0, 1, 2]) {
    for (const i of tryPool(stageToTry)) {
      const parts = COMPOUNDS[i].parts;
      if (parts.some((p) => inHand.has(p))) continue;
      return {
        tiles: [makeTile(i, 0), makeTile(i, 1)],
        used: new Set([...usedIndices, i]),
      };
    }
  }
  // Nothing fresh anywhere: recycle any compound whose parts are not
  // currently in hand (its tiles were spent long ago).
  for (const i of shuffle(COMPOUNDS.map((_, k) => k))) {
    const parts = COMPOUNDS[i].parts;
    if (parts.some((p) => inHand.has(p))) continue;
    return { tiles: [makeTile(i, 0), makeTile(i, 1)], used: usedIndices };
  }
  return { tiles: [], used: usedIndices };
}

export { TUNING };
