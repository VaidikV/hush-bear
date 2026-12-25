// A tiny clay modeller: describe a creature as squashy balls and sausages that melt
// into each other, get back a smooth coloured mesh. Also helpers for small hard bits.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const col = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };   // to linear light
export const linear = col;

export function field(prims) {
  const P = prims.map(p => {
    const q = { ...p, col: col(p.c ?? '#fff'), m: p.m ?? [1, 0, 0, 0], k: p.k ?? .1 };
    if (p.rot) { const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.rot)).invert().elements; q.R = e; }
    return q;
  });
  const one = (p, x, y, z) => {
    if (p.t === 'c') {
      const [ax, ay, az] = p.a, [bx, by, bz] = p.b, dx = bx - ax, dy = by - ay, dz = bz - az;
      let t = ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
      return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (p.ra + (p.rb - p.ra) * t);
    }
    x -= p.p[0]; y -= p.p[1]; z -= p.p[2];
    if (p.R) { const e = p.R, a = e[0] * x + e[4] * y + e[8] * z, b = e[1] * x + e[5] * y + e[9] * z, c = e[2] * x + e[6] * y + e[10] * z; x = a; y = b; z = c; }
    const [rx, ry, rz] = p.r, k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / rx / rx, y / ry / ry, z / rz / rz);
    return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
  };
  const d = (x, y, z) => {
    let s = 1e9;
    for (const p of P) {
      const v = one(p, x, y, z), k = p.k;
      if (p.sub) { const h = Math.max(k - Math.abs(-v - s), 0) / k; s = Math.max(s, -v) + h * h * k * .25; }
      else { const h = Math.max(k - Math.abs(v - s), 0) / k; s = Math.min(s, v) - h * h * k * .25; }
    }
    return s;
  };
  const paint = (x, y, z, out) => {
    let w = 0; out.fill(0);
    for (const p of P) {
      if (p.sub) continue; const q = Math.exp(-Math.max(-.02, one(p, x, y, z)) / (p.k * .28)) * (p.w ?? 1); w += q;
      for (let i = 0; i < 3; i++) out[i] += p.col[i] * q; for (let i = 0; i < 4; i++) out[3 + i] += (p.m[i] ?? 0) * q;
    }
    for (let i = 0; i < 7; i++) out[i] /= w; return out;
  };
  return { d, paint };
}

export function blob(prims, step, { tweak, pad = .1 } = {}) {
  const F = field(prims), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of prims) { if (p.sub) continue;
    const pts = p.t === 'c' ? [[p.a, p.ra], [p.b, p.rb]] : [[p.p, Math.max(...p.r)]];
    for (const [c, r] of pts) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], c[i] - r); hi[i] = Math.max(hi[i], c[i] + r); }
  }
  const n = [0, 1, 2].map(i => { lo[i] -= pad + step * 2; return Math.ceil((hi[i] + pad + step * 2 - lo[i]) / step) + 1; });
  const [nx, ny, nz] = n, G = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) G[I(i, j, k)] = F.d(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let m = 0;
    for (let c = 0; c < 8; c++) { v[c] = G[I(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, q = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) {
      const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; q++;
    }
    vid[I(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / q) * step, lo[1] + (j + y / q) * step, lo[2] + (k + z / q) * step);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = G[I(i, j, k)] < 0;
    const quad = (b, p, q, r, s) => { if (a === b) return; a ? idx.push(p, q, r, p, r, s) : idx.push(p, r, q, p, s, r); };
    quad(G[I(i + 1, j, k)] < 0, vid[I(i, j - 1, k - 1)], vid[I(i, j, k - 1)], vid[I(i, j, k)], vid[I(i, j - 1, k)]);
    quad(G[I(i, j + 1, k)] < 0, vid[I(i - 1, j, k - 1)], vid[I(i - 1, j, k)], vid[I(i, j, k)], vid[I(i, j, k - 1)]);
    quad(G[I(i, j, k + 1)] < 0, vid[I(i - 1, j - 1, k)], vid[I(i, j - 1, k)], vid[I(i, j, k)], vid[I(i - 1, j, k)]);
  }
  const N = pos.length / 3, P = new Float32Array(pos), nor = new Float32Array(N * 3), C = new Float32Array(N * 3), M = new Float32Array(N * 4), o = new Float32Array(7), e = step * .5;
  for (let i = 0; i < N; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], gx, gy, gz, l;
    for (let r = 0; r < 2; r++) {
      gx = F.d(x + e, y, z) - F.d(x - e, y, z); gy = F.d(x, y + e, z) - F.d(x, y - e, z); gz = F.d(x, y, z + e) - F.d(x, y, z - e); l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (r === 0) { const s = Math.max(-step, Math.min(step, F.d(x, y, z))) * .8; x -= gx * s; y -= gy * s; z -= gz * s; }
    }
    P.set([x, y, z], i * 3); nor.set([gx, gy, gz], i * 3); F.paint(x, y, z, o); if (tweak) tweak(x, y, z, o, [gx, gy, gz]);
    C.set(o.subarray(0, 3), i * 3); M.set(o.subarray(3), i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(M, 4)); g.setIndex(idx);
  g.userData.field = F; return g;
}

// ---- hard bits: paint a plain shape and move it into place ----
export function part(geo, c, mat = [.6, 0, 0, 0], { p, r, s, fn } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
  const n = g.attributes.position.count, C = new Float32Array(n * 3), M = new Float32Array(n * 4), a = col(c);
  for (let i = 0; i < n; i++) { let q = a; if (fn) q = fn(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i), a) ?? a; C.set(q, i * 3); M.set(mat, i * 4); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(M, 4));
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...(p ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r ?? [0, 0, 0]))), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...(s ?? [1, 1, 1])));
  g.applyMatrix4(m); return g;
}
export const merge = list => { const g = mergeGeometries(list.flat(Infinity), false); if (!g) throw new Error('merge failed'); return mergeVertices(g, 1e-4); };
export const ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
export const rod = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r1, r0, h, n, 1);
export const cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n, 3);
export const ring = (R, r, n = 20, m = 8, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, m, n, arc);
export const lathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);
export const tube = (pts, r, n = 24, m = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, m, false);
