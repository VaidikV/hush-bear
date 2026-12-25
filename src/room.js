// The bedroom: headboard, pillow, lamp, window, wall, and a string of twelve little lights.
import * as THREE from 'three';
import { U } from './world.js';
import { makeMat, softMat, cast } from './materials.js';
import { part, merge, ball, rod, lathe, tube, ring, linear } from './blob.js';
import { NOISE } from './glsl.js';

const v3 = h => { const c = linear(h); return `vec3(${c.map(x => x.toFixed(4)).join(',')})`; };
const box = (w, h, d, r = .12) => { // softened box
  const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); q.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z))); v.sub(q).normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(q); p.setXYZ(i, v.x, v.y, v.z); } return g;
};
export { box };

export function makeRoom() {
  const g = new THREE.Group(), out = { group: g };
  const wood = softMat({ wood: [.5, 3.2] }), woodV = softMat({ wood: [3.2, .4] }), soft = softMat({});

  // wall
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(110, 60), makeMat({
    vert: 'void surf(out vec3 wp,out vec3 wn){ wp=(modelMatrix*vec4(position,1.)).xyz; wn=normalize(mat3(modelMatrix)*normal); }',
    frag: `void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); vec2 p=vW.xy*.42; vec2 q=vec2(p.x,p.y+.5*mod(floor(p.x),2.)); vec2 f=fract(q)-.5; vec3 c=${v3('#3d5a55')};
      float a=atan(f.x,f.y+.12); float st=smoothstep(.02,.008,abs(f.x-.03*sin(f.y*9.)))*step(-.32,f.y)*step(f.y,.2); float lv=0.; for(int i=0;i<4;i++){ float s=mod(float(i),2.)*2.-1.; vec2 g=f-vec2(s*.10,float(i)*.12-.24); g=mat2(.8,s*.6,-s*.6,.8)*g; lv=max(lv,smoothstep(.09,.075,length(g*vec2(1.,2.1)))); }
      float bd=smoothstep(.075,.06,length(f-vec2(.01,.27))); c=mix(c,${v3('#58796c')},max(st,lv)*.75); c=mix(c,${v3('#c89a6a')},bd*.8); c*=.94+.12*vn(vW.xy*3.);
      gl_FragColor=vec4(lightUp(c,N,V,vW,.3,0.,2.1,keyShadow(vW,N,6,ign(gl_FragCoord.xy)*6.283)),1.); }`,
  })); wall.position.set(0, 14, -30); g.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 100).rotateX(-Math.PI / 2), softMat({ wood: [.2, 1] })); part2(floor, '#3a2418'); floor.position.set(0, -9, 0); g.add(floor);
  function part2(m, c) { m.geometry = part(m.geometry, c, [.2, .05, 0, 0]); }

  // bed frame
  const shape = new THREE.Shape(); shape.moveTo(-14.4, -8); shape.lineTo(-14.4, 9.2); shape.bezierCurveTo(-9, 9.4, -8, 13.6, 0, 13.6); shape.bezierCurveTo(8, 13.6, 9, 9.4, 14.4, 9.2); shape.lineTo(14.4, -8);
  const hb = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: true, bevelSize: .35, bevelThickness: .35, bevelSegments: 5, curveSegments: 40 });
  const inner = new THREE.Shape(); inner.moveTo(-12.4, -8); inner.lineTo(-12.4, 7.7); inner.bezierCurveTo(-8, 7.9, -7, 11.9, 0, 11.9); inner.bezierCurveTo(7, 11.9, 8, 7.9, 12.4, 7.7); inner.lineTo(12.4, -8);
  const hb2 = new THREE.ExtrudeGeometry(inner, { depth: .25, bevelEnabled: true, bevelSize: .2, bevelThickness: .2, bevelSegments: 4, curveSegments: 40 });
  g.add(cast(new THREE.Mesh(merge([part(hb, '#8a5230', [.25, .16, 0, 0], { p: [0, 0, -28.0] }), part(hb2, '#9d6239', [.25, .16, 0, 0], { p: [0, 0, -26.75] })]), wood)));
  g.add(cast(new THREE.Mesh(merge([-1, 1].flatMap(s => [part(rod(1, .9, 19, 20), '#7d4829', [.2, .2, 0, 0], { p: [s * 15, 1.5, -27.4] }), part(ball(1.35, 24, 18), '#93592f', [.2, .3, 0, 0], { p: [s * 15, 11.8, -27.4] })])), woodV)));

  // pillow
  const pil = new THREE.SphereGeometry(1, 72, 48), pp = pil.attributes.position;
  for (let i = 0; i < pp.count; i++) { let x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i); const sq = 1 / Math.pow(Math.pow(Math.abs(x), 3.2) + Math.pow(Math.abs(z), 3.2) + Math.pow(Math.abs(y), 2.2) + 1e-6, 1 / 3.2);
    x *= sq; z *= sq; y *= sq; const e = Math.max(Math.abs(x), Math.abs(z)); const c = Math.max(0, 1 - e * e * .8); const dent = Math.exp(-(x * x * 5 + (z - .15) ** 2 * 5)) * .45; const w = .05 * Math.sin(x * 14 + z * 5) * e * e; pp.setXYZ(i, x * 10.8, y * (3.1 * Math.pow(c, .55) + .25) * (1 - (y > 0 ? dent : 0)) + w * 3, z * 6.6); }
  pil.computeVertexNormals(); const pillow = cast(new THREE.Mesh(part(pil, '#b9ab94', [.7, 0, 0, 0]), soft)); pillow.position.set(0, 5.4, -23.0); pillow.rotation.set(.72, 0, 0); g.add(pillow);
  const matt = cast(new THREE.Mesh(part(box(25, 5, 41, .9), '#a2937c', [.6, 0, 0, 0]), soft)); matt.position.set(0, -2.9, -5); g.add(matt);

  // bedside table with lamp, books, mug
  const T = [18.6, 1.6, -15.5], tab = [];
  tab.push(part(box(8, .7, 8, .25), '#7b4a2c', [.2, .2, 0, 0], { p: [T[0], T[1] - .35, T[2]] }), part(box(7, 9, 7, .2), '#6d4027', [.2, .12, 0, 0], { p: [T[0], T[1] - 5.2, T[2]] }));
  g.add(cast(new THREE.Mesh(merge(tab), wood)));
  const lx = 17.6, lz = -16.2, props = [];
  props.push(part(lathe([[0, 0], [1.5, 0], [1.6, .25], [.9, .55], [1.35, 1.6], [1.55, 2.5], [1.2, 3.5], [.5, 4.2], [.32, 5.4], [0, 5.4]], 36), '#c98a5a', [.1, .5, 0, 0], { p: [lx, T[1], lz] }));
  const bk = [['#8c3f3a', .7, .12], ['#d2b06b', .55, -.1], ['#46637a', .62, .2]]; let y = T[1]; for (const [c, h, r] of bk) { props.push(part(box(3.5, h, 2.6, .1), c, [.6, 0, 0, 0], { p: [T[0] - 1.6, y + h / 2, T[2] + 2.3], r: [0, r, 0] }), part(box(3.35, h * .7, 2.66, .04), '#efe3c8', [.4, 0, 0, 0], { p: [T[0] - 1.6 + .1, y + h / 2, T[2] + 2.33], r: [0, r, 0] })); y += h; }
  props.push(part(lathe([[0, 0], [.75, 0], [.85, .15], [.88, 1.5], [.92, 1.6], [.8, 1.6], [.76, .3], [0, .3]], 28), '#e8d9bd', [.1, .45, 0, 0], { p: [T[0] - 1.5, y, T[2] + 2.3] }), part(ring(.42, .11, 18, 8), '#e8d9bd', [.1, .45, 0, 0], { p: [T[0] - 2.45, y + .8, T[2] + 2.5] }), part(rod(.78, .78, .05, 24), '#5d3620', [.1, .5, 0, 0], { p: [T[0] - 1.5, y + 1.3, T[2] + 2.3] }));
  g.add(cast(new THREE.Mesh(merge(props), soft))); out.mug = new THREE.Vector3(T[0] - 1.5, y + 1.5, T[2] + 2.3);
  const shadeMat = makeMat({ side: THREE.DoubleSide, uniforms: { uOn: { value: 1 } }, vert: 'varying vec3 vO; void surf(out vec3 wp,out vec3 wn){ vO=position; wp=(modelMatrix*vec4(position,1.)).xyz; wn=normalize(mat3(modelMatrix)*normal); }',
    frag: `varying vec3 vO; uniform float uOn; void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,V)<0.)N=-N; float t=clamp(vO.y/4.4,0.,1.); float a=atan(vO.x,vO.z); float pl=.5+.5*sin(a*46.); vec3 c=mix(${v3('#e9a05a')},${v3('#f3c98c')},pl); float hot=exp(-pow((t-.42)*2.1,2.));
      float band=smoothstep(.05,.04,abs(t-.03))+smoothstep(.05,.04,abs(t-.97)); vec3 e=mix(vec3(1.,.40,.12),vec3(1.,.66,.30),hot)*(.35+1.55*hot)*(.8+.25*pl)*uOn; e=mix(e,e*.35,min(1.,band)); gl_FragColor=vec4(lightUp(c*.5,N,V,vW,.6,0.,1.,1.)*.5+e,1.); }` });
  const shade = new THREE.Mesh(lathe([[3.1, 0], [2.95, .6], [2.5, 2.4], [2.05, 4.4]], 60), shadeMat); shade.position.set(lx, T[1] + 5.0, lz); g.add(shade); out.lamp = shade; out.lampOn = shadeMat.uniforms.uOn;

  // window
  const W = new THREE.Group(); W.position.set(-21.5, 14, -29.8); g.add(W);
  const view = new THREE.Mesh(new THREE.PlaneGeometry(10, 13), new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uDawn: U.uDawn, uWarm: U.uWarm }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: NOISE + `varying vec2 vUv; uniform float uTime,uDawn,uWarm;
      void main(){ vec2 p=(vUv-.5)*vec2(10.,13.); float d=uDawn; vec3 nt=mix(${v3('#3c5a86')},${v3('#13203f')},smoothstep(-4.,6.,p.y)), dy=mix(${v3('#ffd9a0')},${v3('#9fd0ea')},smoothstep(-3.,6.,p.y)); vec3 dw=mix(${v3('#ff9a6b')},${v3('#5b5f9e')},smoothstep(-4.,5.,p.y)); vec3 c=mix(nt,dw,smoothstep(0.,.45,d)); c=mix(c,dy*1.5,smoothstep(.45,1.,d));
      float mo=length(p-vec2(1.9,3.5)); c+=(1.-smoothstep(0.,.35,d))*(smoothstep(.95,.88,mo)*vec3(1.,.96,.82)*1.5*(.85+.15*vn(p*3.))+.35*exp(-mo*.8)*vec3(.55,.68,1.)); float su=length(p-vec2(-1.6,-1.0+2.6*d)); c+=smoothstep(.4,1.,d)*(smoothstep(.9,.8,su)*3.+1.2*exp(-su*.7))*vec3(1.,.82,.5);
      for(int i=0;i<3;i++){ float f=float(i); float h=-1.6-f*1.35+.9*sin(p.x*(.45+f*.13)+f*2.1)+.25*sin(p.x*1.7+f); float tr=0.; float x=p.x*(1.5-f*.25)+f*3.3; float cx=floor(x); float fx=fract(x)-.5; float th=(.7+.9*h21(vec2(cx,f)))*(.8+f*.35); tr=th*max(0.,1.-abs(fx)*2.6)*step(.35,h21(vec2(cx,f+5.))); float jag=.08*abs(fract(p.y*3.)-.5)*step(.02,tr); vec3 sn=mix(${v3('#8fa9cf')},${v3('#dfe8f5')},f*.3)*(.45+.2*f), gr=mix(${v3('#a9c27a')},${v3('#6f9a4c')},f*.4)*1.15; vec3 hill=mix(sn,gr,smoothstep(.5,1.,d)); vec3 tree=mix(${v3('#27405e')}*(.7+f*.1),mix(${v3('#5d8a48')},${v3('#e9a9b8')},step(.6,h21(vec2(cx,f+9.)))),smoothstep(.5,1.,d));
        c=mix(c,tree,smoothstep(h+tr-jag+.05,h+tr-jag-.05,p.y)*step(.05,tr)); c=mix(c,hill,smoothstep(h+.04,h-.04,p.y)); }
      float sn=0.; for(int i=0;i<4;i++){ float f=float(i); vec2 q=p*(1.1+f*.45)+vec2(sin(uTime*.25+f+p.y*.3)*.5,uTime*(.55+f*.13)); vec2 ic=floor(q); vec2 r=h22(ic+f*17.); sn+=smoothstep(.10,.03,length(fract(q)-.2-r*.6))*step(.35,r.x); } c+=sn*vec3(.75,.85,1.)*.7*(1.-smoothstep(.1,.5,d));
      vec2 e=abs(p)/vec2(5.,6.5); float fr=max(e.x,e.y); float ic=smoothstep(.55,1.05,fr+.35*fbm(p*1.7)-.18)*(1.-d); c=mix(c,vec3(.62,.75,.95)*.8,ic*(.75-.35*uWarm)); gl_FragColor=vec4(c*(.75+.9*d),1.); }` }));
  W.add(view); out.view = view;
  const fr = []; for (const s of [-1, 1]) { fr.push(part(box(.8, 14.4, .8, .12), '#d9cbb2', [.3, .1, 0, 0], { p: [s * 5.3, 0, .2] }), part(box(11.4, .8, .8, .12), '#d9cbb2', [.3, .1, 0, 0], { p: [0, s * 6.8, .2] })); }
  fr.push(part(box(.32, 13, .4, .08), '#d9cbb2', [.3, .1, 0, 0], { p: [0, 0, .15] }), part(box(10, .32, .4, .08), '#d9cbb2', [.3, .1, 0, 0], { p: [0, 1.6, .15] }), part(box(13, .5, 2.2, .15), '#d9cbb2', [.3, .1, 0, 0], { p: [0, -7.2, .9] }));
  W.add(new THREE.Mesh(merge(fr), soft));
  for (const s of [-1, 1]) { const c = new THREE.PlaneGeometry(4.6, 17, 60, 24), q = c.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), yy = q.getY(i), pinch = 1 - .45 * Math.exp(-((yy + 3) ** 2) / 9); q.setXYZ(i, x * pinch + s * (1 - pinch) * 2, yy, Math.sin(x * 5.2 + yy * .06) * .42 * pinch + .5); } c.computeVertexNormals(); const m = new THREE.Mesh(part(c, '#a8483c', [1, 0, 0, 0]), softMat({ double: true })); m.position.set(s * 6.6, .1, .8); W.add(cast(m)); }
  W.add(new THREE.Mesh(part(rod(.2, .2, 19, 12), '#7a4a2a', [.1, .4, 0, 0], { r: [0, 0, Math.PI / 2], p: [0, 8.7, 1.2] }), soft));

  // twelve lights, one for every patch mended
  const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60 * 2 - 1, x = t * 15; const top = 9.9 + 4.3 * Math.pow(Math.max(0, Math.cos(Math.min(1, Math.abs(x) / 11.5) * Math.PI / 2)), 1.2); pts.push([x, top - .85 * Math.abs(Math.sin(t * Math.PI * 3)) + .1, -25.95]); }
  g.add(new THREE.Mesh(part(tube(pts, .06, 160, 6), '#2f3a2e', [.3, 0, 0, 0]), soft)); const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const bulb = new THREE.InstancedMesh(lathe([[0, 0], [.10, .02], [.24, .22], [.27, .42], [.2, .66], [.08, .86], [0, .92]], 16), new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 vN2,vV; varying vec3 vI; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vN2=normalize(mat3(instanceMatrix)*normal); vV=normalize(cameraPosition-w.xyz); vI=instanceColor; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'varying vec3 vN2,vV,vI; void main(){ float f=pow(clamp(dot(normalize(vN2),vV),0.,1.),1.5); gl_FragColor=vec4(vI*(.35+.9*f)+vec3(.05,.045,.04)*(1.-f),1.); }' }), 12);
  bulb.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(36), 3); const M = new THREE.Matrix4(); bulb.userData.pos = [];
  const cols = ['#ffb45e', '#ff8f6b', '#ffd27a', '#8fd0c8', '#ffb45e', '#ff9d9d', '#ffd27a', '#ffb45e', '#a7d59a', '#ff8f6b', '#ffd27a', '#ffb45e'].map(c => new THREE.Color(c)); out.bulbLevel = new Float32Array(12);
  for (let i = 0; i < 12; i++) { const p = cv.getPoint((i + .5) / 12); M.compose(new THREE.Vector3(p.x, p.y + .05, p.z + .1), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI - .15, 0, Math.sin(i * 7) * .2)), new THREE.Vector3(1.15, 1.15, 1.15)); bulb.setMatrixAt(i, M); bulb.userData.pos.push(p.clone()); }
  out.updateBulbs = t => { for (let i = 0; i < 12; i++) { const l = .045 + out.bulbLevel[i] * (2.3 + .35 * Math.sin(t * 1.3 + i * 2.1)); bulb.setColorAt(i, cols[i].clone().multiplyScalar(l)); } bulb.instanceColor.needsUpdate = true; };
  bulb.frustumCulled = false; g.add(bulb); out.bulbs = bulb; out.updateBulbs(0);
  g.traverse(o => { o.renderOrder = 5; }); return out;
}
