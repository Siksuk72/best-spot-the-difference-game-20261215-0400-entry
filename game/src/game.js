// game.js — Moonlit Market: hunt ten changes in each twin picture.
// Click either panel (or move the keyboard lens and press Enter) to mark
// a difference; rings appear on both pictures at once. Wrong taps and
// hints cost time, streaks multiply points, three scenes raise the stakes.
import { SCENES, PANEL_W, PANEL_H } from './scenes.js';
import * as sfx from './audio.js';

const $ = (id) => document.getElementById(id);
const els = {
  sceneKicker: $('sceneKicker'), sceneName: $('sceneName'), sceneHint: $('sceneHint'),
  foundCount: $('foundCount'), leftCount: $('leftCount'), pips: $('pips'),
  score: $('scoreVal'), streak: $('streakVal'), time: $('timeVal'),
  timerFill: $('timerFill'), hintBtn: $('hintBtn'), hintCount: $('hintCount'),
  pauseBtn: $('pauseBtn'), restartBtn: $('restartBtn'), muteBtn: $('muteBtn'),
  message: $('message'), foundList: $('foundList'),
  overlay: $('overlay'), overlayKicker: $('overlayKicker'),
  overlayTitle: $('overlayTitle'), overlayText: $('overlayText'),
  overlayStars: $('overlayStars'), overlayButtons: $('overlayButtons'),
  tabs: [...document.querySelectorAll('#sceneTabs .tab')],
};
const panels = [$('panelA'), $('panelB')];
const panelCtx = panels.map((p) => p.getContext('2d'));

const state = {
  screen: 'title', // title | playing | paused | clear | timeout | win
  sceneIndex: 0,
  found: [], // diff indexes, in the order found
  score: 0,
  sceneScore: 0,
  streak: 0,
  bestStreak: 0,
  mistakes: 0,
  hintsLeft: 3,
  timeLeft: SCENES[0].time,
  timeTotal: SCENES[0].time,
  hintDiff: -1,
  hintUntil: 0,
  wrongMarks: [], // {x, y, panel, until}
  bursts: [], // {x, y, born, hue}
  lens: { x: PANEL_W / 2, y: PANEL_H / 2, panel: 1, visible: false },
  cleared: [false, false, false],
  stars: [0, 0, 0],
  lastTick: 0,
  shotMode: false,
};

// Pre-render each twin once per scene; the frame loop blits + decorates.
let twinCanvases = [null, null];
function renderTwins() {
  twinCanvases = [0, 1].map((variant) => {
    const cv = document.createElement('canvas');
    cv.width = PANEL_W; cv.height = PANEL_H;
    SCENES[state.sceneIndex].paint(cv.getContext('2d'), variant);
    return cv;
  });
}

function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function refreshHud() {
  const scene = SCENES[state.sceneIndex];
  const left = scene.diffs.length - state.found.length;
  els.sceneKicker.textContent = `SCENE ${state.sceneIndex + 1} OF ${SCENES.length}`;
  els.sceneName.textContent = scene.name;
  els.sceneHint.textContent = scene.blurb;
  els.foundCount.textContent = `${state.found.length} / ${scene.diffs.length} FOUND`;
  els.leftCount.textContent = left === 1 ? '1 LEFT' : `${left} LEFT`;
  els.pips.innerHTML = scene.diffs.map((_, i) =>
    `<i class="${state.found.includes(i) ? 'on' : ''}"></i>`).join('');
  els.score.textContent = state.score.toLocaleString('en-US');
  els.streak.textContent = `×${state.streak}`;
  els.time.textContent = fmtTime(state.timeLeft);
  els.time.classList.toggle('low', state.timeLeft <= 20 && state.screen === 'playing');
  const frac = Math.max(0, state.timeLeft / state.timeTotal);
  els.timerFill.style.width = `${frac * 100}%`;
  els.timerFill.classList.toggle('low', frac <= 0.16);
  els.hintCount.textContent = state.hintsLeft;
  els.hintBtn.disabled = state.screen !== 'playing' || state.hintsLeft <= 0;
  els.pauseBtn.textContent = state.screen === 'paused' ? '▶ Resume ' : '❚❚ Pause ';
  els.pauseBtn.insertAdjacentHTML('beforeend', '<kbd>P</kbd>');
  els.tabs.forEach((tab, i) => tab.classList.toggle('active', i === state.sceneIndex));
  els.foundList.innerHTML = state.found.map((d, order) =>
    `<span>${order + 1}. ${scene.diffs[d].label}</span>`).join('');
}

function setMessage(text) { els.message.textContent = text; }

