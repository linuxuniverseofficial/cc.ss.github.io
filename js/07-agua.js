'use strict';
/* Coastal Chaos · js/07-agua.js — Água viva (fundo, ondas, cardumes).
   Script clássico (não é módulo): todos os js/NN-*.js dividem o mesmo escopo global e entram na ordem do index.html. */
/* ================= v70: água viva (fundo, ondas, cardumes) ================= */
const AQ={bedTex:null,waveTex:null,fish:null,schools:[]};
function aqBedTex(){if(AQ.bedTex)return AQ.bedTex;const N=256,c=cv(N,N),g=c.getContext('2d'),r=mulberry32(4242);g.fillStyle='#c9b48a';g.fillRect(0,0,N,N);
 for(let i=0;i<2600;i++){const v=r();g.fillStyle=v<.5?'rgba(150,128,90,.35)':'rgba(235,220,180,.35)';g.fillRect(r()*N,r()*N,1+r()*2,1+r()*2)}
 for(let i=0;i<9;i++){const x=r()*N,y=r()*N,R=4+r()*12;for(const[dx,dy] of [[0,0],[N,0],[0,N],[N,N],[-N,0],[0,-N]]){const gr=g.createRadialGradient(x+dx-R*.3,y+dy-R*.3,1,x+dx,y+dy,R);gr.addColorStop(0,'#9a9a98');gr.addColorStop(1,'#5e5e60');g.fillStyle=gr;g.beginPath();g.ellipse(x+dx,y+dy,R,R*(.6+r()*.3),r()*3,0,7);g.fill()}}
 for(let i=0;i<34;i++){const x=r()*N,y=r()*N,n=3+Math.floor(r()*4);g.strokeStyle=r()<.5?'#2f6a3a':'#4a8a40';g.lineWidth=1.5;for(let k=0;k<n;k++){g.beginPath();g.moveTo(x,y);let px=x,py=y;for(let s=0;s<6;s++){px+=(r()-.5)*4;py-=2+r()*2;g.lineTo(px,py)}g.stroke()}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return AQ.bedTex=t}
function aqWaveTex(){if(AQ.waveTex)return AQ.waveTex;const N=256,c=cv(N,N),g=c.getContext('2d'),r=mulberry32(99);g.clearRect(0,0,N,N);g.lineCap='round';
 for(let i=0;i<46;i++){const L=30+r()*90,y=4+r()*(N-8),x0=r()*(N-L),a=.10+r()*.22;g.strokeStyle=`rgba(255,255,255,${a})`;g.lineWidth=1+r()*1.6;g.beginPath();for(let k=0;k<=12;k++){const x=x0+k/12*L,yy=y+Math.sin(k/12*Math.PI*2+i)*2.5;k?g.lineTo(x,yy):g.moveTo(x,yy)}g.stroke()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return AQ.waveTex=t}
function aqMats(M,night){M.bed=new THREE.MeshStandardMaterial({map:aqBedTex(),vertexColors:true,roughness:1,metalness:0});
 const wt=aqWaveTex();M.wave=new THREE.MeshBasicMaterial({map:wt,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:night?.25:.42,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 aqWaveMask(M.wave);M.wave.visible=aqWaveOn();
 M.water.transparent=true;M.water.opacity=night?.82:.72;M.water.depthWrite=true;waterPatch(M.water,'river');causticPatch(M.bed,RY)}
/* v3 r24: ÁGUA NOVA (WTR). Mar e rios ganham, no próprio MeshStandardMaterial (onBeforeCompile, nenhum draw call novo):
   cristas num único sentido em coordenadas de mundo (no mar, em direção à praia) e ondas cruzadas ao redor de embarcações,
   reflexo do céu com Fresnel usando as MESMAS cores do skyMat (top/hor/sunDir/moonD: objetos de uniform compartilhados,
   então o reflexo acompanha dia, pôr do sol, noite e os outros mundos sem código na CPU), rastro de brilho do sol/lua
   e cáusticas (luz dançando) no fundo do rio e no raso do mar, multiplicando só a luz direta (respeita sombra e noite).
   Qualidade: perto das lanchas, BAIXO/MÉDIO/ALTO usam 2/4/7 ondas cruzadas. Na água livre, MÉDIO e ALTO detalham a crista no mesmo eixo.
   Ondas pequenas somem com a distância (sem chiado/moiré). Tempestade/chuva deixa o mar mais agitado (wK.x). */
const WTR_BOATS=4;
const WTR={boats:Array.from({length:WTR_BOATS},()=>new THREE.Vector4()),boatCount:{value:0},
 boatDistances:new Float64Array(WTR_BOATS),U:{wT:{value:0},wQ:{value:new THREE.Vector4(4,3,0,1)},wK:{value:new THREE.Vector4(1,0,0,0)}},k0:-1,k1:-1};
function waterQApply(){const q=S.waterQ;WTR.U.wQ.value.set(q===0?2:q===2?7:4,q===0?0:q===2?5:3,q===2?1:0,1);aqWaveVis()}
/* v4 r73 (José): as linhas brancas desenhadas por cima da água (aqWaveTex: M.wave dos rios/piscinas/canais e a camada do mar/Point Haze)
   aparecem perto das embarcações no BAIXO (S.waterQ 0). A água livre usa as cristas do shader em todos os presets.
   Só material.visible: o programa continua compilado no loading (renderer.compile ignora o visible do material), nada recompila na troca. */
function aqWaveOn(){return (S.waterQ|0)===0}
function aqWaveVis(){const on=aqWaveOn(),M=typeof city!=='undefined'&&city&&city.M;if(M&&M.wave)M.wave.visible=on;if(AQ.seaWaveMat)AQ.seaWaveMat.visible=on}
function waterTick(dt){const U=WTR.U;U.wT.value=simT;const st=typeof WX!=='undefined'?Math.max(WX.f||0,WX.stormAmt||0):0,k=1+st*1.2;if(Math.abs(k-WTR.k0)>.005){WTR.k0=k;U.wK.value.x=k}
 const inv=S.style==='inverted'?1:0;if(inv!==WTR.k1){WTR.k1=inv;U.wK.value.y=inv}}
// Seleciona as embarcações mais próximas da câmera para limitar o custo por pixel.
function waterBoatPatches(){
 const distances=WTR.boatDistances,boats=WTR.boats;
 distances.fill(80*80);
 const eye=camera.position;let count=0;
 /* v1 r80 (José): esteira em V atrás da lancha. z,w = velocidade normalizada (direção × força 0–1); parada = sem esteira */
 function add(x,z,vx,vz){
  const d=(x-eye.x)**2+(z-eye.z)**2;let i=WTR_BOATS-1;
  if(d>=distances[i])return;
  while(i>0&&d<distances[i-1]){distances[i]=distances[i-1];boats[i].copy(boats[i-1]);i--}
  const v=Math.hypot(vx,vz),f=Math.min(1,v/13)/(v||1);distances[i]=d;boats[i].set(x,z,vx*f,vz*f);count=Math.min(count+1,WTR_BOATS);
 }
 for(const boat of RIVER_BOATS.list){if(boat.alive&&boat.g.visible){const r=boat.g.rotation.y,v=(boat.v||0)*(boat.dir<0?1:1);add(boat.g.position.x,boat.g.position.z,Math.cos(r)*v,-Math.sin(r)*v)}}
 for(const boat of vehicles){if(!boat.alive)continue;if(boat.t.boat||boat.t.hover&&!(boat.airY>.3)&&(boat.wet!==undefined?boat.wet:inWater(boat.x,boat.z)))add(boat.x,boat.z,boat.vx||0,boat.vz||0)} /* v1 r81: Vortex (hover) deixa esteira quando está sobre a água */
 WTR.boatCount.value=count;
}
/* v1 r80 (José): rastro da lancha = V (ângulo de Kelvin ~19°) ATRÁS dela, com ondas que se afastam para os dois lados e somem
   com a distância (comprimento cresce com a velocidade). Antes: círculo de 9–22 m de ondas cruzadas em volta, igual parada ou andando. */
const WTR_LOCAL_BOATS=`
 uniform vec4 wBoats[${WTR_BOATS}];uniform int wBoatCount;
 float wBoatMask(vec2 p){return 0.; /* v1 r82: esteira agora é malha procedural (js/76-esteira.js); as linhas brancas não aparecem mais em volta */float m=0.;
  for(int i=0;i<${WTR_BOATS};i++){if(i>=wBoatCount)break;vec2 vv=wBoats[i].zw;float s=length(vv);if(s<.04)continue;vec2 h=vv/s,d=p-wBoats[i].xy;
   float bh=-dot(d,h),lat=abs(dot(d,vec2(-h.y,h.x))),Lm=10.+42.*s;if(bh<-2.5||bh>Lm)continue;
   float edge=.36*max(bh,0.)+1.3;m=max(m,(1.-smoothstep(edge-.4,edge+2.2,lat))*(1.-smoothstep(Lm*.45,Lm,bh))*smoothstep(-2.5,1.,bh)*min(1.,s*2.5));}
  return m;}
`;
// A mancha é amostrada em coordenadas do mundo e viaja mais devagar que a crista.
const WTR_PATCHES=`
float wHash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float wWind(vec2 world,float t,vec2 dir){
 vec2 p=(world-dir*(t*.55))*.069;
 p+=.56*sin(p.yx*1.37+vec2(.7,2.2));
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 float v=mix(mix(wHash(i),wHash(i+vec2(1.,0.)),u.x),
             mix(wHash(i+vec2(0.,1.)),wHash(i+1.),u.x),u.y);
 return smoothstep(.26,.64,v);
}`;
function aqWaveMask(mat){
 mat.onBeforeCompile=sh=>{
  wtrVert(sh);sh.uniforms.wBoats={value:WTR.boats};sh.uniforms.wBoatCount=WTR.boatCount;
  sh.fragmentShader='varying vec3 vWw;'+WTR_LOCAL_BOATS+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.a*=wBoatMask(vWw.xz);');
 };
 mat.userData.waterBoatOverlay=true;
 mat.customProgramCacheKey=()=>'wtr-boat-overlay';
}
const WTR_GLSL=`uniform float wT;uniform vec4 wQ,wK;uniform vec3 top,hor,sunDir;uniform float night,sunDim,csSun,synth;uniform vec4 moonD;uniform vec3 wSw;varying vec3 vWw;
 ${WTR_PATCHES}
 vec3 wvDirectional(vec2 p,float dist){
  vec2 dir=wSw.xy,across=vec2(-dir.y,dir.x);
  float lane=dot(p,across);
  float lengthWave=mix(11.,21.,wSw.z),k=6.2832/lengthWave;
  float phase=(dot(p,dir)-wT*2.65)*k+.44*sin(lane*.19)+.24*sin(lane*.077+1.2);
  float fade=1.-smoothstep(85.,250.,dist);
  float strength=wWind(p,wT,dir)*wK.x*fade;
  float ripple=.12*step(3.,wQ.x)*(1.-smoothstep(32.,105.,dist));
  return vec3(dir*(cos(phase)+ripple*cos(phase*3.+.6))*.14,
              (sin(phase)+ripple*.33*sin(phase*3.+.6))*.14/k)*strength;
 }
 vec3 wvCrossed(vec2 p,float dist){vec3 acc=vec3(0.);float L=11.,A=.085;
  for(int i=0;i<7;i++){if(float(i)>=wQ.x)break;float fi=float(i);float ang=fi*2.39996+.7;vec2 d=vec2(cos(ang),sin(ang));float k=6.2832/L;
   float fade=smoothstep(dist*.01,dist*.035,L);float ph=dot(d,p)*k-sqrt(9.8*k)*wT*.55+fi*1.93;float a=A*fade*wK.x/k;
   acc.xy+=d*k*a*cos(ph);acc.z+=a*sin(ph);L*=.63;A*=.93;}
  if(wSw.z>0.){vec2 d=normalize(wSw.xy);float k=6.2832/23.;float ph=dot(d,p)*k-sqrt(9.8*k)*wT*.5;float s=sin(ph+.35*sin(dot(p,vec2(-d.y,d.x))*.045));float a=.13*wSw.z*wK.x/k*smoothstep(dist*.004,dist*.014,23.);
   acc.xy+=d*k*a*cos(ph);acc.z+=a*s;}
  return acc;}
 /* v1 r55: sem wWind aqui (manchas em grade de ~14 m recortavam um quadrado na água cruzada = "rastro quadrado"); a forma é só o círculo em volta da lancha (wBoatMask) */`;
const WTR_CAUS=`uniform float wT;uniform vec4 wQ;uniform float wCy;varying vec3 vWw;
 float wCaus(vec2 uv){vec2 p=mod(uv*6.2832,6.2832)-250.;vec2 i=p;float c=1.,inten=.005;float n=max(wQ.y,1.);
  for(int k=0;k<5;k++){if(float(k)>=wQ.y)break;float t=wT*.32*(1.-(3.5/float(k+1)));i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));
   c+=1./length(vec2(p.x/(sin(i.x+t)/inten),p.y/(cos(i.y+t)/inten)));}
  c/=n;c=1.17-pow(c,1.4);return clamp(pow(abs(c),8.),0.,1.6);}`;
function wtrVert(sh){sh.vertexShader='varying vec3 vWw;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vWw=(modelMatrix*vec4(transformed,1.)).xyz;')}
// água (mar e rio): kind 'sea' ganha marulho em direção à praia (AQ.inl); dir = [x,z]
function waterPatch(mat,kind){const old=mat.onBeforeCompile,key=(mat.customProgramCacheKey&&mat.customProgramCacheKey())||'';const sw={value:new THREE.Vector3(kind==='river'&&city.flowX?1:0,kind==='river'&&city.flowX?0:1,0)};mat.userData.wSw=sw;
 mat.onBeforeCompile=sh=>{if(old)old.call(mat,sh);gzOffSh(sh);const K=skyMat.uniforms;Object.assign(sh.uniforms,WTR.U,{top:K.top,hor:K.hor,sunDir:K.sunDir,night:K.night,sunDim:K.sunDim,csSun:K.csSun,synth:K.synth,moonD:K.moonD,wSw:sw,wBoats:{value:WTR.boats},wBoatCount:WTR.boatCount});
  wtrVert(sh);const spec=sh.fragmentShader.includes('moonReflect')?'moonReflect':sh.fragmentShader.includes('celestialSpec')?'celestialSpec':'1.';
  sh.fragmentShader=WTR_LOCAL_BOATS+'\n'+WTR_GLSL+'\n'+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   float wDist=length(vWw-cameraPosition);vec3 wv=wvDirectional(vWw.xz,wDist);vec3 nW=normalize(vec3(-wv.x,1.,-wv.y));normal=normalize((viewMatrix*vec4(nW,0.)).xyz);`)
  .replace('#include <tonemapping_fragment>',`{vec3 outgoingLight=gl_FragColor.rgb;vec3 V=normalize(vWw-cameraPosition);vec3 Rv=reflect(V,nW);Rv.y=abs(Rv.y);float cT=clamp(dot(-V,nW),0.,1.);float fr=.02+.98*pow(1.-cT,5.);
    vec3 sk=mix(hor,top,pow(clamp(Rv.y,0.,1.),.55));float inv=wK.y;
    float rk=clamp(fr*mix(.45,.4,inv),0.,1.)*mix(1.,.75,night*(1.-synth));outgoingLight=mix(outgoingLight,sk*mix(.92,.75,inv),rk);
    vec3 sd=normalize(sunDir);float up=smoothstep(-.05,.07,sd.y)*sunDim*(1.-.85*csSun)*${spec};float gold=smoothstep(.02,.4,sd.y);
    vec3 sc=mix(mix(vec3(1.,.5,.22),vec3(1.,.95,.84),gold),vec3(1.,.36,.62),synth);float sdt=max(dot(Rv,sd),0.);
    outgoingLight+=sc*(pow(sdt,mix(380.,1400.,gold))*mix(7.,4.,gold)+pow(sdt,mix(14.,90.,gold))*mix(.45,.1,gold))*up*(1.-inv);
    vec3 md=normalize(moonD.xyz);float mu=smoothstep(-.04,.08,md.y)*night*(1.-synth)*${spec};float mdt=max(dot(Rv,md),0.);
    outgoingLight+=vec3(.78,.85,1.)*(pow(mdt,900.)*3.+pow(mdt,70.)*.16)*mu*(1.-inv);
    if(wQ.z>.5)outgoingLight+=vec3(.02,.1,.09)*clamp(wv.z*2.2,0.,1.)*(1.-night)*(1.-inv)*smoothstep(160.,30.,wDist);
    gl_FragColor=vec4(outgoingLight,clamp(mix(gl_FragColor.a*.92,1.,fr*.9),0.,1.));}
   #include <tonemapping_fragment>`)};
 mat.customProgramCacheKey=()=>key+'|wtr-'+kind;mat.needsUpdate=true;return mat}
// cáusticas no fundo (rio e raso do mar): só abaixo de wCy (nível da água) e somem com a profundidade
function causticPatch(mat,yTop){const old=mat.onBeforeCompile,key=(mat.customProgramCacheKey&&mat.customProgramCacheKey())||'';
 mat.onBeforeCompile=sh=>{if(old)old.call(mat,sh);Object.assign(sh.uniforms,{wT:WTR.U.wT,wQ:WTR.U.wQ,wCy:{value:yTop}});wtrVert(sh);
  sh.fragmentShader=WTR_CAUS+'\n'+sh.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   if(wQ.y>.5){float dp=wCy-vWw.y;float m=smoothstep(.05,.5,dp)*(1.-smoothstep(3.,9.,dp))*(1.-smoothstep(60.,140.,length(vWw-cameraPosition)));
    if(m>0.){float c=min(wCaus(vWw.xz/5.),1.1);reflectedLight.directDiffuse*=1.+c*.85*m;}}`)};
 mat.customProgramCacheKey=()=>key+'|caus';mat.needsUpdate=true;return mat}
/* v3 r25: EFEITOS LEVES DE SHADER (SHFX). Truques baratos "estilo PS2", todos no shader de materiais que já existem
   (nenhum draw call, textura ou render target novo; nada roda na CPU além de 2 uniforms por quadro em shfxTick).
   Cada efeito tem chave própria em Gráficos (S.fxWet/S.fxGlow/S.fxPaint) que só muda o uniform fxK (sem recompilar):
   fxK.x = reflexo falso no asfalto molhado (sol/lua/brilho da cidade, no shader do WET)
   fxK.y = brilho pintado de janelas e placas (halo pelo mipmap do emissiveMap) + núcleo quente/zumbido dos neons
   fxK.z = reflexo de dia nas janelas (v4 r6, winReflPatch; antes era a vegetação da r25, removida na r26)
   fxK.w = reflexo do céu na lataria (Fresnel com as cores do skyMat + linha do horizonte + brilho do sol; carLampInject)
   Para remover um efeito de vez: ver o registro de shaders em CONTEXT.md §2b. */
const SHFX={U:{fxK:{value:new THREE.Vector4(1,1,1,1)},fxT:{value:0},fxN:{value:0}}};
function shfxApply(){SHFX.U.fxK.value.set(S.fxWet!==false?1:0,S.fxGlow!==false?1:0,S.fxWin!==false?1:0,S.fxPaint!==false?1:0);if(typeof SURF!=='undefined')surfApply()}
function shfxTick(dt){const U=SHFX.U;U.fxT.value=simT;
 const n=city&&city.st&&city.st.night?1:(typeof DN!=='undefined'?DN.nightF||0:0);if(Math.abs(n-U.fxN.value)>.004)U.fxN.value=n}
// janelas e placas: halo "pintado" = o próprio emissiveMap lido em mipmaps borrados (2 leituras), somado à emissão.
// Só aparece quando a emissão está acesa (de dia emissiveIntensity=0 → halo 0).
function fxGlowPatch(mat,k){if(!mat||mat.userData.fxGlow)return mat;mat.userData.fxGlow=true;const old=mat.onBeforeCompile,key=(mat.customProgramCacheKey&&mat.customProgramCacheKey())||'';
 mat.onBeforeCompile=sh=>{if(old)old.call(mat,sh);sh.uniforms.fxK=SHFX.U.fxK;sh.uniforms.fxGk={value:k};
  sh.fragmentShader='uniform vec4 fxK;uniform float fxGk;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   #ifdef USE_EMISSIVEMAP
   if(fxK.y>.5){vec3 fxH=texture2D(emissiveMap,vUv,2.).rgb*.55+texture2D(emissiveMap,vUv,3.5).rgb*.45;float fxC=max(totalEmissiveRadiance.r,max(totalEmissiveRadiance.g,totalEmissiveRadiance.b));totalEmissiveRadiance+=emissive*fxH*fxGk*vec3(1.,.82,.6)*(1.-smoothstep(.15,.9,fxC));}
   #endif`)};
 mat.customProgramCacheKey=()=>key+'|fxGlow';mat.needsUpdate=true;return mat}
/* v4 r53: PERSONALIDADE DAS LUZES POR PRÉDIO (janelas acesas). O número do prédio vem da UV (bldWin, js/03: v = 8·id + …).
   Cada prédio sorteia um tom dominante (quente residencial, misto, LED branco, escritório fluorescente acendendo por andar, azulado),
   quantas janelas ficam acesas (30–100% das que a textura acende) e o brilho. Sem textura nem uniform novo; mesmo programa da parede.
   mode 0 = Sunset Shores/Point Haze, 1 = Synthwave (tons neon), 2 = Mundo Invertido (avermelhado, mais fraco). Prédio sem número (id 0, casas/marcos) = como antes.
   Remover: tirar bldLitPatch(M.wall,…) no generateCity e em farMaterial (js/12). */
const BLDLIT_GLSL=`#ifdef USE_EMISSIVEMAP
 {float bI=floor(vUv.y*.125);vec2 bC=floor(vUv*8.);
  float h1=fract(sin(bI*12.9898+3.1)*43758.5453),h2=fract(sin(bI*78.233+1.7)*43758.5453),h3=fract(sin(bI*39.425+.31)*43758.5453);
  float tg=step(.5,bI),bD=mix(.55,mix(.3,1.,h2),tg),off=tg*step(.62,h1)*step(h1,.86);
  float cH=fract(sin(dot(bC,vec2(12.9898,78.233)))*43758.5453),fH=fract(sin(bC.y*91.7+bI*7.31)*43758.5453);
  float keep=step(mix(cH,fH*.85+cH*.15,off),bD);
  vec3 te=totalEmissiveRadiance;float tl=max(te.r,max(te.g,te.b));vec3 tn=vec3(1.);float tm=0.;
  #if BLDLIT_MODE==1
   tn=h1<.3?vec3(1.,.42,.86):h1<.55?vec3(.42,.95,1.):h1<.8?vec3(.72,.55,1.):vec3(1.,.78,.5);tm=.45;
  #else
   if(h1<.32){tn=vec3(1.,.66,.3);tm=.85;}else if(h1<.45){tm=0.;}else if(h1<.62){tn=vec3(.88,.94,1.);tm=.7;}
   else if(h1<.86){tn=h3<.5?vec3(.62,1.,.84):vec3(.7,.9,1.);tm=.85;}else{tn=vec3(.5,.76,1.);tm=.8;}
   #if BLDLIT_MODE==2
    tn=mix(tn,vec3(1.,.45,.38),.45);tm=max(tm,.4);
   #endif
  #endif
  float br=mix(1.,mix(.62,1.05,h3),tg)*(BLDLIT_MODE==2?.8:1.);
  totalEmissiveRadiance=mix(te,tl*tn,tm*tg)*keep*br;}
 #endif
 #include <aomap_fragment>`;
function bldLitPatch(mat,mode){if(!mat||mat.userData.bldLit!=null)return mat;mode=mode|0;mat.userData.bldLit=mode;const old=mat.onBeforeCompile,key=(mat.customProgramCacheKey&&mat.customProgramCacheKey())||'';
 mat.onBeforeCompile=function(sh){if(old)old.call(this,sh);if(sh.fragmentShader.indexOf('#include <aomap_fragment>')<0){console.warn('bldLitPatch: sem aomap_fragment');return}
  sh.fragmentShader='#define BLDLIT_MODE '+mode+'\n'+sh.fragmentShader.replace('#include <aomap_fragment>',BLDLIT_GLSL)};
 mat.customProgramCacheKey=()=>key+'|bldLit'+mode;mat.needsUpdate=true;return mat}
/* v4 r57: TIPOS DE FACHADA (atlas de 8 faixas, windowTextures js/03). Faixa = tipo do prédio, lido do número na UV
   (floor(v/8) = id; tipo = (id−1) mod 6; id 0 = faixa 0, como antes). Troca as leituras da textura (map/emissiveMap: three, SURF,
   brilho pintado, reflexo) por fwTex (textureGrad com as derivadas da UV sem o fract → sem costura de mipmap a cada 8 andares)
   e ajusta o retângulo do vidro dos cômodos (wrRoom) por tipo. Aplicado por ÚLTIMO (depois de todos os remendos da parede).
   Remover: tirar facadeAtlasPatch no generateCity e no farMaterial; bldWin volta a sortear sem tipo. */
function fwRectGLSL(){const R=FW_PANES.map(P=>{if(!P)return null;let x0=32,y0=32,x1=0,y1=0;for(const[x,y,w,h] of P){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+w);y1=Math.max(y1,y+h)}return[x0/32,(32-y1)/32,x1/32,(32-y0)/32]});
 const f=v=>v.toFixed(5);let g='fwRect=wrRect;fwMull=wrMull;';for(let L=1;L<=5;L++){const r=R[L];g+=`if(abs(fwL-${L}.)<.5){fwRect=vec4(${r.map(f).join(',')});fwMull=${L===5?'.0625':'0.'};}`}return g}
function facadeAtlasPatch(mat){if(!mat||mat.userData.fwAtlas)return mat;mat.userData.fwAtlas=true;const old=mat.onBeforeCompile,key=(mat.customProgramCacheKey&&mat.customProgramCacheKey())||'';
 mat.onBeforeCompile=function(sh){if(old)old.call(this,sh);let F=sh.fragmentShader;if(F.indexOf('void main() {')<0){console.warn('facadeAtlasPatch: sem main');return}
  const wr=F.indexOf('uniform vec4 wK,wrRect;')>=0;
  const pre=`float fwL;${wr?'vec4 fwRect;float fwMull;':''}
vec2 fwUV(vec2 uv){return vec2(uv.x,(7.-fwL+fract(uv.y))*.125);}
/* v1 r22: leitura NÍTIDA do atlas (José: janela borrada/chapada). O atlas tem 32 px por janela (~11 cm por texel na fachada):
   de perto o filtro linear borrava moldura, caixilho e vidro. Agora a borda entre texels vira um degrau antisserrilhado de 1 pixel
   de tela (sharp bilinear); de longe (texel menor que o pixel) volta ao filtro normal com mipmap. */
vec2 fwCrisp(vec2 uv,vec2 duv){vec2 ts=vec2(256.,2048.),p=fwUV(uv)*ts,w=max(abs(duv)*ts,vec2(1e-4));vec2 f=fract(p)-.5;
 return (floor(p)+.5+clamp(f/w,-.5,.5))/ts;}
/* nitido so nas bordas: onde o texel vizinho e parecido (degrade do vidro, cortina) fica o filtro linear,
   senao o degrade de 32 px vira escada de blocos de perto */
vec4 fwTex(sampler2D t,vec2 uv){
 vec2 du=fwidth(uv)*vec2(1.,.125);
#if __VERSION__>=300
 vec2 gx=dFdx(uv)*vec2(1.,.125),gy=dFdy(uv)*vec2(1.,.125);
 vec4 a=textureGrad(t,fwUV(uv),gx,gy),b=textureGrad(t,fwCrisp(uv,du),gx,gy);
#else
 vec4 a=texture2D(t,fwUV(uv)),b=texture2D(t,fwCrisp(uv,du));
#endif
 vec4 d=abs(a-b);return mix(a,b,smoothstep(.025,.09,max(max(d.r,d.g),max(d.b,d.a))));
}
vec4 fwTexB(sampler2D t,vec2 uv,float b){
#if __VERSION__>=300
 float k=exp2(b);return textureGrad(t,fwUV(uv),dFdx(uv)*vec2(1.,.125)*k,dFdy(uv)*vec2(1.,.125)*k);
#else
 return texture2D(t,fwUV(uv),b);
#endif
}
`;
  F=F.replace('#include <map_fragment>',THREE.ShaderChunk.map_fragment).replace('#include <emissivemap_fragment>',THREE.ShaderChunk.emissivemap_fragment); /* os #include só são expandidos depois do onBeforeCompile */
  F=F.split('vMapUv').join('vUv').split('vEmissiveMapUv').join('vUv'); /* migração r151: os chunks novos usam um UV por mapa; aqui volta a vUv e a camada js/00-three-compat liga vUv ao vMapUv */
  F=F.split('texture2D( map, vUv )').join('fwTex( map, vUv )').split('texture2D( emissiveMap, vUv )').join('fwTex( emissiveMap, vUv )')
   .split('texture2D(map,vUv)').join('fwTex(map,vUv)').split('texture2D(sfPbM,vUv)').join('fwTex(sfPbM,vUv)').split('texture2D(emissiveMap,vUv,2.)').join('fwTexB(emissiveMap,vUv,2.)').split('texture2D(emissiveMap,vUv,3.5)').join('fwTexB(emissiveMap,vUv,3.5)');
  if(wr)F=F.split('wrRect.').join('fwRect.').split('if(wrMull>0.)wrIn*=smoothstep(wrMull,wrMull+').join('if(fwMull>0.)wrIn*=smoothstep(fwMull,fwMull+');
  F=F.replace('void main() {',pre+'void main() {\n {float fwI=floor(vUv.y*.125);fwL=fwI<.5?0.:mod(fwI-1.,6.);'+(wr?fwRectGLSL():'')+'}');
  sh.fragmentShader=F};
 mat.customProgramCacheKey=()=>key+'|fwAtlas';mat.needsUpdate=true;return mat}
/* v4 r6: REFLEXO DE DIA NAS JANELAS (SHFX fxK.z). Mesma lógica do reflexo da água/lataria: Fresnel com as cores do skyMat
   (top/hor/sunDir/night: uniforms compartilhados, acompanha dia, pôr do sol, noite e os outros mundos sem CPU) + silhueta de
   prédios "do outro lado da rua" (altura sorteada por azimute do raio refletido: anda com a câmera, dá a paralaxe de reflexo)
   + brilho do sol. Só no vidro: o vidro do windowTextures é o único texel azulado (b>r) e escuro do map; janela acesa à noite
   (emissão) fica sem reflexo. Nenhum draw call/textura novo: 1 leitura de textura a mais só nos pixels de parede.
   v4 r8: CÔMODO POR TRÁS DO VIDRO (interior mapping). Cada célula da textura de janelas (1/8 do map = ~3,5 m × 3,2 m na
   fachada, ver MB.box: u=len/28, v=y/25.6) vira uma sala-caixa de profundidade sorteada; o raio da câmera entra pelo vidro e
   bate no fundo, nas laterais, no piso ou no teto (paralaxe de verdade, sem geometria). Cor da parede/piso/móveis sorteada por
   célula. De frente vê o cômodo; de lado o Fresnel deixa o reflexo mandar. De dia a sala é escura (luz de fora); à noite só a
   janela acesa (emissão) mostra a sala iluminada pela cor da luz. Some a 90–160 m. Mesma chave (fxK.z).
   v4 r9 (José): só ~30% das janelas têm cômodo (sorteio por célula, wrHs(id+11.3)<.3) e paralaxe suave: o desvio lateral do raio
   é multiplicado por .38*cos(ângulo) → deslocamento máximo de ~.38 da profundidade (passando longe quase não mexe; de frente mexe mais).
   night = layout da textura noturna (Synthwave): janela menor e sem o caixilho do meio.
   Remover de vez: tirar winReflPatch(M.wall,night) no generateCity (ver CONTEXT §2b). */
const WINR={pct:{value:.3}}; /* fração de janelas com cômodo (v4 r9: .3); no console WINR.pct.value=1 mostra em todas (teste) */
const WINDOW_REFLECTION_GLSL=`if(wrG>.01){vec3 wrR=reflect(wrV,wrN);float wrCs=clamp(dot(-wrV,wrN),0.,1.);
     float wrF=.1+.7*pow(1.-wrCs,3.);float u=wrR.y;
     vec3 wrS=u>0.?mix(hor,top,pow(u,.55)):mix(hor*.7,hor*.24+vec3(.04),smoothstep(0.,.4,-u));
     float az=atan(wrR.z,wrR.x)*9.;float wrH=fract(sin(floor(az)*12.989+floor(vWrW.x/48.)*3.7+floor(vWrW.z/48.)*7.3)*43758.55);
     float wrB=step(u,.04+wrH*wrH*.32)*step(-.02,u)*step(.25,wrH);wrS=mix(wrS,hor*mix(.42,.3,wrH)+top*.06,wrB*.85);
     vec3 wrSd=normalize(sunDir);float wrSn=pow(max(dot(wrR,wrSd),0.),220.)*2.4*smoothstep(-.03,.08,wrSd.y)*sunDim*(1.-.85*csSun)*(1.-night)*(1.-wK.y)*(1.-wrB);
     float wrK=wrF*wrG*mix(1.,mix(.3,.6,synth),night)*(1.-smoothstep(260.,420.,wrDist)*.5);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,wrS*mix(1.,.75,night),clamp(wrK,0.,.85))+vec3(1.,.93,.8)*wrSn*wrG;}`;
function winReflPatch(mat,night){if(!mat||mat.userData.winRefl)return mat;mat.userData.winRefl=true;const old=mat.onBeforeCompile,key=(mat.customProgramCacheKey&&mat.customProgramCacheKey())||'';
 const rect=night?new THREE.Vector4(8/32,11/32,24/32,23/32):new THREE.Vector4(5/32,7/32,27/32,25/32),mull=night?0:1/32;
 mat.onBeforeCompile=(sh,r)=>{if(old)old.call(mat,sh,r);const K=skyMat.uniforms;Object.assign(sh.uniforms,{fxK:SHFX.U.fxK,top:K.top,hor:K.hor,sunDir:K.sunDir,night:K.night,sunDim:K.sunDim,csSun:K.csSun,synth:K.synth,wK:WTR.U.wK,wrRect:{value:rect},wrMull:{value:mull},wrTm:SHFX.U.fxT,wrPct:WINR.pct,wrInv:{value:S.style==='inverted'?1:0}});
  sh.vertexShader='attribute float streetWindow;varying float vWrStreet;varying vec3 vWrW;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vWrStreet=streetWindow;vWrW=(modelMatrix*vec4(transformed,1.)).xyz;');
  const dec=(sh.fragmentShader.includes('uniform vec4 fxK;')?'':'uniform vec4 fxK;')+`uniform vec3 top,hor,sunDir;uniform float night,sunDim,csSun,synth,wrMull,wrTm,wrPct,wrInv;uniform vec4 wK,wrRect;varying float vWrStreet;varying vec3 vWrW;
 float wrHs(vec3 p){return fract(sin(dot(p,vec3(12.989,78.233,37.719)))*43758.55);}
 float wrBox(vec3 p,vec3 iv,vec3 b0,vec3 b1,out float f){vec3 t0=(b0-p)*iv,t1=(b1-p)*iv;vec3 tn=min(t0,t1),tf=max(t0,t1);
  float a=max(max(tn.x,tn.y),tn.z),b=min(min(tf.x,tf.y),tf.z);f=a==tn.y?1.:a==tn.z?.88:.72;return b>max(a,0.)?a:1e5;}
 /* v4 r10: cenários sorteados por janela (k): 0 sala (sofá+quadro), 1 quarto (cama+cabeceira), 2 sala com TV (tela acende à
    noite e ilumina a sala), 3 sala com abajur (luz quente no canto), 4 corredor (fundo longo, portas nas laterais, luzes no teto).
    Móveis = caixas com interseção analítica (wrBox), sem laço nem textura. */
 vec3 wrRoom0(vec2 c,vec3 d,vec3 id,vec3 lamp,float amb){
  float Wc=3.5,Hc=3.2,h0=wrHs(id),h1=wrHs(id+3.1),h2=wrHs(id+7.7),k=floor(wrHs(id+5.9)*5.);
  float D=k>3.5?9.+h0*5.:3.+h0*3.;
  vec3 p=vec3(c.x*Wc,c.y*Hc,0.);d.xy=sign(d.xy)*max(abs(d.xy),vec2(1e-4));vec3 iv=1./d;
  float tx=((d.x>0.?Wc:0.)-p.x)*iv.x,ty=((d.y>0.?Hc:0.)-p.y)*iv.y,tz=D*iv.z;float t=min(tz,min(tx,ty));vec3 q=p+d*t;
  vec3 wc=h1<.25?vec3(.78,.74,.66):h1<.5?vec3(.62,.7,.74):h1<.75?vec3(.8,.66,.56):vec3(.7,.72,.62);
  /* v4 r13: Synthwave = paredes em tons neon (roxo, ciano, rosa, azul); Mundo Invertido = cômodo abandonado (cinza mofado, puxado para o vermelho) */
  if(synth>.5)wc=h1<.25?vec3(.55,.36,.78):h1<.5?vec3(.3,.62,.72):h1<.75?vec3(.78,.4,.62):vec3(.4,.42,.8);
  if(wrInv>.5)wc=mix(vec3(dot(wc,vec3(.3,.59,.11))),vec3(.5,.36,.36),.45)*(.7+.3*h2);
  vec3 col;float sh;
  if(t==tz){col=wc;sh=.9;
   if(k<.5&&q.y>1.35&&q.y<2.05&&abs(q.x-Wc*(.3+h0*.4))<.42)col=vec3(.2+h2*.5,.25,.3+h1*.3)*.8;
   else if(k>.5&&k<1.5&&q.y<1.15&&abs(q.x-Wc*.5)<.9)col=vec3(.3,.2,.13);}
  else if(t==ty){if(d.y<0.){col=h0<.5?vec3(.46,.33,.21):vec3(.42,.42,.44);col*=.92+.08*step(.5,fract(q.z*1.6));sh=.7;}
   else{col=vec3(.86,.84,.8);sh=1.;vec2 lc=k>3.5?vec2(Wc*.5,(floor(q.z/2.6)+.5)*2.6):vec2(Wc*.5,D*.5);col+=lamp*1.6*(1.-smoothstep(.12,.3,length(q.xz-lc)));}}
  else{col=wc*.92;sh=.78;
   if(k>3.5){float dz=fract(q.z/2.6+h2);if(q.y<2.1&&dz>.25&&dz<.6&&q.z>1.)col=vec3(.36,.25,.16)*(1.+.1*step(.56,dz));}
   else if(h2>.4&&q.z>D-1.6&&q.y<1.)col=vec3(.34,.25,.17);}
  float bf,tb;vec3 bc=vec3(0.);float glow=0.;vec3 gcol=vec3(0.);
  if(k<.5){tb=wrBox(p,iv,vec3(Wc*.5-1.1,0.,D-.85),vec3(Wc*.5+1.1,.95,D),bf);bc=h2<.5?vec3(.32,.22,.18):vec3(.25,.3,.42);}
  else if(k<1.5){float bx=Wc*(.38+h0*.24);tb=wrBox(p,iv,vec3(bx-.8,0.,D-2.),vec3(bx+.8,.75,D),bf);vec3 qb=p+d*tb;
   bc=mix(vec3(.55,.3,.3),vec3(.3,.38,.6),h2);if(bf>.99&&qb.z>D-.55)bc=vec3(.88,.86,.82);}
  else if(k<2.5){float bx=Wc*(.35+h0*.3);float f2;tb=wrBox(p,iv,vec3(bx-.8,0.,D-.45),vec3(bx+.8,.6,D),bf);bc=vec3(.28,.2,.14);
   float tt=wrBox(p,iv,vec3(bx-.62,.62,D-.12),vec3(bx+.62,1.32,D),f2);
   if(tt<tb){tb=tt;bf=f2;vec3 qt=p+d*tt;bc=vec3(.04);if(qt.z<D-.11&&abs(qt.x-bx)<.56&&qt.y>.67&&qt.y<1.27)bc=vec3(.04,.05,.07);}
   float fl=.75+.25*sin(wrTm*7.+h1*30.)*sin(wrTm*2.3+h2*9.);gcol=vec3(.45,.6,1.)*fl*(1.-wrInv)*max(step(.04,max(lamp.r,lamp.g)),step(.5,night)*step(h1,.65));
   if(tt<1e4&&tb==tt){vec3 qt=p+d*tt;if(qt.z<D-.11&&abs(qt.x-bx)<.56&&qt.y>.67&&qt.y<1.27){bc=vec3(.06,.08,.1)+gcol*1.4;bf=1.;}}
   glow=.5;}
  else if(k<3.5){float lx=h0<.5?.55:Wc-.55;float f2;tb=wrBox(p,iv,vec3(lx-.04,0.,D-.6),vec3(lx+.04,1.4,D-.52),bf);bc=vec3(.2);
   float ts=wrBox(p,iv,vec3(lx-.24,1.35,D-.8),vec3(lx+.24,1.72,D-.32),f2);if(ts<tb){tb=ts;bf=1.;bc=vec3(.95,.82,.55)*(.6+1.6*step(.04,max(lamp.r,lamp.g)));}
   gcol=vec3(1.,.72,.38)*step(.04,max(lamp.r,lamp.g));glow=1.;
   if(t>tb||tb>1e4){vec3 lp=vec3(lx,1.55,D-.56);col+=gcol*.9*(1.-smoothstep(.2,1.6,length(q-lp)));}}
  else tb=1e5;
  float qz=q.z;if(tb<t){col=bc;sh=bf;qz=(p+d*tb).z;}
  float fall=1.-.55*clamp(qz/D,0.,1.);
  vec3 L=lamp*1.5*mix(1.,.75,clamp(qz/D,0.,1.))+vec3(amb)*fall*mix(vec3(1.),hor*1.3,.25)+gcol*glow*.35;
  return col*sh*L;}
 /* v1 r25 (José): borda interna e cortinas sorteadas para o cômodo não ficar tão exposto.
    Borda = batente de ~9 cm em volta do vidro + peitoril mais largo embaixo, com sombra para dentro.
    Cortina (sorteio wrHs(id+19.7)): <.3 nada; <.72 duas folhas de pano nas laterais (largura sorteada, pregas em seno);
    resto = persiana descida de cima (ripas). Ficam 12 cm atrás do vidro (paralaxe pequena) e a luz da sala atravessa. */
 vec3 wrRoom(vec2 c,vec3 d,vec3 id,vec3 lamp,float amb){
  float Wc=3.5,Hc=3.2,hc=wrHs(id+19.7),hw=wrHs(id+23.3),hk=wrHs(id+29.1);
  vec2 pc=c+d.xy*(.12/max(d.z,.05))/vec2(Wc,Hc);
  vec3 fab=hk<.25?vec3(.78,.72,.6):hk<.5?vec3(.55,.18,.16):hk<.75?vec3(.3,.38,.5):vec3(.86,.84,.8);
  if(synth>.5)fab=hk<.33?vec3(.6,.2,.6):hk<.66?vec3(.18,.45,.6):vec3(.75,.3,.5);
  if(wrInv>.5)fab=mix(vec3(dot(fab,vec3(.3,.59,.11))),vec3(.45,.3,.3),.5)*.7;
  vec3 Lc=lamp*1.15+vec3(amb)*mix(vec3(1.),hor*1.3,.25);
  vec3 col;float cov=0.;vec3 cc=vec3(0.);
  if(hc>.3&&hc<.72){float w=.12+hw*.26;float e=min(pc.x,1.-pc.x);
   if(e<w&&pc.y>0.&&pc.y<1.){float pr=.82+.18*sin((pc.x*Wc)*26.+hk*6.);cc=fab*pr*Lc*(1.+.35*step(.04,max(lamp.r,lamp.g)));
    cov=1.-smoothstep(w-.015,w,e);if(wrInv>.5)cov*=step(.28,wrHs(vec3(floor(pc*vec2(14.,9.)),id.z)));}}
  else if(hc>=.72){float hb=.18+hw*.5;if(pc.y>1.-hb){float sl=.75+.25*smoothstep(.0,.35,fract(pc.y*Hc*9.));
    cc=mix(fab,vec3(.85,.84,.8),.5)*sl*Lc*(1.+.25*step(.04,max(lamp.r,lamp.g)));cov=smoothstep(1.-hb,1.-hb+.012,pc.y);}}
  col=cov>.99?cc:mix(wrRoom0(c,d,id,lamp,amb),cc,cov);
  float bx=.09/Wc,by=.09/Hc,bs=.16/Hc,ex=min(c.x,1.-c.x),ey=min(c.y,1.-c.y);
  float fr=max(1.-smoothstep(bx*.85,bx,ex),max(1.-smoothstep(bs*.85,bs,c.y),1.-smoothstep(by*.85,by,1.-c.y)));
  vec3 fc=(hw<.5?vec3(.86,.85,.82):vec3(.28,.28,.3))*(.35+.65*clamp(amb*1.6+dot(lamp,vec3(.33)),0.,1.));
  float sh2=1.-.35*(1.-smoothstep(0.,bx*2.2,min(ex,1.-c.y)));
  return mix(col*sh2,fc,fr);}
`;
  sh.fragmentShader=dec+sh.fragmentShader.replace('#include <tonemapping_fragment>',`#ifdef USE_MAP
   if(fxK.z>.5){vec3 wrT=texture2D(map,vUv).rgb;float wrG=smoothstep(.015,.06,wrT.b-wrT.r)*(1.-smoothstep(.5,.62,wrT.b));
    vec3 wrN=normalize(inverseTransformDirection(normal,viewMatrix));float wrVt=1.-smoothstep(.3,.5,abs(wrN.y));wrG*=wrVt;
    float wrL=max(totalEmissiveRadiance.r,max(totalEmissiveRadiance.g,totalEmissiveRadiance.b));float wrDist=length(vWrW-cameraPosition);
    vec3 wrV=normalize(vWrW-cameraPosition);if(dot(wrN,wrV)>0.)wrN=-wrN;
    vec2 wrC=fract(vUv*8.);vec2 wrA=(wrC-wrRect.xy)/(wrRect.zw-wrRect.xy);vec2 wrE=fwidth(wrC)*1.5/(wrRect.zw-wrRect.xy);
    float wrIn=smoothstep(0.,wrE.x,wrA.x)*smoothstep(0.,wrE.x,1.-wrA.x)*smoothstep(0.,wrE.y,wrA.y)*smoothstep(0.,wrE.y,1.-wrA.y);
    if(wrMull>0.)wrIn*=smoothstep(wrMull,wrMull+fwidth(wrC.x)*1.5,abs(wrC.x-.5));
    if(vWrStreet>.5){vec3 wrId=vec3(floor(vUv*8.),floor(dot(wrN,vWrW)*.37));float wrI=max(wrG,step(.04,wrL)*wrVt)*wrIn*(1.-smoothstep(90.,160.,wrDist))*step(wrHs(wrId+11.3),wrPct)*smoothstep(.42,.72,dot(-wrV,wrN)); /* v1 r25: some a partir de ~45° (zero a ~65°). v4 r60: limite de ângulo: some a partir de ~60° da frente (zero a ~77°) */
    if(wrI>.01){vec3 wrUp=vec3(0.,1.,0.);vec3 wrTg=normalize(cross(wrUp,-wrN));vec3 wrD=vec3(dot(wrV,wrTg),wrV.y,max(dot(wrV,-wrN),.02));wrD.xy*=.24*wrD.z*mix(.3,1.,smoothstep(4.,28.,wrDist))*mix(1.,.45,smoothstep(30.,110.,wrDist));wrD.xy=clamp(wrD.xy,-.14*wrD.z,.14*wrD.z); /* v1 r25 (José): mais fechado; de longe desloca bem menos */ /* v4 r60: inclinação máxima do raio (paredes do cômodo não esticam na diagonal) */ /* v4 r10: de perto desloca ainda menos */
     vec3 wrLamp=totalEmissiveRadiance*step(.04,wrL)*mix(1.,.5,synth);float wrAmb=mix(mix(.55,.025,night)*(.4+.6*sunDim),.1,wrInv); /* v4 r13: no Synthwave a janela acesa (1,25 + bloom forte) estourava em branco; no Invertido não há luz elétrica: TV desligada e só a penumbra vermelha de fora */
     gl_FragColor.rgb=mix(gl_FragColor.rgb,wrRoom(wrA,wrD,wrId,wrLamp,wrAmb),wrI);}}
    wrG*=1.-smoothstep(.04,.3,wrL);
    ${WINDOW_REFLECTION_GLSL}}
   #endif
   #include <tonemapping_fragment>`)};
 mat.customProgramCacheKey=()=>key+'|winRefl6';mat.needsUpdate=true;return mat}
// neon (MeshBasic): núcleo mais branco no tubo, zumbido sutil e, à noite, brilho acima de 1 (o bloom pega quando ligado).
/* v4 r13: steady=true (M.neonSt) = mesmo núcleo quente, sem zumbido nem falha (letreiros fixos: cruz e faixa do hospital) */
function fxNeonPatch(mat,steady){if(!mat||mat.userData.fxNeon||!mat.isMeshBasicMaterial)return mat;mat.userData.fxNeon=true;const old=mat.onBeforeCompile,key=(mat.customProgramCacheKey&&mat.customProgramCacheKey())||'';
 mat.onBeforeCompile=sh=>{if(old)old.call(mat,sh);sh.uniforms.fxK=SHFX.U.fxK;sh.uniforms.fxT=SHFX.U.fxT;sh.uniforms.fxNk=SHFX.U.fxN;
  sh.vertexShader='varying vec3 fxNw;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n fxNw=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader='uniform vec4 fxK;uniform float fxT,fxNk;varying vec3 fxNw;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(fxK.y>.5){vec3 nc=diffuseColor.rgb;float nl=max(nc.r,max(nc.g,nc.b));float hs=fract(sin(dot(floor(fxNw.xz/12.),vec2(12.99,78.23)))*43758.55);
    float hum=.95+.05*sin(fxT*(23.+hs*17.)+hs*40.);float fl=1.-.55*step(.93,hs)*step(.82,fract(sin(floor(fxT*9.+hs*50.)*1.7)*913.3));${steady?'hum=1.;fl=1.;':''}
    diffuseColor.rgb=mix(nc,vec3(nl),.22*nl)*(1.+.35*fxNk*nl)*hum*fl;}`)};
 mat.customProgramCacheKey=()=>key+'|fxNeon'+(steady?'St':'');mat.needsUpdate=true;return mat}
/* v3 r33: TEXTURAS DE SUPERFÍCIE (SURF). Mesma técnica da água/nuvens: tudo no shader dos materiais que já existem
   (onBeforeCompile), ruído pela posição do mundo (nada se repete, nenhuma textura/geometria/draw call novo, então
   não existe camada nova que possa dar z-fight). Cada superfície ganha camadas de ruído sobrepostas DENTRO do shader:
   areia  = manchas largas + marcas de vento (relevo pela normal) + poros escuros com borda clara + grãos e conchinhas;
   asfalto = manchas largas + remendos + trincas finas + granulado (pedrinhas claras/escuras) + grão miúdo;
   prédios = pelo tom da parede: tijolo (paredes avermelhadas), reboco (bege) ou concreto (cinza: juntas de fôrma e furos).
   Só na parede lisa (a moldura e o vidro das janelas ficam como estavam). Detalhe fino some sozinho com a distância
   (pegada do pixel por fwidth = sem chiado/moiré) e tudo corta a 170 m. Chave: Gráficos › Texturas de areia, asfalto e
   prédios (S.fxSurf → uniform sfOn, sem recompilar). Remover de vez: tirar as chamadas surfPatch(...) (ver CONTEXT §2b). */
/* v1 r172: sfGl = quanto do brilho especular da luz direcional (sol/lua) sobra no asfalto e nas faixas (wetGlareTick, js/14). Com chuva o asfalto fica liso (rugosidade .33) e o
   sol/lua baixo virava uma coluna branca no meio da rua; sob nuvem de chuva a luz direta vem difusa, então só o especular dela cai (o difuso e os postes não mudam). */
const SURF={U:{sfGl:{value:1},sfOn:{value:1},sfSeed:{value:0},sfSt:{value:null},sfStK:{value:new THREE.Vector4(76,1,8,0)},sfPaint:{value:new THREE.Vector3(.886,.71,.227)},sfPaintW:{value:new THREE.Vector3(.92,.91,.875)},sfAge:{value:new THREE.Vector3(.86,.85,.8)}}};
const SURF_GLSL=`uniform float sfOn;uniform float sfSeed;uniform sampler2D sfSt;uniform vec4 sfStK;uniform vec3 sfPaint;uniform vec3 sfPaintW;uniform vec3 sfAge;varying vec3 sfW;varying vec3 sfN;
float sfH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sfV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sfH(i),sfH(i+vec2(1.,0.)),f.x),mix(sfH(i+vec2(0.,1.)),sfH(i+vec2(1.,1.)),f.x),f.y);}
float sfAA(float px,float fq){return 1.-smoothstep(.3,.9,px*fq);}
float sfDot(vec2 p,float fq,float th,float r){vec2 c=floor(p*fq),f=fract(p*fq)-.5;float h=sfH(c+11.3);if(h<th)return 0.;vec2 o=(vec2(sfH(c+3.7),sfH(c+8.1))-.5)*.5;return 1.-smoothstep(r*.55,r,length(f-o));}
vec3 sfAsph(vec2 p,float px){float big=sfV(p*.045)*.6+sfV(p*.13+3.1)*.4;float t=mix(.966,1.034,big); /* v3 r51: manchas a 40% (era mix(.9,1.07)) */
 /* v3 r51: remendos cinzentos — retângulo por célula de 9 m sorteada (24%), lado 45–85% da célula ≈ 10% da área; cinza mais claro com ruído próprio e junta escura */
 vec2 c=floor(p/9.),f=fract(p/9.);if(sfH(c+17.)>.76){vec2 lo=vec2(sfH(c+3.),sfH(c+5.))*(1.-(.45+vec2(sfH(c+7.),sfH(c+9.))*.4)),hi=lo+.45+vec2(sfH(c+7.),sfH(c+9.))*.4;
  float e=.004*(sfV(p*2.3)-.5);vec2 dl=f-lo-e,dh=hi-f+e;float dd=min(min(dl.x,dl.y),min(dh.x,dh.y))*9.;
  if(dd>0.){float g=1.16+(sfV(p*1.1+c)-.5)*.14+(sfV(p*4.+7.)-.5)*.08*sfAA(px,4.)+(sfH(floor(p*20.))-.5)*.08*sfAA(px,20.);
   float seam=1.-smoothstep(.03,.09+px,dd);t*=mix(g,.72,seam*sfAA(px,2.));}}
 float cz=smoothstep(.55,.75,sfV(p*.07+9.));if(cz>0.){float n=sfV(p*.42)*.7+sfV(p*1.3)*.3;float w=.012+px*.6;t*=1.-cz*.13*(1.-smoothstep(0.,w,abs(n-.5)))*sfAA(px,.8);}
 float a1=sfAA(px,9.),a2=sfAA(px,3.),a3=sfAA(px,26.);
 if(a1>0.){float lt=sfDot(p,9.,.55,.32),dk=sfDot(p+.37,11.,.6,.3);t*=1.+a1*(lt*.15-dk*.13);}
 t*=1.+a2*(sfV(p*3.)-.5)*.04;if(a3>0.)t*=1.+a3*(sfH(floor(p*26.))-.5)*.09;
 return vec3(t);}
