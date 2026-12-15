// scenes.js — three hand-painted canvas pictures, each drawn twice.
// paint(ctx, variant): variant 0 is the original, variant 1 carries the
// ten changes listed in diffs[]. Everything is procedural: gradients,
// seeded starfields and leaf clusters, no image files. Random detail is
// precomputed once per scene so both twins share every speck that is not
// a deliberate difference.

export const PANEL_W = 600;
export const PANEL_H = 450;

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function scatter(seed, n, x0, y0, x1, y1, r0, r1) {
  const rnd = seeded(seed);
  return Array.from({ length: n }, () => ({
    x: x0 + rnd() * (x1 - x0), y: y0 + rnd() * (y1 - y0),
    r: r0 + rnd() * (r1 - r0), a: 0.35 + rnd() * 0.65, rot: rnd() * Math.PI,
  }));
}
function rr(c, x, y, w, h, rad) {
  c.beginPath();
  c.roundRect(x, y, w, h, rad);
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, rot, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fillStyle = fill; c.fill();
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fillStyle = fill; c.fill();
}
function line(c, x0, y0, x1, y1, stroke, width) {
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
  c.strokeStyle = stroke; c.lineWidth = width; c.lineCap = 'round'; c.stroke();
}
function vgrad(c, y0, y1, stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
function star4(c, x, y, r, fill) {
  poly(c, [[x, y - r], [x + r * 0.28, y - r * 0.28], [x + r, y], [x + r * 0.28, y + r * 0.28],
    [x, y + r], [x - r * 0.28, y + r * 0.28], [x - r, y], [x - r * 0.28, y - r * 0.28]], fill);
}
function heart(c, x, y, r, fill) {
  c.beginPath();
  c.moveTo(x, y + r * 0.85);
  c.bezierCurveTo(x - r * 1.25, y, x - r * 0.62, y - r, x, y - r * 0.32);
  c.bezierCurveTo(x + r * 0.62, y - r, x + r * 1.25, y, x, y + r * 0.85);
  c.fillStyle = fill; c.fill();
}
function lantern(c, x, y, r, body, rib) {
  glow(c, x, y, r * 3.1, 'rgba(255,190,90,0.30)');
  ell(c, x, y, r * 0.82, r, 0, body);
  c.strokeStyle = rib; c.lineWidth = 1.4;
  for (const k of [-0.55, -0.27, 0, 0.27, 0.55]) {
    c.beginPath(); c.ellipse(x, y, Math.abs(k) * r * 1.45 + 1.5, r, 0, 0, Math.PI * 2); c.stroke();
  }
  rr(c, x - r * 0.42, y - r - 4, r * 0.84, 6, 2); c.fillStyle = '#5a3a1a'; c.fill();
  rr(c, x - r * 0.42, y + r - 2, r * 0.84, 6, 2); c.fill();
  line(c, x, y + r + 4, x, y + r + 15, '#e8b34b', 2);
  circ(c, x, y + r + 17, 3, '#e8b34b');
}
function jar(c, x, y, w, h, body, lid) {
  rr(c, x - w / 2, y - h, w, h, w * 0.32); c.fillStyle = body; c.fill();
  ell(c, x - w * 0.2, y - h * 0.62, w * 0.13, h * 0.3, 0.15, 'rgba(255,255,255,0.35)');
  rr(c, x - w * 0.34, y - h - 6, w * 0.68, 8, 3); c.fillStyle = lid; c.fill();
}
function crate(c, x, y, w, h, wood) {
  rr(c, x, y, w, h, 3); c.fillStyle = wood; c.fill();
  c.strokeStyle = 'rgba(60,32,10,0.55)'; c.lineWidth = 2;
  c.strokeRect(x + 2, y + 2, w - 4, h - 4);
  line(c, x, y + h / 2, x + w, y + h / 2, 'rgba(60,32,10,0.5)', 2);
  line(c, x + 3, y + h - 3, x + w - 3, y + 3, 'rgba(60,32,10,0.35)', 2);
}
function leafCluster(c, cx, cy, spread, leaves, greens) {
  for (const lf of leaves) {
    const x = cx + (lf.x - 0.5) * spread * 2;
    const y = cy + (lf.y - 0.5) * spread * 1.25;
    ell(c, x, y, lf.r * 1.9, lf.r * 0.72, lf.rot, greens[Math.floor(lf.a * greens.length) % greens.length]);
  }
}
const unitLeaves = (seed, n) => {
  const rnd = seeded(seed);
  return Array.from({ length: n }, () => ({ x: rnd(), y: rnd(), r: 5 + rnd() * 8, a: rnd(), rot: rnd() * Math.PI }));
};

/* ================= Scene 1 · Lantern Row at Night ================= */
const marketStars = scatter(7101, 130, 4, 4, 596, 205, 0.7, 2.1);
const cobbles = scatter(7102, 90, 6, 398, 594, 446, 7, 17);
const herbs = unitLeaves(7103, 26);

function paintMarket(c, v) {
  c.fillStyle = vgrad(c, 0, 450, [[0, '#171a45'], [0.45, '#2b2a63'], [0.72, '#4a3068'], [1, '#2a1e40']]);
  c.fillRect(0, 0, 600, 450);
  for (const s of marketStars) { c.globalAlpha = s.a; circ(c, s.x, s.y, s.r, '#fff3cf'); }
  c.globalAlpha = 1;
  star4(c, 70, 46, 7, '#ffe9b8'); star4(c, 318, 34, 6, '#ffe9b8'); star4(c, 430, 66, 5, '#d8f6ef');

  // Moon — difference 1: full in A, crescent in B.
  glow(c, 514, 62, 78, 'rgba(255,220,140,0.42)');
  circ(c, 514, 62, 31, '#ffe9a8');
  circ(c, 503, 52, 6, 'rgba(214,164,84,0.55)');
  circ(c, 524, 74, 4.5, 'rgba(214,164,84,0.5)');
  if (v === 1) circ(c, 496, 50, 27, '#23245a');

  // Rooftops and lit windows behind the stalls.
  poly(c, [[0, 215], [0, 128], [58, 102], [118, 128], [118, 215]], '#1d1f47');
  poly(c, [[402, 215], [402, 118], [472, 92], [542, 118], [600, 100], [600, 215]], '#1d1f47');
  const winCols = ['#ffd97a', '#ffb340', '#9ff0e2'];
  let wi = 0;
  for (const bx of [18, 48, 78]) for (const by of [142, 172]) {
    c.fillStyle = winCols[wi++ % 3]; c.globalAlpha = 0.92;
    rr(c, bx, by, 15, 20, 3); c.fill(); c.globalAlpha = 1;
    line(c, bx + 7.5, by, bx + 7.5, by + 20, 'rgba(30,24,60,0.7)', 2);
  }
  for (const bx of [424, 486, 548]) for (const by of [132, 166]) {
    const isDiffWindow = bx === 486 && by === 132; // difference 9
    c.fillStyle = isDiffWindow && v === 1 ? '#2c2f5e' : winCols[wi++ % 3];
    rr(c, bx, by, 17, 23, 3); c.fill();
    line(c, bx + 8.5, by, bx + 8.5, by + 23, 'rgba(30,24,60,0.7)', 2);
    line(c, bx, by + 11, bx + 17, by + 11, 'rgba(30,24,60,0.7)', 2);
  }

  // Two strings of bunting and paper lanterns.
  const stringPts = (x0, y0, x1, y1, sag, n) => Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag];
  });
  const wire = (pts) => {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts) c.lineTo(p[0], p[1]);
    c.strokeStyle = 'rgba(240,220,180,0.55)'; c.lineWidth = 1.6; c.stroke();
  };
  const flags = stringPts(8, 66, 592, 52, 44, 25);
  wire(flags);
  const flagCols = ['#ff6b81', '#ffb340', '#35d0ba', '#b388ff', '#ffd97a'];
  flags.forEach((p, i) => {
    if (i % 2 === 0) return;
    if (v === 1 && i === 17) return; // difference 7: one flag gone (near x=382)
    poly(c, [[p[0] - 9, p[1]], [p[0] + 9, p[1]], [p[0], p[1] + 19]], flagCols[i % flagCols.length]);
  });
  const lamps = stringPts(20, 118, 580, 104, 30, 9);
  wire(lamps);
  const lampCols = [['#ff5a5a', '#c22f3d'], ['#ffb340', '#c9741a'], ['#ff8fb2', '#c24a72'], ['#ffd97a', '#c99a2e']];
  lamps.forEach((p, i) => {
    if (i === 1) { // difference 2: the second lantern changes colour
      lantern(c, p[0], p[1] + 22, 17, v === 0 ? '#ff5a5a' : '#1fc8b4', v === 0 ? '#c22f3d' : '#0d7a6e');
    } else {
      const col = lampCols[i % lampCols.length];
      lantern(c, p[0], p[1] + 20, 14, col[0], col[1]);
    }
  });

  // Round hanging sign — difference 6: star in A, heart in B.
  line(c, 196, 128, 196, 146, '#8a6a35', 3);
  circ(c, 196, 170, 25, '#3a2a5e');
  c.beginPath(); c.arc(196, 170, 25, 0, Math.PI * 2);
  c.strokeStyle = '#ffb340'; c.lineWidth = 3.5; c.stroke();
  c.beginPath(); c.arc(196, 170, 19, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(255,217,122,0.5)'; c.lineWidth = 1.5; c.stroke();
  if (v === 0) star4(c, 196, 170, 13, '#ffd97a'); else heart(c, 196, 170, 12, '#ff6b81');

  // Three market stalls.
  const stall = (x, w, stripeA, stripeB, counter) => {
    // posts and shadowed interior
    c.fillStyle = '#241c44'; c.fillRect(x + 6, 238, w - 12, 96);
    glow(c, x + w / 2, 286, w * 0.55, 'rgba(255,180,80,0.20)');
    line(c, x + 10, 232, x + 10, 392, '#6b4423', 7);
    line(c, x + w - 10, 232, x + w - 10, 392, '#6b4423', 7);
    // striped awning with scalloped hem
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? stripeA : stripeB;
      const sx = x - 6 + (w + 12) * i / 8;
      poly(c, [[sx, 244], [sx + (w + 12) / 8, 244], [sx + (w + 12) / 8 - 7, 204], [sx + 7, 204]], c.fillStyle);
      ell(c, sx + (w + 12) / 16, 244, (w + 12) / 16, 7, 0, c.fillStyle);
    }
    line(c, x - 6, 204, x + w + 6, 204, 'rgba(0,0,0,0.25)', 3);
    // counter with plank lines
    rr(c, x, 330, w, 62, 5); c.fillStyle = counter; c.fill();
    for (let px = x + 18; px < x + w - 6; px += 22) line(c, px, 334, px, 388, 'rgba(50,28,8,0.4)', 2);
    rr(c, x - 4, 324, w + 8, 12, 4); c.fillStyle = '#8a5a2e'; c.fill();
  };
  stall(26, 164, '#ff6b81', '#fff1d6', '#7a4a24');
  // difference 3: the middle awning swaps rose for teal
  stall(218, 164, v === 0 ? '#e84a6f' : '#159a8c', '#fff1d6', '#6e3f20');
  stall(410, 164, '#7a5fd0', '#ffe9b8', '#7a4a24');

  // Left stall: spice jars — difference 5: the tall blue jar vanishes.
  jar(c, 52, 326, 26, 44, '#e07f2e', '#5a3a1a');
  if (v === 0) jar(c, 84, 326, 30, 62, '#2e7fd0', '#ffd97a');
  jar(c, 116, 326, 26, 40, '#c22f3d', '#5a3a1a');
  jar(c, 146, 326, 24, 52, '#35a06b', '#ffd97a');
  jar(c, 172, 326, 20, 34, '#b388ff', '#5a3a1a');
  for (const [sx, col] of [[52, '#ffb340'], [116, '#ffd97a'], [146, '#9ff0e2']]) {
    ell(c, sx, 330, 15, 6, 0, col); // little spice mounds in bowls
    poly(c, [[sx - 16, 330], [sx + 16, 330], [sx + 9, 340], [sx - 9, 340]], '#4a3068');
  }
  // Middle stall: hanging herbs, bottles, steaming pots.
  leafCluster(c, 258, 272, 30, herbs, ['#2e8f5b', '#35a06b', '#57c785', '#1f6e44']);
  leafCluster(c, 344, 272, 30, herbs, ['#2e8f5b', '#57c785', '#35a06b', '#1f6e44']);
  for (let i = 0; i < 6; i++) {
    const bx = 240 + i * 24;
    jar(c, bx, 326, 17, 34 + (i % 3) * 8, ['#1fc8b4', '#ffb340', '#ff6b81'][i % 3], '#3a2a1a');
  }
  for (const px of [272, 322]) {
    ell(c, px, 322, 21, 9, 0, '#3c3f6e');
    ell(c, px, 318, 18, 7, 0, '#ffd97a');
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(px - 6, 308);
    c.bezierCurveTo(px - 12, 296, px + 2, 290, px - 4, 278); c.stroke();
    c.beginPath(); c.moveTo(px + 7, 308);
    c.bezierCurveTo(px + 1, 296, px + 13, 290, px + 7, 280); c.stroke();
  }
  // Right stall: fabric bolts and the cat — difference 4.
  for (let i = 0; i < 5; i++) {
    const bx = 428 + i * 27;
    rr(c, bx, 262, 20, 64, 8);
    c.fillStyle = ['#ff6b81', '#35d0ba', '#ffb340', '#b388ff', '#ffd97a'][i]; c.fill();
    ell(c, bx + 10, 262, 10, 5, 0, 'rgba(255,255,255,0.45)');
    line(c, bx + 4, 292, bx + 16, 292, 'rgba(0,0,0,0.22)', 3);
  }
  if (v === 0) {
    // a ginger cat sitting on the counter, tail curled
    ell(c, 540, 314, 17, 13, 0, '#e8873a');
    circ(c, 540, 292, 12.5, '#f09644');
    poly(c, [[530, 286], [531, 272], [539, 281]], '#f09644');
    poly(c, [[550, 286], [549, 272], [541, 281]], '#f09644');
    poly(c, [[532, 283], [533, 276], [537, 281]], '#ffb2c2');
    poly(c, [[548, 283], [547, 276], [543, 281]], '#ffb2c2');
    circ(c, 535.5, 292, 1.9, '#2a1a10'); circ(c, 544.5, 292, 1.9, '#2a1a10');
    poly(c, [[538.5, 297], [541.5, 297], [540, 299.5]], '#c24a72');
    c.beginPath(); c.arc(556, 318, 11, Math.PI * 0.9, Math.PI * 1.9);
    c.strokeStyle = '#e8873a'; c.lineWidth = 6; c.stroke();
    for (const tx of [528, 540, 552]) line(c, tx, 304, tx, 312, 'rgba(160,80,20,0.7)', 3);
  }
  // difference 10: an extra violet lantern appears in B at the right stall
  if (v === 1) { line(c, 556, 196, 556, 214, '#8a6a35', 2.5); lantern(c, 556, 232, 15, '#b388ff', '#6e3fd0'); }

  // Shoppers as cloaked silhouettes with baskets.
  const shopper = (x, cloak, skin) => {
    ell(c, x, 430, 26, 8, 0, 'rgba(0,0,0,0.35)');
    poly(c, [[x - 17, 432], [x - 12, 362], [x + 12, 362], [x + 17, 432]], cloak);
    circ(c, x, 350, 12, skin);
    ell(c, x, 340, 15, 7, 0, cloak);
    rr(c, x + 12, 388, 24, 18, 3); c.fillStyle = '#a8733c'; c.fill();
    circ(c, x + 19, 388, 6, '#ffb340'); circ(c, x + 29, 388, 6, '#ff6b81');
  };
  shopper(196, '#31559e', '#e8b48c');
  shopper(398, '#7a2e52', '#c98a5e');

  // Foreground crates — difference 8: red apples turn green.
  crate(c, 36, 398, 92, 42, '#8a5a2e');
  const appleCol = v === 0 ? '#e83a3a' : '#57c785';
  for (let i = 0; i < 7; i++) {
    const ax = 50 + i * 12, ay = 398 - (i % 2) * 7;
    circ(c, ax, ay, 8.5, appleCol);
    ell(c, ax - 3, ay - 3, 2.6, 1.8, -0.6, 'rgba(255,255,255,0.55)');
    line(c, ax, ay - 8, ax + 2, ay - 13, '#5a3a1a', 2);
  }
  crate(c, 452, 404, 84, 38, '#7a4a24');
  for (let i = 0; i < 6; i++) circ(c, 466 + i * 12, 404 - (i % 2) * 6, 8, '#ffb340');
  crate(c, 250, 412, 100, 34, '#8a5a2e');
  for (let i = 0; i < 8; i++) ell(c, 264 + i * 11, 412, 7, 9, 0.2, '#ffd97a');

  // Cobblestone street with lantern reflections.
  for (const s of cobbles) ell(c, s.x, s.y, s.r, s.r * 0.42, 0, 'rgba(150,150,210,0.13)');
  for (const rx of [90, 210, 330, 450, 545]) {
    const g = vgrad(c, 396, 450, [[0, 'rgba(255,190,90,0.30)'], [1, 'rgba(255,190,90,0)']]);
    c.fillStyle = g; c.fillRect(rx - 9, 396, 18, 54);
  }
}