/* ---------- drawing markers over the twins ---------- */
function drawPanel(panel, now) {
  const c = panelCtx[panel];
  const scene = SCENES[state.sceneIndex];
  c.drawImage(twinCanvases[panel], 0, 0);

  if (state.screen === 'paused') {
    c.fillStyle = 'rgba(16,18,48,0.72)';
    c.fillRect(0, 0, PANEL_W, PANEL_H);
    c.fillStyle = '#ffe9b8';
    c.font = 'bold 34px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('Paused', PANEL_W / 2, PANEL_H / 2);
    return;
  }

  // Hint ring: a breathing amber circle on both twins.
  if (state.hintDiff >= 0 && now < state.hintUntil) {
    const d = scene.diffs[state.hintDiff];
    const pulse = 1 + Math.sin(now / 160) * 0.14;
    c.beginPath(); c.arc(d.x, d.y, d.r * 1.25 * pulse, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(255,179,64,0.95)'; c.lineWidth = 4;
    c.setLineDash([10, 7]); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(d.x, d.y, d.r * 1.25 * pulse + 9, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(255,179,64,0.4)'; c.lineWidth = 7; c.stroke();
  }

  // Found markers: teal ring, check and order badge on BOTH panels.
  state.found.forEach((diffIndex, order) => {
    const d = scene.diffs[diffIndex];
    const ringR = Math.max(24, d.r * 0.82);
    c.beginPath(); c.arc(d.x, d.y, ringR, 0, Math.PI * 2);
    c.strokeStyle = '#0d7a6e'; c.lineWidth = 7; c.stroke();
    c.beginPath(); c.arc(d.x, d.y, ringR, 0, Math.PI * 2);
    c.strokeStyle = '#35d0ba'; c.lineWidth = 4; c.stroke();
    c.beginPath(); c.arc(d.x, d.y, ringR - 5, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.6; c.stroke();
    // check tick
    c.beginPath();
    c.moveTo(d.x - 10, d.y + 1); c.lineTo(d.x - 3, d.y + 8); c.lineTo(d.x + 11, d.y - 8);
    c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round';
    c.shadowColor = 'rgba(13,122,110,0.9)'; c.shadowBlur = 5; c.stroke(); c.shadowBlur = 0;
    // order badge
    const bx = d.x + ringR * 0.72, by = d.y - ringR * 0.72;
    c.beginPath(); c.arc(bx, by, 12, 0, Math.PI * 2);
    c.fillStyle = '#ffb340'; c.fill();
    c.strokeStyle = '#7a4a00'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#2a1802'; c.font = 'bold 13px Verdana, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(String(order + 1), bx, by + 0.5);
  });

  // Sparkle burst on the newest find.
  for (const b of state.bursts) {
    const age = (now - b.born) / 650;
    if (age >= 1) continue;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + b.hue;
      const dist = 14 + age * 46;
      const sx = b.x + Math.cos(a) * dist, sy = b.y + Math.sin(a) * dist;
      c.globalAlpha = 1 - age;
      c.beginPath(); c.arc(sx, sy, 3.4 * (1 - age) + 1, 0, Math.PI * 2);
      c.fillStyle = i % 2 ? '#ffd97a' : '#35d0ba'; c.fill();
    }
    c.globalAlpha = 1;
  }

  // Wrong taps: a red X that fades.
  for (const w of state.wrongMarks) {
    if (w.panel !== panel || now > w.until) continue;
    const a = Math.min(1, (w.until - now) / 350);
    c.globalAlpha = a;
    c.strokeStyle = '#ff4757'; c.lineWidth = 6; c.lineCap = 'round';
    c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 4;
    c.beginPath();
    c.moveTo(w.x - 13, w.y - 13); c.lineTo(w.x + 13, w.y + 13);
    c.moveTo(w.x + 13, w.y - 13); c.lineTo(w.x - 13, w.y + 13);
    c.stroke(); c.shadowBlur = 0; c.globalAlpha = 1;
  }

  // Keyboard lens: a magnifier crosshair on the active panel.
  if (state.lens.visible && state.lens.panel === panel && state.screen === 'playing') {
    const { x, y } = state.lens;
    c.beginPath(); c.arc(x, y, 26, 0, Math.PI * 2);
    c.strokeStyle = '#ffd97a'; c.lineWidth = 3.5; c.stroke();
    c.beginPath(); c.arc(x, y, 26, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(20,22,58,0.8)'; c.lineWidth = 7;
    c.globalCompositeOperation = 'destination-over'; c.stroke();
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = '#ffd97a'; c.lineWidth = 2.4; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - 36, y); c.lineTo(x - 14, y);
    c.moveTo(x + 14, y); c.lineTo(x + 36, y);
    c.moveTo(x, y - 36); c.lineTo(x, y - 14);
    c.moveTo(x, y + 14); c.lineTo(x, y + 36);
    c.stroke();
    c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fillStyle = '#ffd97a'; c.fill();
  }
}

function frame(now) {
  if (state.screen === 'playing' && !state.shotMode) {
    const dt = Math.min(0.1, (now - state.lastTick) / 1000 || 0);
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) { state.timeLeft = 0; onTimeout(); }
    refreshHud();
  }
  state.lastTick = now;
  state.bursts = state.bursts.filter((b) => now - b.born < 700);
  state.wrongMarks = state.wrongMarks.filter((w) => now <= w.until);
  drawPanel(0, now);
  drawPanel(1, now);
  requestAnimationFrame(frame);
}

/* ---------- game flow ---------- */
function startScene(index, keepScore) {
  state.sceneIndex = index;
  state.found = [];
  state.streak = 0;
  state.mistakes = 0;
  state.hintsLeft = 3;
  state.hintDiff = -1;
  state.wrongMarks = [];
  state.bursts = [];
  state.sceneScore = 0;
  if (!keepScore) { state.score = 0; state.cleared = [false, false, false]; state.stars = [0, 0, 0]; }
  state.timeTotal = SCENES[index].time;
  state.timeLeft = SCENES[index].time;
  state.screen = 'playing';
  els.overlay.hidden = true;
  renderTwins();
  setMessage(`Find all 10 differences in “${SCENES[index].name}”.`);
  refreshHud();
}

function showOverlay({ kicker, title, html, stars, buttons }) {
  els.overlayKicker.textContent = kicker;
  els.overlayTitle.textContent = title;
  els.overlayText.innerHTML = html;
  els.overlayStars.textContent = stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '';
  els.overlayButtons.innerHTML = '';
  for (const b of buttons) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = b.label;
    if (b.primary) btn.className = 'primary';
    btn.addEventListener('click', () => { sfx.unlockAudio(); sfx.playClick(); b.action(); });
    els.overlayButtons.appendChild(btn);
  }
  els.overlay.hidden = false;
  const first = els.overlayButtons.querySelector('button');
  if (first) first.focus();
}

