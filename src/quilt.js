// The quilt, the turned-down sheet with the embroidered title, and everything thread-like.
import * as THREE from 'three';
import { U, HEIGHT_GLSL, patches, PS, quiltH } from './world.js';
import { makeMat, cast, softMat } from './materials.js';
import { part, tube, merge, linear } from './blob.js';

const v3 = h => { const c = linear(h); return `vec3(${c.map(x => x.toFixed(4)).join(',')})`; };
export const THREADS = ['#c8372d', '#f6dfa6', '#f3ead6', '#c8372d', '#c8372d', '#fff4dc', '#f6d77a', '#f3ead6', '#e9a13b', '#f0d9a0', '#f3ead6', '#c8372d', '#d9577a'];

// 1 corduroy 2 satin 3 knit 4 floral 5 gingham 6 stars 7 tartan 8 denim 9 felt 10 tweed 11 ticking 12 towel, 20+ quiet cottons
export const FABRIC_GLSL = /* glsl */`
float weave(vec2 p, float s, float fade){ vec2 q=p*s; vec2 c=floor(q), f=fract(q)-.5; bool o=mod(c.x+c.y,2.)>.5; vec2 g=o?f.yx:f;
  return (sqrt(max(0.,1.-3.6*g.x*g.x))*(.55+.45*cos(g.y*3.14159)))*fade; }
float strand(float x,float w,float px){ return 1.-smoothstep(w-px,w+px,abs(x)); }
vec3 quiet(float t){ int i=int(t+.5);
  return i==0?${v3('#b77a76')}:i==1?${v3('#8f9d74')}:i==2?${v3('#5d7397')}:i==3?${v3('#d6bd8d')}:i==4?${v3('#80596f')}:i==5?${v3('#c79a4f')}:i==6?${v3('#7d9ea3')}:${v3('#a95f4a')}; }
void fabric(int id, vec2 u, vec2 p, float seed, float tone, float alive, out vec3 c, out float h, out float gl, out float fz){
  float px=length(fwidth(p))*.7; float wf=1.-smoothstep(.25,.75,px*19.); float w=weave(p,19.,wf); 
  float n=fbm(p*1.7+seed*31.); c=vec3(.5); h=w*.006; gl=.0; fz=.5;
  if(id==0){                                                             // worn through
    c=mix(${v3('#a89f94')},${v3('#8c8782')},n); float open=smoothstep(.42,.72,fbm(p*1.1+seed*50.)+.18*(1.-abs(u.x*2.-1.))*(1.-abs(u.y*2.-1.)));
    vec2 q=p*7.+.35*vec2(vn(p*3.),vn(p*3.+9.)); float r=.19; float a=strand(fract(q.x)-.5,r,px*7.), b=strand(fract(q.y)-.5,r,px*7.);
    float net=max(a,b); net=mix(net,.62,smoothstep(.3,1.2,px*7.)); c=mix(c,c*mix(.20,1.05,net),open); h=mix(h,net*.03,open); c*=.92; fz=.7;
  } else if(id==1){ float x=p.x/.26; float f=1.-smoothstep(.5,1.6,px/.26*2.); float r=abs(sin(x*3.14159)); float k=pow(r,.6)*f+.6*(1.-f);
    c=${v3('#b8792f')}*(.42+.72*k)*(.88+.24*vn(vec2(x*3.,p.y*14.))); h=k*.05; fz=1.; 
  } else if(id==2){ float f=vn(vec2(p.x*2.3+n*2.,p.y*.8)); c=mix(${v3('#2f6f95')},${v3('#79b6c9')},smoothstep(.2,.9,f)); h=.05*f; gl=.55; fz=.1;
  } else if(id==3){ vec2 q=p*vec2(3.4,4.6); float cx=fract(q.x)-.5; float y=q.y+abs(cx)*1.15; float fy=fract(y)-.5; float f=1.-smoothstep(.12,.45,px*4.);
    float s=sqrt(max(0.,1.-3.7*fy*fy))*smoothstep(.5,.40,abs(cx))*smoothstep(.0,.09,abs(cx)); float ply=.8+.2*sin((abs(cx)*2.4-fy)*22.); s=mix(.7,s*ply,f);
    c=mix(${v3('#efe3c8')},${v3('#e2cfa8')},n)*(.45+.62*s); h=s*.085*f; fz=1.;
  } else if(id==4){ c=${v3('#f0ddc4')}; vec2 q=p*1.35+vec2(0.,.5*mod(floor(p.x*1.35),2.)); vec2 ic=floor(q); vec2 f=fract(q)-.5+(h22(ic+seed)-.5)*.34; float r=length(f), a=atan(f.y,f.x)+h21(ic)*6.;
    float pt=.17+.075*cos(a*5.); float e=px*1.4+.01; float pick=h21(ic+3.3); vec3 fc=pick<.34?${v3('#d1495b')}:pick<.67?${v3('#e8963c')}:${v3('#5f83b8')};
    vec2 lf=f-vec2(.2,.16); float leaf=smoothstep(.09+e,.09-e,length(lf*mat2(.7,.7,-1.6,1.6))); c=mix(c,${v3('#6f8f55')},leaf);
    c=mix(c,fc,smoothstep(pt+e,pt-e,r)); c=mix(c,${v3('#f6d365')},smoothstep(.06+e,.06-e,r)); c*=.85+.2*w;
  } else if(id==5){ vec2 q=p*2.; float e=px*2.+.01; float a=smoothstep(-e,e,.25-abs(fract(q.x)-.5)), b=smoothstep(-e,e,.25-abs(fract(q.y)-.5));
    c=mix(${v3('#f4e8d4')},${v3('#c0392f')},(a+b)*.5); c*=.82+.24*w; 
  } else if(id==6){ c=${v3('#27315f')}*(.8+.4*n); vec2 q=p*1.6; vec2 ic=floor(q); vec2 f=fract(q)-.5+(h22(ic+seed*7.)-.5)*.5; float sz=.06+.12*h21(ic+1.7); float a=atan(f.y,f.x)+h21(ic)*6.3; float r=length(f)*(1.+.42*cos(a*5.));
    float e=px*1.6+.008; float s=smoothstep(sz+e,sz-e,r); c=mix(c,${v3('#f5d67b')},s); c+=s*alive*(.45+.35*sin(uTime*1.4+h21(ic)*20.))*vec3(1.,.72,.3); c*=.86+.2*w; 
  } else if(id==7){ vec2 q=p/2.; float e=px*.5+.002; vec2 f=abs(fract(q)-.5); c=${v3('#a33327')}; vec2 g=smoothstep(.2+e,.2-e,f);
    c=mix(c,${v3('#23493a')},(g.x+g.y)*.44); vec2 l=smoothstep(.018+e,.018-e,abs(f-.33)); c=mix(c,${v3('#e9b949')},max(l.x,l.y)*.8); vec2 d=smoothstep(.02+e,.02-e,abs(f-.06)); c=mix(c,${v3('#151c26')},max(d.x,d.y)*.7);
    float tw=.5+.5*sin((p.x+p.y)*95.); c*=.88+.2*mix(.5,tw,1.-smoothstep(.01,.03,px)); fz=.9; h=.004*tw;
  } else if(id==8){ float tw=.5+.5*sin((p.x*1.+p.y*1.7)*62.); float f=1.-smoothstep(.012,.04,px); float fl=vn(vec2(p.x*46.,p.y*9.)); c=mix(${v3('#2b456f')},${v3('#7f9cc0')},.12+.5*mix(.5,tw,f)*fl+.22*n); h=.007*tw*f; fz=.35;
  } else if(id==9){ float fb=vn(p*24.+vn(p*9.)*5.); c=mix(${v3('#4f7a44')},${v3('#7fa35a')},n)*(.82+.34*fb); h=.018*fb; fz=1.;
  } else if(id==10){ float col=floor(p.x/.34); float dir=mod(col,2.)*2.-1.; float x=fract(p.x/.34)-.5; float z=fract((p.y+dir*x*.34)*5.6); float f=1.-smoothstep(.03,.1,px); float s=mix(.5,smoothstep(.0,.2,z)*smoothstep(.62,.45,z),f);
    float fleck=step(.93,h21(floor(p*17.))); c=mix(${v3('#6b3a22')},${v3('#b5683a')},s); c=mix(c,h21(floor(p*17.)+4.)<.5?${v3('#e3b25a')}:${v3('#5f7d5a')},fleck*.7*f); h=.014*s; fz=1.;
  } else if(id==11){ float x=fract(p.x*.98); float e=px+.004; c=${v3('#f1e2bd')}; float a=smoothstep(.17+e,.17-e,abs(x-.5)); c=mix(c,${v3('#d99a2b')},a); float b=smoothstep(.025+e,.025-e,abs(abs(x-.5)-.27)); c=mix(c,${v3('#4a3426')},b*.85); c*=.84+.22*w;
  } else if(id==12){ vec2 q=p*7.5; vec2 ic=floor(q); float m=9.; for(int i=0;i<9;i++){ vec2 o=vec2(i%3-1,i/3-1); vec2 d=fract(q)-o-h22(ic+o); m=min(m,dot(d,d)); } float f=1.-smoothstep(.05,.16,px); float s=mix(.6,1.-smoothstep(0.,.55,m),f);
    float bd=smoothstep(.03,.0,abs(abs(u.y-.5)-.36)-.03); c=mix(${v3('#f0c9c4')},${v3('#fbeee6')},bd)*(.55+.5*s); h=.06*s; fz=1.;
  } else { int k=id-20; vec3 b=quiet(tone); c=b; float e=px*2.+.01; vec3 li=mix(b,${v3('#f3e6cf')},.72), dk=b*.55;
    if(k==0){ vec2 q=fract(mat2(.707,.707,-.707,.707)*p*1.9)-.5; c=mix(c,li,smoothstep(.13+e,.13-e,length(q))); }
    else if(k==1){ vec2 q=p*1.5; vec2 ic=floor(q); vec2 f=fract(q)-.5; float a=h21(ic+seed)*6.3; f=mat2(cos(a),sin(a),-sin(a),cos(a))*f; float s=strand(f.x-.1*f.y*f.y*4.,.02,px*1.5)*step(abs(f.y),.24); 
      for(int i=0;i<3;i++){ vec2 g=f-vec2(.09*(mod(float(i),2.)*2.-1.),float(i)*.14-.14); s=max(s,smoothstep(.055+e,.055-e,length(g*vec2(1.,1.6)))); } c=mix(c,li,s*.9); }
    else if(k==2){ float x=abs(fract(p.x*2.6)-.5); c=mix(c,li,smoothstep(.07+e,.07-e,x)); }
    else if(k==3){ c=mix(b,li,.18+.25*n); }
    else if(k==4){ vec2 q=step(.5,fract(p*1.25)); vec2 a=smoothstep(.25+e,.25-e,abs(fract(p*1.25)-.5)); c=mix(li,b,(a.x+a.y)*.5); }
    else { vec2 q=abs(fract(p*1.45)-.5); float s=max(strand(q.x,.03,px*1.5)*step(q.y,.15),strand(q.y,.03,px*1.5)*step(q.x,.15)); c=mix(c,li,s); }
    c*=.82+.24*w; c*=.9+.2*n; fz=.55; }
}`;

