// a kit for building things, and the one shader that knows what they are made of
import * as THREE from 'three';
import { V, rng, clamp, DEG } from './lib.js';
import { litMat, litMesh, TRI } from './common.js';
import { R_PATH } from './ages.js';

export const M = { brick: 0, stone: 1, wood: 2, thatch: 3, iron: 4, glass: 5, concrete: 6, ceramic: 7, mono: 8, glow: 9, rust: 10, mega: 11, plaster: 12, slate: 13, works: 14, paint: 15, rubber: 16, brass: 17, block: 18, ruin: 19, hide: 20, bone: 21, molten: 22, sign: 23, earth: 24, bark: 25, cloth: 26, ship: 27, tgrey: 28, shop: 29 };

const SURF = `
${TRI}
float aaS(float a, float b, float x){ return smoothstep(a,b,x); }
float gridL(float x, float w, float f){ float d=abs(fract(x)-.5); return smoothstep(.5-w-f,.5-w*.5,d); }
// a room behind each pane: the ray runs on to the back wall, floor, ceiling or sides
vec3 room(vec2 cell, vec2 q, vec3 rd, vec3 sz, float seed, out float lum){
  vec3 p=vec3((q.x-.5)*sz.x,(q.y-.5)*sz.y,0.), d=rd; vec3 t=(sign(d)*vec3(sz.xy*.5,0.)-p)/d; t.z=sz.z/max(d.z,1e-3); if(d.x==0.)t.x=1e3; if(d.y==0.)t.y=1e3;
  float tm=min(min(abs(t.x),abs(t.y)),t.z); vec3 h=p+d*tm; vec3 r=hash33(vec3(cell,seed)); vec3 c;
  if(tm==t.z){ c=vec3(.55,.5,.44)*(.7+.3*r.y); float s=step(abs(h.x-(r.x-.5)*sz.x*.6),.28)*step(h.y,-sz.y*.5+1.75)*step(.62,r.z); s=max(s,step(length(h.xy-vec2((r.x-.5)*sz.x*.6,-sz.y*.5+1.85)),.15)*step(.62,r.z)); c*=1.-.9*s; c*=1.-.5*step(abs(h.x+.8),.7)*step(h.y,-.2)*step(r.x,.5); }
  else if(tm==abs(t.y)) c=h.y>0.?vec3(.95,.92,.85)*(1.+1.6*step(abs(h.x),.35)):vec3(.22,.18,.15); else c=vec3(.42,.38,.34);
  lum=1.-h.z/sz.z*.45; return c*lum; }
uniform float uSync, uRuinT;
void matter(inout Surf s, vec3 w, vec3 lp, vec2 uv, vec4 a, vec4 tone){
  int id=int(a.x+.5); float sd=a.y, dist=length(uCam-w), near=smoothstep(130.,20.,dist); vec3 n0=s.n; vec2 fw=fwidth(uv)+1e-5; float ff=max(fw.x,fw.y);
  vec4 g=tri(lp/3.1+sd,n0), b=tri(lp/.83+sd,n0), c=tri(lp/17.+sd,n0); float h=0.;
  if(id==${M.brick}||id==${M.works}){
    vec2 q=uv/vec2(.46,.15); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q), i=floor(q); float m=max(smoothstep(.06+ff*3.,.02,min(f.x,1.-f.x)*.9),smoothstep(.16+ff*6.,.06,min(f.y,1.-f.y))); float k=smoothstep(.12,.02,ff);
    vec3 r=hash33(vec3(i,sd)); vec3 bc=mix(vec3(.20,.075,.040),vec3(.30,.13,.070),r.x)*(.65+.5*r.y); s.alb=mix(vec3(.195,.083,.047),mix(bc,vec3(.19,.17,.145),m),k)*(.55+.75*g.r); h=(1.-m)*.012*k+b.g*.004;
    float soot=smoothstep(.35,.8,c.r*.6+g.r*.4); s.alb*=mix(1.,.30,soot*(id==${M.works}?.9:.5)); s.ro=.9;
    if(id==${M.works}){ // tall arched windows lit from within by fire
      vec2 p=vec2(mod(uv.x,4.6)-2.3,mod(uv.y,7.6)-1.5); vec2 cell=floor(vec2(uv.x/4.6,uv.y/7.6)); float in_=step(abs(p.x),1.15)*step(0.,p.y)*step(p.y,3.4), ar=step(length(vec2(p.x,p.y-3.4)),1.15); float o=max(in_,ar*step(3.4,p.y));
      float fr=max(gridL(p.x/.77+.5,.07,fw.x),gridL(p.y/.8,.07,fw.y)); float rim=0.; if(o<.5){ float e=max(step(abs(p.x),1.45)*step(-.3,p.y)*step(p.y,3.4),step(length(vec2(p.x,p.y-3.4)),1.45)*step(3.4,p.y)); s.alb=mix(s.alb,vec3(.22,.17,.13)*(.5+g.r),e*.7); h+=e*.05; }
      else { float l=hash13(vec3(cell,sd)); float fl=.75+.25*sin(uT*(6.+l*9.)+l*40.); vec3 e=vec3(1.,.40,.10)*(l>.30?1.:.06)*(.5+.9*l)*fl*(.45+.9*smoothstep(4.4,0.,p.y))*.95*(.35+1.1*b.r*g.r*1.6); s.emi=e*(1.-fr); s.alb=vec3(.012); s.ro=mix(.2,.7,fr); h=-.02; } }
  } else if(id==${M.stone}){
    vec2 q=uv/vec2(.95,.46); q.x+=.5*mod(floor(q.y),2.)+.3*hash11(floor(q.y)+sd); vec2 f=fract(q), i=floor(q); float m=max(smoothstep(.035+ff,.01,min(f.x,1.-f.x)),smoothstep(.07+ff*2.,.02,min(f.y,1.-f.y)))*smoothstep(.3,.06,ff); vec3 r=hash33(vec3(i,sd));
    s.alb=mix(vec3(.23,.205,.165),vec3(.37,.33,.265),r.x*.6+g.r*.5)*(.65+.5*b.r)*(1.-.5*m); s.alb=mix(s.alb,vec3(.085,.095,.042),smoothstep(.52,.75,c.r+g.r*.25)*.65); h=(1.-m)*.025+g.g*.03+r.y*.01; s.ro=.92;
  } else if(id==${M.mega}){ s.alb=mix(vec3(.145,.135,.12),vec3(.33,.31,.27),g.g)*(.6+.6*b.r); s.alb=mix(s.alb,vec3(.30,.26,.10),smoothstep(.60,.72,b.a*.5+c.r*.6)*.6); s.alb=mix(s.alb,vec3(.06,.075,.030),smoothstep(.5,.75,c.g)*.5); h=g.g*.16+b.g*.03+c.r*.2; s.ro=.95;
  } else if(id==${M.wood}||id==${M.bark}){ vec2 q=vec2(uv.x/.24,uv.y/3.4); float i=floor(q.x); float gr=n2(vec2(uv.x*1.7+i*.37,uv.y*.11+i*.71+sd)).r, e=smoothstep(.08,.02,min(fract(q.x),1.-fract(q.x)))*smoothstep(.1,.02,ff); s.alb=mix(vec3(.085,.052,.028),vec3(.24,.155,.085),gr*.7+.4*hash11(i+sd*7.))*(1.-.6*e); if(id==${M.bark}) s.alb=mix(vec3(.05,.035,.025),vec3(.16,.115,.08),n2(vec2(uv.x*.9+sd,uv.y*.12)).g); h=gr*.02-e*.02; s.ro=.85;
  } else if(id==${M.thatch}){ float st=n2(vec2(uv.x*1.9+sd,uv.y*.12)).r*.6+n2(vec2(uv.x*6.,uv.y*.35+sd)).r*.5, lay=fract(uv.y/.8+.12*n2(vec2(uv.x*.3,sd)).r); s.alb=mix(vec3(.13,.095,.045),vec3(.30,.235,.140),st)*(.55+.5*lay)*(.7+.5*c.r); h=st*.05+lay*.06; s.ro=1.; s.tr=.12;
  } else if(id==${M.iron}){ float ru=smoothstep(.45,.75,g.r*.55+c.r*.5); s.alb=mix(vec3(.060,.060,.064),vec3(.125,.058,.026)*(.6+b.r),ru); s.me=mix(.85,.1,ru); s.ro=mix(.42,.85,ru)+.1*(b.r-.5); h=b.r*.004; 
    if(tone.w>.5){ vec2 q=abs(fract(uv/.42)-.5); h+=.012*smoothstep(.07,.05,length(q-vec2(.40,.40)))*near; }
  } else if(id==${M.brass}){ s.alb=mix(vec3(.50,.50,.52),vec3(.86,.62,.28),step(.5,sd)); s.me=1.; s.ro=.20+.25*g.r; s.alb*=.7+.4*b.r;
  } else if(id==${M.rust}){ s.alb=mix(vec3(.045,.022,.013),vec3(.165,.072,.032),g.r*.7+b.r*.4); float p=smoothstep(.56,.66,c.r*.6+g.g*.4); s.alb=mix(s.alb,tone.rgb*.6,p); s.alb=mix(s.alb,vec3(.045,.075,.018),smoothstep(.2,.8,n0.y)*smoothstep(.35,.7,g.r)*uGrow*tone.w); s.ro=.95; s.me=.1; h=g.g*.02+b.g*.006;
  } else if(id==${M.concrete}){ s.alb=mix(vec3(.19,.185,.175),vec3(.31,.30,.28),g.r)*(.8+.3*b.r); float st=n2(vec2(uv.x*.16+sd,uv.y*.012)).r; s.alb*=.5+.8*st; s.ro=.9; h=b.g*.006;
  } else if(id==${M.plaster}){ vec2 q=vec2(mod(uv.x,2.4)-1.2,mod(uv.y,2.6)-1.3); float t=max(max(step(1.08,abs(q.x)),step(1.17,abs(q.y))),step(abs(q.x*.9+q.y*(mod(floor(uv.x/2.4),2.)<.5?1.:-1.)),.11)); s.alb=mix(vec3(.52,.45,.34)*(.7+.4*g.r),vec3(.07,.045,.028),t); vec2 wn=vec2(mod(uv.x+1.2,4.8)-2.4,mod(uv.y,2.6)-1.35); float o=step(abs(wn.x),.42)*step(abs(wn.y),.5); s.alb=mix(s.alb,vec3(.02),o); s.emi=vec3(1.,.5,.15)*o*.35*step(.5,hash12(floor(uv/vec2(4.8,2.6))+sd)); h=t*.03-o*.04; s.ro=.9;
  } else if(id==${M.slate}){ vec2 q=uv/vec2(.34,.30); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q); vec3 r=hash33(vec3(floor(q),sd)); s.alb=mix(vec3(.070,.066,.068),vec3(.15,.125,.11),r.x)*(.5+.5*smoothstep(0.,.3,f.y))*(.7+.5*c.r); h=f.y*.02*near; s.ro=.7;
  } else if(id==${M.glass}||id==${M.block}){
    bool gl=id==${M.glass}; vec3 r0=hash33(vec3(sd,sd*3.,1.)); float fh=gl?3.7:3.5, bw=gl?(r0.x<.5?1.8:3.0):2.7; vec2 q=uv/vec2(bw,fh), i=floor(q), f=fract(q); bool roof=n0.y>.7;
    vec3 T=normalize(cross(vec3(0.,1.,0.),n0)), V=normalize(uCam-w); vec3 rd=vec3(dot(-V,T),-V.y,-dot(-V,n0));
    vec2 mg=gl?vec2(.035,.10):vec2(.24,.22); float o=step(mg.x,f.x)*step(f.x,1.-mg.x)*step(mg.y,f.y)*step(f.y,1.-mg.y*.6); float lod=smoothstep(.55,.16,ff);
    vec3 rr=hash33(vec3(i,sd*91.)); float office=hash12(vec2(i.y,sd*13.)); float on=step(gl?.80-.45*step(.80,office):.70,rr.x); 
    vec3 warm=mix(vec3(1.,.62,.28),vec3(1.,.84,.62),rr.y), cold=vec3(.66,.85,1.); warm=mix(warm,mix(vec3(.3,.75,1.),vec3(1.,.3,.65),step(.5,rr.z)),step(.955,rr.y));
    // the moment when every window in the city falls into step
    float wv=smoothstep(0.,1.,(uSync*46.-abs(azOf(w.xz)-269.))*.5); float beat=step(.5,fract(uv.y*.0+i.y*.5+i.x*.5)); on=mix(on,1.,wv); vec3 lc=mix(warm,cold*1.15,wv); float li=mix(.16+1.35*rr.z*rr.z*rr.z,.80,wv)*mix(mix(1.,.30,step(.25+.75*rr.y,f.y)*step(.35,rr.z)),1.,wv);
    float lum; vec3 rm=room(i,vec2((f.x-mg.x)/(1.-2.*mg.x),f.y),rd,vec3(bw,fh,4.5),sd,lum); vec3 avg=vec3(.40,.37,.33); vec3 e=lc*mix(avg,rm,lod*smoothstep(160.,50.,dist))*on*li*.95;
    s.emi=(lod>.0?mix(vec3(.62)*e,e*o,lod):e*.62)*uPow*(roof?0.:1.); vec3 wall=gl?mix(vec3(.035,.04,.05),vec3(.10,.10,.11),r0.y):mix(vec3(.16,.10,.075),vec3(.23,.21,.18),r0.z)*(.6+.6*g.r);
    s.emi+=wall*(1.-o*lod)*mix(vec3(1.,.56,.48)*.55,vec3(.34,.52,.80)*.40,wv)*exp(-max(w.y,0.)/17.)*uPow*(roof?0.:1.); s.alb=mix(wall,vec3(.010,.012,.016),o*(roof?0.:1.)); s.ro=mix(.6,.06,o*(roof?0.:1.)); if(roof){ s.alb=vec3(.06)*(.6+g.r); s.ro=.9; s.emi=vec3(0.); } h=o>.5?-.03:0.; if(!gl) h+=.04*step(.9,f.y); h*=near;
  } else if(id==${M.ceramic}){ vec2 q=abs(fract(uv/2.2+.5)-.5); float l=smoothstep(.484,.496,max(q.x,q.y))*smoothstep(.06,.01,ff); s.alb=vec3(.72,.75,.78)*(1.-.7*l); s.ro=.16+.2*l; h=-l*.02;
  } else if(id==${M.mono}||id==${M.ship}){ // black stone that thinks
    vec2 q=uv; s.alb=vec3(.013,.015,.019); s.ro=.10+.12*step(.5,hash12(floor(q/vec2(6.,14.))+sd)); float lw=.03+ff*.8; float v1=smoothstep(lw*1.6,lw*.5,abs(mod(q.x,6.)-3.))*step(.25,hash12(vec2(floor(q.x/6.),sd))); float run=pow(fract(q.y*.011-uT*.32+hash11(floor(q.x/6.)+sd)),7.); float ch=smoothstep(.12,.05,abs(fract(q.y/14.)-.5)*.4+ff); 
    float dim=min(1.,.06/lw); s.emi=vec3(.45,.74,1.)*v1*dim*(.07+2.6*run)*uPow; float hl=smoothstep(lw*2.,lw*.5,abs(mod(q.y,42.)-21.)); s.emi+=vec3(.6,.85,1.)*hl*dim*.12*uPow; 
    if(id==${M.ship}) s.emi+=vec3(.5,.8,1.)*tone.r*v1*dim*3.2; h=0.;
  } else if(id==${M.glow}){ s.alb=vec3(.02); s.emi=tone.rgb*(tone.w>0.?(.55+.45*sin(uT*tone.w+sd*30.)):1.); s.ro=.4;
  } else if(id==${M.paint}){ s.alb=tone.rgb; s.ro=.14; s.me=.25; float wet=smoothstep(.5,.7,b.a); s.ro=mix(s.ro,.05,wet); h=wet*.002*near;
  } else if(id==${M.rubber}){ s.alb=vec3(.016); s.ro=.75;
  } else if(id==${M.tgrey}){ s.alb=tone.rgb*(.75+.45*g.r); s.ro=tone.w; h=b.g*.004;
  } else if(id==${M.hide}){ s.alb=mix(vec3(.15,.085,.045),vec3(.33,.21,.12),g.r)*(.7+.5*b.r); h=b.g*.02; s.ro=.9;
  } else if(id==${M.cloth}){ s.alb=tone.rgb*(.7+.5*g.r); s.ro=.95; s.tr=.3;
  } else if(id==${M.bone}){ s.alb=mix(vec3(.50,.42,.29),vec3(.72,.64,.49),g.r); s.ro=.45;
  } else if(id==${M.earth}){ s.alb=mix(vec3(.10,.07,.045),vec3(.20,.145,.09),g.r)*(.7+.5*b.r); h=g.g*.08; s.ro=.95;
  } else if(id==${M.molten}){ float f=tri(lp*.4-vec3(0.,uT*-.6,0.),n0).r, k=tri(lp*1.1+vec3(0.,uT*1.4,0.),n0).g; s.alb=vec3(.02); s.emi=mix(vec3(6.,1.1,.10),vec3(14.,6.2,1.6),smoothstep(.35,.75,f*.6+k*.5))*tone.r;
  } else if(id==${M.sign}){ // light talking to itself: shapes, no words
    vec2 sz=tone.xy, q=uv/sz; int pi=int(fract(sd*13.7)*6.); vec3 nc=pi==0?vec3(1.,.085,.05):pi==1?vec3(1.,.40,.06):pi==2?vec3(.10,.66,1.):pi==3?vec3(1.,.12,.36):pi==4?vec3(1.,.74,.44):vec3(.08,.80,.42), e=vec3(0.); float wv=smoothstep(0.,1.,(uSync*46.-abs(azOf(w.xz)-269.))*.5); vec2 pp;
    if(sz.y>sz.x*1.7){ // a column of invented characters in glass tube
      vec2 gg=uv/sz.x; float ci=floor(gg.y), N=floor(sz.y/sz.x); vec2 cc=vec2(gg.x,fract(gg.y)); float aa=fwidth(gg.x)+.008, d=9.; pp=vec2(gg.x-.5,fract(gg.y)-.5);
      for(int i=0;i<6;i++){ vec3 hh=hash33(vec3(ci+3.,float(i),floor(sd*997.))); vec2 A,B; float k=.22+.56*floor(hh.y*4.)/3.; if(hh.x<.52){ A=vec2(.22+.28*step(.7,hh.z),k); B=vec2(.78-.28*step(hh.z,.25),k); } else if(hh.x<.82){ A=vec2(k,.22+.28*step(.5,hh.z)); B=vec2(k,.80); } else { A=vec2(.5,.62); B=vec2(hh.z<.5?.2:.8,.2); } vec2 pa=cc-A, ba=B-A; d=min(d,length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))); }
      float on=step(ci,N-1.), bd=min(min(uv.x,sz.x-uv.x),min(uv.y,sz.y-uv.y))/sz.x, b2=abs(bd-.065), buzz=fract(sd*31.)>.86?step(.35,hash11(floor(uT*17.)+sd*9.)):1.; vec3 n2c=nc.zxy*.5+nc*.5;
      e=(nc*.30*exp(-d*6.)+mix(nc,vec3(1.),.10)*smoothstep(.046+aa,.020,d)*2.0)*on*buzz+mix(n2c,vec3(1.),.2)*smoothstep(.016+aa,.004,b2)*1.2+nc*.010;
    } else { vec2 p=(q-.5)*vec2(sz.x/sz.y,1.); pp=p; float m=fract(sd*7.31), t=uT*.6+sd*20.;
      if(m<.42){ // an eye, larger than the people under it
        float bl=1.-.95*smoothstep(.06,.0,abs(fract(t*.23)-.5)-.02), xx=p.x/.80, op=(.36*(1.-xx*xx))*bl; float lid=smoothstep(op+.01,op-.01,abs(p.y+.04*xx)); vec2 ic=vec2(.13*sin(t*.9)+.08*sin(t*2.3),.03*sin(t*1.4)); vec2 dI=p-ic; float r=length(dI), an=atan(dI.y,dI.x); vec3 ir=mix(nc*.9,vec3(.9,.8,.6),.25)*(.35+.9*n2(vec2(an*1.6,r*.35+sd)).r)*smoothstep(.24,.20,r)*(.4+2.2*smoothstep(.08,.2,r));
        vec3 ball=mix(vec3(.72,.74,.78)*(1.-.5*abs(xx)),ir,smoothstep(.245,.235,r))*smoothstep(.085,.10,r)+vec3(1.6)*smoothstep(.035,.025,length(dI-vec2(-.07,.08))); ball*=.45+.55*smoothstep(op,op-.16,p.y); vec3 skin=mix(vec3(.36,.17,.11),vec3(.10,.035,.04),smoothstep(.1,.6,abs(p.y)))*(.7+.5*n2(p*.4+sd).r)*(1.-.75*smoothstep(.05,.0,abs(abs(p.y+.04*xx)-op)-.005)); e=mix(skin,ball,lid)*.85; }
      else if(m<.74){ // the forest, sold back
        float hz=-.12; vec3 sk=mix(vec3(1.1,.52,.20),vec3(.12,.20,.42),smoothstep(hz,.5,p.y)); sk+=vec3(1.6,1.1,.5)*smoothstep(.13,.12,length(p-vec2(.25*sin(sd*20.),.06))); for(int i=0;i<4;i++){ float fi=float(i), y=hz+.10-fi*.11+.16*n2(vec2(p.x*.16+fi*.37+t*.010*(fi+1.),sd)).r+.035*abs(fract(p.x*(9.-fi)+t*.06*(fi+1.))-.5)*step(1.,fi); sk=mix(sk,mix(vec3(.34,.22,.24),vec3(.010,.045,.030),fi/3.),smoothstep(.004,-.004,p.y-y)); } e=sk*.8; }
      else { float v=n2(vec2(p.x*.22+t*.03,p.y*.16)).r, b3=n2(vec2(p.x*.4-t*.02,p.y*.3+v*.5)).r; e=mix(nc*.10,mix(nc,nc.yzx,.35)*1.1,smoothstep(.42,.66,b3*.6+v*.5)); e+=vec3(1.)*.7*smoothstep(.008,.002,abs(length(p)-.26)); }
      vec2 led=abs(fract(uv*14.)-.5); e*=mix(1.,smoothstep(.5,.2,max(led.x,led.y))*1.8,smoothstep(.05,.01,ff)); e*=smoothstep(0.,.02,min(min(q.x,1.-q.x),min(q.y,1.-q.y))); }
    // then every one of them shows the same thing
    vec3 one=vec3(.50,.78,1.)*(.035+2.0*smoothstep(.030+ff/sz.x,.010,abs(length(pp)-.30-.02*sin(uT*5.)))); e=mix(e,one,wv); s.alb=vec3(.015); s.emi=e*tone.z*uPow; s.ro=.25;
  } else if(id==${M.shop}){ // a lit room behind plate glass
    vec2 sz=tone.xy; vec3 T=normalize(cross(vec3(0.,1.,0.),n0)), V=normalize(uCam-w), rd=vec3(dot(-V,T),-V.y,-dot(-V,n0)), p=vec3(uv-sz*.5,0.); float tz=5.5/max(rd.z,1e-3), tx=abs((sign(rd.x)*sz.x*.5-p.x)/(abs(rd.x)<1e-4?1e-4:rd.x)), ty=abs((sign(rd.y)*sz.y*.5-p.y)/(abs(rd.y)<1e-4?1e-4:rd.y)), tm=min(tz,min(tx,ty)); vec3 hp=p+rd*tm, c; float wm=fract(sd*9.1);
    if(tm==ty) c=hp.y>0.?vec3(.55)+2.2*step(abs(fract(hp.z*.7)-.5),.07)*step(abs(abs(hp.x)-1.3),.5):vec3(.20,.16,.13)*(.6+.5*hash12(floor(hp.xz*1.6)));
    else { vec2 k=tm==tz?hp.xy:hp.zy, gg=vec2(k.x/.30,(k.y+sz.y*.5)/.46); vec3 r=hash33(vec3(floor(gg),floor(sd*911.))); float it=step(.14,fract(gg.x))*step(fract(gg.y),.30+.55*r.x)*step(gg.y,5.); c=mix(vec3(.30,.27,.24),mix(vec3(.55,.47,.40),.5+.5*cos(TAU*(r.z+vec3(0.,.33,.67))),.14)*(.25+.75*r.y),it*smoothstep(.45,.12,ff)); c=mix(c,vec3(.36,.31,.27),smoothstep(.1,.4,ff)); }
    vec3 ti=wm<.5?vec3(1.,.70,.40):wm<.75?vec3(1.,.90,.74):wm<.9?vec3(.72,.90,1.):vec3(1.,.50,.55); float fr=max(step(sz.x*.5-.06,abs(p.x)),max(step(sz.y*.5-.08,abs(p.y)),step(abs(abs(p.x)-sz.x*.17),.03))), wv=smoothstep(0.,1.,(uSync*46.-abs(azOf(w.xz)-269.))*.5); ti=mix(ti,vec3(.6,.85,1.2),wv);
    s.emi=c*ti*tone.z*(1.-fr)/(1.+.03*hp.z*hp.z)*uPow*(fract(sd*5.3)>.86?.04:1.); s.alb=vec3(.02); s.ro=mix(.05,.5,fr);
  } else if(id==${M.ruin}){ // concrete frame with its windows blown, ivy taking it
    float fh=3.5,bw=3.2; vec2 q=uv/vec2(bw,fh), f=fract(q); s.alb=mix(vec3(.20,.19,.175),vec3(.33,.31,.285),g.r)*(.65+.5*b.r); float st=n2(vec2(uv.x*.12+sd,uv.y*.014)).r; s.alb*=.45+.9*st; h=g.g*.03+b.g*.008; s.ro=.95;
    float o=step(.2,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.86); if(o>.5&&abs(n0.y)<.5&&tone.w<.5){ s.alb=vec3(.018,.018,.017); h=-.06; }
    float gk=smoothstep(318.,350.,azOf(w.xz))*.75+.35; float iv=smoothstep(1.05-gk*uGrow,1.2-gk*uGrow,c.r*.75+g.r*.45+.5*smoothstep(26.,0.,w.y)-.1); s.alb=mix(s.alb,mix(vec3(.018,.040,.009),vec3(.065,.115,.020),b.r),iv); s.tr=iv*.4; h+=iv*(.06+b.g*.12);
  }
  if(h!=0.&&dist<260.) s.n=bumpH(w,n0,h*smoothstep(260.,60.,dist)*(id==${M.mega}||id==${M.thatch}?1.1:1.));
}
`;
// broken things are bitten by noise
const CUT = `
float bite(vec3 w, vec4 a, vec4 tone){ if(int(a.x+.5)!=${M.ruin}) return 1.; float top=a.z, k=a.w; vec3 wc=w*vec3(1.,.07,1.); float n=textureLod(uN3,wc/44.+a.y,0.).a*.74+textureLod(uN3,wc/11.+a.y*3.,0.).a*.18+textureLod(uN3,wc/4.+a.y*5.,0.).a*.08; float u=clamp(w.y/max(top,1.),0.,1.); return 1.16-k*(.20+1.30*pow(u,1.25))-n*1.15; }
`;
export const matterU = { uSync: { value: 0 }, uRuinT: { value: 0 } };
const cache = {};
/** kind: 'static' (world space or modelMatrix), 'inst' (3x4 matrix per copy + tone) */
export function matterMat(kind = 'static', extra = {}) {
  const key = kind + (extra.key || ''); if (cache[key]) return cache[key];
  const inst = kind === 'inst';
  return cache[key] = litMat({
    uniforms: { ...matterU, ...(extra.uniforms || {}) }, side: extra.side ?? THREE.DoubleSide, decl: '@ vec3 vLP; @ vec2 vUv; #@ vec4 vA, vTone;' + (extra.decl || ''), vdecl: 'in vec3 position, normal; in vec2 uv; in vec4 aM, aTone;' + (inst ? 'in vec4 iA, iB, iC, iT;' : '') + (extra.vdecl || ''),
    vert: (inst ? `vec4 P=vec4(position,1.); w=vec3(dot(iA,P),dot(iB,P),dot(iC,P)); n=normalize(vec3(dot(iA.xyz,normal),dot(iB.xyz,normal),dot(iC.xyz,normal))); vLP=position; vA=aM; vTone=aTone; if(aTone.x<0.) vTone=vec4(iT.rgb*-aTone.x,aTone.w); if(iT.w>0.) vA.y=fract(vA.y+iT.w);`
      : `w=(modelMatrix*vec4(position,1.)).xyz; n=normalize(mat3(modelMatrix)*normal); vLP=position; vA=aM; vTone=aTone;`) + ` vUv=uv;` + (extra.vert || ''),
    fdecl: CUT, fmain: SURF, cut: `if(int(vA.x+.5)==${M.ruin} && bite(vLP,vA,vTone)<0.) discard;` + (extra.cut || ''), surf: `matter(s,vW,vLP,vUv,vA,vTone);` + (extra.surf || ''),
  });
}

