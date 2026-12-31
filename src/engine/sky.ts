import * as THREE from 'three';
import { RING, SKY_UV } from './glsl';
import { blit, blitTiled, fsMaterial, hdrTarget, rawMaterial, type Uniforms } from './gpu';

type V3 = readonly [number, number, number];

export type SkyParams = {
  /** Direzioni in gradi: azimut 0 = avanti (-z), positivo verso destra. */
  sun: { az: number; el: number; radius: number; irradiance: number; tint: V3 };
  moon: { az: number; el: number; radius: number; maria: number; glow: number; brightness: number };
  /** Coefficienti di diffusione al suolo in km⁻¹ e altezze di scala in km. */
  atmosphere: { rayleigh: V3; rayleighH: number; mie: V3; mieAbs: V3; mieH: number; g: number; ozone: V3 };
  clouds: { base: number; top: number; coverage: number; density: number; scale: number; cirrus: number; tint: V3; hole: number; glow: V3; fade: number };
  plume?: { x: number; z: number; y: number; radius: number; density: number; color: V3; glow: V3 };
  /** Anello di detriti sul piano dell'equatore. `north`: azimut del nord; `lat`: latitudine di chi guarda; raggi in raggi terrestri. */
  ring?: { north: number; lat: number; inner: number; outer: number; brightness: number };
  groundAlbedo: V3;
  stars: number;
  halo: number;
  /** Deriva apparente delle nubi, giri di mappa al secondo su scala quota nube. */
  wind: number;
};

export const dirFrom = (az: number, el: number) => {
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
};

const ATMO = /* glsl */ `
#define RG 6371.
#define RT 6471.
uniform vec3 uRay, uMie, uMieAbs, uOzo, uSunDir, uSunE; uniform vec3 uH; // H rayleigh, H mie, g
vec2 sphere(vec3 o, vec3 d, float r){ float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c; if(h<0.) return vec2(1e9,-1e9); h=sqrt(h); return vec2(-b-h,-b+h); }
void medium(float h, out vec3 sR, out vec3 sM, out vec3 ext){ float r=exp(-h/uH.x),m=exp(-h/uH.y); sR=uRay*r; sM=uMie*m; ext=sR+sM+uMieAbs*m+uOzo*max(0.,1.-abs(h-25.)/15.); }
vec2 tUv(float h, float mu){ return vec2(.5+.5*sign(mu)*sqrt(abs(mu)), sqrt(sat(h/(RT-RG)))); }
`;
const TRANS_FRAG = ATMO + /* glsl */ `in vec2 vUv; out vec4 o; void main(){ float s=vUv.x*2.-1.,mu=sign(s)*s*s,h=vUv.y*vUv.y*(RT-RG);
  vec3 p=vec3(0,RG+max(h,.001),0),d=vec3(sqrt(1.-mu*mu),mu,0); if(sphere(p,d,RG).x>0.&&sphere(p,d,RG).x<1e8){ o=vec4(0); return; }
  float L=sphere(p,d,RT).y; vec3 od=vec3(0),a,b,e; for(int i=0;i<48;i++){ vec3 q=p+d*L*(float(i)+.5)/48.; medium(length(q)-RG,a,b,e); od+=e*L/48.; } o=vec4(exp(-od),1.); }`;
const MULTI_FRAG = ATMO + /* glsl */ `uniform sampler2D tTrans; in vec2 vUv; out vec4 o; void main(){
  float mu=vUv.x*2.-1.,h=vUv.y*(RT-RG)+.01; vec3 p=vec3(0,RG+h,0),sd=vec3(sqrt(1.-mu*mu),mu,0),Lm=vec3(0),F=vec3(0);
  for(int i=0;i<64;i++){ float y=1.-2.*(float(i)+.5)/64.,ph=float(i)*2.39996,r=sqrt(1.-y*y); vec3 d=vec3(r*cos(ph),y,r*sin(ph)); vec2 g=sphere(p,d,RG); bool hit=g.x>0.&&g.x<1e8; float L=hit?g.x:sphere(p,d,RT).y; vec3 T=vec3(1),a,b,e;
    for(int j=0;j<20;j++){ vec3 q=p+d*L*(float(j)+.5)/20.; float hq=length(q)-RG; medium(hq,a,b,e); vec3 dT=exp(-e*L/20.),s=a+b,k=(1.-dT)/max(e,1e-7); float ms=dot(q/length(q),sd); vec3 Ts=texture(tTrans,tUv(hq,ms)).rgb; Lm+=T*s*k*Ts/(4.*PI); F+=T*s*k; T*=dT; } }
  Lm/=64.; F/=64.; o=vec4(Lm/(1.-min(F,vec3(.97))),1.); }`;
