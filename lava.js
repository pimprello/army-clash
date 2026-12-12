// lava.js: molten lava that looks like the real thing (Rellz, 2026-12-08, of the sudden-death lava in Tower Clash: "can you fix
// this for all not just lava so that it more realistic"). The same file in Army Clash and Tower Clash. Used for every flow of
// lava in the two games: Tower Clash's sudden-death flood from the top, the lava river under the bridge and the lava vents; Army
// Clash's sudden-death lava from both sides and the shrinking arena (the lava closing in round the fight).
//
// What makes it read as lava instead of a tinted rectangle:
//   - it is opaque and lies ON the ground, under whatever stands in it (troops and towers wade in it with a glowing ring at their
//     feet instead of being washed over by an orange film)
//   - a skin of dark cooling crust, broken into plates with glowing seams between them, drifting slowly with the flow
//   - hotter and brighter towards the front, where the crust melts away; an incandescent rim where it meets the ground, the
//     ground ahead lit orange by its heat, and lumps of dark clinker riding the front
//   - the front bulges in slow lobes that creep and change shape (several slow waves, never a quick sine)
//   - bubbles that swell and pop, smoke rising off it and drifting with the wind, embers floating up (drawn over the troops)
// Looks only: hashes and the clocks it is given, never the battle's dice or anything the battle reads.
'use strict';
const { createCanvas } = require('canvas');
const TAU = Math.PI * 2;
const h01 = (a, b = 0) => { let h = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(((b | 0) + 0x632BE5AB) | 0, 0xC2B2AE35); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; h = Math.imul(h, 0x297A2D39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
const sm = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

// ----- the crust: plates of dark rock with glowing seams, tileable both ways (a Voronoi pattern, made once) -----
const TEX = 1024, UNITS = 512;   // 2 px a unit (sharp at 4K); one tile is 512 units across, so it rarely shows repeating
let crustCv = null;
function crust() {
  if (crustCv) return crustCv;
  // seeds scattered at random (plates of every size), found through a grid of buckets so it stays quick
  const N = 230, B = 8, BS = TEX / B, P = [], buck = Array.from({ length: B * B }, () => []);
  for (let i = 0; i < N; i++) { const x = h01(i, 11) * TEX, y = h01(i, 23) * TEX; P.push([x, y, h01(i, 37)]); buck[Math.floor(y / BS) * B + Math.floor(x / BS)].push(i); }
  // slow waves that join up at the tile's edges: where the seams open wide, and where the crust has melted into open pools
  const W = (x, y, a, b, c, d) => Math.sin(TAU * (a * x + b * y) / TEX + c) * d;
  const cv = createCanvas(TEX, TEX), g = cv.getContext('2d'), img = g.createImageData(TEX, TEX), d = img.data, H = TEX / 2;
  for (let y = 0; y < TEX; y++) {
    const by = Math.floor(y / BS);
    for (let x = 0; x < TEX; x++) {
      const bx = Math.floor(x / BS);
      let f1 = 1e12, f2 = 1e12, s1 = 0, ax = 0, ay = 0, cx2 = 0, cy2 = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        for (const i of buck[((by + oy + B) % B) * B + ((bx + ox + B) % B)]) {
          let dx = P[i][0] - x, dy = P[i][1] - y; if (dx > H) dx -= TEX; else if (dx < -H) dx += TEX; if (dy > H) dy -= TEX; else if (dy < -H) dy += TEX;
          const q = dx * dx + dy * dy;
          if (q < f1) { f2 = f1; cx2 = ax; cy2 = ay; f1 = q; s1 = i; ax = dx; ay = dy; } else if (q < f2) { f2 = q; cx2 = dx; cy2 = dy; }
        }
      }
      // px to the seam: the exact distance to the line halfway between this plate's seed and the next one's
      const e = (f2 - f1) / (2 * (Math.hypot(cx2 - ax, cy2 - ay) || 1));
      const open = 0.5 + W(x, y, 2, 1, 0.7, 0.3) + W(x, y, -1, 3, 2.1, 0.2);
      // open pools of melt where the crust has broken up, with ragged edges
      const pool = 0.5 + W(x, y, 1, 2, 4.2, 0.22) + W(x, y, 3, -2, 1.3, 0.18) + W(x, y, -4, 1, 2.9, 0.12) + W(x, y, 5, 4, 0.4, 0.08)
        + W(x, y, 9, -7, 1.7, 0.05) + W(x, y, -13, 11, 0.3, 0.035) + W(x, y, 21, 17, 2.2, 0.02);
      const holds = sm((pool - 0.34) / 0.035), poolEdge = 1 - sm((pool - 0.34) / 0.08);
      const sw = 0.7 + 2.6 * open * open, n = h01(x * 7 + y * 131, 5) - 0.5, v = 0.8 + 0.4 * P[s1][2] + n * 0.16;
      const seam = 1 - sm((e - sw) / 2.2), warm = Math.max(1 - sm((e - sw) / (4 + 3 * open)), 0.8 * poolEdge);
      const r = 34 * v + 100 * warm, gg = 14 * v + 24 * warm, b = 10 * v + 6 * warm;
      const o = (y * TEX + x) * 4;
      // in the open melt: brighter streaks where it runs, drawn out along the flow
      const stk = 0.5 + 0.5 * Math.sin(TAU * (3 * x + 7 * y) / TEX + 2.4 * Math.sin(TAU * (2 * x - y) / TEX + 0.6) + 1.3 * Math.sin(TAU * (5 * x + 2 * y) / TEX));
      const ca = 0.95 * (1 - seam) * holds * (0.84 + 0.16 * (1 - warm)), sa = (1 - holds) * 0.3 * sm((stk - 0.6) / 0.3), A = ca + sa * (1 - ca);
      const mix = A > 0 ? ca / A : 1;
      d[o] = Math.min(255, r * mix + 255 * (1 - mix)); d[o + 1] = Math.min(255, gg * mix + 196 * (1 - mix)); d[o + 2] = Math.min(255, b * mix + 92 * (1 - mix));
      d[o + 3] = Math.round(255 * A);
    }
  }
  g.putImageData(img, 0, 0);
  // a few fine cracks across the plates, still glowing a little, for texture up close
  g.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    let x = h01(i, 71) * TEX, y = h01(i, 83) * TEX, a = h01(i, 97) * TAU;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 3; k++) { a += (h01(i * 9 + k, 101) - 0.5) * 1.2; x += Math.cos(a) * (5 + 7 * h01(i, k)); y += Math.sin(a) * (5 + 7 * h01(k, i)); g.lineTo(x, y); }
    g.lineWidth = 0.9; g.strokeStyle = 'rgba(255,110,30,0.28)'; g.stroke();
  }
  crustCv = cv;
  return cv;
}
const pats = new WeakMap();
function crustPat(ctx) { let p = pats.get(ctx); if (!p) { p = ctx.createPattern(crust(), 'repeat'); pats.set(ctx, p); } return p; }

