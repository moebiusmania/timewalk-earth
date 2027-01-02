import * as THREE from 'three';
import { LIGHTING, TERRAIN } from './glsl';
import { blit, dataTexture, fsMaterial, hdrTarget, type Uniforms } from './gpu';
import { WATERLINE } from './water';

export type Quality = { scale: number; shadow: number; density: number; aoSlices: number; volSteps: number };
export type QualityId = 'bassa' | 'media' | 'alta' | 'ultra';
export const QUALITY: Record<QualityId, Quality> = {
  bassa: { scale: 0.6, shadow: 1024, density: 2, aoSlices: 1, volSteps: 12 },
  media: { scale: 0.75, shadow: 2048, density: 1.5, aoSlices: 2, volSteps: 18 },
  alta: { scale: 1, shadow: 3072, density: 1, aoSlices: 2, volSteps: 26 },
  ultra: { scale: 1.25, shadow: 4096, density: 1, aoSlices: 3, volSteps: 36 },
};

export type PostParams = {
  /** Esposizione chiave e limiti dell'adattamento dell'occhio (in EV). */
  exposure: number; adapt: number;
  fog: { density: number; falloff: number; base: number; g: number; mist: number; sky: number };
  grade: { slope: readonly [number, number, number]; power: readonly [number, number, number]; saturation: number; bloom: number; vignette: number };
  heat: number;
};

const DEPTHLIB = /* glsl */ `uniform sampler2D tDepth; uniform mat4 uInvP; vec3 vpos(vec2 uv){ vec4 p=uInvP*vec4(vec3(uv,textureLod(tDepth,uv,0.).r)*2.-1.,1.); return p.xyz/p.w; }`;

const AO_FRAG = DEPTHLIB + /* glsl */ `uniform mat4 uProj; uniform vec2 uRes; uniform vec3 uSunV; uniform int uFrame; in vec2 vUv; out vec4 o;
void main(){ float d=textureLod(tDepth,vUv,0.).r; if(d>=1.){ o=vec4(1,1,1e4,1); return; } vec3 p=vpos(vUv); vec2 e=1./uRes;
  vec3 l=vpos(vUv-vec2(e.x,0)),r=vpos(vUv+vec2(e.x,0)),b=vpos(vUv-vec2(0,e.y)),t=vpos(vUv+vec2(0,e.y)); vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p, dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p; vec3 n=normalize(cross(dx,dy)), v=normalize(-p);
  float j=ign(gl_FragCoord.xy,uFrame), j2=ign(gl_FragCoord.yx+17.,uFrame), R=mix(.75,3.,sat(-p.z/40.)), pr=min(R*uProj[1][1]*.5/-p.z,.16), vis=0.;
  for(int s=0;s<SLICES;s++){ float phi=(float(s)+j)*PI/float(SLICES); vec2 om=vec2(cos(phi),sin(phi)); vec3 dir=vec3(om,0.), od=dir-dot(dir,v)*v, ax=normalize(cross(dir,v)), pn=n-ax*dot(n,ax); float ln=length(pn), sg=sign(dot(od,pn)), cn=sat(dot(pn,v)/max(ln,1e-4)), gn=sg*acos(cn);
    for(int sd=0;sd<2;sd++){ float k=sd==0?-1.:1., hc=-1.; for(int i=0;i<6;i++){ float x=(float(i)+j2)/6.; vec2 u=vUv+k*om*vec2(uRes.y/uRes.x,1.)*pr*(x*x+.004); vec3 q=vpos(u)-p; float L=length(q); hc=max(hc,mix(-1.,dot(q/L,v),smoothstep(R,R*.35,L))); }
      float h=gn+clamp(k*acos(hc)-gn,-PI/2.,PI/2.); vis+=ln*(cn+2.*h*sin(gn)-cos(2.*h-gn))*.25; } }
  vis=sat(vis/float(SLICES));
  // Ombra di contatto: un breve raggio verso il sole sullo schermo, per sassolini e fessure.
  float sh=1.; if(dot(n,uSunV)>.0){ float len=clamp(-p.z*.05,.12,2.2); for(int i=0;i<14;i++){ float x=(float(i)+j)/14.; vec3 q=p+n*(-p.z*.0012)+uSunV*len*x*x; vec4 c=uProj*vec4(q,1.); vec2 u=c.xy/c.w*.5+.5; if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1)))) break; float dz=vpos(u).z-q.z; if(dz>-p.z*.0011&&dz<len*.4){ sh=smoothstep(.5,1.,x); break; } } }
  o=vec4(vis,sh,-p.z,1.); }`;