const BUMP = /* glsl */`vec3 bumpN(vec3 N, vec3 P, float h){ vec3 sx=dFdx(P), sy=dFdy(P); vec3 r1=cross(sy,N), r2=cross(N,sx); float det=dot(sx,r1);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); vec3 r=abs(det)*N-g; float l=length(r); return (l>1e-9&&l<1e6)?r/l:N; }\n`;

const DRAPE = /* glsl */`
vec3 drape(vec2 q, float lift){ vec2 e=vec2(max(abs(q.x)-12.5,0.),max(q.y-12.5,0.)); vec2 o=1.1*(1.-exp(-e/1.1)); vec2 p=vec2(sign(q.x)*(min(abs(q.x),12.5)+o.x),min(q.y,12.5)+o.y);
  float dr=(e.x-o.x)+(e.y-o.y); p.x+=sign(q.x)*dr*.10*sin(q.y*1.9+sin(q.y*.7)*2.); return vec3(p.x,quiltH(p)+lift-dr*1.5,p.y); }`;

export function makeQuilt() {
  const n = 208, a0 = -15.6, a1 = 15.6, z0 = -12.6, pos = new Float32Array((n + 1) ** 2 * 3), idx = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const o = (j * (n + 1) + i) * 3; pos[o] = a0 + (a1 - a0) * i / n; pos[o + 2] = z0 + (a1 - z0) * j / n; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  const mat = makeMat({
    vert: DRAPE + `varying vec2 vG; float bt(vec2 p){ return bodyH(p)+touchH(p); }
    void surf(out vec3 wp, out vec3 wn){ vec2 q=position.xz; float e=.05; float b0=bt(q); vG=vec2(bt(q+vec2(.08,0.))-b0,bt(q+vec2(0.,.08))-b0)/.08; wp=drape(q,0.); wn=normalize(cross(drape(q+vec2(0.,e),0.)-wp,drape(q+vec2(e,0.),0.)-wp)); }`,
    frag: FABRIC_GLSL + BUMP + /* glsl */`
    varying vec2 vG;
    void main(){
      vec2 p=vW.xz; vec3 V=normalize(cameraPosition-vW), N=normalize(vN); vec3 c; float h,gl,fz,ao=1.;
      vec3 glow=vec3(0.);
      if(inQuilt(p)&&vN.y>.0){
        float e=.03; float h0=puffH(p); N=normalize(vec3((h0-puffH(p+vec2(e,0.)))/e-vG.x,1.,(h0-puffH(p+vec2(0.,e)))/e-vG.y));
        vec4 A=patchA(p), B=patchB(p); vec2 cell=floor((p+12.)/4.), u=fract((p+12.)/4.); vec2 lp=(u-.5)*4.; float de=2.-max(abs(lp.x),abs(lp.y)); float along=abs(lp.x)>abs(lp.y)?lp.y:lp.x;
        int id=A.w>.5?int(A.x+.5):(B.y>.5?0:int(A.x+.5));
        fabric(id,u,lp+cell*1.37,B.x,B.w,A.z,c,h,gl,fz);
        float puff=max(A.y,0.);
        float wr=sin(along*(8.5+3.*B.x)+3.*vn(p*1.6)+B.x*9.); h+=wr*exp(-de*2.6)*.035*(.25+puff)*smoothstep(.02,.35,abs(abs(lp.x)-abs(lp.y)));                 // gathers along the seam
        h+=(fbm(p*1.1+B.x*20.)-.5)*.16*(.4+puff*.6)*smoothstep(0.,.9,de);
        ao=mix(.36,1.,smoothstep(-.04,.42,de))*mix(1.,.9,(1.-puff)); 
        if(B.y>.5&&A.w<.5){ float fr=de-.10-.22*vn(p*4.3)-.12*vn(p*13.); float edge=smoothstep(.02,-.02,fr); c=mix(c*vec3(.90,.97,1.08),quiet(mod(B.w+3.,8.))*.55,edge); ao*=mix(1.,.55,smoothstep(.35,0.,abs(fr))); }
        if(B.y<.5){ float px=length(fwidth(p)); float s=abs(de-.27), da=fract(along/.36+.25)-.5; float m=smoothstep(.034+px,.034-px,s)*smoothstep(.30+px*2.,.30-px*2.,abs(da)); vec3 th=mix(quiet(B.w),${v3('#f7ead0')},.8);
          float pl=sqrt(max(0.,1.-s*s/.0016))*sqrt(max(0.,1.-da*da/.1)); c=mix(c,th*(.75+.25*sin((along*2.+(de-.27)*6.)*26.)),m); h+=pl*.05*m; h-=.05*exp(-s*s*90.)*(1.-m); ao*=1.-.28*exp(-s*s*60.)*(1.-m); }
        c=mix(c,c*c*(3.-2.*c)*1.06,.35*uWarm*(1.-B.y)); 
        N=bumpN(N,vW,h);
        if(id==2&&A.z>.01){                                                                                    // satin that has remembered it is water
          float sh=smoothstep(.16,.42,de+.10*sin(along*3.+B.x*9.)+.06*vn(p*3.)); float m=A.z*sh; vec2 q=p*1.5; float t=uTime*.6; vec2 g=vec2(0.);
          for(int i=0;i<5;i++){ float a=float(i)*1.9+.4, k=1.6+float(i)*1.15; vec2 d=vec2(cos(a),sin(a)); g+=d*cos(dot(q,d)*k+t*(1.+float(i)*.35)+vn(q*1.3+float(i))*2.4)*.055; }
          vec3 wn=normalize(vec3(g.x,1.,g.y)); float dp=smoothstep(.2,1.7,de); vec3 wc=mix(${v3('#6fb9bd')},${v3('#1f5c7c')},dp); float ca=pow(1.-abs(sin(vn(q*2.1+t*.35)*9.+vn(q*2.7-t*.3)*6.)),6.); wc+=ca*.10*vec3(.8,1.,.95)*(1.-dp*.5);
          float foam=smoothstep(.10,.0,abs(sh-.55))*.35; c=mix(c,wc+foam,m); N=normalize(mix(N,wn,m)); gl=mix(gl,1.,m); fz=mix(fz,.0,m); ao=mix(ao,1.,m*.6); }
        glow=c*B.z*vec3(1.6,1.05,.55);
      } else { // border and hanging sides: plain velvet binding
        float px=length(fwidth(vW)); c=${v3('#96404a')}; float ed=max(abs(p.x),p.y); float n=vn(p*5.+vW.y); c*=.8+.4*n; h=.004*weave(vW.xz+vW.y,19.,1.-smoothstep(.25,.75,px*19.)); gl=0.; fz=1.; 
        ao=smoothstep(-6.,1.2,vW.y)*mix(.6,1.,smoothstep(12.,12.25,ed)); N=bumpN(N,vW,h+.02*n); }
      float s=keyShadow(vW,N,8,ign(gl_FragCoord.xy)*6.283);
      vec3 o=lightUp(c,N,V,vW,fz,gl,ao,s)+glow;
      if(!(o.r+o.g+o.b<60.)) o=c*.3; gl_FragColor=vec4(o,1.); }`,
  });
  const m = cast(new THREE.Mesh(g, mat)); m.frustumCulled = false; return m;
}

