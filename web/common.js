// what every surface in the world shares: light by azimuth, shadows, the needle's shadow, lamps, the fire, reflections
import * as THREE from 'three';
import { NOISE, PRE } from './lib.js';
import { R_DISC, R_PATH } from './ages.js';

const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
const f1 = (x = 0) => ({ value: x });
const m4 = () => ({ value: new THREE.Matrix4() });
export const NL = 16;
export const G = {
  uT: f1(), uFilm: f1(), uCam: v3(), uSun: v3(0, .3, -1), uSunK: f1(1), uGrow: f1(1), uSpace: f1(0), uSeam: f1(1), uPow: f1(1), uNight: f1(0),
  uN2: { value: null }, uN3: { value: null }, uAge: { value: null }, uHgt: { value: null }, uSkyTex: { value: null },
  uShadowA: { value: null }, uShadowB: { value: null }, uShadowMA: m4(), uShadowMB: m4(),
  uRefl: { value: null }, uReflM: m4(), uMirror: f1(0),
  uPL: { value: Array.from({ length: NL }, () => new THREE.Vector4()) }, uPC: { value: Array.from({ length: NL }, () => new THREE.Vector3()) }, uPN: { value: 0 },
  uHero: { value: new THREE.Vector4(0, -999, 0, 1) }, uHeroC: v3(), uHeroMap: { value: null }, uHeroOn: f1(0),
};
export const U = (extra = {}) => Object.assign({}, G, extra);

export const COMMON = `
uniform float uT, uFilm, uSunK, uGrow, uSpace, uSeam, uPow, uNight;
uniform vec3 uCam, uSun;
uniform sampler2D uN2, uAge, uHgt;
uniform highp sampler3D uN3;
${NOISE}
#define RD ${R_DISC.toFixed(1)}
#define RP ${R_PATH.toFixed(1)}
#define NH 400.
vec4 n2(vec2 p){ return textureLod(uN2,p,0.); }
float azOf(vec2 w){ float a=atan(w.y,w.x)*(180./PI); return a<0.?a+360.:a; }
// by night the bright country over the next crack is held back until the dawn we fly into
vec4 ageRow(float row, vec2 w){ float u=atan(w.y,w.x)/TAU; vec4 v=textureLod(uAge, vec2(u, (row+.5)/7.), 0.); if(uNight>0.&&row!=4.&&row!=6.){ float a=u<0.?u*360.+360.:u*360.; v.rgb*=1.-.965*uNight*max(smoothstep(133.,135.5,a),smoothstep(90.5,89.5,a)); } return v; }
float hgtRaw(vec2 w){ return textureLod(uHgt, vec2(atan(w.y,w.x)/TAU, length(w)/(RD+40.)), 0.).r; }
// the needle at the hub
float needleR(float y){ float u=clamp(y/NH,0.,1.); return mix(74.,3.,pow(u,.62))*(1.-smoothstep(.97,1.,u))*step(y,NH)+46.*exp(-max(y,0.)/26.); }
float needleShadow(vec3 p){
  vec2 s=uSun.xz; float ss=dot(s,s); if(ss<1e-4) return 1.;
  float t=-dot(p.xz,s)/ss; if(t<=0.) return 1.;
  float y=p.y+uSun.y*t; if(y>NH+30.) return 1.;
  float d=abs(p.x*s.y-p.z*s.x)/sqrt(ss), r=needleR(y), pen=1.5+t*.014;
  return 1.-smoothstep(pen,-pen,d-r)*smoothstep(NH+t*.012,NH-t*.012,y);
}
vec3 skySoft(vec3 d, vec3 w){
  vec3 f=ageRow(3.,w.xz).rgb, k=ageRow(1.,w.xz).rgb, s=ageRow(0.,w.xz).rgb, dm=ageRow(5.,w.xz).rgb;
  float up=clamp(d.y,0.,1.);
  vec3 c=mix(f*1.15+dm*.9, dm*.55+k*.12, pow(up,.5));
  float m=max(dot(d,uSun),0.);
  c+=s*(.05*pow(m,6.)+.45*pow(m,160.))*uSunK;
  return d.y<0.? mix(c, ageRow(2.,w.xz).rgb, clamp(-d.y*4.,0.,1.)) : c;
}
// light leaking up out of the cracks between ages
float seamDist(vec2 w){ float a=azOf(w)/45.; return abs(a-floor(a+.5))*45.*(PI/180.)*length(w); }
vec3 seamTint(vec2 w){ float k=floor(azOf(w)/45.+.5); return mix(vec3(1.,.72,.36), vec3(.62,.82,1.), k>=5.&&k<=7.?1.:0.); }
`;