vec3 sfSand(vec2 p,float px){float t=mix(.9,1.07,sfV(p*.06)*.6+sfV(p*.19+5.)*.4);
 float a1=sfAA(px,7.),a4=sfAA(px,16.),a2=sfAA(px,30.),a3=sfAA(px,2.5);float dens=smoothstep(.25,.8,sfV(p*.45+8.));
 if(a1>0.){float pit=sfDot(p,7.,.55,.2)*dens;float rim=max(sfDot(p+vec2(.01,.014),7.,.55,.25)*dens-pit,0.);t*=1.-a1*(pit*.18-rim*.07);
  t=mix(t,1.16,a3*sfDot(p,1.6,.93,.14)*.6);}
 if(a4>0.)t*=1.-a4*sfDot(p+.21,16.,.6,.28)*(1.-dens*.5)*.1;
 if(a2>0.)t*=1.+a2*(sfH(floor(p*30.))-.5)*.14;
 t*=1.+a3*(sfV(p*2.5+1.7)-.5)*.08;
 return vec3(t,t,t*mix(1.,.97,step(1.,t)));}
/* v3 r36 · STREET: tampas de bueiro (cruzamentos) e bocas-de-lobo (meio-fio). Quem tem o quê vem da textura sfSt (1 texel por nó da grade de ruas, feita em JS pela seed):
   R = tampa (0 nenhuma; 1+q = deslocamento q), G = bocas na rua horizontal a leste do nó (4 bits lado norte + 4 bits lado sul), B = idem na rua vertical ao sul (oeste/leste). */
