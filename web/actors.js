// actors: poses solved from where hands and feet should be, skinned on the card, drawn by the hundred
import * as THREE from 'three';
import { V, clamp, smooth, lerp, rng } from './lib.js';
import { litMat, litMesh, TRI } from './common.js';
import { NB, F, HUMAN, CAST, MAMMOTH, mammothFlesh, DEER, deerFlesh, skin, stick, slab, bodyGeo } from './body.js';

const ROWS = 760, Q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), UP = V(0, 1, 0), FW = V(0, 0, 1), ID = new THREE.Quaternion();
const uPose = { value: null };

const FLESH = `${TRI}
void flesh(inout Surf s, vec3 p, int f, vec4 tone, float seed){
  float dist=length(uCam-vW), near=smoothstep(60.,8.,dist); vec3 n0=s.n; vec4 a=tri(p*2.6+seed,normalize(vRN)), b=tri(p*9.+seed,normalize(vRN)); float st=n2(vec2((p.x+p.z*.7)*9.+seed,p.y*.9)).r, st2=n2(vec2((p.x-p.z*.8)*23.+seed,p.y*2.1)).r; float h=0.;
  if(f==${F.skin}){ vec3 sk=mix(vec3(.42,.235,.15),vec3(.175,.085,.048),tone.w); s.alb=sk*(.75+.4*a.r)*mix(1.,.75,smoothstep(.55,.75,b.r)); s.alb=mix(s.alb,vec3(.10,.065,.04),smoothstep(.55,.8,a.g)*.45*step(f_era,2.5)); s.ro=.48; s.tr=.05; h=b.r*.0015; }
  else if(f==${F.hair}){ s.alb=mix(vec3(.016,.010,.007),vec3(.085,.045,.022),st2*.7+.4*fract(seed*7.)*st); s.ro=.5; s.tr=.16; h=st2*.012+st*.010; }
  else if(f==${F.fur}){ s.alb=mix(vec3(.032,.016,.009),vec3(.15,.076,.036),st*.75+st2*.35)*(.55+.7*a.r); s.ro=.8; s.tr=.08; h=st2*.022+st*.03; }
  else if(f==${F.hide}){ s.alb=mix(vec3(.12,.070,.040),vec3(.30,.19,.11),a.r)*(.65+.5*b.r); s.ro=.85; s.tr=.03; h=b.g*.008+a.g*.022; }
  else if(f==${F.cloth}||f==${F.cloth2}){ vec3 c=f==${F.cloth}?tone.rgb:mix(tone.bgr*.8,vec3(.30,.27,.22),.45); float fold=tri(vec3(p.x,p.y*.22,p.z)*1.9+seed,normalize(vRN)).g; s.alb=c*(.5+.5*a.r)*(.35+.95*fold); s.ro=.9; s.tr=.05; h=fold*.075+b.r*.002; }
  else if(f==${F.dark}){ float fold=tri(vec3(p.x,p.y*.25,p.z)*2.1+seed,normalize(vRN)).g; s.alb=mix(vec3(.020,.020,.024),vec3(.060,.055,.055),a.r); s.ro=.85; h=fold*.05; }
  else if(f==${F.leather}){ s.alb=mix(vec3(.045,.027,.016),vec3(.13,.080,.045),a.r); s.ro=.55; h=b.g*.004; }
  else if(f==${F.straw}){ s.alb=mix(vec3(.30,.215,.09),vec3(.62,.47,.22),n2(vec2(atan(p.x,p.z)*3.,length(p.xz)*2.)).r); s.ro=.9; s.tr=.5; }
  else if(f==${F.shell}){ float L=min(min(abs(p.y-1.335),abs(p.y-.70)),min(abs(p.y-.33),abs(abs(p.x)-.0)+step(p.y,1.0)+step(1.5,p.y))); float l=smoothstep(.0035+dist*.0004,.0015,L); s.alb=vec3(.70,.73,.76)*(1.-.75*l); s.ro=.14; s.me=0.; s.emi+=vec3(.40,.75,1.)*l*1.6*tone.x*uPow; h=-l*.002; s.alb=mix(s.alb,vec3(.09,.085,.07)*(.5+a.r),tone.y*smoothstep(.35,.6,a.r+.3*b.r)); if(tone.y>0.){ s.alb=mix(s.alb,vec3(.03,.06,.012)*(.5+b.r),smoothstep(.45,.6,a.g+.25*n0.y)*uGrow*tone.y); s.ro=mix(.2,.9,tone.y); s.emi*=0.; } }
  else if(f==${F.joint}){ s.alb=vec3(.022,.024,.028); s.ro=.35; s.me=.6; }
  else if(f==${F.visor}){ s.alb=vec3(.01); s.ro=.05; s.emi=vec3(.45,.80,1.)*5.5*tone.x*uPow; }
  else if(f==${F.wood}){ s.alb=mix(vec3(.10,.06,.032),vec3(.27,.17,.09),n2(vec2(p.x*20.,p.y*.8)).r); s.ro=.7; }
  else if(f==${F.metal}){ s.alb=vec3(.55,.54,.52); s.me=1.; s.ro=.25+.2*a.r; }
  else if(f==${F.flint}){ s.alb=vec3(.055,.055,.06)+.05*a.r; s.ro=.22; h=a.g*.01; }
  else if(f==${F.phone}){ s.alb=vec3(.02); s.emi=mix(vec3(.75,.88,1.),vec3(.55,.80,1.),uSyncA)*(1.8+1.3*uSyncA)*uPow; s.ro=.2; }
  else if(f==${F.ivory}){ s.alb=mix(vec3(.36,.28,.17),vec3(.74,.65,.48),a.r); s.ro=.38; h=b.r*.004; }
  else if(f==${F.deer}){ s.alb=mix(vec3(.12,.062,.030),vec3(.26,.145,.072),st2*.6+a.r*.4); s.alb=mix(s.alb,vec3(.50,.42,.30),smoothstep(-.35,-.85,n0.y)*.7+smoothstep(-.72,-.80,p.z)*step(.85,p.y)*.8); s.alb=mix(s.alb,vec3(.075,.035,.018),smoothstep(1.35,1.15,p.y)*smoothstep(.45,.75,p.z)*.5+smoothstep(.55,.2,p.y)*.6); s.ro=.75; s.tr=.0; h=st2*.007; }
  else if(f==${F.hoof}){ s.alb=vec3(.045,.036,.030)*(.6+a.r); s.ro=.5; }
  else if(f==${F.eye}){ s.alb=vec3(.016,.011,.009); s.ro=.06; }
  else { s.alb=tone.rgb; }
  if(h!=0.&&dist<40.) s.n=bumpH(vW,n0,h*near*1.4);
}`;
const VDECL = `in vec3 position, normal; in vec4 aB, aW, iR, iC; in float aF; uniform highp sampler2D uPose;
mat4 bone(float b, int row){ int k=int(b+.5)*3; vec4 x=texelFetch(uPose,ivec2(k,row),0), y=texelFetch(uPose,ivec2(k+1,row),0), z=texelFetch(uPose,ivec2(k+2,row),0); return mat4(x.x,y.x,z.x,0.,x.y,y.y,z.y,0.,x.z,y.z,z.z,0.,x.w,y.w,z.w,1.); }`;
const SKIN = `int row=int(iR.x+.5); mat4 M=bone(aB.x,row)*aW.x+bone(aB.y,row)*aW.y; if(aW.z>0.) M+=bone(aB.z,row)*aW.z; if(aW.w>0.) M+=bone(aB.w,row)*aW.w; w=(M*vec4(position,1.)).xyz; vec3 rn=mat3(M)*normal; n=length(rn)>1e-5?normalize(rn):vec3(0.,1.,0.); vLP=position; vRN=normal; vF=ivec2(int(aF+.5),int(iR.y+.5)); vT=iC; vSd=iR.zw;`;
export const uSyncA = { value: 0 };
const CUTF = `if(vF.y>0){ float a=azOf(vW.xz); float e=(a-270.)*7.33+.10*sin(vW.y*9.+uT*3.); if(vF.y==1&&e>0.) discard; if(vF.y==2&&e<0.) discard; }`;
function fleshMat() { return litMat({ uniforms: { uPose, uSyncA }, side: THREE.DoubleSide, decl: '@ vec3 vLP, vRN; #@ ivec2 vF; #@ vec4 vT; #@ vec2 vSd;', vdecl: VDECL, vert: SKIN, fmain: `uniform float uSyncA; float f_era=9.;` + FLESH, cut: CUTF, surf: `f_era=vSd.y; flesh(s,vLP,vF.x,vT,vSd.x); if(vF.y>0){ float a=azOf(vW.xz), e=abs(a-270.)*7.33; s.emi+=vec3(.55,.82,1.)*(exp(-e/.035)*14.+exp(-e/.22)*1.6); }` }); }
// coats of hair: the same skin drawn again and again a little further out, each layer keeping only the strands that reach it
function furMat() {
  return litMat({ uniforms: { uPose }, side: THREE.DoubleSide, decl: '@ vec3 vLP, vRN; #@ float vF2; @ float vSh, vLen; #@ float vSeed;', vdecl: VDECL, vert: `int row=int(iR.x+.5); mat4 M=bone(aB.x,row)*aW.x+bone(aB.y,row)*aW.y+bone(aB.z,row)*aW.z+bone(aB.w,row)*aW.w; w=(M*vec4(position,1.)).xyz; n=normalize(mat3(M)*normal); float sh=iR.y; vec3 p=position;
      float len=.10+.34*smoothstep(2.3,1.2,p.y)*smoothstep(.35,.9,p.y)*smoothstep(.2,-.6,normal.y+.2)+.16*smoothstep(.1,.9,-normal.y)+.22*smoothstep(3.3,3.6,p.y)*smoothstep(1.2,1.6,p.z); len*=1.-.65*smoothstep(1.9,2.2,p.z); if(int(aF+.5)!=${F.fur}) len=0.; vLen=len; vF2=aF;
      w+=n*len*sh*(1.-.45*sh)*.55+vec3(0.,-1.,0.)*len*sh*sh*1.15+vec3(sin(uT*3.+p.z*2.+p.y*3.),0.,cos(uT*2.6+p.x*3.+p.y*2.))*len*sh*sh*.16; vLP=p; vRN=normal; vSh=sh; vSeed=iR.z;`, 
    fdecl: `vec4 strand(){ vec3 a=abs(vRN); vec2 q=a.x>max(a.y,a.z)?vLP.zy:a.y>a.z?vLP.xz:vLP.xy; q*=vec2(46.,a.y>max(a.x,a.z)?46.:15.); q.x+=1.4*sin(vLP.y*5.+vLP.z*3.)+3.*(textureLod(uN2,vLP.zy*.5+vLP.x*.3,0.).r-.5); vec2 i=floor(q), f=fract(q)-.5; float h=hash12(i+vSeed*17.), cl=textureLod(uN2,i*.021+.3,0.).g; return vec4(h,length(f),cl,hash12(i+5.)); }`,
    cut: `vec4 sd=strand(); if(vLen<.01||vSh>(.35+.65*sd.x)*(.45+.75*sd.z)||sd.y>.62*(1.05-vSh*.75)) discard;`,
    surf: `s.alb=mix(vec3(.030,.015,.008),vec3(.145,.072,.034),sd.w*.6+sd.z*.4)*(.30+.9*vSh); s.ao=.25+.75*vSh; s.ro=.75; s.tr=.30*smoothstep(.35,1.,vSh); s.n=normalize(s.n+vec3(sd.x-.5,.0,sd.w-.5)*.8); s.sb=4.;` });
}

