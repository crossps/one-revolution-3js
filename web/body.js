// bodies: flesh described as smooth-joined shapes hung on bones, turned into skin by surface nets
import * as THREE from 'three';
import { V, clamp, rng } from './lib.js';

export const NB = 24; // bones per body in the pose texture
/** what a patch of a body is made of */
export const F = { skin: 0, hair: 1, hide: 2, cloth: 3, dark: 4, shell: 5, joint: 6, visor: 7, wood: 8, metal: 9, flint: 10, phone: 11, fur: 12, ivory: 13, deer: 14, hoof: 15, eye: 16, straw: 17, cloth2: 18, stone: 19, leather: 20 };

const P = (b, m, a, e, r0, r1 = r0, k = .03, o = {}) => ({ b, m, a, e, r0, r1, k, sx: o.sx ?? 1, sy: o.sy ?? 1, sz: o.sz ?? 1, cut: o.cut ?? 0, lump: (o.lump ?? 0) });
const S = (b, m, a, r, k = .03, o = {}) => P(b, m, a, a, r, r, k, o);
const mir = (list, map) => list.map(p => ({ ...p, b: map(p.b), a: [-p.a[0], p.a[1], p.a[2]], e: [-p.e[0], p.e[1], p.e[2]] }));

// ---------------------------------------------------------------- a person, 1.78 m, arms held off the sides
export const HUMAN = { // joints at rest: y up, z ahead, x to the left hand
  j: [[0, .98, 0], [0, 1.09, -.005], [0, 1.27, -.02], [0, 1.49, -.015], [0, 1.575, .005], [.185, 1.425, -.02], [.375, 1.215, -.025], [.545, 1.02, .0], [-.185, 1.425, -.02], [-.375, 1.215, -.025], [-.545, 1.02, .0], [.095, .94, 0], [.105, .515, .01], [.11, .085, -.02], [-.095, .94, 0], [-.105, .515, .01], [-.11, .085, -.02], [0, 0, 0], [.085, .80, 0], [-.085, .80, 0]],
  par: [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15, -1, 0, 0],
};
const flip = b => ({ 5: 8, 6: 9, 7: 10, 11: 14, 12: 15, 13: 16, 18: 19 }[b] ?? b);
function face(m = F.skin, k = 1) {
  return [S(4, m, [0, 1.690, -.014], .092, .02, { sx: 1.18, sy: .86, sz: .95 }), P(4, m, [0, 1.625, .035], [0, 1.60, .058], .062, .036, .035), // skull, jaw
    P(4, m, [-.03, 1.693, .074], [.03, 1.693, .074], .016 * k, .016 * k, .018), P(4, m, [0, 1.682, .086], [0, 1.650, .108], .009, .0135, .012), S(4, m, [.011, 1.645, .096], .008, .008), S(4, m, [-.011, 1.645, .096], .008, .008),
    S(4, m, [.042, 1.655, .062], .022, .025), S(4, m, [-.042, 1.655, .062], .022, .025), P(4, m, [-.018, 1.619, .088], [.018, 1.619, .088], .0085, .0085, .010), P(4, m, [-.014, 1.608, .087], [.014, 1.608, .087], .009, .009, .008), S(4, m, [0, 1.581, .078], .019, .02),
    { ...S(4, m, [.031, 1.676, .089], .0135, .008), cut: 1 }, { ...S(4, m, [-.031, 1.676, .089], .0135, .008), cut: 1 }, S(4, F.eye, [.030, 1.676, .076], .0115, .002), S(4, F.eye, [-.030, 1.676, .076], .0115, .002),
    P(4, m, [.082, 1.685, -.012], [.084, 1.652, -.006], .014, .010, .008, { sx: 1.3 }), P(4, m, [-.082, 1.685, -.012], [-.084, 1.652, -.006], .014, .010, .008, { sx: 1.3 }), P(3, m, [0, 1.46, -.02], [0, 1.60, -.008], .056, .052, .03)];
}
const hand = (m = F.skin) => { // a loose fist, left
  const o = [P(7, m, [.545, 1.02, 0], [.590, .962, .014], .026, .031, .02, { })]; for (let i = 0; i < 4; i++) { const z = -.014 + i * .0165; o.push(P(7, m, [.600, .945, z + .004], [.618, .915, z + .012], .0115, .0105, .006), P(7, m, [.618, .915, z + .012], [.598, .898, z + .020], .0105, .009, .005)); } o.push(P(7, m, [.572, .972, .034], [.592, .935, .052], .0125, .010, .012)); return o; };