// A single loose scrap that floats down onto the hole. uFall: 1 = high above, 0 = lying in place.
export function makeScrap() {
  const g = new THREE.PlaneGeometry(PS, PS, 44, 44); g.rotateX(-Math.PI / 2);
  const mat = makeMat({
    side: THREE.DoubleSide, uniforms: { uAt: { value: new THREE.Vector2() }, uFall: { value: 1 }, uFab: { value: 1 }, uSeed: { value: 0 } },
    vert: `uniform vec2 uAt; uniform float uFall; varying vec2 vL;
      vec3 q(vec2 p){ float f=uFall; float a=f*f*1.3; vec2 r=mat2(cos(a),sin(a),-sin(a),cos(a))*p*(1.-.10*f); float ed=dot(p,p)/8.; float land=clamp(f*3.-ed*.0,0.,1.);
        float y=f*7.5+land*(.5*sin(p.x*1.1+f*13.)*cos(p.y*.9+f*9.)-.55*ed*sin(f*8.)); vec2 w=uAt+r; return vec3(w.x,quiltH(w)*(1.)+.05+max(y,0.),w.y); }
      void surf(out vec3 wp, out vec3 wn){ vL=position.xz; float e=.06; wp=q(position.xz); wn=normalize(cross(q(position.xz+vec2(0.,e))-wp,q(position.xz+vec2(e,0.))-wp)); }`,
    frag: FABRIC_GLSL + BUMP + `varying vec2 vL; uniform float uFab,uSeed; uniform vec2 uAt;
      void main(){ vec3 c; float h,gl,fz; vec2 cell=floor((uAt+12.)/4.); float z=.055*abs(fract((abs(vL.x)>abs(vL.y)?vL.y:vL.x)*4.)-.5)*2.; if(max(abs(vL.x),abs(vL.y))>1.99-z) discard;
        fabric(int(uFab+.5),vL/4.+.5,vL+cell*1.37,uSeed,0.,0.,c,h,gl,fz); vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.){ N=-N; c=mix(c,vec3(dot(c,vec3(.33))),.35)*1.1; }
        N=bumpN(N,vW,h); gl_FragColor=vec4(lightUp(c,N,V,vW,fz,gl,1.,keyShadow(vW,N,8,ign(gl_FragCoord.xy)*6.283)),1.); }`,
  });
  const m = cast(new THREE.Mesh(g, mat)); m.frustumCulled = false; m.visible = false; return m;
}

