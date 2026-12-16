// the air between: fog lying in each slice, the thin dome over it, shafts of sun, halos round lamps, the curtains over the cracks; then the picture is put together
import * as THREE from 'three';
import { Pass, rt } from './lib.js';
import { G, COMMON, SHADOW, NL } from './common.js';
import { SKY } from './sky.js';

const AIR = `${COMMON}${SHADOW}
uniform sampler2D tDepth; uniform mat4 uInvVP; uniform float uSeed;
uniform vec4 uPL[${NL}]; uniform vec3 uPC[${NL}]; uniform int uPN;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float hg(float mu,float g){ return (1.-g*g)/pow(1.+g*g-2.*g*mu,1.5); }
// light a lamp pours into the fog along the ray
float lampFog(vec3 rd, vec3 L, float t1){ vec3 q=uCam-L; float b=dot(rd,q), c=dot(q,q), h=sqrt(max(c-b*b,.04)); return (atan((t1+b)/h)-atan(b/h))/h; }
void main(){
  vec2 ndc=vUv*2.-1.; float depth=textureLod(tDepth,vUv,0.).r;
  vec4 pn=uInvVP*vec4(ndc,1.,1.); vec3 rd=normalize(pn.xyz/pn.w-uCam);
  float tHit=1e6; if(depth>0.){ vec4 w=uInvVP*vec4(ndc,depth,1.); tHit=length(w.xyz/w.w-uCam); }
  float RA=RD+70., YT=640., YB=-150.;
  float a=dot(rd.xz,rd.xz), b=dot(uCam.xz,rd.xz), c=dot(uCam.xz,uCam.xz)-RA*RA, h=b*b-a*c;
  vec3 L=vec3(0.); float T=1.;
  if(h>0.){
    h=sqrt(h); float t0=max((-b-h)/a,0.), t1=min((-b+h)/a,tHit);
    float y0=(YB-uCam.y)/rd.y, y1=(YT-uCam.y)/rd.y; t0=max(t0,min(y0,y1)); t1=min(t1,max(y0,y1));
    if(t1>t0){
      const int N=60; float len=t1-t0, pw=mix(2.,1.,uSpace), jit=fract(ign(gl_FragCoord.xy)+uSeed*.61803);
      float mu=dot(rd,uSun), pF=.62*hg(mu,.76)*.22, pI=.38*hg(mu,.2), ph=pF+pI;
      for(int i=0;i<N;i++){
        float u=(float(i)+jit)/float(N), t=t0+len*pow(u,pw), ds=len*pw*pow(max(u,.004),pw-1.)/float(N);
        vec3 p=uCam+rd*t; float r=length(p.xz);
        vec4 f=ageRow(4.,p.xz), dm=ageRow(5.,p.xz); vec3 fc=ageRow(3.,p.xz).rgb, sc=ageRow(0.,p.xz).rgb*uSunK;
        float rim=smoothstep(RA,RA-85.,r), y=p.y, under=smoothstep(YB,-30.,y);
        float n=textureLod(uN3,p/vec3(210.,90.,210.)+vec3(uT*.006,0.,uT*.004),0.).r, m=t<260.?textureLod(uN3,p/vec3(46.,20.,46.)+vec3(uT*.02,-uT*.004,0.),0.).r:.5;
        float g=y<0.?1.:exp(-y/f.y); 
        float lo=f.x*g*(.25+1.5*n*mix(1.,m*2.,.6))*(1.-.45*uSpace), hi=dm.a*exp(-max(y,0.)/230.)*smoothstep(1.,.52,length(vec2(r/RA,max(y,0.)/YT)))*(1.-.35*uSpace);
        // mist sleeping on the river and in the hollows at dawn
        float az=azOf(p.xz), wl=max(smoothstep(43.,36.,az)*step(az,180.),smoothstep(336.,354.,az));
        if(wl>0.&&y<26.){ float rv=length(p.xz)-RP; lo+=wl*.020*exp(-max(y,0.)/4.5)*exp(-rv*rv/2600.)*smoothstep(.38,.75,textureLod(uN3,p/vec3(38.,16.,38.)+vec3(uT*.014,-uT*.01,uT*.02),0.).r); }
        float cl=0.; if(uSpace>.02&&y>55.&&y<230.){ float cv=ageRow(6.,p.xz).x*(1.-f.w); vec3 cq=p+vec3(uT*2.,0.,uT*1.4); float q=textureLod(uN3,cq/vec3(390.,260.,390.),0.).r*.62+textureLod(uN3,cq/vec3(120.,90.,120.),0.).r*.38; cl=smoothstep(.63-.10*cv,.80-.08*cv,q)*exp(-(y-132.)*(y-132.)/1300.)*smoothstep(RA-60.,RA-190.,r)*smoothstep(110.,230.,r)*.034*uSpace; }
        float sig=(lo+hi)*rim*under+cl; if(sig<1e-7) continue;
        float vis=needleShadow(p)*(uSpace<.5||r<RD? sunTap(p):1.);
        vec3 ray=mix(vec3(.15,.52,1.45),vec3(1.),smoothstep(.0012,.0015,dm.a)); vec3 S=((lo*(fc+sc*ph*f.z*vis*.40)+hi*(dm.rgb+sc*(pF+pI*ray)*.17*vis))*rim*under+cl*(sc*(.17+pF*.55)*vis+ageRow(1.,p.xz).rgb*.9))/sig;
        float sd=seamDist(p.xz); S+=seamTint(p.xz)*uSeam*(1.6*exp(-sd/3.5)+.26*exp(-sd/16.))*exp(-max(y,0.)/34.);
        if(uPow>0.&&f.w>.01) S+=vec3(.16,.075,.095)*f.w*uPow*exp(-max(y,0.)/34.);
        float e=exp(-sig*ds); L+=T*(1.-e)*S; T*=e; if(T<.01) break;
      }
    }
  }
  vec4 f0=ageRow(4.,uCam.xz);
  if(uSpace<.5){ float th=min(tHit,400.);
    for(int i=0;i<uPN;i++) if(uPL[i].w>0.) L+=uPC[i]*f0.x*.11*lampFog(rd,uPL[i].xyz,th)*smoothstep(uPL[i].w*2.5,0.,length(uPL[i].xyz-uCam));
    if(uHeroOn>0.) L+=uHeroC*uHeroOn*.00052*lampFog(rd,uHero.xyz,th); }
  O=vec4(L,T);
}`;

