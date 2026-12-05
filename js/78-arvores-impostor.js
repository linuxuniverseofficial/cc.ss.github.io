'use strict';
/* v1 r100 (José) · ÁRVORES-IMPOSTOR: todas as árvores e coqueiros da cidade, da roça e da mata viram impostores octaédricos
   dos modelos detalhados do gerador (tools/arvores: copa, outono, coqueiro, pinheiro; arbusto ainda sem uso).
   Cada tipo = um atlas 12×12 de "fotos" da metade de cima (tex/arvores/<tipo>_cor.webp = cor + transparência,
   <tipo>_normal.webp = normal do objeto + profundidade). No jogo cada árvore é um quadrado virado para a câmera; o shader escolhe
   as 3 fotos mais próximas da direção de onde a câmera olha e mistura (pesos do triângulo da grade, como a lib agargaro, MIT).
   - Onde nascem: treeRaw (js/11) chama timpAdd no lugar de montar tronco+copa no lote. O R() é consumido IGUAL ao de antes (o lote
     velho é montado num MB descartável), então a cidade da seed não muda. Mundo Invertido continua com a árvore morta de antes.
   - Desenho: uma malha por tipo e por "faz sombra" (mata não faz sombra, como antes), dentro do city.group (entra no cache de
     sombra estática). Sombra: customDepthMaterial com o mesmo vértice (o quadrado vira para a câmera da sombra = silhueta certa).
   - Cor por instância (Synthwave = verde-azulado; leve variação de tom), giro e tamanho por instância (sorteio próprio pela posição).
   - Cair: breakTree esconde a instância (tamanho 0) e solta dois cartões cruzados com a foto de lado (timpFallMesh); o debris volta a
     instância depois. Vento: o topo balança com o mesmo WIND das plantas.
   - Pré-carga: texturas carregadas no loading (timpFinish, aguardado pelo preloadCityRegions), programas compilados por timpPreMeshes
     (miscPreload). DEBUG: entram na chave 'veg'. Desligar e voltar às árvores antigas: TIMP.on=false antes de gerar a cidade. */
const TIMP={on:true,N:10,types:['copa','outono','coqueiro','pinheiro','arbusto','alga','milho','pedra','rocha','tronco','toco','galhos','junco','aguape','capim','flores','sebe','lixo','seca','vaso'],meta:null,tex:{},ready:null,mats:{},dmats:{},fall:{},U:{tm:{value:0}},
 leaf:{copa:0x4d8a34,outono:0xd9822e,pinheiro:0x2f5a3a,coqueiro:null}};
TIMP.meta={copa:{R:4.8677,center:[-.1754,4.5962,.1634],height:9.251,wr:3.3},outono:{R:4.8677,center:[-.1754,4.5962,.1634],height:9.251,wr:3.3},
 coqueiro:{R:5.5551,center:[-.6313,4.8876,-.0362],height:8.702,trunk:7.1,wr:4.5},pinheiro:{R:5.6682,center:[.0564,3.7884,-.0128],height:8.841,wr:2.8},
 arbusto:{R:1.8776,center:[-.1091,.8778,-.0406],height:1.9,wr:1.7},alga:{R:1.5939,center:[.2244,1.2867,-.1704],height:2.7,wr:1},milho:{R:1.5367,center:[-.084,1.2647,.0322],height:2.55,wr:.9},
 /* v1 r110: peças de cenário (wr = raio horizontal do modelo) */
 pedra:{R:.5829,center:[-.025,.081,.03],height:.65,wr:.55},rocha:{R:1.8185,center:[.267,.202,.084],height:1.6,wr:1.6},tronco:{R:1.661,center:[.002,.413,.066],height:.9,wr:1.65},
 toco:{R:.8471,center:[.02,.241,.036],height:.75,wr:.75},galhos:{R:1.2181,center:[.059,.042,0],height:.45,wr:.9},junco:{R:1.2007,center:[-.079,.898,.065],height:2.1,wr:.45},
 aguape:{R:.5513,center:[.019,.123,.007],height:.5,wr:.45},capim:{R:1.0247,center:[.101,.483,-.109],height:1.3,wr:.6},flores:{R:.6661,center:[.037,.235,.017],height:.55,wr:.45},
 sebe:{R:1.0802,center:[.028,.531,-.017],height:1.1,wr:.8},lixo:{R:1.3458,center:[.044,.38,.02],height:1,wr:.9},seca:{R:3.6249,center:[.104,2.627,.527],height:6.076,wr:2.6},
 vaso:{R:.7145,center:[.036,.671,.028],height:1.3,wr:.35}}
