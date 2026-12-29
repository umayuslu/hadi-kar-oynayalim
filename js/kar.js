{
const $=i=>document.getElementById(i), T=window.THREE;
const hint=$('hint'), cv=$('c');
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>x<a?a:x>b?b:x, rnd=(a=1,b=0)=>b+Math.random()*(a-b);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let R;
try{ R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'}) }catch(e){ hint.textContent=T?'Bu tarayıcı 3B çizimi açamadı. Sayfayı Chrome ya da Safari ile açmayı dene.':'Sahne yüklenemedi. İnternetini kontrol edip sayfayı yenile.' }
if(R){

/* ---------- sahne, ışık ---------- */
R.outputColorSpace=T.SRGBColorSpace; R.toneMapping=T.ACESFilmicToneMapping; R.toneMappingExposure=1.22;
R.shadowMap.enabled=true; R.shadowMap.type=T.PCFSoftShadowMap;
const S=new T.Scene(), cam=new T.PerspectiveCamera(50,1,.1,220);
const FOG=new T.Color('#b9a9c6'); S.fog=new T.FogExp2(FOG,.030);
const SUN=new T.Vector3(-.78,.46,.42).normalize();
const sun=new T.DirectionalLight('#ffd0ac',3.7); sun.position.copy(SUN).multiplyScalar(16); sun.castShadow=true;
sun.shadow.mapSize.set(1536,1536); Object.assign(sun.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:2,far:34}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; sun.shadow.radius=3;
S.add(sun,new T.HemisphereLight('#86a6f0','#a79fca',1.85));
const LAMP=new T.Vector3(1.42,2.55,-2.3);
const lamp=new T.PointLight('#ff9d45',2.6,7,1.4); lamp.position.copy(LAMP); S.add(lamp);

/* ---------- gürültü dokusu: rg = eğim, b = yükseklik ---------- */
const noiseTex=(()=>{
  const n=256,h=new Float32Array(n*n);
  for(let o=0,f=8,a=1;o<5;o++,f*=2,a*=.62){
    const g=new Float32Array(f*f).map(()=>Math.random());
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x/n*f,v=y/n*f,i=u|0,j=v|0;let s=u-i,t=v-j;s=s*s*(3-2*s);t=t*t*(3-2*t);
      const G=(a,b)=>g[(b%f)*f+a%f];
      h[y*n+x]+=a*lerp(lerp(G(i,j),G(i+1,j),s),lerp(G(i,j+1),G(i+1,j+1),s),t);
    }}
  const d=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=y*n+x,dx=h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n],dy=h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x];
    d[k*4]=clamp(128+dx*230,0,255);d[k*4+1]=clamp(128+dy*230,0,255);d[k*4+2]=clamp(h[k]/2.4*255,0,255);d[k*4+3]=255;
  }
  const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
})();

/* ---------- kar yüzeyi: gerçek yükseklik haritası ---------- */
const W=288,H=232,CELL=.05,X0=-W*CELL/2,Z0=-6.6;   // x ±7.2, z -6.6..5
const depth=new Float32Array(W*H), base=new Float32Array(W*H), grain=new Float32Array(W*H).map(()=>rnd(1.35,.65)), half=new Uint16Array(W*H);
const baseY=(x,z)=>.05*Math.sin(x*.9+1)*Math.cos(z*.7)+.03*Math.sin(x*1.7+z*1.3);
for(let j=0;j<H;j++)for(let i=0;i<W;i++)base[j*W+i]=baseY(X0+(i+.5)*CELL,Z0+(j+.5)*CELL);
const hTex=new T.DataTexture(half,W,H,T.RedFormat,T.HalfFloatType);hTex.minFilter=hTex.magFilter=T.LinearFilter;
const pack=(a,b)=>{a=clamp(a,0,H);b=clamp(b,0,H);for(let k=a*W;k<b*W;k++)half[k]=T.DataUtils.toHalfFloat(depth[k]);hTex.needsUpdate=true};
const fillSnow=d=>{for(let k=0;k<W*H;k++){const x=k%W*CELL,z=(k/W|0)*CELL;depth[k]=d*(1+.22*Math.sin(x*2.1+z)+.18*Math.sin(z*2.7-x*1.3))}pack(0,H)};
const depthAt=(x,z)=>{const i=clamp((x-X0)/CELL|0,0,W-1),j=clamp((z-Z0)/CELL|0,0,H-1);return depth[j*W+i]};
const cells=(x,z,r,f)=>{ // r yarıçapındaki hücreler
  const i0=Math.max(0,Math.floor((x-r-X0)/CELL)),i1=Math.min(W-1,Math.ceil((x+r-X0)/CELL)),j0=Math.max(0,Math.floor((z-r-Z0)/CELL)),j1=Math.min(H-1,Math.ceil((z+r-Z0)/CELL));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(X0+(i+.5)*CELL-x,Z0+(j+.5)*CELL-z);if(d<r)f(j*W+i,d)}
  pack(j0,j1+1);
};
const blob=(x,z,r,vol,max=.62)=>{const a=vol/(CELL*CELL)/(r*r/(CELL*CELL)*1.05);cells(x,z,r,(k,d)=>{const q=1-d*d/(r*r);const d0=depth[k];if(d0<max)depth[k]=Math.min(max,d0+a*q*q*(.8+.3*grain[k]))})};

const slump=(x,z,r,n)=>{const i0=clamp((x-r-X0)/CELL|0,1,W-2),i1=clamp((x+r-X0)/CELL|0,1,W-2),j0=clamp((z-r-Z0)/CELL|0,1,H-2),j1=clamp((z+r-Z0)/CELL|0,1,H-2),rep=CELL*.62;
  while(n--)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*W+i;for(const q of[k+1,k+W,k-1,k-W]){const s=depth[k]+base[k]-depth[q]-base[q];if(s>rep){const m=Math.min(depth[k],(s-rep)*.3);depth[k]-=m;depth[q]+=m}}}
  pack(j0-1,j1+2)};
const U={uH:{value:hTex},uN:{value:noiseTex},uB:{value:Array.from({length:16},()=>new T.Vector4(0,-99,0,0))},uSun:{value:SUN},uCover:{value:.6},uT:{value:0}};
const GL=`
uniform sampler2D uN;uniform vec4 uB[16];uniform vec3 uSun;uniform float uCover,uT;varying vec3 vWP;
float ballAO(vec3 p,vec3 n){float o=1.;for(int i=0;i<16;i++){vec4 b=uB[i];if(b.w<.01)continue;vec3 d=b.xyz-p;float l=length(d);if(l<b.w*4.)o*=1.-.85*clamp(dot(n,d/l)*.5+.32,0.,1.)*min(1.,b.w*b.w/(l*l))*step(b.w*.93,l);}return o;}
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float glint(vec3 p,vec3 v,float dist){
  float s=exp2(floor(log2(max(dist,1.))*1.+.5));vec3 q=p*150./s,c=floor(q);float h=hash(c);
  if(h<.93)return 0.;vec3 f=fract(q)-.5;float a=hash(c+7.3)*6.283,tw=sin(a+dot(v,vec3(41.,37.,43.))*2.);
  return smoothstep(.42,.1,length(f))*pow(max(tw,0.),6.);}
`;
const WPV=s=>s.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>',`#include <project_vertex>
{vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;
#endif
vWP=(modelMatrix*q).xyz;}`);
const SNOW='vec3(.90,.93,1.)';
const after=(fs,shadow)=>fs.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{vec3 vd=normalize(cameraPosition-vWP);
float back=pow(max(dot(-vd,uSun),0.),2.);
reflectedLight.directDiffuse*=${shadow};
reflectedLight.indirectDiffuse*=ao;
reflectedLight.directDiffuse+=snowM*vec3(.10,.13,.22)*(.35+back)*ao;
float lit=clamp(dot(reflectedLight.directDiffuse,vec3(.4)),.12,1.);
totalEmissiveRadiance+=snowM*vec3(1.,.96,.92)*glint(vWP,vd,length(cameraPosition-vWP))*lit*2.4;}`);

/* zemin */
const ground=(()=>{
  const nx=230,nz=230,pos=[],idx=[];
  const mapx=t=>{t=t*2-1;const a=Math.abs(t);return Math.sign(t)*(a<.84?a/.84*7:7+Math.pow((a-.84)/.16,2.2)*70)};
  const mapz=t=>t<.9?lerp(5,-6.3,t/.9):-6.3-Math.pow((t-.9)/.1,2.2)*90;
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){pos.push(mapx(i/nx),0,j==0?9:mapz(j/nz))}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;idx.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3==1?1:0),3));g.setIndex(idx);
  const m=new T.MeshStandardMaterial({color:'#fff',roughness:.92});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    const HF=`uniform sampler2D uH;
float bY(vec2 p){return .05*sin(p.x*.9+1.)*cos(p.y*.7)+.03*sin(p.x*1.7+p.y*1.3)+smoothstep(7.,40.,-p.y)*2.6;}
vec2 hu(vec2 p){return (p-vec2(${X0.toFixed(3)},${Z0.toFixed(3)}))/vec2(${(W*CELL).toFixed(3)},${(H*CELL).toFixed(3)});}
float dp(vec2 p){return texture2D(uH,hu(p)).r;}
float hY(vec2 p){return bY(p)+dp(p);}
`;
    s.vertexShader=WPV(s.vertexShader).replace('#include <common>','#include <common>\n'+HF).replace('#include <begin_vertex>','vec3 transformed=position;transformed.y=hY(position.xz);');
    s.fragmentShader=after(s.fragmentShader.replace('#include <common>','#include <common>\n'+GL+HF+`
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
vec4 stone(vec2 p){p*=3.1;vec2 c=floor(p),f=p-c,mr,id;float a=9.,b=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),o=h2(c+g)*.62+.19,r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;mr=r;id=c+g;}else if(d<b)b=d;}
a=sqrt(a);b=sqrt(b);return vec4(mr*smoothstep(.2,.6,a),smoothstep(.04,.2,b-a),h2(id).x);}`)
    .replace('#include <normal_fragment_maps>',`
vec2 P=vWP.xz;float D=dp(P),far=length(cameraPosition-vWP);
vec4 n1=texture2D(uN,P*.55),n2=texture2D(uN,P*2.3+.37);
float e=.05,hl=hY(P-vec2(e,0.)),hr=hY(P+vec2(e,0.)),hd=hY(P-vec2(0.,e)),hu_=hY(P+vec2(0.,e));
vec3 N=normalize(vec3(hl-hr,2.*e,hd-hu_));
float snowM=smoothstep(.012,.05,D+(n2.b-.55)*.05+(n1.b-.55)*.03);
float fade=1./(1.+far*.05);
vec2 det=((n1.rg-.5)*.55+(n2.rg-.5)*.8*fade);
vec3 col=${SNOW};
if(snowM<.99){vec4 st=stone(P);vec3 sc=mix(vec3(.030,.028,.034),mix(vec3(.15,.135,.14),vec3(.25,.235,.25),st.w),st.z)*(.65+.6*n2.b);col=mix(sc,col,snowM);det=mix(-st.xy*1.1+(n2.rg-.5)*.6,det,snowM);roughnessFactor=mix(.42,roughnessFactor,snowM);}
diffuseColor.rgb=col;
N=normalize(N+vec3(det.x,0.,det.y));
normal=normalize((viewMatrix*vec4(N,0.)).xyz);
float cav=clamp(((hl+hr+hd+hu_)*.25-hY(P))*9.,-.12,.35);
float broad=(hY(P+vec2(.22,0.))+hY(P-vec2(.22,0.))+hY(P+vec2(0.,.22))+hY(P-vec2(0.,.22)))*.25-hY(P);
float ao=ballAO(vWP,N)*(1.-cav)*clamp(1.-broad*2.6,.45,1.06);
float sh=1.;{vec2 dir=normalize(uSun.xz);float k=uSun.y/length(uSun.xz),y=hY(P)+.006;for(int i=1;i<=8;i++){float t=float(i)*.052;sh=min(sh,1.-clamp((hY(P+dir*t)-y-k*t)*22.,0.,1.));}}
`),'mix(.12,1.,sh)');
  };
  const o=new T.Mesh(g,m);o.receiveShadow=true;o.frustumCulled=false;S.add(o);return o;
})();

