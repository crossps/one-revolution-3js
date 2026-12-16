// the built ages: one street plan carries works, then towers, then their ruin. Rings and spokes, the avenue is the way we fly.
import * as THREE from 'three';
import { V, rng, clamp, smooth, lerp, DEG } from './lib.js';
import { Kit, M, frame, matterU, setInst, matterMat } from './matter.js';
import { R_PATH, R_DISC } from './ages.js';
import { BEAT } from './timeline.js';

export function blocks(s0) {
  const out = [];
  for (let b = -5; b <= 5; b++) {
    const ra = R_PATH + b * 58 + (b === 0 ? 15.5 : 7), rb = R_PATH + (b + 1) * 58 - (b === -1 ? 15.5 : 7), rm = (ra + rb) / 2; if (ra < 190 || rb > R_DISC - 18) continue;
    const n = Math.round(Math.PI / 4 * (R_PATH + (b + .5) * 58) / 64), mg = 7 / rm / DEG;
    for (let j = 0; j < n; j++) out.push({ ra, rb, rm, a0: s0 + j * 45 / n + (j ? mg : 8 / rm / DEG), a1: s0 + (j + 1) * 45 / n - (j < n - 1 ? mg : 8 / rm / DEG), b, j, n });
  }
  return out;
}
const near = (b, side) => (side > 0 ? b.b === 0 : b.b === -1);

function tower(K, R, w, d, h, o = {}) {
  const id = h < 34 && R() < .75 ? M.block : M.glass; K.seed = R(); const pod = 6 + R() * 7; let y = 0;
  if (h > 46) { K.box(0, 0, 0, w, pod, d, R() < .5 ? M.block : M.glass); y = pod; w *= .86 - R() * .14; d *= .86 - R() * .14; }
  const style = R(), steps = h > 70 ? 1 + Math.floor(R() * 3) : 1; let hh = h - y;
  for (let k = 0; k < steps; k++) { const q = steps === 1 ? hh : hh * (k === steps - 1 ? 1 : .5 + R() * .2); K.box(0, y, 0, w, q, d, id, { v0: y, tx: style > .85 ? .72 : 1, tz: style > .85 ? .72 : 1 }); y += q; hh -= q; if (k < steps - 1) { w *= .72 + R() * .12; d *= .72 + R() * .12; } if (style > .85) { w *= .72; d *= .72; } }
  // what stands on the roof
  for (let k = 0; k < 2 + R() * 3; k++) K.box((R() - .5) * w * .6, y, (R() - .5) * d * .6, 2 + R() * 4, 1.5 + R() * 3.5, 2 + R() * 4, M.concrete);
  if (h > 80) { const a = 10 + R() * 26; K.cyl(0, y, 0, .55, .12, a, 5, M.iron); K.col(5, .35, .2, 2 + R() * 2); K.ball(0, y + a, 0, .5, .5, .5, M.glow, 5); K.col(0, 0, 0);
    if (R() < .55) { K.col(...[[.4, 1.2, 2.6], [2.4, .6, 1.2], [2.2, 1.2, .5], [.7, 2, 1.8]][Math.floor(R() * 4)]); for (const s of [-1, 1]) { K.box(0, y - .9, s * d / 2, w, .5, .3, M.glow); K.box(s * w / 2, y - .9, 0, .3, .5, d, M.glow); } K.col(0, 0, 0); } }
  else if (R() < .4) { K.cyl(w * .2, y, d * .1, .2, .2, 2.2, 4, M.wood); K.cyl(w * .2, y + 2.2, d * .1, 1.7, 1.7, 3, 10, M.wood); K.cyl(w * .2, y + 5.2, d * .1, 1.9, .1, 1.3, 10, M.slate); }
  return y;
}