// molten colours, from deep in the flow to its hottest
const DEEP = [[0, '#7A1A06'], [0.4, '#C8400E'], [0.8, '#F26A16'], [1, '#FFA235']];

function make(seed = 1) {
  const sd = ((seed >>> 0) % 997) / 31;
  // how far the front bulges out at s units along it (slow lobes that creep and change shape; about -15..+15 units)
  const wobble = (s, t, amp = 1) => amp * (7.5 * Math.sin(s * 0.0105 + sd * 1.3 + t * 0.19) + 4.5 * Math.sin(s * 0.027 + sd * 2.7 - t * 0.31)
    + 2.2 * Math.sin(s * 0.071 + sd * 4.1 + t * 0.55) + 0.9 * Math.sin(s * 0.17 + sd * 0.7 - t * 1.05));

  // the molten body. path(ctx) adds its outline (one closed shape, or several); (x0,y0)->(x1,y1) runs from deep in the flow out to
  // its edge; (fx,fy): units a second the crust drifts; crust: how much of it (0..1); stops: the colours, from deep to the edge
  function body(ctx, path, o) {
    ctx.save();
    ctx.beginPath(); path(ctx);
    let lg;
    if (o.radial) lg = ctx.createRadialGradient(o.x0, o.y0, o.r0, o.x0, o.y0, o.r1);
    else lg = ctx.createLinearGradient(o.x0, o.y0, o.x1, o.y1);
    for (const [k, c] of (o.stops || DEEP)) lg.addColorStop(k, c);
    ctx.fillStyle = lg; ctx.fill(o.rule || 'nonzero');
    const t = o.t || 0, ox = ((t * (o.fx || 0)) % UNITS + UNITS) % UNITS, oy = ((t * (o.fy || 0)) % UNITS + UNITS) % UNITS;
    ctx.save();
    ctx.globalAlpha = o.crust ?? 1;
    ctx.translate(ox + (o.px || 0), oy + (o.py || 0)); ctx.scale(UNITS / TEX, UNITS / TEX);
    ctx.fillStyle = crustPat(ctx); ctx.fill(o.rule || 'nonzero');
    ctx.restore();
    // (2026-12-12, Rellz: "make the lava look more realistic") depth and convection, so it stops reading as one flat tiled skin:
    // a second, bigger layer of plates drifting slower (the crust breaks at two scales and the tile never shows), slow hot
    // upwellings glowing through it and cooler, darker rafts riding on it, all drifting with the flow. Clipped to the lava.
    const bx = o.box || [o.x0 - 600, o.y0 - 600, 1200, 1200];
    if (o.deep !== false && bx.every(Number.isFinite) && bx[2] > 4 && bx[3] > 4) {
      ctx.save(); ctx.clip(o.rule || 'nonzero');
      ctx.save(); ctx.globalAlpha = 0.3 * (o.crust ?? 1);
      const ox2 = ((t * (o.fx || 0) * 0.55) % (UNITS * 1.9) + UNITS * 1.9) % (UNITS * 1.9), oy2 = ((t * (o.fy || 0) * 0.55) % (UNITS * 1.9) + UNITS * 1.9) % (UNITS * 1.9);
      ctx.translate(ox2 + 211 + (o.px || 0) * 0.7, oy2 + 157 + (o.py || 0) * 0.7); ctx.scale(UNITS * 1.9 / TEX, UNITS * 1.9 / TEX); ctx.rotate(0.6);
      ctx.fillStyle = crustPat(ctx); ctx.fillRect(-TEX * 3, -TEX * 3, TEX * 6, TEX * 6);
      ctx.restore();
      const n = o.convect ?? Math.max(3, Math.min(10, Math.round(bx[2] * bx[3] / 60000)));
      for (let i = 0; i < n; i++) {
        const P = 9 + 7 * h01(i, 211), ph = (t / P + h01(i, 213)) % 1, life = Math.sin(Math.PI * ph);
        const x = bx[0] + ((h01(i, 217) * bx[2] + (o.fx || 0) * ph * P) % bx[2] + bx[2]) % bx[2], y = bx[1] + ((h01(i, 219) * bx[3] + (o.fy || 0) * ph * P) % bx[3] + bx[3]) % bx[3];
        const r = (40 + 70 * h01(i, 223)) * (o.cscale ?? 1);
        if (i % 3) {   // a hot upwelling, glowing up through the crust
          const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,200,90,${(0.42 * life).toFixed(3)})`); g.addColorStop(0.5, `rgba(255,120,30,${(0.18 * life).toFixed(3)})`); g.addColorStop(1, 'rgba(255,90,20,0)');
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
        } else {       // a raft of cooler, darker crust
          const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 0.9); g.addColorStop(0, `rgba(36,12,6,${(0.5 * life).toFixed(3)})`); g.addColorStop(1, 'rgba(36,12,6,0)');
          ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // where it meets the ground: pts [[x,y]...] along the front; (nx,ny): the way out onto the ground; k: how hot (0..1);
  // closed: the front goes all the way round
  function edge(ctx, pts, o) {
    if (!pts || pts.length < 2) return;
    const k = o.k ?? 1, nx = o.nx || 0, ny = o.ny || 0, t = o.t || 0, line = () => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); if (o.closed) ctx.closePath(); };
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // the ground just ahead, scorched and lit by the heat
    if (o.heat !== false && (nx || ny)) {
      const D = (o.reach ?? 90) * (0.75 + 0.25 * k);
      let mx = 0, my = 0; for (const p of pts) { mx += p[0]; my += p[1]; } mx /= pts.length; my /= pts.length;
      const hg = ctx.createLinearGradient(mx, my, mx + nx * D, my + ny * D);
      hg.addColorStop(0, `rgba(255,112,32,${(0.46 * k).toFixed(3)})`); hg.addColorStop(0.3, `rgba(220,80,22,${(0.2 * k).toFixed(3)})`); hg.addColorStop(1, 'rgba(160,50,16,0)');
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0] + nx * D, pts[i][1] + ny * D);
      ctx.closePath(); ctx.fillStyle = hg; ctx.fill();
    }
    // the incandescent rim, its glow spilling both ways
    const pulse = 0.9 + 0.1 * Math.sin(t * 2.1 + sd);
    line();
    for (const [w, c, a] of [[40, '255,96,20', 0.2], [22, '255,140,40', 0.42], [10, '255,196,84', 0.78], [4, '255,240,190', 0.95]]) {
      ctx.lineWidth = w * (0.7 + 0.3 * k); ctx.strokeStyle = `rgba(${c},${(a * k * pulse).toFixed(3)})`; ctx.stroke();
    }
    // lumps of dark clinker riding the front, glowing at their cracks
    if (o.clinker !== false) {
      let acc = 0;
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay); acc += L;
        const j = Math.floor(acc / 19); if (j === Math.floor((acc - L) / 19)) continue;
        if (h01(j, 7 + (o.id || 0)) < 0.62) continue;
        const r = 2 + 3.6 * h01(j, 9), off = (h01(j, 13) - 0.7) * 6, x = bx + nx * off, y = by + ny * off, nv = 5 + Math.floor(h01(j, 19) * 3);
        ctx.beginPath();
        for (let q = 0; q < nv; q++) { const a = q / nv * TAU + h01(j, 17) * 3, rr = r * (0.7 + 0.5 * h01(j * 7 + q, 21)); if (q) ctx.lineTo(x + Math.cos(a) * rr * 1.2, y + Math.sin(a) * rr); else ctx.moveTo(x + Math.cos(a) * rr * 1.2, y + Math.sin(a) * rr); }
        ctx.closePath(); ctx.fillStyle = '#2E130B'; ctx.fill();
        ctx.lineWidth = 1.1; ctx.strokeStyle = `rgba(255,150,50,${(0.7 * k).toFixed(3)})`; ctx.stroke();
      }
    }
    ctx.restore();
  }

  // bubbles that swell and pop: n of them inside box [x, y, w, h] where inside(x, y) is true
  function bubbles(ctx, box, inside, o) {
    const t = o.t || 0, n = o.n ?? 14, sc = o.size ?? 1;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const P = 1.3 + 1.4 * h01(i, 41 + (o.id || 0)), c = Math.floor((t + h01(i, 43) * P) / P), ph = ((t + h01(i, 43) * P) / P) % 1;
      const x = box[0] + h01(i * 31 + c, 47 + (o.id || 0)) * box[2], y = box[1] + h01(i * 37 + c, 53 + (o.id || 0)) * box[3];
      if (!inside(x, y)) continue;
      const R = (3 + 6 * h01(i, c)) * sc;
      if (ph < 0.78) {
        const r = R * sm(ph / 0.78);
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = 'rgba(255,170,60,0.92)'; ctx.fill();
        ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(90,22,6,0.55)'; ctx.stroke();
        ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.38, r * 0.32, 0, TAU); ctx.fillStyle = 'rgba(255,244,200,0.85)'; ctx.fill();
      } else {
        const q = (ph - 0.78) / 0.22, r = R * (1 + q * 1.3);
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.lineWidth = 1.6 * (1 - q) + 0.3; ctx.strokeStyle = `rgba(255,210,120,${(0.8 * (1 - q)).toFixed(3)})`; ctx.stroke();
        for (let k = 0; k < 4; k++) { const a = h01(i * 5 + k, c) * TAU, dd = r * (0.8 + q * 0.8); ctx.beginPath(); ctx.arc(x + Math.cos(a) * dd, y + Math.sin(a) * dd - q * 6, 1.3 * (1 - q) + 0.2, 0, TAU); ctx.fillStyle = 'rgba(255,200,90,0.9)'; ctx.fill(); }
      }
    }
    ctx.restore();
  }

  // something standing in it: a ring of bright molten rock lapping at its feet (drawn on the ground, under it)
  function wade(ctx, x, y, r, t = 0, k = 1) {
    const w = 1 + 0.06 * Math.sin(t * 6 + x * 0.1);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.55 * w, r * 0.72 * w, 0, 0, TAU); ctx.fillStyle = `rgba(255,120,30,${(0.28 * k).toFixed(3)})`; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.12 * w, r * 0.52 * w, 0, 0, TAU); ctx.fillStyle = `rgba(255,186,80,${(0.55 * k).toFixed(3)})`; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = `rgba(255,236,170,${(0.8 * k).toFixed(3)})`; ctx.stroke();
    ctx.restore();
  }

  // smoke rising off it (over the troops): plumes at points along the front or over the surface, drifting with the wind
  function smoke(ctx, pts, o) {
    if (!pts || !pts.length) return;
    const t = o.t || 0, n = o.n ?? 9, wx = o.wx ?? 14, k = o.k ?? 1, every = Math.max(1, Math.floor(pts.length / n));
    ctx.save();
    for (let i = 0, j = 0; i < pts.length && j < n; i += every, j++) {
      const p = pts[Math.min(pts.length - 1, i + Math.floor(h01(j, 61 + (o.id || 0)) * every))];
      for (let q = 0; q < 3; q++) {
        const P = 3.4 + 1.2 * h01(j, 67), age = ((t / P + q / 3 + h01(j, 71)) % 1), r = (12 + 40 * age) * (o.size ?? 1);
        const x = p[0] + wx * age * P + Math.sin(t * 0.8 + j + q) * 6, y = p[1] - (18 + 120 * age) * (o.size ?? 1);
        const a = 0.2 * k * Math.sin(Math.PI * Math.min(1, age * 1.15)) * (0.7 + 0.3 * h01(j, q));
        if (a < 0.01) continue;
        const c = age < 0.25 ? '46,36,32' : '92,84,80';
        const rg = ctx.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(${c},${a.toFixed(3)})`); rg.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    ctx.restore();
  }

  // embers floating up off it (over the troops)
  function embers(ctx, box, inside, o) {
    const t = o.t || 0, n = o.n ?? 22;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const P = 2 + 1.6 * h01(i, 79), c = Math.floor((t + h01(i, 83) * P) / P), ph = ((t + h01(i, 83) * P) / P) % 1;
      const x0 = box[0] + h01(i * 13 + c, 89 + (o.id || 0)) * box[2], y0 = box[1] + h01(i * 17 + c, 97 + (o.id || 0)) * box[3];
      if (!inside(x0, y0)) continue;
      const x = x0 + Math.sin(t * 2.3 + i) * 7 + (o.wx ?? 14) * ph, y = y0 - 70 * ph, a = (1 - ph) * (0.6 + 0.4 * Math.sin(t * 17 + i * 3));
      ctx.beginPath(); ctx.arc(x, y, 1.1 + 1.3 * h01(i, 101), 0, TAU); ctx.fillStyle = `rgba(255,${150 + Math.round(70 * h01(i, 103))},60,${Math.max(0, a).toFixed(3)})`; ctx.fill();
    }
    ctx.restore();
  }

  // the same, round a circle (a: the angle): whole numbers of waves, so it joins up all the way round
  const wobbleA = (a, t, amp = 1) => amp * (7.5 * Math.sin(3 * a + sd * 1.3 + t * 0.19) + 4.5 * Math.sin(7 * a + sd * 2.7 - t * 0.31)
    + 2.2 * Math.sin(17 * a + sd * 4.1 + t * 0.55) + 0.9 * Math.sin(41 * a + sd * 0.7 - t * 1.05));

  return { wobble, wobbleA, body, edge, bubbles, wade, smoke, embers };
}

// points along a front that runs across (horizontal: y at each x) or down (vertical: x at each y), base + its wobble times dir
function frontH(L, x0, x1, base, t, dir = 1, amp = 1, step = 8) { const P = []; for (let x = x0; x <= x1 + 0.01; x += step) P.push([x, base + dir * L.wobble(x, t, amp)]); return P; }
function frontV(L, y0, y1, base, t, dir = 1, amp = 1, step = 8) { const P = []; for (let y = y0; y <= y1 + 0.01; y += step) P.push([base + dir * L.wobble(y + 977, t, amp), y]); return P; }
function frontC(L, cx, cy, r, t, amp = 1, step = 8) { const n = Math.max(24, Math.ceil(TAU * r / step)), P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = r + L.wobbleA(a, t, amp); P.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } return P; }

module.exports = { make, frontH, frontV, frontC, crust };