/* top karı ve kar yığınları için malzeme */
const snowMat=new T.MeshStandardMaterial({color:'#fff',roughness:.9,shadowSide:T.FrontSide});
snowMat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=WPV(s.vertexShader).replace('#include <common>','#include <common>\nvarying vec3 vOP,vON;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position*length(modelMatrix[0].xyz);vON=normal;');
  s.fragmentShader=after(s.fragmentShader.replace('#include <common>','#include <common>\n'+GL+'varying vec3 vOP,vON;uniform mat3 normalMatrix;')
  .replace('#include <normal_fragment_maps>',`
float snowM=1.;vec3 w=pow(abs(normalize(vON)),vec3(4.));w/=w.x+w.y+w.z;vec3 dd=vec3(0.);
for(int i=0;i<2;i++){vec3 q=vOP*(i==0?.8:2.6)+float(i)*.31;float a=i==0?.95:.85;
vec2 x=texture2D(uN,q.yz).rg-.5,y=texture2D(uN,q.xz).rg-.5,z=texture2D(uN,q.xy).rg-.5;
dd+=a*(vec3(0.,x)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z,0.)*w.z);}
normal=normalize(normal+normalMatrix*dd*length(vOP)/max(length(vOP),.001)/max(length(normalMatrix[0]),.001));
diffuseColor.rgb=${SNOW};vec3 N=inverseTransformDirection(normal,viewMatrix);
float ao=ballAO(vWP,N)*mix(1.,mix(.5,1.,smoothstep(-.02,.42,vWP.y)),clamp(.75-N.y,0.,1.));`),'1.');
};
/* üstü karla kaplanan nesneler */
const mat=(o,k=1,tree=false)=>{const m=new T.MeshStandardMaterial(o);m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=WPV(s.vertexShader);
  if(tree){ // aS: xy = eğilme, z = titreme, w = üstündeki kar
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aS;uniform float uT;varying float vSn;').replace('#include <begin_vertex>',`#include <begin_vertex>
vSn=aS.w;float hh=clamp(position.y/4.9,0.,1.);transformed.xz+=aS.xy*pow(hh,1.6);
float rr=length(position.xz);transformed.y+=rr*(aS.z*.10*sin(uT*46.+position.x*7.+position.z*5.+hh*20.)+(1.-aS.w)*.07);`);
    s.fragmentShader='varying float vSn;\n'+s.fragmentShader}
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+GL).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 N=inverseTransformDirection(normal,viewMatrix);vec4 q=texture2D(uN,vWP.xz*1.7+vWP.y*.6);
float m=smoothstep(.30,.62,N.y+(q.b-.55)*.7)*smoothstep(0.,.25,uCover*${tree?'vSn*':''}${k.toFixed(2)}-(1.-q.b)*.35);diffuseColor.rgb=mix(diffuseColor.rgb,${SNOW},m);roughnessFactor=mix(roughnessFactor,.92,m);diffuseColor.rgb*=ballAO(vWP,N)*.4+.6;}`)};m.customProgramCacheKey=()=>'k'+k+tree;return m};
const mesh=(g,m,x=0,y=0,z=0,p=S)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};