vec3 sfStreet(vec2 p,float px){vec3 m=vec3(1.);if(sfStK.w<.5)return m;float Pp=sfStK.x,n=sfStK.y,o=sfStK.z,aa=max(px,.01);
 vec2 nd=floor(p/Pp+.5);
 if(nd.x>=0.&&nd.y>=0.&&nd.x<n&&nd.y<n){float r=floor(texture2D(sfSt,(nd+.5)/n).r*255.+.5);
  if(r>0.){float q=r-1.;vec2 l=p-nd*Pp-vec2(mod(q,4.)-1.5,floor(q/4.)-1.5)*1.7;float rr=length(l);float cov=1.-smoothstep(.62-aa,.62+aa,rr);
   if(cov>0.){float g=.6+.16*(sfH(floor(l*38.)+3.)-.5)*sfAA(px,38.)+.06*(sfV(l*9.)-.5);
    float groove=smoothstep(.5-aa,.5,rr)*(1.-smoothstep(.555,.555+aa,rr));float rim=smoothstep(.555,.58,rr);
    float grid=sfAA(px,7.)*max(step(.8,fract(l.x*7.)),step(.8,fract(l.y*7.)))*step(rr,.47);
    float t=g*(1.-groove*.5)+rim*.08+grid*.1;m=mix(m,vec3(t*.96,t*.96,t),cov);}}}
 for(int ax=0;ax<2;ax++){float cu=ax==0?p.y:p.x,al=ax==0?p.x:p.y,k=floor(cu/Pp+.5),v=cu-k*Pp,av=abs(v);
  if(av>3.34&&av<o+.05){float j=floor(al/Pp),sl=al-j*Pp;if(sl>o&&sl<Pp-o){vec2 ni=ax==0?vec2(j,k):vec2(k,j);
   if(ni.x>=0.&&ni.y>=0.&&ni.x<n&&ni.y<n){vec4 d=texture2D(sfSt,(ni+.5)/n);float c=floor((ax==0?d.g:d.b)*255.+.5);float f=v<0.?mod(c,16.):floor(c/16.);
    float na=floor(d.a*255.+.5),oc=(ax==0?mod(na,2.):mod(floor(na/2.),2.))>.5?3.9:o; /* v4 r3: rua estreita (não-avenida) tem o meio-fio a 3,9 m */
    if(f>0.&&av>oc-.56&&av<oc+.05){float s0=o+4.+(f-1.)/14.*(Pp-2.*o-8.),ds=abs(sl-s0);if(ds<.6){float cov=(1.-smoothstep(.5-aa,.5+aa,ds))*(1.-smoothstep(.46-aa,.46+aa,oc-av));
     float bars=sfAA(px,9.)*step(.5,fract(sl*9.));float fr=max(step(.42,ds),max(step(oc-.06,av),step(av,oc-.39)));
     float t=mix(.08+.2*bars,.4,fr);m=mix(m,vec3(t),cov);}}}}}}
 return m;}