/* ================= Scene 2 · Harbour at Dawn ================= */
const harbourClouds = scatter(8201, 26, 10, 26, 590, 150, 14, 34);
const waves = scatter(8202, 110, 4, 312, 596, 444, 8, 26);
const harbourGulls = [[250, 70], [292, 52], [468, 58]];

function gull(c, x, y, s, col) {
  c.beginPath();
  c.moveTo(x - 13 * s, y); c.quadraticCurveTo(x - 5 * s, y - 8 * s, x, y);
  c.quadraticCurveTo(x + 5 * s, y - 8 * s, x + 13 * s, y);
  c.strokeStyle = col; c.lineWidth = 2.6 * s; c.lineCap = 'round'; c.stroke();
}
function paintHarbour(c, v) {
  c.fillStyle = vgrad(c, 0, 310, [[0, '#7fb2e0'], [0.42, '#f2c48d'], [0.78, '#ffb98a'], [1, '#ff9e7a']]);
  c.fillRect(0, 0, 600, 310);
  for (const cl of harbourClouds) {
    ell(c, cl.x, cl.y, cl.r * 1.7, cl.r * 0.52, 0, 'rgba(255,238,224,0.62)');
    ell(c, cl.x + cl.r * 0.7, cl.y + 4, cl.r * 1.2, cl.r * 0.42, 0, 'rgba(255,214,190,0.55)');
  }
  // Sun — difference 1: gold disc in A, rose disc with a cloud band in B.
  glow(c, 118, 104, 96, 'rgba(255,200,110,0.55)');
  circ(c, 118, 104, 34, v === 0 ? '#ffd95e' : '#ff8f6b');
  circ(c, 118, 104, 27, v === 0 ? '#ffe98a' : '#ffa07e');
  if (v === 1) { ell(c, 118, 112, 42, 11, 0, 'rgba(255,240,225,0.92)'); ell(c, 96, 104, 26, 9, 0, 'rgba(255,240,225,0.9)'); }
  for (const [gx, gy] of harbourGulls) gull(c, gx, gy, 1, '#3c4a6e');
  if (v === 1) gull(c, 392, 86, 1.25, '#3c4a6e'); // difference 6: one more gull
  gull(c, 356, 128, 0.7, '#5a6a8e'); gull(c, 196, 58, 0.8, '#5a6a8e');

  // Distant headland and harbour cottages.
  poly(c, [[0, 310], [0, 258], [90, 232], [190, 252], [262, 310]], '#6e7fae');
  poly(c, [[338, 310], [420, 262], [520, 246], [600, 268], [600, 310]], '#7d8cb8');
  const cottage = (x, y, wall, roof, litWindow) => {
    rr(c, x, y, 54, 42, 3); c.fillStyle = wall; c.fill();
    poly(c, [[x - 6, y + 2], [x + 27, y - 24], [x + 60, y + 2]], roof);
    rr(c, x + 8, y + 12, 14, 16, 2); c.fillStyle = litWindow ? '#ffd97a' : '#40506e'; c.fill();
    rr(c, x + 32, y + 16, 14, 26, 2); c.fillStyle = '#5a3a24'; c.fill();
    circ(c, x + 42, y + 29, 2, '#ffd97a');
    rr(c, x + 38, y - 30, 9, 16, 2); c.fillStyle = '#8a8fa8'; c.fill();
  };
  cottage(38, 258, '#fff1d6', '#c24a4a', v === 0); // difference 9: its window goes dark
  cottage(108, 272, '#d8ecf6', '#31559e', true);
  cottage(392, 272, '#ffe3c2', '#7a5fd0', true);

  // Lighthouse on its rock — differences 2 (stripe) and 3 (lamp).
  poly(c, [[452, 330], [478, 292], [536, 292], [566, 330], [548, 352], [470, 352]], '#5a647e');
  for (const [rx, ry] of [[478, 322], [512, 334], [540, 318]]) ell(c, rx, ry, 16, 8, 0.2, '#6e7892');
  const towerX = 486, towerW = 34;
  for (let i = 0; i < 5; i++) {
    const ty = 118 + i * 36;
    const wTop = towerW - i * 1.6, wBot = towerW - (i + 1) * 1.6;
    const isDiffStripe = i === 2;
    c.fillStyle = i % 2 === 0 ? '#f6f0e2' : (isDiffStripe && v === 1 ? '#159a8c' : '#e84a4a');
    poly(c, [[503 - wTop / 2, ty], [503 + wTop / 2, ty], [503 + wBot / 2, ty + 36], [503 - wBot / 2, ty + 36]], c.fillStyle);
  }
  rr(c, 495, 196, 16, 24, 6); c.fillStyle = '#2c3a52'; c.fill();
  rr(c, 482, 106, 42, 13, 3); c.fillStyle = '#2c3a52'; c.fill();
  if (v === 0) glow(c, 503, 92, 52, 'rgba(255,225,140,0.75)');
  rr(c, 490, 78, 26, 28, 4); c.fillStyle = v === 0 ? '#ffe98a' : '#5a6a7e'; c.fill();
  c.strokeStyle = '#2c3a52'; c.lineWidth = 3; c.strokeRect(490, 78, 26, 28);
  line(c, 503, 78, 503, 106, '#2c3a52', 2.5);
  poly(c, [[484, 78], [503, 58], [522, 78]], '#c22f3d');
  circ(c, 503, 56, 4, '#c22f3d');
  void towerX;

  // Sea.
  c.fillStyle = vgrad(c, 306, 450, [[0, '#3d7fae'], [0.4, '#2c6396'], [1, '#1d4670']]);
  c.fillRect(0, 306, 600, 144);
  const sunPath = vgrad(c, 306, 450, [[0, 'rgba(255,200,110,0.5)'], [1, 'rgba(255,200,110,0.05)']]);
  c.fillStyle = sunPath;
  poly(c, [[86, 306], [152, 306], [176, 450], [58, 450]], c.fillStyle);
  for (const w of waves) {
    c.beginPath(); c.arc(w.x, w.y, w.r, Math.PI * 1.08, Math.PI * 1.72);
    c.strokeStyle = `rgba(210,240,255,${0.16 + w.a * 0.3})`; c.lineWidth = 2; c.stroke();
  }

  // Big sailboat — differences 4 (sail) and 10 (hull emblem).
  ell(c, 190, 330, 74, 10, 0, 'rgba(10,40,70,0.35)');
  line(c, 190, 150, 190, 306, '#6b4423', 5);
  line(c, 190, 150, 128, 300, 'rgba(60,50,40,0.6)', 1.6);
  line(c, 190, 150, 256, 300, 'rgba(60,50,40,0.6)', 1.6);
  if (v === 0) {
    poly(c, [[196, 158], [196, 292], [254, 292]], '#fff6e2');
    poly(c, [[184, 172], [184, 292], [132, 292]], '#ffe3c2');
  } else {
    poly(c, [[196, 158], [196, 292], [254, 292]], '#1fc8b4');
    poly(c, [[184, 172], [184, 292], [132, 292]], '#159a8c');
    for (let i = 0; i < 4; i++) line(c, 198, 196 + i * 26, 240 - i * 6, 196 + i * 26, 'rgba(255,255,255,0.65)', 5);
  }
  poly(c, [[190, 150], [216, 158], [190, 168]], '#e84a4a');
  poly(c, [[118, 300], [264, 300], [240, 330], [142, 330]], '#8a4a2e');
  poly(c, [[118, 300], [264, 300], [258, 310], [124, 310]], '#c9741a');
  if (v === 0) star4(c, 190, 317, 9, '#ffd97a'); else heart(c, 190, 317, 8.5, '#ff6b81');

  // Fishing boat — difference 5: its flag swaps colour and shape.
  ell(c, 338, 346, 62, 9, 0, 'rgba(10,40,70,0.35)');
  line(c, 330, 196, 330, 322, '#6b4423', 4.5);
  poly(c, [[334, 210], [334, 308], [382, 308]], '#f2e4c8');
  poly(c, [[326, 226], [326, 308], [288, 308]], '#e8d4ae');
  if (v === 0) poly(c, [[330, 196], [362, 204], [330, 214]], '#ffb340');
  else poly(c, [[330, 196], [358, 200], [346, 206], [358, 212], [330, 214]], '#7a5fd0');
  poly(c, [[282, 316], [396, 316], [376, 344], [300, 344]], '#31559e');
  poly(c, [[282, 316], [396, 316], [390, 326], [288, 326]], '#4a74c2');
  for (let i = 0; i < 4; i++) circ(c, 310 + i * 20, 333, 5, '#ffd97a');
  crate(c, 344, 296, 34, 20, '#a8733c');

  // Buoy — difference 7.
  ell(c, 92, 380, 30, 7, 0, 'rgba(10,40,70,0.4)');
  poly(c, [[74, 378], [110, 378], [100, 348], [84, 348]], v === 0 ? '#e83a3a' : '#ffb340');
  poly(c, [[79, 366], [105, 366], [102, 356], [82, 356]], '#fff6e2');
  circ(c, 92, 342, 7, v === 0 ? '#c22f3d' : '#c9741a');
  line(c, 92, 342, 92, 352, '#5a3a1a', 3);

  // Wooden dock with crates, rope and a barrel — difference 8.
  c.fillStyle = '#7a5a38'; c.fillRect(0, 398, 600, 52);
  for (let px = 0; px < 600; px += 46) line(c, px, 398, px - 12, 450, 'rgba(50,32,14,0.55)', 3);
  line(c, 0, 398, 600, 398, '#5a4024', 5);
  line(c, 0, 424, 600, 424, 'rgba(50,32,14,0.4)', 2.5);
  crate(c, 24, 362, 52, 38, '#a8733c');
  crate(c, 34, 330, 40, 34, '#8a5a2e');
  for (let i = 0; i < 5; i++) circ(c, 42 + i * 8, 330, 6, '#e8873a');
  crate(c, 520, 366, 56, 36, '#a8733c');
  for (let i = 0; i < 5; i++) ell(c, 532 + i * 10, 366, 6, 8, 0.3, '#c9d66e');
  if (v === 0) {
    ell(c, 452, 402, 21, 6, 0, 'rgba(0,0,0,0.3)');
    rr(c, 433, 358, 38, 44, 9); c.fillStyle = '#9a6838'; c.fill();
    for (const by of [368, 382, 394]) line(c, 433, by, 471, by, '#5a3a1a', 4);
    ell(c, 452, 358, 19, 6, 0, '#b98a52');
  }
  // coiled rope and a lamp post
  for (let i = 0; i < 3; i++) {
    c.beginPath(); c.ellipse(246, 422, 30 - i * 7, 10 - i * 2.4, 0, 0, Math.PI * 2);
    c.strokeStyle = '#c9a86a'; c.lineWidth = 4; c.stroke();
  }
  line(c, 150, 398, 150, 330, '#2c3a52', 6);
  glow(c, 150, 320, 34, 'rgba(255,220,140,0.55)');
  lantern(c, 150, 322, 11, '#ffd97a', '#c99a2e');
}