/** where a foot is in its step. ph 0..1, stance first */
export function gait(ph, stride, lift, duty) { ph = ((ph % 1) + 1) % 1; if (ph < duty) { const u = ph / duty; return { z: stride * (.5 - u), y: 0, u, st: 1 }; } const u = (ph - duty) / (1 - duty), e = u * u * (3 - 2 * u); return { z: stride * (-.5 + e), y: lift * Math.sin(Math.PI * Math.pow(u, .85)), u, st: 0 }; }
const t1 = V(), t2 = V(), t3 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
/** knee or elbow: two lengths from a to b, bent towards pole */
function bend(a, b, l1, l2, pole, out) { t1.subVectors(b, a); let d = t1.length(); const m = (l1 + l2) * .998; if (d > m) { b.copy(a).addScaledVector(t1, m / d); t1.subVectors(b, a); d = m; } if (d < Math.abs(l1 - l2) + .01) d = Math.abs(l1 - l2) + .01; t1.normalize(); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(l1 * l1 - x * x, 0)); t2.copy(pole).addScaledVector(t1, -pole.dot(t1)); if (t2.lengthSq() < 1e-6) t2.set(0, 0, 1); t2.normalize(); return out.copy(a).addScaledVector(t1, x).addScaledVector(t2, h); }
const aim = (out, parent, rest, want) => { q1.copy(parent).invert(); t3.copy(want).normalize().applyQuaternion(q1); q2.setFromUnitVectors(rest, t3); return out.copy(parent).multiply(q2); };

