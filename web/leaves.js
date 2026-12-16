// the shapes of growing things: a painted sheet of leaves, and how each plant is put together at three distances
import * as THREE from 'three';
import { V, rng, clamp } from './lib.js';

export function paintAtlas() {
  const S = 512, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const g = c.getContext('2d', { willReadFrequently: true }), R = rng(7), grey = v => `rgb(${v | 0},${v | 0},${v | 0})`;
  const cell = (i, fn) => { g.save(); g.translate((i % 4) * S, Math.floor(i / 4) * S); g.beginPath(); g.rect(2, 2, S - 4, S - 4); g.clip(); fn(); g.restore(); };
  const leaf = (x, y, a, len, wid, v) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = grey(v); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .42, -wid, len, 0); g.quadraticCurveTo(len * .42, wid, 0, 0); g.fill(); g.fillStyle = grey(v * .78); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .42, wid, len, 0); g.lineTo(0, 0); g.fill(); g.strokeStyle = grey(Math.min(255, v * 1.25)); g.lineWidth = Math.max(1, wid * .09); g.beginPath(); g.moveTo(0, 0); g.lineTo(len * .86, 0); g.stroke(); g.restore(); };
  const clump = (n, len, wid, rad, lo, hi) => { for (let i = 0; i < n; i++) { const a = R() * 6.2832, r = Math.pow(R(), .62) * rad, x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r * .94, dir = a + (R() - .5) * 2.2, l = len * (.65 + R() * .6); leaf(x - Math.cos(dir) * l * .5, y - Math.sin(dir) * l * .5, dir, l, wid * (.7 + R() * .6), lo + (hi - lo) * Math.pow(i / n, .8) * (.75 + R() * .25)); } };
  cell(0, () => clump(190, 84, 24, 196, 95, 255)); cell(1, () => clump(560, 42, 15, 204, 100, 255));
  cell(2, () => { // a hanging vine, root at the left
    for (let k = 0; k < 7; k++) { let y = S * (.12 + .126 * k), x = 0; const L = S * (.55 + R() * .44); g.strokeStyle = grey(90); g.lineWidth = 4; g.beginPath(); g.moveTo(0, y); const pts = []; while (x < L) { x += 13; y += (R() - .5) * 11; g.lineTo(x, y); pts.push([x, y]); } g.stroke(); for (const [px, py] of pts) for (let j = 0; j < 2; j++) leaf(px, py, (R() - .5) * 3.4, 24 + R() * 18, 12 + R() * 6, 110 + R() * 145); }
  });
  cell(3, () => { // a bough of needles
    g.strokeStyle = grey(70); g.lineWidth = 9; g.beginPath(); g.moveTo(0, S / 2); g.lineTo(S - 40, S / 2); g.stroke();
    for (let i = 0; i < 24; i++) { const x = 10 + i * 19.5, span = (1 - i / 28) * 225 + 18; for (const side of [-1, 1]) { const ex = x + 34 + R() * 22, ey = S / 2 + side * span * (.7 + R() * .3); g.strokeStyle = grey(80); g.lineWidth = 4; g.beginPath(); g.moveTo(x, S / 2); g.lineTo(ex, ey); g.stroke(); for (let j = 0; j < 26; j++) { const u = j / 26, px = x + (ex - x) * u, py = S / 2 + (ey - S / 2) * u; for (const s2 of [-1, 1]) { g.strokeStyle = grey(125 + R() * 130); g.lineWidth = 4.2; const a = Math.atan2(ey - S / 2, ex - x) + s2 * (.6 + R() * .45); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * (24 + R() * 16), py + Math.sin(a) * (24 + R() * 16)); g.stroke(); } } } }
  });
  cell(4, () => { // fern
    g.strokeStyle = grey(150); g.lineWidth = 6; g.beginPath(); g.moveTo(0, S / 2); g.lineTo(S - 24, S / 2); g.stroke();
    for (let i = 0; i < 26; i++) { const x = 20 + i * 18.4, span = 215 * Math.sin(Math.min(1, (i + 3) / 30) * Math.PI); for (const side of [-1, 1]) { const a = side * 1.15; for (let j = 0; j < 10; j++) { const u = (j + .4) / 10, px = x + Math.cos(a) * span * u, py = S / 2 + Math.sin(a) * span * u; for (const s2 of [-1, 1]) leaf(px, py, a + s2 * .8, 24 * (1 - u * .6) + 8, 7, 130 + R() * 120); } } }
  });
  cell(5, () => { for (let i = 0; i < 16; i++) { const x = 20 + R() * (S - 40), h = 180 + R() * 300; g.strokeStyle = grey(150); g.lineWidth = 5; g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x, S - h * .6, x + (R() - .5) * 90, S - h); g.stroke(); for (let k = 0; k < 9; k++) leaf(x + (R() - .5) * 50, S - h * (k / 9), (R() - .5) * 2 - 1.57, 60, 12, 120 + R() * 120); } });
  cell(6, () => { for (let i = 0; i < 60; i++) { let x = S / 2 + (R() - .5) * 90, y = S - 14, a = -Math.PI / 2 + (R() - .5) * 2.1; for (let j = 0; j < 7; j++) { const nx = x + Math.cos(a) * 52, ny = y + Math.sin(a) * 52; g.strokeStyle = grey(90 + R() * 80); g.lineWidth = 7 - j * .8; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); if (j > 1) for (let k = 0; k < 5; k++) leaf(nx, ny, R() * 6, 30, 11, 120 + R() * 130); x = nx; y = ny; a += (R() - .5) * .75; } } });
  cell(7, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); });
  const d = g.getImageData(0, 0, c.width, c.height).data, out = new Uint8Array(d.length); for (let i = 0; i < d.length; i += 4) { const a = d[i + 3], v = a > 40 ? d[i] : 170; out[i] = out[i + 1] = out[i + 2] = v; out[i + 3] = a; }
  const tx = new THREE.DataTexture(out, c.width, c.height, THREE.RGBAFormat, THREE.UnsignedByteType); tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.generateMipmaps = true; tx.anisotropy = 4; tx.needsUpdate = true; return tx;
}

