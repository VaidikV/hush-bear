// Camera, lights, shadow and the render loop's drawing half.
import * as THREE from 'three';
import { U, syncPatches } from './world.js';
import { CAST } from './materials.js';
import { makePost } from './post.js';

const mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function makeStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
  renderer.autoClear = true; renderer.info.autoReset = false; renderer.setClearColor(0x0a0706, 1);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .4, 150), post = makePost(renderer);
  const S = 2560, sm0 = new THREE.WebGLRenderTarget(S, S, { depthBuffer: true, generateMipmaps: false }); const dt = new THREE.DepthTexture(S, S, THREE.UnsignedIntType);
  dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter; sm0.depthTexture = dt; U.uShadow.value = dt;
  const key = new THREE.PerspectiveCamera(98, 1, 3, 70); key.layers.set(CAST); const bias = U.uKeyMat.value;
  const c = (o, r, g, b) => o.value.setRGB(r, g, b, THREE.LinearSRGBColorSpace), LAMP = new THREE.Vector3(16.6, 11.2, -13.2), SUN = new THREE.Vector3(-30, 27, -30);
  let scale = 1, frameNo = 0; const at = new THREE.Vector3();
  const st = {
    still: false,    renderer, scene, camera, post, lampLevel: 1, warm: 0, dawn: 0, focus: 20, aperture: 1, fade: 1, exposure: 1,
    resize() { const dpr = Math.min(window.devicePixelRatio || 1, 2) * scale; const w = Math.max(64, Math.round(innerWidth * dpr)), h = Math.max(64, Math.round(innerHeight * dpr)); renderer.setSize(w, h, false); post.size(w, h); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); },
    setScale(s) { scale = s; st.resize(); }, get scale() { return scale; },
    light(t) { // lamp by night; it goes out, then the sun takes over
      const d = st.dawn, w = st.warm, out = 1 - sm(.18, .42, d), sun = sm(.46, 1, d), lamp = sun <= 0; const k = lamp ? (1.62 + .22 * w) * out * st.lampLevel * (1 + .012 * Math.sin(t * 7.3) + .01 * Math.sin(t * 13.1)) : 1.9 * sun;
      U.uKeyPos.value.copy(lamp ? LAMP : SUN); U.uKeyFall.value = lamp ? 1 : 0; U.uShadowSoft.value = lamp ? 1 : .6;
      lamp ? c(U.uKeyCol, 2.05 * k, 1.02 * k, .40 * k) : c(U.uKeyCol, 1.75 * k, 1.22 * k, .72 * k);
      const mo = mix(mix(1, .8, w), .55, sm(.1, .6, d)); c(U.uMoonCol, .15 * mo + .22 * sm(.1, .4, d), .23 * mo + .13 * sm(.1, .4, d), .46 * mo + .10 * sm(.1, .4, d));
      const a = mix(1.15, 1.45, w); c(U.uAmbTop, mix(.150 * a, .50, sun), mix(.108 * a, .46, sun), mix(.112 * a, .46, sun)); c(U.uAmbBot, mix(.17 * a, .34, sun), mix(.080 * a, .22, sun), mix(.044 * a, .14, sun));
      U.uWarm.value = w; U.uDawn.value = d;
      key.position.copy(U.uKeyPos.value); key.fov = lamp ? 98 : 42; key.near = lamp ? 4 : 18; key.far = lamp ? 48 : 95; key.lookAt(lamp ? -1.5 : 0, lamp ? .5 : 1, lamp ? -4.5 : -3); key.updateProjectionMatrix(); key.updateMatrixWorld(); key.matrixWorldInverse.copy(key.matrixWorld).invert(); bias.multiplyMatrices(key.projectionMatrix, key.matrixWorldInverse);
    },
    draw(t) {
      st.light(t); syncPatches(); renderer.info.reset();
      const all = []; scene.traverse(o => { if (o.isMesh) all.push(o); });
      if (st.still || frameNo++ % 2 === 0) { // the shadow picture is refreshed every other frame
        const mats = []; for (const o of all) { const cast = o.layers.isEnabled(CAST) && o.material.userData.depth; mats.push(o.material); if (cast) { o.material = cast; if (o.userData.fur) o.geometry.instanceCount = 1; } }
        renderer.setRenderTarget(sm0); renderer.clear(); renderer.render(scene, key); all.forEach((o, i) => { o.material = mats[i]; });
      }
      for (const o of all) if (o.userData.fur) { // fur far away needs fewer layers
        const d = o.getWorldPosition(at).distanceTo(camera.position), n = o.material.userData.shells, k = n > 17 ? (d > 27 ? .62 : d > 20 ? .8 : 1) : (d > 24 ? .4 : d > 15 ? .6 : 1); o.geometry.instanceCount = Math.max(5, Math.round(n * k)); }
      renderer.setRenderTarget(post.main); renderer.render(scene, camera);
      const o = post.out; o.uTime.value = t; o.uWarm.value = Math.max(st.warm, sm(.5, 1, st.dawn)); o.uDawn.value = st.dawn; o.uFade.value = st.fade; o.uExp.value = st.exposure; post.focus.uFocus.value = st.focus; post.focus.uApt.value = st.aperture; post.render(camera);
    },
  };
  return st;
}