class Skel {
  constructor(def) { this.j = def.j.map(a => V(...a)); this.par = def.par; this.n = this.j.length; this.P = this.j.map(() => V()); this.Q = this.j.map(() => new THREE.Quaternion()); this.off = this.j.map((p, i) => def.par[i] < 0 ? p.clone() : p.clone().sub(this.j[def.par[i]])); this.hide = new Uint8Array(this.n); }
  fk(i, r) { const p = this.par[i]; this.Q[i].copy(this.Q[p]); if (r) this.Q[i].multiply(r); this.P[i].copy(this.off[i]).applyQuaternion(this.Q[p]).add(this.P[p]); }
  limb(a, b, c, target, pole, end) { // a hip or shoulder, b knee or elbow, c ankle or wrist
    const p = this.par[a]; this.P[a].copy(this.off[a]).applyQuaternion(this.Q[p]).add(this.P[p]); const l1 = this.off[b].length(), l2 = this.off[c].length(), T = target.clone(); bend(this.P[a], T, l1, l2, pole, this.P[b]); this.P[c].copy(T);
    aim(this.Q[a], this.Q[p], this.off[b].clone().normalize(), V().subVectors(this.P[b], this.P[a])); aim(this.Q[b], this.Q[a], this.off[c].clone().normalize(), V().subVectors(this.P[c], this.P[b])); this.Q[c].copy(end ?? this.Q[b]); }
  write(arr, row, world, s = 1) { const W = world.elements; for (let i = 0; i < this.n; i++) { const q = this.Q[i], p = this.P[i], j = this.j[i], o = (row * NB + i) * 12; const x = q.x, y = q.y, z = q.z, w = q.w; let r00 = 1 - 2 * (y * y + z * z), r01 = 2 * (x * y - z * w), r02 = 2 * (x * z + y * w), r10 = 2 * (x * y + z * w), r11 = 1 - 2 * (x * x + z * z), r12 = 2 * (y * z - x * w), r20 = 2 * (x * z - y * w), r21 = 2 * (y * z + x * w), r22 = 1 - 2 * (x * x + y * y); if (this.hide[i]) r00 = r01 = r02 = r10 = r11 = r12 = r20 = r21 = r22 = 0;
      const tx = p.x - (r00 * j.x + r01 * j.y + r02 * j.z), ty = p.y - (r10 * j.x + r11 * j.y + r12 * j.z), tz = p.z - (r20 * j.x + r21 * j.y + r22 * j.z);
      for (let r = 0; r < 3; r++) { const a = W[r] * s, b = W[4 + r] * s, c = W[8 + r] * s; arr[o + r * 4] = a * r00 + b * r10 + c * r20; arr[o + r * 4 + 1] = a * r01 + b * r11 + c * r21; arr[o + r * 4 + 2] = a * r02 + b * r12 + c * r22; arr[o + r * 4 + 3] = a * tx + b * ty + c * tz + W[12 + r]; } } }
}
const man = new Skel(HUMAN), bull = new Skel(MAMMOTH), stag = new Skel(DEER);

