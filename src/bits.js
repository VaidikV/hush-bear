// Small floating things: steam, smoke, bubbles, hearts, sparks, dust in the lamplight.
import * as THREE from 'three';
import { U } from './world.js';
import { NOISE } from './glsl.js';
const MAX = 700, TYPE = { steam: 0, mote: 1, bubble: 2, heart: 3, spark: 4, fluff: 5 };
export function makeBits(renderer) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(MAX * 3), dat = new Float32Array(MAX * 4), col = new Float32Array(MAX * 3); // type, size, alpha, seed
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.BufferAttribute(dat, 4)); g.setAttribute('aC', new THREE.BufferAttribute(col, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: { value: 900 }, uTime: U.uTime, uKeyPos: U.uKeyPos, uKeyCol: U.uKeyCol },
    vertexShader: `attribute vec4 aD; attribute vec3 aC; varying vec4 vD; varying vec3 vC; uniform float uH; uniform vec3 uKeyPos,uKeyCol; void main(){ vD=aD; vec4 w=modelMatrix*vec4(position,1.); float d=distance(w.xyz,uKeyPos); vC=aC; if(aD.x<.5||(aD.x>.5&&aD.x<1.5)||aD.x>4.5) vC*=uKeyCol*(1.9/(1.+d*d/200.))*.8+vec3(.18,.18,.24); vec4 v=viewMatrix*w; gl_Position=projectionMatrix*v; gl_PointSize=aD.z<.003?0.:aD.y*uH*projectionMatrix[1][1]/gl_Position.w; }`,
    fragmentShader: NOISE + `varying vec4 vD; varying vec3 vC; uniform float uTime; void main(){ vec2 p=gl_PointCoord*2.-1.; p.y=-p.y; float r=length(p); float a=0.; vec3 c=vC; int t=int(vD.x+.5);
      if(t==0){ a=smoothstep(1.,.0,r)*(.45+.9*vn(p*1.7+vD.w*30.+uTime*.35)); a*=a; } else if(t==1){ a=smoothstep(1.,.0,r); a*=a; } 
      else if(t==2){ if(r>1.)discard; float e=pow(r,4.); vec3 ir=.55+.45*cos(6.28*(vec3(0.,.33,.67)+r*1.1+p.y*.6+vD.w*3.+uTime*.12)); c=mix(vec3(1.),ir,.7)*(.35+.9*e); a=.10+.65*e*smoothstep(1.,.95,r); float h=smoothstep(.17,.08,length((p-vec2(-.42,.45))*vec2(1.,1.4))); c=mix(c,vec3(2.2,2.,1.7),h); a=max(a,h*.9); }
      else if(t==3){ float w=sin(uTime*2.+vD.w*20.)*.18; p=mat2(cos(w),sin(w),-sin(w),cos(w))*p*1.15; p.y+=.12; vec2 q=vec2(abs(p.x),p.y); float d=(q.y+q.x>1.)?sqrt(dot(q-vec2(.25,.75),q-vec2(.25,.75)))-.3536:sqrt(min(dot(q-vec2(0.,1.),q-vec2(0.,1.)),dot(q-.5*max(q.x+q.y,0.),q-.5*max(q.x+q.y,0.))))*sign(q.x-q.y); q=vec2(abs(p.x),p.y+.45)*.95; d=(q.y+q.x>1.)?length(q-vec2(.25,.75))-.3536:sqrt(min(dot(q-vec2(0.,1.),q-vec2(0.,1.)),dot(q-.5*max(q.x+q.y,0.),q-.5*max(q.x+q.y,0.))))*sign(q.x-q.y); a=smoothstep(.03,-.03,d); float st=smoothstep(.035,.015,abs(d+.11))*step(.4,fract(atan(p.y,p.x)*3.4)); c*=.75+.35*vn(p*14.+vD.w*9.); c=mix(c,vec3(1.,.88,.72),st*.9); }
      else if(t==4){ a=smoothstep(1.,0.,r); a=a*a*a; c*=2.6; } else { vec2 q=p+.25*(vec2(vn(p*3.+vD.w*9.),vn(p*3.+vD.w*9.+5.))-.5); a=smoothstep(.75,.2,length(q))*.8; }
      a*=vD.z; if(a<.004)discard; gl_FragColor=vec4(c,a); }` });
  const mesh = new THREE.Points(g, m); mesh.frustumCulled = false; mesh.renderOrder = 10; const P = []; const cc = new THREE.Color();
  for (let i = 0; i < MAX; i++) P.push({ on: false });
  let cur = 130; // the first 130 are the ever-present dust
  for (let i = 0; i < 130; i++) P[i] = { on: true, dust: true, type: 1, x: (Math.random() - .5) * 30, y: 1 + Math.random() * 14, z: -18 + Math.random() * 32, s: .035 + Math.random() * .05, a: .5, seed: Math.random(), c: [1, .85, .65] };
  return {
    mesh, setH(h) { m.uniforms.uH.value = h; },
    add(type, x, y, z, o = {}) { cur = cur + 1 >= MAX ? 130 : cur + 1; const c = cc.set(o.c ?? '#fff'); P[cur] = { on: true, type: TYPE[type], x, y, z, vx: o.vx ?? 0, vy: o.vy ?? .4, vz: o.vz ?? 0, s: o.s ?? .3, gs: o.gs ?? 0, a: o.a ?? 1, life: o.life ?? 2, t: 0, seed: Math.random(), c: [c.r, c.g, c.b], wob: o.wob ?? .2, drag: o.drag ?? 0, grav: o.grav ?? 0 }; },
    update(dt, t) { for (let i = 0; i < MAX; i++) { const p = P[i]; let a = 0; if (p.on) { if (p.dust) { p.x += Math.sin(t * .13 + p.seed * 40) * dt * .22; p.y += Math.sin(t * .17 + p.seed * 70) * dt * .16; p.z += Math.cos(t * .11 + p.seed * 55) * dt * .2; a = p.a * (.5 + .5 * Math.sin(t * .7 + p.seed * 90)); }
        else { p.t += dt; const k = p.t / p.life; if (k >= 1) p.on = false; else { const dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vy = p.vy * dr - p.grav * dt; p.vz *= dr; p.x += (p.vx + Math.sin(t * 1.7 + p.seed * 30) * p.wob) * dt; p.y += p.vy * dt; p.z += (p.vz + Math.cos(t * 1.3 + p.seed * 50) * p.wob) * dt; p.s += p.gs * dt; a = p.a * Math.min(1, k * 7) * Math.min(1, (1 - k) * 3); } }
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; dat[i * 4] = p.type; dat[i * 4 + 1] = p.s; dat[i * 4 + 3] = p.seed; col[i * 3] = p.c[0]; col[i * 3 + 1] = p.c[1]; col[i * 3 + 2] = p.c[2]; } dat[i * 4 + 2] = a; }
      for (const k of ['position', 'aD', 'aC']) g.attributes[k].needsUpdate = true; },
  };
}