// White sheet turned down over the quilt, title embroidered on it, lace along the edge.
export function makeSheet(title) {
  const nx = 176, nz = 60, x0 = -15.4, x1 = 15.4, z0 = -19, z1 = -10.75, pos = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) pos.push(x0 + (x1 - x0) * i / nx, 0, z0 + (z1 - z0) * j / nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const mat = makeMat({
    uniforms: { uTitle: { value: title } }, side: THREE.DoubleSide,
    vert: DRAPE + `varying vec2 vQ;
     vec3 sh(vec2 q){ float t=clamp((-11.35-q.y)/.55,0.,1.); float roll=.34*sqrt(1.-(1.-t)*(1.-t)); vec2 bq=q; float fold=.07*sin(q.x*.9+sin(q.x*.37)*2.)*smoothstep(-11.3,-14.,q.y)+.05*sin(q.y*2.2+q.x*.5);
       float lace=smoothstep(-11.35,-11.2,q.y); vec3 w=drape(q,.0); w.y+=max(roll,.05)+fold*(1.-lace)*.8; return w; }
     void surf(out vec3 wp, out vec3 wn){ vQ=position.xz; float e=.05; wp=sh(vQ); wn=normalize(cross(sh(vQ+vec2(0.,e))-wp,sh(vQ+vec2(e,0.))-wp)); }`,
    frag: FABRIC_GLSL + BUMP + `varying vec2 vQ; uniform sampler2D uTitle;
     void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.) N=-N; vec2 q=vQ; float px=length(fwidth(q))*.7; vec3 c=${v3('#cfc2ab')}; float ao=1.; float gl=0.;
       float h=.005*weave(q,21.,1.-smoothstep(.25,.75,px*21.)); 
       if(q.y>-11.32){ float t=(q.y+11.32)/.57; float x=q.x/.62; float sc=abs(fract(x)-.5)*2.; float edge=.55+.42*sqrt(max(0.,1.-sc*sc)); if(t>edge) discard;
         vec2 f=vec2(fract(x)-.5,t-.42); float hole=smoothstep(.13,.10,length(f*vec2(1.,.8))); vec2 f2=vec2(fract(x*3.)-.5,(t-.16)*3.2); hole=max(hole,smoothstep(.27,.2,length(f2))); for(int i=0;i<5;i++){ float a=3.7+float(i)*.72; vec2 o=vec2(cos(a),-sin(a))*vec2(.30,.34); hole=max(hole,smoothstep(.06,.04,length(f-o*vec2(1.,1.)))); }
         if(hole>.5) discard; c*=.98; h+=.02*sin(t*40.)*sin(x*40.); }
       else { float s=abs(q.y+11.62); float m=smoothstep(.035+px,.035-px,s)*smoothstep(.3+px,.3-px,abs(fract(q.x/.4)-.5)); c=mix(c,${v3('#b9483c')},m*.9); h+=m*.03; ao=mix(.8,1.,smoothstep(0.,.06,s)); }
       vec2 tu=vec2(q.x/11.+.5,1.-(q.y+14.85)/2.75); if(all(greaterThan(tu,vec2(0.)))&&all(lessThan(tu,vec2(1.)))){ vec4 t=texture2D(uTitle,tu); float m=smoothstep(.35,.65,t.r); float hh=t.g;
         float st=q.x*.9+q.y*.55; float f=1.-smoothstep(.02,.07,px); float th=.5+.5*sin(st*70.); vec3 tc=mix(${v3('#a9281f')},${v3('#d8543f')},hh*.6+.35*th*f); if(t.b>.5) tc=mix(${v3('#5f7d45')},${v3('#8aa861')},hh*.5+.4*th*f); c=mix(c,tc,m); h+=m*(.07*sqrt(hh)+.016*th*f); ao*=mix(1.,.72,(1.-m)*smoothstep(.02,.4,t.r)); gl=m*.12; }
       N=bumpN(N,vW,h); ao*=smoothstep(-5.,1.5,vW.y); float s=keyShadow(vW,N,8,ign(gl_FragCoord.xy)*6.283);
       gl_FragColor=vec4(lightUp(c,N,V,vW,.55,gl,ao,s),1.); }`,
  });
  const m = cast(new THREE.Mesh(g, mat)); m.frustumCulled = false; return m;
}