/** Cielo senza nubi. Sotto l'orizzonte prolunga la foschia: serve alla nebbia, non è terreno. */
const ATMO_FRAG = ATMO + SKY_UV + /* glsl */ `uniform sampler2D tTrans,tMulti; in vec2 vUv; out vec4 o; void main(){
  vec3 d=skyDir(vUv); d.y=max(d.y,.002); d=normalize(d); vec3 p=vec3(0,RG+.02,0); float L=sphere(p,d,RT).y, c=dot(d,uSunDir),g=uH.z; vec3 T=vec3(1),S=vec3(0),a,b,e;
  float pr=3./(16.*PI)*(1.+c*c), pm=mix((1.-g*g)/pow(1.+g*g-2.*g*c,1.5), .84/pow(1.09+.6*c,1.5),.2)/(4.*PI), prev=0.;
  for(int i=0;i<64;i++){ float t=L*sq((float(i)+1.)/64.),dt=t-prev; vec3 q=p+d*(prev+dt*.5); prev=t; float h=length(q)-RG; medium(h,a,b,e); vec3 dT=exp(-e*dt),k=(1.-dT)/max(e,1e-7); float ms=dot(q/length(q),uSunDir);
    vec3 Ts=texture(tTrans,tUv(h,ms)).rgb, M=texture(tMulti,vec2(ms*.5+.5,h/(RT-RG))).rgb; S+=T*k*(Ts*(a*pr+b*pm)+M*(a+b)); T*=dT; }
  o=vec4(S*uSunE,1.); }`;

const NOISE3_FRAG = /* glsl */ `uniform float uZ; in vec2 vUv; out vec4 o;
  vec3 h33(vec3 p,float r){ p=mod(p,r); p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
  float wor(vec3 p,float r){ p*=r; vec3 i=floor(p),f=fract(p); float d=1.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); vec3 q=g+h33(i+g,r)-f; d=min(d,dot(q,q)); } return 1.-sqrt(d); }
  float per(vec3 p,float r){ p*=r; vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.); float s[8]; for(int k=0;k<8;k++){ vec3 g=vec3(k&1,(k>>1)&1,(k>>2)&1); s[k]=dot(normalize(h33(i+g,r)*2.-1.),f-g); }
    return mix(mix(mix(s[0],s[1],u.x),mix(s[2],s[3],u.x),u.y),mix(mix(s[4],s[5],u.x),mix(s[6],s[7],u.x),u.y),u.z); }
  void main(){ vec3 p=vec3(vUv,uZ); float pf=0.,a=1.; for(float r=4.;r<40.;r*=2.){ pf+=a*per(p,r); a*=.5; } pf=sat(pf*.75+.5);
    float w1=wor(p,4.)*.625+wor(p,8.)*.25+wor(p,16.)*.125, w2=wor(p,8.)*.625+wor(p,16.)*.25+wor(p,32.)*.125, w3=wor(p,16.)*.65+wor(p,32.)*.35;
    o=vec4(sat((pf-(w1-1.))/(2.-w1)),w1,w2,w3); }`;

