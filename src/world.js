// The shape of the bed: where the bear lies under the quilt, how it breathes,
// and which patch is which. The same height maths exists twice, in JS (so the
// mouse and animals can stand on the quilt) and in GLSL (so it can be drawn).
// The GLSL body is generated from BUMPS, but puff/ring/dent must be edited in both.
import * as THREE from 'three';

export const COLS = 6, ROWS = 6, PS = 4, HW = 12, HL = 12;

// Soft capsules: from a to b, with radius, height and how much each one breathes.
export const BUMPS = [
  { a: [-4.4, -15.2], b: [4.4, -15.2], r: [6.2, 6.2], h: [4.3, 4.3], br: .05 },   // chest and shoulders
  { a: [0, -5.0], b: [0, -1.6], r: [7.0, 6.4], h: [3.9, 3.7], br: .085 },         // tummy
  { a: [-2.9, 1.5], b: [-3.5, 8.6], r: [3.1, 2.5], h: [2.5, 1.5], br: .02 },      // left leg
  { a: [2.9, 1.5], b: [4.1, 8.2], r: [3.1, 2.5], h: [2.5, 1.5], br: .02 },        // right leg
  { a: [-3.6, 9.5], b: [-3.7, 9.9], r: [1.9, 1.9], h: [2.7, 2.7], br: 0 },        // left foot
  { a: [4.3, 9.1], b: [4.5, 9.4], r: [1.9, 1.9], h: [2.6, 2.6], br: 0 },          // right foot
  { a: [-8.2, -8.5], b: [-7.2, -2.5], r: [2.4, 2.0], h: [1.9, 1.5], br: .03 },    // left arm
  { a: [8.2, -8.5], b: [7.4, -3.0], r: [2.4, 2.0], h: [1.9, 1.5], br: .03 },      // right arm
];

const f = n => { const s = (+n).toFixed(4); return s; };

export const U = {            // uniforms shared by every material
  uTime: { value: 0 }, uBreath: { value: 0 },
  uKeyPos: { value: new THREE.Vector3(16, 11.5, -9.5) }, uKeyCol: { value: new THREE.Color() },
  uKeyMat: { value: new THREE.Matrix4() }, uShadow: { value: null }, uShadowSoft: { value: 1 },
  uMoonDir: { value: new THREE.Vector3(-.75, .62, -.35).normalize() }, uMoonCol: { value: new THREE.Color() },
  uAmbTop: { value: new THREE.Color() }, uAmbBot: { value: new THREE.Color() },
  uKeyFall: { value: 1 },
  uPatch: { value: null },
  uRing: { value: [new THREE.Vector4(0, 0, 99, 0), new THREE.Vector4(0, 0, 99, 0)] },
  uDent: { value: new THREE.Vector4(0, 6, .5, 0) },   // the mouse's own weight
  uPoke: { value: new THREE.Vector4(0, 0, 1.2, 0) },  // your finger
  uDawn: { value: 0 }, uWarm: { value: 0 },
};

// ---------- patches ----------
// fabric, puff, alive, cover | seed, worn, glow, tone
const data = new Float32Array(COLS * ROWS * 2 * 4);
const tex = new THREE.DataTexture(data, COLS, ROWS * 2, THREE.RGBAFormat, THREE.FloatType);
tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
U.uPatch.value = tex;

export const WORN = [[1, 5], [4, 5], [0, 4], [3, 4], [5, 3], [2, 3], [0, 2], [4, 2], [2, 1], [5, 1], [1, 0], [3, 0]];
export const patches = [];
for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
  const k = j * COLS + i;
  const w = WORN.findIndex(q => q[0] === i && q[1] === j);
  patches.push({
    i, j, k, x: -HW + (i + .5) * PS, z: -HL + (j + .5) * PS,
    seed: (Math.sin(k * 127.1 + 3.7) * 43758.5453) % 1, worn: w >= 0, wornIndex: w,
    fabric: w >= 0 ? 0 : 20 + ((i * 5 + j * 3 + (i * j) % 2) % 6), tone: (i * 3 + j * 5 + ((i * j) % 3)) % 8,
    puff: w >= 0 ? 0 : 1, alive: 0, cover: w >= 0 ? 0 : 1, glow: 0, done: false,
  });
}
export function syncPatches() {
  for (const p of patches) {
    let o = p.k * 4;
    data[o] = p.fabric; data[o + 1] = p.puff; data[o + 2] = p.alive; data[o + 3] = p.cover;
    o += COLS * ROWS * 4;
    data[o] = Math.abs(p.seed); data[o + 1] = p.worn ? 1 : 0; data[o + 2] = p.glow; data[o + 3] = p.tone;
  }
  tex.needsUpdate = true;
}
syncPatches();
export const patchAt = (x, z) => {
  const i = Math.floor((x + HW) / PS), j = Math.floor((z + HL) / PS);
  return i < 0 || j < 0 || i >= COLS || j >= ROWS ? null : patches[j * COLS + i];
};

