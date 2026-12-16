// the dial itself: ground, cracks, the river, the rock beneath, the needle at the hub
import * as THREE from 'three';
import { Pass, rt, V, clamp, lerp, DEG } from './lib.js';
import { G, U, COMMON, TRI, litMat, litMesh } from './common.js';
import { R_DISC, R_PATH } from './ages.js';
const HW = 4096, HH = 1024, RMAX = R_DISC + 40;

const HGT = `
float riverC(float az){ float a=az>180.?az-360.:az; return 9.*sin(a*.16+.6)+3.5*sin(a*.37+2.); }
float rimR(float az){ vec2 c=vec2(cos(radians(az)),sin(radians(az))); return RD-34.*n2(c*.55+.2).r-16.*n2(c*1.9).r-6.*n2(c*6.).b+14.; }
float crackW(float r){ return 1.3+r*.0026+1.5*(n2(vec2(r*.004,.3)).r-.3)+.9*n2(vec2(r*.03,.7)).b; }
float hgtF(vec2 w){
  float r=length(w), az=azOf(w), d=r-RP, ad=abs(d); int k=int(az/45.);
  float nA=n2(w/900.).r-.5, nB=n2(w/310.+.3).r-.5, nC=n2(w/90.+.7).r-.5, nD=n2(w/26.).r-.5, rg=n2(w/620.+.1).g;
  float far=smoothstep(30.,190.,ad), h=0.;
  if(k==0||k==7){
    float c=riverC(az)*smoothstep(343.,352.,k==7?az:360.)*(1.-smoothstep(37.,44.,k==0?az:0.)), e=abs(d-c), hw=6.6+4.*nC+sin(az*1.7)*.8;
    float wild=mix(-2.0-.8*nD, 1.5+nC*2.2+nD*.8, smoothstep(hw-2.6,hw+3.2,e))+smoothstep(hw+3.,hw+80.,e)*(10.+30.*(nB+.5))+far*rg*24.;
    float ruin=.05+smoothstep(12.,26.,ad)*(1.2+3.*max(nC+.1,0.)+nD*1.2)+smoothstep(327.,341.,az)*(-.55*smoothstep(13.,9.,ad)+nD*.5);
    h= k==0? wild : mix(ruin,wild,smoothstep(340.,353.,az));
  } else if(k==1) h=1.0+nC*1.3+nD*.25+smoothstep(12.,110.,ad)*(nB*15.+5.)+far*(nA*34.+12.);
  else if(k==2) h=.9+nC*1.1+nD*.2+smoothstep(16.,120.,ad)*(6.+30.*(nB+.5))+far*rg*24.;
  else if(k==3) h=1.0+nC*.7+smoothstep(20.,200.,ad)*(nB*24.+8.);
  else h=0.;
  h+=72.*pow(smoothstep(190.,66.,r),2.)*(.75+.8*(nC+.5)*.6)+ (k>=4&&k<7? 0.:smoothstep(260.,150.,r)*rg*18.);
  float rr=rimR(az); h-=9.*smoothstep(rr-26.,rr,r)*(.2+n2(w/60.).g);
  float sd=seamDist(w), cw=crackW(r);
  bool bridge=az>268.&&az<272.&&abs(d)<15.;
  if(!bridge) h=mix(h-1.2*smoothstep(cw+4.,cw,sd)*(nD+.5),-90.,smoothstep(cw,cw*.72,sd));
  return h;
}`;

