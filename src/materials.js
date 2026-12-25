// Three kinds of stuff: soft things (felt, wood, metal beads), furry things, and cloth.
import * as THREE from 'three';
import { U, HEIGHT_GLSL } from './world.js';
import { NOISE, LIGHT } from './glsl.js';

export const CAST = 1; // layer number of things that throw a shadow

// Builds a normal material and a matching shadow-only one from the same vertex code.
export function makeMat({ vert, frag, uniforms = {}, defines = {}, ...rest }) {
  const u = { ...U, ...uniforms };
  const color = new THREE.ShaderMaterial({
    uniforms: u, defines, ...rest,
    vertexShader: NOISE + HEIGHT_GLSL + 'varying vec3 vW,vN;\n' + vert +
      '\nvoid main(){ vec3 wp,wn; surf(wp,wn); vW=wp; vN=wn; gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); }',
    fragmentShader: NOISE + HEIGHT_GLSL.replace(/uniform float uBreath;/, 'uniform float uBreath;') + LIGHT + 'varying vec3 vW,vN;\n' + frag,
  });
  const depth = new THREE.ShaderMaterial({
    uniforms: u, defines: { ...defines, DEPTH: 1 }, side: THREE.DoubleSide,
    vertexShader: NOISE + HEIGHT_GLSL + 'varying vec3 vW,vN;\n' + vert +
      '\nvoid main(){ vec3 wp,wn; surf(wp,wn); gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); }',
    fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }',
  });
  color.userData.depth = depth;
  return color;
}
export function cast(mesh) { mesh.layers.enable(CAST); return mesh; }

// ---------------- soft props ----------------
// vertex colour + aMat (fuzz, gloss, glow, sway). If rooted, sits on the quilt and rides its breathing.
const SOFT_V = /* glsl */`
attribute vec3 color; attribute vec4 aMat; varying vec3 vC,vO; varying vec4 vM;
uniform float uTimeV,uGrow,uSquash;
#ifdef ROOTED
attribute float aDelay;
float grow(float t){ if(t<=0.) return 0.; return 1.-exp(-4.2*t)*cos(7.5*t); }
#endif
void surf(out vec3 wp, out vec3 wn){
  vC=color; vM=aMat; vO=position; vec3 p=position, n=normal;
  mat4 m=modelMatrix;
  #ifdef USE_INSTANCING
  m=modelMatrix*instanceMatrix;
  #ifdef USE_INSTANCING_COLOR
  vC*=instanceColor;
  #endif
  vO+=instanceMatrix[3].xyz*.37;
  #endif
  #ifdef ROOTED
  float g=grow(uGrow-aDelay); p*=vec3(g,g*g,g);
  #endif
  vec4 w=m*vec4(p,1.); vec3 nn=mat3(m)*n;
  #ifdef ROOTED
  vec2 r=m[3].xz; float e=.25; float h0=quiltH(r);
  vec2 sl=vec2(quiltH(r+vec2(e,0.))-h0,quiltH(r+vec2(0.,e))-h0)/e; vec2 off=w.xz-r; float up=max(0.,w.y);
  float tt=uTimeV; vec2 sw=vec2(sin(tt*1.3+r.x*1.7+r.y),cos(tt*1.1+r.y*1.9))*.06*aMat.w*up;
  w.xz+=sw; w.y+=h0+dot(sl,off)*exp(-up*1.2);
  if(g<.01) w.y-=3.;
  #endif
  wp=w.xyz; wn=normalize(nn);
}`;
const SOFT_F = /* glsl */`
varying vec3 vC,vO; varying vec4 vM; uniform vec3 uTintGlow; uniform float uGlow;
void main(){
  vec3 V=normalize(cameraPosition-vW), N=normalize(vN); 
  #ifdef DOUBLE
  if(dot(N,V)<0.) N=-N;
  #endif
  vec3 c=vC; float fz=vM.x, gl=vM.y;
  #ifdef WOOD
  vec3 q=vO*vec3(.35,.35,.35); float gr=vn3(vec3(vO.x*WOODX,vO.y*WOODY,vO.z*2.)); gr=sin((gr*6.+vn3(vO*.8)*3.)*3.14); 
  c*=.86+.16*gr+.10*(vn3(vO*vec3(WOODX*9.,WOODY*9.,8.))-.5);
  #else
  float px=length(fwidth(vO)); float fd=1.-smoothstep(.01,.05,px);
  float fib=vn3(vO*vec3(34.,34.,34.))*.6+vn3(vO*vec3(80.,60.,70.))*.4;                 // felt fibres
  c*=1.+(fib-.5)*.38*fz*fd; N=normalize(N+(vec3(vn3(vO*38.),vn3(vO*38.+9.),vn3(vO*38.+21.))-.5)*.5*fz*fd);
  #endif
  float sh=keyShadow(vW,N,8,ign(gl_FragCoord.xy)*6.283);
  vec3 o=lightUp(c,N,V,vW,fz,gl,1.,sh);
  o+=c*vM.z*uGlow;
  gl_FragColor=vec4(o,1.);
}`;
export function softMat(o = {}) {
  const { rooted, wood, double, ...rest } = o;
  const defines = {}; if (rooted) defines.ROOTED = 1; if (double) defines.DOUBLE = 1;
  if (wood) { defines.WOOD = 1; defines.WOODX = wood[0].toFixed(2); defines.WOODY = wood[1].toFixed(2); }
  return makeMat({
    vert: SOFT_V, frag: SOFT_F, defines, side: double ? THREE.DoubleSide : THREE.FrontSide,
    uniforms: { uTimeV: U.uTime, uGrow: { value: 0 }, uGlow: { value: 1 }, uTintGlow: { value: new THREE.Color(1, 1, 1) } }, ...rest,
  });
}