TIMP.MAX=2048;TIMP.freeCpu=true;TIMP.all=new Set();
TIMP.SMALL=new Set(['pedra','rocha','tronco','toco','galhos','junco','aguape','capim','flores','sebe','lixo','vaso']); /* atlas 1024² (normal 512²) */; /* = tex/arvores/arvores.json (gerado pelo tools/arvores/bake.cjs) */
function timpLoad(){if(TIMP.ready)return TIMP.ready;const mob=typeof IS_MOBILE!=='undefined'&&IS_MOBILE;
 const one=(url,size)=>new Promise(res=>{const im=new Image();im.onload=()=>{let src=im;if(size&&im.width>size){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,size,size);src=c}
  const t=new THREE.Texture(src);t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;
  t._timpSrc=[url,size];if(TIMP.freeCpu)t.onUpdate=timpFreeCpu;TIMP.all.add(t);res(t)};
  im.onerror=()=>{console.warn('[arvores] faltou',url);res(null)};im.src=url+'?v='+(typeof BUILD_TAG!=='undefined'?BUILD_TAG:'')});
 TIMP.ready=Promise.all(TIMP.types.map(k=>Promise.all([one('tex/arvores/'+k+'_cor.webp',TIMP.SMALL.has(k)?(mob?512:0):mob?(k==='arbusto'||k==='alga'||k==='milho'||k==='seca'?512:1024):TIMP.MAX),one('tex/arvores/'+k+'_normal.webp',mob?(TIMP.SMALL.has(k)?256:512):0)]).then(([a,n])=>{TIMP.tex[k]={a,n};timpU(k)})));
 return TIMP.ready}
/* v1 r142 (José: "as duas coisas") · MEMÓRIA DOS IMPOSTORES. Antes: 20 tipos, 40 texturas = 412 MB de pixels na RAM (a imagem
   decodificada fica presa à textura) + 549 MB de VRAM com mipmaps; só os 4 atlas 4096 (copa, outono, coqueiro, pinheiro) eram 340 MB.
   1) TIMP.MAX: no PC nenhum atlas de cor passa de 2048 (os arquivos 4096 continuam em tex/arvores; é reduzido no carregamento).
      Voltar à nitidez da r101: TIMP.MAX=0 antes do loading.
   2) TIMP.freeCpu: depois de enviar à GPU (onUpdate do three, no loading via timpFinish→initTexture) a textura troca a imagem por
      um marcador {width,height,complete:false}; a cópia na RAM fica livre para o coletor. Se o WebGL perder o contexto, o three
      não tem de onde reenviar: timpReloadAll() recarrega as imagens (ouvinte de 'webglcontextrestored' abaixo).
      Desligar: TIMP.freeCpu=false antes do loading. */
function timpFreeCpu(t){const im=t.image;if(!im||im.complete===false)return;t.image={width:im.width,height:im.height,complete:false,_timpStub:true}}
function timpReloadAll(){for(const t of TIMP.all){const s=t._timpSrc;if(!s||!t.image||!t.image._timpStub)continue;const [url,size]=s;const im=new Image();
 im.onload=()=>{let src=im;if(size&&im.width>size){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,size,size);src=c}t.image=src;t.needsUpdate=true};
 im.src=url+'?v='+(typeof BUILD_TAG!=='undefined'?BUILD_TAG:'')}}