const GROUND = `
${TRI}
// streets are laid out in rings and spokes; returns distance to the nearest kerb (negative on the road)
uniform float uPix0;
vec2 blockEdge(float r, float az, float s0, out float ring){
  float d=r-RP, k=floor(d/58.+.5), dr=abs(d-k*58.)-(k==0.?11.:5.); ring=k;
  float b=floor(d/58.), rm=RP+(b+.5)*58., n=floor(PI*.25*rm/64.+.5), u=(az-s0)/45.*n, dz=(abs(u-floor(u+.5)))/n*PI*.25*r-4.5;
  return vec2(dr, u<.4||u>n-.4?9.:dz); }
float lineAA(float x, float w, float f){ return smoothstep(w+f,w-f,abs(x)); }
void ground(inout Surf s, vec3 w, float dist){
  float r=length(w.xz), az=azOf(w.xz), d=r-RP, arc=radians(az)*RP; int k=int(az/45.);
  vec4 A=texture(uN2,w.xz/7.), B=texture(uN2,w.xz/1.7+.3), C=n2(w.xz/120.), E=texture(uN2,w.xz/33.+.1); vec3 gn=s.n; float steep=smoothstep(.86,.6,gn.y);
  float bump=A.r*.10+B.g*.022; vec3 alb; float ro=.95; float f=fwidth(r)+fwidth(arc)*.0+dist*.0008;
  vec3 rock=mix(vec3(.060,.052,.045),vec3(.17,.145,.115),tri(w/9.,gn).g)*(.6+.8*tri(w/2.3,gn).r);
  float wildK= k==0?1.: k==7? smoothstep(330.,354.,az+E.r*9.-4.):0.;
  if(k==1){ alb=mix(vec3(.15,.095,.040),vec3(.27,.185,.075),A.r*.6+E.r*.5); alb=mix(alb,vec3(.10,.078,.035),smoothstep(.55,.75,C.r)); }
  else if(k==2){ alb=mix(vec3(.085,.062,.042),vec3(.145,.105,.066),A.r); alb=mix(alb,vec3(.05,.065,.028),smoothstep(.48,.7,E.r)*smoothstep(10.,24.,abs(d))); alb*=.65+.6*B.r; }
  else if(k==3){
    // a quilt of fields, a worn road down the middle
    vec2 q=vec2((az-135.)*1.05,r*.0135)+vec2(E.r,C.r)*.10; vec3 v=voro(q); float id=v.z;
    vec3 crop= id<.34?vec3(.46,.31,.085): id<.5?vec3(.35,.26,.12): id<.68?vec3(.115,.17,.035): id<.84?vec3(.20,.125,.070):vec3(.28,.30,.06);
    if(abs(d)<46.) crop=vec3(.42,.285,.085);
    float a=id*6.28, rows=.5+.5*sin(dot(w.xz,vec2(cos(a),sin(a)))*2.4); alb=crop*(.66+.28*rows*smoothstep(400.,60.,dist)+.35*A.r);
    float hedge=smoothstep(.030,.016,v.y)*step(46.,abs(d)); alb=mix(alb,vec3(.030,.052,.016)*(.6+B.r),hedge);
    float road=smoothstep(3.1+A.r*1.4,2.1,abs(d+1.*sin(az))); float rut=smoothstep(.36,.12,abs(abs(d+sin(az))-.85)); alb=mix(alb,vec3(.26,.195,.125)*(.75+.5*B.r)*(1.-.3*rut),road); bump*=1.-.3*road; }
  else if(k==4){
    float ring; vec2 e=blockEdge(r,az,180.,ring); 
    // setts black with soot
    vec2 c=vec2(arc*r/RP,d)*vec2(5.5,8.); c.x+=.5*floor(mod(c.y,2.)); vec2 ci=floor(c), cf=abs(fract(c)-.5); float gap=smoothstep(.36,.49,max(cf.x,cf.y)); float hi=hash12(ci), near=smoothstep(20.,5.,dist);
    alb=vec3(.070,.058,.050)*(.65+.6*mix(.5,hi,near))*(1.-.6*gap*near); bump=mix(bump*.5,(1.-gap)*.016+hi*.004,near); ro=mix(.62,.42,smoothstep(.5,.7,E.r));
    alb=mix(alb,vec3(.045,.034,.026)*(.6+B.r),smoothstep(.45,.62,C.r+.1*A.r)*.8); }
  else if(k==5){
    float ring; vec2 e=blockEdge(r,az,225.,ring); float road=step(min(e.x,e.y),0.), ave=step(abs(d),11.);
    float wet=smoothstep(.34,.60,E.r*.65+A.r*.35); alb=mix(vec3(.050,.050,.054),vec3(.030,.030,.034),B.b); ro=mix(.34,.07,wet); bump=B.g*.010*(1.-wet)+A.r*.006;
    if(road<.5){ vec2 q=fract(vec2(arc*r/RP,d)/1.2); float j=max(smoothstep(.04,.0,min(q.x,1.-q.x)),smoothstep(.04,.0,min(q.y,1.-q.y)))*smoothstep(40.,12.,dist); alb=vec3(.13,.125,.12)*(1.-.5*j)*(.8+.3*A.r); ro=mix(.5,.14,wet); }
    if(ave>.5){ float L=lineAA(abs(d)-.16,.06,f)+lineAA(abs(d)-10.4,.07,f)+(lineAA(abs(d)-3.6,.07,f)+lineAA(abs(d)-7.1,.07,f))*step(.55,fract(arc/9.)); float zeb=0.; float za=min(abs(az-247.),abs(az-263.))*RP*PI/180.; zeb=step(za,2.0)*smoothstep(.30,.2,abs(fract(d/1.1)-.5)); alb=mix(alb,vec3(.55,.54,.50)*(.5+.6*A.r),clamp(L+zeb,0.,1.)*.8); }
    // the order that is coming creeps back across the line as thin blue light
    float cr=smoothstep(257.,269.,az); vec2 q=abs(fract(vec2(arc,d)/4.)-.5); s.emi+=vec3(.25,.6,1.)*1.6*cr*cr*(smoothstep(.492,.5,max(q.x,q.y)))*step(C.r*.5+A.r*.5,cr)*smoothstep(60.,10.,dist)*uPow; }
  else if(k==6){
    alb=vec3(.010,.012,.015); ro=.035; bump=0.; s.ao=1.;
    vec2 c=vec2((az-270.)*RP*PI/180.,d); vec2 g=abs(fract(c/8.)-.5)*8.; float lw=.018+dist*.0006; float L=smoothstep(lw*2.,lw*.6,4.-max(g.x,g.y))*min(1.,.05/lw); 
    float pulse=pow(.5+.5*sin(c.x*.05-uT*5.),10.); s.emi+=vec3(.42,.72,1.)*L*(.55+3.*pulse)*uPow*smoothstep(240.,40.,dist);
    float dead=smoothstep(309.,315.,az); alb=mix(alb,vec3(.05)*A.r,dead); ro=mix(ro,.5,dead*A.r); }
  else { // wild, and the ruin going back to it
    vec3 moss=mix(vec3(.030,.052,.011),vec3(.085,.125,.022),A.r*.7+B.r*.3), litter=mix(vec3(.062,.038,.020),vec3(.15,.085,.040),B.r), gravel=mix(vec3(.11,.10,.085),vec3(.26,.235,.20),B.a)*(.6+.5*A.r);
    alb=mix(litter,moss,smoothstep(.36,.60,E.r*.6+A.r*.4)); alb=mix(alb,gravel,smoothstep(1.15,.35,w.y+A.r*.5-.25)); ro=mix(.95,.35,smoothstep(.45,.05,w.y));
    if(wildK<1.){
      vec3 v=voro(w.xz/2.6+E.rg); float cr=smoothstep(.07,.015,v.y)*smoothstep(90.,20.,dist);
      vec3 asp=mix(vec3(.085,.083,.080),vec3(.15,.145,.135),A.r)*(.7+.5*B.r); float L=(lineAA(abs(d)-.16,.06,f)+lineAA(abs(d)-10.4,.07,f)+lineAA(abs(d)-3.6,.07,f)*step(.55,fract(arc/9.)))*smoothstep(.45,.6,A.r+B.r*.3); asp=mix(asp,vec3(.36,.35,.32),clamp(L,0.,1.)*.7);
      asp=mix(asp,vec3(.030),cr*.8); vec3 ash=vec3(.24,.235,.225)*(.8+.3*A.r); asp=mix(asp,ash,smoothstep(.42,.66,E.r*.6+A.r*.4)*(1.-smoothstep(322.,334.,az))*.85);
      float gr=smoothstep(.0,1.,wildK*1.8+smoothstep(322.,345.,az)*uGrow*.9-.55*(1.-cr)-.5*(1.-A.r)+.1); alb=mix(asp,alb,clamp(gr,0.,1.)); bump=mix(B.r*.015-cr*.05,bump,clamp(gr,0.,1.)); ro=mix(.85,ro,wildK); }
  }
  float rk=max(steep,smoothstep(205.,150.,r+30.*C.r)); float rim=smoothstep(-34.,-8.,r-(RD-30.)); rk=max(rk,rim*.8*step(.45,A.r+.2));
  if(rk>0.){ alb=mix(alb,rock,rk); bump=mix(bump,tri(w/6.,gn).g*.5,rk); ro=mix(ro,.9,rk); s.emi*=1.-rk; }
  s.alb=alb; s.ro=ro; if(bump>0.&&dist<420.) s.n=bumpH(w,gn,bump*smoothstep(420.,90.,dist)*1.5);
  // the crack's throat glows
  if(w.y<-1.5){ float q=smoothstep(-1.5,-26.,w.y); s.alb=rock; s.emi=seamTint(w.xz)*uSeam*(q*2.6+.12)*(.6+.6*tri(w/8.,gn).g); }
}`;