/* ================= Scene 3 · The Orangery ================= */
const orangeryLeavesA = unitLeaves(9301, 44);
const orangeryLeavesB = unitLeaves(9302, 44);
const orangeryLeavesC = unitLeaves(9303, 36);
const floorSpecks = scatter(9304, 60, 10, 384, 590, 446, 2, 5);

function potPlant(c, x, y, scale, potCol, leaves, greens) {
  leafCluster(c, x, y - 52 * scale, 44 * scale, leaves, greens);
  for (let i = -2; i <= 2; i++) {
    c.beginPath(); c.moveTo(x, y - 18 * scale);
    c.quadraticCurveTo(x + i * 16 * scale, y - 52 * scale, x + i * 26 * scale, y - 78 * scale);
    c.strokeStyle = '#2e6e44'; c.lineWidth = 3 * scale; c.stroke();
  }
  poly(c, [[x - 30 * scale, y - 34 * scale], [x + 30 * scale, y - 34 * scale],
    [x + 22 * scale, y], [x - 22 * scale, y]], potCol);
  rr(c, x - 34 * scale, y - 44 * scale, 68 * scale, 13 * scale, 4 * scale);
  c.fillStyle = potCol; c.fill();
  ell(c, x, y - 44 * scale, 30 * scale, 6 * scale, 0, '#4a3220');
}
function flowerHead(c, x, y, r, petal, centre) {
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    ell(c, x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, r * 0.72, r * 0.45, a, petal);
  }
  circ(c, x, y, r * 0.5, centre);
}
function paintOrangery(c, v) {
  c.fillStyle = vgrad(c, 0, 450, [[0, '#bfe8d8'], [0.5, '#e6f3d8'], [1, '#cfe0b8']]);
  c.fillRect(0, 0, 600, 450);
  // Sun through the glass — difference 8.
  if (v === 0) {
    glow(c, 528, 64, 84, 'rgba(255,225,140,0.8)');
    circ(c, 528, 64, 27, '#ffd95e');
    circ(c, 528, 64, 20, '#ffe98a');
  } else {
    ell(c, 528, 64, 46, 17, 0, 'rgba(255,255,255,0.9)');
    ell(c, 502, 54, 30, 13, 0, 'rgba(255,255,255,0.85)');
  }
  for (const [cx, cy, cr] of [[110, 60, 30], [250, 42, 24], [392, 74, 26]]) {
    ell(c, cx, cy, cr * 1.7, cr * 0.5, 0, 'rgba(255,255,255,0.8)');
    ell(c, cx + cr * 0.7, cy + 5, cr * 1.15, cr * 0.4, 0, 'rgba(255,255,255,0.65)');
  }
  // Glass dome: arches, ribs and panes.
  c.strokeStyle = 'rgba(46,110,96,0.75)'; c.lineWidth = 4;
  for (const inset of [6, 52, 104, 162]) {
    c.beginPath(); c.arc(300, 392, 392 - inset, Math.PI, Math.PI * 2); c.stroke();
  }
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI + i * Math.PI / 8;
    line(c, 300 + Math.cos(a) * 120, 392 + Math.sin(a) * 120,
      300 + Math.cos(a) * 390, 392 + Math.sin(a) * 390, 'rgba(46,110,96,0.55)', 3);
  }
  for (const px of [8, 592]) line(c, px, 392, px, 450, 'rgba(46,110,96,0.8)', 6);
  // Stained-glass diamond at the crown — difference 10.
  poly(c, [[300, 58], [330, 92], [300, 126], [270, 92]], v === 0 ? '#ffb340' : '#8a5fd0');
  poly(c, [[300, 72], [318, 92], [300, 112], [282, 92]], v === 0 ? '#ffd97a' : '#b388ff');
  c.strokeStyle = '#2e6e60'; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(300, 58); c.lineTo(330, 92); c.lineTo(300, 126); c.lineTo(270, 92); c.closePath(); c.stroke();
  // Sunbeams slanting in.
  c.fillStyle = 'rgba(255,240,180,0.20)';
  poly(c, [[430, 30], [520, 30], [330, 400], [210, 400]], c.fillStyle);
  poly(c, [[150, 20], [205, 20], [90, 400], [10, 400]], 'rgba(255,240,180,0.14)');

  // Back shelf of small pots and bottles.
  rr(c, 128, 238, 344, 10, 3); c.fillStyle = '#7a5a38'; c.fill();
  line(c, 150, 248, 150, 300, '#6b4423', 6); line(c, 450, 248, 450, 300, '#6b4423', 6);
  for (let i = 0; i < 7; i++) {
    const px = 158 + i * 48;
    leafCluster(c, px, 208, 20, orangeryLeavesC, ['#2e8f5b', '#57c785', '#35a06b']);
    poly(c, [[px - 14, 222], [px + 14, 222], [px + 10, 240], [px - 10, 240]],
      ['#c96a3a', '#2e8f86', '#e8b34b', '#b3546e'][i % 4]);
  }

  // Hanging ferns — difference 2: the right fern is gone in B.
  const fern = (x, y) => {
    line(c, x, y - 74, x, y - 16, '#6b4423', 2.5);
    leafCluster(c, x, y, 40, orangeryLeavesB, ['#1f6e44', '#2e8f5b', '#57c785', '#35a06b']);
    for (let i = -3; i <= 3; i++) {
      c.beginPath(); c.moveTo(x, y - 8);
      c.quadraticCurveTo(x + i * 15, y + 22, x + i * 11, y + 48 - Math.abs(i) * 5);
      c.strokeStyle = '#2e8f5b'; c.lineWidth = 3; c.stroke();
    }
    poly(c, [[x - 19, y - 22], [x + 19, y - 22], [x + 13, y - 2], [x - 13, y - 2]], '#8a5a2e');
  };
  fern(112, 128);
  if (v === 0) fern(438, 118);
  fern(300, 168);

  // Butterfly — difference 1: orange wings in A, violet in B.
  const wing = v === 0 ? '#ff8c42' : '#8a5fd0';
  const wingEdge = v === 0 ? '#c25e1a' : '#5e3fa8';
  ell(c, 197, 94, 17, 11, -0.6, wing); ell(c, 227, 94, 17, 11, 0.6, wing);
  ell(c, 200, 112, 13, 9, 0.5, wingEdge); ell(c, 224, 112, 13, 9, -0.5, wingEdge);
  circ(c, 195, 90, 3.4, '#fff6e2'); circ(c, 229, 90, 3.4, '#fff6e2');
  ell(c, 212, 103, 4.5, 15, 0, '#3a2a4e');
  circ(c, 212, 86, 5, '#3a2a4e');
  c.beginPath(); c.moveTo(210, 82); c.quadraticCurveTo(201, 70, 194, 70);
  c.moveTo(214, 82); c.quadraticCurveTo(223, 70, 230, 70);
  c.strokeStyle = '#3a2a4e'; c.lineWidth = 2; c.stroke();
  // A second, smaller butterfly that never changes.
  ell(c, 486, 196, 11, 7, -0.6, '#35d0ba'); ell(c, 506, 196, 11, 7, 0.6, '#35d0ba');
  ell(c, 496, 204, 3.4, 10, 0, '#24404e');

  // Bird on a branch — difference 6.
  c.beginPath(); c.moveTo(330, 196); c.quadraticCurveTo(392, 172, 452, 188);
  c.strokeStyle = '#6b4423'; c.lineWidth = 6; c.lineCap = 'round'; c.stroke();
  leafCluster(c, 348, 182, 24, orangeryLeavesC, ['#2e8f5b', '#57c785', '#1f6e44']);
  leafCluster(c, 442, 182, 22, orangeryLeavesC, ['#35a06b', '#2e8f5b', '#57c785']);
  if (v === 0) {
    ell(c, 394, 158, 17, 13, -0.35, '#3d8fd0');
    circ(c, 408, 146, 9.5, '#57a8e0');
    ell(c, 392, 160, 12, 8, -0.4, '#2c6ea8');
    ell(c, 398, 166, 10, 7, -0.3, '#fff1d6');
    poly(c, [[416, 144], [428, 148], [416, 152]], '#ffb340');
    circ(c, 410, 144, 2.2, '#14202e');
    poly(c, [[380, 166], [362, 182], [378, 184]], '#2c6ea8');
    line(c, 398, 172, 398, 182, '#c9741a', 2.5);
    line(c, 406, 170, 406, 180, '#c9741a', 2.5);
  }

  // Tiled floor in perspective.
  c.fillStyle = vgrad(c, 382, 450, [[0, '#d8c49a'], [1, '#b89a6e']]);
  c.fillRect(0, 382, 600, 68);
  for (let i = 0; i <= 10; i++) line(c, 300 + (i - 5) * 34, 382, 300 + (i - 5) * 74, 450, 'rgba(120,92,54,0.55)', 2.5);
  for (const fy of [396, 414, 434]) line(c, 0, fy, 600, fy, 'rgba(120,92,54,0.5)', 2.5);
  for (const s of floorSpecks) circ(c, s.x, s.y, s.r, 'rgba(140,110,70,0.35)');
  ell(c, 300, 428, 150, 17, 0, 'rgba(179,84,110,0.35)');
  ell(c, 300, 428, 118, 12, 0, 'rgba(255,217,122,0.4)');

  // Big potted plants — difference 3: the left pot changes colour.
  potPlant(c, 96, 430, 1.25, v === 0 ? '#c96a3a' : '#159a8c', orangeryLeavesA,
    ['#1f6e44', '#2e8f5b', '#57c785', '#35a06b']);
  potPlant(c, 512, 434, 1.15, '#b3546e', orangeryLeavesB,
    ['#2e8f5b', '#35a06b', '#1f6e44', '#7ed492']);
  potPlant(c, 196, 438, 0.8, '#e8b34b', orangeryLeavesC, ['#35a06b', '#57c785', '#2e8f5b']);
  for (const [fx, fy, col] of [[70, 330, '#ff6b81'], [122, 318, '#ffb340'], [492, 336, '#ffd97a'], [536, 322, '#ff8fb2']]) {
    flowerHead(c, fx, fy, 9, col, '#fff6e2');
  }

  // Centre table: vase of roses, teapot, book — differences 4 and 7.
  ell(c, 300, 420, 108, 13, 0, 'rgba(90,64,30,0.3)');
  rr(c, 206, 348, 188, 14, 5); c.fillStyle = '#7a5a38'; c.fill();
  for (const lx of [222, 366]) { rr(c, lx, 362, 12, 56, 4); c.fillStyle = '#6b4423'; c.fill(); }
  line(c, 222, 396, 378, 396, '#6b4423', 7);
  // vase with roses
  poly(c, [[284, 348], [316, 348], [308, 312], [292, 312]], '#2e8f86');
  ell(c, 300, 312, 13, 5, 0, '#35d0ba');
  leafCluster(c, 300, 296, 30, orangeryLeavesC, ['#2e8f5b', '#57c785', '#1f6e44']);
  const roseCol = v === 0 ? '#ff5a7a' : '#ffd23e';
  const roseDark = v === 0 ? '#c22f52' : '#e0a81a';
  for (const [rx, ry] of [[278, 288], [300, 276], [322, 288], [289, 300], [311, 300]]) {
    flowerHead(c, rx, ry, 10.5, roseCol, roseDark);
  }
  // teapot and cup
  ell(c, 248, 334, 20, 15, 0, '#e8e2f2');
  poly(c, [[230, 330], [214, 320], [230, 340]], '#cfc6e4');
  c.beginPath(); c.arc(268, 332, 10, -1.1, 1.1); c.strokeStyle = '#cfc6e4'; c.lineWidth = 5; c.stroke();
  circ(c, 248, 318, 5, '#b388ff');
  rr(c, 356, 334, 24, 14, 4); c.fillStyle = '#fff6e2'; c.fill();
  ell(c, 368, 334, 12, 4, 0, '#c98a5e');
  // book — difference 7: green cloth in A, plum in B
  poly(c, [[382, 348], [424, 340], [424, 326], [382, 334]], v === 0 ? '#2e7a52' : '#7a2e6e');
  poly(c, [[386, 344], [420, 337], [420, 329], [386, 336]], '#fff6e2');
  star4(c, 403, 334, 5, '#ffd97a');

  // Watering can — difference 5: gone in B.
  if (v === 0) {
    ell(c, 500, 420, 34, 8, 0, 'rgba(90,64,30,0.3)');
    rr(c, 478, 382, 46, 38, 8); c.fillStyle = '#3d8fd0'; c.fill();
    ell(c, 501, 382, 23, 7, 0, '#57a8e0');
    poly(c, [[480, 396], [448, 372], [456, 362], [484, 384]], '#3d8fd0');
    ell(c, 452, 366, 11, 7, -0.7, '#2c6ea8');
    c.beginPath(); c.arc(501, 378, 17, Math.PI, Math.PI * 2);
    c.strokeStyle = '#2c6ea8'; c.lineWidth = 5; c.stroke();
    for (const dx of [-8, 0, 8]) circ(c, 446 + dx, 384 + Math.abs(dx), 2.4, 'rgba(90,170,230,0.85)');
  }
  // Little stone gnome — difference 9.
  if (v === 0) {
    ell(c, 210, 424, 20, 6, 0, 'rgba(90,64,30,0.3)');
    poly(c, [[194, 392], [210, 360], [226, 392]], '#e84a4a');
    circ(c, 210, 396, 11, '#f2c49a');
    ell(c, 210, 410, 12, 12, 0, '#f6f0e2');
    circ(c, 206, 394, 1.8, '#2a1a10'); circ(c, 214, 394, 1.8, '#2a1a10');
    circ(c, 210, 399, 3, '#e8a87c');
    rr(c, 196, 416, 28, 10, 4); c.fillStyle = '#31559e'; c.fill();
  }
  // Mushroom cluster that stays put, for company.
  for (const [mx, ms] of [[150, 1], [168, 0.7], [440, 0.85]]) {
    rr(c, mx - 4 * ms, 428 - 12 * ms, 8 * ms, 12 * ms, 3); c.fillStyle = '#fff1d6'; c.fill();
    c.beginPath(); c.arc(mx, 428 - 12 * ms, 13 * ms, Math.PI, Math.PI * 2);
    c.fillStyle = '#e8873a'; c.fill();
    circ(c, mx - 5 * ms, 428 - 17 * ms, 2.4 * ms, '#fff6e2');
    circ(c, mx + 4 * ms, 428 - 20 * ms, 2 * ms, '#fff6e2');
  }
}

