import * as THREE from 'three';
import type { Look } from '../eras/looks';
import { MAP_AGES, OLDEST_MAP } from '../eras/timeline';
import { RING } from './glsl';
import { blit, fsMaterial } from './gpu';

const W = 1024, H = 512, DEEPEST = 8000;

/** Inquadratura dall'orbita. Lunghezze in raggi terrestri, angoli in radianti salvo longitudine e latitudine. */
export type Shot = {
  /** Distanza dal centro del pianeta. */
  far: number;
  /** Centro del pianeta sullo schermo, in mezze altezze. */
  x: number; y: number;
  /** Tangente di metà campo visivo. */
  lens: number;
  /** Da 0 (a piombo) verso l'orizzonte. */
  pitch: number; roll: number;
  lon: number; lat: number;
  /** Direzione del Sole rispetto a chi guarda: destra, alto, indietro. */
  sunX: number; sunY: number; sunZ: number;
  moonX: number; moonY: number;
};

const FRAG = RING + /* glsl */ `
in vec2 vUv; out vec4 oCol;
uniform sampler2DArray tMaps; uniform sampler2D tClouds, tLights, tMoon;
uniform vec4 uMap;   // strato a, strato b, miscela, quota di continenti inventati
uniform vec4 uCam;   // distanza, tangente di metà campo, inclinazione, rapporto fra i lati
uniform vec4 uPlace; // centro del pianeta e della Luna sullo schermo
uniform mat3 uSpin; uniform vec3 uSunV; uniform float uTime, uMoonR, uReveal;
uniform vec3 uSea, uShelf, uRock, uDust, uAir, uHaze, uSoot, uCloudTint;
uniform float uVeg, uArid, uIceN, uIceS, uSeaLevel, uClouds, uLand, uLava, uMaria, uCity, uRing;
#define HR .0105
#define TOP 1.085
const float SUN=6.4;
const vec2 RINGS=vec2(1.5,2.2);

float fbm3(vec3 p, int n){ float a=.5,s=0.,w=0.; for(int i=0;i<n;i++){ s+=a*vnoise3(p); w+=a; p=mat3(0.,1.6,1.2,-1.6,.72,-.96,-1.2,-.96,1.28)*p+4.7; a*=.5; } return s/w; }
float ridge(vec3 p, int n){ return 1.-abs(2.*fbm3(p,n)-1.); }
vec2 lonlat(vec3 p){ return vec2(atan(p.x,p.z)/(2.*PI)+.5,.5-asin(clamp(p.y,-1.,1.))/PI); }

// Filtro bicubico: le mappe hanno un campione ogni 39 km e da vicino la griglia si vedrebbe.
float bic(vec2 uv, float l){ vec2 R=vec2(${W}.,${H}.), x=uv*R-.5, f=fract(x); x-=f; vec2 f2=f*f,f3=f2*f, w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., g0=w0+w1,g1=1.-g0, h0=(x-.5+w1/g0)/R, h1=(x+1.5+w3/g1)/R;
  return g0.y*(g0.x*textureLod(tMaps,vec3(h0,l),0.).r+g1.x*textureLod(tMaps,vec3(h1.x,h0.y,l),0.).r)+g1.y*(g0.x*textureLod(tMaps,vec3(h0.x,h1.y,l),0.).r+g1.x*textureLod(tMaps,vec3(h1,l),0.).r); }

/** Crateri: x = rilievo, y = quanto il fondo è ancora caldo. */
vec2 craters(vec3 p){ vec3 c=floor(p),f=p-c; vec2 o=vec2(0); for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec3 g=vec3(i,j,k),q=c+g; float h=hash13(q+3.1); if(h<.45) continue;
  vec3 r=g+.5+.36*(vec3(hash13(q),hash13(q+7.7),hash13(q+13.3))*2.-1.)-f; float R=.1+.34*sq(fract(h*91.7)), d=length(r)/R; if(d>1.9) continue; o.x+=(d<1.?mix(-1.,.9,smoothstep(.45,1.,d)):.9*exp(-(d-1.)*4.5))*R*2.4; o.y+=step(.86,h)*smoothstep(.95,.3,d); } return o; }

/** Quota in metri. La terza componente è il calore dei crateri. */
float height(vec3 p, int oct, out float hot){
  hot=0.; float m=0.;
  if(uMap.w<1.){ vec2 uv=lonlat(p); float e=mix(bic(uv,uMap.x),bic(uv,uMap.y),uMap.z)*2.-1.; m=sign(e)*e*e*${DEEPEST}.-uSeaLevel; }
  float n=fbm3(p*13.+3.,oct)-.5;
  if(uMap.w>0.){ vec3 q=p+.45*vec3(fbm3(p*1.7,3),fbm3(p*1.7+9.,3),fbm3(p*1.7+21.,3)); float c=fbm3(q*2.3+uLand,5)-mix(.68,.36,uLand); float g=c>0.?c*6500.:c*26000.; if(uLava>0.){ vec2 k=craters(p*4.)+.5*craters(p*9.+4.); g+=k.x*1500.*uLava; hot=k.y; } m=mix(m,g,uMap.w); }
  return m+n*mix(520.,1500.,smoothstep(200.,2600.,m))*smoothstep(-2600.,-150.,m);
}

float cloudAt(vec3 p, bool fine){
  float s=uTime*.0011; p=vec3(p.x*cos(s)-p.z*sin(s),p.y,p.x*sin(s)+p.z*cos(s));
  vec3 q=p; if(fine) q=normalize(p+.018*(vec3(vnoise3(p*7.+uTime*.01),vnoise3(p*7.+11.),vnoise3(p*7.+23.))-.5));
  // In fondo alla foto il bianco è l'Antartide, non nuvole: lì si riflette l'altro emisfero.
  vec2 uv=lonlat(q); float cap=smoothstep(.835,.79,uv.y), c=mix(textureLod(tClouds,vec2(uv.x+.37,1.-uv.y),0.).r,textureLod(tClouds,uv,0.).r,cap);
  if(fine) c+=(fbm3(p*46.,4)-.5)*.34*smoothstep(.04,.4,c);
  return sat(smoothstep(mix(.62,-.12,uClouds),mix(1.35,.62,uClouds),c));
}

/** Profondità ottica verso il Sole in atmosfera esponenziale curva (Schüler). */
float chapman(float X, float h, float c){ float k=sqrt(X+h); if(c>=0.) return k/(k*c+1.)*exp(-h); float s=sqrt(1.-c*c), x0=s*(X+h); return 2.*sqrt(x0)*exp(min(X-x0,60.))-k/(1.-k*c)*exp(-h); }
vec3 sunAt(vec3 p, vec3 l){ float r=length(p), c=dot(p,l)/r; float b=r*sqrt(max(0.,1.-c*c)); float d=chapman(1./HR,(r-1.)/HR,c); return exp(-(uAir+uHaze+uSoot)*min(d,400.))*(c<0.?smoothstep(.985,1.004,b):1.); }

vec3 aces(vec3 x){ return sat((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14)); }

vec3 stars(vec3 d){ vec3 c=vec3(0); for(int i=0;i<2;i++){ float S=i==0?70.:190.; vec3 g=floor(d*S),q; float h=hash13(g+float(i)*17.); if(h>.988){ q=(g+.2+.6*vec3(hash13(g+1.7),hash13(g+5.1),hash13(g+9.3)))/S; float a=length(cross(d,normalize(q)))*S, b=pow((h-.988)/.012,6.)*3.+.10; c+=b*exp(-a*a*(i==0?620.:120.))*mix(vec3(1.,.8,.62),vec3(.7,.83,1.),hash13(g+2.9)); } }
  float w=fbm3(d*3.1+2.,4), m=exp(-sq(dot(d,normalize(vec3(.35,.8,-.25)))*3.4)); return c+vec3(.020,.022,.03)*m*w*w*w*2.6; }

float ringX(vec3 q){ return (length(q)-RINGS.x)/(RINGS.y-RINGS.x); }
void main(){
  vec2 uv=(vUv*2.-1.)*vec2(uCam.w,1.), q=uv-uPlace.xy; float cp=cos(uCam.z),sp=sin(uCam.z);
  vec3 ro=vec3(0,0,uCam.x), rd=normalize(vec3(q*uCam.y,-1.)); rd=vec3(rd.x,rd.y*cp-rd.z*sp,rd.y*sp+rd.z*cp);
  float b=dot(ro,rd), miss=length(cross(ro,rd)), aa=max(fwidth(miss),1e-5), cover=b<0.?sat(.5+(1.-miss)/aa):0.;
  vec3 sky=vec3(0), trans=vec3(1), surf=vec3(0), pole=vec3(uSpin[0].y,uSpin[1].y,uSpin[2].y);

  // Atmosfera: diffusione singola lungo il raggio, fino al suolo o fuori dall'altra parte.
  float R2=TOP*TOP-miss*miss, tEnd=0.;
  if(R2>0.&&(b<0.||uCam.x<TOP)){ float s=sqrt(R2), t0=max(0.,-b-s), t1=cover>.5?-b-sqrt(max(0.,1.-miss*miss)):-b+s; const int N=14; float mu=dot(rd,uSunV), ph=.0597*(1.+mu*mu), g=.74, mie=.0796*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5), j=hash12(gl_FragCoord.xy);
    vec3 od=vec3(0), ext=uAir+uHaze+uSoot; float prev=t0;
    for(int i=0;i<N;i++){ float k=(float(i)+1.)/float(N); /* passi più fitti vicino al suolo */ k=cover>.5?1.-sq(1.-k):k; float t=mix(t0,t1,k), dt=t-prev; vec3 p=ro+rd*(prev+dt*(.15+.7*j)); prev=t; float d=exp(-max(0.,length(p)-1.)/HR)*dt/HR; vec3 T=exp(-(od+ext*d*.5)); vec3 l=sunAt(p,uSunV); sky+=T*l*(uAir*ph+uHaze*mie+(uAir+uHaze)*.03)*d; od+=ext*d; }
    sky*=SUN*.92; trans=exp(-od); }

  if(cover>0.){
    float t=-b-sqrt(max(0.,1.-miss*miss)); vec3 v=normalize(ro+rd*t), p=normalize(uSpin*v), l=uSpin*uSunV, view=-(uSpin*rd);
    float hot,h2; const float E=.0042; vec3 east=normalize(vec3(p.z,1e-4,-p.x)), north=cross(p,east);
    float h=height(p,6,hot), hx=height(normalize(p+east*E),6,h2), hy=height(normalize(p+north*E),6,h2);
    float lat=degrees(asin(p.y)), al=abs(lat), n1=fbm3(p*3.3,4), n2=fbm3(p*17.+5.,4), land=smoothstep(-25.,25.,h);
    vec3 n=normalize(p-(east*(max(hx,0.)-max(h,0.))+north*(max(hy,0.)-max(h,0.)))/(E*6.371e6)*46.);

    // Terre emerse: fasce climatiche, poi roccia, sabbia e verde.
    float wet=sat(exp(-sq(lat/13.))+.85*smoothstep(30.,50.,al)+(n1-.5)*1.5-uArid*.55), green=sat(uVeg*smoothstep(.05,.5,wet+(n2-.5)*.35))*smoothstep(4600.,2200.,h);
    vec3 ground=mix(uRock,uDust,sat(-.05+(1.-wet)*.8+(n1-.5)*.9+(n2-.5)*1.3))*(.45+1.1*n2);
    vec3 leaf=mix(vec3(.016,.045,.009),mix(vec3(.05,.078,.018),vec3(.026,.042,.018),smoothstep(44.,62.,al)),smoothstep(8.,34.,al))*(.7+.6*n2);
    vec3 alb=mix(ground,leaf,green); alb=mix(alb,uRock*.8,smoothstep(1800.,3600.,h)*.6);
    // Mare.
    float shoal=exp(min(h,0.)/170.); vec3 water=mix(uSea,uShelf,sq(shoal))*(.85+.3*n1);
    alb=mix(water,alb,land); float wat=1.-land;
    // Ghiaccio: a nord segue i continenti attorno all'Atlantico, come nelle glaciazioni quaternarie.
    float lonr=atan(p.x,p.z), edge=lat>0.?uIceN-11.*cos(lonr+.87)*step(uIceN,90.):uIceS, all=1.-smoothstep(0.,20.,edge), a2=al+(n1-.5)*22.+(n2-.5)*7.;
    float iceL=smoothstep(edge-1.5,edge+1.5,a2+max(0.,h)*.0022), iceW=smoothstep(edge-2.,edge+2.,a2+mix(-9.,16.,all)), snow=smoothstep(.0,.35,(h-mix(5200.,900.,smoothstep(8.,62.,al)))/3000.)*step(uIceN,94.);
    iceL*=1.-all*.9*smoothstep(.56,.72,n2+.35*(n1-.5)+smoothstep(900.,2600.,h)*.14)*smoothstep(26.,6.,al);
    float ice=mix(iceW,max(iceL,snow),land);
    float lead=smoothstep(.93,.995,ridge(p*4.+n1*1.6,6))+smoothstep(.95,.995,ridge(p*13.+n1,5))*.6;
    vec3 iceC=mix(vec3(.66,.71,.76),vec3(.2,.42,.56),sat(lead*wat*.95+(.48-n1)*1.7*wat+(.5-n2)*.7*wat))*(.8+.4*fbm3(p*60.,3));
    alb=mix(alb,iceC,ice); wat*=1.-ice;
    n=normalize(mix(n,p,ice*mix(.2,.75,all*wat)));

    // Luce del Sole attraverso l'aria, ombre delle nuvole, riflesso sul mare.
    vec3 sun=sunAt(p*1.0005,l)*SUN; if(uRing>0.){ float k=-dot(v,pole)/dot(uSunV,pole); if(k>0.) sun*=1.-.55*uRing*ringAt(ringX(v+uSunV*k),0.); }
    float nl=dot(n,l), day=smoothstep(-.06,.1,dot(p,l));
    float c=cloudAt(p,true), cs=cloudAt(normalize(p+(l-p*dot(l,p))*.012),false);
    vec3 amb=(uAir*.9+uHaze*.5)*SUN*.1*smoothstep(-.22,.35,dot(p,l));
    surf=alb*(sun*max(nl,0.)*day*(1.-.68*cs)/PI*1.12+amb);
    vec3 hv=normalize(l+view); float nh=max(dot(normalize(mix(p,n,.15)),hv),0.), fr=.02+.98*pow(1.-max(dot(view,hv),0.),5.);
    surf+=sun*wat*day*fr*(1.-cs*.8)*(pow(nh,300.)*11.*(.55+.9*n2)+pow(nh,38.)*1.7);

    if(uLava>0.){ // Crosta appena chiusa: il fuso affiora nelle fratture, nelle conche e nei crateri freschi.
      float deep=smoothstep(200.,-2600.,h), r1=ridge(p*5.+n1*2.,6), r2=ridge(p*15.+n1,5), young=smoothstep(.42,.72,n1+deep*.22);
      float cr=smoothstep(.93,1.,r1)*(.35+young)+smoothstep(.95,1.,r2)*young*.8+deep*smoothstep(.8,1.,ridge(p*24.,4))*.75, T=sat(cr+hot*.55*smoothstep(.45,.8,n2+.1)+deep*.10);
      vec3 fire=vec3(1.,.17,.018)*pow(T,1.7)*2.5+vec3(1.,.5,.13)*pow(T,6.)*2.6;
      for(int i=0;i<4;i++){ float k=uTime*.21+float(i)*.27, id=floor(k)+float(i)*57., f=fract(k); vec3 at=normalize(vec3(hash13(vec3(id,1,2)),hash13(vec3(id,3,4)),hash13(vec3(id,5,6)))-.5); float d=length(p-at); fire+=vec3(1.,.72,.42)*(exp(-d*d*9000./(1.+f*50.))*exp(-f*11.)*60.+exp(-sq((d-f*.09)*160.))*exp(-f*8.)*2.); }
      surf+=fire*uLava*(1.-c*.7); }
    if(uCity>0.){ vec2 g=lonlat(p),e=vec2(.7)/vec2(2048.,1024.); float L=(textureLod(tLights,g+e,0.).r+textureLod(tLights,g-e,0.).r+textureLod(tLights,g+vec2(e.x,-e.y),0.).r+textureLod(tLights,g+vec2(-e.x,e.y),0.).r)*.25; L*=.45+1.1*vnoise3(p*820.)*vnoise3(p*1900.)*2.; surf+=vec3(1.,.64,.29)*(L*L*.55+L*L*L*L*3.4)*uCity*(1.-smoothstep(-.12,.06,dot(p,l)))*(1.-c*.75); }

    // Nuvole.
    vec3 sunC=sunAt(p*1.004,l)*SUN; float up=dot(p,l), selfS=sat(1.-.55*(cs-c*.4));
    vec3 cl=uCloudTint*(sunC*(smoothstep(-.08,.5,up)*.78+.03)/PI*1.5*selfS+amb*1.6)+uLava*vec3(.05,.011,.002)*(.4+n1);
    surf=mix(surf,cl,c*.94);
  }
  vec3 back=vec3(0);
  if(cover<1.){
    back=stars(normalize(rd+vec3(uTime*.0004,0.,0.)))*uReveal;
    vec2 m=(uv-uPlace.zw)/max(uMoonR,1e-4); float r2=dot(m,m), am=uMoonR>.001?sat(.5+(1.-sqrt(r2))/max(fwidth(m.x),1e-4)):0.;
    if(am>0.){ vec3 k=vec3(m,sqrt(max(0.,1.-r2))); float tx=textureLod(tMoon,lonlat(k),0.).r, alb=mix(.44+.16*(tx-.5),tx,uMaria); back=mix(back,vec3(1.,.97,.92)*sq(alb)*SUN*.42*pow(max(dot(k,uSunV),0.),.8),am); }
    float s=dot(rd,uSunV); back+=vec3(1.,.93,.82)*(smoothstep(.99994,.99998,s)*300.+pow(max(s,0.),9000.)*30.+pow(max(s,0.),700.)*1.2);
  }
  vec3 col=mix(back,surf,cover)*trans+sky;
  if(uRing>0.){ // Anello sull'equatore: davanti copre il pianeta, dietro ne è coperto. In controluce si vede appena.
    float k=-dot(ro,pole)/dot(rd,pole); vec3 q=ro+rd*k; float x=ringX(q), a=uRing*.75*ringAt(x,fwidth(x))*step(0.,k)*(k<-b?1.:1.-cover)*smoothstep(.1,.7,k);
    col=mix(col,vec3(.62,.56,.49)*SUN*.13*ringLit(q,uSunV)*(dot(uSunV,pole)*dot(ro,pole)>0.?1.:.4),a); }
  // Bagliore del Sole nell'obiettivo: solo se il disco spunta dal pianeta.
  float sb=dot(ro,uSunV), sm=length(cross(ro,uSunV)), vis=sb<0.?smoothstep(.995,1.03,sm):1., s=max(dot(rd,uSunV),0.);
  col+=vis*(vec3(1.,.72,.42)*pow(s,220.)*.9+vec3(1.,.55,.28)*pow(s,26.)*.10);
  col=aces(col*1.05); col=pow(col,vec3(1./2.2));
  oCol=vec4(col*uReveal+(hash12(gl_FragCoord.xy+fract(uTime)*91.)-.5)/200.,1.);
}`;