const RSURF = `
// what stands over a smooth floor, seen in it
vec3 mirrorAt(vec3 w, vec3 n, float ro){ vec4 q=uReflM*vec4(w+vec3(n.x,0.,n.z)*2.2,1.); vec2 uv=q.xy/q.w*.5+.5; return textureLod(uRefl,clamp(uv,.001,.999),ro*7.).rgb; }
`;

export async function make(ctx) {
  const { renderer } = ctx;
  const bakeT = rt(HW, HH, { type: THREE.FloatType });
  bakeT.texture.wrapS = THREE.RepeatWrapping;
  new Pass(`${COMMON}${HGT} void main(){ float a=vUv.x*TAU, r=vUv.y*(RD+40.); vec2 w=vec2(cos(a),sin(a))*r; O=vec4(hgtF(w),0.,0.,1.); }`, Object.assign({}, G)).render(renderer, bakeT);
  const px = new Float32Array(HW * HH * 4); renderer.readRenderTargetPixels(bakeT, 0, 0, HW, HH, px); renderer.setRenderTarget(null);
  const H = new Float32Array(HW * HH); for (let i = 0; i < H.length; i++) H[i] = px[i * 4];
  const tx = new THREE.DataTexture(H, HW, HH, THREE.RedFormat, THREE.FloatType); tx.wrapS = THREE.RepeatWrapping; tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.needsUpdate = true;
  G.uHgt.value = tx; bakeT.dispose();
  ctx.hgt = (x, z) => {
    let u = Math.atan2(z, x) / (2 * Math.PI) * HW - .5; const v = clamp(Math.hypot(x, z) / RMAX * HH - .5, 0, HH - 1.001); u = ((u % HW) + HW) % HW;
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, i1 = (i + 1) % HW;
    return lerp(lerp(H[j * HW + i], H[j * HW + i1], fu), lerp(H[(j + 1) * HW + i], H[(j + 1) * HW + i1], fu), fv);
  };
  const root = new THREE.Group();

  // ---- ground: rows keep to the height map's own points near the eye, and spread out with distance
  const steps = (near, grow, span) => { const a = [0]; let s = 1, x = 0; while (x < span) { if (a.length > near) s *= grow; x += Math.max(1, Math.round(s)); a.push(x); } return a; };
  const gridGeo = (us, vs) => { const p = []; for (const v of vs) for (const u of us) p.push(u, 0, v); const ix = [], w = us.length; for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); return g; };
  const sym = a => [...a.slice(1).reverse().map(x => -x), ...a];
  const uC = { value: new THREE.Vector2() }, uPolar = { value: 0 };
  const terr = {
    uniforms: { uC }, decl: '@ float vD;', vdecl: `in vec3 position; uniform vec2 uC;`,
    vert: `float ta=uC.x+position.x, tr=clamp(uC.y+position.z,0.,${HH - 1}.); float a=(ta+.5)/${HW}.*TAU, r=(tr+.5)/${HH}.*(RD+40.);
      vec2 c=vec2(cos(a),sin(a)); w=vec3(c.x*r, textureLod(uHgt,vec2((ta+.5)/${HW}.,(tr+.5)/${HH}.),0.).r, c.y*r); vD=r;
      float e=.8+.004*length(w.xz-uCam.xz); n=normalize(vec3(hgtRaw(w.xz-vec2(e,0.))-hgtRaw(w.xz+vec2(e,0.)),2.*e,hgtRaw(w.xz-vec2(0.,e))-hgtRaw(w.xz+vec2(0.,e))));`,
    fdecl: HGT, fmain: GROUND + RSURF, cut: `if(vD>rimR(azOf(vW.xz))) discard; if(vW.y<-88.) discard;`,
    surf: `float dist=length(uCam-vW); if(dist<900.){ float e=.7+.002*dist; s.n=normalize(vec3(hgtRaw(vW.xz-vec2(e,0.))-hgtRaw(vW.xz+vec2(e,0.)),2.*e,hgtRaw(vW.xz-vec2(0.,e))-hgtRaw(vW.xz+vec2(0.,e)))); }
      ground(s,vW,dist); float az=azOf(vW.xz);
      if(uMirror<.5 && az>225. && az<316. && vW.y>-1. && s.ro<.4){ vec3 V=normalize(uCam-vW); float F=mix(.045,1.,pow(1.-max(dot(s.n,V),0.),5.)); if(az>270.) F=mix(.22,1.,pow(1.-max(dot(s.n,V),0.),4.)); s.emi+=mirrorAt(vW,s.n,s.ro)*F*smoothstep(.4,.1,s.ro)*(1.-uSpace); s.ro=max(s.ro,.12); s.ao*=.35; }`,
  };
  const matT = litMat({ ...terr, side: THREE.DoubleSide });
  const nearG = litMesh(gridGeo(sym(steps(230, 1.05, HW / 2 - 2)), sym(steps(95, 1.06, HH))), matT);
  const us = [], vs = []; for (let i = 0; i <= 1024; i++) us.push(i * 4); for (let j = 0; j <= 340; j++) vs.push(j * 3);
  const farG = litMesh(gridGeo(us, vs), matT);
  root.add(nearG, farG);

  // ---- still and running water at the level of the ring
  const wg = new THREE.PlaneGeometry(1, 1, 400, 40); 
  const water = litMesh(wg, litMat({ shadow: false, decl: '', vdecl: 'in vec3 position;', vert: `float a=radians(mix(-27.,44.9,position.x+.5)), r=RP+position.y*150.; w=vec3(cos(a)*r,-.02,sin(a)*r);`, side: THREE.DoubleSide, fmain: RSURF,
    surf: `if(uMirror>.5) discard; float dist=length(uCam-vW), az=azOf(vW.xz), k=smoothstep(140.,8.,dist); vec2 tg=normalize(vec2(-vW.z,vW.x)); float depth=-hgtRaw(vW.xz);
      vec2 q=vec2(dot(vW.xz,tg)*.0,0.)+vec2(radians(az)*RP,length(vW.xz)); float sp=az>180.?.5:1.6;
      vec2 g=vec2(0.); for(int i=0;i<3;i++){ float sc=i==0?.16:i==1?.43:1.1; vec2 p=q*sc*vec2(.7,1.)-vec2(uT*sp*sc*.8,uT*.06*float(i)); float e=.02; float c=n2(p*.1).r; g+=(vec2(n2((p+vec2(e,0.))*.1).r,n2((p+vec2(0.,e))*.1).r)-c)/e*(i==0?.55:i==1?.34:.2); }
      float rough=smoothstep(.2,.75,n2(q/46.-vec2(uT*.02,0.)).r); g*=(.10+.5*rough)*(.35+.65*k);
      vec2 rd2=normalize(vW.xz); vec3 N=normalize(vec3(-g.x*tg.x-g.y*rd2.x,1.,-g.x*tg.y-g.y*rd2.y)); s.n=N; vec3 V=normalize(uCam-vW);
      float F=.02+.98*pow(1.-max(dot(N,V),0.),5.); vec3 bed=mix(vec3(.10,.085,.05),vec3(.006,.018,.016),1.-exp(-max(depth,0.)*1.5)); 
      s.alb=bed; s.ro=.06; s.emi=mirrorAt(vW,N,.02)*F*1.05; s.ao=.5; float foam=smoothstep(.16,.0,depth+(.5-n2(q/3.-vec2(uT*.3,0.)).r)*.5)*.0+smoothstep(.70,.80,n2(q/vec2(5.,1.6)-vec2(uT*.5,0.)).r)*rough*step(az,180.)*.65; s.alb=mix(s.alb,vec3(.8,.85,.85),foam); s.ro=mix(s.ro,.8,foam); s.emi*=1.-foam;
      if(depth<-.03||seamDist(vW.xz)<2.2) discard;` })); root.add(water);

  // ---- the rock the world stands on
  const ug = new THREE.PlaneGeometry(1, 1, 900, 110);
  const under = litMesh(ug, litMat({ side: THREE.DoubleSide, vdecl: `in vec3 position; ${HGT}
      vec3 U_(float u,float v){ float a=u*TAU; vec2 c=vec2(cos(a),sin(a)); float R=rimR(u*360.)+1.5, q=1.-v; float st=floor(v*11.)/11.; float nn=n2(c*1.3+v*.4).g, nb=n2(c*4.1+v*1.1).g, big=n2(c*.6+.4).r;
        float r=R*(pow(q,.62)+.055*(nn-.45)*smoothstep(0.,.06,v)*q*2.2+.028*(nb-.5)*smoothstep(0.,.05,v)+.03*(fract(v*11.)-.5)*smoothstep(0.,.05,v)*q);
        float y=-6.-v*(250.+190.*big)-230.*pow(v,3.)-70.*nb*v-95.*pow(max(n2(c*2.6+.7).r-.42,0.)*2.4,2.)*smoothstep(.0,.4,v)*q*3.; return vec3(c.x*r, v<=0.? hgtRaw(c*(R-2.))+.2 : y, c.y*r); }`,
    vert: `float u=position.x+.5, v=.5-position.y; v=v*v*.35+v*.65; w=U_(u,v); vec3 a=U_(u+.0012,v)-U_(u-.0012,v), b=U_(u,min(v+.006,1.))-U_(u,max(v-.006,0.)); n=normalize(cross(a,b)); if(dot(n,vec3(w.x,-300.,w.z))<0.) n=-n;`,
    fdecl: TRI, surf: `vec3 w=vW; if(uMirror>.5) discard; float band=n2(vec2(w.y*.011+tri(w/260.,s.n).r*.22,.3)).r; vec4 a=tri(w/44.,s.n), b=tri(w/11.,s.n);
      s.alb=mix(vec3(.055,.045,.040),vec3(.21,.145,.10),smoothstep(.3,.7,band))*(.45+.9*a.g)*(.7+.5*b.r); s.n=bumpH(w,s.n,(a.g*7.+b.g*1.4)); s.ro=.95; s.emi+=seamTint(w.xz)*uSeam*smoothstep(6.,0.,seamDist(w.xz)+6.*a.r)*1.6*smoothstep(-430.,-20.,w.y); s.emi+=vec3(1.,.42,.12)*pow(a.g,9.)*.8*smoothstep(-120.,-330.,w.y);` })); root.add(under);

  // ---- the needle
  const ng = new THREE.PlaneGeometry(1, 1, 360, 420);
  const needle = litMesh(ng, litMat({ side: THREE.DoubleSide, vdecl: `in vec3 position;
      vec3 N_(float u,float v){ float a=u*TAU, y=mix(-20.,NH-.5,v); vec2 c=vec2(cos(a),sin(a)); float R=needleR(y); vec3 q=vec3(c.x*60.,y*.45,c.y*60.); float f=textureLod(uN3,q/190.,0.).a*.9+textureLod(uN3,q/70.,0.).a*.45, col=pow(abs(sin(a*9.+textureLod(uN3,q/130.,0.).r*5.)),.6);
        return vec3(c.x,0.,c.y)*R*(.80+.22*f+.08*col)*1.+vec3(6.*sin(y*.011),y,6.*cos(y*.013)-6.); }`,
    vert: `float u=position.x+.5, v=position.y+.5; v=pow(v,1.15); w=N_(u,v); vec3 a=N_(u+.002,v)-N_(u-.002,v), b=N_(u,min(v+.003,1.))-N_(u,max(v-.003,0.)); n=normalize(cross(b,a)); if(dot(n.xz,w.xz)<0.) n=-n;`,
    fdecl: TRI, surf: `vec3 w=vW; vec4 a=tri(w/vec3(26.,60.,26.),s.n), b=tri(w/6.5,s.n); float y=w.y; s.alb=mix(vec3(.050,.048,.050),vec3(.20,.18,.165),a.g)*(.65+.6*b.r); s.alb=mix(s.alb,vec3(.028,.045,.016),smoothstep(.2,.7,s.n.y+a.r*.5)*smoothstep(150.,20.,y)*.7); s.n=bumpH(w,s.n,a.g*2.6+b.g*.5); s.ro=.8;
      float snow=smoothstep(.12,.5,s.n.y+(y-250.)*.004+a.r*.3-.2)*smoothstep(170.,300.,y); s.alb=mix(s.alb,vec3(.72,.77,.85),snow);
      float vein=smoothstep(.055,.0,abs(tri(w/vec3(58.,150.,58.),s.n).r-.5))*smoothstep(260.,10.,y); s.emi+=vec3(1.,.62,.26)*vein*uSeam*(.5+.5*sin(y*.05-uT*2.))*1.3;` })); root.add(needle);

  return { solid: root, update(t, s) {
    const far = s.y > 170; nearG.visible = !far; farG.visible = far;
    if (far) uC.value.set(0, 0); else uC.value.set(Math.round((((s.az % 360) + 360) % 360) / 360 * HW), Math.round(Math.min(s.r, R_DISC) / RMAX * HH));
    const a = ((s.az % 360) + 360) % 360; water.visible = !far ? (a < 47 || a > 300) : true; under.visible = s.y > 60 || s.sp > 0;
  } };
}
