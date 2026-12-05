// render.js — draws the game state into the DOM. No game logic here:
// every number and word on screen comes from state.js.
// Also owns the juice helpers (forge celebration, cauldron shake) and
// the discovery compendium (炼金图鉴) rendering.

import { COMPOUNDS, STAGES, TUNING } from './config.js';
import { comboMultiplier, stageName, stageTagline } from './state.js';

const $ = (id) => document.getElementById(id);

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function render(game) {
  const relaxed = game.mode === 'relaxed';

  // Header stats. In relaxed mode the countdown is gone: the time stat
  // becomes a mode label, and the lives stat shows unlimited.
  $('stat-stage').textContent = `${stageName(game)} · ${stageTagline(game)}`;
  $('stat-time-label').textContent = relaxed ? '模式' : '时间';
  $('stat-time').textContent = relaxed ? '🌿 轻松' : fmtTime(Math.max(0, game.timeLeft));
  $('stat-time').classList.toggle('urgent', !relaxed && game.timeLeft <= 30 && game.screen === 'play');
  $('stat-score').textContent = String(game.score);
  $('stat-lives-label').textContent = relaxed ? '失误' : '坩埚';
  $('stat-lives').textContent = relaxed ? '不限' : '❤'.repeat(Math.max(0, game.lives)) + '·'.repeat(Math.max(0, TUNING.lives - game.lives));
  $('stat-fusions').textContent = `${game.fusions}/${TUNING.fusionsPerGame}`;
  $('stat-combo').textContent = game.streak > 1 ? `连炼 x${comboMultiplier(game.streak - 1).toFixed(1)}` : '连炼 —';

  // Cauldron slots: the two selected tiles, or empty placeholders.
  const slots = [$('slot-1'), $('slot-2')];
  slots.forEach((slot, i) => {
    const tile = game.selected[i] ? game.hand.find((t) => t.id === game.selected[i]) : null;
    slot.textContent = tile ? tile.text : i === 0 ? '选一块' : '再选一块';
    slot.classList.toggle('filled', Boolean(tile));
  });
  $('btn-fuse').disabled = game.selected.length !== 2 || game.screen !== 'play' || Boolean(game.over);

  // Result bubble: shows the last forged word (shrunk to fit long words).
  const result = $('result');
  if (game.lastForge) {
    const w = game.lastForge.word;
    result.textContent = w;
    result.style.fontSize = w.length <= 7 ? '26px' : w.length <= 10 ? '20px' : '16px';
    result.classList.add('show-word');
  } else {
    result.textContent = '？';
    result.style.fontSize = '';
    result.classList.remove('show-word');
  }

  // Feedback line.
  const msg = $('message');
  msg.textContent = game.message || '点两块词牌放进坩埚，炼出一个真正的复合词！';
  msg.className = `message ${game.messageKind || ''}`;

  // Hand tiles.
  const handEl = $('hand');
  handEl.innerHTML = '';
  game.hand.forEach((tile, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile';
    btn.dataset.tileId = tile.id;
    btn.dataset.index = String(index + 1);
    if (game.selected.includes(tile.id)) btn.classList.add('selected');
    if (game.hintPair?.includes(tile.id)) btn.classList.add('hinted');
    if (game.screen !== 'play' || game.over) btn.disabled = true;
    const word = document.createElement('span');
    word.className = 'tile-word';
    word.textContent = tile.text;
    const zh = document.createElement('span');
    zh.className = 'tile-zh';
    zh.textContent = tile.zh;
    const key = document.createElement('span');
    key.className = 'tile-key';
    key.textContent = String(index + 1);
    btn.append(word, zh, key);
    handEl.appendChild(btn);
  });

  // Forged words shelf.
  const shelf = $('forged');
  shelf.innerHTML = '';
  if (game.forged.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = '炼成的词会出现在这里';
    shelf.appendChild(li);
  } else {
    for (const f of game.forged) {
      const li = document.createElement('li');
      li.innerHTML = '';
      const w = document.createElement('b');
      w.textContent = f.word;
      const z = document.createElement('span');
      z.textContent = ` ${f.zh} · +${f.points}`;
      li.append(w, z);
      shelf.appendChild(li);
    }
  }

  // Goal box text depends on the mode.
  $('goal-text').textContent = relaxed
    ? '没有时间限制，炼错也不扣心。炼成 10 个词就收炉，分数照样算——慢慢炼，把 129 个词都收进图鉴！'
    : `150 秒内炼成 ${TUNING.fusionsPerGame} 个词，拿到 ${TUNING.winScore} 分，成为炼金大师。炼错 3 次坩埚就凉了。连续炼成有连炼加分，最高 x2.0；获胜时剩余时间每秒 +2 分。`;

  $('btn-hint').textContent = `💡 提示（${game.hintsLeft}）`;
  $('btn-hint').disabled = game.hintsLeft <= 0 || game.screen !== 'play' || Boolean(game.over);

  // Overlays.
  $('overlay-start').hidden = game.screen !== 'start';
  $('overlay-over').hidden = game.screen !== 'over';
  if (game.screen === 'over' && game.over) {
    const won = game.over.won;
    $('over-title').textContent = won === null ? '🌿 放松完成' : won ? '🏆 炼金大师！' : '💔 坩埚凉了';
    $('over-score').textContent = `${game.score} 分`;
    $('over-detail').textContent = won === null
      ? `炼成 ${game.fusions} 个词，不赶时间，慢慢炼。图鉴累计已发现 ${game.discovered.size} / ${COMPOUNDS.length} 个词。`
      : won
        ? `目标 ${TUNING.winScore} 分已达成，炼成 ${game.fusions} 个词，剩余时间奖励 +${game.over.timeBonus} 分。`
        : `${game.over.reason}。目标 ${TUNING.winScore} 分，你得了 ${game.score} 分，再炼一次？`;
    const best = $('over-best');
    best.innerHTML = '';
    for (const f of game.forged.slice(0, 5)) {
      const li = document.createElement('li');
      const w = document.createElement('b');
      w.textContent = f.word;
      const z = document.createElement('span');
      z.textContent = ` ${f.zh} · +${f.points}`;
      li.append(w, z);
      best.appendChild(li);
    }
  }

  // Keep the compendium fresh while it is open (count-change guard so
  // rebuilding never resets the reader's scroll position).
  const codex = $('overlay-codex');
  if (codex && !codex.hidden && game.discovered.size !== lastCodexCount) {
    renderCompendium(game);
  }
}

