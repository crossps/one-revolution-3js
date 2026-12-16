// everything that grows: where it stands, how it is lit, and blades by the hundred thousand round the eye
import * as THREE from 'three';
import { V, rng, smooth, DEG } from './lib.js';
import { litMat, litMesh, TRI } from './common.js';
import { R_PATH } from './ages.js';
import { riverOff } from './timeline.js';
import { blocks } from './city.js';
import { paintAtlas, build } from './leaves.js';

const KIND = { giant: 0, pine: 1, broad: 2, birch: 3, fern: 4, shrub: 5, reed: 6, vine: 7, rock: 8, snag: 9 };
const FAR = { giant: [95, 330], pine: [70, 260], broad: [60, 240], birch: [55, 220], fern: [20, 60], shrub: [26, 110], reed: [24, 70], vine: [40, 160], rock: [30, 120], snag: [60, 200] }, GONE = { fern: 95, shrub: 190, reed: 120, rock: 420, vine: 260 };

function speciesMat(atlas) {
  return litMat({
    side: THREE.DoubleSide, uniforms: { uAtlas: { value: atlas } }, decl: '@ vec3 vL; @ vec2 vUv; @ float vAo; #@ vec4 vI; #@ vec2 vId;', vdecl: 'in vec3 position, normal; in vec2 uv; in vec4 aM, aI0, aI1;',
    vert: `float cs=cos(aI1.x), sn=sin(aI1.x); mat3 rot=mat3(cs,0.,-sn,0.,1.,0.,sn,0.,cs); float kind=floor(aI1.w), gr=aI0.w;
      if(fract(aI1.w)>.01){ float d=(fract(aI1.w)-.05)*.72; float g=clamp((uGrow-d)/.28,0.,1.); g=1.-pow(1.-g,3.); gr*=g; }
      float j=fract(aI1.x*7.13); vec3 p=rot*position*gr; p.y*=.84+.34*j; n=normalize(rot*normal); float ph=aI0.x*.031+aI0.z*.047, sw=aM.y*min(gr,1.3), gust=.6+.4*sin(uT*.9+aI0.x*.02+aI0.z*.03);
      p.x+=sin(uT*1.5+ph+p.y*.09)*sw*.16*gust; p.z+=cos(uT*1.15+ph*1.3)*sw*.12*gust; if(aM.x==1.) p+=n*sin(uT*6.+ph*7.+position.x*3.1+position.z*5.3)*.022*sw;
      w=aI0.xyz+p; if(gr<.01) w=vec3(0.,-9999.,0.); vL=position+vec3(j*19.,0.,fract(aI1.x*3.7)*23.); vUv=uv; vAo=aM.z; vI=vec4(aI1.y,aI1.z,kind,gr); vId=vec2(aM.x,aM.w);`,
    fdecl: `uniform sampler2D uAtlas; float lum_=1.;`, fmain: TRI,
    cut: `if(vId.x==1.){ float c=vId.y; vec2 au=(vec2(mod(c,4.),floor(c*.25+.01))+clamp(vUv,.006,.994))/vec2(4.,2.); vec4 t=texture(uAtlas,au); vec2 dx=dFdx(vUv*512.), dy=dFdy(vUv*512.); float mip=max(.5*log2(max(dot(dx,dx),dot(dy,dy))+1e-6),0.); if(t.a*(1.+mip*.28)<.46) discard; lum_=t.r; }`,
    surf: `float kind=vI.z, tint=vI.x, dist=length(uCam-vW); bool card=vId.x==1.; vec3 a=vec3(.03,.06,.015); float az=azOf(vW.xz); s.tr=1.; s.ro=.62;
      if(kind<.5) a=mix(vec3(.014,.034,.014),vec3(.040,.070,.020),tint); else if(kind<1.5) a=mix(vec3(.010,.032,.016),vec3(.030,.060,.022),tint); else if(kind<2.5) a=mix(vec3(.024,.062,.010),vec3(.095,.135,.016),tint); else if(kind<3.5) a=mix(vec3(.060,.105,.016),vec3(.17,.165,.022),tint);
      else if(kind<4.5) a=mix(vec3(.030,.090,.012),vec3(.085,.155,.020),tint); else if(kind<5.5) a=mix(vec3(.030,.065,.014),vec3(.085,.11,.026),tint); else if(kind<6.5) a=mix(vec3(.07,.11,.03),vec3(.17,.17,.06),tint); else a=mix(vec3(.022,.055,.010),vec3(.070,.125,.018),tint);
      if(az>135.&&az<180.&&kind<4.) a=mix(a,vec3(.12,.11,.018),.35*tint); if(az>45.&&az<90.) a=mix(a,vec3(.16,.115,.030),.6); s.ao=vAo*mix(1.,vI.y,.7);
      if(card){ a*=.34+lum_*1.06; if(dist<240.){ vec3 q=vL*1.6; vec3 jit=vec3(textureLod(uN3,q*.05,0.).r,textureLod(uN3,q*.05+.3,0.).r,textureLod(uN3,q*.05+.6,0.).r)-.55; s.n=normalize(s.n+jit*1.4); a*=.6+.8*textureLod(uN3,vL*.045+.2,0.).r; } s.sb=1.5; }
      else if(vId.x==2.){ s.tr=.8; vec3 q=vL*.12; vec3 jit=vec3(textureLod(uN3,q,0.).g,textureLod(uN3,q+.3,0.).g,textureLod(uN3,q+.6,0.).g)-.5; s.n=normalize(s.n+jit*1.9+vec3(0.,.2,0.)); a*=.45+1.1*textureLod(uN3,vL*.09+.4,0.).g; s.sb=3.; }
      else if(vId.x==3.){ s.tr=0.; vec4 g=tri(vL*.31,s.n), b=tri(vL*1.1,s.n); a=mix(vec3(.065,.060,.052),vec3(.20,.185,.16),g.g)*(.7+.5*b.r); float gk=(az<45.||az>345.)?1.:.25; a=mix(a,vec3(.032,.062,.012)*(.6+b.r),smoothstep(.15,.7,s.n.y+g.r*.5-.2)*gk); s.n=bumpH(vL,s.n,g.g*.12+b.g*.03); s.ro=mix(.9,.35,smoothstep(.5,.1,vW.y)*gk); }
      else { s.tr=0.; s.ro=.95; vec2 q=vUv; float f=n2(vec2(q.x*.21,q.y*.055)).g, f2=n2(vec2(q.x*.83,q.y*.16)).r, f3=n2(vec2(q.x*.07+.4,q.y*.02)).r;
        a=kind<.5?mix(vec3(.045,.021,.012),vec3(.21,.105,.058),f*.8+f2*.3):kind==3.?mix(vec3(.10,.09,.08),vec3(.55,.52,.46),step(.42,n2(vec2(q.x*.05,q.y*.5)).r)):mix(vec3(.030,.022,.016),vec3(.13,.095,.065),f*.8+f2*.3); if(kind==9.) a=vec3(.13,.12,.11)*(.5+f);
        if(dist<120.) s.n=bumpH(vL,s.n,(f*.20+f2*.04)*(kind<.5?1.2:.5)); if((kind<3.&&az<60.)||az>345.) a=mix(a,vec3(.028,.055,.011)*(.6+f2),smoothstep(.48,.7,f3+smoothstep(7.,0.,vL.y)*.28)*.85); }
      s.alb=a;`,
  });
}

