// What happens to the picture after it's drawn: soft contact shade, lens blur, glow, warm colour.
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
export function makePost(renderer) {
  const HF = THREE.HalfFloatType, tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const cam = new THREE.Camera(), mesh = new THREE.Mesh(tri); mesh.frustumCulled = false; const sc = new THREE.Scene(); sc.add(mesh);
  const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const main = rt({ depthBuffer: true, samples: 4 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const ao = rt(), ao2 = rt(), half = rt(), dof = rt(), bl = [0, 1, 2, 3, 4, 5].map(() => rt()), up = [0, 1, 2, 3, 4].map(() => rt());
  const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
  const V2 = () => ({ value: new THREE.Vector2() }), T = () => ({ value: null });
  const LIN = 'uniform float uN,uF; float lin(float d){ return uN*uF/(uF-d*(uF-uN)); }\n';
  const NF = { uN: { value: .3 }, uF: { value: 160 } };
  const mAO = mk(LIN + `varying vec2 vUv; uniform sampler2D tD; uniform vec2 uPx; uniform vec2 uPr; float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
    vec3 P(vec2 u){ float z=lin(texture2D(tD,u).r); return vec3((u*2.-1.)*uPr*z,z); }
    void main(){ vec3 p=P(vUv); vec3 a=P(vUv+vec2(uPx.x,0.))-p,b=p-P(vUv-vec2(uPx.x,0.)),c=P(vUv+vec2(0.,uPx.y))-p,d=p-P(vUv-vec2(0.,uPx.y)); vec3 dx=abs(a.z)<abs(b.z)?a:b, dy=abs(c.z)<abs(d.z)?c:d; vec3 n=normalize(cross(dx,dy)); if(n.z>0.)n=-n;
      float o=0., rot=ign(gl_FragCoord.xy)*6.283; float R=clamp(.045*p.z,.35,1.5); float sr=R/(p.z*uPr.y*2.);
      for(int i=0;i<10;i++){ float t=(float(i)+.5)/10.; float an=float(i)*2.39996+rot; vec2 of=vec2(cos(an),sin(an))*sr*(.08+.92*t*t); of.x*=uPr.y/uPr.x; vec3 q=P(vUv+of)-p; float l=dot(q,q); float v=max(0.,dot(q,n)-.018*p.z*.12)/sqrt(l+1e-4); o+=v*smoothstep(R*R*1.8,0.,l)*(.6+t); }
      gl_FragColor=vec4(exp(-o*.42),p.z,0.,1.); }`, { ...NF, tD: { value: main.depthTexture }, uPx: V2(), uPr: V2() });
  const mBlur = mk(`varying vec2 vUv; uniform sampler2D tA; uniform vec2 uD; void main(){ vec2 c=texture2D(tA,vUv).rg; float s=c.r,w=1.; for(int i=-3;i<=3;i++){ if(i==0)continue; vec2 q=texture2D(tA,vUv+uD*float(i)).rg; float k=exp(-abs(q.g-c.g)*3./max(.3,c.g*.05))*(1.-abs(float(i))*.18); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`, { tA: T(), uD: V2() });
  const COC = 'uniform float uFocus,uApt; float coc(float z){ return clamp((z-uFocus)/z*uApt*(z<uFocus?.75:1.),-1.,1.); }\n', cu = { uFocus: { value: 20 }, uApt: { value: 1 } };
  const mHalf = mk(LIN + COC + `varying vec2 vUv; uniform sampler2D tC,tD; uniform vec2 uPx; void main(){ vec3 s=vec3(0.); float w=0.; for(int i=0;i<4;i++){ vec2 u=vUv+(vec2(i%2,i/2)-.5)*uPx; vec3 c=texture2D(tC,u).rgb; float k=1./(1.+max(c.r,max(c.g,c.b))*.5); s+=c*k; w+=k; } gl_FragColor=vec4(min(s/w,vec3(30.)),coc(lin(texture2D(tD,vUv).r))); }`, { ...NF, ...cu, tC: { value: main.texture }, tD: { value: main.depthTexture }, uPx: V2() });
  const mDof = mk(`varying vec2 vUv; uniform sampler2D tH; uniform vec2 uR; float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
    void main(){ vec4 c=texture2D(tH,vUv); vec3 s=c.rgb; float w=1.; float mx=abs(c.a); float rot=ign(gl_FragCoord.xy)*.9; float cov=abs(c.a); for(int i=0;i<28;i++){ float r=sqrt((float(i)+.7)/28.); float a=float(i)*2.39996+rot; vec4 q=texture2D(tH,vUv+vec2(cos(a),sin(a))*r*uR); float qc=abs(q.a); if(q.a>0.) qc=min(qc,max(mx,0.)+.02+(q.a<c.a?1.:0.)); float k=smoothstep(r-.12,r+.06,qc); s+=q.rgb*k; w+=k; if(q.a<0.) cov=max(cov,k*qc); } gl_FragColor=vec4(s/w,cov); }`, { tH: T(), uR: V2() });
  const mDown = mk(`varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx; uniform float uFirst; vec3 g(vec2 o){ vec3 c=texture2D(tA,vUv+o*uPx).rgb; if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.75,2.2,l); } return c; } void main(){ vec3 s=g(vec2(0.))*.25; s+=(g(vec2(1,1))+g(vec2(-1,1))+g(vec2(1,-1))+g(vec2(-1,-1)))*.125; s+=(g(vec2(2,0))+g(vec2(-2,0))+g(vec2(0,2))+g(vec2(0,-2)))*.0625; gl_FragColor=vec4(s,1.); }`, { tA: T(), uPx: V2(), uFirst: { value: 0 } });
  const mUp = mk(`varying vec2 vUv; uniform sampler2D tA,tB; uniform vec2 uPx; void main(){ vec3 s=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ s+=texture2D(tA,vUv+vec2(x,y)*uPx).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.; } gl_FragColor=vec4(s*.95+texture2D(tB,vUv).rgb,1.); }`, { tA: T(), tB: T(), uPx: V2() });
  const mOut = mk(LIN + COC + `varying vec2 vUv; uniform sampler2D tC,tD,tAO,tDof,tB; uniform float uTime,uDawn,uWarm,uFade,uExp; uniform vec2 uRes; float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    vec3 tone(vec3 x){ x*=.92; vec3 a=x*(2.35*x+.06), b=x*(2.18*x+.62)+.13; return clamp(a/b,0.,1.); }
    void main(){ float z=lin(texture2D(tD,vUv).r); float c=abs(coc(z)); vec4 d=texture2D(tDof,vUv); float m=smoothstep(.04,.22,max(c,d.a)); vec3 col=mix(texture2D(tC,vUv).rgb,d.rgb,m); float o=mix(texture2D(tAO,vUv).r,1.,c*.4); col*=mix(vec3(1.),mix(vec3(.30,.16,.12),vec3(1.),o),.95);
      col+=texture2D(tB,vUv).rgb*mix(vec3(.080),vec3(.100,.074,.058),.6); col*=uExp; vec2 q=vUv-.5; q.x*=min(1.25,uRes.x/uRes.y)*.85; col*=1.-.72*smoothstep(.22,1.0,length(q)); col=tone(col);
      float l=dot(col,vec3(.3,.59,.11)); vec3 cold=mix(col,vec3(l),.13)*vec3(.97,.99,1.05), warm=mix(vec3(l),col,1.07)*vec3(1.03,1.,.95); col=mix(cold,warm,uWarm); col=mix(col,col*col*(3.-2.*col),.30); col+=vec3(.012,.008,.014)*(1.-l);
      col=pow(max(col,0.),vec3(1./2.2)); col+=(h(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.020; col*=uFade; gl_FragColor=vec4(col,1.); }`,
    { ...NF, ...cu, tC: { value: main.texture }, tD: { value: main.depthTexture }, tAO: T(), tDof: T(), tB: T(), uTime: { value: 0 }, uDawn: { value: 0 }, uWarm: { value: 0 }, uFade: { value: 1 }, uExp: { value: 1 }, uRes: V2() });
  const pass = (m, t) => { mesh.material = m; renderer.setRenderTarget(t); renderer.render(sc, cam); };
  let W = 0, H = 0;
  return {
    main, out: mOut.uniforms, focus: cu,
    size(w, h) { if (w === W && h === H) return; W = w; H = h; main.setSize(w, h); const a = Math.ceil(w / 2), b = Math.ceil(h / 2); for (const t of [ao, ao2, half, dof]) t.setSize(a, b); bl.forEach((t, i) => t.setSize(Math.max(2, a >> i + 1), Math.max(2, b >> i + 1))); up.forEach((t, i) => t.setSize(Math.max(2, a >> i + 1), Math.max(2, b >> i + 1))); },
    render(camera) {
      NF.uN.value = camera.near; NF.uF.value = camera.far; const ty = Math.tan(camera.fov * Math.PI / 360), a = ao.width, b = ao.height;
      mAO.uniforms.uPx.value.set(1 / a, 1 / b); mAO.uniforms.uPr.value.set(ty * W / H, ty); pass(mAO, ao);
      mBlur.uniforms.tA.value = ao.texture; mBlur.uniforms.uD.value.set(1.3 / a, 0); pass(mBlur, ao2); mBlur.uniforms.tA.value = ao2.texture; mBlur.uniforms.uD.value.set(0, 1.3 / b); pass(mBlur, ao);
      mHalf.uniforms.uPx.value.set(1 / W, 1 / H); pass(mHalf, half); mDof.uniforms.tH.value = half.texture; mDof.uniforms.uR.value.set(.020 * H / W, .020); pass(mDof, dof);
      let src = half; mDown.uniforms.uFirst.value = 1; for (const t of bl) { mDown.uniforms.tA.value = src.texture; mDown.uniforms.uPx.value.set(1 / src.width, 1 / src.height); pass(mDown, t); src = t; mDown.uniforms.uFirst.value = 0; }
      for (let i = up.length - 1; i >= 0; i--) { mUp.uniforms.tA.value = src.texture; mUp.uniforms.tB.value = bl[i].texture; mUp.uniforms.uPx.value.set(1 / src.width, 1 / src.height); pass(mUp, up[i]); src = up[i]; }
      mOut.uniforms.tAO.value = ao.texture; mOut.uniforms.tDof.value = dof.texture; mOut.uniforms.tB.value = up[0].texture; mOut.uniforms.uRes.value.set(W, H); pass(mOut, null);
    },
  };
}