function soften(px, W, H, r) { // three box blurs, close enough to a soft one, and works in every browser
  let a = new Float32Array(W * H), b = new Float32Array(W * H); for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3];
  for (let k = 0; k < 3; k++) for (const [n, m, sn, sm] of [[W, H, 1, W], [H, W, W, 1]]) { for (let j = 0; j < m; j++) { let s = 0; for (let i = -r; i < n; i++) { if (i + r < n) s += a[(i + r) * sn + j * sm]; if (i - r - 1 >= 0) s -= a[(i - r - 1) * sn + j * sm]; if (i >= 0) b[i * sn + j * sm] = s / (2 * r + 1); } } [a, b] = [b, a]; }
  return a; }
export function titleTexture(text) {
  const W = 2048, H = 512, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const draw = (ctx, a, b) => {
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = '700 330px "Averia Serif Libre"'; ctx.fillStyle = a; ctx.fillText(text, W / 2, 345);
    ctx.fillStyle = b; ctx.strokeStyle = b; ctx.lineWidth = 11; ctx.lineCap = 'round';
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(W / 2 + s * 770, 250); ctx.scale(s, 1); ctx.beginPath(); ctx.moveTo(-40, 60); ctx.quadraticCurveTo(80, 60, 190, -40); ctx.stroke();
      for (const [x, y, r] of [[20, 58, -.9], [70, 44, .9], [105, 22, -.75], [145, 4, 1.1], [190, -42, -.4]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); ctx.ellipse(34, 0, 36, 15, 0, 0, 7); ctx.fill(); ctx.restore(); } ctx.restore(); }
  };
  const a = mk(), A = a.getContext('2d'); draw(A, '#f00', '#f0f');
  const b = mk(), B = b.getContext('2d'); draw(B, '#fff', '#fff'); 
  const da = A.getImageData(0, 0, W, H), db = soften(B.getImageData(0, 0, W, H).data, W, H, 7);
  for (let i = 0; i < da.data.length; i += 4) { const m = da.data[i + 3], l = db[i >> 2]; da.data[i] = m; da.data[i + 1] = Math.max(0, (l - 110)) * 1.75; da.data[i + 2] = m > 20 ? da.data[i + 2] : 0; da.data[i + 3] = 255; }
  // keep the leaf flag (blue) spread slightly so edges don't flicker between colours
  A.putImageData(da, 0, 0);
  const t = new THREE.CanvasTexture(a); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t;
}