const m3 = new THREE.Matrix3();
export class Kit {
  constructor() { this.p = []; this.n = []; this.u = []; this.a = []; this.t = []; this.i = []; this.m = new THREE.Matrix4(); this.st = []; this.seed = 1; this.R = rng(99); this.tone = [0, 0, 0, 0]; this.ext = [0, 0]; }
  push(m) { this.st.push(this.m.clone()); this.m.multiply(m); return this; } pop() { this.m = this.st.pop(); return this; }
  at(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { return this.push(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, s, s))); }
  col(r, g, b, w = 0) { this.tone = [r, g, b, w]; return this; }
  v(p, n, u, v, id) { const q = p.clone().applyMatrix4(this.m), k = n.clone().transformDirection(this.m); this.p.push(q.x, q.y, q.z); this.n.push(k.x, k.y, k.z); this.u.push(u, v); this.a.push(id, this.seed, this.ext[0], this.ext[1]); this.t.push(...this.tone); return this.p.length / 3 - 1; }
  quad(a, b, c, d, id, uw, vh, u0 = 0, v0 = 0) { const n = V().subVectors(b, a).cross(V().subVectors(d, a)).normalize(); const w = uw ?? a.distanceTo(b), h = vh ?? a.distanceTo(d); const q = [this.v(a, n, u0, v0, id), this.v(b, n, u0 + w, v0, id), this.v(c, n, u0 + w, v0 + h, id), this.v(d, n, u0, v0 + h, id)]; this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  tri(a, b, c, id) { const n = V().subVectors(b, a).cross(V().subVectors(c, a)).normalize(); const w = a.distanceTo(b); this.i.push(this.v(a, n, 0, 0, id), this.v(b, n, w, 0, id), this.v(c, n, w / 2, c.distanceTo(a), id)); }
  /** box standing on y0; tx,tz shrink the top */
  box(x, y0, z, w, h, d, id, o = {}) {
    const X = w / 2, Z = d / 2, tx = X * (o.tx ?? 1), tz = Z * (o.tz ?? 1), y1 = y0 + h, v0 = o.v0 ?? 0, sx = o.sx ?? 0, sz = o.sz ?? 0; const b = [V(x - X, y0, z - Z), V(x + X, y0, z - Z), V(x + X, y0, z + Z), V(x - X, y0, z + Z)], t = [V(x - tx + sx, y1, z - tz + sz), V(x + tx + sx, y1, z - tz + sz), V(x + tx + sx, y1, z + tz + sz), V(x - tx + sx, y1, z + tz + sz)];
    let u = 0; for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, len = k % 2 ? d : w; this.quad(b[j], b[k], t[k], t[j], id, len, h, id === M.sign || id === M.shop ? 0 : u, v0); u += len + 7.3; }
    if (o.top !== false) this.quad(t[3], t[2], t[1], t[0], o.topId ?? id, w, d); if (o.bottom) this.quad(b[0], b[1], b[2], b[3], id, w, d); return this; }
  /** any tube along points */
  tube(pts, rad, sides, id, o = {}) {
    const rings = []; let len = 0; const r_ = k => Array.isArray(rad) ? rad[k] : rad; let side = null;
    for (let k = 0; k < pts.length; k++) { const dir = V().subVectors(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)]).normalize(); if (k) len += pts[k].distanceTo(pts[k - 1]);
      if (!side) side = V().crossVectors(dir, Math.abs(dir.y) > .95 ? V(1, 0, 0) : V(0, 1, 0)).normalize(); else side.addScaledVector(dir, -side.dot(dir)).normalize(); const fw = V().crossVectors(side, dir); const ring = [];
      for (let s = 0; s <= sides; s++) { const a = s / sides * Math.PI * 2, n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(fw, Math.sin(a)); ring.push(this.v(pts[k].clone().addScaledVector(n, r_(k)), n, s / sides * Math.max(1, Math.round(6.28 * r_(0))), len, id)); } rings.push(ring); }
    for (let k = 0; k < rings.length - 1; k++) for (let s = 0; s < sides; s++) this.i.push(rings[k][s], rings[k + 1][s + 1], rings[k][s + 1], rings[k][s], rings[k + 1][s], rings[k + 1][s + 1]);
    if (o.cap !== false) for (const [k, sg] of [[0, -1], [pts.length - 1, 1]]) { if (r_(k) < .01) continue; const dir = V().subVectors(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)]).normalize().multiplyScalar(sg), c = this.v(pts[k], dir, 0, 0, id); const ring = []; for (let s = 0; s <= sides; s++) { const q = rings[k][s]; const inv = this.m.clone().invert(); const p = V(this.p[q * 3], this.p[q * 3 + 1], this.p[q * 3 + 2]).applyMatrix4(inv); ring.push(this.v(p, dir, p.x, p.z, id)); } for (let s = 0; s < sides; s++) this.i.push(c, ring[s], ring[s + 1]); } return this; }
  cyl(x, y, z, r0, r1, h, sides, id, o) { return this.tube([V(x, y, z), V(x, y + h, z)], [r0, r1], sides, id, o); }
  lathe(prof, sides, id, o = {}) { // profile [r,y] upward, smooth round
    const rings = []; let len = 0; for (let k = 0; k < prof.length; k++) { const a = prof[Math.max(k - 1, 0)], b = prof[Math.min(k + 1, prof.length - 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; if (k) len += Math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]); const ring = [];
      for (let s = 0; s <= sides; s++) { const an = s / sides * Math.PI * 2 * (o.arc ?? 1), c = Math.cos(an), q = Math.sin(an); ring.push(this.v(V(c * prof[k][0], prof[k][1], q * prof[k][0]), V(c * ty / l, -tx / l, q * ty / l), s / sides * 6.283 * (o.ur ?? prof[0][0]), len, id)); } rings.push(ring); }
    for (let k = 0; k < rings.length - 1; k++) for (let s = 0; s < sides; s++) this.i.push(rings[k][s], rings[k + 1][s], rings[k + 1][s + 1], rings[k][s], rings[k + 1][s + 1], rings[k][s + 1]); return this; }
  ball(x, y, z, rx, ry, rz, id, seg = 10) { const p = []; for (let k = 0; k <= seg; k++) { const a = -Math.PI / 2 + k / seg * Math.PI; p.push([Math.cos(a), Math.sin(a)]); } this.push(new THREE.Matrix4().makeTranslation(x, y, z).scale(V(rx, ry, rz))); this.lathe(p, seg * 2, id); return this.pop(); }
  /** gabled roof over w (x) by d (z), ridge along z */
  gable(x, y, z, w, d, h, over, id, endId) { const X = w / 2 + over, Z = d / 2 + over, k = over * h / (w / 2); const a = V(x - X, y - k, z - Z), b = V(x - X, y - k, z + Z), c = V(x + X, y - k, z + Z), e = V(x + X, y - k, z - Z), r0 = V(x, y + h, z - Z), r1 = V(x, y + h, z + Z);
    this.quad(a, b, r1, r0, id); this.quad(c, e, r0, r1, id); if (endId !== undefined) { const zz = d / 2; this.tri(V(x + w / 2, y, z - zz), V(x - w / 2, y, z - zz), V(x, y + h, z - zz), endId); this.tri(V(x - w / 2, y, z + zz), V(x + w / 2, y, z + zz), V(x, y + h, z + zz), endId); } return this; }
  /** toothed wheel lying in the xy plane */
  gear(r, teeth, w, id, o = {}) { const n = teeth * 4, th = o.tooth ?? r * .09, pr = k => (k % 4 < 2 ? r + th : r), hub = o.hub ?? r * .16, rim = o.rim ?? r * .80;
    for (const [z, s] of [[w / 2, 1], [-w / 2, -1]]) for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, A = V(Math.cos(a) * pr(k), Math.sin(a) * pr(k), z), B = V(Math.cos(b) * pr(k + 1), Math.sin(b) * pr(k + 1), z), C = V(Math.cos(b) * rim, Math.sin(b) * rim, z), D = V(Math.cos(a) * rim, Math.sin(a) * rim, z); s > 0 ? this.quad(A, B, C, D, id) : this.quad(B, A, D, C, id); }
    for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832; for (const [f, sg] of [[pr, 1], [() => rim, -1]]) { const A = V(Math.cos(a) * f(k), Math.sin(a) * f(k), -w / 2), B = V(Math.cos(b) * f(k + 1), Math.sin(b) * f(k + 1), -w / 2), C = B.clone().setZ(w / 2), D = A.clone().setZ(w / 2); sg > 0 ? this.quad(A, B, C, D, id) : this.quad(B, A, D, C, id); } }
    const sp = o.spokes ?? 6; for (let k = 0; k < sp; k++) { this.at(0, 0, 0, 0, 0, k / sp * 6.2832); this.box(0, hub * .7, 0, r * .10, rim - hub * .6, w * .55, id, { tx: .7, bottom: true }); this.pop(); } this.tube([V(0, 0, -w * .8), V(0, 0, w * .8)], hub, 16, id); return this; }
  get count() { return this.p.length / 3; }
  geo(inst = 0) {
    const g = inst ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('aM', f(this.a, 4)); g.setAttribute('aTone', f(this.t, 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1));
    if (inst) { for (const k of ['iA', 'iB', 'iC', 'iT']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(inst * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; } return g; }
  mesh(extra) { return litMesh(this.geo(), matterMat('static', extra)); }
  inst(n, extra) { const m = litMesh(this.geo(n), matterMat('inst', extra)); m.userData.max = n; return m; }
}
/** write copies: list of {m: Matrix4, c:[r,g,b], s: seed} */
export function setInst(mesh, list) {
  const g = mesh.geometry, A = g.attributes.iA, B = g.attributes.iB, C = g.attributes.iC, T = g.attributes.iT, n = Math.min(list.length, mesh.userData.max);
  for (let i = 0; i < n; i++) { const e = list[i].m.elements, c = list[i].c || [1, 1, 1], o = i * 4; A.array[o] = e[0]; A.array[o + 1] = e[4]; A.array[o + 2] = e[8]; A.array[o + 3] = e[12]; B.array[o] = e[1]; B.array[o + 1] = e[5]; B.array[o + 2] = e[9]; B.array[o + 3] = e[13]; C.array[o] = e[2]; C.array[o + 1] = e[6]; C.array[o + 2] = e[10]; C.array[o + 3] = e[14]; T.array[o] = c[0]; T.array[o + 1] = c[1]; T.array[o + 2] = c[2]; T.array[o + 3] = list[i].s || 0; }
  g.instanceCount = n; mesh.visible = n > 0; for (const k of [A, B, C, T]) k.needsUpdate = true;
}
/** frame on the ring: x outward, y up, z the way we travel */
export function frame(az, d = 0, y = 0, yaw = 0, s = 1) {
  const a = az * DEG, c = Math.cos(a), q = Math.sin(a), r = R_PATH + d; const m = new THREE.Matrix4().makeBasis(V(c, 0, q), V(0, 1, 0), V(-q, 0, c)).setPosition(c * r, y, q * r);
  if (yaw) m.multiply(new THREE.Matrix4().makeRotationY(yaw)); if (s !== 1) m.scale(V(s, s, s)); return m;
}
