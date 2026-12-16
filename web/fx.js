// fire, smoke, sparks, rain, ash, leaves, engines: everything without a surface
import * as THREE from 'three';
import { V, rng, clamp, smooth, lerp, DEG } from './lib.js';
import { COMMON, G, U } from './common.js';
import { PRE } from './lib.js';
import { R_PATH } from './ages.js';
import { frame } from './matter.js';

const MATS = `uniform mat4 viewMatrix, projectionMatrix;\n`;
const raw = (vs, fs, u, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: PRE + MATS + COMMON + vs, fragmentShader: PRE + COMMON + fs, uniforms: U(u), transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, ...o });
const SEE = `uniform sampler2D uDepth; uniform vec2 uRes; uniform mat4 uInvVP;
vec3 behind(vec2 fc){ vec2 uv=fc/uRes; float d=textureLod(uDepth,uv,0.).r; if(d<=0.) return vec3(1e6); vec4 w=uInvVP*vec4(uv*2.-1.,d,1.); return w.xyz/w.w; }
vec4 airTo(vec3 w){ float L=length(w-uCam); vec4 f=ageRow(4.,uCam.xz); float T=exp(-L*f.x*mix(1.,.25,smoothstep(0.,120.,w.y))*(1.-uSpace)); return vec4((ageRow(3.,uCam.xz).rgb+ageRow(0.,uCam.xz).rgb*uSunK*.03)*(1.-T),T); }`;