/** Applica AO alla sola luce ambiente e l'ombra di contatto al solo sole, poi prepara la profondità per l'acqua. */
const RESOLVE_FRAG = DEPTHLIB + /* glsl */ `uniform sampler2D tColor,tAO; uniform vec2 uHalf; in vec2 vUv; out vec4 o;
void main(){ vec4 c=textureLod(tColor,vUv,0.); float d=textureLod(tDepth,vUv,0.).r; gl_FragDepth=d; if(d<1.){ float z=-vpos(vUv).z; vec2 s=vec2(0); float w=0.; for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){ vec2 u=(floor(vUv*uHalf-.5)+vec2(x,y)+.5)/uHalf; vec3 a=textureLod(tAO,u,0.).rgb; float k=exp(-abs(a.z-z)/(z*.02+.02))+1e-4; s+=a.rg*k; w+=k; } s/=w;
    float amb=floor(c.a)/31., sun=fract(c.a)/.98, ao=pow(s.x,1.25); vec3 alb=sat(c.rgb/(lum(c.rgb)+1e-4)*.35); vec3 mb=max(vec3(ao),((ao*(2.0404*alb-.3324)+(-4.7951*alb+.6417))*ao+(2.7552*alb+.6903))*ao); c.rgb*=1.-amb*(1.-mb)-sun*(1.-s.y); }
  o=vec4(max(c.rgb,0.),1.); }`;

/** Con DIVE la scena ha un mare in cui si scende: ogni pixel può partire dall'aria o dall'acqua. */
const VOL_FRAG = TERRAIN + LIGHTING + `\n#ifdef DIVE\n${WATERLINE}\n#endif\n` + /* glsl */ `uniform sampler2D tDepth,tAtmo; uniform mat4 uInvVP; uniform vec4 uFog,uFog2; in vec2 vUv; out vec4 o;
// uFog: densità, decadimento, base, g · uFog2: bruma, distanza, quota cielo
float cheapSun(vec3 p){ vec4 a=uShadowM[1]*vec4(p,1.); float s=1.; if(max(abs(a.x),abs(a.y))<.98) s=step(a.z*.5+.5,textureLod(tShadow1,a.xy*.5+.5,0.).r+.001); vec4 b=uShadowM[0]*vec4(p,1.); if(max(abs(b.x),abs(b.y))<.98) s*=step(b.z*.5+.5,textureLod(tShadow0,b.xy*.5+.5,0.).r+.0004); float h=p.y-terrainHFast(p.xz); return s*mix(terrainN(p.xz).z,1.,smoothstep(5.,90.,h)); }
#ifdef DIVE
/** Luce diffusa dall'acqua lungo lo sguardo: i fasci sono le stesse caustiche del fondo, sfocate. L'assorbimento lo applica COMPOSE. */
vec3 seaVolume(vec3 rd, float D){ float M=min(D,64.), j=ign(gl_FragCoord.xy,uFrame), prev=0., c=dot(rd,uSeaSun), g=.72, ph=mix(1.,(1.-g*g)/pow(1.+g*g-2.*g*c,1.5),.42); vec3 T=vec3(1), S=vec3(0), up=shIrr(vec3(0,1,0));
  for(int i=0;i<STEPS;i++){ float x=(float(i)+1.)/float(STEPS), t=M*x*sqrt(x), dt=t-prev; vec3 p=uCam+rd*(prev+dt*j); prev=t; float dp=max(uSea.x-p.y,0.);
    float ca=caustic(p,2.6+min(dp*.1,1.6)); ca=mix(1.,ca*ca*.8,smoothstep(.1,1.5,dp)*.9); vec3 L=(uSunCol*uSunDir.y/PI*ph*ca*cheapSun(p)+up)*seaDown(dp), e=exp(-uSeaExt*dt); S+=T*(1.-e)*uSeaCol*3.*L; T*=e; }
  return S+T*seaGlow(max(uSea.x-uCam.y-rd.y*M,0.))*step(M,D-.01); }
#endif
void main(){ float dz=textureLod(tDepth,vUv,0.).r; vec4 q=uInvVP*vec4(vec3(vUv,dz)*2.-1.,1.); vec3 wp=q.xyz/q.w, rd=wp-uCam; float D=length(rd); rd/=D; bool sky=dz>=1.;
#ifdef DIVE
  if(wetAt(vUv,uInvVP)){ o=vec4(seaVolume(rd,D),-1.); return; } // l'alfa negativa distingue l'acqua dall'aria
#endif
  float M=min(sky?1e5:D,uFog2.y), j=ign(gl_FragCoord.xy,uFrame), T=1.; vec3 S=vec3(0); float c=dot(rd,uSunDir), g=uFog.w;
  float ph=((1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.75+.25*(1.-.16)/pow(1.16+.8*c,1.5))/(4.*PI); vec3 hd=normalize(vec3(rd.x,max(rd.y,.015),rd.z)); vec3 hor=textureLod(tAtmo,skyUv(hd),0.).rgb, amb=uSH[0]; float prev=0.;
  for(int i=0;i<STEPS;i++){ float x=(float(i)+1.)/float(STEPS), t=M*x*x*mix(x,1.,.3); float dt=t-prev; vec3 p=uCam+rd*(prev+dt*j); prev=t; float h=max(p.y-uFog.z,0.), s=uFog.x*exp(-h*uFog.y);
    if(uFog2.x>0.){ float gh=p.y-terrainHFast(p.xz); float n=vnoise3(vec3(p.x*.035-uTime*.25,p.y*.09,p.z*.035-uTime*.1))*vnoise3(vec3(p.x*.011-uTime*.05,p.y*.03,p.z*.011)); s+=uFog2.x*exp(-max(gh,0.)*.22)*smoothstep(.12,.5,n); }
    vec4 lv=lavaField(p.xz); float lh=exp(-max(p.y-terrainHFast(p.xz),0.)*.03);
    vec3 L=uSunCol*ph*cheapSun(p)+mix(amb,hor,smoothstep(100.,1100.,prev))*uFog2.z+uLavaCol*lv.w*lh*.075+uFlash*.1; float e=exp(-s*dt); S+=T*L*(1.-e); T*=e; }
  if(!sky&&D>M){ float h0=max(uCam.y+rd.y*M-uFog.z,0.), k=uFog.y*rd.y, len=D-M; float od=uFog.x*exp(-h0*uFog.y)*(abs(k*len)<1e-3?len:(1.-exp(-k*len))/k); float e=exp(-max(od,0.)); S+=T*(1.-e)*hor*uFog2.z; T*=e; }
  o=vec4(S,T); }`;