const armBare = m => [P(5, m, [.165, 1.425, -.02], [.205, 1.405, -.022], .062, .062, .05), P(5, m, [.19, 1.42, -.02], [.375, 1.215, -.025], .052, .038, .03), S(5, m, [.27, 1.33, -.008], .044, .04), P(6, m, [.375, 1.215, -.025], [.42, 1.165, -.016], .038, .042, .02), P(6, m, [.42, 1.165, -.016], [.54, 1.025, 0], .042, .024, .03)];
const legBare = m => [P(11, m, [.095, .93, -.005], [.105, .53, .015], .092, .054, .05), S(11, m, [.085, .90, -.045], .095, .05), P(12, m, [.105, .52, .012], [.108, .50, .012], .052, .050, .02), P(12, m, [.107, .42, -.012], [.11, .10, -.018], .054, .032, .04)];
const foot = m => [P(13, m, [.11, .065, -.045], [.115, .042, .06], .040, .036, .02, {}), P(13, m, [.115, .038, .06], [.122, .026, .135], .036, .022, .02, { sy: 1 }), S(13, m, [.108, .045, -.055], .036, .02)];
const torso = (m, w = 1) => [P(2, m, [.075 * w, 1.37, -.005], [-.075 * w, 1.37, -.005], .112, .112, .05, { sz: 1.12 }), P(2, m, [.06 * w, 1.26, .0], [-.06 * w, 1.26, .0], .108, .108, .06, { sz: 1.12 }), P(1, m, [.04, 1.11, .005], [-.04, 1.11, .005], .102, .102, .06, { sz: 1.06 }), P(0, m, [.06, .97, -.01], [-.06, .97, -.01], .115, .115, .06, { sz: 1.02 }), P(2, m, [.14 * w, 1.44, -.025], [0, 1.49, -.025], .052, .052, .05), P(2, m, [-.14 * w, 1.44, -.025], [0, 1.49, -.025], .052, .052, .05), S(2, m, [.065, 1.345, .068], .07, .05), S(2, m, [-.065, 1.345, .068], .07, .05)];
const both = l => [...l, ...mir(l, flip)];
const hairLong = [S(4, F.hair, [0, 1.712, -.032], .108, .02, { sx: 1.10, sy: .95, lump: .022 }), P(4, F.hair, [0, 1.66, -.075], [0, 1.50, -.085], .085, .055, .03, { lump: .025 }), P(4, F.hair, [.075, 1.69, -.03], [.092, 1.54, -.035], .040, .022, .02, { lump: .02 }), P(4, F.hair, [-.075, 1.69, -.03], [-.092, 1.54, -.035], .040, .022, .02, { lump: .02 })];
const beard = [P(4, F.hair, [0, 1.600, .064], [0, 1.515, .080], .044, .018, .015, { lump: .014 }), P(4, F.hair, [.052, 1.645, .030], [.02, 1.585, .070], .022, .024, .015, { lump: .01 }), P(4, F.hair, [-.052, 1.645, .030], [-.02, 1.585, .070], .022, .024, .015, { lump: .01 })];
const cap = (m, r = .104) => [S(4, m, [0, 1.724, -.018], r, .012, { sx: 1.10, sy: 1.12 })];
const tunic = (m, len, flare, o = {}) => { // skirt hangs from the hips and is pushed by the thighs
  const y1 = .98 - len, L = { lump: o.lump ?? 0 }; return [P(0, m, [.045, 1.0, -.005], [-.045, 1.0, -.005], .135, .135, .05, L), P(18, m, [.055, .95, 0], [.075, y1, .012], .118, .085 + flare, .06, L), P(19, m, [-.055, .95, 0], [-.075, y1, .012], .118, .085 + flare, .06, L), P(0, m, [0, .93, -.02], [0, y1 + .05, -.015], .11, .085 + flare * .8, .07, L)]; };

