'use strict';
/* v1 r195 · JANELAS COM INTERIOR (IWIN) — José: "as janelas de fora poderiam ganhar o efeito de reflexo, talvez um
   paralaxe de uma foto do interior… a foto é permanente, um .png salvo no zip".
   - Cada interior tem UMA foto fixa em tex/interiores/<tipo>.png (512×256, tirada de dentro, da porta para o fundo, com a
     câmera reta, FOV 50 desde a r202; refazer com tools/iwin-capture.js). No loading as fotos viram um atlas 4×4
     (2048×1024) e um material só (MeshBasic + remendo): TODAS as janelas com interior da cidade = 1 malha, 1 desenho.
   - Paralaxe (v1 r202): a foto é um cenário plano P = D·0,3 (1,5–5 m) atrás do vidro, na proporção dela (2:1) e maior que a
     janela (de frente aparece ~70%), com o ângulo rasante limitado. (A caixa do tamanho da janela da r200 virava túnel.)
   - Vidro: reflexo do céu (cores do skyMat), silhueta de prédios no horizonte e brilho do sol, com Fresnel; de dia o
     interior fica mais escuro e o reflexo mais forte, à noite o interior acende (a foto é do salão iluminado).
   - Mundos: Synthwave = interior puxado para o roxo/rosa; Invertido = interior apagado, mofado e avermelhado (lá os
     interiores estão abandonados, v2 r17).
   Onde entra uma janela: iwinAdd/iwinF dentro da montagem do prédio (buildChunk e afins) — só registra; a malha nasce no
   iwinBuild, no fim do generateCity (antes dos lotes). Desligar: IWIN.on=false (antes de gerar a cidade) ou DEBUG ›
   "Janelas com interior". Gráficos › Reflexo e cômodos nas janelas (fxK.z) desliga o paralaxe e o reflexo (foto chapada). */
const IWIN={on:true,COLS:4,ROWS:4,CW:512,CH:256,
 K:{shop:0,ammo:1,bank:2,casino:3,club:4,motel:5,burger:6,mall:7,pawn:8,jail:9},
 tex:null,canvas:null,mat:null,mesh:null,ready:null,loaded:0,n:0,
 U:{iwTex:{value:null},iwSt:{value:0}}};
function iwinLoad(){if(IWIN.ready)return IWIN.ready;
 const c=document.createElement('canvas');c.width=IWIN.COLS*IWIN.CW;c.height=IWIN.ROWS*IWIN.CH;const g=c.getContext('2d');g.fillStyle='#202428';g.fillRect(0,0,c.width,c.height);IWIN.canvas=c;
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.flipY=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;IWIN.tex=t;IWIN.U.iwTex.value=t;
 const v=typeof BUILD_TAG!=='undefined'?BUILD_TAG:'';
 IWIN.ready=Promise.all(Object.entries(IWIN.K).map(([k,i])=>new Promise(res=>{const im=new Image();
  im.onload=()=>{const x=(i%IWIN.COLS)*IWIN.CW,y=Math.floor(i/IWIN.COLS)*IWIN.CH;g.imageSmoothingQuality='high';g.drawImage(im,x,y,IWIN.CW,IWIN.CH);IWIN.loaded++;res(true)};
  im.onerror=()=>{console.warn('[iwin] faltou foto',k);res(false)};im.src='tex/interiores/'+k+'.png?v='+v}))).then(()=>{t.needsUpdate=true});
 return IWIN.ready}