// ---------- height, JS ----------
export function bodyH(x, z) {
  let s = 0; const br = U.uBreath.value;
  for (const b of BUMPS) {
    const dx = b.b[0] - b.a[0], dz = b.b[1] - b.a[1];
    let t = ((x - b.a[0]) * dx + (z - b.a[1]) * dz) / (dx * dx + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = x - b.a[0] - dx * t, ez = z - b.a[1] - dz * t, r = b.r[0] + (b.r[1] - b.r[0]) * t;
    const h = (b.h[0] + (b.h[1] - b.h[0]) * t) * (1 + b.br * br) * Math.exp(-(ex * ex + ez * ez) / (r * r));
    s += h * h * h;
  }
  return Math.cbrt(s + 1e-6) + .10 * Math.sin(x * .55 + z * .31) * Math.sin(z * .47 - x * .2);
}
export function puffH(x, z) {
  const p = patchAt(x, z); if (!p) return .22;
  let u = (x - p.x) / (PS / 2), v = (z - p.z) / (PS / 2); u *= u; v *= v;
  const e = Math.max(0, (1 - u * u) * (1 - v * v));
  return p.puff * .52 * Math.pow(e + 1e-5, .62) - (1 - p.puff) * .10 * e;
}
export function quiltH(x, z) {
  let h = bodyH(x, z) + puffH(x, z);
  for (const r of U.uRing.value) if (r.w > 0 && r.z < 6) {
    const d = Math.hypot(x - r.x, z - r.y), q = (d - r.z * 9) / 1.5;
    h += r.w * Math.exp(-q * q) * Math.exp(-r.z * 1.1);
  }
  for (const d of [U.uDent.value, U.uPoke.value]) if (d.w !== 0) {
    const e = (x - d.x) ** 2 + (z - d.y) ** 2; h -= d.w * Math.exp(-e / (d.z * d.z));
  }
  return h;
}
export function quiltN(x, z, out = new THREE.Vector3(), e = .12) {
  return out.set(quiltH(x - e, z) - quiltH(x + e, z), 2 * e, quiltH(x, z - e) - quiltH(x, z + e)).normalize();
}
export function rayQuilt(ray) {            // march a mouse ray down to the cloth
  const o = ray.origin, d = ray.direction; let t = 0, prev = 0;
  for (let i = 0; i < 260; i++) {
    const y = o.y + d.y * t, h = quiltH(o.x + d.x * t, o.z + d.z * t);
    if (y < h) {
      let a = prev, b = t;
      for (let k = 0; k < 12; k++) { const m = (a + b) / 2; (o.y + d.y * m < quiltH(o.x + d.x * m, o.z + d.z * m)) ? b = m : a = m; }
      return new THREE.Vector3(o.x + d.x * b, o.y + d.y * b, o.z + d.z * b);
    }
    prev = t; t += Math.max(.05, (y - h) * .35); if (t > 90) break;
  }
  return null;
}

// ---------- height, GLSL ----------
export const HEIGHT_GLSL = /* glsl */`
uniform float uBreath; uniform sampler2D uPatch; uniform vec4 uRing[2]; uniform vec4 uDent, uPoke;
float bump(vec2 p, vec2 a, vec2 b, vec2 r, vec2 h, float br){
  vec2 d=b-a; float t=clamp(dot(p-a,d)/dot(d,d),0.,1.); vec2 e=p-a-d*t; float rr=mix(r.x,r.y,t);
  float q=mix(h.x,h.y,t)*(1.+br*uBreath)*exp(-dot(e,e)/(rr*rr)); return q*q*q; }
float bodyH(vec2 p){ float s=1e-6;
${BUMPS.map(b => `  s+=bump(p,vec2(${b.a.map(f)}),vec2(${b.b.map(f)}),vec2(${b.r.map(f)}),vec2(${b.h.map(f)}),${f(b.br)});`).join('\n')}
  return pow(s,1./3.)+.10*sin(p.x*.55+p.y*.31)*sin(p.y*.47-p.x*.2); }
vec4 patchA(vec2 p){ ivec2 c=ivec2(floor((p+12.)/4.)); return texelFetch(uPatch,clamp(c,ivec2(0),ivec2(5)),0); }
vec4 patchB(vec2 p){ ivec2 c=ivec2(floor((p+12.)/4.)); return texelFetch(uPatch,clamp(c,ivec2(0),ivec2(5))+ivec2(0,6),0); }
bool inQuilt(vec2 p){ return max(abs(p.x),abs(p.y))<12.; }
float puffH(vec2 p){ if(!inQuilt(p)) return .22;
  float puff=patchA(p).y; vec2 u=fract((p+12.)/4.)*2.-1.; u*=u; float e=max(0.,(1.-u.x*u.x)*(1.-u.y*u.y));
  return puff*.52*pow(e+1e-5,.62)-(1.-puff)*.10*e; }
float touchH(vec2 p){ float h=0.;
  for(int i=0;i<2;i++){ vec4 r=uRing[i]; if(r.w>0.&&r.z<6.){ float q=(distance(p,r.xy)-r.z*9.)/1.5; h+=r.w*exp(-q*q)*exp(-r.z*1.1);} }
  vec2 a=p-uDent.xy, b=p-uPoke.xy; h-=uDent.w*exp(-dot(a,a)/(uDent.z*uDent.z)); h-=uPoke.w*exp(-dot(b,b)/(uPoke.z*uPoke.z)); return h; }
float quiltH(vec2 p){ return bodyH(p)+puffH(p)+touchH(p); }
`;