/** La Terra dall'orbita, disegnata in un solo passaggio a tutto schermo. */
export class Planet {
  private readonly maps = new THREE.DataArrayTexture(new Uint8Array(W * H * MAP_AGES.length), W, H, MAP_AGES.length);
  private readonly loaded = new Set<number>();
  private readonly mat: THREE.RawShaderMaterial;
  private readonly spin = new THREE.Matrix3();

  constructor(private readonly r: THREE.WebGLRenderer) {
    this.maps.format = THREE.RedFormat;
    this.maps.minFilter = this.maps.magFilter = THREE.LinearFilter;
    this.maps.wrapS = THREE.RepeatWrapping;
    this.maps.unpackAlignment = 1;
    const v3 = () => ({ value: new THREE.Vector3() }), v4 = () => ({ value: new THREE.Vector4() }), f = () => ({ value: 0 }), t = () => ({ value: null as THREE.Texture | null });
    this.mat = fsMaterial(FRAG, {
      tMaps: { value: this.maps }, tClouds: t(), tLights: t(), tMoon: t(), uMap: v4(), uCam: v4(), uPlace: v4(), uSpin: { value: this.spin }, uSunV: v3(), uTime: f(), uMoonR: f(), uReveal: f(),
      uSea: v3(), uShelf: v3(), uRock: v3(), uDust: v3(), uAir: v3(), uHaze: v3(), uSoot: v3(), uCloudTint: v3(),
      uVeg: f(), uArid: f(), uIceN: f(), uIceS: f(), uSeaLevel: f(), uClouds: f(), uLand: f(), uLava: f(), uMaria: f(), uCity: f(), uRing: f(),
    });
  }