function electric(ctx) {
  const K = new Kit(), R = rng(501), lampsAt = [];
  for (const b of blocks(225)) {
    const arc = (b.a1 - b.a0) * DEG * b.rm, dep = b.rb - b.ra, ave = b.b === 0 || b.b === -1, m = ave ? 2 : 1 + Math.floor(R() * 2);
    for (let i = 0; i < m; i++) {
      const az = b.a0 + (i + .5) / m * (b.a1 - b.a0), L = arc / m - 1.2; const core = Math.exp(-Math.pow((b.rm - R_PATH) / 190, 2)), mid = Math.sin(clamp((az - 225) / 45) * Math.PI);
      let h = 16 + R() * 26 + core * (26 + 120 * Math.pow(R(), 1.5)) * (.55 + .6 * mid); if (b.rm < 300) h *= .6;
      K.push(frame(az, b.rm - R_PATH, 0)); const w = dep * (.86 + R() * .14), off = ave ? (b.b === 0 ? -(dep - w) / 2 : (dep - w) / 2) : 0; K.at(off, 0, 0); tower(K, R, w, L, h);
      if (ave) { // shop fronts and talking light over the pavement
        const s = b.b === 0 ? -1 : 1, x = s * w / 2; K.seed = R(); for (let q = 0; q < L / 7; q++) { const z = -L / 2 + 3.5 + q * 7; K.seed = R(); K.col(5.6, 2.9, 1.15 + R() * .7); K.box(x + s * .12, .35, z, .2, 2.9, 5.6, M.shop, { top: false }); K.col(.05, .05, .055, .6); K.box(x + s * 1, 3.7, z, 2, .18, 6.2, M.tgrey, { bottom: true }); }
        const n = 2 + Math.floor(R() * 3); for (let q = 0; q < n; q++) { K.seed = R(); const ww = 1.0 + R() * .9, hh = ww * (3 + Math.floor(R() * 5)) + .12, y = 5.5 + R() * 9, z = (R() - .5) * L * .9; K.col(ww, hh, 1.1 + R() * .6); K.box(x + s * (1 + ww / 2), y, z, ww, hh, .35, M.sign, { top: false }); }
        if (R() < .42 && h > 34) { const ww = L * (.5 + R() * .25), hh = ww * (.5 + R() * .12); K.seed = R(); K.col(ww, hh, .80); K.box(x + s * .45, 11 + R() * 8, 0, .5, hh, ww, M.sign, { top: false }); }
        K.col(0, 0, 0);
      }
      K.pop(); K.pop();
    }
  }
  // lamps, signals, wires along the avenue
  for (let az = 227; az < 268.5; az += 3.4) for (const s of [-1, 1]) { K.push(frame(az + (s > 0 ? 1.7 : 0), s * 12.2, 0)); K.col(.04, .04, .045, .5); K.cyl(0, 0, 0, .12, .07, 8.2, 6, M.tgrey); K.tube([V(0, 8.2, 0), V(-s * 1, 8.9, 0), V(-s * 2.6, 9, 0)], .05, 5, M.tgrey); K.col(9, 6.2, 3.6); K.box(-s * 2.7, 8.82, 0, 1.2, .1, .34, M.glow, { bottom: true }); K.col(0, 0, 0); lampsAt.push({ az: az + (s > 0 ? 1.7 : 0), d: s * 9.5 }); K.pop(); }
  for (const az of [246.2, 262.2]) for (const s of [-1, 1]) { K.push(frame(az, s * 12.4, 0)); K.col(.03, .03, .03, .5); K.cyl(0, 0, 0, .13, .1, 6.6, 6, M.tgrey); K.tube([V(0, 6.5, 0), V(-s * 7, 6.7, 0)], .07, 5, M.tgrey); for (const x of [2.5, 6]) { K.box(-s * x, 5.4, 0, .38, 1.15, .3, M.tgrey, { bottom: true }); K.col(7, .5, .25); K.ball(-s * x, 6.3, -.18, .13, .13, .1, M.glow, 5); K.col(.03, .03, .03, .5); } K.col(0, 0, 0); K.pop(); }
  // a viaduct crosses over the street
  for (const az of [256.5]) { K.push(frame(az, 0, 0)); K.box(0, 9.5, 0, 90, 1.6, 8, M.concrete, { bottom: true }); for (const x of [-13.4, 13.4]) K.box(x, 0, 0, 1.6, 9.5, 2.4, M.concrete); for (const z of [-4, 4]) { K.col(.06, .06, .065, .5); K.box(0, 11.1, z, 90, 1, .15, M.tgrey); } K.col(0, 0, 0); K.pop(); }
  return { mesh: K.mesh(), lampsAt };
}