const COMPOSE_FRAG = `#ifdef DIVE\n${TERRAIN + LIGHTING + WATERLINE}uniform mat4 uInvVP;\n#else\nuniform float uTime;\n#endif\n` + DEPTHLIB + /* glsl */ `uniform sampler2D tColor,tVol; uniform vec2 uHalf; uniform float uHeat; in vec2 vUv; out vec4 o;
void main(){ vec2 uv=vUv; bool wet=false;
#ifdef DIVE
  wet=wetAt(vUv,uInvVP);
#endif
  if(uHeat>0.){ float z=-vpos(vUv).z; vec2 n=vec2(vnoise(vec2(vUv.x*90.,vUv.y*70.-uTime*2.6)),vnoise(vec2(vUv.x*80.+40.,vUv.y*60.-uTime*2.2)))-.5; vec3 g=textureLod(tVol,vUv,0.).rgb; uv+=n*uHeat*smoothstep(12.,140.,z)*sat(g.r*1.6)*.0028; }
  float z=-vpos(uv).z; vec4 s=vec4(0); float w=0.; for(int y=0;y<2;y++)for(int x=0;x<2;x++){ vec2 u=(floor(uv*uHalf-.5)+vec2(x,y)+.5)/uHalf, f=fract(uv*uHalf-.5); float b=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y); float k=(b+.02)*exp(-abs(-vpos(u).z-z)/(z*.08+.1)); vec4 v=textureLod(tVol,u,0.); if((v.a<0.)!=wet) continue; s+=k*v; w+=k; } if(w<1e-5) s=textureLod(tVol,uv,0.); else s/=w;
#ifdef DIVE
  if(wet){ if(s.a>=0.) s.rgb=seaGlow(max(uSea.x-uCam.y,0.));
    // I raggi partono sfalsati da un pixel all'altro: la media su 4×4, senza scavalcare i bordi, cancella la trama. Oltre 40 m l'acqua ha già nascosto ogni differenza.
    vec3 b=vec3(0); float bw=0.; for(int i=0;i<4;i++){ vec2 u=uv+(vec2(i&1,i>>1)*2.-1.)/uHalf; vec4 v=textureLod(tVol,u,0.); if(v.a>-.99) continue; float k=exp(-abs(min(-vpos(u).z,40.)-min(z,40.))/(z*.12+.1)); b+=k*v.rgb; bw+=k; } if(bw>.5) s.rgb=mix(s.rgb,b/bw,sat(bw*.5)); vec3 c=textureLod(tColor,uv,0.).rgb*exp(-uSeaExt*length(vpos(uv)))+s.rgb;
    // Menisco: il velo d'acqua che sale sulla lente curva la luce in un bordo scuro.
    if(uWet==.5){ vec4 q=uInvVP*vec4(uv*2.-1.,-1.,1.); c*=mix(.35,1.,smoothstep(0.,.0035,-seaAbove(q.xyz/q.w))); } o=vec4(c,1.); return; }
#endif
  o=vec4(textureLod(tColor,uv,0.).rgb*max(s.a,0.)+s.rgb,1.); }`;

/**
 * Antialias temporale. La storia si rilegge dove il punto stava nel fotogramma prima: i due posti si confrontano senza tremolio,
 * altrimenti ogni passata sposta la storia di una frazione di pixel e la sfoca. `tVel`: spostamento di chi si muove da sé, con 1 in z dove c'è.
 */