/* v4 r1: rachaduras finas e raras na calçada — células de 4,2 m (e outra grade de 6,7 m deslocada), ~10% com 1 trinca torta de 0,6–2 m */
float sfCrack1(vec2 p,float C,float sd,float px){vec2 id=floor(p/C);float h=sfH(id*1.71+sfSeed+sd);if(h>.1)return 0.;
 vec2 q=p-id*C-vec2(.35+.3*sfH(id+3.3+sd),.35+.3*sfH(id+7.1+sd))*C;float an=sfH(id+11.+sd)*3.1416;vec2 d=vec2(cos(an),sin(an));
 float al=dot(q,d),L=(.15+.2*sfH(id+5.+sd))*C;if(abs(al)>L)return 0.;
 float wob=(sfV(vec2(al*2.2,id.x*3.1+id.y*7.3+sd))-.5)*.22+(sfV(vec2(al*9.,id.y*5.7+sd))-.5)*.05;float ds=abs(dot(q,vec2(-d.y,d.x))-wob);
 float w=.004+.011*(1.-smoothstep(.5,1.,abs(al)/L));float pw=max(px*.75,.002);return (1.-smoothstep(w,w+pw,ds))*min(1.,w/max(px*.5,.001));}
float sfCrack(vec2 p,float px){float a=sfAA(px,6.);if(a<.01)return 0.;return a*max(sfCrack1(p,4.2,.4,px),sfCrack1(p+vec2(1.9,3.3),6.7,9.2,px));}
/* v4 r3: onde há boca-de-lobo a tinta da faixa de borda some (a linha de borda da rua estreita fica a 3,6–3,75 m, por cima da grade) */
float sfDrainAt(vec2 p){if(sfStK.w<.5)return 0.;float Pp=sfStK.x,n=sfStK.y,o=sfStK.z;
 for(int ax=0;ax<2;ax++){float cu=ax==0?p.y:p.x,al=ax==0?p.x:p.y,k=floor(cu/Pp+.5),v=cu-k*Pp,av=abs(v);
  if(av>3.3&&av<o+.05){float j=floor(al/Pp),sl=al-j*Pp;if(sl>o&&sl<Pp-o){vec2 ni=ax==0?vec2(j,k):vec2(k,j);
   if(ni.x>=0.&&ni.y>=0.&&ni.x<n&&ni.y<n){vec4 d=texture2D(sfSt,(ni+.5)/n);float c=floor((ax==0?d.g:d.b)*255.+.5);float f=v<0.?mod(c,16.):floor(c/16.);
    float na=floor(d.a*255.+.5),oc=(ax==0?mod(na,2.):mod(floor(na/2.),2.))>.5?3.9:o;
    if(f>0.&&av>oc-.5&&av<oc){float s0=o+4.+(f-1.)/14.*(Pp-2.*o-8.);if(abs(sl-s0)<.52)return 1.;}}}}}
 return 0.;}
