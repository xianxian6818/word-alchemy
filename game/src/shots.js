// shots.js — fixed, readable states for the entry's screenshots.
// ?shot=start shows the how-to-play screen, ?shot=play a round in
// progress with two tiles in the cauldron, ?shot=end the victory screen.
// These are real renders of the game's own code in the browser, with
// the countdown stopped so the picture is stable. No shot mode runs in
// normal play: without the parameter the game starts fresh.

import { TUNING } from './config.js';
import { fusablePairs } from './words.js';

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
    return true;
  }
  if (shot === 'play') {
    game.screen = 'play';
    game.mode = 'timed';
    game.score = 240;
    game.streak = 2;
    game.fusions = 3;
    game.lives = 3;
    game.timeLeft = 118;
    game.forged = [
      { word: 'SUNFLOWER', zh: '向日葵', points: 108 },
      { word: 'RAINBOW', zh: '彩虹', points: 84 },
      { word: 'MOONLIGHT', zh: '月光', points: 90 },
    ];
    game.message = '✦ 炼成了 MOONLIGHT（月光）+90 分，连炼 x1.2';
    game.messageKind = 'good';
    // Put one real fusable pair in the cauldron so the picture shows
    // the core move, not two random tiles.
    const pairs = fusablePairs(game.hand);
    if (pairs.length > 0) game.selected = [pairs[0].a.id, pairs[0].b.id];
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
    return true;
  }
  return false;
}