// --- Discovery compendium （炼金图鉴） ------------------------------------

/** Keep the About panel's codex progress bar in sync with the game.
 * Called whenever the About panel opens; in screenshot mode the game
 * carries the deterministic 37/129 seed, in normal play the real count. */
export function updateAboutCodex(game) {
  const fill = $('about-codex-fill');
  const label = $('about-codex-label');
  if (!fill || !label) return;
  const total = COMPOUNDS.length;
  const n = game.discovered.size;
  fill.style.width = `${((n / total) * 100).toFixed(1)}%`;
  label.textContent = `图鉴 ${n} / ${total} 已发现`;
}

let lastCodexCount = -1;

/** Stage index of a compound, from its position in the list. */
function stageOfIndex(index) {
  return index < 43 ? 0 : index < 86 ? 1 : 2;
}

export function renderCompendium(game) {
  const list = $('codex-list');
  if (!list) return;
  lastCodexCount = game.discovered.size;
  $('codex-count').textContent = `已发现 ${game.discovered.size} / ${COMPOUNDS.length}`;
  list.innerHTML = '';
  STAGES.forEach((stage, s) => {
    const section = document.createElement('section');
    section.className = 'codex-stage';
    const found = COMPOUNDS.filter((c, i) => stageOfIndex(i) === s && game.discovered.has(c.word)).length;
    const h = document.createElement('h3');
    h.textContent = `${stage.name} · ${found} / 43`;
    section.appendChild(h);
    const ul = document.createElement('ul');
    ul.className = 'codex-entries';
    COMPOUNDS.forEach((c, i) => {
      if (stageOfIndex(i) !== s) return;
      const li = document.createElement('li');
      if (game.discovered.has(c.word)) {
        li.className = 'found';
        const w = document.createElement('b');
        w.textContent = c.word;
        const z = document.createElement('span');
        z.textContent = ` ${c.zh}`;
        const p = document.createElement('small');
        p.textContent = `${c.partsZh[0]} + ${c.partsZh[1]}`;
        li.append(w, z, p);
      } else {
        // Word hidden; only the two part-meanings tease the answer.
        li.className = 'locked';
        const w = document.createElement('b');
        w.textContent = '???';
        const p = document.createElement('small');
        p.textContent = `${c.partsZh[0]} + ${c.partsZh[1]}`;
        li.append(w, p);
      }
      ul.appendChild(li);
    });
    section.appendChild(ul);
    list.appendChild(section);
  });
}

// --- Juice -----------------------------------------------------------------

const PARTICLE_COUNT = 12;

/** Forge celebration: cauldron flash + particle burst + floating score. */
export function celebrateForge(game) {
  const cauldron = document.querySelector('.cauldron');
  const result = $('result');
  if (!cauldron || !game.lastForge) return;
  cauldron.classList.remove('bubbling');
  void cauldron.offsetWidth; // restart the animation
  cauldron.classList.add('bubbling');
  window.setTimeout(() => cauldron.classList.remove('bubbling'), 600);
  if (result) {
    result.classList.remove('pop');
    void result.offsetWidth;
    result.classList.add('pop');
    window.setTimeout(() => result.classList.remove('pop'), 550);
  }
  // Particle burst: small gold/orange dots flying out of the cauldron.
  const rect = cauldron.getBoundingClientRect?.();
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const p = document.createElement('span');
    p.className = 'particle';
    const angle = (i / PARTICLE_COUNT) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 46 + Math.random() * 42;
    p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    p.style.setProperty('--dy', `${Math.sin(angle) * dist - 34}px`);
    p.style.left = rect ? `${rect.width / 2}px` : '50%';
    p.style.top = rect ? `${rect.height / 2}px` : '50%';
    cauldron.appendChild(p);
    window.setTimeout(() => p.remove(), 620);
  }
  // Floating "+N分" rising out of the cauldron.
  const float = document.createElement('span');
  float.className = 'float-score';
  float.textContent = `+${game.lastForge.points}分`;
  float.style.left = rect ? `${rect.width / 2}px` : '50%';
  cauldron.appendChild(float);
  window.setTimeout(() => float.remove(), 620);
}

/** Wrong fuse: a gentle shake of the cauldron. */
export function shakeCauldron() {
  const cauldron = document.querySelector('.cauldron');
  if (!cauldron) return;
  cauldron.classList.remove('shake');
  void cauldron.offsetWidth;
  cauldron.classList.add('shake');
  window.setTimeout(() => cauldron.classList.remove('shake'), 450);
}