// ---------------- fur ----------------
// The same skin is drawn many times, each a little further out, keeping only the hairs.
const FUR_V = /* glsl */`
attribute vec3 color; attribute vec4 aMat;  // aMat: length, gloss, glow, bone weight
varying vec3 vC,vRest,vRN; varying float vH,vSh,vLen; uniform float uShells,uLen; uniform vec3 uComb; uniform vec4 uTwitch;
uniform highp sampler2DShadow uShadow; uniform mat4 uKeyMat; uniform vec3 uKeyPos;
#ifndef DEPTH
float vShadow(vec3 wp, vec3 n){ vec4 s=uKeyMat*vec4(wp+n*.12,1.); vec3 c=s.xyz/s.w*.5+.5; if(c.x<0.||c.y<0.||c.x>1.||c.y>1.) return 1.;
  float k=0.; for(int i=0;i<4;i++){ float a=float(i)*2.4; k+=texture(uShadow,vec3(c.xy+vec2(cos(a),sin(a))*.0035*sqrt((float(i)+.5)/4.),c.z-.0006)); } return k/4.; }
#endif
void surf(out vec3 wp, out vec3 wn){
  float h=float(gl_InstanceID)/uShells;  
  #ifdef DEPTH
  h=.6;
  #endif
  vH=h; vC=color; vRest=position; vRN=normal; float L=aMat.x*uLen; vLen=L; vec3 p=position,n=normal;
  #ifdef EARS
  if(aMat.w!=0.){ float a=(aMat.w>0.?uTwitch.x:uTwitch.y)*abs(aMat.w); vec3 o=vec3(sign(aMat.w)*3.,2.3,-.3); vec3 q=p-o; float s=sin(a),c=cos(a); q.yz=mat2(c,s,-s,c)*q.yz; p=q+o; n.yz=mat2(c,s,-s,c)*n.yz; }
  #endif
  vec3 cmb=uComb-n*dot(uComb,n);
  p+=(n*(1.-.25*h*h)+cmb*h*h)*h*L;
  vec4 w=modelMatrix*vec4(p,1.); wn=normalize(mat3(modelMatrix)*n); w.y-=h*h*L*.18;
  wp=w.xyz;
  #ifndef DEPTH
  vSh=vShadow(wp,wn);
  #endif
}`;
const FUR_F = /* glsl */`
varying vec3 vC,vRest,vRN; varying float vH,vSh,vLen; uniform float uDens,uCurl,uShells;
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vW); float a=1.; vec3 rn=normalize(vRN);
  vec3 q=vRest*uDens; 
  if(uCurl>0.) q+=(vec3(vn3(vRest*uDens*.35+vH*uCurl),vn3(vRest*uDens*.35+7.+vH*uCurl),vn3(vRest*uDens*.35+13.))-.5)*uCurl;
  vec3 id=floor(q), jt=h33(id); vec3 f=q-id-.5-(jt-.5)*.45; f-=rn*dot(f,rn);
  float fp=length(fwidth(q)); float len=.55+.45*jt.z; float hh=vH/len;
  if(vH>0.){
    if(vLen<.004) discard;
    float r=length(f), R=.62*(1.-hh*.82); 
    a=smoothstep(R+.12+fp*.35,R-.12-fp*.35,r)*step(hh,1.);
    a=mix(a,clamp(1.-hh*.9,0.,1.)*.75,smoothstep(.7,1.6,fp));
    if(a<.06) discard;
  }
  float tone=mix(.50,1.18,pow(vH,.8)); tone=mix(1.,tone,step(.004,vLen)); vec3 c=vC*tone*(.86+.28*jt.y);
  c=mix(c,c*c*1.6,(1.-vH)*.3*step(.004,vLen));
  vec3 o=lightUp(c,N,V,vW,.9,0.,mix(.55,1.1,vH),vSh);
  vec3 L=normalize(uKeyPos-vW); float bk=pow(clamp(dot(-V,L)*.5+.5,0.,1.),3.)*pow(1.-clamp(dot(N,V),0.,1.),2.); // glow through the edge fluff
  o+=c*uKeyCol*bk*vH*vSh*.9;
  gl_FragColor=vec4(o,a);
}`;
export function furMat({ shells = 14, len = .06, dens = 40, curl = 0, comb = [0, -.4, .1], ears = false } = {}) {
  const m = makeMat({
    vert: FUR_V, frag: FUR_F, defines: ears ? { EARS: 1 } : {}, alphaToCoverage: true,
    uniforms: { uShells: { value: shells }, uLen: { value: len }, uDens: { value: dens }, uCurl: { value: curl }, uComb: { value: new THREE.Vector3(...comb) }, uTwitch: { value: new THREE.Vector4() } },
  });
  m.userData.shells = shells; return m;
}
export function furMesh(geo, mat) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  g.instanceCount = mat.userData.shells; geo.computeBoundingSphere(); g.boundingSphere = geo.boundingSphere.clone(); g.boundingSphere.radius *= 1.3;
  const m = cast(new THREE.Mesh(g, mat)); m.userData.fur = true;
  m.onBeforeRender = (r, sc, cam, geo2, mt) => { if (mt === mat) { mat.uniforms.uShells.value = g.instanceCount; mat.uniformsNeedUpdate = true; } };
  return m;
}