// ---------- thread things ----------
const THREAD_V = /* glsl */`attribute vec3 color; attribute vec4 aMat; varying vec3 vC,vO; uniform float uTimeV; attribute float aPop;
 void surf(out vec3 wp, out vec3 wn){ vC=color; vO=position; 
  #ifdef USE_INSTANCING_COLOR
  vC*=instanceColor;
  #endif
  mat4 m=modelMatrix*instanceMatrix; vec2 r=m[3].xz; vec3 p=position*aPop; 
  #ifdef WAVE
  float k=p.y; p.x+=sin(uTimeV*1.7+r.x*3.+k*2.)*.10*k; p.z+=cos(uTimeV*1.3+r.y*2.+k*2.)*.08*k;
  #endif
  vec4 w=m*vec4(p,1.); wp=w.xyz; wp.y+=quiltH(w.xz); if(aPop<.01) wp.y-=3.; wn=normalize(mat3(m)*normal); }`;
const THREAD_F = /* glsl */`varying vec3 vC,vO; uniform float uTwist; void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); float t=.5+.5*sin((vO.x*1.+vO.y*.7+vO.z*.9)*uTwist); vec3 c=vC*(.62+.5*t); 
  gl_FragColor=vec4(lightUp(c,N,V,vW,.8,.05,1.,keyShadow(vW,N,4,0.)),1.); }`;