const COMP = `${COMMON}${SKY}
uniform sampler2D tColor, tDepth, tAir; uniform mat4 uInvVP, uVP; uniform float uPix, uSeed, uAO; uniform vec3 uSunTint; uniform vec2 uProj;
float linZ(float d){ return uProj.x/max(d,1e-9); } // reversed, far at infinity-ish: z = near/d
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 wpos(vec2 uv,float d){ vec4 w=uInvVP*vec4(uv*2.-1.,d,1.); return w.xyz/w.w; }
// the curtains: eight sheets of light standing in the cracks
vec3 veils(vec3 rd, float tHit){
  vec3 S=vec3(0.);
  for(int k=0;k<4;k++){ float a=float(k)*PI*.25; vec2 n=vec2(-sin(a),cos(a)), e=vec2(cos(a),sin(a)); float dn=dot(rd.xz,n), t=-dot(uCam.xz,n)/dn;
    if(t<0.||t>tHit) continue; vec3 p=uCam+rd*t; float s=dot(p.xz,e), r=abs(s); if(r>RD+10.||r<60.||p.y<-60.) continue;
    float q=s>0.?float(k):float(k)+4.; vec3 tc=(q>=5.&&q<=7.)?vec3(.50,.74,1.):vec3(1.,.66,.30);
    float y=max(p.y,0.), w=n2(vec2(s*.0031+q*.37,uT*.012)).r, rays=pow(n2(vec2(s*.011+n2(vec2(s*.002,y*.002-uT*.02)).r*.12+q*.13,y*.00035-uT*.010)).r,3.)*5.5;
    float hgt=mix(16.,95.,w*w*1.6), I=(.10+rays*.6)*exp(-y/hgt)+1.4*exp(-y/3.);
    I*=smoothstep(RD+10.,RD-60.,r)*smoothstep(60.,130.,r)*smoothstep(0.,14.,t)/(.28+abs(dn));
    S+=tc*I*.26*mix(1.,.85,uSpace)*exp(-t*mix(.0016,.0001,uSpace)); }
  return S*uSeam; }
// weather far above, combed by the wind, lit by whatever sun the age has
float cd(vec2 p, float st){ vec2 w=vec2(uFilm*.0042,uFilm*.0017), s=mix(p,vec2(dot(p,vec2(.8,.6))*.22,dot(p,vec2(-.6,.8))*1.25),st); float a=n2(s*.050+w).r, b=n2(s*.15+w*1.9+a*.22).r, e=n2(s*.44+w*3.+b*.12).r, g=n2(s*1.3+w*5.).r; return a*.50+b*.28+e*.15+g*.07; }
vec4 clouds(vec3 d){ if(d.y<.012||uSpace>.6) return vec4(0.); vec4 c=ageRow(6.,uCam.xz); vec3 sun=ageRow(0.,uCam.xz).rgb*uSunK, sky=ageRow(1.,uCam.xz).rgb, fg=ageRow(3.,uCam.xz).rgb; vec2 q=d.xz/(d.y+.11), sq=uSun.xz/(max(uSun.y,.05)+.11), to=sq-q; to*=.42/(length(to)+.3);
  float k=.60-.17*c.x, a=smoothstep(k,k+.17,cd(q,c.y)); if(a<.003) return vec4(0.); float o=smoothstep(k,k+.22,cd(q+to,c.y))+.7*smoothstep(k,k+.22,cd(q+to*2.2,c.y)), sh=exp(-o*1.25), mu=max(dot(d,uSun),0.);
  vec3 L=sun*(.030+.135*sh+(.34*pow(mu,9.)+.9*pow(mu,70.))*(1.-.72*a)*(.35+.65*sh))+sky*.42+fg*.35; return vec4(L,1.)*a*.86*smoothstep(.012,.15,d.y)*(1.-uSpace); }
void main(){
  float depth=textureLod(tDepth,vUv,0.).r; vec3 rd=normalize(wpos(vUv,1.)-uCam), col; float tHit=1e6;
  vec2 hs=vec2(textureSize(tAir,0)), p=vUv*hs-.5, f=fract(p), i=floor(p); vec4 acc=vec4(0.); float ws=0.;
  for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec2 uv=(i+vec2(x,y)+.5)/hs; float z=textureLod(tDepth,uv,0.).r, w=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y), rel=abs(z-depth)/max(max(z,depth),1e-9); w*=1./(1.+rel*rel*60.)+1e-4; acc+=textureLod(tAir,uv,0.)*w; ws+=w; }
  acc/=ws;
  vec4 cw=vec4(0.); if(depth<=0.){ col=spaceSky(rd,uPix)*mix(1.,.72,uSpace)*exp(-dot(acc.rgb,vec3(3.6))*(1.-.7*uSpace)); cw=clouds(rd); col+=sunDisc(rd,uSunTint)*(1.-.75*cw.a); }
  else {
    vec4 c=textureLod(tColor,vUv,0.); col=c.rgb; vec3 P=wpos(vUv,depth); tHit=length(P-uCam);
    if(uAO>0.&&c.a>.02){ // corners and undersides lose their sky light
      vec2 px=1./vec2(textureSize(tDepth,0)); vec3 dx=dFdx(P), dy=dFdy(P);
      float dl=textureLod(tDepth,vUv-vec2(px.x,0.),0.).r, dr=textureLod(tDepth,vUv+vec2(px.x,0.),0.).r, dd=textureLod(tDepth,vUv-vec2(0.,px.y),0.).r, du=textureLod(tDepth,vUv+vec2(0.,px.y),0.).r;
      vec3 ax=abs(dl-depth)<abs(dr-depth)? P-wpos(vUv-vec2(px.x,0.),dl) : wpos(vUv+vec2(px.x,0.),dr)-P;
      vec3 ay=abs(dd-depth)<abs(du-depth)? P-wpos(vUv-vec2(0.,px.y),dd) : wpos(vUv+vec2(0.,px.y),du)-P;
      vec3 N=normalize(cross(ax,ay)); if(dot(N,rd)>0.) N=-N;
      float R=clamp(tHit*.05,.35,9.), o=0., an=fract(ign(gl_FragCoord.xy)+uSeed*.61803)*TAU, rp=R/(tHit*uPix);
      for(int k=0;k<12;k++){ float fk=(float(k)+.5+fract(uSeed*.37)*.5)/12.; float ang=an+float(k)*2.39996; vec2 q=vUv+vec2(cos(ang),sin(ang))*px*max(rp*fk*fk,1.5*float(k+1)*.4);
        float z=textureLod(tDepth,q,0.).r; if(z<=0.) continue; vec3 D=wpos(q,z)-P; float l=length(D)+1e-4; o+=max(dot(D,N)/l-.10,0.)*smoothstep(R*1.6,R*.2,l); }
      float ao=clamp(1.-o/12.*2.9,0.,1.); col*=mix(1.,ao,c.a*uAO); }
  }
  col=col*acc.a+acc.rgb; col=col*(1.-cw.a)+cw.rgb; col+=veils(rd,tHit);
  if(!(col.r+col.g+col.b<1e6)) col=vec3(0.);
  O=vec4(max(col,0.),1.);
}`;

export function makeAir(W, H) {
  const rtAir = rt(W >> 1, H >> 1);
  const air = new Pass(AIR, Object.assign({ tDepth: { value: null }, uInvVP: { value: new THREE.Matrix4() }, uSeed: { value: 0 } }, G));
  const comp = new Pass(COMP, Object.assign({ tColor: { value: null }, tDepth: { value: null }, tAir: { value: rtAir.texture }, uInvVP: air.uniforms.uInvVP, uVP: { value: new THREE.Matrix4() }, uPix: { value: .001 }, uSeed: air.uniforms.uSeed, uAO: { value: 1 }, uSunTint: { value: new THREE.Vector3(1, .8, .6) }, uMoon: { value: 0 }, uProj: { value: new THREE.Vector2(1, 1) } }, G));
  return { comp: comp.uniforms,
    render(renderer, solid, out, invVP, pix, seed) {
      air.uniforms.tDepth.value = comp.uniforms.tDepth.value = solid.depthTexture; air.uniforms.uInvVP.value.copy(invVP); air.uniforms.uSeed.value = seed; air.render(renderer, rtAir);
      comp.uniforms.tColor.value = solid.texture; comp.uniforms.uPix.value = pix; comp.render(renderer, out);
    } };
}