function showTitle() {
  state.screen = 'title';
  renderTwins();
  refreshHud();
  showOverlay({
    kicker: 'A QUIET HUNT IN THREE PICTURES',
    title: 'Moonlit Market',
    html: 'Two pictures, side by side — almost twins. <b>Ten small changes</b> hide in each pair: ' +
      'a lantern recoloured, a cat gone missing, one gull too many.<br>' +
      'Click either picture to mark a find. Wrong taps cost <b>5 seconds</b>, hints cost <b>10</b>, ' +
      'and a hot streak multiplies your points. Clear all three scenes before the lanterns dim!',
    buttons: [
      { label: '▶ Start Scene 1 · Night Market', primary: true, action: () => startScene(0, false) },
      { label: 'Harbour Dawn', action: () => startScene(1, false) },
      { label: 'The Orangery', action: () => startScene(2, false) },
    ],
  });
}

function starsFor() {
  if (state.mistakes === 0 && state.timeLeft > state.timeTotal * 0.3) return 3;
  if (state.mistakes <= 3) return 2;
  return 1;
}

function onSceneClear() {
  const stars = starsFor();
  state.cleared[state.sceneIndex] = true;
  state.stars[state.sceneIndex] = stars;
  const timeBonus = Math.round(state.timeLeft) * 5;
  state.score += timeBonus;
  state.sceneScore += timeBonus;
  const allClear = state.cleared.every(Boolean);
  if (allClear) {
    state.screen = 'win';
    sfx.playWin();
    const totalStars = state.stars.reduce((a, b) => a + b, 0);
    showOverlay({
      kicker: 'ALL THREE PICTURES SOLVED',
      title: 'Master of the Market!',
      html: `Every last change found. Final score <b>${state.score.toLocaleString('en-US')}</b> · ` +
        `<b>${totalStars} of 9 stars</b> · best streak <b>×${state.bestStreak}</b>.<br>` +
        'The lanterns can dim now — nothing hides from you.',
      stars: Math.max(1, Math.round(totalStars / 3)),
      buttons: [
        { label: '↻ Play the whole hunt again', primary: true, action: () => startScene(0, false) },
        { label: 'Title screen', action: showTitle },
      ],
    });
    setMessage('All three scenes clear — 0 left anywhere. Splendid hunting!');
  } else {
    state.screen = 'clear';
    sfx.playClear();
    const next = state.cleared.findIndex((done) => !done);
    showOverlay({
      kicker: `SCENE ${state.sceneIndex + 1} CLEAR · 10 / 10 FOUND`,
      title: 'Every change found!',
      html: `“${SCENES[state.sceneIndex].name}” solved with <b>${fmtTime(state.timeLeft)}</b> to spare ` +
        `(+${timeBonus} time bonus). Scene score <b>${state.sceneScore.toLocaleString('en-US')}</b>, ` +
        `mistakes <b>${state.mistakes}</b>.`,
      stars,
      buttons: [
        { label: `▶ Next: ${SCENES[next].name}`, primary: true, action: () => startScene(next, true) },
        { label: 'Replay this scene', action: () => startScene(state.sceneIndex, true) },
      ],
    });
    setMessage('Scene clear — 10 / 10 found, 0 left.');
  }
  refreshHud();
}