export function threadInst(geo, count, { twist = 60, wave = false } = {}) {
  const mat = makeMat({ vert: THREAD_V, frag: THREAD_F, defines: wave ? { WAVE: 1 } : {}, uniforms: { uTimeV: U.uTime, uTwist: { value: twist } } });
  const m = cast(new THREE.InstancedMesh(geo, mat, count)); m.frustumCulled = false;
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
  geo.setAttribute('aPop', new THREE.InstancedBufferAttribute(new Float32Array(count), 1)); m.count = count; return m;
}
export const stitchGeo = () => merge([part(tube([[-.150, -.05, 0], [-.10, .022, 0], [0, .040, 0], [.10, .022, 0], [.150, -.05, 0]], .030, 8, 6), '#ffffff', [.8, 0, 0, 0])]);
export const curlGeo = () => merge([
  part(tube([[0, -.1, 0], [.03, .10, .02], [.12, .24, .05], [.10, .38, -.02], [.0, .42, -.08]], .014, 10, 4), '#ffffff', [.8, 0, 0, 0]),
  part(tube([[.1, -.1, .05], [.2, .03, .1], [.36, .05, .06], [.45, .14, 0]], .013, 7, 4), '#ffffff', [.8, 0, 0, 0])]);
export const beckonGeo = () => merge([part(tube([[0, -.15, 0], [.05, .28, .04], [-.12, .55, .08], [-.02, .82, -.06], [.16, .72, -.02], [.06, .60, .10], [-.06, .84, .10], [.02, 1.14, 0], [.16, 1.28, -.04]], .030, 48, 7), '#ffffff', [.8, 0, 0, 0])]);