class Shape {
  constructor() { this.p = []; this.n = []; this.u = []; this.m = []; this.i = []; }
  vert(p, n, u, v, id, sway, ao, cell) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.m.push(id, sway, ao, cell); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  geo(n) {
    const g = new THREE.InstancedBufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('aM', f(this.m, 4)); g.setIndex(this.i);
    for (const k of ['aI0', 'aI1']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; return g;
  }
}
const UP = V(0, 1, 0);
function tube(M, pts, radii, sides, id, ao0 = .55, ao1 = .9, sway = 0, flare = null) {
  const rings = [];
  for (let k = 0; k < pts.length; k++) {
    const dir = V().subVectors(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)]).normalize(), side = V().crossVectors(dir, Math.abs(dir.y) > .95 ? V(1, 0, 0) : UP).normalize(), fw = V().crossVectors(side, dir).normalize(), ring = [];
    for (let s = 0; s <= sides; s++) { const a = s / sides * 6.28318, n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(fw, Math.sin(a)), rr = radii[k] * (flare ? flare(a, k / (pts.length - 1)) : 1); ring.push(M.vert(pts[k].clone().addScaledVector(n, rr), n, s / sides * Math.max(1, Math.round(radii[0] * 6)), pts[k].y * .4 + k * .1, id, sway * k / (pts.length - 1), ao0 + (ao1 - ao0) * k / (pts.length - 1), 7)); }
    rings.push(ring);
  }
  for (let k = 0; k < rings.length - 1; k++) for (let s = 0; s < sides; s++) M.quad(rings[k][s], rings[k + 1][s], rings[k + 1][s + 1], rings[k][s + 1]);
}
function crown(M, R, center, rad, count, size, cellId, o = {}) {
  const whole = o.whole ?? center, wr = o.wholeR ?? rad;
  for (let k = 0; k < count; k++) {
    const y = 1 - (k + .5) / count * 1.72, ring = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996 + R() * .6, depth = .62 + .42 * Math.pow(R(), .5), dir = V(Math.cos(a) * ring, y, Math.sin(a) * ring), p = V(dir.x * rad.x, dir.y * rad.y, dir.z * rad.z).multiplyScalar(depth).add(center), face = dir.clone().add(V(R() - .5, R() - .1, R() - .5).multiplyScalar(1.5)).normalize();
    const right = V().crossVectors(face, Math.abs(face.y) > .9 ? V(1, 0, 0) : UP).normalize(), up = V().crossVectors(right, face).normalize(), sp = R() * 6.2832, cs = Math.cos(sp), sn = Math.sin(sp), rx = right.clone().multiplyScalar(cs).addScaledVector(up, sn), ry = up.clone().multiplyScalar(cs).addScaledVector(right, -sn), s = size * (.78 + R() * .44), ids = [];
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const q = p.clone().addScaledVector(rx, (u - .5) * s).addScaledVector(ry, (v - .5) * s), rel = q.clone().sub(center); rel.set(rel.x / rad.x, rel.y / rad.y, rel.z / rad.z); const tr = q.clone().sub(whole); tr.set(tr.x / wr.x, tr.y / wr.y, tr.z / wr.z);
      const nr = rel.clone().normalize().lerp(tr.clone().normalize(), .4).lerp(face, .18).add(V(0, .1, 0)).normalize(); ids.push(M.vert(q, nr, u, v, 1, .7 + .3 * tr.length(), clamp(.14 + .5 * Math.min(tr.length(), 1.2) + .3 * tr.y + (o.whole ? .2 * rel.y : 0), .1, 1), cellId));
    }
    M.quad(ids[0], ids[1], ids[2], ids[3]);
  }
}
function frond(M, R, root, dir, len, width, droop, rise, segs, cellId, ao, id = 1) {
  const side = V().crossVectors(dir, UP).normalize(), rows = [];
  for (let k = 0; k <= segs; k++) {
    const u = k / segs, c = root.clone().addScaledVector(dir, len * u * (1 - .12 * u)).add(V(0, rise * u - droop * u * u, 0)), tan = dir.clone().multiplyScalar(len).add(V(0, rise - 2 * droop * u, 0)).normalize(), n = V().crossVectors(side, tan).normalize(); if (n.y < 0) n.negate(); const w = width * .5, q = ao + (1 - ao) * u;
    rows.push([M.vert(c.clone().addScaledVector(side, -w).add(V(0, -w * .22, 0)), n.clone().addScaledVector(side, -.45).normalize(), u, 0, id, .4 + u, q, cellId), M.vert(c, n, u, .5, id, .4 + u, q, cellId), M.vert(c.clone().addScaledVector(side, w).add(V(0, -w * .22, 0)), n.clone().addScaledVector(side, .45).normalize(), u, 1, id, .4 + u, q, cellId)]);
  }
  for (let k = 0; k < segs; k++) { M.quad(rows[k][0], rows[k + 1][0], rows[k + 1][1], rows[k][1]); M.quad(rows[k][1], rows[k + 1][1], rows[k + 1][2], rows[k][2]); }
}
function blob(M, R, center, rad, detail, rough, id, ao0, ao1) {
  const ico = new THREE.IcosahedronGeometry(1, detail), pos = ico.attributes.position, seen = new Map(), verts = [];
  for (let k = 0; k < pos.count; k++) { const d = V(pos.getX(k), pos.getY(k), pos.getZ(k)).normalize(), key = `${d.x.toFixed(4)},${d.y.toFixed(4)},${d.z.toFixed(4)}`; if (!seen.has(key)) seen.set(key, { d, r: 1 + (R() - .5) * 2 * rough }); verts.push(seen.get(key)); }
  for (let k = 0; k < verts.length; k += 3) { const t = [verts[k], verts[k + 1], verts[k + 2]], ps = t.map(v => V(v.d.x * rad.x, v.d.y * rad.y, v.d.z * rad.z).multiplyScalar(v.r).add(center)), fn = V().subVectors(ps[1], ps[0]).cross(V().subVectors(ps[2], ps[0])).normalize(), ids = t.map((v, j) => M.vert(ps[j], v.d.clone().lerp(fn, id === 3 ? .6 : .3).normalize(), 0, 0, id, 0, ao0 + (ao1 - ao0) * (v.d.y * .5 + .5), 7)); M.i.push(...ids); }
}
function cone(M, y0, y1, r, sides, id, ao0, ao1) { for (let s = 0; s < sides; s++) { const a = s / sides * 6.2832, a2 = (s + 1) / sides * 6.2832, sl = r / (y1 - y0), n0 = V(Math.cos(a), sl, Math.sin(a)).normalize(), n1 = V(Math.cos(a2), sl, Math.sin(a2)).normalize(); M.i.push(M.vert(V(Math.cos(a) * r, y0, Math.sin(a) * r), n0, 0, 0, id, 0, ao0, 7), M.vert(V(0, y1, 0), n0.clone().add(n1).normalize(), 0, 0, id, 0, ao1, 7), M.vert(V(Math.cos(a2) * r, y0, Math.sin(a2) * r), n1, 0, 0, id, 0, ao0, 7)); } }