// ---------------------------------------------------------------- blades
function blades(spacing, half, ahead, segs, wide) {
  const g = new THREE.InstancedBufferGeometry(), p = []; for (let k = 0; k <= segs; k++) { const u = k / segs; if (k === segs) p.push(0, 1, 0); else p.push(-1, u, 0, 1, u, 0); } const ix = []; for (let k = 0; k < segs - 1; k++) { const a = k * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const a = (segs - 1) * 2; ix.push(a, a + 1, a + 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const n = Math.round(2 * half / spacing); g.instanceCount = n * n;
  const uG = { value: new THREE.Vector4() }, uIn = { value: 0 }, f3 = x => x.toFixed(3);
  const m = litMesh(g, litMat({
    shadow: false, side: THREE.DoubleSide, uniforms: { uG, uIn }, decl: '@ float vH; #@ vec4 vB;', vdecl: `in vec3 position; uniform vec4 uG; uniform float uIn;`,
    vert: `int N=${n}; vec2 ij=vec2(gl_InstanceID%N,gl_InstanceID/N)-${(Math.floor(n / 2)).toFixed(1)}+uG.xy; vec3 h=h33(vec3(ij,${(spacing * 100).toFixed(0)}.)), h2=h33(vec3(ij,${(spacing * 100 + 7).toFixed(0)}.)); vec2 o=(ij+h.xy)*${f3(spacing)}; float r=length(o), az=azOf(o), d=r-RP, ad=abs(d); int k=int(az/45.); vec2 tc=o-uCam.xz; float L=length(tc);
      float ht=0., ty=0., nn=n2(o/19.).r, n5=n2(o/5.).r, gy=hgtRaw(o);
      if(k==1){ ht=mix(.55,1.15,nn)*(.7+.5*h.z); ht*=smoothstep(.34,.46,n5*.5+nn*.5+.1); ty=1.; }
      else if(k==2){ ht=mix(.15,.5,nn)*smoothstep(.40,.56,n5)*smoothstep(5.,12.,ad); ty=2.; }
      else if(k==3){ float rd=smoothstep(2.4,3.6,abs(d+sin(az))+n5-.5); ht=(.85+.25*h.z)*rd; float ds=(az-162.)*RP*.01745, circ=smoothstep(15.5,18.5,length(vec2(ds,d))+n5*2.); ht=mix(.16,ht,circ); ty=circ>.5?3.:2.; if(az>174.) ht*=smoothstep(177.,174.,az+n5*2.); if(ad>46.){ ht=.5*step(.5,h.z); ty=2.; } float vl=max(abs(az-151.2)*7.33-25.,abs(ad-22.)-13.); if(vl<0.){ ht=.12; ty=2.; } }
      else if(k==0||k==7){ float wl=k==0?1.:smoothstep(338.,352.,az), gg=k==0?1.:max(wl,smoothstep(316.,346.,az)*.75)*clamp(uGrow*1.5-h.z*.5,0.,1.); ht=mix(.14,.55,nn)*smoothstep(.34,.56,n5+nn*.2)*gg*smoothstep(.15,.6,gy+.1*h.z); if(k==7&&wl<.5&&ad<10.) ht*=smoothstep(.52,.66,n2(o/3.1+.4).r+.1*smoothstep(320.,345.,az)); ty=k==0||wl>.5?0.:4.; }
      float edge=max(abs(ij.x-uG.x),abs(ij.y-uG.y))*${f3(spacing)}; ht*=smoothstep(uIn*.86,uIn,L+.001)*smoothstep(${f3(half)},${f3(half * .8)},edge); if(seamDist(o)<3.2||gy<-.1) ht=0.; if(dot(tc,uG.zw)<-1.5) ht=0.;
      float u=position.y, a=h2.x*TAU; vec2 sd=vec2(cos(a),sin(a)); float W=${wide.toFixed(4)}*(ty==3.?.75:1.)*(.7+.6*h2.y), prof=ty==3.? (u>.74?1.9*(1.-smoothstep(.86,1.,u)):.55) : (1.-u*u*.9);
      float gust=n2(o/48.-uT*vec2(.045,.03)).r, wv=sin(uT*2.6+o.x*.35+o.y*.28+h.x*2.)*.5+.5, bend=(.22+.55*gust*wv+(h2.z-.5)*.5)*ht; vec2 ld=normalize(vec2(.8,.6)+(h.xy-.5)*1.6);
      w=vec3(o.x,gy-.03,o.y)+vec3(sd.x*position.x*W*prof, ht*u*(1.-.18*u*bend/max(ht,.01)), sd.y*position.x*W*prof); w.xz+=ld*bend*u*u; if(ht<.05) w=vec3(0.,-9999.,0.);
      vec3 f=vec3(-sd.y,0.,sd.x); n=normalize(f*.55+vec3(ld.x*.3,.85,ld.y*.3)+vec3(sd.x,0.,sd.y)*position.x*.5); vH=u; vB=vec4(h.z,h2.y,ty,nn);`,
    surf: `float ty=vB.z; vec3 lo,hi; if(ty==1.){ lo=vec3(.17,.115,.040); hi=mix(vec3(.52,.36,.13),vec3(.40,.30,.085),vB.x); } else if(ty==2.){ lo=vec3(.05,.05,.02); hi=vec3(.14,.14,.05); } else if(ty==3.){ lo=vec3(.22,.165,.045); hi=mix(vec3(.62,.42,.13),vec3(.50,.34,.09),vB.x); } else if(ty==4.){ lo=vec3(.03,.055,.014); hi=mix(vec3(.10,.17,.03),vec3(.22,.21,.07),vB.x*vB.y); } else { lo=vec3(.016,.034,.008); hi=mix(vec3(.060,.125,.018),vec3(.14,.17,.03),vB.x); }
      s.alb=mix(lo,hi,vH)*(.75+.5*vB.y); s.tr=1.; s.ao=.25+.75*vH; s.ro=.6; s.sb=2.;`,
  }));
  m.userData.grid = (s, inner) => { const fx = s.fwd.x, fz = s.fwd.z, l = Math.hypot(fx, fz) || 1; uG.value.set(Math.round((s.p.x + fx / l * ahead) / spacing), Math.round((s.p.z + fz / l * ahead) / spacing), fx / l, fz / l); uIn.value = inner; }; return m;
}

export async function make(ctx) {
  const atlas = paintAtlas(), mat = speciesMat(atlas), root = new THREE.Group(), H = ctx.hgt, plants = {}, R = rng(2024);
  const put = (k, x, z, s, o = {}) => { (plants[k] ??= []).push([x, (o.y ?? H(x, z)) - (o.sink ?? .15), z, s, o.yaw ?? R() * 6.2832, o.tint ?? R(), .55 + .45 * R(), KIND[k] + (o.grow !== undefined ? .05 + .9 * o.grow : 0)]); };
  const P = (az, r) => [Math.cos(az * DEG) * r, Math.sin(az * DEG) * r], seamM = (az, r) => Math.min(az % 45, 45 - az % 45) * DEG * r, off = (az, r) => Math.abs(r - R_PATH - riverOff(az));
  const spaced = (n, a0, a1, r0, r1, gap, fn) => {
    const cells = new Map();
    for (let i = 0; i < n; i++) {
      const az = a0 + R() * (a1 - a0), r = Math.sqrt(r0 * r0 + R() * (r1 * r1 - r0 * r0)), [x, z] = P(az, r); if (seamM(az, r) < 5) continue; let bad = false; const cx = Math.floor(x / gap), cz = Math.floor(z / gap);
      for (let a = -1; a < 2 && !bad; a++) for (let b = -1; b < 2; b++) { const q = cells.get((cx + a) * 4096 + cz + b); if (q && q.some(p => Math.hypot(p[0] - x, p[1] - z) < gap)) { bad = true; break; } }
      if (bad) continue; const h = H(x, z); if (h < .35) continue; if (fn(x, z, az, r, h) !== false) { const k = cx * 4096 + cz; cells.has(k) ? cells.get(k).push([x, z]) : cells.set(k, [[x, z]]); }
    }
  };
  // the wild slice, thick to the water's edge
  spaced(1500, .6, 44.4, 392, 458, 7.5, (x, z, az, r) => { if (off(az, r) < 13) return false; put(R() < .62 ? 'giant' : 'pine', x, z, .72 + R() * .5); });
  spaced(9000, .4, 44.6, 205, 742, 7.2, (x, z, az, r) => { const d = off(az, r); if (d < 14) return false; const q = R(); put(d < 70 && q < .3 ? 'giant' : q < .68 ? 'pine' : 'broad', x, z, .62 + R() * .5); });
  spaced(5200, .4, 44.6, 375, 465, 1.5, (x, z, az, r) => { if (off(az, r) < 9) return false; put(R() < .8 ? 'fern' : 'shrub', x, z, .7 + R() * .9); });
  spaced(900, .4, 44.6, 400, 440, 1.6, (x, z, az, r) => { if (off(az, r) > 11) return false; put(R() < .5 ? 'reed' : 'rock', x, z, .4 + R() * .7); });
  for (let i = 0; i < 90; i++) { const az = 1 + R() * 43, r = R_PATH + riverOff(az) + (R() < .5 ? -1 : 1) * (4.5 + R() * 5), [x, z] = P(az, r); put('rock', x, z, .5 + R() * 1.6, { y: Math.max(H(x, z), -.7), sink: .3 }); }
  // steppe: a few bent trees; then the hills by night
  spaced(260, 46, 89, 220, 735, 24, (x, z, az, r) => { if (Math.abs(r - R_PATH) < 26) return false; put(R() < .7 ? 'birch' : 'shrub', x, z, .45 + R() * .5); });
  spaced(240, 46, 89, 385, 455, 5, (x, z, az, r) => { if (Math.abs(r - R_PATH) < 5) return false; put('rock', x, z, .3 + R() * R() * 2.4); });
  spaced(2600, 91, 134, 205, 735, 10, (x, z, az, r) => { const d = Math.abs(r - R_PATH); if (d < 30 || R() > smooth(25, 90, d) * .75) return false; put(R() < .85 ? 'pine' : 'snag', x, z, .5 + R() * .5); });
  // farms: hedge trees and small woods
  spaced(1500, 136, 179, 215, 735, 8, (x, z, az, r) => { const c = Math.sin(x * .021) * Math.sin(z * .017 + 1); if (Math.abs(r - R_PATH) < 52 || (c < .55 && R() > .10)) return false; put(R() < .75 ? 'broad' : 'birch', x, z, .5 + R() * .45); });
  // the ruin: everything waits, then comes at once
  spaced(2600, 318, 359.5, 205, 738, 6.5, (x, z, az, r) => { const d = Math.abs(r - R_PATH), w = smooth(334, 356, az); if (d < 12.5 && az < 352) return false; if (d < 15 && az >= 344 && off(az, r) < 12) return false; if (R() > .16 + .95 * w) return false; const q = R(); put(q < .5 ? 'broad' : q < .72 ? 'birch' : q < .9 || w < .6 ? 'pine' : 'giant', x, z, .45 + R() * .6, { grow: R() * .8 }); });
  spaced(3600, 319, 359.5, 385, 455, 1.5, (x, z, az, r) => { const w = smooth(328, 352, az); if (Math.abs(r - R_PATH) < 5 || R() > .22 + w) return false; if (az > 344 && off(az, r) < 8) return false; const q = R(); put(q < .55 ? 'fern' : q < .9 ? 'shrub' : 'birch', x, z, (.5 + R() * .9) * (q < .9 ? 1 : .35), { grow: R() }); });
  for (const b of blocks(315)) if (b.b === 0 || b.b === -1) for (let i = 0; i < 34; i++) { const az = b.a0 + R() * (b.a1 - b.a0), s = b.b === 0 ? 1 : -1, [x, z] = P(az, R_PATH + s * 15.2); if (R() > .35 + smooth(320, 345, az)) continue; put('vine', x, z, .7 + R() * .7, { y: 4 + R() * R() * 22, yaw: -az * DEG + (s > 0 ? -Math.PI / 2 : Math.PI / 2), grow: R() * .9 }); }

  const L = []; for (const k of Object.keys(plants)) { const all = plants[k], lods = [0, 1, 2].map(l => { const m = litMesh(build(k, l).geo(all.length), mat); m.visible = false; root.add(m); return m; }); L.push({ k, all, lods, size: { giant: 34, pine: 15, broad: 12, birch: 11, snag: 9, vine: 7 }[k] || 2 }); }
  const G1 = blades(.17, 19, 15, 5, .0095), G2 = blades(.46, 62, 48, 3, .026), G3 = blades(1.25, 190, 160, 2, .075); root.add(G1, G2, G3);
  const fr = new THREE.Frustum(), vp = new THREE.Matrix4(), sph = new THREE.Sphere();
  function sort(s, cam, kind) {
    vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(vp, THREE.WebGLCoordinateSystem, true); const space = s.y > 170, K = kind === 'mirror' ? .5 : kind === 'shadow' ? .6 : 1, zoom = 50 / s.fov;
    for (const q of L) {
      const n = [0, 0, 0], A = q.lods.map(m => [m.geometry.attributes.aI0.array, m.geometry.attributes.aI1.array]), [f0, f1] = FAR[q.k], gone = GONE[q.k] ?? 1e9;
      if (!(space && gone < 1e8)) for (const p of q.all) {
        const dx = p[0] - s.p.x, dy = p[1] - s.p.y, dz = p[2] - s.p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > gone * K) continue; sph.center.set(p[0], p[1] + q.size * p[3] * .8, p[2]); sph.radius = q.size * p[3] * 1.15; if (d > sph.radius && !fr.intersectsSphere(sph)) continue;
        const l = space ? 2 : d < f0 * K * zoom * Math.min(1.2, p[3]) ? 0 : d < f1 * K * zoom ? 1 : 2, i = n[l]++ * 4, [a, b] = A[l]; a[i] = p[0]; a[i + 1] = p[1]; a[i + 2] = p[2]; a[i + 3] = p[3]; b[i] = p[4]; b[i + 1] = p[5]; b[i + 2] = p[6]; b[i + 3] = p[7];
      }
      q.lods.forEach((m, l) => { m.geometry.instanceCount = n[l]; m.visible = n[l] > 0; for (const k of ['aI0', 'aI1']) { const a = m.geometry.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n[l] * 4); a.needsUpdate = true; } });
    }
  }
  return {
    solid: root, stats: () => L.map(q => [q.k, q.all.length, ...q.lods.map(m => m.geometry.instanceCount)]),
    update(t, s, cam, kind) {
      ctx.G.uGrow.value = t < 10 ? 1 : smooth(52.4, 56.3, t) * .999; sort(s, cam, kind); const a = ((s.az % 360) + 360) % 360, on = s.y < 60 && kind !== 'shadow' && kind !== 'hero' && (a < 92 || (a > 100 && a < 181) || a > 305);
      for (const g of [G1, G2, G3]) g.visible = on; if (kind === 'mirror') G1.visible = G3.visible = false; if (on) { G1.userData.grid(s, 0); G2.userData.grid(s, 11); G3.userData.grid(s, 36); }
    },
  };
}
