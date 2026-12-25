// You: a mouse with a thimble hat, a red scarf and one good needle.
import * as THREE from 'three';
import { quiltH, quiltN, U } from './world.js';
import { furMat, furMesh, softMat, cast } from './materials.js';
import { blob, part, merge, ball, rod, ring, lathe, tube, linear } from './blob.js';

export function makeMouse() {
  const S = 1.42, g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.scale.setScalar(S);
  const FUR = '#cdb08e', BELLY = '#fbf0dc', PINK = '#e59c92', soft = softMat({});
  const fur = furMat({ shells: 16, len: 1, dens: 42, curl: .7, comb: [0, -.6, -.3] });
  const paint = L => ({ tweak: (x, y, z, o) => { o[3] *= L; o[4] = o[5] = o[6] = 0; } });
  const trunk = furMesh(blob([
    { t: 'e', p: [0, .33, -.02], r: [.31, .33, .29], c: FUR, k: .1 }, { t: 'e', p: [0, .32, .13], r: [.225, .26, .21], c: BELLY, k: .07, w: 3 },
    { t: 'c', a: [0, .5, 0], b: [0, .66, .03], ra: .19, rb: .15, c: FUR, k: .12 }, { t: 'e', p: [.15, .07, .12], r: [.095, .065, .15], c: PINK, k: .05, m: [.25] }, { t: 'e', p: [-.15, .07, .12], r: [.095, .065, .15], c: PINK, k: .05, m: [.25] },
  ], .03, paint(.075)), fur);
  body.add(trunk);
  const head = new THREE.Group(); head.position.set(0, .70, .04); body.add(head);
  const hg = blob([
    { t: 'e', p: [0, .13, 0], r: [.275, .245, .26], c: FUR, k: .1 }, { t: 'e', p: [.13, .06, .10], r: [.15, .13, .15], c: '#dcc3a3', k: .1 }, { t: 'e', p: [-.13, .06, .10], r: [.15, .13, .15], c: '#dcc3a3', k: .1 },
    { t: 'e', p: [0, .065, .25], r: [.115, .095, .15], c: BELLY, k: .1, m: [.5] },
  ], .026, { tweak: (x, y, z, o) => { const e = Math.max(0, 1 - Math.hypot(Math.abs(x) - .125, y - .175, z - .235) / .13); o[3] *= .062 * (1 - .8 * e); o[4] = o[5] = o[6] = 0; } });
  head.add(furMesh(hg, fur));
  const ears = []; for (const s of [-1, 1]) {
    const e = furMesh(blob([{ t: 'e', p: [0, .14, 0], r: [.185, .19, .05], c: '#bd9f7e', k: .04 }, { t: 'e', p: [0, .14, .035], r: [.135, .14, .032], c: PINK, k: .03, w: 3, m: [.25] }], .026, paint(.035)), fur);
    e.position.set(s * .225, .255, -.04); e.rotation.set(-.12, s * .35, -s * .50); head.add(e); ears.push(e);
  }
  const bits = [part(ball(.042, 12, 10), '#e07f7a', [.1, .5, 0, 0], { p: [0, .10, .405] })];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) bits.push(part(rod(.0035, .002, .26, 4), '#f6ead8', [0, 0, .15, 0], { p: [s * .20, .055 + i * .022, .30], r: [0, s * .35, s * (1.42 + (i - 1) * .22)] }));
  bits.push(part(tube([[-.05, .02, .355], [-.02, .006, .372], [0, .022, .378], [.02, .006, .372], [.05, .02, .355]], .007, 12, 5), '#6b3a33', [.2, 0, 0, 0]));
  head.add(cast(new THREE.Mesh(merge(bits), soft)));
  const eyes = new THREE.Group(); for (const s of [-1, 1]) { const e = new THREE.Mesh(merge([part(ball(.052, 16, 12), '#150c0a', [0, 1, 0, 0], { s: [.92, 1.12, .8] }), part(ball(.016, 8, 6), '#ffffff', [0, 0, .5, 0], { p: [.016, .024, .037] })]), soft); e.position.set(s * .125, .175, .238); e.rotation.y = s * .42; eyes.add(e); } head.add(eyes);
  const shut = new THREE.Group(); for (const s of [-1, 1]) { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * 2 - 1; p.push([t * .06, -(1 - t * t) * .032, -t * t * .012]); } const e = new THREE.Mesh(part(tube(p, .010, 14, 6), '#2b1610', [.3, 0, 0, 0]), soft); e.position.set(s * .125, .178, .285); e.rotation.y = s * .42; shut.add(e); } shut.visible = false; head.add(shut);
  // thimble
  const dim = (x, y, z, a) => { if (y < .06) return y > .035 ? linear('#8d8a86') : a; const t = Math.atan2(x, z) * 9 / Math.PI, r = Math.round((y - .06) / .035), u = t + (r % 2) * .5; return a; };
  const th = [part(lathe([[.165, 0], [.182, .012], [.182, .034], [.163, .046], [.152, .15], [.128, .20], [.06, .222], [0, .224]], 32), '#cfc9bf', [0, .85, 0, 0], { fn: dim })];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) { const a = (i + (r % 2) * .5) / 16 * 6.283, y = .068 + r * .034, R = .1615 - r * .0045; th.push(part(ball(.0105, 6, 5), '#77736f', [0, .4, 0, 0], { p: [Math.sin(a) * R, y, Math.cos(a) * R], s: [1, 1, 1] })); }
  const thimble = cast(new THREE.Mesh(merge(th), soft)); thimble.position.set(.02, .335, -.02); thimble.rotation.set(-.12, 0, -.16); head.add(thimble);
  // scarf
  const knit = (x, y, z, a) => { const k = Math.sin(Math.atan2(x, z) * 24) * .5 + .5; return a.map(v => v * (.72 + .5 * k)); };
  const scarf = cast(new THREE.Mesh(merge([part(ring(.222, .082, 44, 12), '#c22f2a', [1, 0, 0, 0], { r: [Math.PI / 2 + .08, 0, 0], fn: (x, y, z, a) => a.map(v => v * (.72 + .5 * (Math.sin(Math.atan2(x, y) * 26) * .5 + .5))) })]), soft)); scarf.position.set(0, .635, .03); body.add(scarf);
  const tailS = new THREE.Group(); tailS.position.set(-.13, .60, .29); body.add(tailS); const st = new THREE.BoxGeometry(.12, .30, .045, 3, 8, 2); st.translate(0, -.15, 0); tailS.add(cast(new THREE.Mesh(merge([part(st, '#c22f2a', [1, 0, 0, 0], { fn: (x, y, z, a) => y < -.22 && y > -.27 ? linear('#f0dfc0') : a.map(v => v * (.75 + .4 * (Math.sin(y * 90) * .5 + .5))) }), ...[-.045, -.015, .015, .045].map(x => part(rod(.009, .012, .07, 5), '#c22f2a', [1, 0, 0, 0], { p: [x, -.33, 0] }))]), soft)));
  // arms, needle
  const armG = blob([{ t: 'c', a: [0, 0, 0], b: [0, -.10, .17], ra: .062, rb: .052, c: FUR, k: .04 }, { t: 'e', p: [0, -.115, .205], r: [.05, .045, .055], c: PINK, k: .03, m: [.15] }], .022, paint(.045)), arms = [];
  for (const s of [-1, 1]) { const a = furMesh(armG, fur); a.position.set(s * .225, .50, .06); a.rotation.y = -s * .25; body.add(a); arms.push(a); }
  const nd = new THREE.Group(); nd.add(cast(new THREE.Mesh(merge([part(rod(.004, .017, .30, 8), '#dfe3e6', [0, 1, .06, 0], { p: [0, -.50, 0] }), part(rod(.017, .020, .68, 8), '#dfe3e6', [0, 1, .06, 0], { p: [0, -.01, 0] }), part(ring(.026, .0095, 14, 6), '#dfe3e6', [0, 1, .06, 0], { p: [0, .36, 0], s: [.8, 1.8, 1] })]), soft))); body.add(nd);
  // tail
  const TN = 18, tg = part(new THREE.CylinderGeometry(.030, .030, 1, 8, TN), PINK, [.4, .05, 0, 0]); const base = tg.attributes.position.array.slice(); const tail = cast(new THREE.Mesh(tg, soft)); tail.frustumCulled = false; body.add(tail);
  // thread from the needle to the last stitch
  const CN = 22, cg = part(new THREE.CylinderGeometry(1, 1, 1, 6, CN), '#ffffff', [.8, 0, 0, 0]); const cb = cg.attributes.position.array.slice(); const thread = cast(new THREE.Mesh(cg, softMat({}))); thread.frustumCulled = false; const v = new THREE.Vector3(), eye = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);

  const m = {
    group: g, thread, x: -1.2, z: 4.6, face: .4, mode: 'idle', target: null, speed: 0, onArrive: null, step: 0, poke: 0, anchor: null, slack: 1, sleep: 0, cheer: 0, look: null, onStep: null, blink: 2, lift: 0, arms,
    goTo(x, z, cb) { m.target = { x: Math.max(-11.4, Math.min(11.4, x)), z: Math.max(-14.2, Math.min(11.4, z)) }; m.onArrive = cb || null; m.mode = 'walk'; m.best = 1e9; m.stuck = 0; m.idleT = 0; },
    setThread(c) { const a = linear(c), k = cg.attributes.color; for (let i = 0; i < k.count; i++) k.setXYZ(i, ...a); k.needsUpdate = true; },
    stab() { m.poke = 1; }, idleT: 0,
    update(dt, t) {
      let mv = 0;
      if (m.mode === 'walk' && m.target) {
        const dx = m.target.x - m.x, dz = m.target.z - m.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
        let da = want - m.face; da = Math.atan2(Math.sin(da), Math.cos(da)); m.face += da * Math.min(1, dt * 11);
        const sp = Math.min(6.2, 1.2 + d * 2.6) * Math.max(.15, Math.cos(da)); m.speed += (sp - m.speed) * Math.min(1, dt * 8); const s = Math.min(d, m.speed * dt); m.x += dx / (d || 1) * s; m.z += dz / (d || 1) * s; mv = m.speed / 6; let hit = false; for (const o of m.solids || []) if (o.solid && o.age > .5) { const ex = m.x - o.x, ez = m.z - o.z, l = Math.hypot(ex, ez) || .01; if (l < o.solid) { const k = o.solid - l, side = (dx * ez - dz * ex) > 0 ? 1 : -1; m.x += ex / l * k + (ez / l) * side * dt * -1.8; m.z += ez / l * k - (ex / l) * side * dt * -1.8; hit = true; } }
        m.stuck = d < (m.best ?? 1e9) - .02 ? 0 : (m.stuck || 0) + dt; m.best = Math.min(m.best ?? 1e9, d);
        if (d < .06 || (hit && Math.hypot(m.target.x - m.x, m.target.z - m.z) < .9 && m.stuck > .5) || m.stuck > 2.2) { m.mode = 'idle'; m.speed = 0; m.target = null; const c = m.onArrive; m.onArrive = null; c && c(); }
      } else if (m.want !== undefined && m.want !== null) { let da = m.want - m.face; da = Math.atan2(Math.sin(da), Math.cos(da)); m.face += da * Math.min(1, dt * 12); }
      if (m.mode === 'idle') m.idleT += dt; 
      const p0 = m.step; m.step += dt * (mv > .02 ? 9 + mv * 7 : 0); if (Math.floor(m.step / Math.PI) !== Math.floor(p0 / Math.PI) && m.onStep) m.onStep(mv);
      const hop = Math.abs(Math.sin(m.step)) * Math.min(1, mv * 1.8); m.poke = Math.max(0, m.poke - dt * 5); m.cheer = Math.max(0, m.cheer - dt * .8);
      const ch = m.cheer > 0 ? Math.abs(Math.sin(m.cheer * 13)) * Math.min(1, m.cheer * 2) : 0;
      U.uDent.value.set(m.x, m.z, .62, .16 - .08 * hop - ch * .12);
      const y = quiltH(m.x, m.z) + .02 + hop * .17 + ch * .55 + m.lift; quiltN(m.x, m.z, n, .3); n.lerp(up, .45 + .5 * m.sleep).normalize();
      g.position.set(m.x, y, m.z); q.setFromUnitVectors(up, n); q2.setFromAxisAngle(up, m.face); g.quaternion.copy(q).multiply(q2);
      const sl = m.sleep, br = Math.sin(t * 2.1) * .012 * (1 + sl * 1.5), sq = hop * .10 - m.poke * .07 + ch * .08;
      body.scale.set(S * (1 - sq * .5 + br + sl * .10), S * (1 + sq + br - sl * .26), S * (1 - sq * .5 + br + sl * .14)); body.rotation.set(mv * .20 + m.poke * .16 + sl * .05, 0, Math.sin(m.step) * .07 * mv);
      let hy = 0, hx = 0; if (m.look && !sl) { const a = Math.atan2(m.look.x - m.x, m.look.z - m.z) - m.face; hy = Math.max(-.8, Math.min(.8, Math.atan2(Math.sin(a), Math.cos(a)))); hx = -.12; } else if (!sl && mv < .05 && m.mode !== 'sew') { hy = Math.sin(t * .37) * Math.sin(t * .23 + 1) * .5; }
      head.rotation.y += (hy - head.rotation.y) * Math.min(1, dt * 5); head.rotation.x = hx - mv * .16 + (m.mode === 'sew' ? .22 : 0) + sl * .12; head.rotation.z = sl * .30 + Math.sin(t * .8) * .025; head.position.y = .70 - sl * .20; head.position.z = .04 + sl * .15;
      m.blink -= dt; if (m.blink < -.13) m.blink = 1.6 + Math.random() * 4; const cl = m.blink < 0 || sl > .5; eyes.visible = !cl; shut.visible = cl;
      const tw = Math.max(0, Math.sin(t * .9) - .96) * 8 * Math.sin(t * 40); ears[0].rotation.x = -.12 - mv * .35 + tw; ears[1].rotation.x = -.12 - mv * .35; ears[0].rotation.z = .50 + sl * .3; ears[1].rotation.z = -.50 - sl * .3;
      tailS.rotation.set(-mv * .9 - .12 + Math.sin(t * 1.4) * .05 - ch * .6, 0, Math.sin(m.step) * .2 * mv);
      if (sl > .3) { nd.position.set(.62, .05, -.10); nd.rotation.set(1.52, 0, .25); } else if (m.mode === 'sew') { const k = Math.sin(m.poke * Math.PI); nd.position.set(.21, .60 - k * .22, .30 + k * .05); nd.rotation.set(.35 + k * .15, 0, -.35 + k * .3); } else { nd.position.set(.36, .60, .20); nd.rotation.set(-.30 + Math.sin(m.step) * .05 * mv, 0, -.30); }
      arms[1].rotation.x = m.mode === 'sew' ? -.75 + m.poke * .5 : -.45; arms[0].rotation.x = m.mode === 'sew' ? -.4 : (ch ? -2.2 : Math.sin(m.step) * .7 * mv + .1);
      // tail curve
      const P = tg.attributes.position, wag = t * 2.0 + m.step * .5;
      for (let i = 0; i < P.count; i++) { const k = base[i * 3 + 1] + .5, r = 1 - k * .72, a = -Math.PI / 2; const cx = Math.sin(wag + k * 3.2) * .22 * k + sl * Math.sin(k * 2.6) * .65, cz = -.24 - k * .75 * (1 - sl * .55) + sl * k * k * .5, cy = .13 + .42 * k * k * (1 - sl) - .05 * k * sl - .04; P.setXYZ(i, cx + base[i * 3] * r, cy + base[i * 3 + 2] * r, cz); }
      P.needsUpdate = true; tg.computeVertexNormals();
      // thread
      thread.visible = !!m.anchor && sl < .3; if (thread.visible) {
        g.updateMatrixWorld(true); eye.set(0, .36, 0); nd.localToWorld(eye); const a = m.anchor, L = Math.hypot(eye.x - a.x, eye.z - a.z), sag = m.slack * (.20 + L * .16), T = cg.attributes.position;
        for (let i = 0; i < T.count; i++) { const k = cb[i * 3 + 1] + .5; let x = a.x + (eye.x - a.x) * k + Math.sin(k * 6 + t) * .05 * m.slack * k * (1 - k) * 4, z = a.z + (eye.z - a.z) * k + Math.cos(k * 5 + t * .8) * .06 * m.slack * k * (1 - k) * 4; const ha = quiltH(a.x, a.z), hh = quiltH(x, z) + .035; let yy = ha + (eye.y - ha) * k * k - sag * 4 * k * (1 - k) * .5; yy = Math.max(yy, hh); T.setXYZ(i, x + cb[i * 3] * .021, yy + cb[i * 3 + 2] * .021, z + cb[i * 3 + 2] * .008); }
        T.needsUpdate = true; cg.computeVertexNormals();
      }
    },
  };
  return m;
}