const TAA_FRAG = /* glsl */ `uniform sampler2D tCur,tHist,tDepth,tVel; uniform mat4 uInvVPJ,uNowVP,uPrevVP; uniform vec2 uRes; uniform float uReset; in vec2 vUv; out vec4 o;
vec3 enc(vec3 c){ c=c/(1.+max(c.r,max(c.g,c.b))); return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0,-.5)),dot(c,vec3(-.25,.5,-.25))); }
vec3 dec(vec3 y){ vec3 c=vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z); return c/max(1.-max(c.r,max(c.g,c.b)),2e-4); }
vec3 cub(vec2 uv){ vec2 p=uv*uRes,c=floor(p-.5)+.5,f=p-c; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2; vec2 a=(c-1.)/uRes,b=(c+w2/w)/uRes,d=(c+2.)/uRes;
  vec4 s=vec4(texture(tHist,vec2(b.x,a.y)).rgb,1.)*w.x*w0.y+vec4(texture(tHist,vec2(a.x,b.y)).rgb,1.)*w0.x*w.y+vec4(texture(tHist,b).rgb,1.)*w.x*w.y+vec4(texture(tHist,vec2(d.x,b.y)).rgb,1.)*w3.x*w.y+vec4(texture(tHist,vec2(b.x,d.y)).rgb,1.)*w.x*w3.y; return max(s.rgb/s.a,0.); }
void main(){ vec2 e=1./uRes; float d=1.; vec2 off=vec2(0); vec3 m=vec3(0),m2=vec3(0),mn=vec3(9),mx=vec3(-9),c0=vec3(0);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 u=vUv+vec2(x,y)*e; vec3 c=enc(textureLod(tCur,u,0.).rgb); if(x==0&&y==0) c0=c; m+=c; m2+=c*c; mn=min(mn,c); mx=max(mx,c); float z=textureLod(tDepth,u,0.).r; if(z<d){ d=z; off=vec2(x,y)*e; } }
  m/=9.; vec3 sg=sqrt(max(m2/9.-m*m,0.)); vec4 w=uInvVPJ*vec4(vec3(vUv+off,d)*2.-1.,1.); vec4 p=uPrevVP*vec4(w.xyz/w.w,1.), q=uNowVP*vec4(w.xyz/w.w,1.); vec2 h=vUv+(p.xy/p.w-q.xy/q.w)*.5; vec4 mv=textureLod(tVel,vUv+off,0.); if(mv.z>.5) h=vUv-mv.xy; vec2 vel=(h-vUv)*uRes;
  if(uReset>.5||any(lessThan(h,vec2(0)))||any(greaterThan(h,vec2(1)))||p.w<=0.){ o=vec4(dec(c0),1.); return; }
  vec3 hist=enc(cub(h)); vec3 ct=.5*(max(mn,m-1.25*sg)+min(mx,m+1.25*sg)), ex=.5*(min(mx,m+1.25*sg)-max(mn,m-1.25*sg))+1e-4, dl=hist-ct, a=abs(dl/ex); float k=max(a.x,max(a.y,a.z)); if(k>1.) hist=ct+dl/k;
  o=vec4(dec(mix(hist,c0,mix(.065,.35,sat(length(vel)*2.)))),1.); }`;

const DOWN_FRAG = /* glsl */ `uniform sampler2D t; uniform vec2 e; uniform float uFirst; in vec2 vUv; out vec4 o; vec3 s(float x,float y){ vec3 c=textureLod(t,vUv+vec2(x,y)*e,0.).rgb; return uFirst>.5?c/(1.+lum(c)*.0025):c; }
void main(){ vec3 a=s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.), b=s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.), c=s(0.,-2.)+s(-2.,0.)+s(2.,0.)+s(0.,2.); o=vec4(a*.125+b*.03125+c*.0625+s(0.,0.)*.125,1.); }`;
const UP_FRAG = /* glsl */ `uniform sampler2D t,tB; uniform vec2 e; uniform float uK; in vec2 vUv; out vec4 o; vec3 s(float x,float y){ return textureLod(t,vUv+vec2(x,y)*e,0.).rgb; }
void main(){ vec3 c=(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.)+2.*(s(0.,-1.)+s(-1.,0.)+s(1.,0.)+s(0.,1.))+4.*s(0.,0.))/16.; o=vec4(mix(textureLod(tB,vUv,0.).rgb,c,uK),1.); }`;
const EXPO_FRAG = /* glsl */ `uniform sampler2D t,tPrev; uniform float uKey,uAdapt,uDt,uReset; out vec4 o; void main(){ float s=0.,w=0.; for(int y=0;y<8;y++)for(int x=0;x<12;x++){ vec2 u=(vec2(x,y)+.5)/vec2(12.,8.); float k=exp(-3.*dot(u-.5,u-.5)); s+=k*log2(max(lum(textureLod(t,u,0.).rgb),1e-5)); w+=k; } float ev=clamp(-(s/w)-2.6,-uAdapt,uAdapt)*.55; float target=uKey*exp2(ev), p=texelFetch(tPrev,ivec2(0),0).r; o=vec4(uReset>.5||p<=0.?target:mix(p,target,1.-exp(-uDt*1.4))); }`;