const CLOUD_FRAG = ATMO + /* glsl */ `
uniform sampler2D tTrans,tAtmo; uniform sampler3D tNoise; uniform vec4 uCl, uCl2; uniform vec3 uTint,uHoleDir,uGlow,uPlumeCol,uPlumeGlow; uniform vec4 uPlume; uniform vec2 uPlume2; uniform vec3 uSkyAmb;
${SKY_UV}
in vec2 vUv; out vec4 o;
// uCl: base, top, copertura, densità · uCl2: scala, cirri, foro, dissolvenza con la distanza
float remap(float v,float a,float b){ return sat((v-a)/(b-a)); }
float dens(vec3 p, bool fine){ float h=(length(p)-RG-uCl.x)/(uCl.y-uCl.x); if(h<0.||h>1.) return 0.; vec3 q=p; q.y-=RG;
  vec3 s=q*uCl2.x; vec4 n=textureLod(tNoise,s*.115,0.); float big=textureLod(tNoise,vec3(s.x*.021,.3,s.z*.021),0.).r;
  float cov=sat(uCl.z+(big-.5)*1.3); vec3 dir=normalize(q); cov*=mix(1.,smoothstep(uCl2.z*.2,uCl2.z*1.25,acos(clamp(dot(dir,uHoleDir),-1.,1.))+.75*(big-.5)+.34*(n.g-.55)),step(.001,uCl2.z));
  float g=smoothstep(0.,.12,h)*smoothstep(1.,.35,h), b=remap(n.r*g,1.-cov,1.)*cov; if(b<=0.) return 0.;
  if(fine){ vec4 m=textureLod(tNoise,s*.61+n.rgb*.05,0.); float e=m.g*.6+m.b*.3+m.a*.1; b=remap(b,mix(e,1.-e,sat(h*4.))*.38,1.); }
  return b*uCl.w; }
float plume(vec3 q){ if(uPlume.w<=0.) return 0.; float y=q.y-uPlume.y; if(y<0.) return 0.; vec2 c=uPlume.xz+vec2(.55,.18)*pow(y,1.35); float r=uPlume.w*(1.+y*uPlume2.x), d=length(q.xz-c)/r;
  vec4 n=textureLod(tNoise,q*vec3(.42,.34,.42)/max(.6,r*1.3)+vec3(.1,-.2,0),0.), m=textureLod(tNoise,q*1.7/max(.6,r),0.); return smoothstep(.0,.42,(1.-d)+(n.r-.62)*1.5+(m.g-.5)*.45)*uPlume2.y*smoothstep(9.,4.,y)*smoothstep(0.,.15,y); }
float hg(float c,float g){ return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)/(4.*PI); }
void main(){ float el=vUv.y*vUv.y*PI*.5+.0006, az=(vUv.x-.5)*2.*PI; vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)), p=vec3(0,RG+.02,0), S=vec3(0); float T=1., c=dot(d,uSunDir), j=hash12(gl_FragCoord.xy), far=0.,wsum=1e-5;
  float ph[3]; for(int k=0;k<3;k++){ float f=pow(.55,float(k)); ph[k]=mix(hg(c,.78*f),hg(c,-.25*f),.3); }
  if(uPlume.w>0.){ float pd=length(uPlume.xz), t0=pd-3.4,t1=pd+5.5,dt=(t1-t0)/130.; for(int i=0;i<130;i++){ float t=t0+(float(i)+j*.6)*dt; vec3 q=d*t; float s=plume(q); if(s>.002){ float od=0.; for(int k=1;k<=5;k++) od+=plume(q+uSunDir*float(k)*.16)*.16; float e=s*dt,a=1.-exp(-e*3.);
      vec3 sun=uSunE*texture(tTrans,tUv(q.y,uSunDir.y)).rgb, L=vec3(0); float w=1.; for(int k=0;k<3;k++){ L+=w*sun*ph[k]*exp(-od*3.4*w); w*=.5; } L=L*3.2+uSkyAmb*(.35+.12*q.y); L*=uPlumeCol; L+=uPlumeGlow*exp(-max(0.,q.y-uPlume.y)*2.4)*exp(-s*.6); S+=T*a*L; T*=1.-a; wsum+=a; far+=a*t; } if(T<.01) break; } }
  float t0=sphere(p,d,RG+uCl.x).y,t1=sphere(p,d,RG+uCl.y).y,len=min(t1-t0,26.); float n=96.,dt=len/n, clS=0.;
  for(float i=0.;i<n;i++){ float t=t0+(i+j)*dt; vec3 q=p+d*t; float s=dens(q,true); if(s>.001){ float h=length(q)-RG, od=0.,st=.09; vec3 l=q; for(int k=0;k<6;k++){ l+=uSunDir*st; od+=dens(l,k<3)*st; st*=1.7; }
      vec3 sun=uSunE*texture(tTrans,tUv(h,dot(normalize(q),uSunDir))).rgb, L=vec3(0); float w=1.; for(int k=0;k<3;k++){ L+=w*sun*ph[k]*exp(-od*w*5.); w*=.5; } float hh=(h-uCl.x)/(uCl.y-uCl.x);
      L=L*2.6*mix(1.,1.-exp(-s*dt*18.),.35)+uSkyAmb*mix(.45,1.,hh); L*=uTint; vec2 gq=q.xz-uPlume.xz; L+=uGlow*(1./(1.+dot(q.xz-vec2(.07,-.25),q.xz-vec2(.07,-.25))*.22)+.9/(1.+dot(gq,gq)*.16))*exp(-hh*3.5);
      float a=1.-exp(-s*dt*7.); S+=T*a*L; T*=1.-a; wsum+=a; far+=a*t; clS+=a; } if(T<.01) break; }
  if(uCl2.y>0.){ float tc=sphere(p,d,RG+9.).y; vec2 q=(d*tc).xz; vec2 w=vec2(q.x*.82+q.y*.57,-q.x*.57+q.y*.82); float f=0.,a=.5; vec2 u=w*vec2(.028,.12); u+=.35*vec2(vnoise(u*1.7),vnoise(u*1.7+9.)); for(int k=0;k<6;k++){ f+=a*vnoise(u); u=u*vec2(2.05,2.3)+3.7; a*=.52; }
    float ci=smoothstep(.46,.86,f)*uCl2.y*smoothstep(.0,.35,vnoise(w*.021+4.)); vec3 sun=uSunE*texture(tTrans,tUv(9.,uSunDir.y)).rgb; vec3 L=sun*(hg(c,.72)*1.1+.07)+uSkyAmb*.8; S+=T*ci*L; T*=1.-ci; wsum+=ci*.5; far+=ci*.5*min(tc,60.); }
  float al=1.-T, dist=far/wsum, k=1.-exp(-dist*uCl2.w); vec3 atm=texture(tAtmo,skyUv(d)).rgb; S=mix(S,atm*al,k); o=vec4(S,T); }`;