vec3 sfSide(vec2 p,float px){float t=mix(.95,1.04,sfV(p*.08)*.6+sfV(p*.31+2.)*.4);float a1=sfAA(px,14.),a2=sfAA(px,40.),a3=sfAA(px,4.);t*=1.-.5*sfCrack(p,px);
 if(a1>0.)t*=1.-a1*sfDot(p+.5,14.,.68,.3)*.08;if(a2>0.)t*=1.+a2*(sfH(floor(p*40.))-.5)*.07;t*=1.+a3*(sfV(p*4.)-.5)*.05;return vec3(t);}
vec2 sfRip(vec2 p,float px){float a=sfAA(px,2.2)*smoothstep(.25,.6,sfV(p*.11+2.));if(a<.01)return vec2(0.);vec2 d=normalize(vec2(.8,.6));float w=sfV(p*.35)*5.;float ph=dot(p,d)*5.2+w;float s=cos(ph)+.35*cos(ph*2.+1.);return d*s*a*.2;}
vec3 sfWall(vec3 w,vec3 n,vec3 bc,float px){vec2 tg=normalize(vec2(-n.z,n.x));float s=dot(w.xz,tg),y=w.y;vec2 q=vec2(s,y);
 float mx=max(bc.r,max(bc.g,bc.b)),warm=(bc.r-bc.b)/max(mx,.001);float kb=smoothstep(.22,.27,warm)*(1.-smoothstep(.58,.66,(bc.g-bc.b)/max(bc.r-bc.b,.001))),kp=smoothstep(.1,.13,warm)*(1.-kb);
 float t=1.+(sfV(q*vec2(.35,.5)+4.)-.5)*.1;vec3 col=vec3(t);
 if(kb>0.){float bw=.5,bh=.17,row=floor(y/bh);float u=s/bw+.5*mod(row,2.);float fu=fract(u),fv=fract(y/bh);
  float a=sfAA(px,1./bh);float mwu=max(.05,px/bw*.8),mwv=max(.12,px/bh*.8);float mort=1.-smoothstep(0.,mwu,min(fu,1.-fu))*smoothstep(0.,mwv,min(fv,1.-fv));
  float h=sfH(vec2(floor(u),row)+.3);float bt=.86+h*.2-step(.9,h)*.12;bt*=1.+(sfH(floor(q*28.))-.5)*.08*sfAA(px,28.);
  vec3 bcol=vec3(bt*1.02,bt,bt*.97);vec3 mcol=vec3(1.2,1.2,1.17);col=mix(col,mix(col,mix(bcol,mcol,mort),a),kb);}
 if(kp>0.){float a=sfAA(px,24.);float g=(sfH(floor(q*24.))-.5)*.1*a+(sfV(q*3.)-.5)*.06*sfAA(px,3.);col*=1.+g*kp;}
 float kc=1.-kb-kp;if(kc>0.){float a=sfAA(px,2.);vec2 pn=vec2(s/2.4,y/1.2);vec2 fp=fract(pn);float mw=max(.008,px/1.2*.8);
  float jt=1.-smoothstep(0.,mw*1.6,min(min(fp.x,1.-fp.x)*2.,min(fp.y,1.-fp.y)));
  vec2 th=fract(vec2(s/.6,y/.6)+.5)-.5;float hole=(1.-smoothstep(.04,.07,length(th)))*sfAA(px,6.)*step(.5,sfH(floor(pn)+2.));
  float pore=sfAA(px,30.)*(sfH(floor(q*30.))-.5)*.1;float pan=(sfH(floor(pn))-.5)*.08;
  col*=1.+kc*(pan+pore-jt*.18*a-hole*.25);}
 return col;}
/* v3 r56/r57: ESTRADA DE TERRA — grão de solo (manchas, pedrinhas, poros) + sulcos de pneu: trechos aleatórios e espaçados
   (célula de 18 m por rua, ~38% com trecho de 5–15 m, reto/inclinado ou em curva), par de rodas a 1,6 m, cada sulco
   afundado com 3 cumes no corte (o "efeito onda" da areia limitado a 3). Rua H/V pela grade (sfStK.x = P). */
bool sfIsDirt(vec3 bc){float mx=max(bc.r,max(bc.g,bc.b));if(bc.r>bc.b&&bc.b>bc.g&&mx<.36&&mx>.12){float k=(bc.r-bc.g)/max(bc.r,.001);if(k>.15&&k<.35)return true;} /* v3 r60: terra do Synthwave (#4a3a40, sulco #3a2c34: roxo-terra, verde < azul) */
 return bc.r>=bc.g&&bc.g>=bc.b&&mx<.8&&mx>.15&&(bc.r-bc.b)/max(bc.r,.001)>.25&&(bc.r-bc.b)/max(bc.r,.001)<.62;}
/* v3 r60: ganho da textura em base escura (Synthwave, Mundo Invertido): o SURF é multiplicativo e some em cor quase preta; abaixo de lum .3 o desvio de 1 cresce até 2,3× */
vec3 sfGain(vec3 m,vec3 base){float l=dot(base,vec3(.3,.59,.11));return vec3(1.)+(m-vec3(1.))*(1.+1.3*(1.-smoothstep(.06,.3,l)));}
vec3 sfRut1(float u,float v,float lane,float px){vec3 acc=vec3(0.);float L=18.;
 for(int k=-1;k<=0;k++){float id=floor(u/L)+float(k);vec2 q=vec2(id,lane+sfSeed*.013);if(sfH(q+.17)>.38)continue;
  float s0=id*L+sfH(q+3.1)*8.,len=5.+sfH(q+5.3)*10.,x=(u-s0)/len;if(x<0.||x>1.)continue;
  float env=smoothstep(0.,.18,x)*(1.-smoothstep(.78,1.,x))*(.55+.45*sfH(q+8.8));float cv=sfH(q+2.9);
  float lat=(sfH(q+9.7)-.5)*7.+(cv<.5?(cv-.25)*6.*sin(x*3.1416):(cv-.75)*5.*(x-.5));
  for(int w=0;w<2;w++){float d=v-lat-(w==0?-.8:.8);float hw=.24;if(abs(d)<hw){float t=(d/hw+1.)*.5;float edge=1.-smoothstep(.7,1.,abs(d)/hw);
   float rg=sin(t*9.4248);acc.x=max(acc.x,env*edge);acc.y+=env*edge*rg;acc.z+=env*edge*cos(t*9.4248)*(9.4248/(2.*hw))*.035;}}}
 return acc;}
vec4 sfDirt(vec2 p,float px){float P=sfStK.x,hw=sfStK.z;float t=mix(.92,1.06,sfV(p*.07)*.6+sfV(p*.21+4.)*.4);
 float a1=sfAA(px,6.),a2=sfAA(px,14.),a3=sfAA(px,28.);
 if(a1>0.)t*=1.-a1*(sfDot(p,6.,.62,.26)*.14-sfDot(p+.31,5.,.8,.2)*.08);
 if(a2>0.)t*=1.-a2*sfDot(p+.13,14.,.5,.25)*.08;
 if(a3>0.)t*=1.+a3*(sfH(floor(p*28.))-.5)*.1;
 vec2 g=vec2(0.);float rA=sfAA(px,1.2),rB=sfAA(px,6.);
 if(rA>0.){float cz=floor(p.y/P+.5)*P,cx=floor(p.x/P+.5)*P;
  if(abs(p.y-cz)<hw){vec3 r=sfRut1(p.x,p.y-cz,cz/P,px);t*=1.-rA*r.x*.22+rB*r.y*.08;g.y+=r.z*rB;}
  if(abs(p.x-cx)<hw){vec3 r=sfRut1(p.y,p.x-cx,cx/P+97.,px);t*=1.-rA*r.x*.22+rB*r.y*.08;g.x+=r.z*rB;}}
 return vec4(t,g,0.);}