// ---- brick, chimneys, sheds
function steamTown(ctx) {
  const K = new Kit(), R = rng(77), stacks = [];
  const chimney = (x, z, h) => { K.seed = R(); K.lathe([[h * .058, 0], [h * .05, h * .1], [h * .036, h * .9], [h * .047, h * .92], [h * .046, h * .97], [h * .034, h]].map(p => [p[0], p[1]]), 14, M.brick, { ur: h * .05 }); return h; };
  for (const b of blocks(180)) {
    const arc = (b.a1 - b.a0) * DEG * b.rm, dep = b.rb - b.ra, azc = (b.a0 + b.a1) / 2, ave = b.b === 0 || b.b === -1; const kind = R();
    if (ave && b.a0 < 201) { if (b.a1 < 201) continue; }
    K.push(frame(azc, b.rm - R_PATH, 0));
    if (kind < .5 || ave) { // a works: saw-tooth sheds, a hall, its stacks
      K.seed = R(); const h = 9 + R() * 9, n = Math.max(2, Math.round(arc / 9)); K.box(0, 0, 0, dep, h, arc, M.works); for (let i = 0; i < n; i++) { const z0 = -arc / 2 + i * arc / n, z1 = z0 + arc / n, X = dep / 2; K.quad(V(X, h, z1), V(X, h + 4.2, z0), V(-X, h + 4.2, z0), V(-X, h, z1), M.slate); K.quad(V(-X, h, z0), V(-X, h + 4.2, z0), V(X, h + 4.2, z0), V(X, h, z0), M.iron); K.tri(V(X, h, z0), V(X, h + 4.2, z0), V(X, h, z1), M.brick); K.tri(V(-X, h, z1), V(-X, h + 4.2, z0), V(-X, h, z0), M.brick); }
      const q = 1 + Math.floor(R() * 2.4); for (let i = 0; i < q; i++) { const x = (R() - .5) * dep * .6, z = (R() - .5) * arc * .8, hh = 38 + R() * 34; K.at(x, 0, z); chimney(0, 0, hh); K.pop(); const m = frame(azc, b.rm - R_PATH, 0); stacks.push(V(x, hh, z).applyMatrix4(m)); }
    } else if (kind < .62) { for (let i = 0; i < 3; i++) { K.at((R() - .5) * 18, 0, (i - 1) * arc * .3); const r = 8 + R() * 3; K.seed = R(); K.cyl(0, 0, 0, r, r, 15 + R() * 6, 24, M.iron); for (let k = 0; k < 10; k++) { const a = k * .6283; K.box(Math.cos(a) * (r + .5), 0, Math.sin(a) * (r + .5), .5, 24, .5, M.iron); } K.lathe([[r + .7, 23.4], [r + .7, 24]], 24, M.iron); K.pop(); } }
    else { // rows of back-to-backs
      const rows = 2; for (let k = 0; k < rows; k++) { K.seed = R(); const x = (k - .5) * dep * .52, w = dep * .30, h = 6.4; K.box(x, 0, 0, w, h, arc, M.works); K.gable(x, h, 0, w, arc, 3.6, .3, M.slate, M.brick); for (let i = 0; i < arc / 6; i++) K.box(x + (i % 2 ? 1 : -1), h + 2, -arc / 2 + 3 + i * 6, .9, 3.4, .9, M.brick); } }
    K.pop();
  }
  return { mesh: K.mesh(), stacks };
}