export const SHADOW = `
uniform sampler2D uShadowA, uShadowB, uHeroMap;
uniform mat4 uShadowMA, uShadowMB;
uniform vec4 uHero; uniform vec3 uHeroC; uniform float uHeroOn;
float shTap(sampler2D m, vec3 p, float bias, float rad){
  vec2 tx=1./vec2(textureSize(m,0)); float s=0.;
  float a=hash13(vec3(gl_FragCoord.xy,uT*60.))*TAU; mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
  const vec2 k[6]=vec2[6](vec2(.2,.1),vec2(-.65,.3),vec2(.55,-.55),vec2(-.15,-.85),vec2(.8,.45),vec2(-.4,.9));
  for(int i=0;i<6;i++) s+=step(textureLod(m,p.xy+R*k[i]*tx*rad,0.).r-bias,p.z);
  return s/6.;
}
bool inMap(vec3 p){ return all(greaterThan(p.xy,vec2(.004)))&&all(lessThan(p.xy,vec2(.996)))&&p.z>0.&&p.z<1.; }
float sunShadow(vec3 w, float bias){
  vec4 a=uShadowMA*vec4(w,1.); vec3 pa=vec3(a.xy*.5+.5,a.z);
  vec4 b=uShadowMB*vec4(w,1.); vec3 pb=vec3(b.xy*.5+.5,b.z);
  if(inMap(pa)){
    float s=shTap(uShadowA,pa,bias*.00022,2.4), e=smoothstep(.40,.494,max(abs(pa.x-.5),abs(pa.y-.5)));
    return e<=0.||!inMap(pb)? s : mix(s,shTap(uShadowB,pb,bias*.0006,1.6),e);
  }
  return inMap(pb)? shTap(uShadowB,pb,bias*.0006,1.6) : 1.;
}
float sunTap(vec3 w){
  vec4 a=uShadowMA*vec4(w,1.); vec3 p=vec3(a.xy*.5+.5,a.z);
  if(inMap(p)) return step(textureLod(uShadowA,p.xy,0.).r-.0001,p.z);
  a=uShadowMB*vec4(w,1.); p=vec3(a.xy*.5+.5,a.z);
  return inMap(p)? step(textureLod(uShadowB,p.xy,0.).r-.0003,p.z) : 1.;
}
// the fire's six faces lie side by side in one map holding distance
float heroDist(vec3 d){
  vec3 a=abs(d); vec2 uv; float f;
  if(a.x>=a.y&&a.x>=a.z){ f=d.x>0.?0.:1.; uv=d.yz/a.x; } else if(a.y>=a.z){ f=d.y>0.?2.:3.; uv=d.xz/a.y; } else { f=d.z>0.?4.:5.; uv=d.xy/a.z; }
  vec2 c=vec2(mod(f,3.),floor(f/3.));
  return textureLod(uHeroMap,(c+clamp(uv*.5+.5,.002,.998))/vec2(3.,2.),0.).r;
}
float heroShadow(vec3 w, vec3 n){
  vec3 d=w+n*.03-uHero.xyz; float l=length(d), s=0.; 
  vec3 t1=normalize(cross(d,vec3(.31,.9,.17))), t2=normalize(cross(d,t1));
  float a=hash13(vec3(gl_FragCoord.yx,uT*60.))*TAU;
  for(int i=0;i<5;i++){ float an=a+float(i)*2.4, r=sqrt((float(i)+.5)/5.)*(.055+.012*l); s+=step(l-.06-.01*l, heroDist(d+(t1*cos(an)+t2*sin(an))*r)); }
  return s/5.;
}
`;

