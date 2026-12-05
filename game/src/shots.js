// shots.js — fixed, readable states for the entry's screenshots.
// ?shot=start shows the how-to-play screen, ?shot=play a round in
// progress with two tiles in the cauldron, ?shot=end the victory screen.
// These are real renders of the game's own code in the browser, with
// the countdown stopped so the picture is stable. No shot mode runs in
// normal play: without the parameter the game starts fresh.
//
// Round 2 reshoot: the play shot is a STARFISH success moment
// (STAR + FISH in the cauldron, STARFISH just forged), and every shot
// seeds the codex deterministically with the first 37 compounds
// (37/129 discovered) so the progress bar reads the same every time.

import { COMPOUNDS, TUNING } from './config.js';
import { makeTile } from './words.js';

/** The deterministic codex seed for screenshots: the first 37 compounds. */
export const SHOT_DISCOVERED = () => new Set(COMPOUNDS.slice(0, 37).map((c) => c.word));

export function shotFromUrl() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  return shot === 'start' || shot === 'play' || shot === 'end' ? shot : null;
}

export function applyShot(game, shot) {
  if (shot === 'start') {
    game.screen = 'start';
    game.mode = 'timed';
    game.message = '点两块词牌放进坩埚，炼出一个真正的复合词！';
    game.messageKind = '';
    game.discovered = SHOT_DISCOVERED();
    return true;
  }
  if (shot === 'play') {
    game.screen = 'play';
    game.mode = 'timed';
    // Deterministic hand: STARFISH + MOONLIGHT + WINDMILL. All six parts
    // are different, so no accidental fusion is possible, and the hand
    // always shows STAR + FISH first, ready in the cauldron.
    const handSpec = [5, 4, 20]; // compound indices in COMPOUNDS
    game.hand = handSpec.flatMap((ci) => [makeTile(ci, 0), makeTile(ci, 1)]);
    game.used = new Set(handSpec);
    const star = game.hand.find((t) => t.text === 'STAR');
    const fish = game.hand.find((t) => t.text === 'FISH');
    game.selected = [star.id, fish.id];
    // STARFISH just forged: 8 letters x 10 points x combo 1.2 = 96.
    game.lastForge = { word: 'STARFISH', zh: '海星', points: 96 };
    game.forged = [
      { word: 'STARFISH', zh: '海星', points: 96 },
      { word: 'SUNFLOWER', zh: '向日葵', points: 108 },
      { word: 'RAINBOW', zh: '彩虹', points: 84 },
    ];
    game.score = 288; // 96 + 108 + 84
    game.streak = 2;
    game.fusions = 3;
    game.lives = 3;
    game.timeLeft = 118;
    game.message = '✦ 炼成了 STARFISH（海星）+96 分，连炼 x1.2';
    game.messageKind = 'good';
    game.discovered = SHOT_DISCOVERED();
    return true;
  }
  if (shot === 'end') {
    game.screen = 'over';
    game.mode = 'timed';
    game.score = 1712;
    game.streak = 4;
    game.fusions = TUNING.fusionsPerGame;
    game.lives = 2;
    game.timeLeft = 18;
    game.forged = [
      { word: 'THUNDERSTORM', zh: '雷暴', points: 192 },
      { word: 'GRASSHOPPER', zh: '蚱蜢', points: 176 },
      { word: 'SUNFLOWER', zh: '向日葵', points: 108 },
      { word: 'BUTTERFLY', zh: '蝴蝶', points: 99 },
      { word: 'RAINBOW', zh: '彩虹', points: 84 },
    ];
    game.over = { won: true, reason: '十次炼成，收炉！', timeBonus: 36 };
    game.message = '🏆 炼金大师！十次炼成，收炉！ 剩余时间奖励 +36 分';
    game.messageKind = 'good';
    game.discovered = SHOT_DISCOVERED();
    return true;
  }
  return false;
}

/**
 * Shot-only DOM dressing, run once after render() in shot mode.
 * Play shot: the cauldron glows, a FISH ghost tile hovers half-in
 * slot 2 (the drag-into-cauldron moment, as input.js draws it live),
 * the source tile in the hand dims, and the big-numbers + codex
 * progress block appears under the goal box. Nothing here touches
 * game logic or input handling.
 */
export function decorateShot(game, shot) {
  if (shot !== 'play') return;
  const cauldron = document.querySelector('.cauldron');
  if (cauldron) cauldron.classList.add('shot-glow');
  const slot2 = document.getElementById('slot-2');
  if (slot2) {
    slot2.classList.add('drop-ready');
    const ghost = document.createElement('div');
    ghost.className = 'ghost';
    ghost.id = 'shot-ghost';
    const word = document.createElement('span');
    word.className = 'tile-word';
    word.textContent = 'FISH';
    const zh = document.createElement('span');
    zh.className = 'tile-zh';
    zh.textContent = '鱼';
    ghost.append(word, zh);
    // Anchor the ghost inside slot 2 itself (positioned by CSS), not by
    // a measured viewport rect: rects measured before fonts/layout settle
    // drifted the ghost over slot 1 in the real screenshot.
    slot2.appendChild(ghost);
    // Dim the source tile in the hand, as a real drag does.
    const fish = game.hand.find((t) => t.text === 'FISH');
    const btn = fish && document.querySelector(`[data-tile-id="${fish.id}"]`);
    if (btn) btn.classList.add('dragging');
  }
  // Big numbers + codex progress under the goal box.
  const side = document.querySelector('.side');
  if (side && !document.getElementById('shot-stats')) {
    const box = document.createElement('div');
    box.className = 'shot-stats';
    box.id = 'shot-stats';
    const line = document.createElement('p');
    line.className = 'shot-stats-line';
    line.textContent = '129 compound words · 3 stages · 150s';
    const bar = document.createElement('div');
    bar.className = 'codex-bar';
    const fill = document.createElement('span');
    fill.style.width = `${((game.discovered.size / COMPOUNDS.length) * 100).toFixed(1)}%`;
    bar.appendChild(fill);
    const label = document.createElement('p');
    label.className = 'codex-bar-label';
    label.textContent = `图鉴 ${game.discovered.size} / ${COMPOUNDS.length} 已发现`;
    box.append(line, bar, label);
    side.appendChild(box);
  }
}