// ---- the same street, long after
function ruinTown(ctx) {
  const K = new Kit(), R = rng(501), S = rng(8);
  for (const b of blocks(315)) {
    const arc = (b.a1 - b.a0) * DEG * b.rm, dep = b.rb - b.ra, ave = b.b === 0 || b.b === -1, m = ave ? 2 : 1 + Math.floor(R() * 2);
    for (let i = 0; i < m; i++) {
      const az = b.a0 + (i + .5) / m * (b.a1 - b.a0), L = arc / m - 2; const wild = smooth(337, 352, az); if (wild > .2 && S() < wild * 1.25) continue; const core = Math.exp(-Math.pow((b.rm - R_PATH) / 190, 2));
      let h = (14 + R() * 22 + core * (14 + 92 * Math.pow(R(), 1.6))) * (1 - .55 * wild); if (ave) { const q = S(); h = q < .30 ? 6 + S() * 6 : q < .80 ? 11 + S() * 17 : 34 + S() * 26; h *= 1 - .4 * wild; if (b.b === -1 && az > 325.6 && az < 330.6) h = 38; } K.push(frame(az, b.rm - R_PATH, 0, (S() - .5) * .04)); K.seed = S();
      const hurt = .32 + S() * .5 + wild * .25, w = dep * .88, off = ave ? (b.b === 0 ? -(dep - w) / 2 : (dep - w) / 2) : 0; K.at(off, 0, 0, 0, (S() - .5) * .05, (S() - .5) * .05); const top = h * 1.02; K.ext = [top, hurt]; K.col(0, 0, 0, 0);
      K.box(0, 0, 0, w, h, L, M.ruin, { top: false }); K.col(0, 0, 0, 1); const fl = Math.floor(h / 3.5); const near_ = ave || core > .5; // floors and columns left showing where the skin has gone
      for (let f = 1; f <= fl; f += near_ ? 1 : 2) K.box(0, f * 3.5 - .3, 0, w - .5, .32, L - .5, M.ruin, { bottom: true }); const nx = near_ ? 4 : 2, nz = near_ ? Math.max(3, Math.round(L / 6)) : 2; for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) K.box((x / (nx - 1) - .5) * (w - 2), 0, (z / (nz - 1) - .5) * (L - 2), .6, h, .6, M.ruin, { top: false });
      if (ave) { const s = b.b === 0 ? -1 : 1; K.col(0, 0, 0, 1); for (let q = 0; q < 26; q++) { const z = (S() - .5) * L, x = s * (w / 2 + S() * S() * 11), r = .3 + S() * 1.3; K.ext = [999, 0]; K.at(x, -.2, z, S() * 6, S() * 2, S() * 2); K.box(0, 0, 0, r * 1.6, r * .7, r * 1.2, M.ruin, { bottom: true }); K.pop(); }
        K.ext = [0, 0]; for (let q = 0; q < 9; q++) { const z = (S() - .5) * L, x = s * w / 2; K.tube([V(x, 3 + S() * h * .4, z), V(x + s * (1 + S()), 2.4 + S() * h * .4, z + S() * 2 - 1)], .02, 3, M.rust); } }
      K.ext = [0, 0]; K.col(0, 0, 0); K.pop(); K.pop();
    }
  }
  // dead lamps
  for (let az = 317; az < 341; az += 3.4) for (const s of [-1, 1]) { K.push(frame(az + (s > 0 ? 1.7 : 0), s * 12.2, 0)); K.at(0, 0, 0, S() * 6, (S() - .5) * .5, (S() - .5) * .5); K.col(.1, .1, .1, 1); const h = S() < .3 ? 3 : 8.2; K.cyl(0, 0, 0, .12, .07, h, 6, M.rust); if (h > 5) K.tube([V(0, 8.2, 0), V(-s, 8.8, 0), V(-s * 2.2, 8.3, .4)], .05, 5, M.rust); K.pop(); K.pop(); }
  return K.mesh();
}