try{if(typeof canvas!=='undefined'&&canvas&&canvas.addEventListener)canvas.addEventListener('webglcontextrestored',()=>{try{timpReloadAll()}catch(e){console.warn('[arvores] recarga',e)}})}catch(e){}
try{timpLoad()}catch(e){console.warn('[arvores]',e)}
/* ---------- shader ---------- */
const TIMP_CULL={value:1}; /* v1 r161: corte por instância na GPU (timpOut); TIMP_CULL.value=0 desliga na hora, sem recompilar */
const TIMP_VS=`attribute vec4 iP;attribute vec4 iT;attribute float iV;uniform float tN,tR,wTime,wAmp;uniform vec3 tC;uniform vec2 wDir;
varying vec2 vF0,vF1,vF2,vU0,vU1,vU2;varying vec3 vWt,vTint,vR0,vR1,vR2;varying float vYaw;uniform float tK;uniform vec3 tTint;uniform vec2 tCrop;
vec3 timpHemi(vec2 g){vec3 d=vec3(g.x-g.y,0.,-1.+g.x+g.y);d.y=1.-abs(d.x)-abs(d.z);return normalize(d);}
/* v1 r161: corte por instância na GPU (José: "esconder as cópias fora da tela"). A esfera da instância fora da câmera (a da tela ou a da
   sombra: vale para as duas passadas) volta o centro nos 4 cantos = quadrado de área zero, sem rodar o resto do shader (asin, 3 fotos).
   Teste nos planos do recorte: |c| > w + raio×|gradiente do plano| (cota de cima, serve para perspectiva e ortográfica). tCul=0 desliga. */
uniform float tCul;
bool timpOut(vec3 C,float r){if(tCul<.5)return false;vec4 c=projectionMatrix*(modelViewMatrix*vec4(C,1.));mat4 P=projectionMatrix;
 vec3 k=vec3(abs(P[0][0])+abs(P[2][0]),abs(P[1][1])+abs(P[2][1]),abs(P[2][2]))+abs(P[2][3]);return any(greaterThan(abs(c.xyz),vec3(c.w)+r*k));}
vec2 timpUV(vec3 P,vec2 F){vec3 d=timpHemi(F/(tN-1.));vec3 up=d.y>.999?vec3(-1.,0.,0.):vec3(0.,1.,0.);vec3 r=normalize(cross(up,d));vec3 u=cross(d,r);return vec2(dot(P,r),dot(P,u))/(2.*tR)+.5;}
vec3 timpPos(){float sc=iP.w,sv=iV*step(1e-4,sc),cy=cos(iT.x),sy=sin(iT.x);vYaw=iT.x;vTint=iT.yzw;
 vec3 Cw=iP.xyz+vec3((tC.x*cy+tC.z*sy)*sc,tC.y*sv,(-tC.x*sy+tC.z*cy)*sc);if(timpOut(Cw,tR*max(sc,sv)*1.25+4.))return Cw; /* vento dobra a copa até ~4 m */vec3 toC=cameraPosition-Cw;
 vec3 L=vec3((toC.x*cy-toC.z*sy)/max(sc,1e-4),toC.y/max(sv,1e-4),(toC.x*sy+toC.z*cy)/max(sc,1e-4));vec3 dv=normalize(L+vec3(0.,1e-5,0.));
 /* v1 r103: de perto a árvore fica em pé no chão (só gira em volta do tronco): a inclinação da câmera usada para escolher as fotos e
    virar o quadrado é limitada a ~20° perto (12 m) e libera até olhar de cima longe (70 m). Antes o quadrado seguia a câmera na vertical
    e, de perto, trocava para as fotos de cima = árvore "deformando e levantando". */
 float tD=length(toC),mE=mix(.35,1.5707,smoothstep(12.,70.,tD));vec2 hz=dv.xz;float hl=length(hz);hz=hl>1e-4?hz/hl:vec2(0.,1.);
 float tEl=clamp(asin(clamp(dv.y,-1.,1.)),0.,mE);vec3 dc=vec3(hz.x*cos(tEl),sin(tEl),hz.y*cos(tEl));
 vec3 dh=normalize(dc+vec3(0.,1e-4,0.));vec3 o=dh/(abs(dh.x)+abs(dh.y)+abs(dh.z));
 vec2 gp=clamp(vec2(o.x+o.z+1.,o.z-o.x+1.)*.5,0.,1.)*(tN-1.);vec2 f0=min(floor(gp),vec2(tN-2.));vec2 fr=gp-f0;
 if(fr.x+fr.y<=1.){vF0=f0;vF1=f0+vec2(1.,0.);vF2=f0+vec2(0.,1.);vWt=vec3(1.-fr.x-fr.y,fr.x,fr.y);}else{vF0=f0+vec2(1.);vF1=f0+vec2(0.,1.);vF2=f0+vec2(1.,0.);vWt=vec3(fr.x+fr.y-1.,1.-fr.x,1.-fr.y);}
 vWt=vWt*vWt*vWt;vWt/=max(vWt.x+vWt.y+vWt.z,1e-5); /* r101: a foto mais próxima pesa mais (menos borrão da mistura) */
 vec3 bu=abs(dc.y)>.999?vec3(-1.,0.,0.):vec3(0.,1.,0.);vec3 br=normalize(cross(bu,dc));vec3 bup=cross(dc,br);
 vec3 Pl=(position.x*br+position.y*bup)*tR;vU0=timpUV(Pl,vF0);vU1=timpUV(Pl,vF1);vU2=timpUV(Pl,vF2);
 vec3 Pw=vec3((Pl.x*cy+Pl.z*sy)*sc,Pl.y*sv,(-Pl.x*sy+Pl.z*cy)*sc)+Cw;
 float hg=max(0.,Pw.y-iP.y-1.6*sc);Pw.xz+=wDir*hg*hg*.018*wAmp*(.6+.4*sin(wTime*2.3+iP.x*.13+iP.z*.07))/max(sc,.4);
 return Pw;}
#ifdef USE_INSTANCING
/* v1 r109: variante por instanceMatrix (milharal: cada pé inclina/deita, rotação completa); tK = escala do modelo, tTint = tom do mundo */
vec3 timpPosI(){mat3 R3=mat3(instanceMatrix)*tK;vec3 O=instanceMatrix[3].xyz;vec3 Cw=O+R3*tC;if(timpOut(Cw,tR*max(length(R3[0]),max(length(R3[1]),length(R3[2])))*1.25+.5))return Cw;vec3 toC=cameraPosition-Cw;
 vec3 L=inverse(R3)*toC;vec3 dv=normalize(L+vec3(0.,1e-5,0.));vR0=normalize(R3[0]);vR1=normalize(R3[1]);vR2=normalize(R3[2]);vTint=tTint;vYaw=0.;
 float tD=length(toC),mE=mix(.35,1.5707,smoothstep(8.,45.,tD));vec2 hz=dv.xz;float hl=length(hz);hz=hl>1e-4?hz/hl:vec2(0.,1.);
 float tEl=clamp(asin(clamp(dv.y,-1.,1.)),0.,mE);vec3 dc=vec3(hz.x*cos(tEl),sin(tEl),hz.y*cos(tEl));
 vec3 dh=normalize(dc+vec3(0.,1e-4,0.));vec3 o=dh/(abs(dh.x)+abs(dh.y)+abs(dh.z));
 vec2 gp=clamp(vec2(o.x+o.z+1.,o.z-o.x+1.)*.5,0.,1.)*(tN-1.);vec2 f0=min(floor(gp),vec2(tN-2.));vec2 fr=gp-f0;
 if(fr.x+fr.y<=1.){vF0=f0;vF1=f0+vec2(1.,0.);vF2=f0+vec2(0.,1.);vWt=vec3(1.-fr.x-fr.y,fr.x,fr.y);}else{vF0=f0+vec2(1.);vF1=f0+vec2(0.,1.);vF2=f0+vec2(1.,0.);vWt=vec3(fr.x+fr.y-1.,1.-fr.x,1.-fr.y);}
 vWt=vWt*vWt*vWt;vWt/=max(vWt.x+vWt.y+vWt.z,1e-5);
 vec3 bu=abs(dc.y)>.999?vec3(-1.,0.,0.):vec3(0.,1.,0.);vec3 br=normalize(cross(bu,dc));vec3 bup=cross(dc,br);
 /* v1 r113: quadrado recortado no tamanho do pé (largura tCrop.x, altura tCrop.y do raio) quando visto de lado: o pé deitado
    no chão cobria um quadrado de ~5,6 m quase todo transparente, e dezenas deles se empilhavam no mesmo pixel (GPU). */
 float tCr=sin(tEl);vec3 Pl=(position.x*mix(tCrop.x,1.,tCr)*br+position.y*mix(tCrop.y,1.,tCr)*bup)*tR;vU0=timpUV(Pl,vF0);vU1=timpUV(Pl,vF1);vU2=timpUV(Pl,vF2);
 return Cw+R3*Pl;}
#endif`;
const TIMP_FS=`uniform sampler2D tAl,tNd;uniform float tN;varying vec2 vF0,vF1,vF2,vU0,vU1,vU2;varying vec3 vWt,vTint,vR0,vR1,vR2;varying float vYaw;
vec4 timpS(sampler2D t,vec2 F,vec2 u){vec2 c=clamp(u,.004,.996);float ins=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);vec4 v=texture2D(t,(F+c)/tN);v.a*=ins;return v;}
vec4 timpSB(sampler2D t,vec2 F,vec2 u,float b){vec2 c=clamp(u,.004,.996);return texture2D(t,(F+c)/tN,b);}
vec4 timpAl(){return timpS(tAl,vF0,vU0)*vWt.x+timpS(tAl,vF1,vU1)*vWt.y+timpS(tAl,vF2,vU2)*vWt.z;}`;
function timpU(k){const u=TIMP.u||(TIMP.u={});if(!u[k]){const M=TIMP.meta[k];u[k]={tN:{value:TIMP.N},tR:{value:M.R},tC:{value:new THREE.Vector3(...M.center)},tAl:{value:null},tNd:{value:null}}}
 const T=TIMP.tex[k];if(T){u[k].tAl.value=T.a;u[k].tNd.value=T.n}return u[k]}
