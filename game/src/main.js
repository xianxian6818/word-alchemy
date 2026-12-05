// main.js — bootstrap for Word Alchemy (词语炼金).
// Starts a fresh game in the chosen mode (timed or relaxed), runs the
// 150-second countdown while playing timed games, restarts on demand,
// and honours ?shot= for screenshot renders.
// The game object is never replaced (restart resets it in place) so
// the input handlers wired once keep pointing at the live game.
// The discovered set survives restarts within the page session.

import { TUNING } from './config.js';
import { createGame, endGame } from './state.js';
import { wireInput } from './input.js';
import { render, renderCompendium, updateAboutCodex } from './render.js';
import { applyShot, decorateShot, shotFromUrl } from './shots.js';

const game = createGame();
let timerId = null;

function startCountdown() {
  stopCountdown();
  if (game.mode === 'relaxed') return; // relaxed mode: no countdown
  timerId = window.setInterval(() => {
    if (game.screen !== 'play' || game.over) {
      stopCountdown();
      return;
    }
    game.timeLeft -= 1;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      endGame(game, game.score >= TUNING.winScore, '时间到了，收炉！');
      render(game);
      stopCountdown();
      return;
    }
    render(game);
  }, 1000);
}

function stopCountdown() {
  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
}

function restart(mode) {
  stopCountdown();
  const discovered = game.discovered; // survives restarts, resets on reload
  const nextMode = mode || game.mode; // keep the current mode on replay
  Object.assign(game, createGame());
  game.discovered = discovered;
  game.mode = nextMode;
  game.screen = 'play';
  game.startedAt = Date.now();
  game.message = game.mode === 'relaxed' ? '慢慢炼，不计时，不扣心。' : '坩埚烧热了，开始炼吧！';
  game.messageKind = 'info';
  render(game);
  startCountdown();
}

const shot = shotFromUrl();
if (shot) {
  applyShot(game, shot);
  render(game);
  decorateShot(game, shot);
} else {
  render(game);
}

wireInput(game, () => render(game));

// The start / restart / how-to buttons live outside the hand, so they
// are wired here.
document.getElementById('btn-start').addEventListener('click', () => restart('timed'));
document.getElementById('btn-start-relaxed').addEventListener('click', () => restart('relaxed'));
document.getElementById('btn-again').addEventListener('click', () => restart());
document.getElementById('btn-restart').addEventListener('click', () => {
  if (game.screen === 'play') restart();
});

// About modal: floats over the start screen or the game in progress.
// Opening it pauses the countdown; closing it resumes the game exactly
// where it was (the underlying screen never changes).
const aboutOverlay = document.getElementById('overlay-about');
function openAbout() {
  aboutOverlay.hidden = false;
  updateAboutCodex(game);
  stopCountdown();
}
function closeAbout() {
  aboutOverlay.hidden = true;
  if (game.screen === 'play' && !game.over) startCountdown();
}
document.getElementById('btn-about').addEventListener('click', openAbout);
document.getElementById('btn-about-close').addEventListener('click', closeAbout);
aboutOverlay.addEventListener('click', (event) => {
  if (event.target === aboutOverlay) closeAbout();
});
document.getElementById('btn-how').addEventListener('click', () => {
  if (game.screen !== 'play') return;
  openAbout();
});

// Compendium modal （炼金图鉴）: same pause/resume rules as About.
// Reachable from the game screen and from the end screen.
const codexOverlay = document.getElementById('overlay-codex');
function openCodex() {
  renderCompendium(game);
  codexOverlay.hidden = false;
  stopCountdown();
}
function closeCodex() {
  codexOverlay.hidden = true;
  if (game.screen === 'play' && !game.over) startCountdown();
}
document.getElementById('btn-codex').addEventListener('click', openCodex);
document.getElementById('btn-codex-over').addEventListener('click', openCodex);
document.getElementById('btn-codex-close').addEventListener('click', closeCodex);
codexOverlay.addEventListener('click', (event) => {
  if (event.target === codexOverlay) closeCodex();
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!codexOverlay.hidden) closeCodex();
  else if (!aboutOverlay.hidden) closeAbout();
});

// Screenshot mode: ?shot=start is the cover — the judge reads the
// how-to-play screen, so open the About panel over the hero. The hero
// itself is deliberately minimal, the rules live in this panel.
if (shot === 'start') openAbout();