/* ---------- gökyüzü, dağlar ---------- */
{
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{uN:U.uN,uT:U.uT},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 v;uniform sampler2D uN;uniform float uT;void main(){vec3 d=normalize(v);float y=d.y;
  vec3 c=mix(vec3(.80,.60,.67),vec3(.60,.55,.74),smoothstep(.02,.17,y));c=mix(c,vec3(.29,.40,.66),smoothstep(.12,.42,y));c=mix(c,vec3(.15,.23,.46),smoothstep(.4,.95,y));
  vec2 q=d.xz/(y+.28);float n=texture2D(uN,q*.10+uT*.0012).b*.62+texture2D(uN,q*.27-uT*.002).b*.38;
  float k=smoothstep(.46,.72,n);c=mix(c,mix(vec3(.93,.72,.74),vec3(.44,.50,.72),smoothstep(.05,.4,y)),k*.6);
  gl_FragColor=vec4(c,1.);}`});
  const s=new T.Mesh(new T.SphereGeometry(180,32,24),m);s.renderOrder=-10;S.add(s);
  const ridge=(z,hh,seed,a,b)=>{const p=[],c=[],ix=[],n=260,A=new T.Color(a),B=new T.Color(b),w=190;
    for(let i=0;i<=n;i++){const t=i/n*w;let y=0;for(let o=1,am=1;o<7;o++,am*=.5)y+=am*Math.abs(Math.sin(t*.031*Math.pow(1.93,o)+seed*o*1.7));y=hh*(.35+y*.55);
      for(let r=0;r<=3;r++){const f=r/3;p.push(t-w/2+(r?Math.sin(i*2.3+r)*.5:0),lerp(y,-3,f*f),z);const col=A.clone().lerp(B,clamp(f*1.5+(r==0?0:Math.sin(i*1.9+r*4)*.22),0,1));c.push(col.r,col.g,col.b)}
      if(i<n)for(let r=0;r<3;r++){const q=i*4+r;ix.push(q,q+1,q+4,q+1,q+5,q+4)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);
    S.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide,toneMapped:false})))};
  /* Erciyes, Kayseri tarafından: zirve, sağında ikinci zirve, önünde koniler */
  const e=new T.Mesh(new T.PlaneGeometry(136,23.38),new T.MeshBasicMaterial({transparent:true,opacity:0,fog:false,toneMapped:false,depthWrite:false}));e.position.set(-1.6,15.9,-120);e.renderOrder=-5;e.visible=false;S.add(e);S.userData.erciyes=e;
  const im=new Image();im.onload=()=>{const t=new T.Texture(im);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;e.material.map=t;e.material.needsUpdate=true;e.visible=true};im.src='img/erciyes.webp';
  ridge(-85,3.2,1.3,'#b0a3c8','#b9a9c6');
}

/* ---------- çamlar ---------- */
const trees=[];
{
  const make=seed=>{let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;const p=[],c=[],ix=[];const tiers=13;
    const add=(x,y,z,k)=>{p.push(x,y,z);c.push(...k);return p.length/3-1};
    for(let t=0;t<tiers;t++){const f=t/tiers,y=.5+f*4.1,rad=(1-f)*1.22+.12,n=Math.round(20-f*9),off=r()*6,top=add(0,y+.62*(1-f*.4),0,[.10,.16,.15]);const ring=[];
      for(let i=0;i<n;i++){const a=off+i/n*6.283+rnd(.1)*0,L=rad*(.78+r()*.4),w=6.283/n*.5;
        const m=add(Math.cos(a)*L*.55,y+.20+r()*.04,Math.sin(a)*L*.55,[.09,.17,.15]),tip=add(Math.cos(a)*L,y-.16-r()*.12,Math.sin(a)*L,[.11,.20,.17]),
          l=add(Math.cos(a-w)*L*.62,y-.05,Math.sin(a-w)*L*.62,[.045,.085,.085]),q=add(Math.cos(a+w)*L*.62,y-.05,Math.sin(a+w)*L*.62,[.045,.085,.085]);
        ix.push(top,m,l,top,q,m,m,tip,l,m,q,tip)}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g};
  const m=mat({vertexColors:true,roughness:.95,side:T.DoubleSide},1.15,true), M=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0);
  const spots=[[3.2,-7,1.15],[-3.6,-6,1.05],[4.6,-7.4,1.35],[-5.4,-7.4,1.4],[.75,-11,.52],[1.7,-12.5,.6],[6.8,-5.7,1.15],[-7.6,-5.9,1.2],[4.3,-12,1.35],[-6.4,-12.5,1.5]];
  let s=77;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<64;i++){const z=-13-r()*20,x=(r()-.5)*(-z*2.6);if(Math.abs(x+2.6)<2.2&&z>-15)continue;const side=Math.abs(x)/(7-z);spots.push([x,z,lerp(.42,1.75,clamp((side-.2)/.35,0,1))*(.85+r()*.35)])}
  [11,29].forEach((sd,v)=>{const L=spots.filter((_,i)=>i%2==v),o=new T.InstancedMesh(make(sd),m,L.length);
    L.forEach(([x,z,k],i)=>{const t=clamp((-z-7)/33,0,1);q.setFromAxisAngle(Y,x*3+z);M.compose(new T.Vector3(x,t*t*(3-2*t)*2.6-.1,z),q,new T.Vector3(k*.92,k*(1+.12*Math.sin(x*5)),k*.92));o.setMatrixAt(i,M);
      trees.push({x,z,y:t*t*(3-2*t)*2.6-.1,k,ky:k*(1+.12*Math.sin(x*5)),c:Math.cos(x*3+z),s:Math.sin(x*3+z),o,i,b:0,v:0,sh:0,snow:1,ph:x*2.1+z})});
    o.geometry.setAttribute('aS',new T.InstancedBufferAttribute(new Float32Array(L.length*4).map((_,i)=>i%4==3?1:0),4));
    o.receiveShadow=false;o.frustumCulled=false;S.add(o)});
}

/* ---------- kulübe ---------- */
const smoke=[],roof={s:1,slide:0,m:null},glowL=[];let lampOn=1,lampTo=1;
{
  const G=new T.Group();G.position.set(-2.5,.15,-11);G.rotation.y=.42;S.add(G);
  const wood=mat({color:'#5b3d2e',roughness:.9},.5),dark=mat({color:'#33241f',roughness:.9},.5),glow=new T.MeshBasicMaterial({color:'#ffcf7d',toneMapped:false,fog:false});
  for(let i=0;i<9;i++)mesh(new T.CylinderGeometry(.125,.125,3.1,8).rotateZ(Math.PI/2),wood,0,.12+i*.22,1.1,G);
  mesh(new T.BoxGeometry(3,2,2.1),dark,0,1,0,G);
  const tri=new T.Shape([new T.Vector2(-1.22,0),new T.Vector2(1.22,0),new T.Vector2(0,1.15)]);
  mesh(new T.ExtrudeGeometry(tri,{depth:2.9,bevelEnabled:false}).rotateY(Math.PI/2),wood,-1.45,2,0,G);
  for(const k of[-1,1]){const p=mesh(new T.BoxGeometry(3.5,.09,1.85),dark,0,2.5,k*.72,G);p.rotation.x=k*.75;const sn=mesh(new T.BoxGeometry(3.56,.2,1.86,20,2,10),snowMat,0,2.62,k*.74,G);sn.rotation.x=k*.75;if(k==1)roof.m=sn;
    const a=sn.geometry.attributes.position;for(let i=0;i<a.count;i++)if(a.getY(i)>0)a.setY(i,a.getY(i)+.05*Math.sin(a.getX(i)*3)+.04*Math.sin(a.getZ(i)*5+a.getX(i)));sn.geometry.computeVertexNormals()}
  for(const x of[-.85,.85]){mesh(new T.BoxGeometry(.62,.66,.06),glow,x,1.1,1.24,G).castShadow=false;mesh(new T.BoxGeometry(.05,.68,.05),dark,x,1.1,1.28,G);mesh(new T.BoxGeometry(.64,.05,.05),dark,x,1.1,1.28,G);mesh(new T.BoxGeometry(.8,.09,.2),snowMat,x,.74,1.3,G)}
  mesh(new T.BoxGeometry(.6,1.35,.08),dark,0,.72,1.24,G);
  mesh(new T.BoxGeometry(.4,1.2,.4),mat({color:'#6d5a58',roughness:.95}),.85,3.1,-.25,G);
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  const st=new T.CanvasTexture(c);S.userData.soft=st;
  for(let i=0;i<9;i++){const p=new T.Sprite(new T.SpriteMaterial({map:st,color:'#d9cfe2',transparent:true,depthWrite:false,opacity:.3}));p.userData.t=i/9;S.add(p);smoke.push(p)}
  const gl=(x,y,z,s,o)=>{const p=new T.Sprite(new T.SpriteMaterial({map:st,color:'#ffb266',transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:o,toneMapped:false,fog:false}));p.position.set(x,y,z);p.scale.setScalar(s);S.add(p);return p};
  gl(-1.9,1.3,-9.6,4.2,.34);glowL.push(gl(LAMP.x,LAMP.y,LAMP.z+.4,2.4,.2),gl(LAMP.x,LAMP.y,LAMP.z+.3,.7,.35));
}

/* ---------- çit ve lamba, üstlerinde büyüyen kar ---------- */
const caps=[];
const cap=(sx,sy,sz,x,y,z)=>{const g=new T.SphereGeometry(1,26,14),a=g.attributes.position;for(let i=0;i<a.count;i++){let px=a.getX(i),py=a.getY(i),pz=a.getZ(i);const L=sx>sz*2;if(L){px=Math.sign(px)*Math.pow(Math.abs(px),.45)}py=py<0?py*.12:py*(1+.16*Math.sin(px*9+x*3));a.setXYZ(i,px,py,pz)}
  g.scale(sx,1,sz);g.computeVertexNormals();const o=mesh(g,snowMat,x,y,z);o.userData.h=sy;o.userData.s=1;caps.push(o)};
{
  const w=mat({color:'#54402f',roughness:.95},.4),FZ=-4.1;
  for(let i=-7;i<=7;i++){const x=i*1.45+.35,y=baseY(x,FZ),l=rnd(.05,-.05);const p=mesh(new T.BoxGeometry(.15,1.12,.13,1,4,1),w,x,y+.5,FZ);p.rotation.z=l*.8;cap(.115,.13,.10,x-l*.4,y+1.05,FZ);
    if(i<7)for(const h of[.46,.83]){const r=mesh(new T.BoxGeometry(1.47,.11,.055),w,x+.72,y+h,FZ+.09);r.rotation.z=rnd(.02,-.02);cap(.70,.09,.055,x+.725,y+h+.05,FZ+.09)}}
  const iron=mat({color:'#1d2126',roughness:.45,metalness:.6},.7),y=baseY(LAMP.x,LAMP.z);
  mesh(new T.LatheGeometry([[.17,0],[.17,.1],[.11,.16],[.085,.42],[.05,.5],[.042,2.2],[.075,2.24],[.045,2.29],[.13,2.34]].map(a=>new T.Vector2(...a)),16),iron,LAMP.x,y,LAMP.z);
  const gl=new T.Mesh(new T.CylinderGeometry(.165,.105,.34,6),new T.MeshBasicMaterial({color:'#ffdf9e',toneMapped:false,fog:false}));gl.position.set(LAMP.x,y+2.53,LAMP.z);S.add(gl);glowL.push(gl);
  for(let i=0;i<6;i++){const a=i/6*6.283,p=mesh(new T.CylinderGeometry(.011,.011,.36,5),iron,LAMP.x+Math.sin(a)*.137,y+2.53,LAMP.z+Math.cos(a)*.137);p.rotation.set(Math.cos(a)*.17,0,-Math.sin(a)*.17)}
  const roof=mesh(new T.ConeGeometry(.245,.17,6),iron,LAMP.x,y+2.78,LAMP.z);roof.castShadow=false;mesh(new T.SphereGeometry(.03,10,8),iron,LAMP.x,y+2.89,LAMP.z);
  cap(.21,.11,.21,LAMP.x,y+2.75,LAMP.z);
}

/* ---------- kar taneleri ---------- */
const flakeTex=(()=>{
  const c=document.createElement('canvas'),n=128;c.width=n*4;c.height=n*2;const x=c.getContext('2d');x.lineCap='round';x.strokeStyle=x.fillStyle='#fff';
  for(let k=0;k<8;k++){x.save();x.translate((k%4+.5)*n,((k>>2)+.5)*n);
    if(k<5){x.shadowColor='#fff';x.shadowBlur=5;const br=[[.3,.26],[.5,.32],[.7,.22],[.86,.11]].map(([p,l])=>[p+rnd(.05,-.05),l*rnd(1.25,.65)]),core=rnd(.2,.1),an=k%2?1.047:.9;
      for(let a=0;a<6;a++){x.save();x.rotate(a*Math.PI/3);const L=56;x.lineWidth=5.500;x.beginPath();x.moveTo(0,0);x.lineTo(0,-L);x.stroke();
        for(const[p,l]of br)for(const s of[-1,1]){x.lineWidth=4;x.beginPath();x.moveTo(0,-L*p);x.lineTo(s*Math.sin(an)*L*l,-L*p-Math.cos(an)*L*l);x.stroke();}
        if(k==3||k==1){x.beginPath();x.moveTo(-5,-L+5);x.lineTo(0,-L-3);x.lineTo(5,-L+5);x.fill()}
        x.restore()}
      x.globalAlpha=.75;x.beginPath();for(let a=0;a<6;a++)x.lineTo(Math.sin(a*1.047)*56*core*1.3,Math.cos(a*1.047)*56*core*1.3);x.fill();
    }else for(let i=0;i<34;i++){const a=rnd(6.28),r=Math.sqrt(rnd())*36,g=rnd(17,7),px=Math.cos(a)*r,py=Math.sin(a)*r*.85,q=x.createRadialGradient(px,py,0,px,py,g);q.addColorStop(0,'rgba(255,255,255,.75)');q.addColorStop(.55,'rgba(255,255,255,.4)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(px-g,py-g,g*2,g*2)}
    x.restore()}
  const t=new T.CanvasTexture(c);t.anisotropy=2;return t;
})();
const fU={uTex:{value:flakeTex},uT:U.uT,uOff:{value:new T.Vector3()},uPx:{value:900},uDen:{value:.6},uLamp:{value:LAMP},uOn:{value:1},uFog:{value:FOG}};
const flakes=(n,near)=>{
  const g=new T.BufferGeometry(),p=new Float32Array(n*3).map(()=>Math.random()),q=new Float32Array(n*4).map(()=>Math.random());
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('q',new T.BufferAttribute(q,4));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...fU,uBox:{value:new T.Vector3()},uC:{value:new T.Vector3()},uNear:{value:near}},vertexShader:`
attribute vec4 q;uniform vec3 uBox,uC,uOff,uLamp;uniform float uOn,uT,uPx,uDen,uNear;varying float vA,vR,vK,vS,vL;
void main(){float sp=mix(.7,1.25,q.x);vec3 p=position*uBox+uOff*vec3(mix(.8,1.2,q.y),sp,1.);
float a=uT*mix(.5,1.5,q.z)+q.w*40.;p.x+=sin(a)*.14+sin(a*.37+q.x*9.)*.2;p.z+=cos(a*.8)*.12;
p=mod(p,uBox)-uBox*.5+uC;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float d=-v.z;
float s=uNear>.5?mix(.045,.095,q.w*q.w):mix(.018,.062,q.w*q.w);
float px=s*uPx/d;vA=min(1.,px/2.6)*(uNear>.5?.95:mix(.95,.65,smoothstep(6.,14.,d)));vA*=smoothstep(.7,1.5,d);px=max(px,2.6);
if(fract(q.y*7.13)>uDen)px=0.;gl_PointSize=min(px,90.);if(px<.1)gl_Position=vec4(9.);
vR=a*.9*(q.x>.5?1.:-1.);vK=uNear>.5||q.z>.45?floor(q.x*4.99):5.+floor(q.y*2.99);vS=mix(.42,1.,abs(cos(a*.7+q.y*6.)));vL=uOn/(1.+dot(p-uLamp,p-uLamp)*1.6);}`,
  fragmentShader:`uniform sampler2D uTex;varying float vA,vR,vK,vS,vL;void main(){vec2 p=gl_PointCoord-.5;float c=cos(vR),s=sin(vR);p=mat2(c,-s,s,c)*p;p.y/=vS;if(abs(p.x)>.49||abs(p.y)>.49)discard;p+=.5;
float a=texture2D(uTex,vec2((mod(vK,4.)+p.x)/4.,1.-(floor(vK/4.)+1.-p.y)/2.)).a;gl_FragColor=vec4(mix(vec3(.97,.98,1.),vec3(1.,.86,.64),vL),a*vA);}`});
  const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=near?6:5;S.add(o);return m;
};
const midF=flakes(2300,0),nearF=flakes(170,1);

/* savrulan toz */
const PN=360,pp=new Float32Array(PN*3).fill(-50),pv=new Float32Array(PN*3),pl=new Float32Array(PN);let pi_=0;
{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pp,3));g.setAttribute('l',new T.BufferAttribute(pl,1));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:fU,vertexShader:'attribute float l;uniform float uPx;varying float a;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;a=clamp(l*1.6,0.,1.);gl_PointSize=(.035+.09*(1.-min(l,1.)))*uPx/-v.z;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.96,.97,1.,a*.7*smoothstep(.5,.05,d));}'});
 const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=4;S.add(o);S.userData.dust=g}
const puff=(x,y,z,n,vx=0,vz=0,s=1)=>{for(let i=0;i<n;i++){const k=pi_=(pi_+1)%PN,a=rnd(6.28),r=rnd(.14)*s;pp[k*3]=x+Math.cos(a)*r;pp[k*3+1]=y+rnd(.1);pp[k*3+2]=z+Math.sin(a)*r;pv[k*3]=Math.cos(a)*rnd(.6)*s+vx;pv[k*3+1]=rnd(1.5,.3)*s;pv[k*3+2]=Math.sin(a)*rnd(.6)*s+vz;pl[k]=rnd(1,.4)}};

/* ---------- dökülen kar: dallardan, çatıdan, çitten ---------- */
const CN=1100,cp=new Float32Array(CN*3).fill(-60),cv_=new Float32Array(CN*3),cq=new Float32Array(CN*4),cw=new Float32Array(CN),cg=new Float32Array(CN);let ci=0,cLive=0;
{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(cp,3));g.setAttribute('q',new T.BufferAttribute(cq,4)); // q: ömür, boy, dönüş, küme(1)/toz(0)
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:fU,vertexShader:`attribute vec4 q;uniform float uPx;varying float a,rt,cell,dk;void main(){vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;float grow=mix(1.+2.2*(1.-clamp(q.x,0.,1.)),1.,q.w);
gl_PointSize=clamp(q.y*grow*uPx/-v.z,2.,150.);a=clamp(q.x*2.,0.,1.)*mix(.34,.96,q.w);rt=q.z;cell=mod(floor(q.z*7.),3.);dk=q.w;if(q.x<=0.)gl_Position=vec4(9.);}`,
 fragmentShader:`uniform sampler2D uTex;varying float a,rt,cell,dk;void main(){vec2 p=gl_PointCoord-.5;float c=cos(rt),s=sin(rt);vec2 w=mat2(c,-s,s,c)*p;if(abs(w.x)>.49||abs(w.y)>.49)discard;
float t=texture2D(uTex,vec2((1.+cell+w.x+.5)/4.,.5-(.5+w.y)*.5)).a;float rd=1.-min(1.,length(p)*2.);t=mix(rd*rd*(.55+.45*t),smoothstep(.12,.55,t),dk);
vec3 col=mix(vec3(.94,.95,1.),mix(vec3(.70,.75,.93),vec3(1.,.97,.95),smoothstep(.28,-.3,p.y+p.x*.6)),dk);gl_FragColor=vec4(col,t*a);}`});
 const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=4;S.add(o);S.userData.fallG=g}
const chunk=(x,y,z,vx,vy,vz,size,big,wait,gy)=>{const k=ci=(ci+1)%CN,i=k*3,j=k*4;cp[i]=x;cp[i+1]=y;cp[i+2]=z;cv_[i]=vx;cv_[i+1]=vy;cv_[i+2]=vz;cq[j]=0;cq[j+1]=size;cq[j+2]=rnd(6.28);cq[j+3]=big;cw[k]=wait+1e-4;cg[k]=gy;cLive=5};
const falling=dt=>{if(cLive<=0)return;cLive-=dt;
  for(let k=0;k<CN;k++){const i=k*3,j=k*4;if(cw[k]>0){cw[k]-=dt;if(cw[k]<=0)cq[j]=cq[j+3]?3:rnd(1.7,.9);continue}if(cq[j]<=0)continue;
    const big=cq[j+3],f=Math.exp(-dt*(big?.35:2.1));cv_[i]=cv_[i]*f+(wind*.35+gust)*dt*(big?.2:1.4);cv_[i+1]=cv_[i+1]*f-(big?8.2:1.5)*dt;cv_[i+2]*=f;
    cp[i]+=cv_[i]*dt;cp[i+1]+=cv_[i+1]*dt;cp[i+2]+=cv_[i+2]*dt;cq[j+2]+=dt*(big?1.6:.3);if(!big)cq[j]-=dt*.75;
    if(cp[i+1]<cg[k]){if(big){big&&cp[i+2]>Z0+.3&&Math.abs(cp[i])<7&&blob(cp[i],cp[i+2],.2,cq[j+1]*.006,.5);const s=cq[j+1];cq[j]=0;if(Math.random()<.6)chunk(cp[i],cg[k]+.05,cp[i+2],rnd(.7,-.7),rnd(.9,.2),rnd(.7,-.2),s*1.5,0,0,cg[k]-.2)}else cq[j]=Math.min(cq[j],.25)}}
  const a=S.userData.fallG.attributes;a.position.needsUpdate=a.q.needsUpdate=true};
const shake=(t,dir,str)=>{t.v+=dir*str*2.6;t.sh=Math.min(1,t.sh+str);t.live=1;
  const d=t.snow>.12?t.snow*Math.min(1,.62*str+.08):0;t.snow-=d;if(d<.03)return;
  const n=Math.round(clamp(d*150*clamp(t.k,.6,1.3),8,120)),H_=4.6*t.ky;
  for(let i=0;i<n;i++){const f=Math.pow(Math.random(),1.25)*.94,a=rnd(2.6,-2.6)+1.57,rad=((1-f)*1.18+.1)*t.k*rnd(1,.45),big=Math.random()<.52?1:0;
    chunk(t.x+Math.cos(a)*rad,t.y+(.1+f)*H_,t.z+Math.sin(a)*rad,dir*rnd(.7)+rnd(.3,-.3),rnd(.3,-.4),rnd(.35,-.1),(big?rnd(.23,.07):rnd(.62,.28))*clamp(t.k,.7,1.3),big,(1-f)*.55+rnd(.35),t.y+.05)}
  whump(d*str)};
const shedCap=c=>{const s=c.userData.s;if(s<.15)return;c.userData.s=.05;const w=c.geometry.boundingSphere?c.geometry.boundingSphere.radius:.3;for(let i=0;i<10+w*22;i++){const b=Math.random()<.5?1:0;chunk(c.position.x+rnd(w,-w)*.9,c.position.y+rnd(.08),c.position.z+rnd(.08),rnd(.4,-.4),rnd(.6),rnd(.7,.1),b?rnd(.10,.04):rnd(.25,.12),b,rnd(.12),.06)}};
const avalanche=()=>{if(roof.s<.3)return whump(.2);roof.slide=1e-3;whump(1);const G=roof.m.parent,v=new T.Vector3();
  for(let i=0;i<230;i++){const e=Math.random(),b=Math.random()<.5?1:0;v.set(rnd(1.75,-1.75),2.02+(1-e)*.75,1.42-(1-e)*.75);G.localToWorld(v);chunk(v.x,v.y,v.z,rnd(.3,-.3),rnd(.1,-.3),rnd(1.5,.6),b?rnd(.27,.09):rnd(.75,.35),b,.1+(1-e)*.7+rnd(.35),.5)}};
/* parmağın altında silkelenecek ne var? */
const thingAt=(x,y)=>{aim(x,y);const R_=ray.ray,at=z=>{const t=(z-R_.origin.z)/R_.direction.z;return t>0?{x:R_.origin.x+R_.direction.x*t,y:R_.origin.y+R_.direction.y*t}:null};
  let q=at(LAMP.z);if(q&&Math.abs(q.x-LAMP.x)<(q.y>2.1?.32:.1)&&q.y>0&&q.y<3.05)return{k:'lamp'};
  q=at(-4.05);if(q&&q.y>.25&&q.y<1.3){const n=((q.x-.35)/1.45%1+1)%1,post=n<.1||n>.9;if(post||Math.abs(q.y-.86)<.15||Math.abs(q.y-.48)<.13)return{k:'fence',x:q.x}}
  let best=null;for(const t of trees){if(best&&t.z<best.z)continue;q=at(t.z);if(!q)continue;const f=(q.y-t.y)/(4.9*t.ky);if(f>.05&&f<1&&Math.abs(q.x-t.x)<((1-f)*1.2+.1)*t.k)best=t}
  q=at(-10);if(q&&q.y>.2&&q.y<3.6&&Math.abs(q.x+2.3)<1.95&&(!best||best.z<-10))return{k:'roof'};
  return best?{k:'tree',t:best}:null};
const poke=(h,dir,str)=>{hint.classList.add('off');poked=true;
  if(h.k=='tree')shake(h.t,dir,str);
  else if(h.k=='fence'){for(const c of caps)if(c.position.z<-3.9&&Math.abs(c.position.x-h.x)<.85)shedCap(c);whump(.25)}
  else if(h.k=='roof')avalanche();
  else{lampTo=1-lampTo;for(const c of caps)if(c.position.z>-3)shedCap(c);whump(.15)}};
let poked=false,selfT=9;
const things=dt=>{
  for(const t of trees){const sway=(wind*.045+gust*.03)*Math.sin(clock*1.3+t.ph);if(!t.live&&t.snow>=1&&Math.abs(sway)<.004&&!t.moved)continue;
    t.v+=(-78*(t.b-sway*.6)-2.3*t.v)*dt;t.b=clamp(t.b+t.v*dt,-.5,.5);t.sh*=Math.exp(-dt*2.6);t.snow=Math.min(1,t.snow+rate*dt*3.4);if(t.sh<.01&&Math.abs(t.v)<.01)t.live=0;t.moved=Math.abs(t.b)>.002;
    const a=t.o.geometry.attributes.aS,i=t.i*4;a.array[i]=t.b*t.c;a.array[i+1]=t.b*t.s;a.array[i+2]=t.sh;a.array[i+3]=t.snow;a.needsUpdate=true}
  if((selfT-=dt)<0){selfT=rnd(16,8);const l=trees.filter(t=>t.k>.5&&t.z>-16&&t.snow>.7&&Math.abs(t.x)/(7-t.z)<cam.aspect*.5),t=l[Math.random()*l.length|0];if(t){const v=snd;shake(t,rnd()<.5?1:-1,.16)}} // ara sıra kendiliğinden
  if(roof.slide>0){roof.slide+=dt/1.05;const f=Math.min(1,roof.slide),e=f*f;roof.m.position.set(0,2.62-e*.42,.74+e*.45);roof.m.scale.y=roof.s=lerp(1,.04,e);if(f>=1){roof.slide=0;roof.m.position.set(0,2.56,.70)}}
  else if(roof.s<1){roof.s=Math.min(1,roof.s+rate*dt*2.6);roof.m.scale.y=roof.s;roof.m.position.set(0,lerp(2.56,2.62,roof.s),lerp(.70,.74,roof.s))}
  for(const c of caps)c.userData.s=Math.min(1,c.userData.s+rate*dt*4);
  lampOn+=(lampTo-lampOn)*(1-Math.exp(-dt*9));fU.uOn.value=lampOn;
  for(const g of glowL){if(g.isSprite){g.userData.o??=g.material.opacity;g.material.opacity=g.userData.o*lampOn}else g.material.color.set('#54506b').lerp(LAMPC,lampOn)}
  falling(dt)};
const LAMPC=new T.Color('#ffdf9e');

/* ---------- kartopları ---------- */
const ballGeo=[1,2,3].map(sd=>{const g=new T.IcosahedronGeometry(1,15),a=g.attributes.position,v=new T.Vector3();
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);const n=.026*Math.sin(v.x*3.1+sd*2)*Math.cos(v.y*2.7+sd)+.022*Math.sin(v.z*5.3+v.x*4+sd*5)+.012*Math.sin(v.y*11+v.z*9+sd)*Math.cos(v.x*10);v.multiplyScalar(1+n);a.setXYZ(i,v.x,v.y,v.z)}
  // yüzeyi yumuşat: aynı noktaların normallerini birleştir
  g.computeVertexNormals();const nn=g.attributes.normal,mp=new Map(),key=i=>Math.round(a.getX(i)*2e3)+','+Math.round(a.getY(i)*2e3)+','+Math.round(a.getZ(i)*2e3);
  for(let i=0;i<a.count;i++){const k=key(i),q=mp.get(k)||[0,0,0];q[0]+=nn.getX(i);q[1]+=nn.getY(i);q[2]+=nn.getZ(i);mp.set(k,q)}
  for(let i=0;i<a.count;i++){v.set(...mp.get(key(i))).normalize();nn.setXYZ(i,v.x,v.y,v.z)}
  return g});
let balls=[],uid=1,active=null;
const RMAX=.66,LIM={x0:-6.4,x1:6.4,z0:-3.4,z1:3.5};
const mk=(x,z,r)=>{const g=new T.Group(),rot=new T.Group();g.add(rot);S.add(g);const m=new T.Mesh(ballGeo[uid%3],snowMat);m.castShadow=m.receiveShadow=true;rot.add(m);
  const b={id:uid++,g,rot,r,on:null,items:[],p:new T.Vector3(x,baseY(x,z)+r,z),v:new T.Vector3(),vy:0,held:false,wear:0};balls.push(b);place(b);return b};
const place=b=>{b.g.position.copy(b.p);b.g.scale.setScalar(b.r)};
const up=b=>balls.find(o=>o.on===b);
const topOf=b=>{let t=b,n=0;while(up(t)&&n++<9)t=up(t);return t};
const rootOf=b=>{let t=b;while(t.on)t=t.on;return t};
const within=(b,root)=>{let t=b;while(t){if(t===root)return true;t=t.on}return false};
const size=b=>{let n=1,t=rootOf(b);while(t=up(t))n++;return n};
const seat=b=>{const q=b.on;return b.seatV||(b.seatV=new T.Vector3()),b.seatV.set(q.p.x,q.p.y+(q.r+b.r)*.80,q.p.z)};
const stackOf=b=>{const l=[rootOf(b)];let t;while((t=up(l[l.length-1]))&&l.length<9)l.push(t);return l};
const hostOf=()=>{const h=balls.find(b=>b.host);return h&&h.on?h:null};
const isHost=b=>stackOf(b).some(o=>o.host);
const nameOf=b=>{const l=stackOf(b).reverse().find(o=>o.name);return l?l.name:''};
const unsign=b=>{if(b.sign){S.remove(b.sign.g);b.sign=null}};
const clearAll=()=>{balls.forEach(b=>{unsign(b);S.remove(b.g)});balls=[];active=null};
const kill=b=>{unsign(b);const c=up(b);if(c){c.on=b.on;c.vy=0}S.remove(b.g);balls=balls.filter(o=>o!==b);if(active===b)active=balls[0]||null;scarves()};

/* ---------- aksesuarlar (top yarıçapı = 1 birim, +y dışarı) ---------- */
const knit=(a,b)=>{const c=document.createElement('canvas');c.width=128;c.height=128;const x=c.getContext('2d');x.fillStyle=a;x.fillRect(0,0,128,128);x.fillStyle=b;x.fillRect(0,20,128,24);x.fillRect(0,54,128,8);
  x.lineWidth=3;for(let j=0;j<16;j++)for(let i=0;i<16;i++){x.strokeStyle='rgba(0,0,0,.28)';x.beginPath();x.moveTo(i*8,j*8);x.lineTo(i*8+4,j*8+7);x.lineTo(i*8+8,j*8);x.stroke();x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=1.5;x.beginPath();x.moveTo(i*8+1,j*8-2);x.lineTo(i*8+4,j*8+4);x.stroke();x.lineWidth=3}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t};
const M_={felt:mat({color:'#1b1c22',roughness:.85},.9),band:mat({color:'#b3142f',roughness:.7},.3),carrot:mat({color:'#f06a14',roughness:.6},.14),coal:mat({color:'#121318',roughness:.42},.12),bark:mat({color:'#4a3223',roughness:.95},.7),
  scarf:mat({map:knit('#b8142f','#f4ece2'),roughness:.95,side:T.DoubleSide},.12),cap:mat({map:(()=>{const t=knit('#1f6484','#f1ede6');t.repeat.set(5,2);return t})(),roughness:.95},.32),wool:mat({color:'#f1ede6',roughness:1},.5),eye:new T.MeshStandardMaterial({color:'#0e0f14',roughness:.18}),dot:new T.MeshBasicMaterial({color:'#fff',toneMapped:false}),mit:mat({color:'#1f6484',roughness:.95},.15)};
const lathe=(pts,n=36)=>new T.LatheGeometry(pts.map(a=>new T.Vector2(...a)),n);
const model=t=>{const g=new T.Group();
  if(t=='hat'){const b=mesh(lathe([[0,.02],[.60,.0],[.86,.05],[.88,.09],[.84,.12],[.58,.09],[.555,.2],[.56,.6],[.60,.92],[.585,.96],[.5,.975],[0,.95]],40),M_.felt,0,0,0,g);const a=b.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),d=Math.hypot(x,a.getZ(i));if(d>.62)a.setY(i,a.getY(i)+x*x*.10)}b.geometry.computeVertexNormals();
    mesh(lathe([[.572,.10],[.585,.11],[.572,.32],[.555,.33]],40),M_.band,0,0,0,g);
    const k=mesh(lathe([[.57,-.02],[.60,.2],[.55,.55],[.40,.85],[.2,.97],[0,1]],32),snowMat,0,.95,0,g);k.scale.y=.02;g.userData.cap=k}
  if(t=='cap'){const p=[];for(let i=0;i<=14;i++){const a=i/14*1.5708;p.push([Math.cos(a)*.93*(i==14?0:1),.05+Math.sin(a)*.83])}mesh(lathe(p,40),M_.cap,0,0,0,g);
    const c=mesh(new T.TorusGeometry(.93,.12,12,48).rotateX(1.5708),M_.wool,0,.06,0,g);c.scale.y=1.35;const a=c.geometry.attributes.position;for(let i=0;i<a.count;i++){const q=Math.atan2(a.getZ(i),a.getX(i)),k=1+.018*Math.sin(q*48);a.setX(i,a.getX(i)*k);a.setZ(i,a.getZ(i)*k)}c.geometry.computeVertexNormals();
    const q=new T.IcosahedronGeometry(.25,5),b=q.attributes.position;for(let i=0;i<b.count;i++){const k=1+.10*Math.sin(b.getX(i)*61)*Math.sin(b.getY(i)*57)+.08*Math.sin(b.getZ(i)*70);b.setXYZ(i,b.getX(i)*k,b.getY(i)*k,b.getZ(i)*k)}q.computeVertexNormals();mesh(q,M_.wool,0,1.04,0,g)}
  if(t=='nose'){const q=new T.CylinderGeometry(.018,.165,.98,18,26),a=q.attributes.position;for(let i=0;i<a.count;i++){const f=a.getY(i)/.98+.5,k=1+.05*Math.sin(f*47)+.03*Math.sin(f*19+a.getX(i)*9);a.setXYZ(i,a.getX(i)*k+.10*f*f,a.getY(i)+.49,a.getZ(i)*k)}q.computeVertexNormals();mesh(q,M_.carrot,0,-.08,0,g)}
  if(t=='coal'){const q=new T.IcosahedronGeometry(.115,1),a=q.attributes.position;for(let i=0;i<a.count;i++){const k=1+.22*Math.sin(a.getX(i)*60+2)*Math.cos(a.getZ(i)*50+a.getY(i)*40);a.setXYZ(i,a.getX(i)*k,a.getY(i)*k*.8,a.getZ(i)*k)}q.computeVertexNormals();mesh(q,M_.coal,0,.03,0,g).rotation.y=rnd(6)}
  if(t=='eye'){const q=mesh(new T.SphereGeometry(.098,20,16),M_.eye,0,0,0,g);q.scale.set(1,1.12,.62);mesh(new T.SphereGeometry(.026,10,8),M_.dot,-.032,.042,.053,g).castShadow=false}
  if(t=='mit'){const c=model('arm');c.children.slice(1,3).forEach(o=>c.remove(o));g.add(c);const q=new T.SphereGeometry(.2,20,16);q.scale(.82,1.12,.5);mesh(q,M_.mit,.02,1.62,.03,g);const h=mesh(new T.SphereGeometry(.085,12,10),M_.mit,-.17,1.56,.05,g);h.scale.set(1.25,.95,.8);h.rotation.z=.6;mesh(new T.CylinderGeometry(.125,.125,.11,18),M_.wool,.03,1.40,.02,g)}
  if(t=='arm'){const tube=(pts,r0)=>{const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),q=new T.TubeGeometry(c,18,r0,7),a=q.attributes.position,u=q.attributes.uv,v=new T.Vector3(),o=new T.Vector3();for(let i=0;i<a.count;i++){c.getPointAt(clamp(u.getX(i),0,1),o);v.fromBufferAttribute(a,i).sub(o).multiplyScalar((1-.62*u.getX(i))*(1+.16*Math.sin(u.getX(i)*31))).add(o);a.setXYZ(i,v.x,v.y,v.z)}q.computeVertexNormals();mesh(q,M_.bark,0,0,0,g)};
    tube([[0,-.25,0],[.05,.35,.02],[-.03,.8,.05],[.06,1.25,0],[.02,1.55,.03]],.062);tube([[.0,.92,.04],[.16,1.15,.06],[.36,1.3,.02]],.04);tube([[.03,1.1,.02],[-.14,1.3,0],[-.2,1.52,.05]],.036);tube([[-.0,.55,.03],[-.12,.68,.1],[-.16,.82,.12]],.032)}
  g.traverse(o=>{o.castShadow=true});return g};
const scarfGeo=b=>{const g=new T.Group(),q=b.on,rR=q?q.r/b.r:1,D=q?(1+rR)*.80:0;let y,a;
  if(q){const x=(D*D+1-rR*rR)/(2*D);y=-x;a=Math.sqrt(Math.max(.1,1-x*x))}else{y=-.42;a=.9}
  const t=new T.TorusGeometry(a+.03,.165,14,64).rotateX(1.5708),p=t.attributes.position,u=t.attributes.uv;
  for(let i=0;i<p.count;i++){const n=Math.atan2(p.getZ(i),p.getX(i));p.setXYZ(i,p.getX(i)*(1+.03*Math.sin(n*5)),p.getY(i)*1.05+.035*Math.sin(n*3+1),p.getZ(i)*(1+.03*Math.sin(n*5)));const k=u.getX(i);u.setXY(i,u.getY(i)*1.2,k*9)}
  t.computeVertexNormals();mesh(t,M_.scarf,0,y+.05,0,g);
  const knot=mesh(new T.SphereGeometry(.2,18,14),M_.scarf,Math.sin(.42)*(a+.13),y+.02,Math.cos(.42)*(a+.13),g);knot.scale.set(1,.95,.7);
  for(const[az,len]of[[.34,.95],[.58,.72]]){const w=.30,n=16,bx=new T.BoxGeometry(1,1,1,6,n,1),v=bx.attributes.position,uv=bx.attributes.uv;const th0=Math.asin(clamp(a/rR,0,.98))+.02;
    for(let i=0;i<v.count;i++){const f=.5-v.getY(i),s=v.getX(i),z=v.getZ(i),th=q?th0+f*len/rR:1.97+f*len*.6,rad=rR+.045+z*.055+.02*Math.sin(f*7+az*9)+.07*(1-f),aa=az+s*w/(rR*Math.max(.35,Math.sin(th)))+.05*Math.sin(f*4+az*5);
      v.setXYZ(i,Math.sin(th)*Math.sin(aa)*rad,-D+Math.cos(th)*rad,Math.sin(th)*Math.cos(aa)*rad);uv.setXY(i,s*.9+.5,f*2.1)}
    bx.computeVertexNormals();mesh(bx,M_.scarf,0,0,0,g)}
  return g};
const scarves=()=>{for(const b of balls)for(const it of b.items)if(it.t=='scarf'){b.g.remove(it.o);it.o=scarfGeo(b);it.o.rotation.y=it.yaw;b.g.add(it.o)}};
const Yv=new T.Vector3(0,1,0),_a=new T.Vector3(),_b=new T.Vector3(),_q=new T.Quaternion();
const SINK={hat:.80,cap:.30,nose:.98,coal:.985,arm:1,mit:1,eye:1.075},FLAT={eye:1},OWN={eye:1,scarf:1,mit:1},_x=new T.Vector3(),_y=new T.Vector3(),_m=new T.Matrix4();
const orient=(o,t,d,lift)=>{o.position.copy(d).multiplyScalar(SINK[t]);_b.copy(d);if(FLAT[t]){_b.normalize();_x.crossVectors(lift,_b).normalize();_y.crossVectors(_b,_x);o.quaternion.setFromRotationMatrix(_m.makeBasis(_x,_y,_b));return}if(t=='arm'||t=='mit')_b.add(lift);o.quaternion.setFromUnitVectors(Yv,_b.normalize())};
const toLocal=(b,d)=>d.applyQuaternion(_q.copy(b.rot.quaternion).invert());
const attach=(b,t,d,s=1)=>{ // d: dünya yönü
  if(t=='scarf'){drop(b,'scarf');const it={t,yaw:Math.atan2(d.x,d.z)};it.o=new T.Group();b.items.push(it);scarves();return it}
  const l=toLocal(b,d.clone().normalize()),lift=toLocal(b,new T.Vector3(0,.42,0)),o=model(t);orient(o,t,l,lift);o.scale.setScalar(s);b.rot.add(o);
  const it={t,o,d:l.toArray(),l:lift.toArray(),s};b.items.push(it);return it};
const detach=(b,it)=>{it.o.parent&&it.o.parent.remove(it.o);b.items=b.items.filter(i=>i!==it)};
const drop=(b,t,f=()=>true)=>{const l=b.items.filter(i=>i.t==t&&f(i));l.forEach(i=>detach(b,i));return l.length};
const face=(b,az,el)=>{const f=_a.set(cam.position.x-b.p.x,0,cam.position.z-b.p.z).normalize();return new T.Vector3(f.x*Math.cos(az)+f.z*Math.sin(az),0,f.z*Math.cos(az)-f.x*Math.sin(az)).multiplyScalar(Math.cos(el)).setY(Math.sin(el))};
const dress=t=>{
  if(!active||!balls.includes(active)||isHost(active))active=balls.filter(b=>!isHost(b)).sort((a,b)=>b.id-a.id)[0]||null;
  if(!active)return talk(hostOf()?'Ben hazırım! Önce arkadaşım için bir top yuvarla.':'Önce karı yuvarlayıp bir top yap.');
  const head=topOf(active),body=head.on||head;
  if(t=='hat'||t=='cap'){const had=drop(head,t);drop(head,t=='hat'?'cap':'hat');if(!had)attach(head,t,face(head,.35,1.42))}
  if(t=='nose'&&!drop(head,t))attach(head,t,face(head,0,.03));
  if(t=='scarf'&&!drop(head,t))attach(head,t,face(head,0,0));
  if(t=='arm'&&!drop(body,t)){const e=head===body?.1:.28;attach(body,t,face(body,1.45,e));attach(body,t,face(body,-1.45,e))}
  if(t=='coal'){const n=head.items.filter(i=>i.t==t).length,m=body===head?1:body.items.filter(i=>i.t==t).length;
    if(n<2){attach(head,t,face(head,.36,.33),1.15);attach(head,t,face(head,-.36,.33),1.15)}
    else if(n<5)for(let i=-2;i<=2;i++)attach(head,t,face(head,i*.2,-.42+i*i*.045),.72);
    else if(!m)for(const e of[.42,.12,-.2])attach(body,t,face(body,0,e),.95*head.r/body.r*1.25);
    else{drop(head,t);drop(body,t)}}
  puff(head.p.x,head.p.y+head.r*.6,head.p.z+head.r*.5,8,0,0,.6);crunch(.5);save();
};

/* ---------- ses ---------- */
let AC,crG,snd=true,crT=0;
try{snd=localStorage.getItem('kar-ses')!='0'}catch(e){}
const audio=()=>{if(AC||!snd)return AC&&AC.state=='suspended'&&AC.resume();try{AC=new(window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate*2,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);let e=0;for(let i=0;i<n;i++){if(Math.random()<.004)e=rnd(1,.2);e*=.985;d[i]=(Math.random()*2-1)*(.12+e)}
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),l=AC.createBiquadFilter();s.buffer=b;s.loop=true;f.type='bandpass';f.frequency.value=1500;f.Q.value=.6;l.type='lowpass';l.frequency.value=3800;crG=AC.createGain();crG.gain.value=0;s.connect(f).connect(l).connect(crG).connect(AC.destination);s.start()}catch(e){AC=null}};
const whump=v=>{if(!AC||!snd||AC.state!='running')return;try{const n=AC.sampleRate*.9|0,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++){const t=i/n;d[i]=(Math.random()*2-1)*Math.min(1,t*14)*Math.pow(1-t,2.4)}
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(1500,AC.currentTime);f.frequency.exponentialRampToValueAtTime(240,AC.currentTime+.8);g.gain.value=clamp(v,.12,1)*.5;s.connect(f).connect(g).connect(AC.destination);s.start()}catch(e){}};
const crunch=v=>{crT=Math.max(crT,Math.min(v,1))};

/* ---------- dokunma ---------- */
let tool='roll',drag=null,gust=0;
const ray=new T.Raycaster(),nd=new T.Vector2(),hitV=new T.Vector3(),sph=new T.Sphere();
const aim=(x,y)=>{nd.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(nd,cam)};
const hitBall=(x,y,skip,k=1)=>{aim(x,y);let best=null,bd=1e9;for(const b of balls){if(skip&&within(b,skip))continue;sph.set(b.p,b.r*k);if(ray.ray.intersectSphere(sph,hitV)){const d=hitV.distanceTo(cam.position);if(d<bd){bd=d;best={b,p:hitV.clone()}}}}return best};
const atY=(x,y,h)=>{aim(x,y);const r=ray.ray;if(r.direction.y>-.03)return null;return r.at((h-r.origin.y)/r.direction.y,new T.Vector3())};
const hitGround=(x,y)=>{let p=atY(x,y,.1);for(let i=0;i<3&&p;i++)p=atY(x,y,baseY(p.x,p.z)+depthAt(p.x,p.z));return p&&p.z>-3.9&&Math.abs(p.x)<7?p:null};
const hitItem=(x,y)=>{let best=null,bd=1;for(const b of balls)for(const it of b.items){if(OWN[it.t])continue;const c=it.o.localToWorld(_a.set(0,it.t=='arm'?.7:it.t=='nose'?.45:it.t=='coal'?0:.5,0));_b.copy(c).sub(b.p);if(it.t!='arm'&&_b.dot(cam.position.clone().sub(b.p))<0)continue;c.project(cam);const d=Math.hypot((c.x+1)/2*innerWidth-x,(1-c.y)/2*innerHeight-y)/({coal:6,nose:8}[it.t]||18);if(d<bd){bd=d;best={b,it}}}return best};
const stackAt=(x,y,me)=>{const h=hitBall(x,y,me,1.08);let t=h&&topOf(h.b);
  if(!t){aim(x,y);for(const b of balls){if(within(b,me)||up(b)&&!within(up(b),me))continue;sph.set(_a.set(b.p.x,b.p.y+(b.r+me.r)*.8,b.p.z),me.r);if(ray.ray.intersectsSphere(sph)){t=b;break}}}
  if(t){while(t&&within(t,me))t=t.on}
  return t&&size(t)<5?t:null};
const begin=e=>{
  if(drag)return;audio();const x=e.clientX,y=e.clientY;try{cv.setPointerCapture(e.pointerId)}catch(_){}
  drag={id:e.pointerId,k:'wind',x,y,sx:x,sy:y,t:performance.now()};
  const sg=signAt(x,y);if(sg){drag.k='sign';drag.b=sg;return}
  if(tool=='sweep'){const h=hitBall(x,y),p=hitGround(x,y);drag.k='sweep';drag.hb=h&&h.b;drag.p=h?null:p;if(!p&&!h){drag.k='wind';poked0(x,y)}return}
  const it=hitItem(x,y);
  if(it&&isHost(it.b)){Object.assign(drag,{k:'pend',it});return}
  if(it){const t=it.it.t,s=it.it.s;detach(it.b,it.it);startItem(t,x,y,s);return}
  const h=hitBall(x,y);
  if(h){const b=h.b;active=b;Object.assign(drag,{k:'ball',b,lift:b.on?b.p.z:null,was:b.on,off:0});b.held=true;b.v.set(0,0,0);return}
  const p=hitGround(x,y);
  if(p){if(balls.length>=16){const s=balls.filter(b=>!b.on&&!up(b)&&!b.items.length).sort((a,b)=>a.r-b.r)[0];if(s){puff(s.p.x,s.p.y,s.p.z,20);kill(s)}else return say('Alan doldu. Süpürerek yer açabilirsin.')}
    drag.k='new';drag.p=p}
  else poked0(x,y);
};
const poked0=(x,y)=>{const h=thingAt(x,y);if(h){poke(h,Math.random()<.5?1:-1,1);drag.last=h.t||h.k;drag.ac=0}};
const startItem=(t,x,y,s=1)=>{const o=t=='scarf'?scarfGeo({on:null,r:1}):model(t);S.add(o);drag={...drag,k:'item',t,o,s,x,y};moveItem(x,y)};
const moveItem=(x,y)=>{const o=drag.o,ry=y-(drag.touch?46:0),h=hitBall(x,ry);drag.hit=h;
  if(h){const b=h.b,n=h.p.clone().sub(b.p).normalize();drag.n=n;
    if(drag.t=='scarf'){const u=b.on?b:up(b)||b;drag.sb=u;o.position.copy(u.p);o.scale.setScalar(u.r);o.quaternion.identity();o.rotation.y=Math.atan2(cam.position.x-u.p.x,cam.position.z-u.p.z)}
    else{if((drag.t=='hat'||drag.t=='cap')&&n.y>.15){n.y+=.9;n.normalize()}orient(o,drag.t,n,_a.set(0,.42,0));o.position.multiplyScalar(b.r).add(b.p);o.scale.setScalar(b.r*drag.s)}
  }else{aim(x,ry);const d=active?active.p.distanceTo(cam.position)-.5:6;ray.ray.at(Math.min(d,6),o.position);o.scale.setScalar(.3*drag.s);o.rotation.set(drag.t=='nose'?1.2:.15,0,0)}
};
const move=e=>{
  if(!drag||e.pointerId!==drag.id)return;const x=e.clientX,y=e.clientY,dx=x-drag.x,dy=y-drag.y;
  if(Math.hypot(x-drag.sx,y-drag.sy)>40)hint.classList.add('off');
  if(drag.k=='pend'){if(Math.hypot(x-drag.sx,y-drag.sy)<12)return;const{b,it}=drag.it;detach(b,it);startItem(it.t,x,y,it.s);return}
  if(drag.k=='ball'&&!drag.go){if(isHost(drag.b)&&!drag.fresh&&Math.hypot(x-drag.sx,y-drag.sy)<12)return;drag.go=1}
  if(drag.k=='wind'){gust=clamp(gust+dx*.018,-5,5);drag.ac=(drag.ac||0)+Math.abs(dx);const h=thingAt(x,y);if(h&&(h.k=='tree'||h.k=='fence')&&((h.t||h.k)!==drag.last||drag.ac>45)){drag.last=h.t||h.k;drag.ac=0;poke(h,Math.sign(dx)||1,clamp(Math.abs(dx)/30,.35,1))}}
  if(drag.k=='item')moveItem(x,y);
  if(drag.k=='sweep'){const h=hitBall(x,y);if(h)scrape(h.b,h.p,Math.hypot(dx,dy));else{const p=hitGround(x,y);if(p&&drag.p)sweep(drag.p,p);drag.p=p}}
  if(drag.k=='new'&&Math.hypot(x-drag.sx,y-drag.sy)>6){const b=mk(drag.p.x,drag.p.z,.13);b.held=true;active=b;Object.assign(drag,{k:'ball',b,lift:null,fresh:true})}
  if(drag.k=='ball')moveBall(x,y);
  drag.x=x;drag.y=y;
};
const moveBall=(x,y)=>{const b=drag.b,s=b.r>.17?stackAt(x,y,b):null;
  if(s){if(b.on!==s){b.on=s;b.vy=0;scarves();crunch(.6)}drag.air=null;return}
  if(b.on){b.on=null;scarves();drag.lift=drag.lift??b.p.z}
  let g=atY(x,y,b.r*.75);drag.air=null;
  if(drag.lift!=null){const L=drag.lift+.15;if(!g||g.z<L-.05){aim(x,y);const r=ray.ray,k=(L-r.origin.z)/r.direction.z;const q=r.at(k,new T.Vector3());drag.air=q.setY(Math.max(q.y,baseY(q.x,L)+b.r));return}else drag.lift=null}
  if(!g)g=new T.Vector3(drag.goal?drag.goal.x:b.p.x,0,LIM.z0);
  g.x=clamp(g.x,LIM.x0,LIM.x1);g.z=clamp(g.z,LIM.z0,LIM.z1);drag.goal=g;
};
const end=e=>{
  if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;
  if(e.type=='pointerup'&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<12){const b=d.k=='pend'?d.it.b:d.k=='ball'&&!d.go?d.b:d.k=='sweep'?d.hb:null;if(b&&balls.includes(b)&&isHost(b)){b.held=false;prank();return}}
  if(d.k=='pend')return;
  if(d.k=='sign'){if(e.type=='pointerup'&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<14)askName(d.b);return}
  if(d.k=='ball'){const b=d.b;b.held=false;b.air=false;if(b.on){puff(b.p.x,b.p.y-b.r*.8,b.p.z+b.r*.4,16,0,0,.8);crunch(.9);if(size(b)==3&&!said.has('dress')){said.add('dress');talk('Çok güzel oldu! Şimdi süsle, sonra tabelasına dokunup adını koy.')}else if(size(b)==2&&!said.has('two')){said.add('two');talk('Güzel! Bir top daha yuvarla, kafası olsun.')}}
    else if(d.air)b.vy=0;else if(b.r<.15&&d.fresh)b.v.multiplyScalar(.3);
    save()}
  if(d.k=='item'){S.remove(d.o);if(d.hit){const b=d.hit.b;if(d.t=='scarf'){const u=d.sb;active=u;attach(u,'scarf',face(u,0,0))}else{if(d.t=='hat'||d.t=='cap'){drop(b,'hat');drop(b,'cap')}attach(b,d.t,d.n,d.s);active=b}puff(d.hit.p.x,d.hit.p.y,d.hit.p.z,6,0,0,.5);crunch(.5)}else puff(d.o.position.x,d.o.position.y,d.o.position.z,5,0,0,.5);save()}
};
cv.addEventListener('pointermove',e=>{if(!drag&&e.pointerType=='mouse')cv.style.cursor=signAt(e.clientX,e.clientY)||thingAt(e.clientX,e.clientY)&&!hitGround(e.clientX,e.clientY)?'pointer':'grab'});
cv.addEventListener('pointerdown',e=>{e.preventDefault();begin(e)});
addEventListener('pointermove',move,{passive:true});addEventListener('pointerup',end);addEventListener('pointercancel',end);
document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});document.addEventListener('contextmenu',e=>e.preventDefault());

/* süpürme: kar parmağın önünde birikerek itilir */
const sweep=(a,b)=>{const L=Math.hypot(b.x-a.x,b.z-a.z);if(L<.02)return;const n=Math.min(40,Math.ceil(L/.09)),ux=(b.x-a.x)/L,uz=(b.z-a.z)/L,r=.33;let tot=0;
  for(let i=1;i<=n;i++){const x=lerp(a.x,b.x,i/n),z=lerp(a.z,b.z,i/n);let v=0;
    cells(x,z,r,(k,d)=>{const f=Math.min(1,(1-d/r)*3)*.97,t=depth[k]*f;depth[k]-=t;v+=t});v*=CELL*CELL;tot+=v;
    blob(x+ux*r*1.15,z+uz*r*1.15,r*.85,v*.50,.30);const w=rnd(1.5,1.15);blob(x-uz*r*w,z+ux*r*w,r*.6,v*.13,.24);blob(x+uz*r*w,z-ux*r*w,r*.6,v*.13,.24)}
  slump(b.x,b.z,L/2+r*2.2,3);
  if(tot>.0004){puff(b.x+ux*.2,baseY(b.x,b.z)+.12,b.z+uz*.2,Math.min(9,2+tot*500|0),ux*1.1,uz*1.1,.8);crunch(Math.min(.8,L*3))}
};
const scrape=(b,p,px)=>{b.r-=px*.00045;puff(p.x,p.y,p.z,2,0,.3,.7);crunch(.5);if(!up(b)&&!b.on)blob(b.p.x+rnd(.3,-.3),b.p.z+b.r+rnd(.2),.2,px*.000012);if(b.r<.15){puff(b.p.x,b.p.y,b.p.z,40,0,0,1.2);blob(b.p.x,b.p.z,.3,.012);kill(b);save()}else scarves()};
const carve=(b,x,z)=>{const r=b.r;let v=0;cells(x,z,r*.97,(k,d)=>{const s=r-Math.sqrt(r*r-d*d)+.028*grain[k];if(depth[k]>s){v+=depth[k]-s;depth[k]=s}});return v*CELL*CELL};

/* ---------- topların hareketi ---------- */
const ax=new T.Vector3(),dq=new T.Quaternion();
const rollTo=(b,x,z)=>{let dx=x-b.p.x,dz=z-b.p.z,L=Math.hypot(dx,dz);if(L<1e-4)return;
  const n=Math.ceil(L/Math.max(.05,b.r*.35)),lone=!up(b)&&!b.items.length;let got=0;
  for(let i=0;i<n;i++){b.p.x+=dx/n;b.p.z+=dz/n;
    for(const o of balls)if(o!==b&&!o.on&&!within(b,o)){const ex=b.p.x-o.p.x,ez=b.p.z-o.p.z,m=2*Math.sqrt(b.r*o.r)*.93,d=Math.hypot(ex,ez)||.01;if(d<m){b.p.x+=ex/d*(m-d);b.p.z+=ez/d*(m-d)}}
    const v=carve(b,b.p.x,b.p.z);got+=v;if(b.r<RMAX&&!b.items.length)b.r=Math.min(RMAX,b.r+v*2.5/(1+2*b.r));
    if(v>1e-5&&i==n-1){const w=Math.min(b.r*.9,.5),q=n*v*.09;blob(b.p.x-dz/L*w,b.p.z+dx/L*w,.13,q);blob(b.p.x+dz/L*w,b.p.z-dx/L*w,.13,q)}}
  if(lone){ax.set(dz/L,0,-dx/L);dq.setFromAxisAngle(ax,L/b.r);b.rot.quaternion.premultiply(dq)}
  if(got>2e-5){puff(b.p.x-dx/L*b.r*.5,baseY(b.p.x,b.p.z)+.08,b.p.z-dz/L*b.r*.5,got>6e-4?2:1,-dx/L*.3,-dz/L*.3,.6)}
  crunch(clamp(L*7,0,.9));
};
const physics=dt=>{
  const order=balls.slice().sort((a,b)=>depthOf(a)-depthOf(b));
  for(const b of order){
    if(b.on){const s=seat(b),k=1-Math.exp(-dt*(b.held?13:18));if(b.p.distanceTo(s)>.004)b.p.lerp(s,k);else b.p.copy(s);b.v.set(0,0,0);continue}
    const gy=baseY(b.p.x,b.p.z)+b.r;
    if(b.held&&drag&&drag.b===b){
      if(drag.air){b.p.lerp(drag.air,1-Math.exp(-dt*16));b.vy=0;continue}
      if(drag.goal){const k=1-Math.exp(-dt*15),ox=b.p.x,oz=b.p.z,sl=Math.min(1,9*dt/Math.max(.001,Math.hypot(drag.goal.x-ox,drag.goal.z-oz)*k));rollTo(b,lerp(ox,drag.goal.x,k*sl),lerp(oz,drag.goal.z,k*sl));b.v.set((b.p.x-ox)/dt,0,(b.p.z-oz)/dt).clampLength(0,3.2)}
    }else if(b.v.lengthSq()>.004&&b.p.y<gy+.05){b.v.multiplyScalar(Math.exp(-dt*3.4));const nx=clamp(b.p.x+b.v.x*dt,LIM.x0,LIM.x1),nz=clamp(b.p.z+b.v.z*dt,LIM.z0,LIM.z1);rollTo(b,nx,nz)}else b.v.set(0,0,0);
    const ty=baseY(b.p.x,b.p.z)+b.r;
    if(b.p.y>ty+.01){b.vy-=9.8*dt;b.p.y+=b.vy*dt;if(b.p.y<=ty){const s=-b.vy;b.p.y=ty;b.vy=0;if(s>.8){carve(b,b.p.x,b.p.z);for(let i=0;i<8;i++)blob(b.p.x+Math.cos(i*.785)*b.r*.95,b.p.z+Math.sin(i*.785)*b.r*.95,.16,.0008);puff(b.p.x,ty-b.r+.1,b.p.z,24,0,0,1.1);crunch(1)}}}
    else{b.p.y=lerp(b.p.y,ty,1-Math.exp(-dt*20));b.vy=0}
  }
  balls.forEach(place);
  U.uB.value.forEach((v,i)=>{const b=balls[i];b?v.set(b.p.x,b.p.y,b.p.z,b.r):v.set(0,-99,0,0)});
};
const depthOf=b=>{let n=0;while(b.on){b=b.on;n++}return n};

/* ---------- kar yağışı ---------- */
const MODES=[{n:'Hafif kar',den:.28,fall:.62,wind:.10,rate:.0016,fog:.024},{n:'Lapa lapa',den:.66,fall:.85,wind:.16,rate:.005,fog:.030},{n:'Tipi',den:1,fall:1.75,wind:2.1,rate:.0085,fog:.052}];
let mode=1,den=.66,fall=.85,wind=.16,rate=.005,row=0;
const MAXD=.40;
const snowfall=dt=>{const n=Math.ceil(H/6),rep=CELL*.85;const a=row,b=Math.min(H,row+n),add=rate*dt*H/n;
  for(let j=a;j<b;j++)for(let i=0;i<W;i++){const k=j*W+i;let d=depth[k];if(d<MAXD)d+=add*grain[k]*(1.15-d/MAXD);
    for(const q of[i<W-1?k+1:-1,j<H-1?k+W:-1]){if(q<0)continue;const s=d+base[k]-depth[q]-base[q],A=Math.abs(s);let m=A>rep?(A-rep)*.24:0;if(d>.05&&depth[q]>.05)m+=A*.012;if(m){if(s>0){m=Math.min(m,d);d-=m;depth[q]+=m}else{m=Math.min(m,depth[q]);d+=m;depth[q]-=m}}}
    depth[k]=d}
  pack(a,Math.min(H,b+1));row=b>=H?0:b;
};

/* ---------- kayıt ---------- */
const state=()=>({v:2,balls:balls.map(b=>({n:b.name||'',h:b.host?1:0,x:+b.p.x.toFixed(3),z:+b.p.z.toFixed(3),r:+b.r.toFixed(3),q:b.rot.quaternion.toArray().map(n=>+n.toFixed(4)),on:b.on?balls.indexOf(b.on):-1,it:b.items.map(i=>i.t=='scarf'?{t:i.t,yaw:i.yaw}:{t:i.t,d:i.d,l:i.l,s:i.s})}))});
const load=s=>{clearAll();
  s.balls.forEach(o=>{const b=mk(o.x,o.z,o.r);b.rot.quaternion.fromArray(o.q);b.name=o.n||'';b.host=!!o.h});
  s.balls.forEach((o,i)=>{const b=balls[i];if(o.on>=0)b.on=balls[o.on];for(const it of o.it){if(it.t=='glass'||it.t=='stache'){b.oldFace=1;continue}if(it.t=='scarf')b.items.push({t:'scarf',yaw:it.yaw,o:new T.Group()});else{const m=model(it.t);orient(m,it.t,_a.fromArray(it.d).clone(),new T.Vector3().fromArray(it.l));m.scale.setScalar(it.s);b.rot.add(m);b.items.push({...it,o:m})}}});
  for(let n=0;n<4;n++)balls.forEach(b=>{if(b.on)b.p.copy(seat(b))});balls.forEach(place);scarves();balls.forEach(b=>{if(b.oldFace&&b.host)hostFace(b)});settle()};
const settle=()=>balls.forEach(b=>{if(!b.on){carve(b,b.p.x,b.p.z);for(let i=0;i<10;i++)blob(b.p.x+Math.cos(i*.628)*b.r*.72,b.p.z+Math.sin(i*.628)*b.r*.72,.17,.0011)}});
const save=()=>{try{localStorage.setItem('kar-v1',JSON.stringify(state()))}catch(e){}};
const said=new Set();
/* Mazaka: sitenin ev sahibi */
const hostFace=c=>{for(const t of['eye','nose','coal'])drop(c,t);for(const k of[-1,1])attach(c,'eye',face(c,k*.30,.17),1.25);attach(c,'nose',face(c,0,-.04),.8);for(let i=-2;i<=2;i++)attach(c,'coal',face(c,i*.19,-.42+i*i*.045),.68)};
const demo=(x=-.64,z=-.95)=>{const a=mk(x,z,.49),b=mk(x,z,.38),c=mk(x,z,.305);b.on=a;c.on=b;b.p.copy(seat(b));c.p.copy(seat(c));balls.forEach(place);c.host=true;c.name='Mazaka';
  attach(c,'cap',face(c,.25,1.40));hostFace(c);attach(c,'scarf',face(c,0,0));
  for(const e of[.34,.02])attach(b,'coal',face(b,0,e),1);attach(b,'mit',face(b,1.42,.25),.92);attach(b,'mit',face(b,-1.42,.12),.92);settle();pl.fill(0);crT=0};
/* eski kayıtta Mazaka yoksa: ilk örnek kardan adamın yerine ya da boş bir yere gelsin */
const invite=()=>{const old=balls.find(b=>!b.on&&Math.hypot(b.p.x+.62,b.p.z+.95)<.03&&size(b)==3);if(old)stackOf(old).reverse().forEach(kill);
  for(const[x,z]of[[-.64,-.95],[.55,-1.3],[-.5,-2.3],[.4,-2.6],[-1.9,-1.6],[2.2,-1.2]])if(balls.every(b=>b.on||Math.hypot(b.p.x-x,b.p.z-z)>b.r+.6)){demo(x,z);return}};
const fresh=()=>{clearAll();fillSnow(.13);demo()};

/* ---------- isim tabelası ---------- */
const signGeo=new T.BoxGeometry(.80,.27,.04),stakeGeo=new T.BoxGeometry(.055,.5,.035),barkM=mat({color:'#4a3223',roughness:.95},.4),signSnow=(()=>{const g=new T.SphereGeometry(1,24,10),a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i);a.setXYZ(i,Math.sign(x)*Math.pow(Math.abs(x),.5),y<0?y*.1:y*(1+.2*Math.sin(x*8)),a.getZ(i))}g.scale(.39,.05,.034);g.computeVertexNormals();return g})();
const paintSign=(sg,txt)=>{sg.txt=txt;const c=sg.c,x=c.getContext('2d'),w=c.width,h=c.height;x.fillStyle='#7a4f30';x.fillRect(0,0,w,h);
  for(let i=0;i<46;i++){x.strokeStyle=i%3?'rgba(45,24,10,.20)':'rgba(255,214,160,.12)';x.lineWidth=1+i%4;const y=(i*37)%h;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(w*.3,y+(i%7-3)*4,w*.6,y-(i%5-2)*5,w,y+(i%6-3)*3);x.stroke()}
  x.strokeStyle='rgba(40,20,8,.55)';x.lineWidth=10;x.strokeRect(0,0,w,h);let f=118;x.textAlign='center';x.textBaseline='middle';do{x.font=`700 ${f}px 'Baloo 2',ui-rounded,'Trebuchet MS',sans-serif`;f-=4}while(x.measureText(txt).width>w-56&&f>40);
  x.fillStyle='rgba(30,14,5,.6)';x.fillText(txt,w/2+3,h/2+13);x.fillStyle='#fff8ea';x.fillText(txt,w/2,h/2+9);sg.tex.needsUpdate=true};
const mkSign=()=>{const g=new T.Group(),c=document.createElement('canvas');c.width=512;c.height=173;const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const m=mat({map:tex,roughness:.85},.08);mesh(stakeGeo,barkM,0,.04,-.03,g);mesh(signGeo,[barkM,barkM,barkM,barkM,m,barkM],0,.21,0,g);mesh(signSnow,snowMat,0,.345,0,g);S.add(g);g.scale.setScalar(.001);return{g,c,tex,k:0,v:0,txt:null}};
const signs=dt=>{for(const b of balls){const want=!b.on&&up(b)&&size(b)>1&&!stackOf(b).some(o=>o.held)&&b.v.lengthSq()<.01;
    if(!b.sign){if(!want)continue;b.sign=mkSign()}
    const s=b.sign,t=nameOf(b)||'Adım ne?';if(want&&s.txt!==t)paintSign(s,t);
    s.v+=((want?1:0)-s.k)*170*dt-s.v*15*dt;s.k=Math.max(0,s.k+s.v*dt);if(!want&&s.k<.03){unsign(b);continue}
    s.g.scale.setScalar(Math.max(.001,s.k));const x=b.p.x+b.r*.16,z=b.p.z+b.r+.10;s.g.position.set(x,baseY(x,z)+Math.min(depthAt(x,z),.3)*.8,z);s.g.rotation.set(-.10,Math.atan2(cam.position.x-x,cam.position.z-z)*.7-.06,.035*Math.sin(b.id*2.3))}};
const signAt=(x,y)=>{aim(x,y);const q=ray.ray;for(const b of balls)if(b.sign&&b.sign.k>.6){const p=b.sign.g.position,t=(p.z-q.origin.z)/q.direction.z;if(t>0&&Math.abs(q.origin.x+q.direction.x*t-p.x)<.44&&Math.abs(q.origin.y+q.direction.y*t-p.y-.2)<.18)return b}return null};
if(document.fonts&&document.fonts.load)document.fonts.load("700 60px 'Baloo 2'",'İğşŞ').then(()=>balls.forEach(b=>{if(b.sign)b.sign.txt=null})).catch(()=>{});
let naming=null;const namer=$('namer'),nick=$('nick');
const askName=b=>{naming=b;nick.value=nameOf(b);namer.classList.add('on');nick.focus();nick.select()};
const closeName=()=>{namer.classList.remove('on');nick.blur();naming=null;scrollTo(0,0)};
namer.querySelector('form').onsubmit=e=>{e.preventDefault();const b=naming,n=nick.value.replace(/\s+/g,' ').trim();closeName();if(!b||!balls.includes(b))return;const l=stackOf(b),top_=l[l.length-1],was=nameOf(b);l.forEach(o=>o.name='');top_.name=n;save();
  if(n&&n!==was){top_.wave=2.6;puff(top_.p.x,top_.p.y+top_.r,top_.p.z,14,0,0,.9);const h=hostOf();if(top_.host)talk(`Bundan sonra adım ${n}!`);else if(h){h.wave=2.6;talk(`Merhaba ${n}! Ben ${nameOf(h)}. Artık arkadaşız.`)}else say(`Merhaba ${n}!`)}};
namer.querySelectorAll('.sug button').forEach(b=>b.onclick=()=>{nick.value=b.textContent});
$('nocan').onclick=closeName;namer.addEventListener('pointerdown',e=>{if(e.target===namer)closeName()});addEventListener('keydown',e=>{if(e.key=='Escape'&&naming)closeName()});

/* ---------- konuşma ve canlılık ---------- */
const bub=$('bubble');let bubT=0,lines=[];
const speak=(m,t)=>{bub.firstElementChild.textContent=m;bub.classList.add('on');bubT=t||2.6+m.length*.055};
const talk=m=>{lines=[];if(hostOf())speak(m);else say(m)};
const greet=()=>{const h=hostOf();if(!h)return;const me=nameOf(h),l=[...new Set(balls.filter(b=>!b.on&&up(b)&&!isHost(b)).map(nameOf).filter(Boolean))];h.wave=3.4;
  if(l.length){speak(`Yine geldin! ${l.length>2?'Arkadaşlarımla':l.join(' ve ')+' ile'} seni bekliyorduk.`,5.5);lines=['Hadi bir arkadaş daha yapalım!']}
  else{speak(`Merhaba, ben ${me}! Hadi bana arkadaşlar yapalım.`,6);lines=['Karı sürükleyip yuvarla, sonra topları üst üste koy.']}};
const _h=new T.Vector3(),_z=new T.Vector3();
const live=dt=>{const h=hostOf();
  if(bubT>0){bubT-=dt;if(!h)bubT=0;if(bubT<=0){bub.classList.remove('on');if(lines.length&&h&&!drag)speak(lines.shift())}}
  if(h&&bub.classList.contains('on')){_h.set(h.p.x,h.p.y+h.r*2.15,h.p.z).project(cam);const x=(_h.x+1)/2*innerWidth,y=(1-_h.y)/2*innerHeight,w=bub.offsetWidth,l=clamp(x-w*.32,12,innerWidth-w-12);bub.style.transform=`translate(${l}px,${Math.max(8,y-bub.offsetHeight-14)}px)`;bub.style.setProperty('--t',clamp(x-l,24,w-24)+'px')}
  for(const b of balls){const e=b.g.rotation;if(up(b)||!b.on||!(b.host||nameOf(b))||b.held||rootOf(b).held){if(e.x||e.y||e.z)e.set(0,0,0);continue}
    const t=b.host&&bubT>.4?1:0,c=clock+b.id*1.7,m=calm?.3:1;b.tk=lerp(b.tk||0,t,1-Math.exp(-dt*6));
    e.set((Math.abs(Math.sin(c*5.2))*.07*b.tk+.015*Math.sin(c*.9))*m,(.13*Math.sin(c*.47)+.05*Math.sin(c*2.1)*b.tk)*m,(.035*Math.sin(c*1.1)+.045*Math.sin(c*3.6)*b.tk)*m);
    b.bl=(b.bl??2)-dt;if(b.bl<-.12)b.bl=rnd(5,1.8);let n=0;for(const i of b.items)if(i.t=='eye')i.o.scale.set(i.s,i.s*(b.bl<0?.1:1),i.s);else if(i.t=='coal'&&i.s>1&&n++<2)i.o.scale.setScalar(i.s*(b.bl<0?.18:1));
    if(b.host&&jk&&jk.s<2){const a=armOf(b);if(a){const[o,i]=a;i.q0??=i.o.quaternion.clone();toLocal(o,_z.set(0,0,1));i.o.quaternion.copy(i.q0).premultiply(_q.setFromAxisAngle(_z,jk.arm*.8));b.wv=1}}
    else if(b.wave>0||b.wv){b.wave=Math.max(0,(b.wave||0)-dt);const a=[b.on,b].flatMap(o=>o.items.filter(i=>i.t=='arm'||i.t=='mit').map(i=>[o,i]))[0];if(a){const[o,i]=a;i.q0??=i.o.quaternion.clone();const f=Math.min(1,b.wave*2.5);b.wv=f>0;toLocal(o,_z.set(0,0,1));i.o.quaternion.copy(i.q0).premultiply(_q.setFromAxisAngle(_z,(.42+.38*Math.sin(b.wave*10.5))*f*(i.l&&toWorldX(o,i)<0?-1:1)))}}}};
const toWorldX=(o,i)=>_a.fromArray(i.d).applyQuaternion(o.rot.quaternion).x;

/* ---------- Mazaka'nın şakası: ekrana kartopu ---------- */
const TAUNT=['Hey, bana dokunmak istemezsin!','Sana söylemiştim!','Gıdıklanıyorum, yapma!','Bir tane daha ister misin?','Bak, bir daha dokunursan sayfayı kapatırım!'];
let jk=null,taunt=0,jolt=0;const sp=$('splat'),sx2=sp.getContext('2d'),snowball=new T.Mesh(ballGeo[0],snowMat);snowball.castShadow=true;snowball.visible=false;S.add(snowball);
const armOf=h=>[h.on,h].flatMap(o=>o.items.filter(i=>i.t=='arm'||i.t=='mit').map(i=>[o,i]))[0];
/* ekrana yapışan karın yükseklik haritası ve ışığı */
const makeSplat=()=>{const w=Math.round(clamp(innerWidth*.6,200,760)),h=Math.round(w*innerHeight/innerWidth),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true}),D=Math.hypot(w,h);x.globalCompositeOperation='lighter';
  const dab=(X,Y,r,a)=>{const g=x.createRadialGradient(X,Y,0,X,Y,r);for(let i=0;i<=8;i++){const u=i/8;g.addColorStop(u,`rgba(255,255,255,${a*Math.pow(1-u*u,2)})`)}x.fillStyle=g;x.fillRect(X-r,Y-r,r*2,r*2)};
  const cx=w*.5,cy=h*.46;dab(cx,cy,D*.5,.34);for(let i=0;i<80;i++){const a=rnd(6.28),q=Math.pow(Math.random(),.62);dab(cx+Math.cos(a)*q*w*.62,cy+Math.sin(a)*q*h*.60,D*rnd(.15,.06),rnd(.17,.06))}
  for(let i=0;i<60;i++){const a=rnd(6.28),q=rnd(1.05,.5);dab(cx+Math.cos(a)*q*w*.60,cy+Math.sin(a)*q*h*.58,D*rnd(.045,.012),rnd(.34,.12))}
  const src=x.getImageData(0,0,w,h).data,N=noiseTex.image.data,H_=new Float32Array(w*h),out=x.createImageData(w,h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i,n=N[((j&255)*256+(i&255))*4+2]/255-.5,n2=N[(((j*3)&255)*256+((i*3)&255))*4+2]/255-.5;H_[k]=src[k*4]/255*src[k*4+3]/255+n*.40+n2*.13}
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i,gx=H_[k+(i<w-2?2:0)]-H_[k-(i>1?2:0)],gy=H_[k+(j<h-2?2*w:0)]-H_[k-(j>1?2*w:0)],l=clamp(.80-gx*1.5-gy*2.1,.0,1.08),o=k*4;out.data[o]=clamp(150+l*108,0,255);out.data[o+1]=clamp(168+l*92,0,255);out.data[o+2]=clamp(212+l*46,0,255)}
  const off=new Float32Array(w);for(let i=0;i<w;i++)off[i]=.78+.17*Math.sin(i/w*4.3+taunt)+.07*Math.sin(i/w*9.7+taunt*2);
  return{w,h,H:H_,out,c,x,off,t:0}};
/* altıncı dokunuşta sayfayı kapatır: sekme kapanmazsa sahne Mazaka'nın üstüne doğru daralır */
let taps=0,bye=0,shut=0;const byeEl=$('bye');
const leave=h=>{shut=1;bye=0;save();h.wave=2.6;speak('Evet, bu kadar kar yeterli!',9);lines=[];byeEl.classList.remove('end');byeEl.style.background='none';byeEl.hidden=false};
const closing=dt=>{if(shut!=1&&shut!=3)return;bye+=dt;const back=shut==3,u=clamp(back?1-bye/.8:(bye-2.3)/1.1,0,1),h=hostOf();if(u<=0&&!back)return;
  if(h)_h.copy(h.p).project(cam);else _h.set(0,0,0);const X=(_h.x+1)/2*innerWidth,Y=(1-_h.y)/2*innerHeight,q=Math.hypot(innerWidth,innerHeight)*Math.pow(1-u,1.7);
  if(back)lampTo=1;else if(u>.05)lampTo=0;
  byeEl.style.background=u>=1?'#151e38':`radial-gradient(circle at ${X}px ${Y}px,transparent ${q}px,#151e38 ${q+2}px)`;
  if(!back&&u>=1){shut=2;if(crG)crG.gain.value=0;byeEl.classList.add('end');$('again').focus({preventScroll:true});try{window.close()}catch(e){}}
  if(back&&u<=0){shut=0;byeEl.hidden=true;const m=hostOf();if(m){m.wave=2.6;speak('Yine mi sen? Hadi gel, oynayalım!')}}};
$('again').onclick=()=>{if(shut!=2)return;taps=taunt=0;bubT=0;bub.classList.remove('on');bye=0;shut=3;byeEl.classList.remove('end')};
const prank=()=>{const h=hostOf();if(!h||jk||shut)return;if(++taps>=6)return leave(h);h.wave=0;speak(TAUNT[taunt%TAUNT.length],6.2);lines=[];taunt++;jk={h,t:0,s:0};setTimeout(()=>{if(jk&&!jk.sp)jk.sp=makeSplat()},60)};
const joke=dt=>{if(!jk)return;jk.t+=dt;const W_=.62,F=.46;
  if(jk.s==0){ // kolunu kaldırıp fırlatıyor
    const a=balls.includes(jk.h)&&jk.h.on&&armOf(jk.h),u=jk.t/W_;jk.arm=u<.75?1.15*Math.sin(u/.75*1.57):1.15-2.0*(u-.75)/.25;snowball.visible=true;
    if(a)a[1].o.localToWorld(jk.p0=(jk.p0||new T.Vector3()).set(.02,1.72,.12));else jk.p0=(jk.p0||new T.Vector3()).copy(jk.h.p);
    snowball.position.copy(jk.p0);snowball.scale.setScalar(.12*Math.min(1,u*1.8));if(u>=1){jk.s=1;jk.t=0;whump(.2)}}
  else if(jk.s==1){const u=Math.min(1,jk.t/F),e=u*u*.45+u*.55;cam.getWorldDirection(_h);_h.multiplyScalar(.42).add(cam.position);snowball.position.lerpVectors(jk.p0,_h,e);snowball.position.y+=Math.sin(u*Math.PI)*.42*(1-u*.4);snowball.scale.setScalar(.12+.06*u);snowball.rotation.set(jk.t*13,jk.t*7,0);jk.arm=-.85*(1-u);
    if(u>=1){snowball.visible=false;jk.arm=0;jk.s=2;jk.t=0;jolt=calm?0:1;jk.sp=jk.sp||makeSplat();sp.width=jk.sp.w;sp.height=jk.sp.h;sp.hidden=false;whump(1);crunch(1);try{navigator.vibrate&&navigator.vibrate(35)}catch(e){}}}
  else{const q=jk.sp,t=jk.t,ease=clamp((t-1.35)/2.5,0,1),th=t<.11?lerp(.6,-.3,t/.11):-.3+Math.pow(ease,1.5)*1.45,D=q.out.data,H_=q.H;
    if(ease>=1){sp.hidden=true;jk=null;return}
    for(let k=0,n=H_.length;k<n;k++){const a=(H_[k]-th)*9;D[k*4+3]=a<=0?0:a>=1?255:a*255}
    q.x.globalCompositeOperation='copy';q.x.putImageData(q.out,0,0);sx2.clearRect(0,0,q.w,q.h);const st=1,sl=ease*ease*q.h*.55+Math.max(0,t-.3)*3;q.sl=sl;for(let i=0;i<q.w;i+=st)sx2.drawImage(q.c,i,0,st,q.h,i,Math.max(0,q.off[i])*sl,st,q.h)}};
/* ekrandaki kar parmakla silinebilir */
const wipe=e=>{if(!jk||!jk.sp||jk.s!=2)return;const q=jk.sp,X=e.clientX/innerWidth*q.w,Y=e.clientY/innerHeight*q.h,rr=q.w*(innerWidth<600?.13:.06),y0=Y-Math.max(0,q.off[clamp(X|0,0,q.w-1)])*(q.sl||0);
  for(let j=Math.max(0,y0-rr|0);j<Math.min(q.h,y0+rr);j++)for(let i=Math.max(0,X-rr|0);i<Math.min(q.w,X+rr);i++){const d=Math.hypot(i-X,j-y0)/rr;if(d<1)q.H[j*q.w+i]-=(1-d*d)*.9}crunch(.35)};
sp.addEventListener('pointerdown',e=>{e.preventDefault();wipe(e)});sp.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType!='mouse')wipe(e)});