const IWIN_GLSL=`uniform sampler2D iwTex;uniform float iwSt,night,sunDim;uniform vec3 top,hor,sunDir;varying vec3 vIwW,vIwN;varying vec4 vIwA,vIwB,vIwC;varying vec2 vIwUv;
 float iwHs(float x){return fract(sin(x*91.17)*43758.55);}
 vec3 iwinColor(){
  vec3 N=normalize(vIwN),T=normalize(vec3(N.z,0.,-N.x)),B=vec3(0.,1.,0.),V=normalize(vIwW-cameraPosition);
  vec2 hs=vIwA.zw;float D=vIwA.y,f=vIwB.x,on=step(.5,fxK.z);
  vec2 p=(vIwUv*2.-1.)*hs;
  /* v1 r202 (José: "ângulo muito aberto, estranho"): a caixa do tamanho da janela virava túnel (paredes esticadas a partir da
     borda do vidro, piso enorme vendo de cima). Agora a foto é um cenário plano P metros atrás do vidro, na proporção certa
     (2:1, sem esticar), maior que a janela (de frente aparece ~70% dela) e com o ângulo rasante limitado: desliza como
     um salão de verdade visto de fora, sem distorcer. */
  vec3 d=vec3(dot(V,T),dot(V,B),max(-dot(V,N),.05));vec2 sl=clamp(d.xy/d.z,vec2(-1.2),vec2(1.2));
  /* v1 r203: janelas vizinhas da mesma fachada dividem UMA foto (vIwC = deslocamento da janela no grupo e meio-tamanho do grupo) */
  float P=clamp(D*.3,1.5,5.);vec2 q=p+vIwC.xy+sl*P*on;float k=vIwB.w; /* meia-altura da foto em metros no plano (iwinBuild, v1 r204) */
  vec2 pu=.5+.5*vec2(q.x/(2.*k),q.y/k);
  float cell=vIwA.x,col=mod(cell,4.),row=floor(cell/4.+.01);vec2 sc=vec2(.25,.25);
  vec2 uvA=(vec2(col,row)+vec2(clamp(pu.x,.004,.996),1.-clamp(pu.y,.004,.996)))*sc;
  vec2 g=vIwUv*.5;vec3 inn=textureGrad(iwTex,uvA,dFdx(g)*sc,dFdy(g)*sc).rgb;
  /* sombra do vão (o vidro fica recuado na parede) e borda da foto apagada se o ângulo passar dela */
  {vec2 ee=min(vIwUv,1.-vIwUv)*hs*2.;inn*=mix(.55,1.,smoothstep(.0,.35,min(ee.x,ee.y)));vec2 oo=max(-pu,pu-1.);inn*=1.-.6*smoothstep(0.,.08,max(oo.x,oo.y));}
  if(iwSt>1.5){float l=dot(inn,vec3(.3,.59,.11));inn=mix(vec3(l),vec3(.42,.18,.16)*l*1.6,.55)*(.38+.06*sin(vIwW.x*.7+vIwW.z*.3));}
  else if(iwSt>.5)inn*=vec3(1.05,.78,1.18);
  float nk=clamp(night,0.,1.),dk=1.-nk;
  inn*=mix(.6,1.08,nk);
  /* vidro: céu refletido + silhueta de prédios no horizonte + brilho do sol */
  vec3 Rf=reflect(V,N);float az=atan(Rf.x,Rf.z)*4.5,hb=.05+.2*iwHs(floor(az)+cell*7.)*step(.25,iwHs(floor(az)+3.1));
  vec3 sky=mix(hor,top,smoothstep(0.,.5,Rf.y));vec3 rf=Rf.y>hb?sky:mix(hor*.32,hor*.22,step(.5,fract(az*3.)));rf=mix(rf,hor*.3,smoothstep(.02,-.2,Rf.y));
  float cosT=clamp(-dot(V,N),0.,1.),fr=.04+.96*pow(1.-cosT,5.);
  float rk=(mix(.07,.3,dk)+fr*mix(.45,.8,dk))*mix(.55,1.,on);
  vec3 o=mix(inn,rf,clamp(rk,0.,.92))+vec3(1.,.92,.8)*pow(max(dot(Rf,normalize(sunDir)),0.),260.)*2.5*dk*sunDim*on;
  if(vIwB.z>.5)o=mix(vec3(.025,.022,.02),rf*.5,clamp(fr*1.5,0.,.6)); /* queimado: vidro preto de fuligem, só o reflexo */
  /* moldura e montantes (alumínio escuro) */
  vec2 e=min(vIwUv,1.-vIwUv)*hs*2.;float fw=.06,mull=vIwB.y;
  float m=mull>.5?abs(fract(vIwUv.x*(mull+1.)+.5)-.5)/(mull+1.)*hs.x*4.:9.;
  float fr2=min(min(e.x,e.y),m);if(fr2<fw){vec3 al=mix(vec3(.16,.17,.19),vec3(.3,.31,.33),.5+.5*dot(N,normalize(vec3(.3,.8,.5))));if(iwSt>1.5)al*=vec3(.7,.55,.5);o=al*(fr2<fw*.35?.75:1.)*mix(.75,1.,dk);}
  return o;}`;