const FINAL_FRAG = /* glsl */ `uniform sampler2D tHdr,tBloom,tExp; uniform vec2 uSrc; uniform vec3 uSlope,uPower; uniform vec4 uLook; uniform vec4 uSunS,uWarp; uniform float uFade,uTime; in vec2 vUv; out vec4 o; // uLook: saturazione, bloom, vignettatura · uWarp: piega, fase, tinta, verso
/** Abbagliamento: l'ottica sparge la luce del disco solare come 1/θ²; se nubi o rocce lo coprono, sparisce da sé. */
vec3 glare(vec2 uv){ if(uSunS.w<=0.) return vec3(0); vec2 as=vec2(uSrc.x/uSrc.y,1.); vec3 L=vec3(0); for(int i=0;i<9;i++){ float a=float(i)*2.4; vec2 u=uSunS.xy+vec2(cos(a),sin(a))*.26*sqrt(float(i))/3./uSunS.z/as; if(all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1)))) L+=min(textureLod(tHdr,u,0.).rgb,vec3(5000.))/9.; }
  vec2 d=(uv-uSunS.xy)*as*uSunS.z; float t2=dot(d,d), ph=atan(d.y,d.x); float star=pow(abs(cos(ph*3.+.4)),60.)*.9*exp(-sqrt(t2)*.16)+.35*pow(abs(cos(ph*7.+1.)),24.)*exp(-sqrt(t2)*.3); return L*uSunS.w*(1./(t2+.5)+star/(sqrt(t2)*3.+1.)*.12); }
vec3 agx(vec3 v){ const mat3 M=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104); v=clamp(log2(max(M*v,1e-10)),-12.47393,4.026069); v=(v+12.47393)/16.5; vec3 x2=v*v,x4=x2*x2; return 15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232; }
vec3 agxInv(vec3 v){ const mat3 M=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return M*v; }
vec3 px(vec2 u){ vec3 c=textureLod(tHdr,u,0.).rgb; return c/(1.+lum(c)); }
/** Passando una soglia del tempo l'immagine si torce attorno al centro e la percorrono onde, che si stringono andando indietro e si allargano andando avanti. */
vec2 bent(vec2 q){ float r=length(q*vec2(uSrc.x/uSrc.y,1.)), a=uWarp.x*uWarp.w*.5*exp(-r*2.6), k=1.-uWarp.x*(.13+.034*sin(r*19.-uWarp.y)*smoothstep(.0,.14,r)); vec2 as=vec2(uSrc.x/uSrc.y,1.), v=q*as; v=vec2(cos(a)*v.x-sin(a)*v.y,sin(a)*v.x+cos(a)*v.y); return .5+v/as*mix(1.,k/(abs(cos(a))+abs(sin(a))*as.x),step(1e-4,uWarp.x)); }
/** Anelli di crescita, come nel legno: un bordo netto e poi una sfumatura, ciascuno di larghezza diversa e mai del tutto tondo. */
float grown(vec2 v, float o){ float r=length(v); vec2 n=v/max(r,1e-3); float x=log2(r*(1.+.09*(vnoise(n*1.7+4.)-.5)+.03*(vnoise(n*6.+9.)-.5))+.05)*4.6-uWarp.y*.16+o, i=floor(x), f=x-i, w=hash12(vec2(i,3.)); return (.35+.65*w)*smoothstep(0.,.035,f)*exp(-f*mix(9.,3.,w))*smoothstep(.03,.2,r); }
void main(){ vec2 q=vUv-.5, U=bent(q); float r2=dot(q,q); vec2 ca=q*r2*.0045; vec2 e=1./uSrc; vec3 m=px(U),a=px(U+vec2(0,-e.y)),b=px(U+vec2(-e.x,0)),c=px(U+vec2(e.x,0)),d=px(U+vec2(0,e.y)); m.r=px(U-ca).r; m.b=px(U+ca).b;
  vec3 mn=min(m,min(min(a,b),min(c,d))),mx=max(m,max(max(a,b),max(c,d))); vec3 k=sqrt(sat(min(mn,1.-mx)/max(mx,1e-4)))*-.155; vec3 s=sat((m+(a+b+c+d)*k)/(1.+4.*k)); // Scie verso il centro, con i colori che si aprono come in un prisma.
  if(uWarp.x>.001){ vec3 acc=vec3(0),ws=vec3(0); for(int i=0;i<9;i++){ float f=float(i)/8.; vec3 w=vec3(1.-f,1.-abs(f-.5)*2.,f)+.15; acc+=w*px(.5+(U-.5)*(1.-f*.16*uWarp.x)); ws+=w; } s=mix(s,acc/ws,smoothstep(0.,.3,uWarp.x)); vec2 v=q*vec2(uSrc.x/uSrc.y,1.); vec3 g=vec3(grown(v,-.045),grown(v,0.),grown(v,.045)); s*=1.+uWarp.x*(1.15*g-.16); }
  s=s/max(1.-lum(s),2e-3);
  vec3 col=mix(s,textureLod(tBloom,U,0.).rgb,uLook.y); col+=glare(U); col*=texelFetch(tExp,ivec2(0),0).r; col*=mix(1.,smoothstep(.95,.12,r2*1.35),uLook.z);
  col=agx(col); col=pow(max(col*uSlope,0.),uPower); float L=lum(col); col=L+uLook.x*(col-L); col=mix(col,L*mix(vec3(1.13,1.,.78),vec3(.84,1.01,1.16),uWarp.w*.5+.5),uWarp.z); col=sat(agxInv(col));
  float g=hash12(gl_FragCoord.xy+fract(uTime*7.13)*vec2(311.,173.))+hash12(gl_FragCoord.xy+fract(uTime*5.77)*vec2(97.,411.))-1.; col+=g*.013*(1.-.6*L); o=vec4(sat(col)*uFade,1.); }`;