export const LIGHT = `
uniform vec4 uPL[${NL}]; uniform vec3 uPC[${NL}]; uniform int uPN;
uniform sampler2D uRefl; uniform mat4 uReflM; uniform float uMirror;
struct Surf{ vec3 alb, n, emi; float ro, me, tr, ao, sb; };
float ggx(float nh, float nv, float nl, float a){ float a2=a*a, d=nh*nh*(a2-1.)+1.; float k=a*.5; return a2/(PI*d*d)*.25/((nv*(1.-k)+k)*(nl*(1.-k)+k)); }
vec3 lampOn(Surf s, vec3 V, vec3 L, vec3 F0, vec3 dif){ // one lamp of unit radiance
  float nl=dot(s.n,L), w=s.tr*.45, d=clamp((nl+w)/(1.+w),0.,1.); vec3 H=normalize(V+L);
  vec3 c=dif*d;
  if(nl>0.) c+=min(ggx(max(dot(s.n,H),0.),max(dot(s.n,V),.08),nl,max(s.ro*s.ro,.012))*nl,12.)*(F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.));
  return c;
}
vec4 shade(Surf s, vec3 w){
  vec3 V=uCam-w; float dist=length(V); V/=max(dist,1e-4);
  vec3 F0=mix(vec3(.04),s.alb,s.me), dif=s.alb*(1.-s.me)*(1./1.);
  vec3 sunC=ageRow(0.,w.xz).rgb*uSunK, sky=ageRow(1.,w.xz).rgb, gnd=ageRow(2.,w.xz).rgb;
  vec3 col=vec3(0.);
  float nl=dot(s.n,uSun);
  float sh=1.;
  if(nl>-.45*s.tr-.02||s.tr>.3) sh=sunShadow(w+s.n*(.04+.0006*dist)+uSun*.02, 1.+s.sb)*needleShadow(w);
  if(uSun.y<.02) sh*=smoothstep(-.06,.02,uSun.y);
  col+=sunC*sh*lampOn(s,V,uSun,F0,dif*mix(1.,.6+.4*s.ao,s.tr));
  if(s.tr>0.){ float b=pow(max(dot(-V,uSun),0.),3.5); col+=dif*vec3(1.35,1.4,.6)*sunC*sh*(b*1.5+.16*max(-nl,0.))*s.tr*s.ao; }
  // sky, ground, and what the sun throws back off the ground
  vec3 amb=dif*(mix(gnd,sky,s.n.y*.5+.5)*1.15+gnd*sunC*.05*(1.-s.n.y*.5))*s.ao;
  vec3 R=reflect(-V,s.n); float nv=max(dot(s.n,V),0.);
  vec3 Fr=F0+(max(vec3(1.-s.ro),F0)-F0)*pow(1.-nv,5.);
  amb+=skySoft(R,w)*Fr*(1.-.65*s.ro)*s.ao*mix(1.,.6,s.tr);
  for(int i=0;i<uPN;i++){ vec3 L=uPL[i].xyz-w; float d2=dot(L,L), r=uPL[i].w; if(d2>r*r) continue; float d=sqrt(d2), k=1.-d2/(r*r); col+=uPC[i]*k*k/(1.+d2)*lampOn(s,V,L/d,F0,dif); }
  if(uHeroOn>0.){ vec3 L=uHero.xyz-w; float d2=dot(L,L), r=uHero.w; if(d2<r*r){ float d=sqrt(d2), k=1.-d2/(r*r); col+=uHeroC*uHeroOn*k*k/(.5+d2)*heroShadow(w,s.n)*lampOn(s,V,L/d,F0,dif); } }
  float sd=seamDist(w.xz);
  if(sd<60.) col+=dif*seamTint(w.xz)*uSeam*(exp(-sd/5.)*1.2+exp(-sd/18.)*.18)*exp(-max(w.y,0.)/30.)*(.75-.25*s.n.y);
  float al=dot(amb,vec3(.33)), tl=dot(col,vec3(.33))+al;
  col+=amb+s.emi;
  // seen in the mirror there is no air pass, so the haze is laid on here
  if(uMirror>.5){ vec4 f=ageRow(4.,w.xz); float T=exp(-dist*f.x*1.3); col=mix(ageRow(3.,w.xz).rgb+ageRow(5.,w.xz).rgb*.3,col,T); }
  if(!(col.r+col.g+col.b<1e5)) col=vec3(0.);
  return vec4(col, tl>0.? clamp(al/tl,0.,1.) : 0.);
}
`;
const MATS = `uniform mat4 modelMatrix, viewMatrix, projectionMatrix;\n`;
/** a lit surface. vert must fill w (world place) and n (world normal); surf fills s. Both see every shared uniform. */
export function litMat({ decl = '', vdecl = '', vert, fdecl = '', fmain = '', surf, cut = '', uniforms = {}, defines = {}, side = THREE.FrontSide, shadow = true, ...opts }) {
  const u = U(uniforms);
  const VS = PRE + MATS + COMMON + `out vec3 vW, vN;\n` + decl.replace(/#@/g, 'flat out').replace(/@/g, 'out') + vdecl + `\nvoid main(){ vec3 w=vec3(0.), n=vec3(0.,1.,0.);\n${vert}\n vW=w; vN=n; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
  const head = COMMON + `in vec3 vW, vN;\n` + decl.replace(/#@/g, 'flat in').replace(/@/g, 'in') + `uniform float uMirrorCut;\n` + fdecl;
  const FS = PRE + head + SHADOW + LIGHT + fmain + `layout(location=0) out vec4 O;
    void main(){ if(uMirror>.5 && vW.y<.03) discard;
      Surf s; s.alb=vec3(.5); s.n=normalize(vN); s.emi=vec3(0.); s.ro=.8; s.me=0.; s.tr=0.; s.ao=1.; s.sb=0.; if(!gl_FrontFacing && DOUBLE>0 && dot(s.n,uCam-vW)<0.) s.n=-s.n;
      ${cut}
      ${surf}
      O=shade(s,vW); }`;
  const D = { DOUBLE: side === THREE.DoubleSide ? 1 : 0, ...defines };
  const main = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: VS, fragmentShader: FS, side, defines: D, ...opts });
  if (shadow) {
    const SH = PRE + head + `layout(location=0) out vec4 O; uniform float uHeroPass; uniform vec4 uHero;
      void main(){ ${cut}\n O=vec4(uHeroPass>.5?length(vW-uHero.xyz):1.); }`;
    main.userData.shadow = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: Object.assign(u, { uHeroPass }), vertexShader: VS, fragmentShader: SH, side: THREE.DoubleSide, defines: D });
  }
  return main;
}
export const uHeroPass = { value: 0 };
export function litMesh(geo, material) {
  const m = new THREE.Mesh(geo, material); m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.shadow = material.userData.shadow ?? null; return m;
}
/** triplanar bits used by many surfaces */
export const TRI = `
vec4 tri(vec3 p, vec3 n){ vec3 a=pow(abs(n),vec3(4.)); a/=a.x+a.y+a.z; return texture(uN2,p.zy)*a.x+texture(uN2,p.xz)*a.y+texture(uN2,p.xy)*a.z; }
vec3 triBump(vec3 p, vec3 n, float sc, float k){ // push the normal by the noise's slope
  float e=.35/sc*.02; vec3 q=p*sc; float h=tri(q,n).g; vec3 dx=dFdx(p), dy=dFdy(p); float hx=dFdx(h), hy=dFdy(h);
  vec3 r1=cross(dy,n), r2=cross(n,dx); float det=dot(dx,r1); vec3 g=sign(det)*(hx*r1+hy*r2); return normalize(abs(det)*n-k*g); }
vec3 bumpH(vec3 p, vec3 n, float h){ vec3 dx=dFdx(p), dy=dFdy(p); vec3 r1=cross(dy,n), r2=cross(n,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); vec3 q=abs(det)*n-g; return dot(q,q)>0.?normalize(q):n; }
`;