/* ---------- arayüz ---------- */
let toastT;const toast=$('toast');
const say=(m,btn,fn)=>{toast.firstElementChild.textContent=m;const b=toast.lastElementChild;b.textContent=btn||'';b.onclick=()=>{toast.classList.remove('on');fn&&fn()};toast.classList.add('on');hint.classList.add('off');clearTimeout(toastT);toastT=setTimeout(()=>toast.classList.remove('on'),btn?6000:3200)};
const setTool=t=>{tool=t;$('t-roll').setAttribute('aria-pressed',t=='roll');$('t-sweep').setAttribute('aria-pressed',t=='sweep')};
$('t-roll').onclick=()=>setTool('roll');$('t-sweep').onclick=()=>{setTool('sweep');if(!said.has('sw')){said.add('sw');talk('Karı sürükleyip temizle. Topları da kazıyabilirsin, bana dikkat et!')}};
$('amount').onclick=()=>{mode=(mode+1)%3;say(MODES[mode].n)};
const paintSound=()=>$('sound').setAttribute('aria-pressed',snd);paintSound();
$('sound').onclick=()=>{snd=!snd;paintSound();if(!snd&&crG)crG.gain.value=0;try{localStorage.setItem('kar-ses',snd?'1':'0')}catch(e){}audio()};
$('reset').onclick=()=>{const s=state(),d=depth.slice();balls.slice().forEach(b=>{if(!isHost(b))puff(b.p.x,b.p.y,b.p.z,26,0,0,1.3)});fresh();save();say('Her yer tertemiz kar.','Geri al',()=>{load(s);depth.set(d);pack(0,H);save()})};
$('items').querySelectorAll('button').forEach(b=>{const t=b.dataset.t;let sx,sy,on=null;
  b.addEventListener('pointerdown',e=>{if(drag)return;audio();sx=e.clientX;sy=e.clientY;on=e.pointerId;b.releasePointerCapture?.(e.pointerId)});
  addEventListener('pointermove',e=>{if(on!==e.pointerId||drag)return;if(Math.hypot(e.clientX-sx,e.clientY-sy)>12){on=null;drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx,sy,touch:e.pointerType!='mouse'};startItem(t,e.clientX,e.clientY)}});
  addEventListener('pointerup',e=>{if(on===e.pointerId)on=null});addEventListener('pointercancel',()=>on=null);
  b.addEventListener('click',()=>{if(!drag&&performance.now()-dragEnd>80)dress(t)});
});
let dragEnd=-1e3;addEventListener('pointerup',()=>{if(itemWas)dragEnd=performance.now();itemWas=false},true);let itemWas=false;addEventListener('pointermove',()=>{if(drag&&drag.k=='item')itemWas=true});

