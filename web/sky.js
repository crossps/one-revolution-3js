// the cosmos: nebula and a galaxy painted once, stars drawn as points, the sun that is sometimes a moon
import * as THREE from 'three';
import { Pass, rt } from './lib.js';
import { G, COMMON } from './common.js';

export function paintNebula(renderer) {
  const target = rt(4096, 2048); target.texture.wrapS = THREE.RepeatWrapping;
  new Pass(`${COMMON}
    float f3(vec3 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*textureLod(uN3,p,0.).b; p=p*2.03+vec3(.17,.43,.71); a*=.55; } return s; }
    float w3(vec3 p){ float s=0.,a=.55; for(int i=0;i<4;i++){ s+=a*textureLod(uN3,p,0.).a; p=p*2.11+vec3(.31,.13,.57); a*=.52; } return s; }
    void main(){
      float lon=(vUv.x-.5)*TAU, lat=(vUv.y-.5)*PI; vec3 d=vec3(cos(lat)*sin(lon),sin(lat),-cos(lat)*cos(lon));
      vec3 q=d*.23+vec3(f3(d*.28),f3(d*.28+.37),f3(d*.28+.71))*.24;
      float n=f3(q*1.4), m=f3(q*3.1+.23), w=w3(q*2.2);
      // the band of the home galaxy stands over the world like a gate
      vec3 pole=normalize(vec3(.30,.42,.86)); float b=dot(d,pole)*2.5+(n-.5)*1.0, band=exp(-b*b);
      vec3 col=vec3(.0016,.0022,.0050);
      col+=vec3(.050,.044,.066)*band*pow(clamp(m*1.5,0.,1.),2.2);
      col+=vec3(.16,.098,.056)*band*band*pow(clamp(n*1.55-.15,0.,1.),2.6);
      col*=1.-.82*smoothstep(.43,.62,f3(q*4.6+.5))*band;
      float c1=smoothstep(.50,.80,f3(q*1.1+.61)+w*.18-.08), c2=smoothstep(.52,.82,f3(q*.9+1.93)+w*.16-.08), c3=smoothstep(.54,.84,f3(q*1.6+3.11)+w*.12-.06);
      col+=vec3(.010,.066,.110)*c1*c1*(.4+1.3*m)+vec3(.100,.022,.070)*c2*c2*(.3+1.4*f3(q*5.))+vec3(.20,.085,.020)*c3*c3*pow(w,2.)*1.5;
      col+=vec3(.35,.28,.30)*.4*pow(clamp(w3(q*6.5)*1.35-.35,0.,1.),4.)*(c1+c2+band*.6);
      // a neighbour galaxy, tilted
      vec3 gc=normalize(vec3(-.74,.50,-.45)); vec3 gx=normalize(cross(gc,vec3(.25,1.,.1))), gy=cross(gx,gc);
      vec2 g=vec2(dot(d,gx),dot(d,gy)/.42)/.17; if(dot(d,gc)>0.){ float r=length(g), a=atan(g.y,g.x);
        float arm=pow(.5+.5*cos(2.*(a+log(r+.05)*2.6)),2.2)*(.5+f3(vec3(g*.6,.2))*1.1);
        col+=(vec3(.36,.48,.95)*arm*exp(-r*2.5)*.85+vec3(1.15,.82,.52)*exp(-r*r*34.)*1.6+vec3(.5,.42,.40)*exp(-r*4.2)*.30)*smoothstep(1.35,.5,r); }
      O=vec4(mix(vec3(.0014,.0020,.0046),col,.72),1.);
    }`, Object.assign({}, G)).render(renderer, target);
  G.uSkyTex.value = target.texture;
}
export const SKY = `
uniform sampler2D uSkyTex;
vec3 nebula(vec3 d){ return textureLod(uSkyTex,vec2(atan(d.x,-d.z)/TAU+.5, asin(clamp(d.y,-1.,1.))/PI+.5),0.).rgb; }
vec3 starLayer(vec3 d, float n, float px, float dens, float power, float seed){
  vec3 a=abs(d); vec2 uv; float face;
  if(a.x>=a.y&&a.x>=a.z){ uv=d.yz/a.x; face=d.x>0.?0.:1.; } else if(a.y>=a.z){ uv=d.xz/a.y; face=d.y>0.?2.:3.; } else { uv=d.xy/a.z; face=d.z>0.?4.:5.; }
  vec2 g=uv*n, i=floor(g); vec3 h=hash33(vec3(i,face*17.+seed)); if(h.x>dens) return vec3(0.);
  vec2 c=i+.18+.64*hash22(i+face*31.7+seed*7.1); float ang=length(g-c)/n/(1.+dot(uv,uv)*.5), r=max(px*.72,.00028);
  float I=power*pow(h.y,9.)+power*.035*h.z, k=exp(-ang*ang/(r*r))*min(1.,(.00042*.00042)/(r*r)*2.2);
  return mix(mix(vec3(1.,.74,.50),vec3(.62,.76,1.),smoothstep(.15,.85,h.z)),vec3(1.),.35)*I*k; }
vec3 spaceSky(vec3 d, float px){ return nebula(d)*1.25+starLayer(d,190.,px,.17,3.4,1.)+starLayer(d,430.,px,.15,.9,2.)+starLayer(d,70.,px,.08,14.,3.); }
uniform float uMoon;
vec3 sunDisc(vec3 d, vec3 tint){
  float c=dot(d,uSun), a=acos(clamp(c,-1.,1.));
  vec3 s=tint*(26.*smoothstep(.0172,.0148,a)+1.7*exp(-a*46.)+.20*exp(-a*11.));
  // by night the same light is a moon
  vec3 x=normalize(cross(uSun,vec3(0.,1.,0.))), y=cross(x,uSun); vec2 q=vec2(dot(d,x),dot(d,y))/.034; float r=length(q);
  float lit=smoothstep(-.12,.25,q.x*.8+sqrt(max(1.-r*r,0.))*.75-.1); float crat=n2(q*.11+.3).r*.8+n2(q*.31).a*.35;
  vec3 m=vec3(.80,.88,1.)*(1.9*smoothstep(1.02,.97,r)*lit*(.35+crat)+.10*exp(-max(r-1.,0.)*1.1)+.02*exp(-a*7.));
  return mix(s,m,uMoon);
}
`;