/** a person. o: hip V, hipR/spine/chest/neck/head Quaternions, feet [left, right] {p, r}, hands [left, right] {p, pole}, tool {p, q} */
function solveMan(o) {
  const S = man; S.P[0].copy(o.hip); S.Q[0].copy(o.hipR ?? ID); S.fk(1, o.spine); S.fk(2, o.chest); S.fk(3, o.neck); S.fk(4, o.head);
  for (const k of [0, 1]) { const a = k ? 8 : 5, l = k ? 14 : 11, sx = k ? -1 : 1, h = o.hands[k], f = o.feet[k]; S.limb(a, a + 1, a + 2, h.p, h.pole ?? V(sx * .5, -.5, -1), h.r); S.limb(l, l + 1, l + 2, f.p, f.pole ?? V(sx * .14, 0, 1).applyQuaternion(S.Q[0]), f.r ?? ID);
    const i = 18 + k; S.Q[i].copy(S.Q[0]).slerp(S.Q[l], .72); S.P[i].copy(S.j[i]).sub(S.j[0]).applyQuaternion(S.Q[0]).add(S.P[0]).lerp(S.j[i].clone().sub(S.j[l]).applyQuaternion(S.Q[l]).add(S.P[l]), .72); }
  S.hide[17] = o.tool ? 0 : 1; if (o.tool) { S.P[17].copy(o.tool.p); S.Q[17].copy(o.tool.q); } return S;
}
const ANK = .085;
export const along = (dir, roll = 0) => { const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()); return roll ? q.multiply(Q(0, roll, 0)) : q; };
export const POSE = {
  /** walking or running at v m/s; t seconds. carry: 'swing' | 'spear' | 'phone' | 'march' */
  go(t, v, o = {}) {
    const run = v > 2.6, fq = o.fq ?? (run ? 1.28 + v * .045 : .62 + v * .30), duty = run ? .34 : .61, st = v * duty / fq, ph = t * fq + (o.ph ?? 0), L = gait(ph, st, run ? .30 + v * .02 : .12, duty), R = gait(ph + .5, st, run ? .30 + v * .02 : .12, duty), lean = run ? .20 + v * .012 : .03, sw = Math.sin(ph * 6.2832), c2 = Math.cos(ph * 12.566);
    const hip = V(sw * .014, (run ? .90 : .945) + c2 * (run ? .035 : .016), 0), tw = sw * (run ? .20 : .10), foot = (g, x) => ({ p: V(x, ANK + g.y + (g.st ? Math.max(0, g.u - .62) * .20 : 0), g.z + .02), r: Q(g.st ? smooth(.6, 1, g.u) * .75 - smooth(.22, 0, g.u) * .25 : lerp(.9, -.3, g.u), 0, 0) });
    const hipR = Q(lean * .35, -tw, sw * .035), chestR = Q(lean * .4, tw * 1.5, 0), sh = run ? .95 : .55, arm = (k, s) => { const a = -s * sw; return run ? { p: V(k * (.24 - .06 * a), 1.10 + .16 * Math.max(a, 0) + .05, .10 + .30 * a), pole: V(k * .4, -.25, -1) } : { p: V(k * .25, .83 + .03 * Math.abs(a), .05 + .20 * a), pole: V(k * .3, 0, -1) }; };
    const r = { hip, hipR, spine: Q(lean * .4, tw * .6, 0), chest: chestR, neck: Q(-lean * .3, -tw * .4, 0), head: Q(-lean * .55 + (o.nod ?? 0), -tw * .5 + (o.look ?? 0), 0), feet: [foot(L, .10), foot(R, -.10)], hands: [arm(1, 1), arm(-1, -1)], tool: null };
    if (o.carry === 'spear') { const b = run ? .04 * c2 : 0; const raise = o.raise ?? 0, g = V(-.30, lerp(1.06, 1.80, raise) + b, lerp(.10, -.10, raise)), d = V(.04, lerp(.16, .10, raise), 1).normalize(); r.hands[1] = { p: g, pole: V(-1, -.3 + raise, -.6) }; r.tool = { p: g.clone().add(V(-.02, -.07, .02)), q: along(d) }; }
    if (o.carry === 'phone') { const g = V(-.05, 1.22, .34); r.hands[1] = { p: g, pole: V(-.6, -1, -.1) }; r.tool = { p: g.clone().add(V(.02, .03, .06)), q: Q(-.7, 0, 0) }; r.head = Q(.42, 0, 0); }
    if (o.carry === 'march') { const a = sw; r.hands = [{ p: V(.25, .84, .03 - .17 * a), pole: V(.3, 0, -1) }, { p: V(-.25, .84, .03 + .17 * a), pole: V(-.3, 0, -1) }]; r.head = Q(0, o.look ?? 0, 0); r.chest = Q(0, 0, 0); r.spine = null; }
    return r;
  },
  /** standing. breath and sway from t; look, nod; arms: up 0..1, holds a staff/spear if staff */
  stand(t, o = {}) {
    const s = Math.sin(t * .9 + (o.ph ?? 0) * 9), b = Math.sin(t * 1.7 + (o.ph ?? 0) * 5), w = o.still ? 0 : 1, up = o.up ?? 0, cr = o.crouch ?? 0; const hip = V(s * .02 * w, .965 - cr * .42, -cr * .10);
    const H = k => ({ p: V(k * lerp(.24, .52, up), lerp(.82, 2.02, up) - cr * .2, lerp(.04, .20, up) + cr * .25), pole: V(k, lerp(0, -.6, up), lerp(-1, -.2, up)) });
    const r = { hip, hipR: Q(cr * .35, 0, s * .015 * w), spine: Q(.02 + b * .008 * w + cr * .25, 0, 0), chest: Q(-.02 + b * .012 * w - .12 * up + cr * .15, o.turn ?? 0, 0), neck: Q(-cr * .25, (o.look ?? 0) * .4, 0), head: Q((o.nod ?? 0) - .25 * up, (o.look ?? 0) * .6, 0), feet: [{ p: V(.12, ANK, .05), r: Q(0, .15, 0) }, { p: V(-.12, ANK, -.04), r: Q(0, -.2, 0) }], hands: [H(1), H(-1)], tool: null };
    if (o.staff) { const g = V(-.34, 1.18, .20); r.hands[1] = { p: g, pole: V(-1, -.8, -.4) }; r.tool = { p: V(-.36, 1.02, .24), q: along(V(.02, 1, .04)) }; } if (o.phone) { const g = V(-.06, 1.24, .33); r.hands[1] = { p: g, pole: V(-.6, -1, -.1) }; r.tool = { p: g.clone().add(V(.02, .03, .06)), q: Q(-.7, 0, 0) }; r.head = Q(.42, 0, 0); } return r;
  },
  /** squatting by the fire. warm: hands held out */
  squat(t, o = {}) {
    const b = Math.sin(t * 1.5 + (o.ph ?? 0) * 7), up = o.warm ?? 0, rise = o.rise ?? 0; const hip = V(0, lerp(.33, .93, rise), lerp(-.16, 0, rise));
    const r = { hip, hipR: Q(lerp(.15, 0, rise), 0, 0), spine: Q(lerp(.38, .05, rise) + b * .01, 0, 0), chest: Q(lerp(.28, .02, rise) + b * .015, 0, 0), neck: Q(-.2 * (1 - rise), (o.look ?? 0) * .4, 0), head: Q(lerp(-.25, -.05, rise) + (o.nod ?? 0), (o.look ?? 0) * .6, 0), feet: [{ p: V(.17, ANK, .10), r: Q(0, .3, 0), pole: V(.5, .3, 1) }, { p: V(-.16, ANK, .02), r: Q(0, -.35, 0), pole: V(-.5, .3, 1) }],
      hands: [{ p: V(lerp(.12, .17, up), lerp(.55, .80, up) + rise * .4, lerp(.36, .50, up)), pole: V(1, -.3, -.2) }, { p: V(-lerp(.10, .16, up), lerp(.52, .82, up) + rise * .4, lerp(.34, .50, up)), pole: V(-1, -.3, -.2) }], tool: null }; return r;
  },
  /** knelt over the tinder, stones in both hands. hit: seconds since the last strike (negative before) */
  strike(t, hits, o = {}) {
    let a = 0; for (const h of hits) { const u = t - h; if (u > -.28 && u < .5) a = u < 0 ? smooth(-.28, -.06, u) * (1 - smooth(-.06, 0, u)) : -.25 * Math.exp(-u * 9); } const r = POSE.squat(t, { ph: .3, nod: .30 * (1 - (o.blow ?? 0)) }); const w = o.blow ?? 0;
    r.spine = Q(.50 + .35 * w, 0, 0); r.chest = Q(.34 + .25 * w, 0, 0); r.hands = [{ p: V(.075 + .03 * w, .40, .50), pole: V(1, -.1, -.3) }, { p: V(-.075 - .10 * a - .03 * w, .46 + .34 * a, .47 - .10 * a), pole: V(-1, .1, -.4) }]; return r;
  },
  /** one throw, from raised arm to empty hand; u: seconds from release */
  hurl(u, t) { const r = POSE.go(t, 2.5, { carry: 'spear', raise: 1 }), k = smooth(-.16, .07, u), w = smooth(-.7, -.2, u); r.chest = Q(.1 + .35 * k, lerp(-.55 * w, .6, k), 0); r.spine = Q(.05 + .25 * k, lerp(-.3 * w, .25, k), 0); const g = V(lerp(-.34, -.10, k), lerp(1.74, 1.25, smooth(0, .3, u)) + .12 * Math.sin(k * 3.14), lerp(-.42 * w, .62, k)); r.hands[1] = { p: g, pole: V(-1, .2, -.5) }; if (u < 0) r.tool = { p: g.clone().add(V(0, .03, 0)), q: along(V(.02, .10, 1)) }; else r.tool = null; return r; },
  /** a scythe's long swing; ph turns once a stroke */
  mow(t, ph = 0) { const a = t * 2.5 + ph * 6.28, s = Math.sin(a), k = s * .75; const r = POSE.stand(t, { still: 1 }); r.hip = V(-k * .05, .90, 0); r.hipR = Q(.15, k * .35, 0); r.spine = Q(.25, k * .35, 0); r.chest = Q(.20, k * .45, 0); r.head = Q(.25, -k * .4, 0); r.feet = [{ p: V(.22, ANK, .14), r: Q(0, .3, 0) }, { p: V(-.22, ANK, -.10), r: Q(0, -.3, 0) }]; const tw = Q(0, k * 1.15, 0), g0 = V(.18, 1.04, .36).applyQuaternion(tw), g1 = V(-.16, .84, .42).applyQuaternion(tw), d = V().subVectors(V(-.75, .10, 1.05).applyQuaternion(tw), V(.24, 1.16, .20).applyQuaternion(tw)).normalize(); r.hands = [{ p: g0, pole: V(1, -.3, -.4) }, { p: g1, pole: V(-1, -.5, -.4) }]; const y = d.clone().negate(), x = V().crossVectors(UP, y).normalize(), z = V().crossVectors(x, y); r.tool = { p: g1.clone(), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) }; return r; },
  /** hammer on an anvil. ph 0 = the blow */
  hammer(u, t) { u = ((u % 1) + 1) % 1; const up = u < .62 ? smooth(.10, .62, u) : 1 - Math.pow((u - .62) / .38, 2.2), r = POSE.stand(t, { still: 1 }); r.hip = V(0, .90 + .03 * up, 0); r.hipR = Q(.12 - .10 * up, 0, 0); r.spine = Q(.32 - .40 * up, 0, 0); r.chest = Q(.28 - .42 * up, -.15 * up, 0); r.head = Q(.10 + .15 * up, 0, 0); r.feet = [{ p: V(.20, ANK, .20), r: Q(0, .2, 0) }, { p: V(-.20, ANK, -.16), r: Q(0, -.4, 0) }]; const an = lerp(1.62, -.72, up), g = V(-.10, lerp(.98, 1.80, up), lerp(.48, .10, up)), d = V(0, Math.cos(an), Math.sin(an)); r.hands = [{ p: g.clone().addScaledVector(d, -.16).add(V(.06, 0, 0)), pole: V(1, -.3, -.3) }, { p: g.clone().addScaledVector(d, .06), pole: V(-1, -.2, -.3) }]; r.tool = { p: g.clone(), q: along(d) }; return r; },
  /** shovelling or pushing a bar */
  heave(t, ph = 0) { const a = t * 2.1 + ph * 6.28, k = Math.sin(a) * .5 + .5, r = POSE.stand(t, { still: 1 }); r.hip = V(0, .86, lerp(-.10, .10, k)); r.hipR = Q(.25, 0, 0); r.spine = Q(lerp(.35, .55, k), 0, 0); r.chest = Q(.25, 0, 0); r.feet = [{ p: V(.16, ANK, .34), r: Q(0, .1, 0) }, { p: V(-.16, ANK, -.34), r: Q(.2, -.3, 0) }]; const z = lerp(.34, .72, k); r.hands = [{ p: V(.10, .92, z), pole: V(1, -.6, -.4) }, { p: V(-.12, 1.0, z - .30), pole: V(-1, -.2, -.6) }]; const d = V(0, -.16, 1).normalize(); r.tool = { p: V(0, .96, z - .10), q: along(d.clone().negate()) }; return r; },
};

