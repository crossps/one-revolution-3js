// ONE REVOLUTION: one pure function from frame number to picture. Everything seen is made in this page.
import * as THREE from 'three';
import { rt, Pass, clamp, smooth, lerp, bakeNoise, V } from './lib.js';
import { ageTexture, ageAt } from './ages.js';
import { G, uHeroPass } from './common.js';
import * as TL from './timeline.js';
import { paintNebula } from './sky.js';
import { makeAir } from './air.js';
import { makePost } from './post.js';

const qs = new URLSearchParams(location.search);
const W = +(qs.get('w') || 1920), H = Math.round(W * 9 / 16), SPP = +(qs.get('spp') || 4), SHUTTER = 1 / 125;
const canvas = document.getElementById('c'); canvas.width = W; canvas.height = H;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', alpha: false, reversedDepthBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const look = { expo: 1, bloom: .07, ao: 1, seam: 1, sun: 1 };
const { FPS, N } = TL;

// grade by slice: exposure, saturation, contrast, shadows' tint
const GRADE = [[0, 1.28, 1.10, .22, -.002, .004, .010], [45, 1.0, 1.06, .2, .004, .000, -.002], [90, 1.75, 1.04, .22, -.002, .002, .014], [135, .95, 1.06, .2, .002, .000, .004], [180, 1.32, .98, .26, .006, .001, -.004], [225, 1.45, 1.12, .24, -.002, .002, .016], [270, .98, .84, .24, -.003, .002, .010], [315, 1.06, .88, .36, .000, .003, .008]];
function gradeAt(az) { az = ((az % 360) + 360) % 360; const i = Math.floor(az / 45), j = (i + 1) % 8, k = smooth(43.6, 46.4, az - i * 45 + (az - i * 45 < 1.4 ? 45 : 0)); const A = az - i * 45 < 1.4 ? GRADE[(i + 7) % 8] : GRADE[i], B = az - i * 45 < 1.4 ? GRADE[i] : GRADE[j]; const g = A.map((v, n) => lerp(v, B[n], k)); if (i === 7 && az < 358.6) { const w = smooth(330, 348, az); return g.map((v, n) => lerp(v, GRADE[0][n] * (n === 1 ? 1.06 : 1), w)); } return g; }

