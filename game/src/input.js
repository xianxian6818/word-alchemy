// input.js — mouse, touch-drag and keyboard controls for Word Alchemy.
// Click a tile (or press 1-6) to put it in the cauldron; click again to
// take it out. Or drag a tile into a cauldron slot. Enter fuses,
// H hints, S shuffles the hand, R restarts.

import { fuseSelected, useHint } from './state.js';
import { playForge, playPick, playSuccess, playWin, playWrong } from './sound.js';
import { celebrateForge, shakeCauldron } from './render.js';
import { shuffle } from './words.js';

const DRAG_THRESHOLD = 8; // px of movement before a press becomes a drag

export function wireInput(game, render) {
  const handEl = document.getElementById('hand');
  const slots = [document.getElementById('slot-1'), document.getElementById('slot-2')];

  function pickTile(tile) {
    if (game.screen !== 'play' || game.over) return;
    const at = game.selected.indexOf(tile.id);
    if (at !== -1) {
      game.selected.splice(at, 1);
    } else if (game.selected.length < 2) {
      game.selected.push(tile.id);
      playPick();
    } else {
      game.selected = [game.selected[1], tile.id];
      playPick();
    }
    game.hintPair = null;
    render(game);
  }

  /** Drop a tile into cauldron slot i (0 or 1), keeping the other tile. */
  function placeInSlot(tile, i) {
    if (game.screen !== 'play' || game.over) return;
    const rest = game.selected.filter((id) => id !== tile.id);
    if (i === 0) game.selected = [tile.id, rest[0]].filter(Boolean);
    else game.selected = [rest[0], tile.id].filter(Boolean);
    game.hintPair = null;
    playPick();
    render(game);
  }

  handEl.addEventListener('click', (event) => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    const btn = event.target.closest('[data-tile-id]');
    if (!btn) return;
    const tile = game.hand.find((t) => t.id === btn.dataset.tileId);
    if (tile) pickTile(tile);
  });

  // --- Drag a tile into the cauldron (pointer events: mouse + touch). ---
  let drag = null; // { tile, ghost, btn, startX, startY, active }
  let suppressClick = false;

  function slotAt(x, y) {
    for (let i = 0; i < slots.length; i++) {
      const r = slots[i].getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return i;
    }
    return -1;
  }

  handEl.addEventListener('pointerdown', (event) => {
    const btn = event.target.closest('[data-tile-id]');
    if (!btn || game.screen !== 'play' || game.over) return;
    const tile = game.hand.find((t) => t.id === btn.dataset.tileId);
    if (!tile) return;
    drag = { tile, btn, startX: event.clientX, startY: event.clientY, active: false, ghost: null };
  });

  document.addEventListener('pointermove', (event) => {
    if (!drag) return;
    if (!drag.active) {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < DRAG_THRESHOLD) return;
      drag.active = true;
      const ghost = document.createElement('div');
      ghost.className = 'ghost';
      const word = document.createElement('span');
      word.className = 'tile-word';
      word.textContent = drag.tile.text;
      const zh = document.createElement('span');
      zh.className = 'tile-zh';
      zh.textContent = drag.tile.zh;
      ghost.append(word, zh);
      document.body.appendChild(ghost);
      drag.ghost = ghost;
      drag.btn.classList.add('dragging');
    }
    drag.ghost.style.left = `${event.clientX}px`;
    drag.ghost.style.top = `${event.clientY}px`;
    const over = slotAt(event.clientX, event.clientY);
    slots.forEach((slot, i) => slot.classList.toggle('drop-ready', i === over));
  });

  function endDrag(event) {
    if (!drag) return;
    const wasDragging = drag.active;
    if (wasDragging) {
      // Only a real pointerup is followed by a click event to suppress;
      // a cancel produces no click, so leave the flag alone.
      if (event.type === 'pointerup') suppressClick = true;
      const over = slotAt(event.clientX, event.clientY);
      if (over !== -1) placeInSlot(drag.tile, over);
      drag.ghost.remove();
      drag.btn.classList.remove('dragging');
      slots.forEach((slot) => slot.classList.remove('drop-ready'));
    }
    drag = null;
  }

  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);

  document.getElementById('btn-fuse').addEventListener('click', () => {
    if (game.selected.length !== 2) return;
    const ok = fuseSelected(game);
    if (ok) {
      playForge();
      playSuccess();
      celebrateForge(game);
    } else {
      playWrong();
      shakeCauldron();
    }
    if (game.over?.won) playWin();
    render(game);
  });

  document.getElementById('btn-hint').addEventListener('click', () => {
    if (useHint(game)) render(game);
  });

  document.getElementById('btn-shuffle').addEventListener('click', () => {
    if (game.screen !== 'play' || game.over) return;
    game.hand = shuffle(game.hand);
    game.message = '🔀 词牌洗过了，再看一遍';
    game.messageKind = 'info';
    render(game);
  });

  document.getElementById('btn-sound').addEventListener('click', (event) => {
    const btn = event.currentTarget;
    const muted = btn.dataset.muted !== 'true';
    btn.dataset.muted = String(muted);
    btn.textContent = muted ? '🔇 静音' : '🔊 声音';
    import('./sound.js').then((m) => m.setMuted(muted));
  });

  document.addEventListener('keydown', (event) => {
    // While a modal floats above the game, keys belong to it:
    // Esc closes it (wired in main.js); nothing else acts.
    if (!document.getElementById('overlay-about').hidden) return;
    if (!document.getElementById('overlay-codex').hidden) return;
    if (game.screen === 'start' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      document.getElementById('btn-start').click();
      return;
    }
    if (game.screen !== 'play' || game.over) return;
    if (event.key >= '1' && event.key <= '6') {
      const tile = game.hand[Number(event.key) - 1];
      if (tile) pickTile(tile);
    } else if (event.key === 'Enter') {
      document.getElementById('btn-fuse').click();
    } else if (event.key === 'h' || event.key === 'H') {
      document.getElementById('btn-hint').click();
    } else if (event.key === 's' || event.key === 'S') {
      document.getElementById('btn-shuffle').click();
    }
  });
}
