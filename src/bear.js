// Bear. Head on the pillow, two paws over the sheet, fast asleep.
import * as THREE from 'three';
import { furMat, furMesh, softMat, cast } from './materials.js';
import { blob, part, merge, ball, tube, linear } from './blob.js';
import { U, bodyH } from './world.js';

const FUR = '#a8703c', DARK = '#8a5529', PALE = '#e3bf8c', EAR = '#b9785f';

export function makeBear() {
  const root = new THREE.Group(); root.position.set(0, 7.0, -20.2); root.rotation.set(-.30, .10, .13, 'YXZ');
  const near = (x, y, z, a, r) => Math.max(0, 1 - Math.hypot(x - a[0], y - a[1], z - a[2]) / r);
  const headGeo = blob([
    { t: 'e', p: [0, .25, 0], r: [4.25, 3.75, 3.6], c: FUR, k: .8 },
    { t: 'e', p: [2.35, -1.15, 1.35], r: [2.05, 1.8, 1.9], c: FUR, k: 1.0 }, { t: 'e', p: [-2.35, -1.15, 1.35], r: [2.05, 1.8, 1.9], c: FUR, k: 1.0 },
    { t: 'e', p: [0, -1.0, 3.25], r: [1.75, 1.30, 1.55], c: PALE, k: .75, w: 1.3 },
    { t: 'e', p: [.72, -1.42, 3.9], r: [.95, .78, .95], c: PALE, k: .4 }, { t: 'e', p: [-.72, -1.42, 3.9], r: [.95, .78, .95], c: PALE, k: .4 },
    { t: 'e', p: [0, .55, 3.35], r: [.95, 1.1, .8], c: '#bb8450', k: .9 },
    { t: 'e', p: [1.55, 1.25, 2.75], r: [1.05, .8, .75], c: '#b67d49', k: .7 }, { t: 'e', p: [-1.55, 1.25, 2.75], r: [1.05, .8, .75], c: '#b67d49', k: .7 },
    { t: 'e', p: [3.15, 3.25, -.25], r: [1.45, 1.45, .75], c: DARK, k: .55 }, { t: 'e', p: [-3.15, 3.25, -.25], r: [1.45, 1.45, .75], c: DARK, k: .55 },
    { t: 'e', p: [3.12, 3.2, .52], r: [.86, .86, .36], c: EAR, k: .3, w: 2.2 }, { t: 'e', p: [-3.12, 3.2, .52], r: [.86, .86, .36], c: EAR, k: .3, w: 2.2 },
    { t: 'e', p: [0, -3.4, -1.6], r: [4.4, 3.0, 3.4], c: FUR, k: 1.2 },
  ], .215, { tweak: (x, y, z, o, n) => {
    let L = .50; const face = near(Math.abs(x), y, z, [1.62, .55, 3.35], 1.5), nose = near(x, y, z, [0, -.25, 4.8], 1.35), muz = near(x, y, z, [0, -1.0, 3.9], 2.3);
    L *= 1 - .55 * Math.min(1, face * 1.4) - .0; L *= 1 - .62 * Math.min(1, muz * 1.6); L *= 1 - .75 * Math.min(1, nose * 1.6);
    const cheek = near(Math.abs(x), y, z, [3.4, -1.6, 1.8], 1.9); L += .22 * cheek; if (y > 2.6 && Math.abs(x) > 1.8) L *= .8;
    o[3] = L; o[4] = 0; o[5] = 0; o[6] = y > 2.2 && Math.abs(x) > 1.7 ? Math.sign(x) * Math.min(1, (y - 2.2) / 1.1) * Math.min(1, (Math.abs(x) - 1.7) / .5) : 0;
    const bl = near(Math.abs(x), y, z, [2.45, -.45, 3.1], 1.05), b = linear('#d98063'); for (let i = 0; i < 3; i++) o[i] += (b[i] - o[i]) * bl * .55;   // rosy cheeks
    const v = Math.max(0, n[1]) * .12 + .94; for (let i = 0; i < 3; i++) o[i] *= v;
  } });
  const F = headGeo.userData.field;
  const mat = furMat({ shells: 24, len: 1, dens: 9.5, curl: 1.1, comb: [0, -.55, -.35], ears: true });
  const head = furMesh(headGeo, mat); root.add(head);
  const onFace = (x, y, off) => { let z = 7; for (let i = 0; i < 90; i++) { const d = F.d(x, y, z); if (d < .004) break; z -= Math.max(.004, d * .8); } return [x, y, z + off]; };

  // face: shiny nose, sleepy eyes, small smile
  const hard = softMat({});
  const nose = part(ball(1, 26, 18), '#2a1a17', [.1, .75, 0, 0], { p: [0, -.22, 4.72], s: [.66, .46, .42], r: [-.15, 0, 0] });
  const line = (pts, r, c = '#2b1812') => part(tube(pts, r, 26, 8), c, [.5, .1, 0, 0]);
  const mouth = []; for (const s of [-1, 1]) { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push(onFace(s * (.03 + t * .98), -1.28 - Math.sin(t * Math.PI * .8) * .36 + t * .12, .17)); } mouth.push(line(p, .05)); }
  { const p = []; for (let i = 0; i <= 5; i++) p.push(onFace(0, -.62 - i / 5 * .66, .15)); mouth.push(line(p, .045)); }
  const face = cast(new THREE.Mesh(merge([nose, ...mouth]), hard)); root.add(face);
  const lids = new THREE.Group(), eyes = new THREE.Group();
  for (const s of [-1, 1]) {
    const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 2 - 1; p.push(onFace(s * 1.62 + t * .62, .62 - (1 - t * t) * .30 + (s * t > 0 ? .05 * t * s : 0), .34)); }
    const g = [line(p, .095)]; for (const t of [.55, .82]) { const i = Math.round((s * t + 1) / 2 * 14), a = p[i]; g.push(line([a, [a[0] + s * .16, a[1] - .14, a[2] + .05], [a[0] + s * .34, a[1] - .17, a[2] + .02]], .055)); }
    lids.add(new THREE.Mesh(merge(g), hard));
    const e = new THREE.Group(), q = onFace(s * 1.60, .52, 0); e.position.set(...q);
    e.add(new THREE.Mesh(merge([part(ball(.40, 24, 18), '#1c0f0b', [0, 1, 0, 0], { s: [1, 1.08, .55] }), part(ball(.095, 12, 10), '#ffffff', [0, 0, .7, 0], { p: [.10, .19, .185] }), part(ball(.042, 10, 8), '#ffffff', [0, 0, .4, 0], { p: [-.12, -.12, .20] })]), hard));
    e.lookAt(new THREE.Vector3(q[0] * 1.35, q[1] * 1.0, q[2] + 8)); eyes.add(e);
  }
  eyes.visible = false; root.add(lids, eyes);

  // paws resting on the sheet
  const pawGeo = blob([
    { t: 'c', a: [0, -1.3, -2.4], b: [0, .0, -.4], ra: 1.4, rb: 1.4, c: FUR, k: .6 }, { t: 'e', p: [0, -.05, .5], r: [1.55, 1.0, 1.35], c: FUR, k: .6 },
    ...[-1.02, -.35, .35, 1.02].map((x, i) => ({ t: 'e', p: [x, -.18, 1.55 + (i % 3 ? .16 : 0)], r: [.46, .50, .55], c: '#b67d49', k: .22 })),
  ], .18, { tweak: (x, y, z, o) => { o[3] = .34 * (1 - .45 * Math.max(0, Math.min(1, z - .6))); o[4] = o[5] = o[6] = 0; } });
  const pawMat = furMat({ shells: 18, len: 1, dens: 10, curl: .9, comb: [0, -.5, .3] }), paws = [];
  for (const s of [-1, 1]) { const m = furMesh(pawGeo, pawMat); m.position.set(s * 5.9, 4, -16.4); m.rotation.set(.34, -s * .22, s * .06); m.scale.setScalar(1.0); paws.push(m); }

  let tw = 0, side = 0, smile = 0; const api = {
    root, paws, head, wake: 0, nuzzle: 0,
    twitch(s = Math.random() < .5 ? 0 : 1) { tw = 1; side = s; },
    update(dt, t) {
      const b = U.uBreath.value; tw = Math.max(0, tw - dt * 1.6);
      const w = Math.sin(tw * 22) * tw * .30, u = mat.uniforms.uTwitch.value; u.x = side ? w : 0; u.y = side ? 0 : w;
      api.nuzzle = Math.max(0, api.nuzzle - dt * .8);
      root.position.y = 7.0 + b * .13 + api.wake * .55; root.rotation.x = -.30 - b * .012 + api.wake * .10; root.rotation.z = .13 * (1 - api.wake * .75) + Math.sin(api.nuzzle * 12) * api.nuzzle * .035;
      face.scale.setScalar(1); face.position.z = Math.max(0, -b) * .015;
      const o = Math.max(0, Math.min(1, api.eyes ?? 0)); eyes.visible = o > .02; lids.visible = o < .5; eyes.children.forEach(e => { e.scale.y = Math.max(.05, o); });
      for (const p of paws) p.position.y = bodyH(p.position.x, p.position.z + 1) + .72 + b * .03;
    },
  };
  api.eyes = 0;
  return api;
}