/** Somma cielo, nubi e suolo: riflessi, nebbia e armoniche partono da qui. */
const COMBINE_FRAG = SKY_UV + /* glsl */ `uniform sampler2D tAtmo,tCloud; uniform vec3 uGround; in vec2 vUv; out vec4 o; void main(){ vec3 d=skyDir(vUv); vec3 a=texture(tAtmo,vUv).rgb; vec2 u=vec2(vUv.x,sat((vUv.y-.5)*2.)); vec4 c=vec4(0,0,0,0); for(int i=0;i<4;i++) c+=textureLod(tCloud,u+(vec2(i&1,i>>1)-.5)*vec2(.0008,.004),0.)*.25; vec3 s=a*c.a+c.rgb; o=vec4(mix(s,uGround,smoothstep(.0,-.09,d.y)),1.); }`;

const MOON_FRAG = /* glsl */ `uniform vec3 uL; uniform vec4 uM; in vec2 vUv; out vec4 o; // uM: mari, bagliore, seme
  vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
  float cr(vec3 p,float s){ p*=s; vec3 i=floor(p),f=fract(p); float h=0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z),r=h33(i+g+uM.z); float R=.12+.38*r.x*r.x, d=length(g+r-f)/R; if(d<2.) h+=R*(d<1.?(d*d-1.)*.55+.12:.12*exp(-(d-1.)*4.)); } return h/s; }
  float n3(vec3 p){ return vnoise3(p)*.5+vnoise3(p*2.1+3.)*.25+vnoise3(p*4.3+7.)*.125+vnoise3(p*8.7)*.0625; }
  float ht(vec3 p){ float h=0.; h+=cr(p,2.)*.55; h+=cr(p,4.3)*.8; h+=cr(p,9.1); h+=cr(p,19.); h+=cr(p,41.); h+=cr(p,83.)*1.1; return h+.012*n3(p*9.); }
  void main(){ vec2 q=(vUv*2.-1.)*1.02; float r2=dot(q,q); if(r2>1.){ o=vec4(0); return; } vec3 p=vec3(q,sqrt(1.-r2)); float e=.0022,h=ht(p); vec3 tx=normalize(cross(vec3(0,1,0),p)),ty=cross(p,tx);
    vec3 n=normalize(p-(tx*(ht(normalize(p+tx*e))-h)+ty*(ht(normalize(p+ty*e))-h))/e*1.25); float nl=max(dot(n,uL),0.),nv=max(p.z,.05); float li=mix(nl,2.*nl/(nl+nv),.65)*smoothstep(-.02,.06,dot(p,uL));
    float mare=smoothstep(.5,.62,n3(p*1.7+uM.z))*uM.x; float alb=mix(.17,.07,mare)*(.75+.6*n3(p*14.)); vec3 c=vec3(1.,.97,.92)*alb*li;
    float ve=abs(n3(p*3.1+11.)-.47); float crack=exp(-ve*95.)*smoothstep(.42,.6,n3(p*2.3+5.)); c+=uM.y*vec3(1.,.21,.035)*(crack*.55+.05*smoothstep(.02,-.03,h)*n3(p*5.));
    o=vec4(c,smoothstep(1.,.985,r2)); }`;