export const CAST = {
  hunter: () => [...face(F.skin, 1.35), ...hairLong, ...beard, ...torso(F.skin, 1.08), ...both([...armBare(F.skin), ...hand(), ...legBare(F.skin), ...foot(F.leather), P(12, F.hide, [.107, .40, -.01], [.11, .12, -.016], .064, .050, .02, { lump: .012 })]),
    ...tunic(F.hide, .42, .035, { lump: .03 }), P(2, F.fur, [.17, 1.45, -.045], [-.17, 1.45, -.045], .085, .085, .05, { lump: .05 }), P(2, F.fur, [.10, 1.40, -.09], [.02, 1.10, -.11], .095, .06, .06, { lump: .05 }), P(2, F.fur, [-.10, 1.40, -.09], [-.02, 1.12, -.11], .095, .06, .06, { lump: .05 }), P(2, F.hide, [.15, 1.43, .06], [-.10, 1.08, .085], .045, .05, .03, { lump: .02 })],
  woman: () => [...face(F.skin, .9), ...hairLong, P(4, F.hair, [0, 1.60, -.09], [0, 1.34, -.11], .075, .05, .03, { lump: .02 }), ...torso(F.hide, .95), ...both([...armBare(F.skin), ...hand(), ...legBare(F.skin), ...foot(F.leather)]), ...tunic(F.hide, .62, .05, { lump: .03 }), P(2, F.fur, [.15, 1.45, -.03], [-.15, 1.45, -.03], .08, .08, .05, { lump: .045 })],
  farmer: () => [...face(), ...cap(F.hair), ...beard.slice(0, 1), ...torso(F.cloth, 1.03), ...both([...armBare(F.cloth).map(p => ({ ...p, r0: p.r0 + .013, r1: p.r1 + .016 })), ...hand(), ...legBare(F.cloth2).map(p => ({ ...p, r0: p.r0 + .01, r1: p.r1 + .018 })), ...foot(F.leather)]), ...tunic(F.cloth, .48, .045), P(0, F.leather, [.05, 1.05, 0], [-.05, 1.05, 0], .128, .128, .004, { sy: 3.2 }),
    S(4, F.straw, [0, 1.748, -.01], .105, .008, { sy: .92 }), S(4, F.straw, [0, 1.738, -.008], .265, .004, { sy: 14 })],
  robed: () => [...face(), ...hairLong, P(4, F.leather, [.06, 1.70, -.01], [-.06, 1.70, -.01], .098, .098, .003, { sy: 7 }), P(4, F.hair, [0, 1.60, -.09], [0, 1.36, -.12], .07, .04, .03, { lump: .02 }), ...torso(F.cloth, 1.06), ...both([...armBare(F.cloth).map(p => p.b === 5 ? ({ ...p, r0: p.r0 + .022, r1: p.r1 + .040 }) : ({ ...p, m: F.skin })), ...hand(), ...foot(F.leather), P(11, F.cloth, [.09, .9, 0], [.1, .5, 0], .1, .09, .05), P(12, F.cloth, [.1, .5, 0], [.1, .16, -.01], .09, .085, .05)]), ...tunic(F.cloth, .80, .07),
    P(2, F.cloth2, [.15, 1.43, -.02], [-.15, 1.43, -.02], .092, .092, .05), P(2, F.cloth2, [.07, 1.40, -.07], [.05, 1.16, -.085], .095, .085, .05), P(2, F.cloth2, [-.07, 1.40, -.07], [-.05, 1.16, -.085], .095, .085, .05), P(0, F.leather, [.05, 1.05, 0], [-.05, 1.05, 0], .134, .134, .004, { sy: 3 })],
  worker: () => [...face(), ...cap(F.dark, .112), P(4, F.dark, [-.05, 1.712, .085], [.05, 1.712, .085], .016, .016, .008, { sy: 1.6 }), ...beard.slice(1), ...torso(F.cloth2, 1.1), P(2, F.dark, [.07, 1.35, -.005], [-.07, 1.35, -.005], .125, .125, .05, { sz: 1.1 }), P(1, F.dark, [.05, 1.13, 0], [-.05, 1.13, 0], .118, .118, .06), ...both([...armBare(F.cloth2).map(p => ({ ...p, r0: p.r0 + .012, r1: p.r1 + .012 })), ...hand(), ...legBare(F.cloth).map(p => ({ ...p, r0: p.r0 + .014, r1: p.r1 + .022 })), ...foot(F.leather)]), P(0, F.leather, [.02, 1.15, .085], [.02, .70, .10], .10, .13, .02, { sz: 2.2 })],
  modern: () => [...face(), S(4, F.hair, [0, 1.716, -.026], .104, .015, { sx: 1.13, sy: .98, lump: .008 }), P(4, F.hair, [0, 1.67, -.07], [0, 1.60, -.075], .062, .045, .03), ...torso(F.cloth, 1.05).map(p => ({ ...p, r0: p.r0 + .016, r1: p.r1 + .016 })), P(3, F.cloth2, [0, 1.485, -.005], [0, 1.515, .0], .082, .078, .02), ...both([...armBare(F.cloth).map(p => ({ ...p, r0: p.r0 + .014, r1: p.r1 + .020 })), ...hand(), ...legBare(F.dark).map(p => ({ ...p, r0: p.r0 + .006, r1: p.r1 + .014 })), ...foot(F.leather)]), ...tunic(F.cloth, .46, .03)],
  android: () => [ // the same body, thought through again
    S(4, F.shell, [0, 1.692, -.008], .094, .02, { sx: 1.22, sy: .82, sz: .96 }), P(4, F.shell, [0, 1.635, .035], [0, 1.605, .05], .05, .034, .03), { ...P(4, F.visor, [-.07, 1.683, .088], [.07, 1.683, .088], .012, .012, .004), cut: 1 }, P(4, F.visor, [-.052, 1.683, .062], [.052, 1.683, .062], .021, .021, .002), P(3, F.joint, [0, 1.47, -.015], [0, 1.59, -.01], .036, .034, .006), P(3, F.joint, [.03, 1.46, 0], [.02, 1.58, .01], .012, .012, .004), P(3, F.joint, [-.03, 1.46, 0], [-.02, 1.58, .01], .012, .012, .004),
    P(2, F.shell, [.08, 1.385, -.01], [-.08, 1.385, -.01], .105, .105, .03, { sz: 1.16 }), P(2, F.shell, [.045, 1.27, .0], [-.045, 1.27, .0], .095, .095, .05, { sz: 1.14 }), S(2, F.shell, [.065, 1.36, .06], .07, .03), S(2, F.shell, [-.065, 1.36, .06], .07, .03), P(1, F.joint, [0, 1.20, -.005], [0, 1.02, -.005], .078, .078, .008, { sx: .8 }), P(0, F.shell, [.065, .965, -.005], [-.065, .965, -.005], .100, .100, .02, { sz: 1.04 }),
    ...both([S(5, F.shell, [.205, 1.42, -.02], .064, .008), P(5, F.shell, [.235, 1.375, -.021], [.345, 1.25, -.024], .046, .036, .006), S(6, F.joint, [.375, 1.215, -.025], .034, .004), P(6, F.shell, [.40, 1.187, -.02], [.525, 1.04, -.002], .041, .026, .006), ...hand(F.joint),
      S(11, F.joint, [.095, .925, 0], .075, .004), P(11, F.shell, [.099, .86, .004], [.105, .59, .014], .084, .056, .008), S(12, F.joint, [.105, .515, .010], .046, .003), P(12, F.shell, [.106, .45, .0], [.11, .15, -.012], .056, .034, .006), S(13, F.joint, [.11, .095, -.02], .032, .003), P(13, F.shell, [.11, .055, -.045], [.117, .036, .115], .040, .028, .01)])],
};

