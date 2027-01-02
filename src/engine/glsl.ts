/** Frammenti GLSL condivisi da tutti i materiali e i passaggi. */
import { FAR_SIZE, NEAR_SIZE, NEAR_RES, FAR_RES } from '../eras/layout';

export const COMMON = /* glsl */ `
precision highp float; precision highp int;
precision highp sampler2D; precision highp sampler2DArray; precision highp sampler3D;
#define PI 3.14159265359
#define sat(x) clamp(x, 0., 1.)
float sq(float x){ return x*x; }
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float hash13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y); }
float vnoise3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return s/.9375; }
float ign(vec2 px, int fr){ px+=5.588238*float(fr&63); return fract(52.9829189*fract(dot(px,vec2(.06711056,.00583715)))); }
/** Voronoi animabile: x = distanza dal bordo, y = identità, z = distanza dal centro. */
/** Deformazione organica del dominio: toglie ai Voronoi i lati dritti. */
vec2 wobble(vec2 p){ vec2 a=vec2(vnoise(p*1.7),vnoise(p*1.7+17.3))-.5, b=vec2(vnoise(p*4.3+a*2.),vnoise(p*4.3+31.7+a*2.))-.5, c=vec2(vnoise(p*11.),vnoise(p*11.+5.1))-.5; return p+a*.62+b*.26+c*.11; }
vec3 voro(vec2 p, float t){ vec2 n=floor(p),f=fract(p),mg=vec2(0),mr=vec2(0); float md=8.,id=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),h=hash22(n+g); vec2 o=.5+.42*sin(t+6.2831*h); vec2 r=g+o-f; float d=dot(r,r); if(d<md){md=d;mr=r;mg=g;id=h.x;} }
  float e=8.; for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){ vec2 g=mg+vec2(i,j),h=hash22(n+g); vec2 o=.5+.42*sin(t+6.2831*h); vec2 r=g+o-f; if(dot(mr-r,mr-r)>1e-5) e=min(e,dot(.5*(mr+r),normalize(r-mr))); }
  return vec3(e,id,sqrt(md)); }
vec3 blackbody(float T){ T/=100.; vec3 c; c.r=1.; c.g=sat(.39008158*log(T)-.63184144); c.b=T<=19.?0.:sat(.54320679*log(T-10.)-1.19625409); return pow(c,vec3(2.2)); }
`;

/** Mappa del cielo: azimut lineare, elevazione in radice (più dettaglio all'orizzonte). */
export const SKY_UV = /* glsl */ `
vec2 skyUv(vec3 d){ float el=asin(clamp(d.y,-1.,1.))/(PI*.5); return vec2(atan(d.x,-d.z)/(2.*PI)+.5, .5+.5*sign(el)*sqrt(abs(el))); }
vec3 skyDir(vec2 uv){ float az=(uv.x-.5)*2.*PI, s=(uv.y-.5)*2., el=sign(s)*s*s*PI*.5; return vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)); }
`;

export const TERRAIN = /* glsl */ `
uniform sampler2D tHeight, tHeightFar, tNor, tNorFar;
#define NS ${NEAR_SIZE.toFixed(1)}
#define FS ${FAR_SIZE.toFixed(1)}
float bic(sampler2D t, vec2 uv, float res){
  vec2 x=uv*res-.5, f=fract(x); x-=f;
  vec2 f2=f*f,f3=f2*f, w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3;
  vec2 g0=w0+w1,g1=w2+w3, h0=(x-.5+w1/g0)/res+.0, h1=(x+1.5+w3/g1)/res;
  return g0.y*(g0.x*textureLod(t,vec2(h0.x,h0.y),0.).r+g1.x*textureLod(t,vec2(h1.x,h0.y),0.).r)
        +g1.y*(g0.x*textureLod(t,vec2(h0.x,h1.y),0.).r+g1.x*textureLod(t,vec2(h1.x,h1.y),0.).r);
}
float nearK(vec2 p){ vec2 a=abs(p); return smoothstep(NS*.5-6.,NS*.5-70.,max(a.x,a.y)); }
float terrainH(vec2 p){ float k=nearK(p), f=0.; if(k<1.) f=bic(tHeightFar,p/FS+.5,${FAR_RES}.); return k<=0.?f:mix(f,bic(tHeight,p/NS+.5,${NEAR_RES}.),k); }
float terrainHFast(vec2 p){ float k=nearK(p), f=0.; if(k<1.) f=textureLod(tHeightFar,p/FS+.5,0.).r; return k<=0.?f:mix(f,textureLod(tHeight,p/NS+.5,0.).r,k); }
/** xy = normale xz, z = visibilità del sole, w = visibilità del cielo. */
vec4 terrainN(vec2 p){ float k=nearK(p); vec4 f=vec4(0); if(k<1.) f=textureLod(tNorFar,p/FS+.5,0.); return k<=0.?f:mix(f,textureLod(tNor,p/NS+.5,0.),k); }
vec3 decN(vec2 n){ return vec3(n.x, sqrt(max(0.,1.-dot(n,n))), n.y); }
`;