const SKY_VERT = /* glsl */ `in vec3 position; uniform mat4 uInvVP; out vec3 vD; void main(){ vec4 a=uInvVP*vec4(position.xy,1.,1.); vD=a.xyz/a.w; gl_Position=vec4(position.xy,1.,1.); }`;
const SKY_FRAG = SKY_UV + RING + /* glsl */ `
uniform sampler2D tAtmo,tCloud,tMoon,tSkyNoise; uniform vec3 uCam,uSunDir,uSunDisc,uMoonDir,uMoonR,uMoonU,uFlashDir; uniform vec4 uMoonP,uSkyMisc,uFlashSky; uniform vec2 uPlumeAz; uniform float uTime; uniform vec4 uMetA[4],uMetB[4]; uniform vec3 uFlashCol,uPole; uniform vec3 uRing;
in vec3 vD; out vec4 o;
vec4 cloudAt(vec3 d, vec2 sh){ // Spostamento sul piano della nube, poi ritorno alla mappa.
  vec3 q=vec3(d.x/max(d.y,.015),1.,d.z/max(d.y,.015)); q.xz+=sh; q=normalize(q); float el=asin(q.y)/(PI*.5); return textureLod(tCloud,vec2(atan(q.x,-q.z)/(2.*PI)+.5,sqrt(max(el,0.))),0.); }
vec4 clouds(vec3 d){ float pl=smoothstep(uPlumeAz.y,uPlumeAz.y*.55,abs(atan(d.x,-d.z)-uPlumeAz.x))*smoothstep(.95,.5,d.y); const float P=70.; float f=uTime/P; vec4 r=vec4(0);
  for(int i=0;i<2;i++){ float x=fract(f+float(i)*.5), w=1.-abs(x*2.-1.); vec4 a=cloudAt(d,vec2(.8,.35)*(x-.5)*P*uSkyMisc.x);
    if(pl>0.){ float el=asin(max(d.y,0.))/(PI*.5), az=atan(d.x,-d.z)/(2.*PI)+.5; vec2 u=vec2(az+(vnoise(vec2(az*160.,el*60.-uTime*.012))-.5)*.004*(x-.5),el-(x-.5)*.022*sqrt(max(el,0.)*4.)); a=mix(a,textureLod(tCloud,vec2(u.x,sqrt(max(u.y,0.))),0.),pl); }
    r+=a*w; } return r; }
void main(){ vec3 d=normalize(vD); vec3 c=textureLod(tAtmo,skyUv(d),0.).rgb; float ca=dot(d,uSunDir), ang=acos(clamp(ca,-1.,1.)); vec3 behind=vec3(0);
  float sr=uSkyMisc.y, r=ang/sr; if(r<1.) behind+=uSunDisc*(1.-.6*(1.-sqrt(1.-r*r)))*smoothstep(1.,.96,r);
  if(uSkyMisc.z>0.&&d.y>.0){ vec3 a=abs(d); vec2 g=(a.x>a.y&&a.x>a.z?d.yz/a.x:a.y>a.z?d.xz/a.y:d.xy/a.z)*190.; vec2 id=floor(g); vec2 h=hash22(id+(a.x>a.y?31.:0.)); if(h.x>.955) behind+=uSkyMisc.z*exp(-dot(fract(g)-.5-.3*(h-.5),fract(g)-.5-.3*(h-.5))*85.)*pow(h.y,5.)*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),h.y)*(.8+.2*sin(uTime*3.+h.x*900.))*smoothstep(.02,.3,d.y); }
  vec2 mq=vec2(dot(d,uMoonR),dot(d,uMoonU))/uMoonP.x; if(dot(d,uMoonDir)>0.&&dot(mq,mq)<1.05){ vec4 m=texture(tMoon,mq/1.02*.5+.5); behind=mix(behind,m.rgb*uMoonP.y,m.a); }
  float ml=exp(-max(0.,length(mq)-1.)*2.2)*step(0.,dot(d,uMoonDir)); behind+=uMoonP.z*vec3(1.,.72,.5)*ml*step(1.,length(mq));
  if(uRing.z>0.&&d.y>0.){ // Lo sguardo incontra il piano dell'equatore; dietro la Terra l'anello è in ombra.
    float dp=dot(d,uPole), t=-uPole.y/dp; if(t>0.){ vec3 q=vec3(0.,1.,0.)+d*t; float a=1.-exp(-.5*ringAt((length(q)-uRing.x)/(uRing.y-uRing.x),0.)/max(abs(dp),.08)); behind+=vec3(1.,.95,.87)*uRing.z*a*ringLit(q,uSunDir)*exp(-.1/max(d.y,.03)); } }
  for(int i=0;i<4;i++){ vec4 A=uMetA[i],B=uMetB[i]; if(A.w<=0.) continue; vec3 ax=normalize(cross(A.xyz,B.xyz)); float off=abs(dot(d,ax)); vec3 tg=cross(ax,A.xyz); float al=atan(dot(d,tg),dot(d,A.xyz)), tot=acos(dot(A.xyz,B.xyz)), hd=A.w*tot*1.25, tail=hd-al; float w=.0009+.0016*B.w; if(tail>0.&&al>0.) behind+=vec3(1.,.72,.42)*B.w*90.*exp(-tail*(7.+16.*A.w))*exp(-sq(off/w))*smoothstep(1.,.75,A.w); float hdist=length(vec2(al-hd,off)); behind+=vec3(1.,.86,.62)*B.w*smoothstep(1.,.8,A.w)*(260.*exp(-sq(hdist/(w*2.)))+3.*exp(-hdist*55.)); }
  vec4 k=clouds(d);
  c=(c+behind)*k.a+k.rgb;
  if(uSkyMisc.w>0.){ // Alone di 22° e pareli: rifrazione nei prismi di ghiaccio sospesi.
    float deg=degrees(ang), s=smoothstep(.0,.04,d.y)*uSkyMisc.w; vec3 hc=vec3(smoothstep(21.3,22.1,deg),smoothstep(21.6,22.5,deg),smoothstep(21.9,22.9,deg))*exp(-max(0.,deg-22.3)*.42); vec2 sa=vec2(atan(uSunDir.x,-uSunDir.z),asin(uSunDir.y)); float daz=degrees(atan(d.x,-d.z)-sa.x)*cos(sa.y), del=degrees(asin(d.y)-sa.y); 
    vec3 dog=vec3(0); float ad=abs(daz); vec3 dd=vec3(ad-22.3,ad-22.8,ad-23.4); dog=exp(-dd*dd*mix(vec3(.16),vec3(.9),step(dd,vec3(0))))*exp(-del*del*.35)*2.6; float tan2=exp(-sq(del-22.4-.018*daz*daz)*1.6)*exp(-daz*daz*.012)*1.1; float par=exp(-del*del*9.)*exp(-ad*.03)*.16; c+=uSunDisc*2.2e-5*s*(hc*.55+dog+tan2+par)*mix(.4,1.,k.a); }
  c+=uFlashCol*uFlashSky.w*(1.-k.a*.7)*exp(-3.2*acos(clamp(dot(d,uFlashSky.xyz),-1.,1.)));
  o=vec4(min(c,vec3(6000.)),0.); }`;