export const SCENES = [
  {
    id: 'market', name: 'Lantern Row at Night', tab: 'Night Market', time: 150,
    blurb: 'Paper lanterns, spice jars and one very smug cat.',
    paint: paintMarket,
    diffs: [
      { x: 514, y: 62, r: 40, label: 'The moon' },
      { x: 90, y: 150, r: 34, label: 'A lantern' },
      { x: 300, y: 226, r: 46, label: 'The middle awning' },
      { x: 540, y: 300, r: 36, label: 'The cat' },
      { x: 84, y: 296, r: 34, label: 'The tall blue jar' },
      { x: 196, y: 170, r: 34, label: 'The hanging sign' },
      { x: 421, y: 84, r: 32, label: 'A bunting flag' },
      { x: 82, y: 394, r: 40, label: 'The apples' },
      { x: 494, y: 144, r: 32, label: 'A lit window' },
      { x: 556, y: 232, r: 34, label: 'A violet lantern' },
    ],
  },
  {
    id: 'harbour', name: 'Harbour at Dawn', tab: 'Harbour Dawn', time: 165,
    blurb: 'Sails, gulls and a lighthouse waking up.',
    paint: paintHarbour,
    diffs: [
      { x: 118, y: 104, r: 44, label: 'The sun' },
      { x: 503, y: 208, r: 34, label: 'A lighthouse stripe' },
      { x: 503, y: 92, r: 34, label: 'The lighthouse lamp' },
      { x: 222, y: 238, r: 48, label: 'The big sail' },
      { x: 346, y: 205, r: 34, label: 'The boat flag' },
      { x: 392, y: 86, r: 34, label: 'One more gull' },
      { x: 92, y: 362, r: 36, label: 'The buoy' },
      { x: 452, y: 382, r: 38, label: 'The barrel' },
      { x: 53, y: 278, r: 32, label: 'A cottage window' },
      { x: 190, y: 317, r: 34, label: 'The hull emblem' },
    ],
  },
  {
    id: 'orangery', name: 'The Glass Orangery', tab: 'The Orangery', time: 180,
    blurb: 'Ferns, roses and a bird with somewhere to be.',
    paint: paintOrangery,
    diffs: [
      { x: 212, y: 100, r: 36, label: 'The butterfly' },
      { x: 438, y: 118, r: 44, label: 'A hanging fern' },
      { x: 96, y: 398, r: 42, label: 'The big plant pot' },
      { x: 300, y: 290, r: 40, label: 'The roses' },
      { x: 492, y: 394, r: 42, label: 'The watering can' },
      { x: 398, y: 158, r: 38, label: 'The blue bird' },
      { x: 403, y: 337, r: 34, label: 'The book' },
      { x: 528, y: 64, r: 42, label: 'The sun' },
      { x: 210, y: 394, r: 36, label: 'The little gnome' },
      { x: 300, y: 92, r: 40, label: 'The stained glass' },
    ],
  },
];