export function dressWorn() {
  const list = patches.filter(p => p.worn), per = 26, m = threadInst(curlGeo(), list.length * per, { wave: true }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color();
  list.forEach((p, a) => { for (let i = 0; i < per; i++) {
    const r = (s) => { const x = Math.sin((a * 91 + i * 17 + s) * 12.9898) * 43758.5453; return x - Math.floor(x); };
    const side = i % 4, t = r(1) * 3.5 - 1.75, q = 1.66 + r(2) * .12, x = side < 2 ? t : (side === 2 ? q : -q), z = side < 2 ? (side ? q : -q) : t;
    Q.setFromEuler(new THREE.Euler(0, Math.atan2(-z, -x) * -1 + r(3) * 1.6 - .8, 0)); const s = .7 + r(4) * .7;
    M.compose(new THREE.Vector3(p.x + x, 0, p.z + z), Q, new THREE.Vector3(s, s, s)); m.setMatrixAt(a * per + i, M);
    c.set(['#b9ada0', '#9c948c', '#c9bba6', '#8f8a94'][Math.floor(r(5) * 4)]); m.setColorAt(a * per + i, c);
  } });
  const pop = m.geometry.attributes.aPop; pop.array.fill(1);
  m.userData.setWorn = (p, v) => { const a = list.indexOf(p); for (let i = 0; i < per; i++) pop.array[a * per + i] = v; pop.needsUpdate = true; };
  return m;
}