/** four legs. o: hip V, hipR, chest, neck, head, (trunk[5]), feet[4] {p,r}, tail */
function solveBeast(S, o, L, mids) {
  S.P[0].copy(o.hip); S.Q[0].copy(o.hipR ?? ID); S.fk(1, o.chest); S.fk(2, o.neck); S.fk(3, o.neck2 ?? null); if (S === bull) { for (let i = 0; i < 5; i++) S.fk(4 + i, o.trunk[i]); S.fk(21, o.tail); } else { S.fk(4, o.head); S.fk(17, o.tail); } if (S === bull && o.head) { S.fk(3, o.head); for (let i = 0; i < 5; i++) S.fk(4 + i, o.trunk[i]); }
  for (let k = 0; k < 4; k++) { const a = L[k], f = o.feet[k]; S.limb(a, a + 1, a + 2, f.p, mids[k], f.r ?? ID); } return S;
}
const BL = [9, 12, 15, 18], DL = [5, 8, 11, 14], foots = (S, L) => L.map(a => S.j[a + 2].clone()), BF = foots(bull, BL), DF = foots(stag, DL), BM = [V(0, 0, 1), V(0, 0, 1), V(0, 0, 1), V(0, 0, 1)], DM = [V(0, 0, 1), V(0, 0, 1), V(0, 0, -1), V(0, 0, -1)];
export const BEAST = {
  mammoth(t, v, o = {}) { // a heavy amble, two feet always down. rear 0..1 lifts head and trunk to call
    const fq = .30 + v * .075, duty = .62, st = v * duty / fq, ph = t * fq + (o.ph ?? 0), off = [.25, .75, 0, .5], call = o.call ?? 0, s = Math.sin(ph * 6.2832), s2 = Math.sin(ph * 12.566 + .6); const feet = off.map((q, k) => { const g = gait(ph + q, st, .22 + v * .03, duty); return { p: V(BF[k].x * .94, BF[k].y + g.y, BF[k].z + g.z), r: Q(g.st ? smooth(.7, 1, g.u) * .4 : .4 * (1 - g.u), 0, 0) }; });
    const cu = i => call * [-1.25, -.75, -.45, -.5, -.6][i] + (1 - call) * ([.02, .04, .06, .12, .25][i] + .10 * Math.sin(t * 1.7 + i * .8 + (o.ph ?? 0) * 9));
    return { hip: V(s * .05, 2.15 + s2 * .035, -1.05), hipR: Q(-.02 + s2 * .012 - .05 * call, -s * .03, s * .03), chest: Q(-.05 * call + s2 * .01, s * .05, -s * .02), neck: Q(-.16 * call + .03 * s2, (o.look ?? 0) * .4, 0), head: Q(-.42 * call + .05 * s2, (o.look ?? 0) * .6, s * .03), trunk: [0, 1, 2, 3, 4].map(i => Q(cu(i), .07 * Math.sin(t * 1.2 + i * .6 + (o.ph ?? 0) * 5), 0)), tail: Q(-.1, .4 * Math.sin(t * 2.3 + (o.ph ?? 0) * 7), 0), feet };
  },
  deer(t, v, o = {}) { // walk, or bound when quick
    const run = v > 3, fq = run ? 1.75 : .9, duty = run ? .30 : .62, st = v * duty / fq, ph = t * fq + (o.ph ?? 0), off = run ? [.0, .12, .55, .64] : [.25, .75, 0, .5], s = Math.sin(ph * 6.2832), air = o.air ?? 0; const feet = off.map((q, k) => { const g = gait(ph + q, st, run ? .38 : .14, duty), front = k < 2; const z = lerp(g.z, front ? .62 : -.70, air), y = lerp(g.y, front ? .55 : .30, air); return { p: V(DF[k].x * .9, DF[k].y + y, DF[k].z + z), r: Q(g.st ? 0 : .9 * (1 - air), 0, 0) }; });
    const pitch = run ? .14 * Math.cos(ph * 6.2832) : .0, gr = o.graze ?? 0; return { hip: V(0, 1.12 + (run ? .06 * s : .01 * s), -.52), hipR: Q(pitch * (1 - air) - .12 * air * (o.dip ?? 1), 0, 0), chest: Q(-pitch * .8, 0, 0), neck: Q(-pitch * .3 + gr * 1.05 + (run ? .25 : 0), (o.look ?? 0) * .4, 0), neck2: Q(gr * .85, (o.look ?? 0) * .3, 0), head: Q(-.25 * gr + (run ? -.2 : 0) + (o.nod ?? 0), (o.look ?? 0) * .4, 0), tail: Q(run ? -1.2 : -.1 + .3 * Math.max(0, Math.sin(t * 7)), 0, 0), feet };
  },
};