export async function make(ctx) {
  const root = new THREE.Group(), uDepth = ctx.depthU, uRes = { value: new THREE.Vector2(ctx.W, ctx.H) }, uInvVP = { value: new THREE.Matrix4() }, uRight = { value: V() }, uUp = { value: V() }, uVel = { value: V() }, uLit = { value: new THREE.Vector4(0, -999, 0, 0) }, uLitC = { value: V() };
  const base = { uDepth, uRes, uInvVP, uRight, uUp, uVel, uLit, uLitC };
  const inst = (geo, mat, n, names, order) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', geo.attributes.position); g.setIndex(geo.index); for (const k of names) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = order; m.userData.max = n; root.add(m); return m; };

  // ---------------------------------------------------------------- flame: a small volume marched through. kind 0 fire, 1 engine plume (hangs down)
  const flame = inst(new THREE.BoxGeometry(2, 1, 2).translate(0, .5, 0), raw(`in vec3 position; in vec4 fA, fB; out vec3 vW; flat out vec4 a, b; void main(){ a=fA; b=fB; vec3 s=vec3(fB.x,fB.y,fB.x); vec3 w=fA.xyz+position*s*vec3(1.25,fB.w>.5?-1.:1.,1.25); vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, `${SEE}
    in vec3 vW; flat in vec4 a, b; layout(location=0) out vec4 O;
    void main(){ vec3 rd=normalize(vW-uCam), s=vec3(b.x*1.25,b.y,b.x*1.25); bool plume=b.w>.5; vec3 c=a.xyz+vec3(0.,(plume?-.5:.5)*s.y,0.), hs=vec3(s.x,s.y*.5,s.z); vec3 ro=uCam-c; vec3 iv=1./rd, t0=(-hs-ro)*iv, t1=(hs-ro)*iv, mn=min(t0,t1), mx=max(t0,t1); float tn=max(max(mn.x,mn.y),max(mn.z,0.)), tf=min(mx.x,min(mx.y,mx.z)); if(tf<=tn) discard; if(!gl_FrontFacing&&false) discard;
      tf=min(tf,length(behind(gl_FragCoord.xy)-uCam)); if(tf<=tn) discard; float px=length(uCam-c)/b.x; int N=px>60.?10:px>18.?18:40; float ds=(tf-tn)/float(N), j=hash13(vec3(gl_FragCoord.xy,uT*60.)); vec3 L=vec3(0.); float T=1.;
      for(int i=0;i<N;i++){ vec3 p=ro+rd*(tn+ds*(float(i)+j)); float y=plume?(.5-p.y/s.y):(p.y/s.y+.5); vec3 q=p/b.x;
        if(plume){ float r=length(p.xz)/b.x, w=.22+.35*pow(y,.6); float n=textureLod(uN3,vec3(p.x/b.x*.30,p.y/b.x*.10+uT*5.+a.w,p.z/b.x*.30),0.).r; float d=smoothstep(w,w*.25,r+(n-.5)*.5*y); float sh=.75+.25*sin(y*46.-uT*50.)*exp(-y*5.); float fa=pow(1.-y,2.2)*exp(-y*3.6)*mix(1.,smoothstep(y*.75-.12,y*.75+.22,n),smoothstep(.12,.6,y)); L+=T*ds/b.x*d*b.z*fa*sh*mix(vec3(1.5,2.6,5.6)*2.,vec3(4.6,2.0,.75)*1.2,smoothstep(.05,.55,y+r*.5))*3.2; continue; }
        float tw=uT*1.7+a.w*9.; vec3 qq=vec3(q.x*.55,p.y/b.x*.26-uT*1.05-a.w*3.,q.z*.55); float n=textureLod(uN3,qq*.5,0.).r, m=textureLod(uN3,qq*1.35+vec3(0.,-uT*.35,.3),0.).r; vec2 sw=(vec2(textureLod(uN3,vec3(.2,y*.5-uT*.6,a.w),0.).r,textureLod(uN3,vec3(.7,y*.5-uT*.6,a.w),0.).r)-.5)*1.1*y;
        float r=length(q.xz-sw), prof=mix(.80,.0,pow(y,.85))+.10*sin(a.w*40.+atan(q.z,q.x)*3.+tw); float d=smoothstep(0.,.34,prof-r*.9+(n-.5)*1.25*(.35+y)+(m-.5)*.55); d*=smoothstep(1.,.65,y)*smoothstep(0.,.05,y); if(d<=.001) continue;
        float heat=clamp(d*1.25-y*.55+(m-.45)*.5,0.,1.); vec3 e=mix(vec3(1.9,.28,.02),mix(vec3(5.6,1.75,.22),vec3(9.5,5.6,1.8),smoothstep(.5,1.,heat)),smoothstep(.12,.6,heat)); float k=ds/b.x*d; L+=T*e*k*b.z*2.6; T*=exp(-k*1.1); }
      vec4 ar=airTo(a.xyz); O=vec4(L*ar.a,(1.-T)*.55*ar.a); }`, base, { side: THREE.BackSide }), 260, ['fA', 'fB'], 3);

  // ---------------------------------------------------------------- puffs and sparks on cards that face the eye
  const quad = new THREE.PlaneGeometry(2, 2);
  const puff = inst(quad, raw(`in vec3 position; in vec4 pA, pB, pC, pD; uniform vec3 uRight, uUp; out vec2 vP; out vec3 vW; flat out vec4 a, b, c; flat out vec3 d; void main(){ vec3 w; vP=position.xy; a=pA; b=pB; c=pC; d=pD.xyz;
      if(pC.w<0.){ vec3 ax=pD.xyz, e=uCam-pA.xyz; float l=length(ax); ax/=max(l,1e-5); vec3 sd=normalize(cross(ax,e)); float wd=max(pA.w,length(e)*.00055); w=pA.xyz+ax*(position.x*.5-.5)*l+sd*position.y*wd; a.w=pA.w/wd; } else { float cs=cos(pC.w), sn=sin(pC.w); vec2 q=mat2(cs,sn,-sn,cs)*position.xy; w=pA.xyz+(uRight*q.x+uUp*q.y)*pA.w; }
      vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, `${SEE}
    in vec2 vP; in vec3 vW; flat in vec4 a, b, c; flat in vec3 d; uniform vec4 uLit; uniform vec3 uLitC, uRight, uUp; layout(location=0) out vec4 O;
    void main(){ vec3 bh=behind(gl_FragCoord.xy); float L=length(vW-uCam), B=length(bh-uCam);
      if(c.w<0.){ if(B<L) discard; float e=exp(-vP.y*vP.y*3.)*smoothstep(1.,.5,abs(vP.x))*(.35+.65*(vP.x*.5+.5)); vec4 ar=airTo(a.xyz); O=vec4(b.rgb*e*min(a.w,1.)*b.a*ar.a,0.); return; }
      float r=length(vP); if(r>1.) discard; float soft=clamp((B-L)/(a.w*.55),0.,1.)*smoothstep(.15,1.2,L/max(a.w*.35,.4)); if(soft<=0.) discard;
      float z=sqrt(1.-r*r); vec3 fw=normalize(uCam-a.xyz), nn=normalize(uRight*vP.x+uUp*vP.y+fw*z); vec3 q=vec3(vP*.34,c.x*7.+c.y); float n=textureLod(uN3,q*.8,0.).r*.65+textureLod(uN3,q*2.1+.4,0.).r*.35; float dens=smoothstep(.18,.85,(1.-r)*1.15+(n-.5)*1.5)*b.a*soft; if(dens<.003) discard;
      vec3 nb=normalize(nn+(vec3(n,textureLod(uN3,q*.8+.2,0.).r,textureLod(uN3,q*.8+.6,0.).r)-.5)*1.4); vec3 sun=ageRow(0.,a.xz).rgb*uSunK, sky=ageRow(1.,a.xz).rgb, gnd=ageRow(2.,a.xz).rgb; float nl=dot(nb,uSun), mu=dot(-fw,uSun); vec3 S=b.rgb*(mix(gnd,sky,nb.y*.5+.5)*1.3+sun*(.34*clamp(nl*.6+.4,0.,1.)+.40*pow(max(mu,0.),5.)*(1.-dens*.7))*needleShadow(a.xyz));
      if(uLit.w>0.){ vec3 l=uLit.xyz-vW; float d2=dot(l,l); S+=b.rgb*uLitC*clamp(dot(nb,l/sqrt(d2))*.5+.5,0.,1.)/(1.+d2)*.6; } S+=d*(.4+n); vec4 ar=airTo(a.xyz); S=S*ar.a+ar.rgb; O=vec4(S*dens,dens); }`, base), 7000, ['pA', 'pB', 'pC', 'pD'], 4);
  const list = []; let nOut = 0;
  /** smoke: place, size, colour, opacity, seed, turn, own light */
  const smoke = (x, y, z, s, r, g, b, al, seed, rot = 0, e = null) => { if (al > .003) list.push([x, y, z, s, r, g, b, al, seed, 0, 0, Math.abs(rot), e ? e[0] : 0, e ? e[1] : 0, e ? e[2] : 0]); };
  /** spark: head, tail vector behind it, width, colour */
  const spark = (x, y, z, vx, vy, vz, w, r, g, b, k = 1) => { if (k > .003) list.push([x, y, z, w, r, g, b, k, 0, 0, 0, -1, vx, vy, vz]); };
  function flush(s) {
    const A = puff.geometry.attributes, o = list.map((p, i) => { const dx = p[0] - s.p.x, dy = p[1] - s.p.y, dz = p[2] - s.p.z; return [dx * s.fwd.x + dy * s.fwd.y + dz * s.fwd.z, i]; }).filter(q => q[0] > -list[q[1]][3] && q[0] > -2); o.sort((a, b) => b[0] - a[0]); const n = Math.min(o.length, 7000), st = o.length - n;
    for (let k = 0; k < n; k++) { const p = list[o[k + st][1]], i = k * 4; for (let j = 0; j < 4; j++) { A.pA.array[i + j] = p[j]; A.pB.array[i + j] = p[4 + j]; A.pC.array[i + j] = p[8 + j]; } A.pD.array[i] = p[12]; A.pD.array[i + 1] = p[13]; A.pD.array[i + 2] = p[14]; } for (const k of ['pA', 'pB', 'pC', 'pD']) { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, n * 4); A[k].needsUpdate = true; } puff.geometry.instanceCount = n; puff.visible = n > 0; list.length = 0;
  }
  const fl = []; const fire = (p, r, h, k, seed, plume = 0) => { if (k > .01) fl.push([p.x, p.y, p.z, seed, r, h, k, plume]); };
  function flushFire(s) { const A = flame.geometry.attributes; fl.sort((a, b) => Math.hypot(b[0] - s.p.x, b[1] - s.p.y, b[2] - s.p.z) - Math.hypot(a[0] - s.p.x, a[1] - s.p.y, a[2] - s.p.z)); const n = Math.min(260, fl.length); for (let k = 0; k < n; k++) { const p = fl[fl.length - n + k]; for (let j = 0; j < 4; j++) { A.fA.array[k * 4 + j] = p[j]; A.fB.array[k * 4 + j] = p[4 + j]; } } A.fA.needsUpdate = A.fB.needsUpdate = true; flame.geometry.instanceCount = n; flame.visible = n > 0; fl.length = 0; }

  // ---------------------------------------------------------------- things adrift round the eye, wrapped in a box that travels with it
  function drift(n, o) { // kinds: 0 motes 1 ash 2 rain 3 leaves 4 star dust
    const uK = { value: 0 }, uBox = { value: o.box }, uS = { value: new THREE.Vector4(...o.size) }, uV = { value: V(...o.vel) }, uC = { value: V(...o.col) }, uStretch = { value: o.stretch ?? 0 }, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', quad.attributes.position); g.setIndex(quad.index); g.instanceCount = n; const time = o.film ? 'uFilm' : 'uT';
    const m = new THREE.Mesh(g, raw(`in vec3 position; uniform float uK, uBox, uStretch; uniform vec4 uS; uniform vec3 uV, uC, uRight, uUp, uVel; out vec2 vP; out vec3 vN_; flat out vec4 vC; out vec3 vW;
      void main(){ int id=gl_InstanceID; vec3 h=h33(vec3(float(id%997),float(id/997),${o.kind}.)), h2=h33(vec3(float(id%991),float(id/991),${o.kind + 7}.)); float T=${time}; vec3 p=h*uBox+uV*T*(.6+.8*h2.x)+vec3(sin(T*(.6+h2.y)+h.x*40.),sin(T*(.8+h2.z)+h.y*40.)*.5,cos(T*(.7+h2.x)+h.z*40.))*${(o.sway ?? .3).toFixed(2)}; p=mod(p-uCam,uBox)-uBox*.5; float L=length(p); vec3 w=uCam+p; vP=position.xy; float s=uS.x*(uS.y+(1.-uS.y)*h2.y*h2.y*2.); vN_=vec3(0.,1.,0.);
        float on=step(h2.z,uK)*smoothstep(uBox*.5,uBox*.36,L)*smoothstep(uS.z,uS.z*2.5+.01,L);
        ${o.kind === 3 ? `float a=T*(2.+4.*h2.x)+h.x*30., b=T*(1.5+3.*h2.y)+h.y*30.; vec3 X=vec3(cos(a),sin(a)*sin(b),sin(a)*cos(b)), Y=vec3(0.,cos(b),-sin(b)); w+=(X*position.x*.62+Y*position.y)*s; vN_=cross(X,Y);` : `vec3 ax=${o.kind === 2 ? 'normalize(uV)*uS.w' : 'uVel*uStretch'}; float l=length(ax); if(l>s*.5){ vec3 d=ax/l, sd=normalize(cross(d,w-uCam)); w+=d*position.y*(l*.5+s)+sd*position.x*s; on*=${o.kind === 2 ? '1.' : 'clamp(s*3./l,.12,1.)'}; } else w+=(uRight*position.x+uUp*position.y)*max(s,L*.0006);`}
        vC=vec4(uC*(.6+.8*h.z),on); vW=w; if(w.y<-2.&&uSpace<.5) vC.w=0.; gl_Position=projectionMatrix*viewMatrix*vec4(vC.w>0.?w:vec3(0.,-1e5,0.),1.); }`,
      `${SEE} in vec2 vP; in vec3 vN_, vW; flat in vec4 vC; uniform vec4 uLit; uniform vec3 uLitC; layout(location=0) out vec4 O; void main(){ if(length(behind(gl_FragCoord.xy)-uCam)<length(vW-uCam)) discard; vec3 sun=ageRow(0.,vW.xz).rgb*uSunK, sky=ageRow(1.,vW.xz).rgb, rd=normalize(vW-uCam); float mu=max(dot(rd,uSun),0.); vec3 lit=vec3(0.); if(uLit.w>0.){ vec3 l=uLit.xyz-vW; lit=uLitC/(1.+dot(l,l)); }
        ${o.kind === 3 ? `float w=(1.-vP.y*vP.y)*.95; if(abs(vP.x)>w) discard; float sh=uSpace<.5?needleShadow(vW):1.; float v=1.-.35*smoothstep(.08,.02,abs(vP.x)); vec3 c=vC.rgb*v*(sky*1.2+sun*sh*(.35*abs(dot(normalize(vN_),uSun))+.6*pow(mu,2.))); O=vec4(c,1.)*vC.w;`
        : o.kind === 2 ? `float e=(1.-abs(vP.x))*smoothstep(1.,.2,abs(vP.y)); vec3 f=ageRow(3.,uCam.xz).rgb; O=vec4((vC.rgb*(.22+f*4.)+lit*.05)*e*.22*vC.w,0.);`
        : o.kind === 1 ? `float e=smoothstep(1.,.3,length(vP)); vec3 c=vC.rgb*(sky*1.4+sun*(.15+.5*pow(mu,3.))+lit*.3); O=vec4(c,1.)*e*vC.w*.85;`
        : o.kind === 4 ? `float e=smoothstep(1.,0.,length(vP)); O=vec4(vC.rgb*e*e*vC.w,0.);`
        : `float e=smoothstep(1.,0.,length(vP)); float sh=needleShadow(vW); O=vec4(vC.rgb*(sun*sh*(.05+1.5*pow(mu,5.))+sky*.10+lit*.12)*e*vC.w,0.);`} }`, { ...base, uK, uBox, uS, uV, uC, uStretch })); m.frustumCulled = false; m.renderOrder = o.kind === 3 ? 6 : 5; root.add(m); return { m, uK, uV, uC, set(k) { uK.value = k; m.visible = k > .001; } };
  }
  const motes = drift(5200, { kind: 0, box: 26, size: [.0055, .5, .5, 0], vel: [.18, -.05, .12], col: [1, .9, .7], sway: .4, stretch: .004 }), ash = drift(5200, { kind: 1, box: 30, size: [.011, .4, .7, 0], vel: [.5, -.75, .3], col: [.55, .54, .52], sway: .5, stretch: .004 }), rain = drift(15000, { kind: 2, box: 34, size: [.0042, .7, .7, .42], vel: [.9, -11, .5], col: [.75, .85, 1], sway: 0 }), leaves = drift(2600, { kind: 3, box: 24, size: [.085, .5, .55, 0], vel: [1.6, -.9, 1.1], col: [.22, .20, .035], sway: 1.1, film: true }), dust = drift(2600, { kind: 4, box: 900, size: [.55, .3, 14, 0], vel: [2, 1, 3], col: [.75, .62, .48], sway: 0, stretch: .02, film: true });
  ctx.fx = { smoke, spark, fire, motes, ash, rain, leaves, dust }; ctx.effects = []; // scenes add (t, s) => emit
  const T = ctx.TL, inv = new THREE.Matrix4();
  return { fx: root, update(t, s, cam, kind) {
    if (kind !== 'main') return; inv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); uInvVP.value.copy(inv); const e = cam.matrixWorld.elements; uRight.value.set(e[0], e[1], e[2]); uUp.value.set(e[4], e[5], e[6]); const f = s.film; uVel.value.copy(T.at(f + .004).p).sub(T.at(f - .004).p).divideScalar(.008); uLit.value.w = 0;
    const a = ((s.az % 360) + 360) % 360, lo = 1 - smooth(60, 140, s.y), band = (x0, x1, e0 = 1.2) => smooth(x0 - e0, x0 + e0, a) * (1 - smooth(x1 - e0, x1 + e0, a));
    motes.set(lo * clamp(Math.max(a < 60 || a > 345 ? .8 : 0, band(45, 90) * 1, band(135, 180) * .9, band(180, 200) * .8)));
    ash.set(lo * band(315, 340, 3)); rain.set(lo * band(225, 270, .8)); leaves.set(clamp(Math.max((f > 55.6 || f < .2 ? smooth(55.7, 56.35, f) * (1 - smooth(56.9, 57.8, f)) : 0), f > 4 && f < 9.4 ? .05 : 0, f > 53.5 && f < 56 ? .05 : 0))); dust.set(smooth(.25, .8, s.sp) * .9);
    if (s.hero) { uLit.value.set(s.hero.p.x, s.hero.p.y, s.hero.p.z, 1); uLitC.value.fromArray(s.hero.c); }
    for (const q of ctx.effects) q(t, s); flush(s); flushFire(s);
  } };
}
