// Little pictures of each cloth for the basket, drawn with the same shader as the quilt.
import * as THREE from 'three';
import { NOISE } from './glsl.js';
import { FABRIC_GLSL } from './quilt.js';
export function makeSwatches(renderer, size = 300) {
  const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType, depthBuffer: false }), out = {}, buf = new Uint8Array(size * size * 4);
  const m = new THREE.ShaderMaterial({ depthTest: false, uniforms: { uId: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: NOISE + 'uniform float uTime;' + FABRIC_GLSL + `varying vec2 vU; uniform float uId; void main(){ vec2 u=(vU-.5)*1.08+.5; vec2 q=(u-.5)*2.; float along=abs(q.x)>abs(q.y)?q.y:q.x; float z=.035*abs(fract(along*9.)-.5)*2.; if(max(abs(q.x),abs(q.y))>.985-z){ gl_FragColor=vec4(0.); return; }
      vec3 c; float h,gl,fz; vec2 p=(u-.5)*2.5; fabric(int(uId+.5),u,p,.37,0.,0.,c,h,gl,fz); h+=.05*(fbm(p*1.1+uId)-.5); vec2 g=vec2(dFdx(h),dFdy(h))/length(vec2(dFdx(p.x),dFdy(p.y)))*1.4; vec3 N=normalize(vec3(-g,1.)); vec3 L=normalize(vec3(.62,.55,.62)); float d=max(0.,dot(N,L)); c=c*(vec3(1.55,1.12,.76)*d+vec3(.22,.17,.19)); c+=gl*pow(max(0.,dot(N,normalize(L+vec3(0,0,1)))),40.)*vec3(1.,.85,.6)*.5; c*=1.-.25*dot(q,q)*.5; c=c*1.25/(1.+c*.35); gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.); }` });
  const sc = new THREE.Scene(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const me = new THREE.Mesh(g, m); me.frustumCulled = false; sc.add(me); const cam = new THREE.Camera(), cv = document.createElement('canvas'); cv.width = cv.height = size; const cx = cv.getContext('2d'); renderer.setClearColor(0, 0);
  for (let id = 1; id <= 12; id++) { m.uniforms.uId.value = id; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, size, size, buf); const im = cx.createImageData(size, size); for (let y = 0; y < size; y++) im.data.set(buf.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4); cx.putImageData(im, 0, 0); out[id] = cv.toDataURL('image/png'); }
  renderer.setClearColor(0x0a0706, 1); renderer.setRenderTarget(null); rt.dispose(); return out;
}
