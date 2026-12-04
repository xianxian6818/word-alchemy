// state.js — one game's state: score, lives, timer, combo, forged words.
// Pure logic, no DOM: render.js draws whatever this holds.

import { STAGES, TUNING } from './config.js';
import { dealHand, findFusion, fusablePairs, refillHand } from './words.js';

export function stageFor(fusions) {
  if (fusions < 4) return 0;
  if (fusions < 7) return 1;
  return 2;
}

export function createGame() {
  const { hand, used } = dealHand(0);
  return {
    screen: 'start', // start | play | over
    mode: 'timed', // timed | relaxed
    hand,
    used,
    selected: [], // up to 2 tile ids, in pick order
    score: 0,
    streak: 0, // consecutive correct fusions
    fusions: 0,
    lives: TUNING.lives,
    timeLeft: TUNING.timeSeconds,
    hintsLeft: TUNING.hints,
    forged: [], // { word, zh, points } newest first
    discovered: new Set(), // compound words found this page session
    lastForge: null, // { word, zh, points } of the latest success, for juice
    message: '',
    messageKind: '', // good | bad | info
    hintPair: null, // tile ids flashing after a hint
    over: null, // { won, reason } once the game ends; won is null in relaxed
    startedAt: null,
  };
}

/** Combo multiplier from the current streak (before this fusion). */
export function comboMultiplier(streak) {
  return Math.min(1 + TUNING.comboStep * streak, TUNING.comboCap);
}

/**
 * Fuse the two selected tiles. Returns true when a real compound was
 * forged. Wrong fusions cost a life and reset the streak — except in
 * relaxed mode, where a wrong fuse is free (no life, no score penalty).
 */
export function fuseSelected(game) {
  const [idA, idB] = game.selected;
  const a = game.hand.find((t) => t.id === idA);
  const b = game.hand.find((t) => t.id === idB);
  const hit = findFusion(a, b);
  game.selected = [];
  game.hintPair = null;
  if (!hit) {
    game.streak = 0;
    game.lastForge = null;
    if (game.mode !== 'relaxed') {
      game.lives -= 1;
      game.score = Math.max(0, game.score - TUNING.wrongPenalty);
      game.message = a && b ? `✖ ${a.text} + ${b.text} 不是一个词，坩埚凉了一点` : '✖ 先选两个词块';
      if (game.lives <= 0) endGame(game, false, '三次炼错，坩埚凉透了');
    } else {
      game.message = a && b ? `✖ ${a.text} + ${b.text} 不是一个词，再试试` : '✖ 先选两个词块';
    }
    game.messageKind = 'bad';
    return false;
  }
  const points = Math.round(hit.word.length * TUNING.pointsPerLetter * comboMultiplier(game.streak));
  game.streak += 1;
  game.fusions += 1;
  game.score += points;
  game.forged.unshift({ word: hit.word, zh: hit.zh, points });
  game.discovered.add(hit.word);
  game.lastForge = { word: hit.word, zh: hit.zh, points };
  game.message = `✦ 炼成了 ${hit.word}（${hit.zh}）+${points} 分${game.streak > 1 ? `，连炼 x${comboMultiplier(game.streak - 1).toFixed(1)}` : ''}`;
  game.messageKind = 'good';
  // Spend the two tiles, refill with a fresh compound for the new stage.
  const rest = game.hand.filter((t) => t.id !== a.id && t.id !== b.id);
  const stage = stageFor(game.fusions);
  const { tiles, used } = refillHand(rest, stage, game.used);
  game.hand = [...rest, ...tiles];
  game.used = used;
  if (game.fusions >= TUNING.fusionsPerGame) {
    if (game.mode === 'relaxed') endGame(game, null, '放松完成');
    else endGame(game, game.score >= TUNING.winScore, '十次炼成，收炉！');
  }
  return true;
}

/** Spend one hint: flash one fusable pair in the hand. */
export function useHint(game) {
  if (game.hintsLeft <= 0 || game.screen !== 'play' || game.over) return false;
  const pairs = fusablePairs(game.hand);
  if (pairs.length === 0) return false;
  game.hintsLeft -= 1;
  const pair = pairs[Math.floor(Math.random() * pairs.length)];
  game.hintPair = [pair.a.id, pair.b.id];
  game.message = `💡 提示：试试 ${pair.a.text} + ${pair.b.text}，意思和「${pair.word.zh}」有关`;
  game.messageKind = 'info';
  return true;
}

export function endGame(game, won, reason) {
  if (game.over) return;
  // Relaxed mode has no win/lose verdict and no time bonus: won is null.
  const timeBonus = won === true && game.mode !== 'relaxed' ? game.timeLeft * 2 : 0;
  game.score += timeBonus;
  game.over = { won, reason, timeBonus };
  game.screen = 'over';
  if (won === null) {
    game.message = `🌿 放松完成！${reason}，炼成 ${game.fusions} 个词，得了 ${game.score} 分`;
  } else {
    game.message = won
      ? `🏆 炼金大师！${reason} 剩余时间奖励 +${timeBonus} 分`
      : `💔 ${reason} 目标 ${TUNING.winScore} 分，你得了 ${game.score} 分`;
  }
  game.messageKind = won === false ? 'bad' : 'good';
}

export function stageName(game) {
  return STAGES[stageFor(game.fusions)].name;
}

export function stageTagline(game) {
  return STAGES[stageFor(game.fusions)].tagline;
}