// ---------------------------------------------------------------- mammoth, 3.5 m at the shoulder
export const MAMMOTH = { // 0 hips 1 chest 2 neck 3 head 4..8 trunk 9..20 legs (FL FR HL HR: upper, lower, foot) 21 tail 22 ears
  j: [[0, 2.15, -1.05], [0, 2.45, .35], [0, 2.75, 1.15], [0, 2.85, 1.55], [0, 2.15, 2.22], [0, 1.65, 2.36], [0, 1.20, 2.40], [0, .80, 2.42], [0, .45, 2.50], [.52, 1.95, .85], [.54, 1.02, .78], [.54, .22, .86], [-.52, 1.95, .85], [-.54, 1.02, .78], [-.54, .22, .86], [.46, 1.80, -1.25], [.48, .98, -1.12], [.48, .22, -1.22], [-.46, 1.80, -1.25], [-.48, .98, -1.12], [-.48, .22, -1.22], [0, 2.15, -1.85]],
  par: [-1, 0, 1, 2, 3, 4, 5, 6, 7, 1, 9, 10, 1, 12, 13, 0, 15, 16, 0, 18, 19, 0],
};
const mfl = b => ({ 9: 12, 10: 13, 11: 14, 15: 18, 16: 19, 17: 20 }[b] ?? b);
export const mammothFlesh = () => {
  const f = F.fur, h = F.hide, L = { lump: .07 }; const leg = [P(9, f, [.46, 2.15, .75], [.54, 1.05, .80], .46, .31, .2, L), P(10, f, [.54, 1.02, .80], [.54, .28, .84], .30, .25, .1, L), P(11, F.hoof, [.54, .20, .86], [.54, .10, .88], .26, .28, .06), P(15, f, [.40, 2.0, -1.2], [.48, 1.02, -1.12], .52, .30, .25, L), P(16, f, [.48, 1.0, -1.12], [.48, .28, -1.2], .28, .24, .1, L), P(17, F.hoof, [.48, .20, -1.2], [.48, .10, -1.18], .25, .27, .06)];
  const tusk = []; let a = [.26, 2.05, 2.05], d = V(.16, -.75, .42).normalize(), p = V(...a); for (let i = 0; i < 12; i++) { const q = p.clone().addScaledVector(d, .24); tusk.push(P(3, F.ivory, p.toArray(), q.toArray(), .105 - i * .0075, .105 - (i + 1) * .0075, .01)); p = q; d.applyAxisAngle(V(1, 0, 0), -.23).add(V(i < 5 ? .045 : -.075, 0, 0)).normalize(); }
  const ear = [P(3, h, [.46, 2.95, 1.45], [.66, 2.60, 1.30], .20, .15, .05, { sx: 1, sz: 1 })];
  return [P(0, f, [0, 2.35, -1.15], [0, 2.45, -.3], .86, .95, .3, L), P(1, f, [0, 2.52, -.2], [0, 2.78, .75], .98, .92, .4, L), P(1, f, [0, 3.2, .55], [0, 2.9, -.2], .50, .45, .4, L), P(2, f, [0, 2.8, .9], [0, 2.95, 1.5], .70, .60, .3, L), P(1, f, [0, 1.85, .5], [0, 1.80, -.9], .62, .58, .4, L),
    P(3, f, [0, 3.10, 1.62], [0, 3.35, 1.60], .50, .38, .2, { lump: .05 }), P(3, f, [0, 2.75, 1.80], [0, 2.45, 2.02], .42, .34, .15, { lump: .04 }), P(3, f, [0, 2.3, 1.75], [0, 1.95, 1.7], .30, .16, .15, L), S(3, F.eye, [.385, 2.72, 1.93], .05, .01), S(3, F.eye, [-.385, 2.72, 1.93], .05, .01),
    P(4, h, [0, 2.35, 2.12], [0, 1.65, 2.36], .27, .19, .1), P(5, h, [0, 1.65, 2.36], [0, 1.20, 2.40], .19, .155, .05), P(6, h, [0, 1.20, 2.40], [0, .80, 2.42], .155, .125, .04), P(7, h, [0, .80, 2.42], [0, .45, 2.50], .125, .10, .03), P(8, h, [0, .45, 2.50], [0, .22, 2.62], .10, .075, .03),
    P(21, f, [0, 2.25, -1.85], [0, 1.45, -2.12], .13, .06, .1, { lump: .04 }), ...leg, ...mir(leg, mfl), ...tusk, ...mir(tusk, mfl), ...ear, ...mir(ear, mfl)];
};