function iwinMat(){if(IWIN.mat)return IWIN.mat;iwinLoad();
 const m=new THREE.MeshBasicMaterial({color:0xffffff});m.userData.cached=true;m.userData.iwin=true;
 m.onBeforeCompile=(sh)=>{const K=skyMat.uniforms;Object.assign(sh.uniforms,{iwTex:IWIN.U.iwTex,iwSt:IWIN.U.iwSt,fxK:SHFX.U.fxK,top:K.top,hor:K.hor,sunDir:K.sunDir,night:K.night,sunDim:K.sunDim});
  sh.vertexShader='attribute vec4 iwA,iwB,iwC;varying vec3 vIwW,vIwN;varying vec4 vIwA,vIwB,vIwC;varying vec2 vIwUv;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 {vec4 iwP=vec4(transformed,1.);
 #ifdef USE_BATCHING
  iwP=batchingMatrix*iwP;
 #endif
 vIwW=(modelMatrix*iwP).xyz;vIwN=normalize(mat3(modelMatrix)*normal);vIwA=iwA;vIwB=iwB;vIwC=iwC;vIwUv=uv;}`);
  sh.fragmentShader=(sh.fragmentShader.includes('uniform vec4 fxK;')?'':'uniform vec4 fxK;\n')+IWIN_GLSL+'\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=iwinColor();')};
 m.customProgramCacheKey=()=>'iwin3';
 IWIN.mat=m;return m}
/* registra uma janela: centro (x,y,z) na face de fora do vidro, normal para fora (nx,nz), largura w e altura h (m).
   o.D = fundo da sala (m), o.f = fração da foto que é parede do fundo, o.mull = montantes verticais.
   o.grp = grupo: janelas com o mesmo grupo (mesma fachada) mostram pedaços de UMA foto só (v1 r203).
   o.key = nome único: chamar de novo com a mesma chave só troca o estado (o.dead = vidro queimado/apagado, ex.: posto que explodiu). */
function iwinAdd(kind,x,y,z,nx,nz,w,h,o){if(!IWIN.on||!city)return;const i=IWIN.K[kind];if(i===undefined)return;o=o||{};
 if(![x,y,z,nx,nz,w,h].every(Number.isFinite))return;const L=city.iwinList||(city.iwinList=[]);const l=Math.hypot(nx,nz)||1;
 if(o.key){const q=L.find(r=>r.key===o.key);if(q){iwinSetDead(q,!!o.dead);return q}}
 const q={i,x,y,z,nx:nx/l,nz:nz/l,w,h,D:o.D||8,f:o.f||.5,mull:o.mull||0,key:o.key||null,grp:o.grp||null,zoom:o.zoom||null,kmin:o.kmin||0,dead:!!o.dead,k:L.length};L.push(q);return q}
/* vidro apagado (queimado) ou de volta, sem remontar a malha: só o atributo da janela */
function iwinSetDead(q,dead){if(!q||q.dead===dead)return;q.dead=dead;const me=IWIN.mesh;if(!me||me.userData.city!==city)return;const a=me.geometry.getAttribute('iwB');for(let j=0;j<4;j++)a.setZ(q.k*4+j,dead?1:0);a.needsUpdate=true}
/* atalho na moldura de fachada F (LF do buildChunk): u = centro ao longo da fachada, v = linha da parede, y0..y1 = peitoril e verga */
function iwinF(kind,F,u,v,y0,y1,w,o){const p=F.pt(u,v-((o&&o.out)||.03));iwinAdd(kind,p[0],(y0+y1)/2,p[1],F.nrm[0],F.nrm[1],w,y1-y0,o)}
function iwinBuild(){if(IWIN.mesh){if(IWIN.mesh.parent)IWIN.mesh.parent.remove(IWIN.mesh);IWIN.mesh.geometry.dispose();IWIN.mesh=null}
 const L=city.iwinList||[];IWIN.n=L.length;IWIN.U.iwSt.value=S.style==='inverted'?2:city.st&&city.st.synth?1:0;
 if(!IWIN.on||!L.length||!city.group)return null;
 const n=L.length,P=new Float32Array(n*12),Nn=new Float32Array(n*12),UV=new Float32Array(n*8),A=new Float32Array(n*16),Bb=new Float32Array(n*16),Cc=new Float32Array(n*16),I=[];
 /* grupos (o.grp): mesma foto espalhada pelas janelas do grupo, medida ao longo da fachada (T) e na altura */
 const G=new Map();const gk=q=>q.grp+'|'+Math.round(q.nx*8)+','+Math.round(q.nz*8);for(const q of L){if(!q.grp)continue;const tx=q.nz,tz=-q.nx,t=q.x*tx+q.z*tz;let g=G.get(gk(q));if(!g)G.set(gk(q),g={t0:1e9,t1:-1e9,y0:1e9,y1:-1e9});g.t0=Math.min(g.t0,t-q.w/2);g.t1=Math.max(g.t1,t+q.w/2);g.y0=Math.min(g.y0,q.y-q.h/2);g.y1=Math.max(g.y1,q.y+q.h/2)}
 L.forEach((q,k)=>{const tx=q.nz,tz=-q.nx,hw=q.w/2,hh=q.h/2,g=q.grp&&G.get(gk(q)),gc=g?[q.x*tx+q.z*tz-(g.t0+g.t1)/2,q.y-(g.y0+g.y1)/2,(g.t1-g.t0)/2,(g.y1-g.y0)/2]:[0,0,hw,hh],cs=[[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]],
  /* tamanho da foto (v1 r204, José: "muito zoom"): o.zoom='cobre' = a foto cobre o grupo com ~70% à vista (r202/r203, BURGÃO e banco aprovados);
     padrão = escala de cena: ~2 m de meia-altura (gente em tamanho de gente), alargada só se o grupo for mais largo que a foto */
  pk=q.zoom==='cobre'?Math.max(gc[2]*.5,gc[3])/.7:Math.max(q.kmin||2,gc[2]*.5/.97,gc[3]/.97);
  cs.forEach(([a,b,u,v],j)=>{const o=k*4+j;P.set([q.x+tx*hw*a,q.y+hh*b,q.z+tz*hw*a],o*3);Nn.set([q.nx,0,q.nz],o*3);UV.set([u,v],o*2);A.set([q.i,q.D,hw,hh],o*4);Bb.set([q.f,q.mull,q.dead?1:0,pk],o*4);Cc.set(gc,o*4)});
  const b=k*4;I.push(b,b+1,b+2,b,b+2,b+3)});
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(Nn,3));geo.setAttribute('uv',new THREE.BufferAttribute(UV,2));
 geo.setAttribute('iwA',new THREE.BufferAttribute(A,4));geo.setAttribute('iwB',new THREE.BufferAttribute(Bb,4));geo.setAttribute('iwC',new THREE.BufferAttribute(Cc,4));geo.setIndex(I);geo.computeBoundingSphere();
 const me=new THREE.Mesh(geo,iwinMat());me.name='iwin';me.userData.noBatch=true; /* fora dos lotes: 1 malha para a cidade toda = 1 desenho */
 me.userData.city=city;me.matrixAutoUpdate=false;me.updateMatrix();city.group.add(me);IWIN.mesh=me;return me}
/* guardião da pré-carga: o programa nasce no loading (js/56 chama) e o material nunca leva dispose (userData.cached) */
function iwinPreMeshes(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array([0,0,1,0,0,1,0,0,1]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(6),2));
 g.setAttribute('iwA',new THREE.BufferAttribute(new Float32Array(12),4));g.setAttribute('iwB',new THREE.BufferAttribute(new Float32Array(12),4));g.setAttribute('iwC',new THREE.BufferAttribute(new Float32Array(12),4));
 const m=new THREE.Mesh(g,iwinMat());m.position.set(0,-500,0);m.frustumCulled=false;return[m]}
iwinLoad();
