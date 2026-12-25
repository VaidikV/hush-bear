// Light and small helpers shared by every shader.
export const NOISE = /* glsl */`
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
`;

export const LIGHT = /* glsl */`
uniform float uTime, uDawn, uWarm, uKeyFall, uShadowSoft;
uniform vec3 uKeyPos,uKeyCol,uMoonDir,uMoonCol,uAmbTop,uAmbBot;
uniform mat4 uKeyMat; uniform highp sampler2DShadow uShadow;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float keyShadow(vec3 wp, vec3 n, int taps, float rot){
  vec3 L=normalize(uKeyPos-wp); vec4 s=uKeyMat*vec4(wp+n*.05+L*.05,1.); if(s.w<=0.) return 1.;
  vec3 c=s.xyz/s.w*.5+.5; if(any(lessThan(c.xy,vec2(.002)))||any(greaterThan(c.xy,vec2(.998)))) return 1.;
  float sum=0., rad=.0042*uShadowSoft;
  for(int i=0;i<taps;i++){ float r=sqrt((float(i)+.5)/float(taps)), a=float(i)*2.39996+rot;
    sum+=texture(uShadow,vec3(c.xy+vec2(cos(a),sin(a))*r*rad,c.z-.00035)); }
  return sum/float(taps); }
vec3 lightUp(vec3 alb, vec3 N, vec3 V, vec3 P, float fuzz, float gloss, float ao, float sh){
  vec3 Lv=uKeyPos-P; float d=length(Lv); vec3 L=Lv/d;
  float att=mix(1., min(1.75/(1.+d*d/430.), .92+.10/(1.+d*d/60.)), uKeyFall);
  float w=.18+.30*fuzz, ndl=dot(N,L), nd=clamp((ndl+w)/(1.+w),0.,1.); 
  vec3 dif=pow(vec3(nd),vec3(.92,1.12,1.3));                       // light bleeds warm through cloth
  vec3 key=uKeyCol*att*dif*mix(sh,1.,.05);
  float md=clamp((dot(N,uMoonDir)+.35)/1.35,0.,1.); vec3 moon=uMoonCol*md*md;
  vec3 amb=mix(uAmbBot,uAmbTop,N.y*.5+.5)*ao;
  float nv=clamp(dot(N,V),0.,1.), rim=pow(1.-nv,3.);
  vec3 tint=mix(alb,vec3(dot(alb,vec3(.33))),-.15);
  vec3 c=alb*(key+moon*ao+amb);
  c+=tint*(1.-tint)*key*.18;                                       // a second bounce between threads
  c+=fuzz*rim*(amb*.9+key*.35+moon*.7)*mix(alb,vec3(1.),.35);
  vec3 H=normalize(L+V); float nh=clamp(dot(N,H),0.,1.); float pw=mix(12.,240.,gloss);
  c+=gloss*(uKeyCol*att*sh*step(0.,ndl)*pow(nh,pw)*(pw+8.)/60. + uMoonCol*pow(clamp(dot(N,normalize(uMoonDir+V)),0.,1.),pw)*(pw+8.)/70.);
  c+=gloss*(.04+.5*pow(1.-nv,5.))*mix(uAmbBot,uAmbTop,reflect(-V,N).y*.5+.5)*1.6;
  return c; }
`;