  /** Si risolve appena la Terra di oggi è pronta; le altre età arrivano dopo, dalla più recente. */
  async load(base: string) {
    const picture = async (name: string) => {
      const res = await fetch(`${base}assets/planet/${name}.webp`);
      if (!res.ok) throw new Error(`${res.status} ${res.url}`);
      return createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    };
    const texture = async (name: string, u: string) => {
      const t = new THREE.Texture(await picture(name));
      t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.flipY = false; t.needsUpdate = true;
      this.mat.uniforms[u]!.value = t;
    };
    const pad = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true })!, data = this.maps.image.data as Uint8Array;
    const map = async (i: number) => {
      const img = await picture(String(MAP_AGES[i]));
      pad.drawImage(img, 0, 0);
      img.close();
      const px = pad.getImageData(0, 0, W, H).data, at = i * W * H;
      for (let k = 0; k < W * H; k++) data[at + k] = px[k * 4]!;
      // Sempre per strato: altrimenti il primo caricamento sulla GPU potrebbe perdere quelli già pronti.
      this.maps.addLayerUpdate(i);
      this.maps.needsUpdate = true;
      this.loaded.add(i);
    };
    await Promise.all([map(0), texture('clouds', 'tClouds'), texture('lights', 'tLights'), texture('moon', 'tMoon')]);
    const rest = MAP_AGES.map((_, i) => i).slice(1);
    // Una mappa che non arriva lascia il posto alle vicine: il menu funziona lo stesso.
    void Promise.all(Array.from({ length: 6 }, async () => { for (let i = rest.shift(); i !== undefined; i = rest.shift()) await map(i).catch((e) => console.warn('Mappa mancante', e)); }));
  }

  /** Le due mappe disponibili più vicine a un'età, e quanto pesa la seconda. */
  private bracket(age: number): [number, number, number] {
    let a = 0, b = -1;
    for (let i = 0; i < MAP_AGES.length; i++) if (this.loaded.has(i)) { if (MAP_AGES[i]! <= age) a = i; else { b = i; break; } }
    return b < 0 ? [a, a, 0] : [a, b, (age - MAP_AGES[a]!) / (MAP_AGES[b]! - MAP_AGES[a]!)];
  }

  render(age: number, look: Look, shot: Shot, time: number, reveal: number, aspect: number) {
    const u = this.mat.uniforms, vec = (k: string, c: readonly number[]) => (u[k]!.value as THREE.Vector3).fromArray(c as number[]), num = (k: string, v: number) => { u[k]!.value = v; };
    const invented = THREE.MathUtils.smoothstep(age, OLDEST_MAP, OLDEST_MAP * 1.7);
    (u.uMap!.value as THREE.Vector4).set(...this.bracket(age), invented);
    // Sugli schermi meno larghi il pianeta si allontana e lascia posto ai nomi della carota.
    (u.uCam!.value as THREE.Vector4).set(shot.far, shot.lens * Math.max(1, 1.72 / aspect), shot.pitch, aspect);
    (u.uPlace!.value as THREE.Vector4).set(shot.x, shot.y, shot.moonX, shot.moonY);
    (u.uSunV!.value as THREE.Vector3).set(shot.sunX, shot.sunY, shot.sunZ).normalize();
    const lo = shot.lon * THREE.MathUtils.DEG2RAD, la = shot.lat * THREE.MathUtils.DEG2RAD, cr = Math.cos(shot.roll), sr = Math.sin(shot.roll);
    const e = [Math.cos(lo), 0, -Math.sin(lo)] as const, n = [-Math.sin(la) * Math.sin(lo), Math.cos(la), -Math.sin(la) * Math.cos(lo)] as const, o = [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)] as const;
    const x = e.map((v, i) => v * cr + n[i]! * sr), y = n.map((v, i) => v * cr - e[i]! * sr);
    this.spin.set(x[0]!, y[0]!, o[0], x[1]!, y[1]!, o[1], x[2]!, y[2]!, o[2]);
    vec('uSea', look.sea); vec('uShelf', look.shelf); vec('uRock', look.rock); vec('uDust', look.dust); vec('uAir', look.air); vec('uHaze', look.haze); vec('uSoot', look.soot); vec('uCloudTint', look.cloudTint);
    num('uVeg', look.veg); num('uArid', look.arid); num('uIceN', look.iceN); num('uIceS', look.iceS); num('uSeaLevel', look.seaLevel); num('uClouds', look.clouds); num('uLand', look.land); num('uLava', look.lava); num('uMaria', look.maria); num('uCity', look.lights); num('uRing', look.ring);
    num('uMoonR', look.moon * 0.03); num('uTime', time); num('uReveal', reveal);
    blit(this.r, this.mat, null);
  }
}