// ---- towers that were ships all along
function ships(ctx) {
  const R = rng(31), list = []; const K = new Kit(); // a blade of black stone, 100 m tall, engines under it
  K.seed = .37; const prof = [[-1, 0], [0, 1.0], [.35, 1.06], [.75, .8], [1, .16]];
  const ring = (y, s) => { const w = 9 * s, d = 5.2 * s; return [V(-w * .55, y, -d), V(w * .55, y, -d), V(w, y, 0), V(w * .55, y, d), V(-w * .55, y, d), V(-w, y, 0)]; };
  const ys = [0, 34, 74, 100], ss = [.92, 1, .78, .16]; K.col(-1, 0, 0);
  for (let k = 0; k < 3; k++) { const a = ring(ys[k], ss[k]), b = ring(ys[k + 1], ss[k + 1]); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; K.quad(a[j], a[i], b[i], b[j], M.ship, undefined, undefined, i * 13, ys[k]); } } { const a = ring(100, .16); K.quad(a[4], a[3], a[2], a[1], M.ship); const b = ring(0, .92); K.quad(b[0], b[1], b[2], b[3], M.iron); K.quad(b[0], b[3], b[4], b[5], M.iron); }
  for (let i = 0; i < 5; i++) { K.at((i - 2) * 2.6, 0, 0); K.lathe([[1.15, -1.8], [.85, -.6], [.7, 0]], 12, M.iron); K.pop(); }
  const add = (az, d, s, yaw) => list.push({ az, d, s, yaw, ph: R(), p: frame(az, d, 0) });
  for (let az = 274.5; az < 313; az += 5.1) for (const s of [-1, 1]) add(az + (s > 0 ? 2.4 : 0), s * (26 + R() * 3), .72 + R() * .25, 0);
  for (const b of blocks(270)) { if (b.b === 0 || b.b === -1) continue; if (R() < .22) continue; add((b.a0 + b.a1) / 2, b.rm - R_PATH, .65 + R() * .8 * Math.exp(-Math.pow((b.rm - R_PATH) / 190, 2)) + R() * .2, R() < .5 ? 0 : Math.PI / 2); }
  const mesh = K.inst(list.length);
  const K2 = new Kit(), S = rng(5); for (const b of blocks(270)) { const arc = (b.a1 - b.a0) * DEG * b.rm, ave = b.b === 0 || b.b === -1; K2.push(frame((b.a0 + b.a1) / 2, b.rm - R_PATH, 0)); K2.seed = S(); if (!ave) { K2.box(0, 0, 0, b.rb - b.ra, 1.2, arc, M.mono); } K2.pop(); } // plinths
  for (let az = 273; az < 313; az += 2.55) for (const s of [-1, 1]) { K2.push(frame(az, s * 14.5, 0)); K2.seed = S(); K2.box(0, 0, 0, .5, 2.6 + (Math.round(az / 2.55) % 4 === 0 ? 7 : 0), .5, M.ceramic); K2.col(2.2, 3.4, 4.6); K2.box(-s * .27, .4, 0, .04, 2, .12, M.glow); K2.col(0, 0, 0); K2.pop(); }
  /** how far ship i has risen at world time t */
  const rise = (o, t) => { const u = t - BEAT.lift - clamp((o.az - 285) / 30, -.2, 1) * .9 - o.ph * .35 - Math.abs(o.d) * .0016; return u < 0 ? 0 : Math.min(4000, 2.6 * u * u + 2.4 * u * u * u + .9 * u ** 4); };
  return { mesh, plinth: K2.mesh(), list, rise };
}

export async function make(ctx) {
  const root = new THREE.Group(), E = electric(ctx), S = steamTown(ctx), Ru = ruinTown(ctx), Sh = ships(ctx);
  root.add(E.mesh, S.mesh, Ru, Sh.mesh, Sh.plinth); ctx.stacks = S.stacks; ctx.ships = Sh; ctx.streetLamps = E.lampsAt;
  ctx.seen = (s, a0, a1, back = 12, fore = 75) => { if (s.y > 120) return true; const a = ((s.az % 360) + 360) % 360; const lo = a - back, hi = a + fore; return [0, 360, -360].some(o => a1 + o > lo && a0 + o < hi); };
  return { solid: root, update(t, s, cam, kind) {
    E.mesh.visible = ctx.seen(s, 225, 270); S.mesh.visible = ctx.seen(s, 180, 225); Ru.visible = ctx.seen(s, 315, 360); Sh.mesh.visible = Sh.plinth.visible = ctx.seen(s, 270, 315);
    matterU.uSync.value = smooth(BEAT.freeze - .1, BEAT.freeze + 2.2, t) * (t > 0 ? 1 : 0);
    if (kind === 'main') {
      const l = []; for (const o of Sh.list) { const y = Sh.rise(o, t); if (y > 3500) continue; const on = y > 0 ? 1 : smooth(BEAT.lift - 2.2, BEAT.lift, t); l.push({ m: new THREE.Matrix4().makeTranslation(0, y, 0).multiply(o.p).multiply(new THREE.Matrix4().makeRotationY(o.yaw)).multiply(new THREE.Matrix4().makeScale(o.s, o.s, o.s)), c: [on, 0, 0], s: o.ph }); } setInst(Sh.mesh, l); if (!ctx.seen(s, 270, 315)) Sh.mesh.visible = false;
      if (ctx.seen(s, 225, 270, 5, 30)) for (const q of E.lampsAt) { const da = q.az - s.az; if (da > -4 && da < 20) s.lamps.push({ p: V(Math.cos(q.az * DEG) * (R_PATH + q.d), 8.6, Math.sin(q.az * DEG) * (R_PATH + q.d)), r: 34, c: [22, 14.5, 8] }); }
    }
  } };
}