// ---------------------------------------------------------------- red deer stag, 1.3 m at the shoulder
export const DEER = { // 0 hips 1 chest 2 neck 3 upper neck 4 head 5..16 legs 17 tail
  j: [[0, 1.13, -.52], [0, 1.12, .32], [0, 1.25, .52], [0, 1.55, .78], [0, 1.78, .92], [.12, 1.0, .40], [.12, .60, .36], [.12, .12, .37], [-.12, 1.0, .40], [-.12, .60, .36], [-.12, .12, .37], [.12, 1.02, -.60], [.13, .58, -.70], [.13, .12, -.62], [-.12, 1.02, -.60], [-.13, .58, -.70], [-.13, .12, -.62], [0, 1.18, -.82]],
  par: [-1, 0, 1, 2, 3, 1, 5, 6, 1, 8, 9, 0, 11, 12, 0, 14, 15, 0],
};
const dfl = b => ({ 5: 8, 6: 9, 7: 10, 11: 14, 12: 15, 13: 16 }[b] ?? b);
export const deerFlesh = () => {
  const d = F.deer, leg = [P(5, d, [.09, 1.06, .38], [.12, .62, .36], .125, .050, .08), P(6, d, [.12, .60, .36], [.12, .34, .365], .042, .030, .02), P(6, d, [.12, .34, .365], [.12, .14, .37], .026, .028, .01), P(7, F.hoof, [.12, .12, .375], [.12, .035, .40], .030, .038, .01), P(11, d, [.08, 1.08, -.55], [.125, .62, -.68], .165, .058, .1), P(12, d, [.13, .60, -.70], [.13, .46, -.67], .046, .036, .02), P(12, d, [.13, .46, -.67], [.13, .14, -.63], .032, .028, .01), P(13, F.hoof, [.13, .12, -.615], [.13, .035, -.59], .030, .038, .01)];
  const ant = [], A = (a, b, r, s) => ant.push(P(4, F.ivory, a, b, r, s, .006)); A([.055, 1.93, .93], [.17, 2.14, .82], .022, .019); A([.17, 2.14, .82], [.30, 2.40, .78], .019, .017); A([.30, 2.40, .78], [.30, 2.66, .86], .017, .008); A([.07, 1.96, .925], [.13, 2.02, 1.14], .016, .006); A([.16, 2.13, .83], [.25, 2.22, 1.02], .015, .006); A([.30, 2.40, .78], [.42, 2.54, .82], .014, .006); A([.31, 2.5, .81], [.24, 2.62, .74], .012, .005);
  const ear = [P(4, d, [.08, 1.87, .86], [.20, 1.93, .80], .032, .012, .01, { })];
  return [P(0, d, [0, 1.12, -.55], [0, 1.08, -.1], .215, .20, .1), P(1, d, [0, 1.08, -.1], [0, 1.06, .34], .205, .225, .1, { sx: 1.08 }), P(1, d, [0, 1.16, .30], [0, 1.26, .50], .16, .15, .1), P(2, d, [0, 1.20, .46], [0, 1.52, .74], .165, .105, .08, { lump: .02 }), P(3, d, [0, 1.52, .74], [0, 1.78, .90], .105, .075, .05), P(4, d, [0, 1.83, .92], [0, 1.79, 1.02], .082, .064, .03), P(4, d, [0, 1.79, 1.02], [0, 1.73, 1.20], .056, .036, .03), S(4, F.hoof, [0, 1.735, 1.225], .024, .01), S(4, F.eye, [.062, 1.835, .985], .018, .004), S(4, F.eye, [-.062, 1.835, .985], .018, .004), P(17, d, [0, 1.18, -.76], [0, 1.02, -.84], .05, .025, .03), ...leg, ...mir(leg, dfl), ...ant, ...mir(ant, dfl), ...ear, ...mir(ear, dfl)];
};

