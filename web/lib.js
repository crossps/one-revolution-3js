// helpers: targets, full-screen passes, raw materials, noise, small maths
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const DEG = Math.PI / 180;
export function rng(seed) { let s = (Math.imul(seed | 0, 2654435761) >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
/** polar place on the disc: azimuth in degrees, radius, height */
export const pol = (deg, r, y = 0) => V(Math.cos(deg * DEG) * r, y, Math.sin(deg * DEG) * r);

export function rt(w, h, o = {}) {
  const t = new THREE.WebGLRenderTarget(w, h, {
    type: o.type ?? THREE.HalfFloatType, format: o.format ?? THREE.RGBAFormat, count: o.count ?? 1,
    minFilter: o.min ?? THREE.LinearFilter, magFilter: o.mag ?? THREE.LinearFilter, depthBuffer: !!o.depth, stencilBuffer: false,
  });
  for (const tx of t.textures) {
    tx.generateMipmaps = !!o.mips; tx.wrapS = tx.wrapT = o.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tx.minFilter = o.mips ? THREE.LinearMipmapLinearFilter : (o.min ?? THREE.LinearFilter); tx.magFilter = o.mag ?? THREE.LinearFilter;
    if (o.mips) tx.anisotropy = 8;
  }
  if (o.depthTex) { t.depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; }
  return t;
}

export const PRE = `precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2D;
#define PI 3.14159265359
#define TAU 6.28318530718
#define sat(x) clamp(x,0.,1.)
`;
const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const triCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export class Pass {
  constructor(frag, uniforms = {}, opts = {}) {
    this.uniforms = uniforms;
    this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms,
      vertexShader: `in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*0.5+0.5; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: PRE + `in vec2 vUv; layout(location=0) out vec4 O;\n` + frag, depthTest: false, depthWrite: false, ...opts });
    this.scene = new THREE.Scene();
    const m = new THREE.Mesh(tri, this.mat); m.frustumCulled = false; this.scene.add(m);
  }
  render(r, target, layer) { if (layer !== undefined) r.setRenderTarget(target, layer); else r.setRenderTarget(target); r.render(this.scene, triCam); }
}
export const ADD = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true };

// integer hashes: no lattice artefacts however far the pattern scrolls
export const NOISE = `
uvec3 pcg3(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 h33(vec3 p){ return vec3(pcg3(uvec3(ivec3(floor(p)))))*(1./4294967295.); }
vec3 hash33(vec3 p){ return vec3(pcg3(floatBitsToUint(p)))*(1./4294967295.); }
float hash13(vec3 p){ return hash33(p).x; }
float hash12(vec2 p){ return hash33(vec3(p,1.7)).x; }
float hash11(float p){ return hash33(vec3(p,3.1,1.7)).x; }
vec2 hash22(vec2 p){ return hash33(vec3(p,2.3)).xy; }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h33(vec3(i,5.)).x,h33(vec3(i+vec2(1,0),5.)).x,f.x),mix(h33(vec3(i+vec2(0,1),5.)).x,h33(vec3(i+vec2(1,1),5.)).x,f.x),f.y); }
float vn3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h33(i).x,h33(i+vec3(1,0,0)).x,f.x),mix(h33(i+vec3(0,1,0)).x,h33(i+vec3(1,1,0)).x,f.x),f.y),
             mix(mix(h33(i+vec3(0,0,1)).x,h33(i+vec3(1,0,1)).x,f.x),mix(h33(i+vec3(0,1,1)).x,h33(i+vec3(1,1,1)).x,f.x),f.y),f.z); }
// cells: distance to the nearest, distance to the border, an id
vec3 voro(vec2 p){ vec2 n=floor(p), f=fract(p), mg, mr; float md=8.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j), o=h33(vec3(n+g,9.)).xy*.8+.1, r=g+o-f; float d=dot(r,r); if(d<md){md=d;mr=r;mg=g;} }
  float me=8.;
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 g=mg+vec2(i,j), o=h33(vec3(n+g,9.)).xy*.8+.1, r=g+o-f; if(dot(mr-r,mr-r)>.00001) me=min(me,dot(.5*(mr+r),normalize(r-mr))); }
  return vec3(sqrt(md), me, h33(vec3(n+mg,17.)).x); }