function shadowMap(size, hero) {
  const t = new THREE.WebGLRenderTarget(size[0], size[1], { depthBuffer: true, type: hero ? THREE.FloatType : THREE.UnsignedByteType, format: hero ? THREE.RedFormat : THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  if (!hero) { t.depthTexture = new THREE.DepthTexture(size[0], size[1], THREE.FloatType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; }
  return t;
}

async function boot() {
  const { n2, n3 } = bakeNoise(renderer); G.uN2.value = n2; G.uN3.value = n3; G.uAge.value = ageTexture();
  const camera = new THREE.PerspectiveCamera(60, W / H, .12, 60000); camera._reversedDepth = true;
  const rtSolid = rt(W, H, { depthTex: true, depth: true }), rtComp = rt(W, H), rtAcc = rt(W, H, { type: THREE.FloatType });
  paintNebula(renderer);
  const SA = shadowMap([4096, 4096]), SB = shadowMap([4096, 4096]), SH = shadowMap([3072, 2048], true);
  G.uShadowA.value = SA.depthTexture; G.uShadowB.value = SB.depthTexture; G.uHeroMap.value = SH.texture;
  const camA = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000), camB = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 5000), camH = new THREE.PerspectiveCamera(90, 1, .05, 120);
  camA._reversedDepth = camB._reversedDepth = camH._reversedDepth = true; camH.updateProjectionMatrix();
  const camR = new THREE.PerspectiveCamera(60, W / H, .12, 8000); camR._reversedDepth = true;
  const rtRefl = rt(1024, 576, { depth: true, mips: true }); G.uRefl.value = rtRefl.texture;

  const ctx = { renderer, camera, G, W, H, look, TL, depthU: { value: rtSolid.depthTexture }, lamps: [], noise: { n2, n3 } };
  const scene = new THREE.Scene(), fx = new THREE.Scene(), mods = []; scene.matrixWorldAutoUpdate = fx.matrixWorldAutoUpdate = false;
  for (const name of (qs.has('mods') ? qs.get('mods') : 'world,city,flora,actors,sets,fx,scenes').split(',')) {
    if (!name) continue; const t0 = performance.now(); const o = await (await import(`./${name}.js`)).make(ctx);
    if (o.solid) scene.add(o.solid); if (o.fx) fx.add(o.fx); o.name = name; mods.push(o); if (qs.has('log')) console.warn(name, Math.round(performance.now() - t0), 'ms');
  }
  const air = makeAir(W, H), post = makePost(W, H);
  const copyAdd = new Pass(`uniform sampler2D t; uniform float k; void main(){ vec3 v=textureLod(t,vUv,0.).rgb; if(!(v.r+v.g+v.b>=0.&&v.r+v.g+v.b<1e5)) v=vec3(0.); O=vec4(v*k,1.); }`, { t: { value: null }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  // each sample covers its own slice of the shutter: smear it along the camera's motion so that fast, near things leave a streak and not a row of copies
  const smear = new Pass(`uniform sampler2D t, uD; uniform float k, uS; uniform mat4 uInv, uA, uB; uniform vec2 uPx;
    void main(){ float an=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy+uS*5.588,vec2(.06711056,.00583715)))), d=textureLod(uD,vUv,0.).r; for(int i=0;i<10;i++){ float a=an+float(i)*2.39996, r=(i<4?3.5:9.)*uPx.y*1080.; d=max(d,textureLod(uD,vUv+vec2(cos(a),sin(a))*r*uPx,0.).r); }
      vec4 w=uInv*vec4(vUv*2.-1.,max(d,2e-6),1.); w/=w.w; vec4 a=uA*w, b=uB*w; vec2 v=a.w>.02&&b.w>.02?(b.xy/b.w-a.xy/a.w)*.5:vec2(0.); float L=length(v/uPx); v*=min(1.,70./max(L,1e-3)); L=min(L,70.);
      int n=int(clamp(ceil(L/1.6),1.,14.)); float j=an/6.2832; vec3 s=vec3(0.); for(int i=0;i<n;i++){ vec2 q=vUv+v*((float(i)+(n>1?j:.5))/float(n)-.5); vec3 c=textureLod(t,clamp(q,uPx,1.-uPx),0.).rgb; if(!(c.r+c.g+c.b>=0.&&c.r+c.g+c.b<1e5)) c=vec3(0.); s+=c; } O=vec4(s*k/float(n),1.); }`,
    { t: { value: null }, uD: { value: rtSolid.depthTexture }, k: { value: 1 }, uS: { value: 0 }, uInv: { value: null }, uA: { value: new THREE.Matrix4() }, uB: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2(1 / W, 1 / H) } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const reflSky = new Pass(`${(await import('./common.js')).COMMON} uniform mat4 uInvVP; uniform sampler2D uSkyTex; void main(){ vec4 a=uInvVP*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(a.xyz/a.w-uCam); d.y=abs(d.y); vec3 f=ageRow(3.,uCam.xz).rgb, dm=ageRow(5.,uCam.xz).rgb, s=ageRow(0.,uCam.xz).rgb*uSunK; vec4 q=ageRow(4.,uCam.xz); float m=max(dot(d,uSun),0.);
    float T=exp(-q.x*q.y/max(d.y,.03)*.8-ageRow(5.,uCam.xz).a*200./max(d.y,.12)); vec3 neb=textureLod(uSkyTex,vec2(atan(d.x,-d.z)/TAU+.5,asin(clamp(d.y,-1.,1.))/PI+.5),0.).rgb;
    O=vec4(neb*T+(f+dm.rgb*.6+s*(.10*pow(m,5.)+.22*pow(m,40.)))*(1.-T)+s*1.6*smoothstep(.9992,.9996,m)*T*4.,1.); }`, Object.assign({ uInvVP: { value: new THREE.Matrix4() } }, G));

  const invVP = new THREE.Matrix4(), tE = new THREE.Euler(), tQ = new THREE.Quaternion(), lamps = [];
  const shakeAt = f => { let s = .12 + .0022 * 0; for (const m of mods) if (m.shake) s += m.shake(f); return s; };
  function place(f, jx = 0, jy = 0) {
    const s = TL.at(f); if (look.cam) { const c = look.cam; s.p.set(c[0], c[1], c[2]); s.y = c[1]; s.r = Math.hypot(c[0], c[2]); s.az = (Math.atan2(c[2], c[0]) * 57.29578 + 360) % 360; s.q.setFromRotationMatrix(new THREE.Matrix4().lookAt(s.p, V(c[3], c[4], c[5]), V(0, 1, 0))); s.fov = c[6]; s.sp = 0; s.age = ageAt(s.az); }
    camera.position.copy(s.p); camera.quaternion.copy(s.q); camera.fov = s.fov;
    const a = (shakeAt(f) + clamp(s.speed / 130, 0, 1.3) * .30 * (1 - s.sp)) * .0055;
    camera.quaternion.multiply(tQ.setFromEuler(tE.set((Math.sin(f * 37.9 + 2.1) * .5 + Math.sin(f * 61.1) * .28 + Math.sin(f * 11.3 + 1.2) * .5) * a, (Math.sin(f * 31.7) * .5 + Math.sin(f * 53.3 + 1.7) * .3 + Math.sin(f * 9.1 + 4.2) * .5) * a, (Math.sin(f * 23.2 + .7) * .6 + Math.sin(f * 43.7) * .3) * a * 1.3)));
    camera.updateProjectionMatrix(); camera.projectionMatrix.elements[8] += jx * 2 / W; camera.projectionMatrix.elements[9] += jy * 2 / H; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld(true);
    G.uT.value = s.t; G.uFilm.value = f; G.uCam.value.copy(camera.position); G.uSun.value.copy(s.sun); G.uSunK.value = look.sun * (1 + .12 * s.sp); G.uSpace.value = smooth(90, 330, s.y); G.uSeam.value = look.seam * lerp(1, 1.25, s.sp);
    { const z = ((s.az % 360) + 360) % 360; G.uNight.value = smooth(89.6, 92, z) * (1 - smooth(113, 133.5, z)) * (1 - s.sp); }
    s.lamps = lamps; s.fwd = V(0, 0, -1).applyQuaternion(camera.quaternion); s.film = f;
    return s;
  }
  function setLamps(s) {
    for (const l of lamps) l.k = Math.max(l.c[0], l.c[1], l.c[2]) / (30 + l.p.distanceToSquared(s.p)) * (l.p.clone().sub(s.p).dot(s.fwd) > -l.r ? 1 : .05);
    lamps.sort((a, b) => b.k - a.k); const n = Math.min(lamps.length, G.uPL.value.length); G.uPN.value = s.sp > .5 ? 0 : n;
    for (let i = 0; i < n; i++) { G.uPL.value[i].set(lamps[i].p.x, lamps[i].p.y, lamps[i].p.z, lamps[i].nf ? -lamps[i].r : lamps[i].r); G.uPC.value[i].fromArray(lamps[i].c); }
  }
  function update(s, cam, kind) { if (kind === 'main') { lamps.length = 0; s.hero = null; } for (const m of mods) if (m.update) m.update(s.t, s, cam, kind); if (kind === 'main') { setLamps(s); if (s.hero) { G.uHero.value.set(s.hero.p.x, s.hero.p.y, s.hero.p.z, s.hero.r); G.uHeroC.value.fromArray(s.hero.c); G.uHeroOn.value = 1; } else G.uHeroOn.value = 0; } }
  function fit(cam, c, half, size, dist, sun) {
    cam.left = cam.bottom = -half; cam.right = cam.top = half; cam.near = 1; cam.far = dist * 2; cam.updateProjectionMatrix();
    cam.up.set(0, 1, 0); if (Math.abs(sun.y) > .99) cam.up.set(1, 0, 0); cam.position.copy(c).addScaledVector(sun, dist); cam.lookAt(c); cam.updateMatrixWorld(true);
    const e = cam.matrixWorld.elements, tx = 2 * half / size, rx = V(e[0], e[1], e[2]), ry = V(e[4], e[5], e[6]), dx = c.dot(rx), dy = c.dot(ry);
    cam.position.addScaledVector(rx, Math.round(dx / tx) * tx - dx).addScaledVector(ry, Math.round(dy / tx) * tx - dy); cam.updateMatrixWorld(true);
  }
  function drawShadow(cam, flag) {
    const back = []; scene.traverse(o => { if (!o.isMesh) return; if (o.visible && o.userData.shadow && (!flag || o.userData[flag])) { back.push([o, o.material]); o.material = o.userData.shadow; } else if (o.visible) { back.push([o, null]); o.visible = false; } });
    renderer.render(scene, cam); for (const [o, m] of back) { if (m) o.material = m; else o.visible = true; }
  }
  const faces = [[1, 0, 0, 0, 0, 1], [-1, 0, 0, 0, 0, 1], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, 1], [0, 0, 1, 0, 1, 0], [0, 0, -1, 0, 1, 0]];
  function prepare(f) { // once a frame: shadows and the mirror
    const s = place(f); update(s, camera, 'main');
    const sp = s.sp, flat = V(s.fwd.x, 0, s.fwd.z); if (flat.lengthSq() > 1e-4) flat.normalize();
    const hA = lerp(62, 780, smooth(30, 320, s.y)), hB = lerp(400, 780, smooth(60, 320, s.y));
    const ca = s.p.clone().addScaledVector(flat, hA * .8), cb = s.p.clone().addScaledVector(flat, hB * .72); ca.y = cb.y = Math.min(s.p.y, 8); ca.lerp(V(0, 60, 0), smooth(60, 320, s.y)); cb.lerp(V(0, 60, 0), smooth(60, 320, s.y));
    fit(camA, ca, hA, 4096, 900, s.sun); fit(camB, cb, hB, 4096, 1500, s.sun);
    G.uShadowMA.value.multiplyMatrices(camA.projectionMatrix, camA.matrixWorldInverse); G.uShadowMB.value.multiplyMatrices(camB.projectionMatrix, camB.matrixWorldInverse);
    renderer.setClearColor(0, 1);
    for (const [cam, map] of [[camA, SA], [camB, SB]]) { update(s, cam, 'shadow'); renderer.setRenderTarget(map); renderer.clear(true, true, false); drawShadow(cam); }
    if (s.hero) { // six looks out from the fire
      renderer.setRenderTarget(SH); renderer.setClearColor(0xffffff, 1); SH.scissorTest = true; uHeroPass.value = 1; update(s, camera, 'hero');
      for (let i = 0; i < 6; i++) { const F = faces[i], x = (i % 3) * 1024, y = Math.floor(i / 3) * 1024; SH.viewport.set(x, y, 1024, 1024); SH.scissor.set(x, y, 1024, 1024); renderer.setRenderTarget(SH); clearFar.render(renderer, SH); renderer.clear(false, true, false);
        // face axes must match heroDist(): u and v are the world axes left over
        const d = V(F[0], F[1], F[2]), ux = i < 2 ? V(0, 1, 0) : V(1, 0, 0), uy = i < 2 ? V(0, 0, 1) : i < 4 ? V(0, 0, 1) : V(0, 1, 0);
        camH.matrixWorldInverse.set(ux.x, ux.y, ux.z, 0, uy.x, uy.y, uy.z, 0, -d.x, -d.y, -d.z, 0, 0, 0, 0, 1); const T = new THREE.Matrix4().makeTranslation(-s.hero.p.x, -s.hero.p.y, -s.hero.p.z); camH.matrixWorldInverse.multiply(T); camH.matrixWorldAutoUpdate = false; camH.matrixWorld.copy(camH.matrixWorldInverse).invert();
        drawShadow(camH, 'hero'); }
      uHeroPass.value = 0; SH.scissorTest = false; renderer.setClearColor(0, 1);
    }
    // the mirror world under the floor
    const a = ((s.az % 360) + 360) % 360;
    if (s.y < 90 && (a < 46 || a > 332 || (a > 212 && a < 318))) {
      camR.position.set(s.p.x, -s.p.y, s.p.z); const fw = V(0, 0, -1).applyQuaternion(camera.quaternion), upv = V(0, 1, 0).applyQuaternion(camera.quaternion); fw.y *= -1; upv.set(-upv.x, upv.y, -upv.z);
      camR.up.copy(upv); camR.lookAt(camR.position.clone().add(fw)); camR.fov = camera.fov * 1.08; camR.updateProjectionMatrix(); camR.updateMatrixWorld(true);
      G.uReflM.value.multiplyMatrices(camR.projectionMatrix, camR.matrixWorldInverse); const cam0 = G.uCam.value.clone(); G.uCam.value.copy(camR.position); G.uMirror.value = 1; G.uRefl.value = n2;
      reflSky.uniforms.uInvVP.value.copy(G.uReflM.value).invert(); renderer.setRenderTarget(rtRefl); renderer.clear(true, true, false); reflSky.render(renderer, rtRefl); update(s, camR, 'mirror'); renderer.render(scene, camR);
      G.uMirror.value = 0; G.uCam.value.copy(cam0); G.uRefl.value = rtRefl.texture;
    }
  }
  const clearFar = new Pass(`void main(){ O=vec4(999.); }`);
  function sample(f, jx, jy, seed) {
    const s = place(f, jx, jy); update(s, camera, 'main');
    renderer.setRenderTarget(rtSolid); renderer.setClearColor(0, 0); renderer.clear(true, true, false); renderer.render(scene, camera);
    invVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
    const sc = s.age.sun, mx = Math.max(...sc), c = air.comp; c.uAO.value = look.ao; c.uMoon.value = smooth(.9, .3, mx); c.uSunTint.value.set(sc[0] / mx, sc[1] / mx, sc[2] / mx).lerp(V(1, .86, .66), s.sp).multiplyScalar(lerp(clamp(mx / 4.5, .25, 1.2), 1.3, s.sp));
    air.render(renderer, rtSolid, rtComp, invVP, 2 * Math.tan(camera.fov * Math.PI / 360) / H, seed);
    renderer.setRenderTarget(rtComp); renderer.render(fx, camera);
  }
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  function motionPx(f) { const a = TL.at(f - SHUTTER / 2), b = TL.at(f + SHUTTER / 2), k = H / 2 / Math.tan(a.fov * Math.PI / 360); return Math.max(a.q.angleTo(b.q) * k, a.p.distanceTo(b.p) / Math.max(7, a.y * 1.6) * k * .7); }
  function showFrame(fr, opts = {}) {
    fr = ((Math.round(fr) % N) + N) % N; const f = fr / FPS; let spp = opts.spp ?? SPP; if (spp >= 4) spp = Math.max(Math.round(clamp(motionPx(f) / 3.2, spp, spp + 6)), spp >= 6 ? (f > 55.4 && f < 57.6 ? 24 : f > 16.9 && f < 21.4 ? 12 : 0) : 0);  // leaves and sparks fly on their own: more looks at them
    renderer.setRenderTarget(rtAcc); renderer.setClearColor(0, 1); renderer.clear(true, false, false);
    prepare(f);
    const post0 = f >= TL.SWITCH;
    for (let k = 0; k < spp; k++) {
      let t = f + (spp > 1 ? ((k + .5) / spp - .5) * SHUTTER : 0); if (post0 !== (t >= TL.SWITCH) && Math.abs(f - TL.SWITCH) < .1) t = f;
      sample((t + TL.DUR) % TL.DUR, spp > 1 ? halton(k + 1, 2) - .5 : 0, spp > 1 ? halton(k + 1, 3) - .5 : 0, (fr * 7 + k * 3) % 64);
      const h = SHUTTER / spp / 2, same = v => (v >= TL.SWITCH) === (t >= TL.SWITCH), ta = same(t - h) ? t - h : t, tb = same(t + h) ? t + h : t, v = smear.uniforms;
      if (spp > 1) { for (const [q, o] of [[ta, v.uA], [tb, v.uB]]) { place((q + TL.DUR) % TL.DUR); o.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); } v.uInv.value = invVP; v.t.value = rtComp.texture; v.k.value = 1 / spp; v.uS.value = (fr * 7 + k * 3) % 64; smear.render(renderer, rtAcc); }
      else { copyAdd.uniforms.t.value = rtComp.texture; copyAdd.uniforms.k.value = 1; copyAdd.render(renderer, rtAcc); }
    }
    const s = place(f), u = post.uniforms, g = gradeAt(s.az), G0 = [0, 1.62, 1.14, .26, -.001, .001, .008].map((v, i) => lerp(g[i], v, smooth(.2, .8, s.sp)));
    let ex = 1, fade = 0, veil = 0; { const z = ((s.az % 360) + 360) % 360; if (z > 100 && z < 135) ex *= lerp(.62, 1, G.uNight.value); } ex *= 1 - .16 * smooth(33.45, 33.8, f) * (1 - smooth(34.9, 36, f)); /* signs and curtain arrive together: three flashes a second at most */ const vc = V(1, .70, .38);
    for (const m of mods) if (m.grade) { const o = m.grade(f, s); if (o.ex) ex *= o.ex; if (o.fade) fade = Math.max(fade, o.fade); }
    const arc = az => ((((az % 45) + 45) % 45)), da = Math.min(arc(s.az), 45 - arc(s.az)) / 57.3 * s.r; veil = Math.exp(-da * da / 60) * (s.y < 40 ? 1 : 0) * look.seam * (Math.round(s.az / 45) === 6 ? .25 : Math.round(s.az / 45) === 5 ? .22 : .62); if (Math.round(s.az / 45) >= 5 && Math.round(s.az / 45) <= 7) vc.set(.55, .78, 1);
    u.uExpo.value = look.expo * G0[1] * ex; u.uSat.value = G0[2]; u.uCon.value = G0[3]; u.uTintLo.value.set(G0[4], G0[5], G0[6]); u.uFade.value = fade; u.uVeil.value = veil * .55; u.uVeilC.value.copy(vc);
    u.uBloom.value = look.bloom + .03 * (1 - s.sp) * (s.az > 225 && s.az < 270 ? 1 : 0); u.uSeed.value = (fr % 997) + 1; u.uTime.value = f; u.uStreak.value = .10; u.uCA.value = .006 + .02 * veil;
    const sp = camera.position.clone().addScaledVector(s.sun, 1e4).project(camera), face = s.fwd.dot(s.sun), sc = s.age.sun, mx = Math.max(...sc); u.uSunUV.value.set(sp.x * .5 + .5, sp.y * .5 + .5); u.uSunVis.value = smooth(.2, .8, face) * clamp(mx / 4, 0, 1); u.uSunC.value.set(sc[0] / mx, sc[1] / mx, sc[2] / mx);
    post.render(renderer, rtAcc, { smear: veil * .30 + clamp((s.speed - 60) / 900, 0, .09) * (s.sp < .9 ? 1 : 0), smearC: new THREE.Vector2(.5, .5) });
    return fr;
  }
  const gl = renderer.getContext(), pixels = new Uint8Array(W * H * 4), dbg = gl.getExtension('WEBGL_debug_renderer_info');
  async function send(f, url, opts) { showFrame(f, opts); renderer.setRenderTarget(null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, pixels); const r = await fetch(url, { method: 'POST', body: pixels }); if (!r.ok) throw new Error('frame rejected ' + r.status); }
  showFrame(0, { spp: 1 });
  return { N, W, H, FPS, TL, look, showFrame, send, renderer, G, scene, fx, camera, mods, ctx, air, post, png: () => canvas.toDataURL('image/png'), gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '?', finish: () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)) };
}
window.filmReady = boot().then(film => {
  window.film = film; if (qs.has('t')) film.showFrame(+qs.get('t') * 60);
  if (qs.has('play')) { const t0 = performance.now(), from = +(qs.get('from') || 0); const tick = () => { film.showFrame((from + (performance.now() - t0) / 1000) * 60, { spp: 1 }); requestAnimationFrame(tick); }; tick(); }
  return true;
}).catch(e => { console.error(e && e.stack || e); window.filmError = String(e && e.stack || e); throw e; });
