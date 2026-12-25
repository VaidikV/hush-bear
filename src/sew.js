// Sewing a scrap down: the chalk line, the stitches, and turning pointer movement into slots along the seam.
import * as THREE from 'three';
import { quiltH } from './world.js';
import { threadInst, stitchGeo, THREADS } from './quilt.js';
import { part, merge, linear } from './blob.js';

export const N = 40, A = 1.70, RAD = .55; // slots round the patch, half-size of the seam, corner radius
const PATH = (() => { const s = A - RAD, seg = [], q = Math.PI / 2 * RAD, per = 8 * s + 4 * q; for (let i = 0; i < N; i++) { let d = (i + .5) / N * per, k = 0; for (; k < 4; k++) { if (d < 2 * s) break; d -= 2 * s; if (d < q) { d += 1e3; break; } d -= q; }
  let x, z, a; if (d < 1e3) { x = -s + d; z = -A; a = 0; } else { const t = (d - 1e3) / RAD; x = s + Math.sin(t) * RAD; z = -s - Math.cos(t) * RAD; a = t; } const c = Math.cos(k * Math.PI / 2), n = Math.sin(k * Math.PI / 2); seg.push({ x: x * c - z * n, z: x * n + z * c, a: a + k * Math.PI / 2 }); } return seg; })();

export function makeSewing(scene) {
  const stitches = threadInst(stitchGeo(), 12 * N, { twist: 70 }), sp = stitches.geometry.attributes.aPop, chalk = threadInst(merge([part(new THREE.CapsuleGeometry(.030, .17, 3, 7), '#fff3df', [1, 0, 0, 0], { r: [0, 0, Math.PI / 2], s: [1, .45, 1] })]), N, { twist: 0 }), cp = chalk.geometry.attributes.aPop;
  scene.add(stitches, chalk); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(), pops = []; for (let i = 0; i < 12 * N; i++) stitches.setMatrixAt(i, M);
  const place = (inst, i, x, z, a, s = 1) => { const dx = Math.cos(a) * .16, dz = Math.sin(a) * .16; const t = Math.atan2(quiltH(x + dx, z + dz) - quiltH(x - dx, z - dz), .32); e.set(0, -a, t, 'YXZ'); q.setFromEuler(e); inst.setMatrixAt(i, M.compose(new THREE.Vector3(x, .012, z), q, new THREE.Vector3(s, s, s))); inst.instanceMatrix.needsUpdate = true; };
  const S = {
    p: null, filled: [], queue: [], last: -1, off: null, at: null, count: 0, slot: i => ({ x: S.p.x + PATH[i].x, z: S.p.z + PATH[i].z, a: PATH[i].a }),
    begin(p) { S.p = p; S.filled = new Array(N).fill(false); S.off = new Array(N).fill(0); S.queue = []; S.last = -1; S.at = null; S.count = 0; for (let i = 0; i < N; i++) { const s = S.slot(i); place(chalk, i, s.x, s.z, s.a); cp.array[i] = 0; pops.push({ at: cp, i, t: -i * .018, to: 1 }); } cp.needsUpdate = true; },
    nearest(x, z) { let b = -1, d = 1e9; for (let i = 0; i < N; i++) { const s = S.slot(i), v = Math.hypot(s.x - x, s.z - z); if (v < d) { d = v; b = i; } } return { i: b, d }; },
    side(i, x, z) { const s = S.slot(i); return Math.max(-.17, Math.min(.17, (x - s.x) * -Math.sin(s.a) + (z - s.z) * Math.cos(s.a))); },
    push(i, off) { i = (i + N) % N; if (!S.filled[i] && !S.queue.includes(i)) { S.queue.push(i); S.off[i] = off; } S.last = i; },
    // walk the seam from the last queued slot to this one
    drawTo(i, off) { if (S.last < 0) { S.push(i, off); return; } let f = (i - S.last + N) % N, b = (S.last - i + N) % N, dir = f <= b ? 1 : -1; const open = (d, n) => { let c = 0; for (let k = 1; k <= n; k++) { const j = (S.last + d * k + N * 2) % N; if (!S.filled[j] && !S.queue.includes(j)) c++; } return c; }; if (dir > 0 ? !open(1, f) && open(-1, b) && f > 2 : !open(-1, b) && open(1, f) && b > 2) dir = -dir;
      const n = dir > 0 ? f : b, o0 = S.off[S.last] || 0, l = S.last; for (let k = 1; k <= n; k++) S.push(l + dir * k + N, o0 + (off - o0) * k / n + (n > 3 ? (Math.random() - .5) * .07 : 0)); },
    nextOpen() { if (S.last < 0) return 0; for (let k = 1; k <= N; k++) { const j = (S.last + k) % N; if (!S.filled[j] && !S.queue.includes(j)) return j; } return -1; },
    put(i, instant) { const s = S.slot(i), o = S.off[i], x = s.x - Math.sin(s.a) * o, z = s.z + Math.cos(s.a) * o; const wob = Math.max(-.3, Math.min(.3, o * 1.2)) * (i % 2 ? 1 : -.6); const id = S.p.wornIndex * N + i; place(stitches, id, x, z, s.a + wob); stitches.setColorAt(id, col.setRGB(...linear(THREADS[S.p.fabric]), THREE.LinearSRGBColorSpace)); stitches.instanceColor.needsUpdate = true; S.filled[i] = true; S.count++; if (instant) { sp.array[id] = 1; sp.needsUpdate = true; } else { pops.push({ at: sp, i: id, t: 0, to: 1 }); pops.push({ at: cp, i, t: 0, to: 0 }); } S.at = { x, z, a: s.a }; return S.at; },
    done: () => S.count >= N,
    end() { for (let i = 0; i < N; i++) cp.array[i] = 0; cp.needsUpdate = true; S.p = null; },
    clear() { sp.array.fill(0); sp.needsUpdate = true; pops.length = 0; for (let i = 0; i < N; i++) cp.array[i] = 0; cp.needsUpdate = true; },
    update(dt) { for (let k = pops.length - 1; k >= 0; k--) { const o = pops[k]; o.t += dt; if (o.t < 0) continue; const u = Math.min(1, o.t / .28); o.at.array[o.i] = o.to ? Math.max(.02, 1 - Math.pow(1 - u, 3) + Math.sin(u * Math.PI) * .45) : 1 - u; o.at.needsUpdate = true; if (u >= 1) pops.splice(k, 1); } },
  };
  return S;
}