export async function make(ctx) {
  const data = new Float32Array(NB * 3 * ROWS * 4), tex = new THREE.DataTexture(data, NB * 3, ROWS, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; uPose.value = tex;
  const mat = fleshMat(), fur = furMat(), root = new THREE.Group(), kinds = {}, R = rng(5); let row = 0;
  const tools = { // along y, the grip at nought
    hunter: M => { stick(M, [V(0, -.95, 0), V(0, 1.05, 0)], [.013, .015], 7, 17, F.wood); stick(M, [V(0, 1.03, 0), V(0, 1.09, 0)], [.02, .02], 7, 17, F.leather); slab(M, V(0, 1.16, 0), .024, .085, .006, 17, F.flint); stick(M, [V(0, 1.20, 0), V(0, 1.30, 0)], [.020, .001], 4, 17, F.flint); },
    farmer: M => { stick(M, [V(0, -1.15, 0), V(0, .75, 0)], .016, 7, 17, F.wood); const p = []; for (let i = 0; i < 9; i++) { const u = i / 8; p.push(V(-u * .85, -1.15 - .02 * u, .22 * u * u * 1.5)); } stick(M, p, p.map((_, i) => .020 * (1 - i / 9)), 4, 17, F.metal); },
    worker: M => { stick(M, [V(0, -.42, 0), V(0, .50, 0)], .016, 7, 17, F.wood); slab(M, V(0, .52, 0), .045, .050, .105, 17, F.metal); },
    modern: M => { slab(M, V(0, 0, 0), .037, .076, .0045, 17, F.dark); slab(M, V(0, 0, .0052), .034, .072, .0005, 17, F.phone); },
  };
  const HB = [[-.74, -.02, -.36, .74, 1.56, .36, .0165], [-.30, 1.50, -.30, .30, 1.90, .30, .0082], [.50, .86, -.10, .66, 1.06, .10, .008], [-.66, .86, -.10, -.50, 1.06, .10, .008]];
  const lodBox = (b, l) => l === 0 ? b : l === 1 ? b.slice(0, 2).map((q, i) => [...q.slice(0, 6), i ? .017 : .027]) : [[b[0][0], b[0][1], b[0][2], b[0][3], b.length > 1 ? 1.9 : b[0][4], b[0][5], b[0][6] * 2.9]];
  function kind(name) {
    if (kinds[name]) return kinds[name]; const beast = name === 'mammoth' || name === 'deer', k = kinds[name] = { lods: [], n: [0, 0, 0], beast, name, max: beast ? 40 : 640 }; const list = beast ? (name === 'deer' ? deerFlesh() : mammothFlesh()) : CAST[name]();
    const boxes = name === 'mammoth' ? [[-1.15, -.02, -2.5, 1.15, 3.95, 4.1, .055]] : name === 'deer' ? [[-.5, -.02, -1.0, .5, 2.75, 1.35, .020]] : HB;
    for (let l = 0; l < 3; l++) { const M = skin(list, beast ? [[...boxes[0].slice(0, 6), boxes[0][6] * [1, 1.8, 3][l]]] : lodBox(boxes, l), name === 'mammoth' ? { fq: 4.5, soft: 7, ys: .5, lumps: 1 } : name === 'deer' ? { fq: 14, soft: 18 } : {}); if (tools[name]) tools[name](M); const m = litMesh(bodyGeo(M, k.max), mat); m.visible = false; m.userData.hero = true; root.add(m); k.lods.push(m); k.size = (k.size ?? '') + ' ' + M.pos.length / 3; if (l === 0 && name === 'mammoth') { k.fur = litMesh(bodyGeo(M, 220), fur); k.fur.visible = false; root.add(k.fur); } }
    k.fn = 0; return k;
  }
  const SH = 16, wp = V();
  function put(k, S, m, s, o) {
    if (row >= ROWS) return; wp.setFromMatrixPosition(m); const d = wp.distanceTo(cam.p), zoom = 50 / cam.fov, f = k.beast && k.name === 'mammoth' ? 3 : 1, l = d < 13 * f * zoom ? 0 : d < 46 * f * zoom ? 1 : 2; if (d > (o.far ?? 420)) return; const ahead = wp.clone().sub(cam.p).dot(cam.fwd); if (ahead < -(o.back ?? (f > 1 ? 14 : 7)) && !o.keep) return;
    const g = k.lods[l], n = k.n[l]; if (n >= k.max) return; S.write(data, row, m, s); const a = g.geometry.attributes.iR.array, c = g.geometry.attributes.iC.array, i = n * 4, sd = o.seed ?? 0; a[i] = row; a[i + 1] = o.clip ?? 0; a[i + 2] = sd; a[i + 3] = o.era ?? 9; const C = o.c ?? [.3, .25, .2, .3]; c[i] = C[0]; c[i + 1] = C[1]; c[i + 2] = C[2]; c[i + 3] = C[3] ?? 0; k.n[l]++;
    if (k.fur && d < 75) { const b = k.fur.geometry.attributes.iR.array, N = d < 34 ? SH : 8; for (let q = 1; q <= N && k.fn < 220; q++) { const j = k.fn++ * 4; b[j] = row; b[j + 1] = q / N; b[j + 2] = sd; } } row++;
  }
  let cam = null;
  ctx.actors = { POSE, BEAST, man: (name, pose, m, o = {}) => put(kind(name), solveMan(pose), m, o.s ?? 1, o), mammoth: (pose, m, o = {}) => put(kind('mammoth'), solveBeast(bull, pose, BL, BM), m, o.s ?? 1, o), deer: (pose, m, o = {}) => put(kind('deer'), solveBeast(stag, pose, DL, DM), m, o.s ?? 1, o) };
  ctx.casting = []; // scenes add functions (t, s) that call the actors on
  return { solid: root, kinds, update(t, s, c, pass) {
    if (pass !== 'main') return; cam = s; row = 0; for (const k of Object.values(kinds)) { k.n = [0, 0, 0]; k.fn = 0; } if (s.y < 150) for (const f of ctx.casting) f(t, s);
    for (const k of Object.values(kinds)) { k.lods.forEach((m, l) => { m.geometry.instanceCount = k.n[l]; m.visible = k.n[l] > 0; m.geometry.attributes.iR.needsUpdate = m.geometry.attributes.iC.needsUpdate = true; }); if (k.fur) { k.fur.geometry.instanceCount = k.fn; k.fur.visible = k.fn > 0; k.fur.geometry.attributes.iR.needsUpdate = true; } } tex.needsUpdate = true;
  } };
}