`;

/** tiling noise painted on the GPU at start: n2 1024² , n3 128³ */
export function bakeNoise(renderer) {
  const T = `${NOISE}
  vec3 g3(ivec3 i,int P,int s){ i=((i%P)+P)%P; return vec3(pcg3(uvec3(i)+uvec3(uint(s)*131u)))*(2./4294967295.)-1.; }
  float gn(vec3 p,int P,int s){ p*=float(P); vec3 i=floor(p), f=p-i, u=f*f*f*(f*(f*6.-15.)+10.); ivec3 I=ivec3(i); float r=0.;
    for(int k=0;k<8;k++){ ivec3 o=ivec3(k&1,(k>>1)&1,(k>>2)&1); vec3 w=mix(1.-u,u,vec3(o)); r+=w.x*w.y*w.z*dot(normalize(g3(I+o,P,s)+1e-4),f-vec3(o)); } return r; }
  float wn(vec3 p,int P,int s){ p*=float(P); vec3 i=floor(p), f=p-i; ivec3 I=ivec3(i); float d=9.;
    for(int z=-1;z<=1;z++) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ ivec3 o=ivec3(x,y,z); vec3 q=vec3(o)+g3(I+o,P,s)*.5+.5-f; d=min(d,dot(q,q)); } return 1.-min(sqrt(d),1.); }
  float fbm(vec3 p,int P,int s,int n){ float a=.5,r=0.; for(int i=0;i<n;i++){ r+=a*gn(p,P,s+i); P*=2; a*=.5; } return r; }
  float rid(vec3 p,int P,int s,int n){ float a=.5,r=0.; for(int i=0;i<n;i++){ float v=1.-abs(gn(p,P,s+i))*2.2; r+=a*v*v; P*=2; a*=.5; } return r; }
  float wf(vec3 p,int P,int s){ return wn(p,P,s)*.625+wn(p,P*2,s+1)*.25+wn(p,P*4,s+2)*.125; }
  `;
  const n2 = rt(1024, 1024, { type: THREE.HalfFloatType, mips: true, repeat: true });
  new Pass(T + `void main(){ vec3 p=vec3(vUv,.37);
    O=vec4(sat(fbm(p,6,1,7)*1.15+.5), sat(rid(p,5,20,6)*.95), sat(fbm(p,48,40,4)*1.2+.5), wn(p,24,60)); }`).render(renderer, n2);
  const n3 = new THREE.WebGL3DRenderTarget(128, 128, 128, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false });
  Object.assign(n3.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const p3 = new Pass(T + `uniform float z; void main(){ vec3 p=vec3(vUv,z);
    float w=wf(p,4,3), pf=fbm(p,4,11,5)*1.1+.5;
    float pw=sat((pf-(w-1.)*.0)-(1.-w)*.55)/.75;
    O=vec4(sat(pw*1.05), wf(p,8,30), sat(fbm(p,6,50,5)*1.15+.5), sat(rid(p,5,70,4))); }`, { z: { value: 0 } });
  for (let i = 0; i < 128; i++) { p3.uniforms.z.value = (i + .5) / 128; p3.render(renderer, n3, i); }
  renderer.setRenderTarget(null);
  return { n2: n2.texture, n3: n3.texture };
}

/** shape-keeping cubic through (t,v) keys; periodic if a period is given (wrapAdd is what one turn adds) */
export function pchip(keys, period = 0, wrapAdd = 0) {
  let K = keys.map(k => [k[0], k[1]]);
  if (period) { const pre = K.slice(-3).map(k => [k[0] - period, k[1] - wrapAdd]), post = K.slice(0, 3).map(k => [k[0] + period, k[1] + wrapAdd]); K = [...pre, ...K, ...post]; }
  const n = K.length, h = [], d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h[i] = K[i + 1][0] - K[i][0]; d[i] = (K[i + 1][1] - K[i][1]) / h[i]; }
  for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  return x => {
    if (x <= K[0][0]) return K[0][1]; if (x >= K[n - 1][0]) return K[n - 1][1];
    let i = 0; while (x > K[i + 1][0]) i++;
    const u = (x - K[i][0]) / h[i], u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h[i] * m[i] + (-2 * u3 + 3 * u2) * K[i + 1][1] + (u3 - u2) * h[i] * m[i + 1];
  };
}