`;
/* v1 r19 · PBR: relevo (normal), oclusão (AO × cavity) e aspereza por superfície, de texturas PRONTAS feitas pelo tools/pbr-gen.js
   a partir de um height map (tex/pbr/*.png, 256×256 RGBA: R,G = normal x,y · B = AO×cavity · A = aspereza, .5 = a do material).
   Lidas em coordenada de mundo DENTRO do shader do SURF (mesmo programa, compilado no loading: nenhum shader, malha ou draw call novo).
   Tamanhos batem com o SURF: asfalto/calçada/areia/reboco 2 m, tijolo 2×1,36 m (4 tijolos × 8 fiadas), concreto 2,4 m (juntas da fôrma).
   Antes da imagem chegar fica uma textura neutra de 4×4 (relevo zero). Chave: a mesma do SURF (sfOn); força em SURF.U.sfPb
   (x = relevo, y = oclusão, z = aspereza). Remover: tirar o bloco PB do surfPatch (CONTEXT §2b). */
const PBR={files:{asph:'asfalto',side:'calcada',sand:'areia',brick:'tijolo',plast:'reboco',conc:'concreto'},T:{}}; /* v1 r163: saiu o gen (relevo genérico projetado, js/64) */
SURF.U.sfPb={value:new THREE.Vector4(1,1,1,0)};
(function pbrLoad(){const c=document.createElement('canvas');c.width=c.height=4;const x=c.getContext('2d');x.fillStyle='rgba(128,128,255,.5)';x.fillRect(0,0,4,4);
 let an=1;try{an=Math.min(4,renderer.capabilities.getMaxAnisotropy()||1)}catch(e){}
 for(const k in PBR.files){const t=new THREE.Texture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.flipY=false;t.anisotropy=an;t.needsUpdate=true;PBR.T[k]={value:t};
  const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;SURF.U.sfPb.value.w++};im.onerror=()=>console.warn('PBR: faltou tex/pbr/'+PBR.files[k]+'.png');
  im.src='tex/pbr/'+PBR.files[k]+'.png?v='+(typeof BUILD_TAG!=='undefined'?BUILD_TAG:'0')}})();
const PB_GLSL=`uniform vec4 sfPb;vec3 pbN=vec3(0.,1.,0.);float pbK=0.,pbAO=1.,pbR=0.;
void pbSet(vec4 q,vec3 T,vec3 V,vec3 N,float k){vec2 d=q.rg*2.-1.;float z=sqrt(max(1.-dot(d,d),0.));pbN=normalize(N*z+T*d.x-V*d.y);pbK=k;pbAO=mix(1.,q.b,k);pbR=(q.a-.5)*k;}
vec3 pbWallK(vec3 bc){float mx=max(bc.r,max(bc.g,bc.b)),warm=(bc.r-bc.b)/max(mx,.001);float kb=smoothstep(.22,.27,warm)*(1.-smoothstep(.58,.66,(bc.g-bc.b)/max(bc.r-bc.b,.001))),kp=smoothstep(.1,.13,warm)*(1.-kb);return vec3(kb,kp,1.-kb-kp);}
`;
function surfVert(sh){sh.vertexShader='varying vec3 sfW;varying vec3 sfN;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n sfW=(modelMatrix*vec4(transformed,1.)).xyz;sfN=normalize(mat3(modelMatrix)*objectNormal);')}
// kind: 'asph' (chão de asfalto), 'sand' (areia da praia), 'wall' (paredes de prédios/casas, com janelas no map)
function surfPatch(mat,kind){if(!mat||mat.userData.surf)return mat;mat.userData.surf=kind;const old=mat.onBeforeCompile,key=(mat.customProgramCacheKey&&mat.customProgramCacheKey())||'';
 mat.onBeforeCompile=(sh,r)=>{if(old)old.call(mat,sh,r);gzOffSh(sh);sh.uniforms.sfOn=SURF.U.sfOn;sh.uniforms.sfSeed=SURF.U.sfSeed;sh.uniforms.sfSt=SURF.U.sfSt;sh.uniforms.sfStK=SURF.U.sfStK;sh.uniforms.sfPaint=SURF.U.sfPaint;sh.uniforms.sfPaintW=SURF.U.sfPaintW;sh.uniforms.sfAge=SURF.U.sfAge;surfVert(sh);
  const pb=true;if(pb){sh.uniforms.sfPb=SURF.U.sfPb;if(kind==='wall'){sh.uniforms.sfPbB=PBR.T.brick;sh.uniforms.sfPbP=PBR.T.plast;sh.uniforms.sfPbC=PBR.T.conc}else sh.uniforms.sfPbA=PBR.T[kind==='paint'?'asph':kind]} /* v1 r22: faixas/terra (paint) com a brita do asfalto aparecendo pela tinta */
  const head=`float sfD=distance(sfW,cameraPosition);float sfF=sfOn*(1.-smoothstep(120.,170.,sfD));float sfPx=length(fwidth(sfW));`;
  let fs=SURF_GLSL+(pb?PB_GLSL+(kind==='wall'?'uniform sampler2D sfPbB;uniform sampler2D sfPbP;uniform sampler2D sfPbC;\n':'uniform sampler2D sfPbA;\n'):'')+'\n'+sh.fragmentShader;
  if(kind==='paint')fs=fs.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   #ifdef USE_COLOR
   {${head}if(sfF>.01&&sfN.y>.6&&sfIsDirt(vColor)){vec2 g=sfDirt(sfW.xz,sfPx).yz*sfF;normal=normalize(normal+(viewMatrix*vec4(-g.x,0.,-g.y,0.)).xyz);}}
   #endif`);
  if(kind==='sand')fs=fs.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {${head}if(sfF>.01&&sfN.y>.6){vec2 g=sfRip(sfW.xz,sfPx)*sfF;normal=normalize(normal+(viewMatrix*vec4(-g.x,0.,-g.y,0.)).xyz);}}`);
  const body=kind==='asph'?`if(sfN.y>.6){diffuseColor.rgb*=mix(vec3(1.),sfGain(sfAsph(sfW.xz,sfPx),diffuseColor.rgb),sfF);diffuseColor.rgb*=mix(vec3(1.),sfStreet(sfW.xz,sfPx),smoothstep(.0,.25,sfF));}`
   :kind==='paint'?`{vec3 bc=vec3(1.);
     #ifdef USE_COLOR
     bc=vColor;
     #endif
     float lum=dot(bc,vec3(.3,.59,.11));if(sfN.y>.6&&sfIsDirt(bc)){diffuseColor.rgb*=mix(vec3(1.),vec3(sfDirt(sfW.xz,sfPx).x),sfF);}else if(sfN.y>.6&&(lum>.72||distance(bc,sfPaint)<.12||distance(bc,sfPaintW)<.12||(bc.r>.7&&bc.g>.5&&bc.b<bc.r*.4))){
      vec2 cw=sfW.xz;if(sfDrainAt(cw)>.5)discard;float lvl=.32+.68*(sfH(floor(cw/76.+.5)*1.37+sfSeed)*.6+sfH(floor(cw/19.)*2.11+sfSeed+5.3)*.4);
      float a0=sfAA(sfPx,1.3),am=sfAA(sfPx,2.6),a1=sfAA(sfPx,5.),a2=sfAA(sfPx,22.),big=sfV(cw*.45+3.);
      float nn=.5+a0*(sfV(cw*1.3+7.)-.5)*.7+am*(sfV(cw*2.6+1.7)-.5)*.6+a1*(sfV(cw*5.)-.5)*.8+a2*(sfH(floor(cw*22.))-.5)*.7;
      float th=.55*(.12+.36*lvl+.2*lvl*smoothstep(.45,.85,big))*max(a0*.85,max(am*.95,a1))*sfF; /* v4 r1: ×.55 = metade da área gasta (≈37%→19%) */if(nn<th)discard;diffuseColor.rgb*=1.-(.08+.1*lvl)*sfF*(1.-smoothstep(th,th+.25,nn));}}`
   :kind==='side'?`if(sfN.y>.6){vec3 bc=vec3(.6);
     #ifdef USE_COLOR
     bc=vColor;
     #endif
     float sat=max(bc.r,max(bc.g,bc.b))-min(bc.r,min(bc.g,bc.b));if(sat<.12)diffuseColor.rgb*=mix(vec3(1.),sfGain(sfSide(sfW.xz,sfPx),diffuseColor.rgb),sfF*(1.-smoothstep(.09,.12,sat)));}` /* v3 r60: limite .09→.12 (calçada do Synthwave #2a2238 tem .086 e ficava sem) */
   :kind==='sand'?`if(sfN.y>-.2)diffuseColor.rgb*=mix(vec3(1.),sfSand(sfW.xz,sfPx),sfF);`
   :`if(abs(sfN.y)<.5){vec3 bc=vec3(.6);
     #ifdef USE_COLOR
     bc=vColor;
     #endif
     float wm=1.;
     #ifdef USE_MAP
     vec3 sfT=texture2D(map,vUv).rgb;wm=smoothstep(.88,.97,min(sfT.r,min(sfT.g,sfT.b)));
     #endif
     if(wm>.01)diffuseColor.rgb*=mix(vec3(1.),sfGain(sfWall(sfW,normalize(sfN),bc,sfPx),bc),sfF*wm);}`;
  /* v3 r62: tinta envelhecida (cinza/amarelada) em toda faixa, sem sumir com a distância (só depende de sfOn) */
  const tint=kind==='side'?`if(sfOn>.5&&sfN.y>.6){vec3 bc=vec3(.6);
     #ifdef USE_COLOR
     bc=vColor;
     #endif
     float sat=max(bc.r,max(bc.g,bc.b))-min(bc.r,min(bc.g,bc.b));diffuseColor.rgb*=mix(1.,.86,1.-smoothstep(.09,.12,sat));}` /* v4 r1: concreto da calçada 14% mais escuro (sem corte por distância) */
   :kind==='paint'?`{vec3 bc=vec3(1.);
     #ifdef USE_COLOR
     bc=vColor;
     #endif
     float lum=dot(bc,vec3(.3,.59,.11));if(sfOn>.5&&sfN.y>.6&&!sfIsDirt(bc)&&(lum>.72||distance(bc,sfPaint)<.12||distance(bc,sfPaintW)<.12||(bc.r>.7&&bc.g>.5&&bc.b<bc.r*.4))){
      vec2 cw=sfW.xz;float lvl=.32+.68*(sfH(floor(cw/76.+.5)*1.37+sfSeed)*.6+sfH(floor(cw/19.)*2.11+sfSeed+5.3)*.4);
      vec3 aged=sfAge*mix(vec3(1.),vec3(1.07,1.02,.9),sfV(cw*.21+9.));diffuseColor.rgb*=mix(vec3(1.),aged,.55+.45*lvl);}}`:'';
  /* v1 r19 · PBR (ver PBR acima): escolhe a textura e a base (tangente T, eixo das linhas V, normal N) por tipo */
  const G='vec3(1.,0.,0.),vec3(0.,0.,1.),vec3(0.,1.,0.)';
  const pbBody=!pb?'':kind==='paint'?`if(sfN.y>.6)pbSet(texture2D(sfPbA,sfW.xz*.5),${G},sfF*.7);`:kind==='asph'?`if(sfN.y>.6)pbSet(texture2D(sfPbA,sfW.xz*.5),${G},sfF);`
   :kind==='sand'?`if(sfN.y>-.2)pbSet(texture2D(sfPbA,sfW.xz*.5),${G},sfF);`
   :kind==='side'?`if(sfN.y>.6){vec3 bc=vec3(.6);
     #ifdef USE_COLOR
     bc=vColor;
     #endif
     float st=max(bc.r,max(bc.g,bc.b))-min(bc.r,min(bc.g,bc.b));float k=sfF*(1.-smoothstep(.09,.12,st));if(k>.01)pbSet(texture2D(sfPbA,sfW.xz*.5),${G},k);}`
   :`if(abs(sfN.y)<.5){vec3 bc=vec3(.6);
     #ifdef USE_COLOR
     bc=vColor;
     #endif
     float wm=1.;
     #ifdef USE_MAP
     vec3 pT=texture2D(map,vUv).rgb;wm=smoothstep(.88,.97,min(pT.r,min(pT.g,pT.b)));
     #endif
     if(wm>.01){vec3 kk=pbWallK(bc),n=normalize(sfN);vec2 tg=normalize(vec2(-n.z,n.x));float s=dot(sfW.xz,tg),y=sfW.y;vec4 q=vec4(0.);
      if(kk.x>.01)q+=kk.x*texture2D(sfPbB,vec2(s*.5,y/1.36));if(kk.y>.01)q+=kk.y*texture2D(sfPbP,vec2(s,y)*.5);if(kk.z>.01)q+=kk.z*texture2D(sfPbC,vec2(s,y)/2.4);
      pbSet(q,vec3(tg.x,0.,tg.y),vec3(0.,1.,0.),n,sfF*wm);
      /* v1 r21: furos de amarração do concreto em relevo (mesmo sorteio do sfWall: grade de .6 m, só em metade das placas) */
      if(kk.z>.01&&wm>.5){vec2 pn=vec2(s/2.4,y/1.2);vec2 th=fract(vec2(s/.6,y/.6)+.5)-.5;float hr=length(th);
       if(hr<.075&&sfH(floor(pn)+2.)>.5&&sfAA(sfPx,6.)>.01){float rim=smoothstep(.03,.05,hr)*(1.-smoothstep(.06,.075,hr));vec2 dir=-th/max(hr,.001);
        vec3 T3=vec3(tg.x,0.,tg.y);pbN=normalize(pbN+(T3*dir.x+vec3(0.,1.,0.)*dir.y)*rim*1.2*kk.z*sfF);pbAO*=1.-.45*kk.z*sfF*(1.-smoothstep(.04,.065,hr));}}}}`;
  const pbCol=pb?'diffuseColor.rgb*=mix(1.,pbAO,.35*sfPb.y);':'';
  fs=fs.replace('#include <color_fragment>',`#include <color_fragment>
   {${head}if(sfF>.01){${body}${pbBody}${pbCol}}}${tint}`);
  if(pb){fs=fs.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor+pbR*sfPb.z,.04,1.);`);
   fs=fs.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   if(pbK>.001){vec3 pv=normalize((viewMatrix*vec4(pbN,0.)).xyz),gv=normalize((viewMatrix*vec4(normalize(sfN),0.)).xyz);
    #ifdef DOUBLE_SIDED
    pv*=faceDirection;gv*=faceDirection;
    #endif
    normal=normalize(normal+(pv-gv)*min(1.,pbK*sfPb.x));}`); /* v1 r21: soma o desvio (não substitui): o relevo do atlas (mapPbrPatch) continua por baixo */
   fs=fs.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   reflectedLight.indirectDiffuse*=mix(1.,pbAO,sfPb.y);`)}
  if(kind==='asph'||kind==='paint'){sh.uniforms.sfGl=SURF.U.sfGl;const lc=THREE.ShaderChunk.lights_fragment_begin,di=lc.indexOf('NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'),ri=di<0?-1:lc.indexOf('RE_Direct(',di),re=ri<0?-1:lc.indexOf(');',ri)+2;
   if(re>ri&&ri>0&&fs.includes('#include <lights_fragment_begin>'))fs='uniform float sfGl;\n'+fs.replace('#include <lights_fragment_begin>',lc.slice(0,ri)+'{vec3 sfGs=reflectedLight.directSpecular;'+lc.slice(ri,re)+'reflectedLight.directSpecular=sfGs+(reflectedLight.directSpecular-sfGs)*sfGl;}'+lc.slice(re))}
  sh.fragmentShader=fs};
 mat.customProgramCacheKey=()=>key+'|surf-'+kind;mat.needsUpdate=true;return mat}