/* ---------- kamera ve döngü ---------- */
let dpr=Math.min(devicePixelRatio||1,2);const look=new T.Vector3();
const fit=()=>{const w=innerWidth,h=innerHeight,a=w/h;if(!w||!h)return;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=a;cam.fov=a<1?50:clamp(50-(a-1)*12,36,50);cam.updateProjectionMatrix();
  fU.uPx.value=h*dpr/2/Math.tan(cam.fov*Math.PI/360);const bw=clamp(a*13,8,26);midF.uniforms.uBox.value.set(bw,8,15);midF.uniforms.uC.value.set(0,3.6,-1.6);nearF.uniforms.uBox.value.set(clamp(a*6,3.4,10),5,3.6);nearF.uniforms.uC.value.set(0,2.9,3.9)};
addEventListener('resize',fit);
let clock=0,cover=.5,tilt=0;
const step=dt=>{clock+=dt;U.uT.value=clock;const m=MODES[mode],k=1-Math.exp(-dt*.9),sp=calm?.45:1;
  den=lerp(den,m.den,k);fall=lerp(fall,m.fall,k);rate=lerp(rate,m.rate,k);wind=lerp(wind,m.wind*(1+.5*Math.sin(clock*.31)),k);gust*=Math.exp(-dt*1.3);S.fog.density=lerp(S.fog.density,m.fog,k);
  S.userData.erciyes.material.opacity=clamp(1.02-(S.fog.density-.030)*30,.3,1);
  fU.uDen.value=den;const o=fU.uOff.value;o.x+=(wind+gust)*dt*sp;o.y-=fall*dt*sp;
  cover=Math.min(1,cover+rate*dt*3);U.uCover.value=cover;for(const c of caps)c.scale.y=c.userData.h*(.25+cover*1.05)*c.userData.s;
  snowfall(dt);physics(dt);things(dt);signs(dt);live(dt);joke(dt);closing(dt);
  for(const b of balls)for(const i of b.items){const c=i.o.userData.cap;if(c)c.scale.y=Math.min(.34,c.scale.y+rate*dt*1.6)}
  for(let i=0;i<PN;i++)if(pl[i]>0){pl[i]-=dt*1.2;const q=i*3;pv[q+1]-=3.6*dt;const f=Math.exp(-dt*2);pv[q]=pv[q]*f+gust*dt;pv[q+2]*=f;pp[q]+=pv[q]*dt;pp[q+1]+=pv[q+1]*dt;pp[q+2]+=pv[q+2]*dt;if(pl[i]<=0)pp[q+1]=-50}
  S.userData.dust.attributes.position.needsUpdate=S.userData.dust.attributes.l.needsUpdate=true;
  for(const p of smoke){const t=p.userData.t=(p.userData.t+dt*.055)%1;p.position.set(-1.85+t*(1.1+wind*1.3)+Math.sin(t*9)*.12,3.95+t*2.6,-11.5);p.scale.setScalar(.35+t*1.9);p.material.opacity=.34*Math.sin(Math.min(1,t*5)*1.57)*(1-t)}
  lamp.intensity=lampOn*2.6*(1+.025*Math.sin(clock*7.3)*Math.sin(clock*3.1));
  if(crG){crG.gain.setTargetAtTime(snd?crT*.32:0,AC.currentTime,.03)}crT*=Math.exp(-dt*11);
  const s=calm?0:1;cam.position.set(Math.sin(clock*.11)*.16*s,2.62+Math.sin(clock*.17)*.05*s,7.0);cam.lookAt(look.set(0,1.32,-1.2));if(jolt>.01){jolt*=Math.exp(-dt*6);cam.rotateZ(Math.sin(clock*38)*.018*jolt);cam.rotateX(Math.sin(clock*31)*.012*jolt)}
};
let last=0,slow=0,nf=0,stop=false;
const loop=t=>{if(stop)return;requestAnimationFrame(loop);const raw=(t-last)/1000||.016;last=t;if(raw>.5||shut==2)return;step(clamp(raw,.004,.05));R.render(S,cam);
  if(++nf>40){slow=slow*.95+raw*.05;if(nf>110&&slow>1/38&&dpr>1){dpr=Math.max(1,dpr-.3);fit();nf=0;slow=0}}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
cv.addEventListener('webglcontextlost',e=>e.preventDefault());

fit();step(.016);cam.updateMatrixWorld();
let saved=null;try{saved=JSON.parse(localStorage.getItem('kar-v1'))}catch(e){}
if(saved&&saved.balls&&saved.balls.length){fillSnow(.17);try{load(saved);if(saved.v==1){invite();save()}}catch(e){fresh()}}else fresh();
for(let i=0;i<30;i++)step(.05);
requestAnimationFrame(loop);
setTimeout(()=>{if(!poked&&!drag)talk('Çamlara dokunsana, karları dökülsün.')},26000);
greet();
window.kar={signXY:()=>balls.filter(b=>b.sign).map(b=>{const v=b.sign.g.position.clone();v.y+=.2;v.project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]}),step,draw:()=>R.render(S,cam),halt:()=>{stop=true},balls:()=>balls,depth,trees,info:()=>R.info.render};
}
}