function timpPatch(sh,k,depth,inst){Object.assign(sh.uniforms,timpU(k));if(!sh.uniforms.tK)sh.uniforms.tK={value:1};if(!sh.uniforms.tTint)sh.uniforms.tTint={value:new THREE.Vector3(1,1,1)};if(!sh.uniforms.tCrop)sh.uniforms.tCrop={value:new THREE.Vector2(1,1)};sh.uniforms.tCul=TIMP_CULL;
 if(typeof windUniforms==='function')windUniforms(sh);else Object.assign(sh.uniforms,{wTime:{value:0},wAmp:{value:0},wDir:{value:new THREE.Vector2(1,0)}});
 sh.vertexShader=TIMP_VS+'\n'+sh.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>',inst?'vec3 transformed=timpPosI();':'vec3 transformed=timpPos();');
 if(inst)sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','vec4 mvPosition=modelViewMatrix*vec4(transformed,1.0);gl_Position=projectionMatrix*mvPosition;')
  .replace('#include <worldpos_vertex>','vec4 worldPosition=modelMatrix*vec4(transformed,1.0);'); /* a posição já sai no mundo: sem aplicar instanceMatrix de novo */
 let fs=TIMP_FS+'\n'+sh.fragmentShader;
 if(depth)fs=fs.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(timpAl().a<.5)discard;');
 else fs=fs.replace('#include <map_fragment>',`vec4 tal=timpAl();if(tal.a<.5)discard;
   /* r108 PBR: folha × tronco pela cor da foto; oclusão pela profundidade gravada no atlas (miolo/fundo da copa mais escuro) */
   float tLeaf=clamp((tal.g-max(tal.r,tal.b))*7.,0.,1.);
   float tDep=timpS(tNd,vF0,vU0).a*vWt.x+timpS(tNd,vF1,vU1).a*vWt.y+timpS(tNd,vF2,vU2).a*vWt.z;
   float tAO=1.-.42*smoothstep(.38,.78,tDep);
   /* v1 r114: PBR tirado da própria foto da folha — o pixel escuro da foto é vão entre folhas (oclusão extra) e o claro é folha
      virada para fora (um pouco menos áspera). Antes: folha quase lisa (.6) = brilho de sol espalhado em pontinhos/riscos. */
   float tLum=dot(tal.rgb,vec3(.3,.59,.11));tAO*=mix(.72,1.,smoothstep(.04,.3,tLum));
   /* r114: tom "de outono" (vermelho > verde) tinge a FOLHA de verdade: a foto verde vira cinza claro antes de levar o tom */
   ${inst?'float tAu=clamp((vColor.r/max(vColor.g,.01)-1.)*4.,0.,1.)*tLeaf; /* milho: tom pela cor da instância */':'float tAu=clamp((vTint.r/max(vTint.g,.01)-1.12)*2.2,0.,1.)*tLeaf;'}vec3 tBase=mix(tal.rgb,vec3(tLum*1.45),tAu);
   diffuseColor.rgb*=tBase*vTint*tAO;`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(.96,mix(.92,.8,smoothstep(.15,.45,tLum)),tLeaf);')
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   /* contraluz barato: borda da folha clareia com a luz ambiente (luz atravessando a folha) */
   float tRim=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*tRim*.45*tLeaf;`)
  .replace('#include <normal_fragment_begin>',`float faceDirection=1.0;vec3 tn=(timpSB(tNd,vF0,vU0,1.2).xyz*vWt.x+timpSB(tNd,vF1,vU1,1.2).xyz*vWt.y+timpSB(tNd,vF2,vU2,1.2).xyz*vWt.z)*2.-1.; /* r114: normal um nível de mip mais suave (sem pontilhado) */
   float tcy=cos(vYaw),tsy=sin(vYaw);vec3 tnw=${inst?'normalize(vR0*tn.x+vR1*tn.y+vR2*tn.z)':'vec3(tn.x*tcy+tn.z*tsy,tn.y,-tn.x*tsy+tn.z*tcy)'};vec3 normal=normalize((viewMatrix*vec4(normalize(tnw+vec3(0.,.15,0.)),0.)).xyz);vec3 nonPerturbedNormal=normal;`);
 sh.fragmentShader=fs}
function timpMat(k){if(TIMP.mats[k])return TIMP.mats[k];const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.85,metalness:0});m.userData.cached=true;m.userData.timp=k; /* r108: PBR (antes Lambert) */
 m.onBeforeCompile=sh=>timpPatch(sh,k,false);m.customProgramCacheKey=()=>'timp2';return TIMP.mats[k]=m}
function timpDepthMat(k){if(TIMP.dmats[k])return TIMP.dmats[k];const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});m.userData.cached=true;
 m.onBeforeCompile=sh=>timpPatch(sh,k,true);m.customProgramCacheKey=()=>'timpD1';return TIMP.dmats[k]=m}
/* milharal (js/59): material do impostor por instanceMatrix, com a cor por instância (instanceColor) do milharal */
function timpCornMat(){if(TIMP.cornMat)return TIMP.cornMat;const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.8,metalness:0});m.userData.cached=true;
 const U={tK:{value:2*2.33/TIMP.meta.milho.height}, /* José (r109): milho com o dobro da altura (~4,6 m) */tTint:{value:new THREE.Vector3(1,1,1)},
  tCrop:{value:(()=>{const M=TIMP.meta.milho;return new THREE.Vector2(Math.min(1,(M.wr*.8+Math.hypot(M.center[0],M.center[2]))*1.02/M.R), /* r121: recorte mais justo */Math.min(1,Math.max(M.center[1],M.height-M.center[1])*1.04/M.R))})()}};m.userData.cornU=U;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);timpPatch(sh,'milho',false,true)};m.customProgramCacheKey=()=>'timpI1';return TIMP.cornMat=m}
/* quadrado base: vértices em ±1 (o shader multiplica pelo raio da foto) */
function timpQuad(){if(TIMP.quad)return TIMP.quad;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 g.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);g.userData.cached=true;return TIMP.quad=g}
function timpGeo(n){const g=new THREE.InstancedBufferGeometry(),b=timpQuad();for(const k in b.attributes)g.setAttribute(k,b.attributes[k]);g.setIndex(b.index);
 g.setAttribute('iP',new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1,n)*4),4));g.setAttribute('iT',new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1,n)*4),4));g.setAttribute('iV',new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1,n)).fill(1),1));g.instanceCount=n;return g}
/* ---------- geração (chamado pelo treeRaw) ---------- */
function timpStore(){if(!city.timp)city.timp={lists:{},meshes:[],dirty:false};return city.timp}
/* tipo, tamanho e cor de uma árvore: sorteio próprio pela posição (não mexe no R()) */
function timpAdd(tr,opt){const T=timpStore(),h=mulberry32(((Math.round(tr.x*10)*73856093)^(Math.round(tr.z*10)*19349663)^S.seed^0x51a7e)>>>0),u=h(),v=h(),yaw=h()*6.2832;
 const rural=opt.rural,night=opt.night;let k;
 if(opt.k)k=opt.k;else if(opt.palm)k='coqueiro';
 else if(rural||tr.forest)k=u<.3?'pinheiro':'copa';
 else k='copa'; /* r114: outono só perto da indústria (abaixo); antes ~24% das ruas da cidade */
 const vAu=(!night&&typeof vegAut==='function')?vegAut(tr.x,tr.z):0;
 /* r120 (José): a transição passa PELAS árvores — cada uma tem o seu limiar (sorteio pela posição): perto da indústria quase todas viraram,
    longe quase nenhuma, e no meio há verdes, amareladas-oliva, marrons e de outono misturadas. vS 0 = verde … 1 = outono cheio. */
 const vTh=Math.abs(Math.sin(tr.x*12.9898+tr.z*78.233)*43758.5453)%1,vS=Math.max(0,Math.min(1,(vAu+(vTh-.5)*.3-.08)/.55));if(vS>.86&&(k==='copa'||k==='pinheiro'))k='outono';
 /* tamanho = o da árvore antiga (r99), largura e altura medidas separadamente (sh = largura, sv = altura):
    coqueiro antigo: altura = tronco + 0,9·s (folhas de cima), raio da copa ≈ 2,5·s; copa antiga: altura 5,3·S, raio ≈ 2,2·S.
    O pinheiro ocupa o lugar de uma copa e fica um pouco mais alto (6,2·S), com a mesma largura. */
 const M=TIMP.meta[k];let sc,sv;
 if(k==='coqueiro'){const hgt=Math.max(2,opt.crown-tr.y0)+.9*tr.s;sv=hgt/M.height;sc=2.5*tr.s/M.wr}
 else if(k==='seca'){sv=5.4*tr.s/M.height;sc=2.3*tr.s/M.wr}
 else{sv=(k==='pinheiro'?6.2:5.3)*tr.s/M.height;sc=2.2*tr.s/M.wr}
 const tint=opt.tint?opt.tint.slice():night?[.26,.55,.66]:[.92+v*.16,.92+v*.16,.9+v*.12];if(k==='coqueiro'&&!night){tint[0]*=.76;tint[1]*=.78;tint[2]*=.74} /* r106: coqueiro estava claro demais (folha clara na foto) */if(rural&&!night&&k==='copa'&&v<.5){tint[0]*=.86;tint[2]*=.86}
 if(!night&&!opt.tint&&typeof vegMul==='function'){const w=h();if(k==='outono'){const f=1-.25*(1-vAu);const T=autRamp(w,true);for(let q=0;q<3;q++)tint[q]*=T[q]*f}
  else if(k!=='seca'){const m=vegMul(tr.x,tr.z,!!(rural||tr.forest),w,false,true);if(m){if(vS>0){const T=autRamp(w,false);for(let q=0;q<3;q++)m[q]+=(T[q]-m[q])*vS}for(let q=0;q<3;q++)tint[q]*=m[q]}}}
 const key=k+(tr.forest?'_f':'');const L=T.lists[key]||(T.lists[key]={k,cast:!tr.forest,p:[],t:[],v:[],trees:[]});
 tr.imp={key,i:L.trees.length,sc,sv};L.p.push(tr.x,tr.y0,tr.z,sc);L.v.push(sv);L.t.push(yaw,...tint);L.trees.push(tr);tr.leaf=TIMP.leaf[k];tr.timpK=k;T.dirty=true}
/* arbusto do mato (js/79): sem registro de árvore nem colisor (atravessável) */
function timpAddBush(x,y,z,h,u,rural,night){const T=timpStore(),M=TIMP.meta.arbusto,key='arbusto'+(rural?'_f':''),L=T.lists[key]||(T.lists[key]={k:'arbusto',cast:!rural,p:[],t:[],v:[],trees:[]});
 const sv=h*1.9/M.height,sc=sv*(.9+u*.35);let tint=night?[.26,.55,.66]:[.9+u*.15,.92+u*.12,.88];if(!night&&typeof vegMulArr==='function')tint=vegMulArr(tint,x,z,rural,u);L.p.push(x,y,z,sc);L.v.push(sv);L.t.push(u*6.2832*7%6.2832,...tint);L.trees.push({broken:false});T.dirty=true}
/* enfeite sem registro de árvore (alga do mar/rio, musgo da piscina): tipo, posição, largura, altura, giro e cor */
const TIMP_VEG={arbusto:1,capim:1,sebe:1,junco:1,aguape:1,copa:1,pinheiro:1};
function timpAddProp(k,x,y,z,sc,sv,yaw,tint,cast){const T=timpStore(),key=k+(cast?'':'_f'),L=T.lists[key]||(T.lists[key]={k,cast,p:[],t:[],v:[],trees:[]});
 if(TIMP_VEG[k]&&typeof vegMulArr==='function'&&tint&&tint[1]>.45&&!STYLES[S.style].night)tint=vegMulArr(tint,x,z,typeof isRural==='function'&&isRural(x,z),null,k==='capim'); /* r114: outono da indústria / tons */
 L.p.push(x,y,z,sc);L.v.push(sv);L.t.push(yaw,...tint);L.trees.push({broken:false});T.dirty=true}
/* peça pelo tamanho real: h = altura, w = raio horizontal (m) */
function timpProp(k,x,y,z,h,w,yaw,tint,cast){const M=TIMP.meta[k];timpAddProp(k,x,y,z,w/M.wr,h/M.height,yaw,tint||[1,1,1],cast)}
/* tom relativo a uma cor de referência (Synthwave/Invertido saem sozinhos pela cor do lote) */
function timpTintOf(col,ref){const R=new THREE.Color(ref);return [Math.max(.25,Math.min(1.8,col.r/R.r)),Math.max(.25,Math.min(1.8,col.g/R.g)),Math.max(.25,Math.min(1.8,col.b/R.b))]}
/* monta/atualiza as malhas (fim do loading e quando entra árvore nova) */
function timpBuild(){const T=city&&city.timp;if(!T||!T.dirty)return;T.dirty=false;for(const m of T.meshes){if(m.parent)m.parent.remove(m);m.geometry.dispose()}T.meshes.length=0;
 for(const key in T.lists){const L=T.lists[key],n=L.trees.length;if(!n)continue;const g=timpGeo(n);g.attributes.iP.array.set(L.p);g.attributes.iT.array.set(L.t);g.attributes.iV.array.set(L.v);
  for(let i=0;i<n;i++)if(L.trees[i].broken)g.attributes.iP.array[i*4+3]=0;
  const m=new THREE.Mesh(g,timpMat(L.k));m.frustumCulled=false;m.castShadow=L.cast;m.receiveShadow=L.cast;m.customDepthMaterial=timpDepthMat(L.k);m.layers.set(1);m.userData.timp=key;
  L.mesh=m;city.group.add(m);T.meshes.push(m)}}
async function timpFinish(){if(!city||!city.timp)return;try{await timpLoad()}catch(e){}for(const k of TIMP.types){const t=TIMP.tex[k];if(t)for(const x of [t.a,t.n])if(x)try{renderer.initTexture(x)}catch(e){}}timpBuild()}
function timpSetScale(tr,s,v){const L=city.timp&&tr.imp&&city.timp.lists[tr.imp.key];if(!L)return;const i=tr.imp.i;L.p[i*4+3]=s;if(v!=null)L.v[i]=v;if(!L.mesh)return;const a=L.mesh.geometry.attributes.iP;a.array[i*4+3]=s;a.clearUpdateRanges();a.addUpdateRange(i*4,4);a.needsUpdate=true;
 if(v!=null){const b=L.mesh.geometry.attributes.iV;b.array[i]=v;b.clearUpdateRanges();b.addUpdateRange(i,1);b.needsUpdate=true}}
/* árvore caindo: 2 cartões cruzados com as fotos de lado (+z e +x) do atlas; mesmo giro/tamanho/cor da instância.
   v1 r102: o recorte da foto vai nas UVs da geometria (uma por tipo e face) e o material usa o MESMO atlas já enviado à placa.
   Antes cada cartão clonava a textura (offset/repeat) e a 1ª queda de cada tipo reenviava o atlas 4096² + mipmaps (0,4–1 s de trava). */
function timpFallGeo(face){const key='g'+face;if(TIMP.fall[key])return TIMP.fall[key];const N=TIMP.N,col=N-1,row=face?0:N-1,u0=col/N,v0=row/N,d=1/N;
 const g=new THREE.PlaneGeometry(2,2),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,u0+uv.getX(i)*d,v0+uv.getY(i)*d);return TIMP.fall[key]=g}
function timpFallMat(k){if(TIMP.fall[k])return TIMP.fall[k];const T=TIMP.tex[k]||{};
 const m=new THREE.MeshLambertMaterial({map:T.a||null,alphaTest:.5,side:THREE.DoubleSide});m.userData.cached=true;return TIMP.fall[k]=m}
function timpFallMesh(tr){const L=city.timp.lists[tr.imp.key],k=L.k,M=TIMP.meta[k],i=tr.imp.i,sc=tr.imp.sc,sv=tr.imp.sv||sc,grp=new THREE.Group();
 const yaw=L.t[i*4],tint=new THREE.Color(L.t[i*4+1],L.t[i*4+2],L.t[i*4+3]);const inner=new THREE.Group();inner.rotation.y=yaw;inner.scale.set(sc,sv,sc);grp.add(inner);
 const mm=timpFallMat(k).clone();mm.color.copy(tint);mm.userData.cached=false; /* clone = mesmo programa e mesma textura (nada sobe para a placa) */
 for(const face of [0,1]){const p=new THREE.Mesh(timpFallGeo(face),mm);p.userData.shared=true;
  p.position.set(...M.center);p.scale.setScalar(M.R);if(face)p.rotation.y=Math.PI/2;p.castShadow=false;p.receiveShadow=L.cast;inner.add(p)}
 return grp}
/* pré-compilação (miscPreload): uma instância de cada material e o cartão de queda */
function timpPreMeshes(){const out=[];{const a=[0,-500,0,0,1,1,1,1];const m=timpLedMesh(a,true);m.material=preKeep(timpLedMat());m.frustumCulled=false;m.layers.set(0);out.push(m)}{const im=new THREE.InstancedMesh(timpQuad(),preKeep(timpCornMat()),1);im.setMatrixAt(0,new THREE.Matrix4().makeTranslation(0,-500,0));im.setColorAt(0,new THREE.Color(1,1,1));im.frustumCulled=false;im.receiveShadow=true;out.push(im)}for(const k of TIMP.types){const g=timpGeo(1);g.attributes.iP.array.set([0,-500,0,1]);g.attributes.iT.array.set([0,1,1,1]);
  const m=new THREE.Mesh(g,preKeep(timpMat(k)));m.customDepthMaterial=preKeep(timpDepthMat(k));m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;out.push(m);
  const f=new THREE.Mesh(timpFallGeo(0),preKeep(timpFallMat(k)));f.position.set(0,-500,0);f.castShadow=true;f.receiveShadow=true;out.push(f);
  /* esmaecimento do tronco caído (debrisTick → lodSoftBind: variante 'chunkDither' do mesmo material) */
  if(k===TIMP.types[0]&&typeof lodSoftBind==='function'){const f2=new THREE.Mesh(f.geometry,timpFallMat(k).clone());f2.position.set(0,-500,0);f2.receiveShadow=true;try{const r=lodSoftBind(f2,.5);f2.material=r.ditherMat;f2.visible=true;const i=city.mats.lastIndexOf(r.ditherMat);if(i>=0)city.mats.splice(i,1);preKeep(r.ditherMat)}catch(e){}out.push(f2)}}return out}
{const f0=render;render=function(){try{if(city&&city.timp&&city.timp.dirty&&played)timpBuild()}catch(e){console.warn('[arvores]',e)}return f0.apply(this,arguments)}}
/* ---------- v1 r114 (José): luzinhas de LED no tronco do coqueiro-impostor (voltam as da v4 r55) ----------
   Espiral de pontos em volta do tronco do MODELO do atlas (coqueiro seed 1 do tools/arvores: altura 7,10, curva bend .601 no
   ângulo 3,314, raio .36→.30), girada/escalada igual à instância do impostor. Cada ponto é um quadradinho virado para a câmera
   (1 desenho por chunk, ShaderMaterial próprio pré-compilado). Truques: o ponto do lado de trás do tronco some (normal radial
   vs câmera) e o da frente é puxado 0,7 m para a câmera ao longo do raio de visão — o impostor é um plano que passa pelo
   centro da copa, então sem isso metade das luzes da frente ficava atrás da foto. Cor: lote neonDN (acende ao anoitecer)
   no Sunset Shores; no Synthwave fica sempre acesa. Desligar: DEBUG › detalhes (material TIMP.ledMat). */
const TIMP_PALM={H:7.102,bx:-.5924,bz:-.1029,r0:.36,r1:.30};
function timpLedMat(){if(TIMP.ledMat)return TIMP.ledMat;
 const U=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{uSz:{value:.045}}]);U.uCol={value:new THREE.Color(1,1,1)};
 const m=new THREE.ShaderMaterial({uniforms:U,vertexColors:true,fog:true,
  vertexShader:`uniform float uSz;varying vec3 vC;varying vec2 vU;
#include <fog_pars_vertex>
void main(){vec4 wp=modelMatrix*vec4(position,1.);vec3 toC=cameraPosition-wp.xyz;float d=max(length(toC),.01);float f=dot(normal,toC/d);vC=color;vU=uv*2.-1.;
 vec4 mvPosition=viewMatrix*wp;mvPosition.xyz*=max(.05,1.-.7/d);mvPosition.xy+=vU*uSz*(1.+d*.02);gl_Position=projectionMatrix*mvPosition;if(f<-.12)gl_Position=vec4(0.,0.,2.,1.);
#include <fog_vertex>
}`,
  fragmentShader:`uniform vec3 uCol;varying vec3 vC;varying vec2 vU;
#include <fog_pars_fragment>
void main(){float r=dot(vU,vU);if(r>1.)discard;gl_FragColor=vec4(vC*uCol*(1.5-.7*r),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`});
 m.userData.cached=true;return TIMP.ledMat=m}
/* pontos de um coqueiro: arr recebe x,y,z,nx,nz,r,g,b por luz */
function timpPalmLeds(arr,tr,col){if(!tr.imp)return;const L=city.timp.lists[tr.imp.key];if(!L)return;const i=tr.imp.i,sc=tr.imp.sc,sv=tr.imp.sv,yaw=L.t[i*4],cy=Math.cos(yaw),sy=Math.sin(yaw),P=TIMP_PALM;
 const c1=col.clone().multiplyScalar(.62),N=46,ph=(tr.x*3.7+tr.z*1.3)%6.283;
 for(let k=0;k<N;k++){const t=.06+.80*k/N,an=ph+k*2.39,rad=P.r0+(P.r1-P.r0)*t+.02,ca=Math.cos(an),sa=Math.sin(an);
  const mx=P.bx*t*t+ca*rad,mz=P.bz*t*t+sa*rad,c=k%3?col:c1;
  arr.push(tr.x+(mx*cy+mz*sy)*sc,tr.y0+t*P.H*sv,tr.z+(-mx*sy+mz*cy)*sc,ca*cy+sa*sy,-ca*sy+sa*cy,c.r,c.g,c.b)}}
function timpLedMesh(arr,night){const n=arr.length/8;if(!n)return null;const P=new Float32Array(n*12),Nn=new Float32Array(n*12),C=new Float32Array(n*12),Uv=new Float32Array(n*8),I=new Uint32Array(n*6);
 const uv=[0,0,1,0,1,1,0,1];for(let i=0;i<n;i++){const a=i*8;for(let v=0;v<4;v++){const o=(i*4+v)*3;P[o]=arr[a];P[o+1]=arr[a+1];P[o+2]=arr[a+2];Nn[o]=arr[a+3];Nn[o+1]=0;Nn[o+2]=arr[a+4];C[o]=arr[a+5];C[o+1]=arr[a+6];C[o+2]=arr[a+7];Uv[(i*4+v)*2]=uv[v*2];Uv[(i*4+v)*2+1]=uv[v*2+1]}
  const b=i*4;I.set([b,b+1,b+2,b,b+2,b+3],i*6)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('uv',new THREE.BufferAttribute(Uv,2));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();
 const m=timpLedMat();m.uniforms.uCol.value=(!night&&city.M&&city.M.neonDN&&city.M.neonDN.color)||new THREE.Color(1,1,1);
 const mesh=new THREE.Mesh(g,m);mesh.matrixAutoUpdate=false;mesh.castShadow=mesh.receiveShadow=false;mesh.layers.set(1);mesh.name='palmLeds';mesh.onBeforeRender=function(){}; /* fora do HLOD */
 return mesh}