function surfApply(){SURF.U.sfOn.value=S.fxSurf!==false?1:0;GRAO.A.x=S.fxSurf!==false?1:0} /* v1 r14: o GRÃO segue a mesma chave */
/* v3 r36 · STREET: sorteio próprio da seed (não mexe no R()). Tampas só em cruzamentos (3+ ruas) de asfalto; bocas-de-lobo em cada lado de
   cada trecho de rua com 35% (≈1–2 por quarteirão). Fora: zona rural/terra, pontes, água, Point Haze. city.manholes = lista para a fumaça. */
function streetTexBuild(){const N=city.N|0,n=N+1,data=new Uint8Array(n*n*4),r=mulberry32((S.seed^0x6b0e1d3)>>>0),list=[];city.manholes=list;
 const ok=(x,z)=>{if(city.haze||isRural(x,z))return false;for(const d of city.decks||[])if(x>d[0]-2&&x<d[2]+2&&z>d[1]-2&&z<d[3]+2)return false;try{if(waterAt(x,z))return false}catch(e){}return true};
 const core=city.core,dry=(x,z)=>{try{return !waterAt(x,z)}catch(e){return true}};
 for(let kz=0;kz<=N;kz++)for(let kx=0;kx<=N;kx++){const i=(kz*n+kx)*4,x=kx*P,z=kz*P,a=r(),q=Math.floor(r()*16),sm=r(),g1=r(),g2=r(),f1=1+Math.floor(r()*14),f2=1+Math.floor(r()*14),b1=r(),b2=r(),e1=1+Math.floor(r()*14),e2=1+Math.floor(r()*14);
  if(nodeDeg(kx,kz)>=3&&a<.45&&ok(x,z)){data[i]=1+q;const mx=x+(q%4-1.5)*1.7,mz=z+(Math.floor(q/4)-1.5)*1.7;list.push({x:mx,z:mz,smoke:!!core&&Math.hypot(mx-core.x,mz-core.z)<170&&sm<.7})}
  /* v4 r3: lado que dá para água (rio/canal/mar) não tem calçada → sem boca-de-lobo; A = rua estreita (bit 1 = H, bit 2 = V) */
  /* v4 r4: posição fixa — 1 por lado de cada trecho (quarteirão simples = 1 por lado; quarteirão duplo = 2 por lado), perto do meio:
     lado norte/oeste no passo 7, sul/leste no 9 (3,7 m antes/depois do centro), então as dos dois lados da rua nunca ficam de frente */
  if(segExists(kx,kz,0)&&ok(x+P/2,z))data[i+1]=(dry(x+P/2,z-P/2)?7:0)+(dry(x+P/2,z+P/2)?9*16:0);
  if(segExists(kx,kz,1)&&ok(x,z+P/2))data[i+2]=(dry(x-P/2,z+P/2)?7:0)+(dry(x+P/2,z+P/2)?9*16:0);
  try{data[i+3]=(segExists(kx,kz,0)&&lineType(kx,kz,0).t!=='ave'?1:0)+(segExists(kx,kz,1)&&lineType(kx,kz,1).t!=='ave'?2:0)}catch(e){}}
 const old=SURF.U.sfSt.value;const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;
 SURF.U.sfSt.value=t;SURF.U.sfStK.value.set(P,n,RW/2,city.haze?0:1);SURF.U.sfSeed.value=(S.seed%9973)*.731;{const st=STYLES[S.style]||STYLES.modern,c=COL(st.center),w=COL(st.mark);SURF.U.sfPaint.value.set(c.r,c.g,c.b);SURF.U.sfPaintW.value.set(w.r,w.g,w.b);const ag=st.synth?[.6,.58,.64]:S.style==='inverted'?[.78,.78,.75]:[.86,.85,.8];SURF.U.sfAge.value.set(ag[0],ag[1],ag[2])} /* v3 r62: tinta envelhecida por mundo (o Synth satura com bloom, precisa de mais) */ /* v3 r60: cor da faixa central e da branca do mundo atual (desgaste em todos os mundos) */if(old)old.dispose()}
/* fumaça leve dos bueiros do centro (mesmo emit da fuligem das chaminés, bem mais fraca) */
function manholeSmokeTick(dt){const L=city.manholes;if(!L||!L.length||city.haze||PL.inside)return;const pp=PL.car||PL;
 for(let i=0;i<L.length;i++){const m=L[i];if(!m.smoke||Math.abs(m.x-pp.x)>80||Math.abs(m.z-pp.z)>80)continue;
  if(Math.random()<dt*2.2)emit(m.x+(Math.random()-.5)*.6,.08,m.z+(Math.random()-.5)*.6,(WX.wx||1)*.22+(Math.random()-.5)*.25,.45+Math.random()*.35,(WX.wz||.6)*.22+(Math.random()-.5)*.25,3.6,.7,3.4,0xdedcd6,false,.32)}}