const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const BLOOM_LEVELS = 7;

export class Pipeline {
  readonly shared: { viewProj: THREE.IUniform<THREE.Matrix4>; uInvVP: THREE.IUniform<THREE.Matrix4>; tSceneDepth: THREE.IUniform; tSceneColor: THREE.IUniform; uRes: THREE.IUniform<THREE.Vector2>; uInvP: THREE.IUniform<THREE.Matrix4>; uProj: THREE.IUniform<THREE.Matrix4>; uView: THREE.IUniform<THREE.Matrix4>; /** Esposizione del fotogramma prima: chi vuole un bianco sempre uguale sullo schermo divide per questa. */ tExposure: THREE.IUniform } = {
    viewProj: { value: new THREE.Matrix4() }, uInvVP: { value: new THREE.Matrix4() }, tSceneDepth: { value: null }, tSceneColor: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uInvP: { value: new THREE.Matrix4() }, uProj: { value: new THREE.Matrix4() }, uView: { value: new THREE.Matrix4() }, tExposure: { value: null },
  };
  fade = 1;
  /** Passaggio di una soglia del tempo: piega e tinta 0–1, fase delle onde, verso −1…1. */
  readonly warp = new THREE.Vector4();
  private w = 0; private h = 0; private frame = 0; private reset = true;
  private t!: { scene: THREE.WebGLRenderTarget; mid: THREE.WebGLRenderTarget; ao: THREE.WebGLRenderTarget; vol: THREE.WebGLRenderTarget; comp: THREE.WebGLRenderTarget; vel: THREE.WebGLRenderTarget; hist: THREE.WebGLRenderTarget[]; down: THREE.WebGLRenderTarget[]; up: THREE.WebGLRenderTarget[] };
  private readonly expo = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }));
  private readonly m: Record<'ao' | 'resolve' | 'vol' | 'compose' | 'taa' | 'down' | 'up' | 'expo' | 'final', THREE.RawShaderMaterial>;
  private readonly prevVP = new THREE.Matrix4();
  private readonly vpClean = new THREE.Matrix4();
  readonly black = dataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);

  /** Chi si muove da sé: matrici senza tremolio e profondità, per scrivere di quanto si è spostato. */
  readonly motion = { uVPNow: { value: this.vpClean }, uVPPrev: { value: this.prevVP }, tDepth: { value: null as THREE.Texture | null } };
  /** Occhio sott'acqua, 0–1: l'esposizione segue, l'abbagliamento del sole sparisce. */
  submerged = 0;

  constructor(private readonly r: THREE.WebGLRenderer, private readonly q: Quality, private readonly p: PostParams, sceneU: Uniforms, tAtmo: THREE.Texture, private readonly dive: { exposure: number } | null) {
    const N = { value: null }, v2 = () => ({ value: new THREE.Vector2() }), S = this.shared, g = p.grade, f = p.fog, frame = sceneU.uFrame!, time = sceneU.uTime!, sea: Record<string, number> = dive ? { DIVE: 1 } : {};
    this.m = {
      ao: fsMaterial(AO_FRAG, { tDepth: { ...N }, uInvP: S.uInvP, uProj: S.uProj, uRes: v2(), uSunV: { value: new THREE.Vector3() }, uFrame: frame }, { SLICES: q.aoSlices }),
      resolve: fsMaterial(RESOLVE_FRAG, { tDepth: { ...N }, tColor: { ...N }, tAO: { ...N }, uInvP: S.uInvP, uHalf: v2() }, undefined, { depthTest: true, depthWrite: true }),
      vol: fsMaterial(VOL_FRAG, { ...sceneU, tDepth: { ...N }, tAtmo: { value: tAtmo }, uInvVP: S.uInvVP, uFog: { value: new THREE.Vector4(f.density, f.falloff, f.base, f.g) }, uFog2: { value: new THREE.Vector4(f.mist, 1400, f.sky, 0) } }, { STEPS: q.volSteps, ...sea }),
      compose: fsMaterial(COMPOSE_FRAG, { ...sceneU, tDepth: { ...N }, tColor: { ...N }, tVol: { ...N }, uInvP: S.uInvP, uInvVP: S.uInvVP, uHalf: v2(), uHeat: { value: p.heat }, uTime: time }, sea),
      taa: fsMaterial(TAA_FRAG, { tCur: { ...N }, tHist: { ...N }, tDepth: { ...N }, tVel: { ...N }, uInvVPJ: S.uInvVP, uNowVP: { value: this.vpClean }, uPrevVP: { value: this.prevVP }, uRes: S.uRes, uReset: { value: 1 } }),
      down: fsMaterial(DOWN_FRAG, { t: { ...N }, e: v2(), uFirst: { value: 0 } }),
      up: fsMaterial(UP_FRAG, { t: { ...N }, tB: { ...N }, e: v2(), uK: { value: 0.6 } }),
      expo: fsMaterial(EXPO_FRAG, { t: { ...N }, tPrev: { ...N }, uKey: { value: p.exposure }, uAdapt: { value: p.adapt }, uDt: { value: 0 }, uReset: { value: 1 } }),
      final: fsMaterial(FINAL_FRAG, { tHdr: { ...N }, tBloom: { ...N }, tExp: { ...N }, uSrc: S.uRes, uSlope: { value: new THREE.Vector3(...g.slope) }, uPower: { value: new THREE.Vector3(...g.power) }, uLook: { value: new THREE.Vector4(g.saturation, g.bloom, g.vignette, 0) }, uSunS: { value: new THREE.Vector4() }, uWarp: { value: this.warp }, uFade: { value: 1 }, uTime: time }),
    };
    this.m.resolve.depthFunc = THREE.AlwaysDepth; this.key = p.exposure;
  }

  /** Sfuma verso un'altra aria: `k` 0 è quella dell'epoca, 1 quella di `far`. */
  blend(far: PostParams, k: number) {
    const p = this.p, l = (a: number, b: number) => a + (b - a) * k, f = p.fog, F = far.fog, g = p.grade, G = far.grade, l3 = (a: readonly number[], b: readonly number[]) => a.map((v, i) => l(v, b[i]!)) as [number, number, number];
    const v = this.m.vol.uniforms, o = this.m.final.uniforms;
    (v.uFog!.value as THREE.Vector4).set(l(f.density, F.density), l(f.falloff, F.falloff), l(f.base, F.base), l(f.g, F.g)); (v.uFog2!.value as THREE.Vector4).set(l(f.mist, F.mist), 1400, l(f.sky, F.sky), 0);
    (o.uSlope!.value as THREE.Vector3).set(...l3(g.slope, G.slope)); (o.uPower!.value as THREE.Vector3).set(...l3(g.power, G.power)); (o.uLook!.value as THREE.Vector4).set(l(g.saturation, G.saturation), l(g.bloom, G.bloom), l(g.vignette, G.vignette), 0);
    this.m.compose.uniforms.uHeat!.value = l(p.heat, far.heat); this.m.expo.uniforms.uAdapt!.value = l(p.adapt, far.adapt); this.key = l(p.exposure, far.exposure);
  }
  private key: number;

  resize(cssW: number, cssH: number, dpr: number, dynamic = 1) {
    const s = dpr * this.q.scale * dynamic, w = Math.max(320, Math.round((cssW * s) / 2) * 2), h = Math.max(180, Math.round((cssH * s) / 2) * 2);
    if (w === this.w && h === this.h) return;
    this.disposeTargets();
    this.w = w; this.h = h; this.reset = true;
    const withDepth = () => { const t = hdrTarget(w, h, { depthBuffer: true, minFilter: THREE.LinearFilter }); t.depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType); return t; };
    const down: THREE.WebGLRenderTarget[] = [], up: THREE.WebGLRenderTarget[] = [];
    for (let i = 0, x = w, y = h; i < BLOOM_LEVELS; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); down.push(hdrTarget(x, y)); up.push(hdrTarget(x, y)); }
    this.t = { scene: withDepth(), mid: withDepth(), ao: hdrTarget(w / 2, h / 2), vol: hdrTarget(w / 2, h / 2), comp: hdrTarget(w, h), vel: hdrTarget(w, h), hist: [hdrTarget(w, h), hdrTarget(w, h)], down, up };
    this.shared.uRes.value.set(w, h);
    const half = [w / 2, h / 2] as const;
    (this.m.ao.uniforms.uRes!.value as THREE.Vector2).set(...half);
    (this.m.resolve.uniforms.uHalf!.value as THREE.Vector2).set(...half);
    (this.m.compose.uniforms.uHalf!.value as THREE.Vector2).set(...half);
  }

  private readonly sunPos = new THREE.Vector4();
  /** Quanta della luce del disco solare (già limitata a 5000) l'ottica disperde attorno. */
  sunSolid = 0;

  get size() { return [this.w, this.h] as const; }
  /** Dopo un teletrasporto la storia non vale più. */
  cut() { this.reset = true; }

  render(opaque: THREE.Scene, transparent: THREE.Scene, suspended: THREE.Scene | null, living: THREE.Scene | null, cam: THREE.PerspectiveCamera, sunDir: THREE.Vector3, dt: number, before: () => void) {
    const { r, m, t, w, h, shared: S } = this, n = (this.frame % 16) + 1;
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    this.vpClean.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (this.reset) this.prevVP.copy(this.vpClean);
    cam.projectionMatrix.elements[8]! += ((halton(n, 2) - 0.5) * 2) / w;
    cam.projectionMatrix.elements[9]! += ((halton(n, 3) - 0.5) * 2) / h;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    S.uProj.value.copy(cam.projectionMatrix); S.uInvP.value.copy(cam.projectionMatrixInverse); S.uView.value.copy(cam.matrixWorldInverse);
    S.viewProj.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    S.uInvVP.value.copy(S.viewProj.value).invert();
    before();

    r.setRenderTarget(t.scene); r.clear(); r.render(opaque, cam);
    const u = (k: keyof typeof m) => m[k].uniforms;
    u('ao').tDepth!.value = t.scene.depthTexture;
    (u('ao').uSunV!.value as THREE.Vector3).copy(sunDir).transformDirection(cam.matrixWorldInverse);
    blit(r, m.ao, t.ao);
    u('resolve').tDepth!.value = t.scene.depthTexture; u('resolve').tColor!.value = t.scene.texture; u('resolve').tAO!.value = t.ao.texture;
    blit(r, m.resolve, t.mid);
    S.tSceneDepth.value = t.scene.depthTexture; S.tSceneColor.value = t.scene.texture; S.tExposure.value = this.expo[(this.frame + 1) & 1]!.texture;
    r.setRenderTarget(t.mid); r.render(transparent, cam);

    u('vol').tDepth!.value = t.mid.depthTexture; blit(r, m.vol, t.vol);
    u('compose').tDepth!.value = t.mid.depthTexture; u('compose').tColor!.value = t.mid.texture; u('compose').tVol!.value = t.vol.texture; blit(r, m.compose, t.comp);
    if (suspended) { r.setRenderTarget(t.comp); r.render(suspended, cam); }
    const cur = t.hist[this.frame & 1]!, prev = t.hist[(this.frame + 1) & 1]!;
    if (living) { this.motion.tDepth.value = t.mid.depthTexture; r.setRenderTarget(t.vel); r.clear(); r.render(living, cam); }
    u('taa').tVel!.value = living ? t.vel.texture : this.black; u('taa').tCur!.value = t.comp.texture; u('taa').tHist!.value = prev.texture; u('taa').tDepth!.value = t.mid.depthTexture; u('taa').uReset!.value = this.reset ? 1 : 0; blit(r, m.taa, cur);

    let src = cur;
    for (let i = 0; i < BLOOM_LEVELS; i++) { u('down').t!.value = src.texture; (u('down').e!.value as THREE.Vector2).set(1 / src.width, 1 / src.height); u('down').uFirst!.value = i === 0 ? 1 : 0; blit(r, m.down, t.down[i]!); src = t.down[i]!; }
    for (let i = BLOOM_LEVELS - 2; i >= 0; i--) { u('up').t!.value = src.texture; u('up').tB!.value = t.down[i]!.texture; (u('up').e!.value as THREE.Vector2).set(1 / src.width, 1 / src.height); blit(r, m.up, t.up[i]!); src = t.up[i]!; }
    const ex = this.expo[this.frame & 1]!;
    u('expo').t!.value = t.down[4]!.texture; u('expo').tPrev!.value = this.expo[(this.frame + 1) & 1]!.texture; u('expo').uDt!.value = dt; u('expo').uKey!.value = this.key * (1 + ((this.dive?.exposure ?? 1) - 1) * this.submerged); u('expo').uReset!.value = this.reset ? 1 : 0; blit(r, m.expo, ex);

    const sp = this.sunPos.set(sunDir.x, sunDir.y, sunDir.z, 0).applyMatrix4(this.vpClean), edge = Math.max(Math.abs(sp.x), Math.abs(sp.y)) / Math.max(sp.w, 1e-3);
    (u('final').uSunS!.value as THREE.Vector4).set((sp.x / sp.w) * 0.5 + 0.5, (sp.y / sp.w) * 0.5 + 0.5, 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 57.3, sp.w > 0 ? this.sunSolid * (1 - this.submerged) * Math.min(1, Math.max(0, (1.02 - edge) * 12)) : 0);
    u('final').tHdr!.value = cur.texture; u('final').tBloom!.value = src.texture; u('final').tExp!.value = ex.texture; u('final').uFade!.value = this.fade; blit(r, m.final, null);
    this.prevVP.copy(this.vpClean);
    this.reset = false;
    this.frame++;
  }

  private disposeTargets() {
    if (!this.t) return;
    const { hist, down, up, ...one } = this.t;
    for (const x of [...Object.values(one), ...hist, ...down, ...up]) { x.depthTexture?.dispose(); x.dispose(); }
  }
  dispose() { this.disposeTargets(); this.expo.forEach((t) => t.dispose()); Object.values(this.m).forEach((x) => x.dispose()); this.black.dispose(); }
}