/** lod 0 near, 1 middle, 2 far */
export function build(name, lod) {
  const M = new Shape(), R = rng(name.length * 131 + name.charCodeAt(0) * 7 + lod * 3);
  const broad = (tH, c, rad, n, size, cellId) => {
    if (lod === 2) { blob(M, R, c, rad.clone().multiplyScalar(1.05), 1, .20, 2, .3, 1); tube(M, [V(0, -1, 0), V(0, c.y, 0)], [.5, .3], 3, 0, .3, .4); return; }
    tube(M, [V(0, -1.5, 0), V(.1, .6, 0), V(.3, tH * .45, .1), V(-.1, tH, .2)], [1.15, .62, .48, .28], lod ? 4 : 10, 0, .3, .5, 0, (a, u) => 1 + .25 * Math.sin(a * 5) * Math.max(0, 1 - u * 3));
    if (lod === 0) for (let k = 0; k < 8; k++) { const a = k * 1.35 + R(), h = tH * (.45 + .07 * k), end = V(Math.cos(a) * rad.x * .66, c.y + (R() - .45) * rad.y * .7, Math.sin(a) * rad.z * .66); tube(M, [V(0, h, 0), V(end.x * .4, (h + end.y) * .48, end.z * .45), end], [.28, .17, .05], 5, 0, .35, .6); }
    if (lod === 1) blob(M, R, c, rad.clone().multiplyScalar(.5), 0, .2, 2, .16, .5);
    const K = lod ? 6 : 13, total = lod ? Math.round(n * .34) : Math.round(n * 2.0);
    for (let k = 0; k < K; k++) { const y = k === 0 ? 1 : 1 - (k / (K - 1)) * 1.5, ring = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996 + R() * .8, out = k === 0 ? .52 : .62 + R() * .22, cc = V(Math.cos(a) * ring * rad.x * out, y * rad.y * out * .9, Math.sin(a) * ring * rad.z * out).add(c), f = .36 + R() * .16; crown(M, R, cc, V(rad.x * f, rad.y * f * 1.05, rad.z * f), Math.max(2, Math.round(total / K)), lod ? size * 1.45 : size * .56, cellId, { whole: c, wholeR: rad }); }
  };
  if (name === 'broad') broad(9.5, V(0, 12.5, 0), V(6.6, 5.4, 6.6), 92, 3.9, 0);
  else if (name === 'birch') broad(8, V(0, 10.5, 0), V(4.2, 5.2, 4.2), 84, 3.0, 1);
  else if (name === 'pine') {
    if (lod === 2) { cone(M, 3, 17, 4.2, 6, 2, .25, .8); cone(M, 11, 27, 2.9, 6, 2, .5, 1); }
    else {
      tube(M, [V(0, -1.5, 0), V(0, 1, 0), V(.1, 12, 0), V(0, 26, 0)], [.75, .5, .32, .04], lod ? 4 : 9, 0, .3, .6); const tiers = lod ? 8 : 20, per = lod ? 4 : 7;
      for (let t = 0; t < tiers; t++) { const u = t / (tiers - 1), y = 4 + u * 20.6, len = (4.7 * (1 - u) + .9) * (lod ? 1.05 : 1); for (let k = 0; k < per; k++) { const a = k / per * 6.2832 + t * 1.7 + R() * .4; frond(M, R, V(0, y + R() * .6, 0), V(Math.cos(a), 0, Math.sin(a)), len * (.8 + R() * .4), len * (lod ? 1.2 : .74), len * .55, len * .12, lod ? 1 : 3, 3, .24 + .3 * u); } } cone(M, 23, 27.6, .9, 5, 2, .6, 1);
    }
  } else if (name === 'giant') { // the old ones by the river
    const H = 62, fl = (a, u) => 1 + (.30 * Math.sin(a * 6 + .5) + .16 * Math.sin(a * 11 + 2)) * Math.max(0, 1 - u * 5) + .05 * Math.sin(a * 17) * (1 - u);
    if (lod === 2) { tube(M, [V(0, -1, 0), V(0, 30, 0), V(0, 56, 0)], [2.2, 1.3, .3], 5, 0, .3, .6); blob(M, R, V(0, 45, 0), V(7.5, 17, 7.5), 1, .24, 2, .25, 1); return M; }
    const seg = lod ? 5 : 16, pts = [], rad = []; for (let k = 0; k <= seg; k++) { const u = Math.pow(k / seg, 1.6); pts.push(V(Math.sin(u * 3) * .5, -1.5 + u * (H + 1.5), 0)); rad.push(2.0 * (1 - u * .86) + 1.7 * Math.exp(-u * 26)); } tube(M, pts, rad, lod ? 8 : 40, 0, .34, .7, 0, fl);
    const tiers = lod ? 9 : 26; for (let t = 0; t < tiers; t++) {
      const u = t / (tiers - 1), y = 17 + u * 43, len = (8.2 * (1 - u * .78)) * (.6 + R() * .6);
      for (let k = 0; k < (lod ? 3 : 4); k++) { const a = k * 2.1 + t * 2.4 + R(), d = V(Math.cos(a), 0, Math.sin(a)); if (!lod) tube(M, [V(0, y, 0), d.clone().multiplyScalar(len * .7).add(V(0, y - len * .06, 0))], [.26, .06], 4, 0, .3, .5); for (let j = 0; j < (lod ? 1 : 3); j++) { const r0 = d.clone().multiplyScalar(len * (.12 + j * .24)).add(V(0, y, 0)), a2 = a + (j - 1) * .5; frond(M, R, r0, V(Math.cos(a2), 0, Math.sin(a2)), len * .72, len * (lod ? .9 : .52), len * .30, len * .04, 2, 3, .28 + .3 * u); } }
    } crown(M, R, V(0, 60, 0), V(2, 4, 2), lod ? 5 : 18, 2.6, 3);
  } else if (name === 'fern') { for (let k = 0; k < (lod ? 6 : 12); k++) { const a = k * 2.39996 + R() * .3; frond(M, R, V(0, .1, 0), V(Math.cos(a), 0, Math.sin(a)), 1.15 + R() * .5, .55, .8, 1.15 + R() * .5, lod ? 2 : 5, 4, .35); } }
  else if (name === 'shrub') {
    for (let k = 0; k < (lod ? 5 : 14); k++) { const a = k * 2.39996, d = V(Math.cos(a), 0, Math.sin(a)), r = V().crossVectors(UP, d).normalize(), off = d.clone().multiplyScalar(R() * .6), ids = []; for (const [u, v] of [[0, 1], [1, 1], [1, 0], [0, 0]]) { const p = off.clone().addScaledVector(r, (u - .5) * 2.1).add(V(0, (1 - v) * 1.8, 0)).addScaledVector(d, (1 - v) * .6); ids.push(M.vert(p, V(p.x, .8, p.z).normalize(), u, v, 1, (1 - v) * .4, .3 + .7 * (1 - v), 6)); } M.quad(ids[0], ids[1], ids[2], ids[3]); } if (!lod) crown(M, R, V(0, 1, 0), V(1.1, .8, 1.1), 22, .8, 1);
  } else if (name === 'reed') { for (let k = 0; k < (lod ? 3 : 7); k++) { const a = k * 2.4, d = V(Math.cos(a), 0, Math.sin(a)), r = V(-d.z, 0, d.x), off = d.clone().multiplyScalar(.2 + R() * .4), ids = []; for (const [u, v] of [[0, 1], [1, 1], [1, 0], [0, 0]]) { const p = off.clone().addScaledVector(r, (u - .5) * 1.1).add(V(0, (1 - v) * 1.5, 0)); ids.push(M.vert(p, V(d.x * .4, .9, d.z * .4).normalize(), u, v, 1, (1 - v) * .6, .4 + .6 * (1 - v), 5)); } M.quad(ids[0], ids[1], ids[2], ids[3]); } }
  else if (name === 'vine') { for (let k = 0; k < (lod ? 2 : 4); k++) { const x = (k - 1.5) * .9 * (lod ? 1.6 : 1), z = R() * .5, L = 4 + R() * 4, rows = [], seg = 4; for (let j = 0; j <= seg; j++) { const u = j / seg; rows.push([M.vert(V(x - 1, -L * u, z + Math.sin(u * 3) * .3), V(0, .3, 1).normalize(), u, 0, 1, u * .7, .5 + .5 * u, 2), M.vert(V(x + 1, -L * u, z + Math.sin(u * 3) * .3), V(0, .3, 1).normalize(), u, 1, 1, u * .7, .5 + .5 * u, 2)]); } for (let j = 0; j < seg; j++) M.quad(rows[j][0], rows[j + 1][0], rows[j + 1][1], rows[j][1]); } }
  else if (name === 'rock') blob(M, R, V(0, .25, 0), V(1.25, .85, 1.0), lod === 0 ? 3 : lod === 1 ? 1 : 0, lod === 0 ? .13 : .22, 3, .3, 1);
  else if (name === 'snag') { tube(M, [V(0, -1.5, 0), V(.25, 4, .1), V(-.2, 8.5, -.1), V(.15, 12.5, .1)], [.6, .42, .28, .04], lod ? 4 : 8, 0, .6, 1); if (lod < 2) for (let k = 0; k < 7; k++) { const a = k * 2.1 + R(), h = 3.5 + k * 1.2, l = 1.6 + R() * 2; tube(M, [V(0, h, 0), V(Math.cos(a) * l * .6, h + .8, Math.sin(a) * l * .6), V(Math.cos(a) * l, h + 2 + R(), Math.sin(a) * l)], [.16, .09, .02], 4, 0, .6, 1); } }
  return M;
}