// Superfície do mar em coordenadas de mundo: o mar aberto a partir de SHORE e o canal da foz até a
// ponte da avenida (mesmo material e mesmo nível do rio, então a água do rio entra no mar sem degrau).
// UV = mundo/22, para o mesmo padrão de ondas cobrir mar e canal sem emenda.
function seaSurfaceGeo(dy){const E=city.ext,W=5000,o=RW/2,rects=[city.haze?[E/2-W/2,E/2-W/2,E/2+W/2,E/2+W/2]:tuRect(E/2-W/2,E/2+W/2,SHORE,SHORE+W)];
 if(!city.haze&&city.coast!=null){const c=coastWInit();let a=c.lo+35;for(const z of [...c.no].sort((p,q)=>p[0]-q[0]).concat([[c.hi-35,1e9]])){const b=Math.min(z[0]-10,c.hi-35);if(b>a)rects.push(tuRect(a,b,SHORE-COASTW.in-1.5,SHORE));a=Math.max(a,z[1]+10)}} /* v3 r35: onde a areia recua a água começa antes (a areia acima do nível cobre o resto) */
 if(city.seaBranch){const a=city.seaBranch.a*P+o,b=(city.seaBranch.a+1)*P-o,m=mouthGeo();rects.push(tuRect(a,b,-o,SHORE));
  /* v3 r27: corneta da foz — degraus de 3 m acompanhando a abertura (a areia acima do nível cobre o excesso) */
  if(m&&m.A>0)for(let u=m.u0;u<SHORE-.01;u+=3){const u1=Math.min(SHORE,u+3),w=mouthF(m,u1)+3;rects.push(tuRect(a-w,a,u,u1),tuRect(b,b+w,u,u1))}}
 const pos=[],uv=[],y=SEA_Y+dy;for(const[x0,z0,x1,z1] of rects){for(const[x,z] of [[x0,z1],[x1,z1],[x1,z0],[x0,z1],[x1,z0],[x0,z0]]){pos.push(x,y,z);uv.push(x/22,-z/22)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g}
/* v77: grade neon outrun sobre o mar do mundo SYNTHWAVE.
   Linhas procedurais pela posição no mundo (fwidth = antisserrilhado e some ao longe sem moiré),
   aditivas e apagadas pela própria névoa (a névoa normal somaria cor no horizonte). Um único plano, sem textura. */
function synthGridMat(land){
 const m=land?new THREE.MeshBasicMaterial({color:0x0b0618,fog:true}):new THREE.MeshBasicMaterial({color:0xff2fae,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:true});
 m.onBeforeCompile=sh=>{sh.uniforms.gT=SYNTH_GRID_T;
  sh.vertexShader='varying vec3 vGw;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGw=(modelMatrix*vec4(transformed,1.)).xyz;');
  const grid=`vec2 q=vGw.xz/9.;vec2 w=max(fwidth(q),vec2(1e-4));vec2 d=abs(fract(q-.5)-.5);vec2 g=d/w;
   float ln=1.-clamp(min(g.x,g.y)-.6,0.,1.);float glow=exp(-min(d.x,d.y)*24.)*.32;
   float far=clamp(1.-max(w.x,w.y)*2.2,0.,1.);float pulse=.85+.15*sin(gT*1.6);float k=(ln*1.15+glow)*far*pulse;`;
  sh.fragmentShader='varying vec3 vGw;uniform float gT;\n'+sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor = vec4( diffuse, opacity );\n'+grid+
   (land?'diffuseColor.rgb=mix(diffuse,vec3(1.,.18,.68),clamp(k*.8,0.,1.));':'diffuseColor.rgb=diffuse*k;'));
  if(!land)sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>',`#ifdef USE_FOG
   gl_FragColor.rgb*=1.-smoothstep(fogNear,fogFar,fogDepth);
   #endif`)};
 m.customProgramCacheKey=()=>land?'synthGridLand':'synthGridSea'; // mesmo onBeforeCompile nos dois: sem isso o three reaproveitava o programa errado
 return m}
function synthGrid(grp){
 const mesh=new THREE.Mesh(seaSurfaceGeo(.05),synthGridMat(false));mesh.renderOrder=2;mesh.name='synth-grid';mesh.onBeforeRender=()=>{SYNTH_GRID_T.value=simT};grp.add(mesh);city.synthGrid=mesh;
 return mesh}
const SYNTH_GRID_T={value:0};
// v77: chão além do anel de prédios vira grade neon (no próprio material do chão, então nada que está em cima é coberto)
function synthGroundGrid(mat,E){const old=mat.onBeforeCompile,key=mat.customProgramCacheKey(),a=RW/2+34;
 mat.onBeforeCompile=sh=>{old.call(mat,sh);sh.uniforms.gT=SYNTH_GRID_T;sh.uniforms.sgB={value:new THREE.Vector2(-a,E+a)};
  sh.fragmentShader='uniform float gT;uniform vec2 sgB;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {vec2 bq=deckWorld.xz;float o=clamp(max(max(sgB.x-bq.x,bq.x-sgB.y),max(sgB.x-bq.y,bq.y-sgB.y))/8.,0.,1.);
    if(o>0.){vec2 q=bq/9.;vec2 w=max(fwidth(q),vec2(1e-4));vec2 d=abs(fract(q-.5)-.5);vec2 g=d/w;
     float ln=1.-clamp(min(g.x,g.y)-.6,0.,1.);float glow=exp(-min(d.x,d.y)*24.)*.32;float far=clamp(1.-max(w.x,w.y)*2.2,0.,1.);
     diffuseColor.rgb*=mix(1.,.22,o);totalEmissiveRadiance+=vec3(1.,.18,.68)*(ln*1.1+glow)*far*o*(.85+.15*sin(gT*1.6));}}`)};
 mat.customProgramCacheKey=()=>key+'|synthGround';mat.needsUpdate=true}
// Cais nos trechos sem praia: parede de pedra da borda do terreno até abaixo da água.
function coastWalls(grp,night){const E=city.ext,o=RW/2,br=beachRange(),mb=new MB(),c1=COL(night?'#4a4458':'#9a958a'),c2=COL(night?'#3a3446':'#7a766c'),G=E+1600;
 const sp=city.coastSpan,L=sp?(sp[0]<0?[E/2,E/2+7]:[E/2-7,E/2]):null;const wall=(t0,t1,u0,u1)=>{if(t1-t0<.05)return;const r=tuRect(t0,t1,u0,u1);mb.box(r[0],SEA_Y-1.6,r[1],r[2],.24,r[3],c1,{});const k=tuRect(t0,t1,u1-.25,u1);mb.box(k[0],.24,k[1],k[2],.32,k[3],c2,{})};
 const pieces=[];if(br[0]>-G)pieces.push([-G,br[0]]);if(br[1]<E+G)pieces.push([br[1],E+G]);
 for(const[t0,t1] of pieces){if(L&&L[1]>t0&&L[0]<t1){wall(t0,Math.max(t0,L[0]),SHORE-.5,SHORE);wall(Math.max(t0,L[0]),Math.min(t1,L[1]),SHORE-.5,SHORE+1.5);wall(Math.min(t1,L[1]),t1,SHORE-.5,SHORE)}else wall(t0,t1,SHORE-.5,SHORE)}
 const m=mb.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0}),false,true);if(m)grp.add(m)}
function aqSea(grp,night){const E=city.ext,c=city.coast;
 if(city.haze){hazeShore(grp);const W=5000,deep=new THREE.Color('#1e3438');
  const deepP=new THREE.Mesh(new THREE.PlaneGeometry(W,W),new THREE.MeshBasicMaterial({color:deep}));deepP.rotation.x=-Math.PI/2;deepP.position.set(E/2,SEABED.floor-.06,E/2);grp.add(deepP);seaWrecks(grp,night);
  const wt=aqWaveTex().clone();wt.needsUpdate=true;wt.repeat.set(1,1);const wm=new THREE.MeshBasicMaterial({map:wt,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.3});
  aqWaveMask(wm);wm.visible=aqWaveOn();AQ.seaWaveMat=wm;const wv=new THREE.Mesh(seaSurfaceGeo(.02),wm);wv.renderOrder=2;grp.add(wv);AQ.seaWave=wt;AQ.inl=[0,1];wtrSwell(.5);return}
 // fundo do mar: faixa de areia com pedras e algas que afunda e escurece até o azul profundo
 /* v3 r31: linhas em u = plataforma a cada 3 m, talude a cada 1,5 m, fundo a cada 12 m; cor escurece com a PROFUNDIDADE (a luz entra pouco) */
 const T0=-1600,T1=E+1600,U0=SHORE+2,Sb=SEABED,uT=U0+Sb.shelf,us=[];for(let u=U0;u<uT-4;u+=3)us.push(u);for(let u=uT-4;u<uT+Sb.slope+4;u+=1.5)us.push(u);for(let u=uT+Sb.slope+4;u<SHORE+170;u+=12)us.push(u);us.push(SHORE+170);
 const ts=[];{const br=beachRange(),a=Math.max(T0,br[0]-20),b=Math.min(T1,br[1]+20);for(let t=T0;t<a;t+=22)ts.push(t);for(let t=a;t<b;t+=4)ts.push(t);for(let t=b;t<T1;t+=22)ts.push(t);ts.push(T1)} /* v3 r35: 4 m na praia (borda irregular) */
 const nt=ts.length-1,nu=us.length-1,pos=[],col=[],uv=[],idx=[],y0=seabedY(U0);const deep=new THREE.Color(night?'#070a22':'#0a2c44'),near=new THREE.Color(night?'#5e5a7c':'#e4e0d4'),mid=new THREE.Color(night?'#2a2c50':'#4a8296');
 for(let j=0;j<=nu;j++)for(let i=0;i<=nt;i++){const t=ts[i],u=us[j],p=wTU(c,t,coastUr(t,u)),y=seabedYt(t,u),f=clamp((y0-y)/(y0-Sb.floor),0,1);pos.push(p[0],y,p[1]);const cc=f<.12?near.clone().lerp(mid,f/.12*.55):mid.clone().lerp(deep,Math.pow((f-.12)/.88,.55));col.push(cc.r,cc.g,cc.b);uv.push(p[0]/8,p[1]/8)}
 for(let j=0;j<nu;j++)for(let i=0;i<nt;i++){const a=j*(nt+1)+i,b=a+1,d=a+nt+1,e=d+1;idx.push(a,d,b,b,d,e)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const m=causticPatch(new THREE.MeshStandardMaterial({map:aqBedTex(),vertexColors:true,roughness:1,side:THREE.DoubleSide}),SEA_Y);const bed=new THREE.Mesh(g,m);bed.receiveShadow=true;grp.add(bed);
 const W=5000,ps=c===0?[E/2,-SHORE-W/2]:c===1?[E/2,E+SHORE+W/2]:c===2?[-SHORE-W/2,E/2]:[E+SHORE+W/2,E/2];
 const deepP=new THREE.Mesh(new THREE.PlaneGeometry(W,W),new THREE.MeshBasicMaterial({color:deep}));deepP.rotation.x=-Math.PI/2;deepP.position.set(ps[0],SEABED.floor-.06,ps[1]);grp.add(deepP);seaWrecks(grp,night); /* v3 r31: plano fundo no piso novo + carcaças */
 const wt=aqWaveTex().clone();wt.needsUpdate=true;wt.repeat.set(1,1);const wm=new THREE.MeshBasicMaterial({map:wt,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:night?.22:.38});
 aqWaveMask(wm);wm.visible=aqWaveOn();AQ.seaWaveMat=wm;const wv=new THREE.Mesh(seaSurfaceGeo(.02),wm);coastWalls(grp,night);wv.renderOrder=2;grp.add(wv);AQ.seaWave=wt;AQ.inl=c===0?[0,1]:c===1?[0,-1]:c===2?[1,0]:[-1,0];wtrSwell(1)}
/* v3 r31 · carcaças de lanchas no fundo: posições sorteadas por gerador próprio da seed (não mexe no R()), deitadas/afundadas no piso,
   escuras e enferrujadas; um único lote (1 draw call), dentro do grupo da cidade (some na troca de mundo). */
function seaWrecks(grp,night){const E=city.ext,c=city.coast,r=mulberry32((S.seed^0x5eab0a7)>>>0),mb=new MB(),Sb=SEABED,u0=SHORE+2+Sb.shelf+Sb.slope+14,W=new THREE.Matrix4(),L=new THREE.Matrix4(),Mx=new THREE.Matrix4();
 /* v3 r32: 16 no total = 8 no mar (Point Haze: em volta da ilha) + 8 no fundo dos rios (menores, abaixo da superfície; faltando rio, o resto vai para o mar) */
 const spots=[],riv=(city.water||[]).filter(w=>!w.cutOnly&&!w.estuary&&w[2]-w[0]>=40&&w[3]-w[1]>=40&&w[2]-w[0]<=90&&w[3]-w[1]<=90&&w[0]>=0&&w[2]<=E&&w[1]>=0&&w[3]<=E);
 for(let k=riv.length-1;k>0;k--){const j=Math.floor(r()*(k+1));[riv[k],riv[j]]=[riv[j],riv[k]]}
 for(const w of riv.slice(0,8)){const x=(w[0]+w[2])/2+(r()-.5)*12,z=(w[1]+w[3])/2+(r()-.5)*12;spots.push({x,z,y:riverBedY(x,z),s:.7,riv:true})}
 const ns=16-spots.length;for(let k=0;k<ns;k++){const u=u0+r()*(SHORE+(city.haze?120:150)-u0);let p,y;
  if(city.haze){p=hazeRay((k+r()*.8)/ns*6.2832,u);y=seabedY(u)}else{const t=-260+(E+520)*(k+r()*.8)/ns;p=wTU(c,t,u);y=seabedYt(t,coastUe(t,u))}spots.push({x:p[0],z:p[1],y,s:1})}city.wrecks=spots;
 const hullC=['#2c3236','#3a2c24','#30363a','#423024','#262a2e'],dim=night?.55:1;
 const part=(g,x,y,z,sx,sy,sz,rx,ry,rz,col)=>{L.copy(mtx(x,y,z,sx,sy,sz,rx,ry,rz));Mx.multiplyMatrices(W,L);mb.geo(g,Mx,COL(col).multiplyScalar(dim*(.8+r()*.25)))};
 for(const sp of spots){const Lh=5+r()*5,Bh=Lh*.34,roll=(r()<.5?-1:1)*(.25+r()*.9)*(sp.riv?.6:1),pitch=(r()-.5)*.25,a=r()*6.283,hc=hullC[Math.floor(r()*hullC.length)],ss=sp.s;
  W.compose(new THREE.Vector3(sp.x,sp.y+(.25+Math.abs(roll)*.25)*ss,sp.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(roll,a,pitch,'YXZ')),new THREE.Vector3(ss,ss,ss));
  part(BOXG,-Lh*.1,.35,0,Lh*.8,.75,Bh,0,0,0,hc);part(BOXG,-Lh*.1,-.05,0,Lh*.7,.35,Bh*.55,0,0,0,hc);  /* casco: costado + quilha */
  part(GEO.cone,Lh*.38,.3,0,Bh*.5,Lh*.24,.75*.6,0,0,-Math.PI/2,hc);                                  /* proa */
  part(BOXG,-Lh*.48,.45,0,.18,.85,Bh*.95,0,0,0,'#1e2226');                                           /* popa */
  if(r()<.7)part(BOXG,-Lh*.15+r()*.4,1.05,(r()-.5)*.3,Lh*.28,.65+r()*.3,Bh*.62,(r()-.5)*.3,0,(r()-.5)*.35,r()<.5?'#5a5a56':'#4a4038'); /* cabine quebrada */
  if(r()<.5&&!sp.riv)part(BOXG,-Lh*.15,1.6,0,.1,1.4,.1,(r()-.5)*.6,0,(r()-.5)*.9,'#2a2a2a');                    /* mastro torto */
  if(r()<.6)part(BOXG,Lh*.05,.78,Bh*.51,Lh*.35,.12,.05,0,0,0,'#6a3c26')}                              /* faixa de ferrugem */
 const m=mb.mesh(new THREE.MeshLambertMaterial({vertexColors:true}),false,false);if(m){m.frustumCulled=true;grp.add(m)}}
function wtrSwell(k){const u=city.waterMat&&city.waterMat.userData.wSw;if(u)u.value.set(AQ.inl[0],AQ.inl[1],k)}
function hazeShore(grp){const K=240,us=[RW/2-1.5,RW/2,RW/2+4,RW/2+8,SAND0-.5,SAND0+.5];for(let u=SAND_FLAT;u<SHORE+8;u+=2.5)us.push(u);for(let u=SHORE+8;u<=SHORE+140;u+=9)us.push(u);
 const bed=COL('#6a6248'),deep=COL('#24383a'),pos=[],col=[],uv=[],idx=[],nu=us.length;
 const hy=u=>u<RW/2?.12:u<SAND0?.2:u<=SHORE+2?beachProfile(u)+.02:seabedY(u);
 for(let k=0;k<K;k++){const a=k/K*6.2832;for(let j=0;j<nu;j++){const u=us[j],p=hazeRay(a,u),n=Math.sin(p[0]*.37)*Math.cos(p[1]*.29)*.5+Math.sin(p[0]*.11+p[1]*.13)*.5;let c;
   if(u<=SHORE)c=wetSand(hazeGroundCol(p[0],p[1]),u); /* v1 r164: mesma areia do miolo da ilha até a água (sem a faixa de terra em volta) */
   else{const y0=beachProfile(SHORE+2),f=clamp((y0-hy(u))/(y0-SEABED.floor),0,1);c=bed.clone().lerp(deep,f<.12?f/.12*.45:.45+.55*Math.pow((f-.12)/.88,.55))} /* v3 r32: escurece pela profundidade (talude) */
   pos.push(p[0],hy(u),p[1]);col.push(c.r,c.g,c.b);uv.push(p[0]/7,p[1]/7)}}
 {const E=city.ext,R=new Float32Array(K*nu);for(let i=0;i<K*nu;i++)R[i]=Math.hypot(pos[i*3]-E/2,pos[i*3+2]-E/2);city.hzShore={K,nu,us,R,hy:us.map(hy),c:E/2}} // v78: colisão da areia = a própria malha
 for(let k=0;k<K;k++){const k2=(k+1)%K;for(let j=0;j<nu-1;j++){const a=k*nu+j,b=k2*nu+j,c=a+1,d=b+1;idx.push(a,b,c,b,d,c)}} /* v1 r164: a 1ª volta (por baixo do hazeTerrain) agora desce só 8 cm em 1,5 m — antes caía 20 cm em 2 cm e a quina aparecia como risco escuro na emenda. Normais para CIMA (antes apontavam para baixo: o relevo de ondulação da areia do SURF, que só vale em chão virado para cima, sumia na praia e a areia do miolo ficava com outra textura — a "borda") */
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const m=surfPatch(causticPatch(new THREE.MeshStandardMaterial({map:worldSandTex(),vertexColors:true,roughness:1,side:THREE.DoubleSide}),SEA_Y),'sand'); /* v3 r35: mesma textura da praia (SURF) */const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;grp.add(mesh)}
function aqTick(dt){waterTick(dt);waterBoatPatches();shfxTick(dt);if(typeof floatTick==='function')floatTick(); /* v1 r159: lixo boiando (js/85) */if(AQ.seaWave){AQ.seaWave.offset.x+=dt*.004;AQ.seaWave.offset.y+=dt*.012}const M=city.M;if(M&&M.wave&&M.wave.map){M.wave.map.offset.x+=dt*.01;M.wave.map.offset.y+=dt*.006}
 // cardumes
 if(!AQ.fish){const geo=new THREE.ConeGeometry(.09,.5,5);geo.rotateZ(-Math.PI/2);AQ.fish=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({color:0x14232e,transparent:true,opacity:.6,depthWrite:false}),96);AQ.fish.frustumCulled=false;AQ.fish.count=0;scene.add(AQ.fish)}
 const fm=AQ.fish;if(!played||PL.inside||!city.ext){fm.count=0;return}const pc=PL.car||PL,cx=camMode==='top'?pc.x:camera.position.x,cz=camMode==='top'?pc.z:camera.position.z;
 {const L=AQ.schools;let w=0;for(let i=0;i<L.length;i++){const s=L[i];if(Math.hypot(s.x-cx,s.z-cz)<170)L[w++]=s}L.length=w}
 if(AQ.schools.length<4&&Math.random()<dt*2){for(let k=0;k<6;k++){const a=Math.random()*6.28,d=30+Math.random()*90,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;const sea=outDist(x,z)>SHORE+5,riv=!sea&&city.riv&&city.riv.size&&waterAt(x,z)&&riverZone(x,z)&&pollAt(x,z)<.3;
   if(!sea&&!riv)continue;if(city.lh&&lhLand(x,z))continue;const n=8+Math.floor(Math.random()*10),h=Math.random()*6.28;AQ.schools.push({x,z,y:sea?SEA_Y-.95-Math.random()*1.2:RY-.55,h,sp:1.2+Math.random()*1.6,sea,f:Array.from({length:n},()=>[(Math.random()-.5)*3,(Math.random()-.5)*2.2,Math.random()*6.28,(Math.random()-.5)*.25])});break}}
 let n=0;const T=AQ._tmp||(AQ._tmp={m4:new THREE.Matrix4(),q:new THREE.Quaternion(),e:new THREE.Euler(),one:new THREE.Vector3(1,1,1),v:new THREE.Vector3()}),m4=T.m4,q=T.q,e=T.e,one=T.one,v=T.v;
 for(const s of AQ.schools){s.h+=(Math.sin(simT*.3+s.x)*.25)*dt;let nx=s.x+Math.cos(s.h)*s.sp*dt,nz=s.z+Math.sin(s.h)*s.sp*dt;const ok=s.sea?outDist(nx+Math.cos(s.h)*4,nz+Math.sin(s.h)*4)>SHORE+4&&!(city.lh&&lhLand(nx,nz)):(waterAt(nx+Math.cos(s.h)*3,nz+Math.sin(s.h)*3)&&riverZone(nx+Math.cos(s.h)*3,nz+Math.sin(s.h)*3));
  if(!ok)s.h+=Math.PI*(.6+Math.random()*.4)*dt*6;else{s.x=nx;s.z=nz}
  const ca=Math.cos(s.h),sa=Math.sin(s.h);for(const f of s.f){if(n>=96)break;const w=Math.sin(simT*3+f[2])*.35,lx=f[0]+w,lz=f[1];v.set(s.x+ca*lx-sa*lz,s.y+f[3],s.z+sa*lx+ca*lz);e.set(0,-s.h+Math.sin(simT*6+f[2])*.25,0);q.setFromEuler(e);m4.compose(v,q,one);fm.setMatrixAt(n++,m4)}}
 fm.count=n;fm.instanceMatrix.needsUpdate=true}