export class Sky {
  readonly uniforms: Uniforms;
  readonly mesh: THREE.Mesh;
  readonly sunDir: THREE.Vector3;
  readonly moonDir: THREE.Vector3;
  /** Irradianza solare al suolo, già filtrata da atmosfera e nubi. */
  readonly sunColor = new THREE.Vector3();
  readonly sh = Array.from({ length: 9 }, () => new THREE.Vector3());
  private readonly targets: THREE.WebGLRenderTarget[] = [];
  readonly atmo = this.own(hdrTarget(1024, 512, { wrapS: THREE.RepeatWrapping }));
  readonly combined = this.own(hdrTarget(1024, 512, { wrapS: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }));
  private readonly cloud = this.own(hdrTarget(4096, 1024, { wrapS: THREE.RepeatWrapping }));
  private readonly moon = this.own(hdrTarget(1024, 1024, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }));

  constructor(private readonly r: THREE.WebGLRenderer, private readonly p: SkyParams) {
    this.sunDir = dirFrom(p.sun.az, p.sun.el);
    this.moonDir = dirFrom(p.moon.az, p.moon.el);
    const mr = new THREE.Vector3().crossVectors(this.moonDir, new THREE.Vector3(0, 1, 0)).normalize(), mu = new THREE.Vector3().crossVectors(mr, this.moonDir);
    const v4 = () => new THREE.Vector4();
    this.uniforms = {
      uInvVP: { value: new THREE.Matrix4() }, uTime: { value: 0 }, uCam: { value: new THREE.Vector3() },
      tAtmo: { value: this.atmo.texture }, tCloud: { value: this.cloud.texture }, tMoon: { value: this.moon.texture },
      uSunDir: { value: this.sunDir }, uSunDisc: { value: new THREE.Vector3() }, uMoonDir: { value: this.moonDir }, uMoonR: { value: mr }, uMoonU: { value: mu },
      uMoonP: { value: new THREE.Vector4(Math.sin(THREE.MathUtils.degToRad(p.moon.radius)), p.moon.brightness, p.moon.glow * 0.02, 0) },
      uSkyMisc: { value: new THREE.Vector4(p.wind, THREE.MathUtils.degToRad(p.sun.radius), p.stars, p.halo) },
      uPole: { value: p.ring ? dirFrom(p.ring.north, p.ring.lat) : new THREE.Vector3(0, 1, 0) }, uRing: { value: new THREE.Vector3(p.ring?.inner ?? 1, p.ring?.outer ?? 2, p.ring?.brightness ?? 0) },
      uPlumeAz: { value: new THREE.Vector2(p.plume ? Math.atan2(p.plume.x + 1.2, -p.plume.z) : 9, p.plume ? 0.42 : 0) },
      uMetA: { value: [v4(), v4(), v4(), v4()] }, uMetB: { value: [v4(), v4(), v4(), v4()] },
      uFlashSky: { value: new THREE.Vector4(0, 1, 0, 0) }, uFlashCol: { value: new THREE.Vector3(5, 5.6, 8) },
    };
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), rawMaterial({ vert: SKY_VERT, frag: SKY_FRAG, uniforms: this.uniforms, depthWrite: false, depthTest: true }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
  }

  private own(t: THREE.WebGLRenderTarget) { this.targets.push(t); return t; }

  async bake() {
    const { r, p } = this, a = p.atmosphere, v = (c: V3) => new THREE.Vector3(...c);
    const tmp: { dispose(): void }[] = [];
    const keep = <T extends { dispose(): void }>(x: T) => (tmp.push(x), x);
    const sunE = v(p.sun.tint).multiplyScalar(p.sun.irradiance);
    const atmoU: Uniforms = { uRay: { value: v(a.rayleigh) }, uMie: { value: v(a.mie) }, uMieAbs: { value: v(a.mieAbs) }, uOzo: { value: v(a.ozone) }, uH: { value: new THREE.Vector3(a.rayleighH, a.mieH, a.g) }, uSunDir: { value: this.sunDir }, uSunE: { value: sunE } };
    const run = (frag: string, u: Uniforms, t: THREE.WebGLRenderTarget) => blit(r, keep(fsMaterial(frag, { ...atmoU, ...u })), t);

    const trans = keep(hdrTarget(256, 64)), multi = keep(hdrTarget(32, 32));
    run(TRANS_FRAG, {}, trans);
    run(MULTI_FRAG, { tTrans: { value: trans.texture } }, multi);
    run(ATMO_FRAG, { tTrans: { value: trans.texture }, tMulti: { value: multi.texture } }, this.atmo);

    const noise = keep(new THREE.WebGL3DRenderTarget(96, 96, 96, { depthBuffer: false }));
    Object.assign(noise.texture, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping });
    const nm = keep(fsMaterial(NOISE3_FRAG, { uZ: { value: 0 } }));
    for (let z = 0; z < 96; z++) { nm.uniforms.uZ!.value = (z + 0.5) / 96; blit(r, nm, noise, z); }

    const amb = await this.average(this.atmo, true), c = p.clouds, pl = p.plume;
    const cm = keep(fsMaterial(CLOUD_FRAG, {
      ...atmoU, tTrans: { value: trans.texture }, tAtmo: { value: this.atmo.texture }, tNoise: { value: noise.texture }, uSkyAmb: { value: amb },
      uCl: { value: new THREE.Vector4(c.base, c.top, c.coverage, c.density) }, uCl2: { value: new THREE.Vector4(c.scale, c.cirrus, c.hole, c.fade) },
      uTint: { value: v(c.tint) }, uHoleDir: { value: this.moonDir }, uGlow: { value: v(c.glow) },
      uPlume: { value: pl ? new THREE.Vector4(pl.x, pl.y, pl.z, pl.radius) : new THREE.Vector4(99, 0, 99, 0) }, uPlume2: { value: new THREE.Vector2(0.85, pl?.density ?? 0) },
      uPlumeCol: { value: v(pl?.color ?? [1, 1, 1]) }, uPlumeGlow: { value: v(pl?.glow ?? [0, 0, 0]) },
    }));
    await blitTiled(r, cm, this.cloud, 32);

    const L = new THREE.Vector3(this.sunDir.dot(this.uniforms.uMoonR!.value), this.sunDir.dot(this.uniforms.uMoonU!.value), -this.sunDir.dot(this.moonDir)).normalize();
    blit(r, keep(fsMaterial(MOON_FRAG, { uL: { value: L }, uM: { value: new THREE.Vector4(p.moon.maria, p.moon.glow, 3.7, 0) } })), this.moon);

    // Trasmittanza verso il sole, integrata qui con gli stessi coefficienti dello shader.
    const ext = [0, 0, 0], el = Math.max(this.sunDir.y, 0.01);
    for (let i = 0; i < 200; i++) { const s = 0.25 * i * (1 + i / 60), ds = 0.25 * (1 + i / 30), h = Math.sqrt(6371.02 ** 2 + s * s + 2 * 6371.02 * s * el) - 6371; if (h > 100) break; for (let k = 0; k < 3; k++) ext[k]! += ds * (a.rayleigh[k]! * Math.exp(-h / a.rayleighH) + (a.mie[k]! + a.mieAbs[k]!) * Math.exp(-h / a.mieH) + a.ozone[k]! * Math.max(0, 1 - Math.abs(h - 25) / 15)); }
    this.sunColor.set(...(ext.map((e) => Math.exp(-e)) as [number, number, number])).multiply(sunE);
    (this.uniforms.uSunDisc!.value as THREE.Vector3).copy(this.sunColor).multiplyScalar(1 / (Math.PI * THREE.MathUtils.degToRad(p.sun.radius) ** 2)).multiplyScalar(0.25);

    const ground = { value: new THREE.Vector3() };
    const comb = keep(fsMaterial(COMBINE_FRAG, { tAtmo: { value: this.atmo.texture }, tCloud: { value: this.cloud.texture }, uGround: ground }));
    blit(r, comb, this.combined);
    await this.projectSH();
    const up = this.irradiance(new THREE.Vector3(0, 1, 0));
    ground.value.copy(this.sunColor).multiplyScalar(this.sunDir.y / Math.PI).add(up).multiply(v(p.groundAlbedo));
    blit(r, comb, this.combined);
    await this.projectSH();
    r.setRenderTarget(null);
    tmp.forEach((t) => t.dispose());
  }

  /** Irradianza/π del cielo per una normale: la stessa formula di shIrr nello shader. */
  irradiance(n: THREE.Vector3) {
    const b = [1, n.y, n.z, n.x, n.x * n.y, n.y * n.z, 3 * n.z * n.z - 1, n.x * n.z, n.x * n.x - n.y * n.y], o = new THREE.Vector3();
    b.forEach((w, i) => o.addScaledVector(this.sh[i]!, w));
    return o;
  }

  private async read(src: THREE.WebGLRenderTarget) {
    const t = new THREE.WebGLRenderTarget(64, 32, { type: THREE.FloatType, depthBuffer: false });
    const m = fsMaterial(`uniform sampler2D t; in vec2 vUv; out vec4 o; void main(){ vec4 s=vec4(0); for(int y=0;y<4;y++)for(int x=0;x<4;x++) s+=textureLod(t,vUv+(vec2(x,y)-1.5)/vec2(256.,128.),0.); o=min(s/16.,vec4(200.)); }`, { t: { value: src.texture } });
    blit(this.r, m, t);
    const px = new Float32Array(64 * 32 * 4);
    await this.r.readRenderTargetPixelsAsync(t, 0, 0, 64, 32, px);
    t.dispose(); m.dispose();
    return px;
  }

  private *texels() {
    for (let j = 0; j < 32; j++) for (let i = 0; i < 64; i++) {
      const s = ((j + 0.5) / 32 - 0.5) * 2, el = Math.sign(s) * s * s * Math.PI * 0.5, az = ((i + 0.5) / 64 - 0.5) * 2 * Math.PI;
      const dEl = 2 * Math.abs(s) * Math.PI * 0.5 * (2 / 32), w = dEl * Math.cos(el) * ((2 * Math.PI) / 64);
      yield { k: (j * 64 + i) * 4, x: Math.sin(az) * Math.cos(el), y: Math.sin(el), z: -Math.cos(az) * Math.cos(el), w };
    }
  }

  private async average(t: THREE.WebGLRenderTarget, upper: boolean) {
    const px = await this.read(t), o = new THREE.Vector3();
    let W = 0;
    for (const { k, y, w } of this.texels()) if (!upper || y > 0) { o.x += px[k]! * w; o.y += px[k + 1]! * w; o.z += px[k + 2]! * w; W += w; }
    return o.multiplyScalar(1 / W);
  }

  private async projectSH() {
    const px = await this.read(this.combined);
    // Costanti di Ramamoorthi-Hanrahan accorpate: risultato = irradianza/π.
    const K = [0.282095 ** 2, ...Array(3).fill((0.488603 ** 2 * 2) / 3), 1.092548 ** 2 / 4, 1.092548 ** 2 / 4, 0.315392 ** 2 / 4, 1.092548 ** 2 / 4, 0.546274 ** 2 / 4] as number[];
    this.sh.forEach((s) => s.set(0, 0, 0));
    for (const { k, x, y, z, w } of this.texels()) {
      const b = [1, y, z, x, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y];
      for (let i = 0; i < 9; i++) { const f = b[i]! * K[i]! * w; const s = this.sh[i]!; s.x += px[k]! * f; s.y += px[k + 1]! * f; s.z += px[k + 2]! * f; }
    }
  }

  dispose() { this.targets.forEach((t) => t.dispose()); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