function onTimeout() {
  state.screen = 'timeout';
  sfx.playTimeout();
  const left = SCENES[state.sceneIndex].diffs.length - state.found.length;
  showOverlay({
    kicker: 'THE LANTERNS HAVE DIMMED',
    title: 'Out of time',
    html: `You found <b>${state.found.length} of 10</b> in “${SCENES[state.sceneIndex].name}” — ` +
      `<b>${left} still hiding</b>. They are ringed in amber now; study them, then hunt again.`,
    buttons: [
      { label: '↻ Try this scene again', primary: true, action: () => startScene(state.sceneIndex, true) },
      { label: 'Title screen', action: showTitle },
    ],
  });
  // Reveal the unfound differences with a long hint ring each, in turn.
  const missing = SCENES[state.sceneIndex].diffs
    .map((_, i) => i).filter((i) => !state.found.includes(i));
  let step = 0;
  const reveal = () => {
    if (state.screen !== 'timeout' || step >= missing.length) return;
    state.hintDiff = missing[step++];
    state.hintUntil = performance.now() + 1100;
    setTimeout(reveal, 1150);
  };
  reveal();
  refreshHud();
}

/* ---------- marking a difference ---------- */
function markAt(x, y, panel) {
  if (state.screen !== 'playing') return;
  const scene = SCENES[state.sceneIndex];
  let best = -1, bestDist = Infinity;
  scene.diffs.forEach((d, i) => {
    if (state.found.includes(i)) return;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestDist) { best = i; bestDist = dist; }
  });
  if (best >= 0) {
    state.found.push(best);
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const points = 100 + (state.streak - 1) * 25;
    state.score += points;
    state.sceneScore += points;
    if (state.hintDiff === best) state.hintDiff = -1;
    const d = scene.diffs[best];
    state.bursts.push({ x: d.x, y: d.y, born: performance.now(), hue: best });
    sfx.playFind(state.streak);
    const left = scene.diffs.length - state.found.length;
    setMessage(left === 0
      ? `Found: ${d.label}! That was the last one.`
      : `Found: ${d.label}! +${points} · ${left} left.`);
    refreshHud();
    if (left === 0) onSceneClear();
  } else {
    state.streak = 0;
    state.mistakes += 1;
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.wrongMarks.push({ x, y, panel, until: performance.now() + 900 });
    sfx.playMiss();
    setMessage('Not there — the twins agree on that spot. −5 seconds.');
    refreshHud();
    if (state.timeLeft <= 0) onTimeout();
  }
}

function useHint() {
  if (state.screen !== 'playing' || state.hintsLeft <= 0) return;
  const scene = SCENES[state.sceneIndex];
  const missing = scene.diffs.map((_, i) => i).filter((i) => !state.found.includes(i));
  if (!missing.length) return;
  state.hintsLeft -= 1;
  state.timeLeft = Math.max(0, state.timeLeft - 10);
  state.hintDiff = missing[Math.floor(Math.random() * missing.length)];
  state.hintUntil = performance.now() + 2600;
  sfx.playHint();
  setMessage('The amber ring knows something… −10 seconds.');
  refreshHud();
  if (state.timeLeft <= 0) onTimeout();
}

function togglePause() {
  if (state.screen === 'playing') {
    state.screen = 'paused';
    setMessage('Paused — the pictures wait patiently.');
  } else if (state.screen === 'paused') {
    state.screen = 'playing';
    setMessage('Back to the hunt!');
  } else return;
  sfx.playClick();
  refreshHud();
}