// ---------------------------------------------------------------- flesh to skin
const hsh = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
function vnoise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const L = (a, b, t) => a + (b - a) * t; return L(L(L(hsh(i, j, k), hsh(i + 1, j, k), u), L(hsh(i, j + 1, k), hsh(i + 1, j + 1, k), u), v), L(L(hsh(i, j, k + 1), hsh(i + 1, j, k + 1), u), L(hsh(i, j + 1, k + 1), hsh(i + 1, j + 1, k + 1), u), v), w); }
function distTo(p, x, y, z) {
  const sx = p.sx, sy = p.sy, sz = p.sz, ax = p.a[0], ay = p.a[1], az = p.a[2]; let bx = p.e[0] - ax, by = p.e[1] - ay, bz = p.e[2] - az; const qx = (x - ax) * sx, qy = (y - ay) * sy, qz = (z - az) * sz; bx *= sx; by *= sy; bz *= sz; const bb = bx * bx + by * by + bz * bz; let h = bb > 0 ? (qx * bx + qy * by + qz * bz) / bb : 0; h = h < 0 ? 0 : h > 1 ? 1 : h;
  const dx = qx - bx * h, dy = qy - by * h, dz = qz - bz * h; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (p.r0 + (p.r1 - p.r0) * h);
}
function field(list, fq, ys = .2) {
  return (x, y, z) => { let d = 1e9; for (const p of list) { let e = distTo(p, x, y, z); if (p.lump && e < .2 + p.lump * 4) e += p.lump * (1 - 2 * vnoise(x * fq, y * fq * ys, z * fq)); const k = p.k; if (p.cut) { const h = Math.max(k - Math.abs(-e - d), 0) / k; d = Math.max(d, -e) + h * h * k * .25; } else if (e < d + k) { const h = Math.max(k - Math.abs(e - d), 0) / k; d = Math.min(d, e) - h * h * k * .25; } } return d; };
}
/** boxes: [x0,y0,z0,x1,y1,z1,size of cell] */
export function skin(list, boxes, { fq = 30, soft = 34, ys = .16, lumps = .5, extra = null } = {}) {
  list = list.map(p => ({ ...p, lump: p.lump * lumps }));
  const pos = [], nor = [], bi = [], bw = [], mat = [], idx = [], _ = 0;
  for (const [x0, y0, z0, x1, y1, z1, s] of boxes) {
    const nx = Math.ceil((x1 - x0) / s) + 1, ny = Math.ceil((y1 - y0) / s) + 1, nz = Math.ceil((z1 - z0) / s) + 1, D = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k);
    // only parts whose own bounds touch a 6-cell block are asked
    const B = 6; for (let bk = 0; bk < nz; bk += B) for (let bj = 0; bj < ny; bj += B) for (let bi_ = 0; bi_ < nx; bi_ += B) {
      const cx = x0 + (bi_ + B / 2) * s, cy = y0 + (bj + B / 2) * s, cz = z0 + (bk + B / 2) * s, r = s * B * .9; const L = list.filter(p => distTo(p, cx, cy, cz) < r * Math.max(p.sx, p.sy, p.sz, 1) + p.k + p.lump * 1.2 + .01); if (!L.length) continue; const f = field(L, fq, ys);
      for (let k = bk; k < Math.min(nz, bk + B); k++) for (let j = bj; j < Math.min(ny, bj + B); j++) for (let i = bi_; i < Math.min(nx, bi_ + B); i++) D[at(i, j, k)] = f(x0 + i * s, y0 + j * s, z0 + k * s); }
    const id = new Int32Array(nx * ny * nz).fill(-1), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const c = [D[at(i, j, k)], D[at(i + 1, j, k)], D[at(i, j + 1, k)], D[at(i + 1, j + 1, k)], D[at(i, j, k + 1)], D[at(i + 1, j, k + 1)], D[at(i, j + 1, k + 1)], D[at(i + 1, j + 1, k + 1)]]; let neg = 0; for (const v of c) if (v < 0) neg++; if (neg === 0 || neg === 8) continue;
      let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + t * ((b & 1) - (a & 1)); y += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1)); z += ((a >> 2) & 1) + t * (((b >> 2) & 1) - ((a >> 2) & 1)); n++; }
      id[at(i, j, k)] = pos.length / 3; pos.push(x0 + (i + x / n) * s, y0 + (j + y / n) * s, z0 + (k + z / n) * s);
    }
    const q = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v = D[at(i, j, k)] < 0;
      if (v !== D[at(i + 1, j, k)] < 0) q(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !v); if (v !== D[at(i, j + 1, k)] < 0) q(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !v); if (v !== D[at(i, j, k + 1)] < 0) q(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !v); }
  }
  const eps = boxes[0][6] * .35; for (let v = 0; v < pos.length; v += 3) {
    const x = pos[v], y = pos[v + 1], z = pos[v + 2], L = []; let best = 1e9, bm = 0; const W = new Map();
    for (const p of list) { const e = distTo(p, x, y, z); if (e < .25 * (boxes[0][6] / .016) + .05) L.push(p); if (p.cut) continue; if (e < best) { best = e; bm = p.m; } } for (const p of L) { if (p.cut) continue; const e = distTo(p, x, y, z), w = Math.exp(-(e - best) * soft); W.set(p.b, Math.max(W.get(p.b) ?? 0, w)); }
    const f = field(L, fq, ys), e = eps, gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; nor.push(gx / l, gy / l, gz / l);
    const w = [...W].sort((a, b) => b[1] - a[1]).slice(0, 4); while (w.length < 4) w.push([0, 0]); const t = w.reduce((a, b) => a + b[1], 0) || 1; bi.push(...w.map(q_ => q_[0])); bw.push(...w.map(q_ => q_[1] / t)); mat.push(bm);
  }
  if (extra) extra({ pos, nor, bi, bw, mat, idx }); return { pos, nor, bi, bw, mat, idx };
}
/** a stick of given radii along points, held by one bone */
export function stick(M, pts, rad, sides, bone, m) {
  const rings = []; for (let k = 0; k < pts.length; k++) { const d = V().subVectors(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)]).normalize(), a = V().crossVectors(d, Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), b = V().crossVectors(a, d), ring = []; for (let s = 0; s < sides; s++) { const t = s / sides * 6.2832, n = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)), r = Array.isArray(rad) ? rad[k] : rad, p = pts[k].clone().addScaledVector(n, r); ring.push(M.pos.length / 3); M.pos.push(p.x, p.y, p.z); M.nor.push(n.x, n.y, n.z); M.bi.push(bone, 0, 0, 0); M.bw.push(1, 0, 0, 0); M.mat.push(m); } rings.push(ring); }
  for (let k = 0; k < rings.length - 1; k++) for (let s = 0; s < sides; s++) { const t = (s + 1) % sides; M.idx.push(rings[k][s], rings[k + 1][t], rings[k][t], rings[k][s], rings[k + 1][s], rings[k + 1][t]); }
}
export function slab(M, c, hx, hy, hz, bone, m, rot = null) {
  for (const [n, u, v] of [[V(1, 0, 0), V(0, hy, 0), V(0, 0, hz)], [V(-1, 0, 0), V(0, 0, hz), V(0, hy, 0)], [V(0, 1, 0), V(0, 0, hz), V(hx, 0, 0)], [V(0, -1, 0), V(hx, 0, 0), V(0, 0, hz)], [V(0, 0, 1), V(hx, 0, 0), V(0, hy, 0)], [V(0, 0, -1), V(0, hy, 0), V(hx, 0, 0)]]) {
    const o = V(n.x * hx, n.y * hy, n.z * hz), b = M.pos.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = o.clone().addScaledVector(u, s).addScaledVector(v, t), k = n.clone(); if (rot) { p.applyQuaternion(rot); k.applyQuaternion(rot); } p.add(c); M.pos.push(p.x, p.y, p.z); M.nor.push(k.x, k.y, k.z); M.bi.push(bone, 0, 0, 0); M.bw.push(1, 0, 0, 0); M.mat.push(m); } M.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
}
export function bodyGeo(M, max) {
  const g = new THREE.InstancedBufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', f(M.pos, 3)); g.setAttribute('normal', f(M.nor, 3)); g.setAttribute('aB', f(M.bi, 4)); g.setAttribute('aW', f(M.bw, 4)); g.setAttribute('aF', f(M.mat, 1)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(M.idx), 1));
  for (const k of ['iR', 'iC']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; return g;
}