/** Illuminazione: sole con ombre a penombra variabile, cielo in armoniche sferiche, riflessi, lava. */
export const LIGHTING = /* glsl */ `
uniform vec3 uCam, uSunDir, uSunCol, uSH[9], uFlash;
uniform float uTime; uniform int uFrame;
uniform sampler2D tSky, tShadow0, tShadow1, tLavaLight;
uniform mat4 uShadowM[2]; uniform vec4 uShadowP; // xy = raggio in m delle cascate, z = profondità, w = attive
uniform vec3 uLavaCol;
/** Mare in cui si può scendere. uSea: quota, forza delle caustiche (0 = mare solo da fuori), lato della piastrella in m. */
uniform vec4 uSea; uniform vec3 uSeaExt, uSeaCol, uSeaSun; uniform sampler2D tCaustic;
${SKY_UV}
struct Surf { vec3 alb, n, gn, emis, sss; float rough, ao, f0; };
vec3 shIrr(vec3 n){ return max(vec3(0), uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*(n.x*n.y)+uSH[5]*(n.y*n.z)+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*(n.x*n.z)+uSH[8]*(n.x*n.x-n.y*n.y)); }
/** Cielo riflesso. Una superficie ruvida vede insieme cielo e terra per un tratto largo quanto la sua ruvidezza: la mappa, fittissima all'orizzonte, da sola lascerebbe una riga netta sui corpi. */
vec3 skyRefl(vec3 r, float rough){ float a=2.*rough*rough; vec3 u=vec3(r.x,max(r.y,a),r.z), d=vec3(r.x,min(r.y,-a),r.z); return mix(textureLod(tSky,skyUv(normalize(d)),rough*8.).rgb,textureLod(tSky,skyUv(normalize(u)),rough*8.).rgb,smoothstep(-a-1e-4,a+1e-4,r.y)); }
float shadowTap(sampler2D t, vec3 sc, float rad, float jit, float worldR){
  // Ricerca degli occlusori, poi filtro largo quanto la penombra reale del disco solare.
  float a=jit*6.2831, blk=0., n=0., sr=min(.55/worldR,.02);
  for(int i=0;i<8;i++){ float r=sqrt((float(i)+.5)/8.)*sr, th=a+float(i)*2.39996; float d=textureLod(t,sc.xy+r*vec2(cos(th),sin(th)),0.).r; if(d<sc.z){ blk+=d; n+=1.; } }
  if(n<.5) return 1.;
  float pen=clamp((sc.z-blk/n)*uShadowP.z*.016, .012, .55)/(2.*worldR), s=0.;
  for(int i=0;i<12;i++){ float r=sqrt((float(i)+.5)/12.)*pen, th=a+float(i)*2.39996; s+=step(sc.z,textureLod(t,sc.xy+r*vec2(cos(th),sin(th)),0.).r); }
  return s/12.;
}
float objShadow(vec3 wp, vec3 gn, vec2 px){
  if(uShadowP.w<.5) return 1.;
  float jit=ign(px,uFrame), slope=1.-sat(dot(gn,uSunDir));
  vec4 a=uShadowM[0]*vec4(wp+gn*(.02+.05*slope),1.); vec3 c0=a.xyz*.5+.5; float e0=max(abs(a.x),abs(a.y));
  vec4 b=uShadowM[1]*vec4(wp+gn*(.10+.25*slope),1.); vec3 c1=b.xyz*.5+.5; float e1=max(abs(b.x),abs(b.y));
  float k=smoothstep(.82,.97,e0), s1=1.;
  if(k>0.&&e1<1.) s1=mix(shadowTap(tShadow1,c1,1.,jit,uShadowP.y),1.,smoothstep(.85,1.,e1));
  if(k>=1.) return s1;
  return mix(shadowTap(tShadow0,c0,1.,jit,uShadowP.x),s1,k);
}
vec3 envBRDF(vec3 f0, float r, float nv){ vec4 c=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(c.x*c.x,exp2(-9.28*nv))*c.x+c.y; vec2 ab=vec2(-1.04,1.04)*a+c.zw; return f0*ab.x+ab.y; }
float ggx(vec3 n, vec3 v, vec3 l, float r, float f0){
  vec3 h=normalize(v+l); float a=max(r*r,.0025),nh=sat(dot(n,h)),nl=sat(dot(n,l)),nv=max(dot(n,v),1e-3),vh=sat(dot(v,h)),a2=a*a;
  float d=a2/(PI*sq(nh*nh*(a2-1.)+1.)), g=.5/mix(2.*nl*nv,nl+nv,a), f=f0+(1.-f0)*pow(1.-vh,5.); return d*g*f*nl; }
/** Irradianza della lava: xyz direzione pesata, w totale scalare. */
vec4 lavaField(vec2 p){ vec2 uv=p/${NEAR_SIZE.toFixed(1)}+.5; vec2 e=smoothstep(0.,.04,uv)*smoothstep(1.,.96,uv); return textureLod(tLavaLight,uv,0.)*e.x*e.y; }
vec3 lavaLight(vec2 p, vec3 n){ vec4 l=lavaField(p); return uLavaCol*(max(dot(l.xyz,n),0.)*.8+l.w*.2)*(.93+.07*sin(uTime*2.3+p.x*.05)*sin(uTime*1.7+p.y*.04)); }
/** Luce che resta a una certa profondità: la diffusione multipla la fa scendere più a fondo del raggio diretto. */
vec3 seaDown(float dp){ return exp(-uSeaExt*.55*max(dp,0.)); }
/** Sole rifratto dalle onde, media 1: si risale il raggio fino alla superficie. */
float caustic(vec3 p, float lod){ return textureLod(tCaustic,(p.xz+uSeaSun.xz/uSeaSun.y*max(uSea.x-p.y,0.))/uSea.z,lod).r; }
/** Radianza dell'acqua stessa, uguale in ogni direzione: è il colore verso cui tutto sfuma. */
vec3 seaGlow(float dp){ return uSeaCol*3.*(uSunCol*uSunDir.y/PI+shIrr(vec3(0,1,0)))*seaDown(dp); }
/** Sott'acqua: sole filtrato e increspato, cielo solo dentro la finestra di Snell, niente lucidità da bagnato. */
vec4 seaShade(Surf s, vec3 wp, float sunV, float skyV, float dp){
  vec3 v=normalize(uCam-wp), L=uSeaSun, Td=seaDown(dp); float k=smoothstep(0.,.5,dp), nl=dot(s.n,L), nv=max(dot(s.n,v),1e-3), dist=distance(wp,uCam); vec3 f0=vec3(s.f0*mix(1.,.2,k));
  vec3 wrap=sat((nl+s.sss)/(1.+s.sss)); wrap=mix(wrap,wrap*wrap*(3.-2.*wrap),step(.001,s.sss));
  float ca=mix(1.,caustic(wp,abs(dp-3.5)*.22+max(0.,log2(dist*.12))),uSea.y*smoothstep(.05,.9,dp)*mix(1.,.55,smoothstep(5.,14.,dp)));
  vec3 sun=(s.alb/PI*wrap*smoothstep(-.12,.12,dot(s.gn,L)+.12)+ggx(s.n,v,L,s.rough,f0.x))*uSunCol*sunV*Td*ca, g=seaGlow(dp)*k;
  vec3 r=reflect(-v,s.n), bent=normalize(s.n+vec3(0,.35*(1.-skyV),0)); float so=sat(pow(nv+s.ao*skyV,exp2(-16.*s.rough-1.))-1.+s.ao*skyV);
  vec3 env=mix(skyRefl(r,s.rough),mix(g,skyRefl(r,s.rough)*Td,smoothstep(.55,.8,r.y)),k);
  vec3 amb=(s.alb*(shIrr(bent)*Td*mix(1.,.8,k)+g)+env*envBRDF(f0,s.rough,nv)*so*smoothstep(-.25,.1,r.y))*s.ao*mix(.25,1.,skyV);
  vec3 c=sun+amb+s.emis; float l=max(lum(c),1e-5);
  return vec4(min(c,vec3(3000.)),floor(sat(lum(amb)/l)*31.+.5)+sat(lum(sun)/l)*.98);
}
/** Restituisce il colore; in alfa le quote di luce ambiente e solare, che AO e ombre di contatto useranno. */
vec4 shade(Surf s, vec3 wp, float sunV, float skyV){
  if(uSea.y>0.&&wp.y<uSea.x) return seaShade(s,wp,sunV,skyV,uSea.x-wp.y);
  vec3 v=normalize(uCam-wp); float nl=dot(s.n,uSunDir), nv=max(dot(s.n,v),1e-3);
  vec3 f0=vec3(s.f0);
  vec3 wrap=sat((nl+s.sss)/(1.+s.sss)); wrap=mix(wrap,wrap*wrap*(3.-2.*wrap),step(.001,s.sss));
  vec3 sun=(s.alb/PI*wrap*smoothstep(-.12,.12,dot(s.gn,uSunDir)+.12)+ggx(s.n,v,uSunDir,s.rough,s.f0))*uSunCol*sunV;
  vec3 r=reflect(-v,s.n); float so=sat(pow(nv+s.ao*skyV,exp2(-16.*s.rough-1.))-1.+s.ao*skyV);
  vec3 bent=normalize(s.n+vec3(0,.35*(1.-skyV),0));
  vec3 amb=(s.alb*(1.-s.f0)*shIrr(bent)+skyRefl(r,s.rough)*envBRDF(f0,s.rough,nv)*so*smoothstep(-.25,.1,r.y))*s.ao*mix(.25,1.,skyV);
  amb+=s.alb*lavaLight(wp.xz,s.n)*s.ao + s.alb*uFlash*sat(.5+.5*s.n.y);
  vec3 c=sun+amb+s.emis; float L=max(lum(c),1e-5);
  float a=floor(sat(lum(amb)/L)*31.+.5)+sat(lum(sun)/L)*.98;
  return vec4(min(c,vec3(3000.)),a);
}
`;

/** Triangolo a tutto schermo. */
export const FSQ_VERT = /* glsl */ `in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,1.,1.); }`;

/** Anello di detriti: densità dal bordo interno (0) a quello esterno (1), e luce del Sole che la Terra non copre. `w`: ampiezza di un pixel, per non sfarfallare. */
export const RING = /* glsl */ `
float ringAt(float x, float w){ if(x<=0.||x>=1.) return 0.; float f=.5*vnoise(vec2(x*8.,3.))+.3*mix(.5,vnoise(vec2(x*29.,7.)),sat(1.-w*29.))+.2*mix(.5,vnoise(vec2(x*97.,1.)),sat(1.-w*97.)); return smoothstep(0.,.08,x)*smoothstep(1.,.8,x)*smoothstep(.2,.72,f)*(1.-.9*exp(-sq((x-.61)/.022))); }
float ringLit(vec3 q, vec3 l){ float s=dot(q,l); return s<0.?smoothstep(.985,1.02,length(q-l*s)):1.; }
`;