/* ---------- input ---------- */
panels.forEach((canvas, panel) => {
  canvas.addEventListener('pointerdown', (ev) => {
    sfx.unlockAudio();
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) / rect.width * PANEL_W;
    const y = (ev.clientY - rect.top) / rect.height * PANEL_H;
    state.lens = { x, y, panel, visible: false };
    markAt(x, y, panel);
  });
});
els.hintBtn.addEventListener('click', () => { sfx.unlockAudio(); useHint(); });
els.pauseBtn.addEventListener('click', () => { sfx.unlockAudio(); togglePause(); });
els.restartBtn.addEventListener('click', () => { sfx.unlockAudio(); sfx.playClick(); startScene(state.sceneIndex, true); });
els.muteBtn.addEventListener('click', () => {
  sfx.setMuted(!sfx.isMuted());
  els.muteBtn.innerHTML = (sfx.isMuted() ? '♪ Muted ' : '♪ Sound ') + '<kbd>M</kbd>';
});
els.tabs.forEach((tab) => tab.addEventListener('click', () => {
  sfx.unlockAudio(); sfx.playClick();
  startScene(Number(tab.dataset.scene), true);
}));

const held = new Set();
window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) ev.preventDefault();
  sfx.unlockAudio();
  if (key === 'h') { useHint(); return; }
  if (key === 'p' || key === 'escape') { togglePause(); return; }
  if (key === 'r' && state.screen !== 'title') { startScene(state.sceneIndex, true); return; }
  if (key === 'm') { els.muteBtn.click(); return; }
  if (key === 'tab') {
    ev.preventDefault();
    state.lens.panel = 1 - state.lens.panel;
    state.lens.visible = true;
    return;
  }
  if ((key === 'enter' || key === ' ') && state.screen === 'playing') {
    state.lens.visible = true;
    markAt(state.lens.x, state.lens.y, state.lens.panel);
    return;
  }
  held.add(key);
  if (state.screen === 'playing') moveLens();
});
window.addEventListener('keyup', (ev) => held.delete(ev.key.toLowerCase()));

function moveLens() {
  const step = held.has('shift') ? 26 : 13;
  let moved = false;
  if (held.has('arrowleft') || held.has('a')) { state.lens.x -= step; moved = true; }
  if (held.has('arrowright') || held.has('d')) { state.lens.x += step; moved = true; }
  if (held.has('arrowup') || held.has('w')) { state.lens.y -= step; moved = true; }
  if (held.has('arrowdown') || held.has('s')) { state.lens.y += step; moved = true; }
  if (moved) {
    state.lens.visible = true;
    state.lens.x = Math.max(8, Math.min(PANEL_W - 8, state.lens.x));
    state.lens.y = Math.max(8, Math.min(PANEL_H - 8, state.lens.y));
  }
}
setInterval(() => { if (state.screen === 'playing' && held.size) moveLens(); }, 50);

/* ---------- screenshot staging (?shot=…) plays by the real rules ---------- */
function stageShot(name) {
  state.shotMode = true;
  const find = (diffIndex) => {
    const d = SCENES[state.sceneIndex].diffs[diffIndex];
    markAt(d.x, d.y, 1);
  };
  if (name === 'cover') {
    startScene(0, false);
    [1, 5, 3, 7].forEach(find); // lantern, sign, cat, apples
    state.timeLeft = 96;
    state.lens = { x: 386, y: 300, panel: 1, visible: true };
    setMessage('Found: The apples! +175 · 6 left — keep hunting.');
  } else if (name === 'harbour') {
    startScene(1, true);
    state.score = 1250;
    [0, 3, 9, 6].forEach(find); // sun, sail, emblem, buoy
    state.hintsLeft = 2;
    state.hintDiff = 2; // ring the lighthouse lamp
    state.hintUntil = performance.now() + 60_000;
    state.timeLeft = 88;
    setMessage('The amber ring knows something… −10 seconds.');
  } else if (name === 'orangery') {
    startScene(2, true);
    state.score = 2480;
    [0, 3, 9, 5, 2].forEach(find); // butterfly, roses, stained glass, bird, pot
    state.timeLeft = 121;
    state.lens = { x: 210, y: 394, panel: 1, visible: true };
    setMessage('Found: The big plant pot! +200 · 5 left.');
  } else if (name === 'win') {
    startScene(0, false);
    state.cleared = [true, true, false];
    state.stars = [3, 2, 0];
    state.score = 3610;
    startScene(2, true);
    state.cleared = [true, true, false];
    state.stars = [3, 2, 0];
    state.timeLeft = 74;
    for (let i = 0; i < 10; i++) find(i); // real finds → real win screen
    refreshHud();
  }
  refreshHud();
  document.body.dataset.shotReady = name;
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot); else showTitle();
refreshHud();
requestAnimationFrame(frame);
