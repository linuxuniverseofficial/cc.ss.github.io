'use strict';
/* Coastal Chaos · js/12-chunks-lod.js — Mapa de carregamento, distância, LOD e culling dos chunks.
   Script clássico (não é módulo): todos os js/NN-*.js dividem o mesmo escopo global e entram na ordem do index.html. */
function paintChunkMap(ch){if(!mapCv||ch.painted)return;ch.painted=true;const g=mapCv.getContext('2d'),m=city.st.map;
 for(const ri of ch.rects){const k=city.info[ri].kind;if(k!=='bld'&&k!=='houses')continue;const r=city.rects[ri];g.fillStyle=k==='houses'?'#8fa070':m.block;g.fillRect(r[0]+SW+MOFF,r[1]+SW+MOFF,r[2]-r[0]-2*SW,r[3]-r[1]-2*SW)}
 for(const c of ch.cols){if(c.kind!=='bld')continue;const hz=city.rects.some((r,i)=>city.info[i].kind==='houses'&&c.x0>=r[0]&&c.x1<=r[2]&&c.z0>=r[1]&&c.z1<=r[3]);
  g.fillStyle=hz?'#c9a27a':m.bld;g.fillRect(c.x0+MOFF,c.z0+MOFF,c.x1-c.x0,c.z1-c.z0)}}
/* v79r46: tela de carregamento desenha o mapa cru da cidade (o mesmo canvas do minimapa, sem marcadores) pedaço por pedaço,
   na ordem em que os chunks ficam prontos — o chunk recém-feito ganha contorno amarelo até o próximo. Só decorativo. */
const LMAP={ctx:null,last:null};
function loadMapStart(){const c=$('#loadMap');LMAP.last=null;LMAP.ctx=null;if(!c||!mapCv){if(c)c.hidden=true;return}c.width=mapCv.width;c.height=mapCv.height;const g=c.getContext('2d');g.fillStyle='#05070c';g.fillRect(0,0,c.width,c.height);LMAP.ctx=g;c.hidden=false}
function loadMapPaint(ci,cj){const g=LMAP.ctx;if(!g||!mapCv)return;const W=mapCv.width,H=mapCv.height,cl=(v,m)=>Math.max(0,Math.min(m,v));
 const put=r=>{if(r[2]>0&&r[3]>0)g.drawImage(mapCv,r[0],r[1],r[2],r[3],r[0],r[1],r[2],r[3])};if(LMAP.last)put(LMAP.last);
 const b=chunkBox(ci,cj),x0=cl(Math.floor(b[0]+MOFF),W),z0=cl(Math.floor(b[1]+MOFF),H),x1=cl(Math.ceil(b[2]+MOFF),W),z1=cl(Math.ceil(b[3]+MOFF),H),r=[x0,z0,x1-x0,z1-z0];put(r);
 const lw=Math.max(2,W/220);g.strokeStyle='#ffd23a';g.lineWidth=lw;g.strokeRect(r[0]+lw/2,r[1]+lw/2,r[2]-lw,r[3]-lw);LMAP.last=r}
function loadMapEnd(){if(LMAP.last&&LMAP.ctx&&mapCv){const r=LMAP.last;if(r[2]>0&&r[3]>0)LMAP.ctx.drawImage(mapCv,r[0],r[1],r[2],r[3],r[0],r[1],r[2],r[3])}LMAP.last=null}
async function preloadCityRegions(){const n=Math.ceil(city.N/CS),total=n*n;let done=0;try{loadMapStart()}catch(e){}
 for(let ci=0;ci<n;ci++)for(let cj=0;cj<n;cj++){if(!city.chunks.has(ci+','+cj))buildChunk(ci,cj);try{if(typeof grassScan==='function')grassScan(city.chunks.get(ci+','+cj))}catch(e){console.warn('grama',e)}try{loadMapPaint(ci,cj)}catch(e){}done++;setLoadProgress(10+Math.round(done/total*33),ldT('GERANDO CIDADE','GENERATING CITY',done,total));await nextTimeFrame()}try{loadMapEnd()}catch(e){}
 try{if(typeof floatBuild==='function')floatBuild()}catch(e){console.warn('[boiando]',e)} /* v1 r159: barris e lixo do rio/lagoa sujos numa malha só que balança (js/85) */
 try{if(typeof matoBuild==='function')matoBuild()}catch(e){console.warn('[mato]',e)}
 try{if(typeof algaBuild==='function')algaBuild()}catch(e){console.warn('[algas]',e)}
 try{if(typeof enfBuild==='function')enfBuild()}catch(e){console.warn('[enfeites]',e)} /* v1 r110: pedras, restos de mata, rio, roça, cidade, lixo, Point Haze (js/80) */ /* v1 r104: árvores e arbustos extras (js/79) */
 try{if(typeof timpFinish==='function')await timpFinish()}catch(e){console.warn('[arvores]',e)}
 try{if(typeof leafBuild==='function')leafBuild()}catch(e){console.warn('[folhas]',e)} /* v1 r100: atlas das árvores-impostor carregados e malhas montadas ainda no loading */}
// A cidade inteira fica residente na memória durante a partida (pré-carregada em generateCity).
// Não desenhar atrás do fim da névoa. Atualiza apenas quando a distância
// muda de faixa (8 m), inclusive em tempestades: não recalcular a projeção a cada quadro.
// Os 5..12 m de folga ficam totalmente encobertos pela névoa, evitando cortes.
function syncFogDrawDistance(){
 applyDrawFog();
 const fog=scene.fog;if(!fog||!Number.isFinite(fog.far))return;
 const far=Math.max(32,Math.ceil((fog.far+5)/8)*8);
 if(Math.abs(camera.far-far)<.01)return;
 camera.far=far;camera.updateProjectionMatrix();
 // A esfera do céu precisa ficar ATRÁS do alcance visível da névoa e DENTRO
 // da câmera; .9 fazia o céu cobrir objetos próximos ao novo recorte.
 sky.scale.setScalar(far*.995/1500);
}
const _fr=new THREE.Frustum(),_pm=new THREE.Matrix4(),_bx=new THREE.Box3();
// v231: LOD só altera o material quando um chunk cruza uma faixa de distância.
// A lista é limpa ao gerar uma nova cidade para não segurar materiais antigos na memória.
let FAR_MATERIALS=new WeakMap();const FAR_MATERIAL_PAIRS=[];
function farMaterial(src){
 let m=FAR_MATERIALS.get(src);
 if(!m){m=new THREE.MeshLambertMaterial({map:src.map,vertexColors:src.vertexColors,side:src.side,transparent:src.transparent,opacity:src.opacity,alphaTest:src.alphaTest,emissiveMap:src.emissiveMap,fog:src.fog,polygonOffset:src.polygonOffset,polygonOffsetFactor:src.polygonOffsetFactor,polygonOffsetUnits:src.polygonOffsetUnits});
  if(src.userData.surfaceAtlas){m.onBeforeCompile=surfaceAtlasShader;m.userData.surfaceAtlas=true}
  if(src.userData.isoFade)isoFadeMaterial(m);
  if(src.userData.bridgeVisual)bridgeVisualMaterial(m);
  if(src.userData.bldLit!=null)bldLitPatch(m,src.userData.bldLit); /* v4 r53: longe igual ao perto */
  if(src.userData.fwAtlas)facadeAtlasPatch(m); /* v4 r57 */
  m.color.copy(src.color);m.emissive.copy(src.emissive);m.emissiveIntensity=src.emissiveIntensity;
  FAR_MATERIALS.set(src,m);FAR_MATERIAL_PAIRS.push({src,m});if(city.mats)city.mats.push(m)
 }
 return m;
}
// Sincroniza uma vez POR MATERIAL compartilhado, não uma vez POR MESH/POR CHUNK.
// Mantém os materiais distantes coerentes com horário, clima e outras alterações dinâmicas.
function syncFarMaterials(){
 for(const {src,m} of FAR_MATERIAL_PAIRS){
  if(!m.color.equals(src.color))m.color.copy(src.color);
  if(!m.emissive.equals(src.emissive))m.emissive.copy(src.emissive);
  if(m.emissiveIntensity!==src.emissiveIntensity)m.emissiveIntensity=src.emissiveIntensity;
  if(m.opacity!==src.opacity)m.opacity=src.opacity;
 }
}
// v241: transição de LOD em dither: pixels alternados saem gradualmente.
// Não usa transparent/opacity nem recria geometria ou objetos por frame.
// Cada malha combinada mantém seu próprio uniform (programa GLSL compartilhado).
function lodSoftBind(mesh,initAlpha,reverse=false){
 if(!mesh||!mesh.material)return null;
 const src=mesh.material,mat=src.clone(),before=src.onBeforeCompile;
 const uni={value:initAlpha},rev={value:reverse?1:0};
 mat.onBeforeCompile=function(sh,renderer){
  if(before)before.call(this,sh,renderer);
  sh.uniforms.pcLodVis=uni;sh.uniforms.pcLodReverse=rev;
  sh.fragmentShader='uniform float pcLodVis;uniform float pcLodReverse;\n'+sh.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
   // Dither estável em pixels: dispensa sorting e depthWrite transparente.
   if(pcLodVis<0.999){
    float cell=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
    if(pcLodReverse>0.5)cell=1.0-cell;
    if(cell>pcLodVis)discard;
   }`);
 };
 mat.customProgramCacheKey=()=>src.customProgramCacheKey()+'|chunkDither-v241';
 if(src.userData&&src.userData.isoFade)ISOFADE.mats.add(mat);
 // v78: o clone do LOD perdia o acender da noite — neonDN divide a MESMA cor animada; placas dnSign entram no DN_SIGNS
 if(city.M&&src===city.M.neonDN)mat.color=src.color;
 if(DN_SIGNS.has(src)){mat.userData.dnClone=true;DN_SIGNS.add(mat)}
 mesh.userData.pcLodSoft=true;
 city.mats.push(mat);
 const vis=initAlpha>0.004;mesh.visible=vis;
 mesh.material=initAlpha>=0.999?src:mat;
 /* v1 r174: o lote por material (js/86) lê o alfa do fade direto deste registro */
 const rec={mesh,srcMat:src,ditherMat:mat,uni,alpha:initAlpha,target:initAlpha,rev:!!reverse};mesh._cbLS=rec;return rec;
}
const lodSmooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function lodSoftAssignMat(mesh,m){
 if(typeof ITS!=='undefined'&&ITS.on&&mesh.material&&mesh.material.userData&&mesh.material.userData.its){if(mesh.userData.itsOrig!==m){mesh.userData.itsOrig=m;mesh.material=itsFor(m,mesh)}}
 else if(mesh.material!==m)mesh.material=m;
}
function lodSoftStep(s,target,k){
 if(!s)return;
 /* v3 r5: só escreve quando muda (gravar número quebrado em campo genérico cria um objeto novo a cada vez) */
 if(s.alpha!==target){if(Math.abs(target-s.alpha)<.006)s.alpha=target;
 else s.alpha+=(target-s.alpha)*k}
 if(s.uni.value!==s.alpha)s.uni.value=s.alpha;
 const vis=s.alpha>.004;
 if(s.mesh.visible!==vis)s.mesh.visible=vis;
 if(vis)lodSoftAssignMat(s.mesh,s.alpha>=.999?s.srcMat:s.ditherMat);
}
const CABLOD={on:true};
function chunkLod(ch,d,immediate=false){
 // v241: mantém a grade 2x2 e os limites da v240.
 // Desktop 50/70/100m; mobile 16/40/80m. Fade espacial + temporal.
 const factor=objectDistanceFactor(),nearLimit=(MOB_LITE?16:50)*factor,midLimit=(MOB_LITE?40:70)*factor,farLimit=(MOB_LITE?80:100)*factor;
 // Abertura das faixas: dither progressivo, sem alterar as distâncias médias.
 const nw=(MOB_LITE?4:7)*factor,mw=(MOB_LITE?5:8)*factor,fw=(MOB_LITE?7:10)*factor;
 const near=1-lodSmooth(nearLimit-nw,nearLimit+nw,d);
 const mid=1-lodSmooth(midLimit-mw,midLimit+mw,d);
 const far=1-lodSmooth(farLimit-fw,farLimit+fw,d);
 const windows=(1-mid)*far;
 const farMat=ch._far===undefined?d>farLimit:d>(ch._far?farLimit-5:farLimit+5);
 if(!ch._lodMeshes){ch._lodMeshes=[];ch.group.traverse(o=>{if(o.isMesh&&o.material&&o.material.isMeshStandardMaterial&&o.material!==city.M.plant&&o.material!==city.M.cloth&&o.material!==city.M.signal&&!o.material.transparent&&!o.isInstancedMesh)ch._lodMeshes.push({o,near:o.material})})}
 if(!ch._lodFade){
  // São malhas batch já existentes. Apenas um clone de material por batch.
  const batch=(meshes,a,reverse=false)=>meshes.filter(Boolean).map(o=>lodSoftBind(o,a,reverse)).filter(Boolean);
  ch._lodFade={near:batch([ch.lodNearMesh,ch.fenceMesh],near),
   mid:batch([ch.lodMidMesh,ch.markMesh,ch.binMesh,ch.wireIns,ch.tlpMesh,ch.plantMesh,ch.forestTreeMesh,ch.glowMesh,ch.neonMesh,ch.neonDNMesh,ch.adMesh,ch.magMesh,...(ch.tlIMs||[])],mid),
   windows:batch([ch.lodFarWindowMesh],windows,true),
   // v78: postes (haste + luminária) somem com dither na faixa "far" (100 m desktop / 80 m mobile × OBJECT DISTANCE).
   // Antes ficavam sempre, chunk inteiro, até o fim da névoa. O brilho noturno (glow) continua.
   far:batch([ch.lampIM&&ch.lampIM.pole,ch.lampIM&&ch.lampIM.head],far)};
  // Exclui os materiais animados do fallback Lambert, que ocultaria o dither.
  ch._lodMeshes=ch._lodMeshes.filter(e=>!e.o.userData.pcLodSoft);
  ch._lodFadeT=performance.now();
  ch._geoShadow=undefined;
 }
 /* v1 r168: fios/cabos (linhas soltas no grupo do chunk) somem junto com os postes (faixa "far"); antes ficavam até o fim da
    névoa, flutuando sem poste a 400–700 m (no ALTO), 1–2 desenhos por chunk. CABLOD.on=false desliga. */
 if(CABLOD.on||ch._cabOff){const L=ch._cables||(ch._cables=ch.group.children.filter(o=>o.isLine||o.isLineSegments)),v=!CABLOD.on||far>.02;ch._cabOff=!v;for(const o of L)if(o.visible!==v)o.visible=v}
 if(ch._far!==farMat){for(const e of ch._lodMeshes)lodSoftAssignMat(e.o,farMat?farMaterial(e.near):e.near);ch._far=farMat}
 const t=performance.now(),dt=clamp((t-ch._lodFadeT)/1000,0,.05);ch._lodFadeT=t;
 // Aproximadamente 0,3 s para acompanhar a nova faixa, até em teleporte.
 const k=immediate?1:1-Math.exp(-11*dt);
 for(const s of ch._lodFade.near)lodSoftStep(s,near,k);
 for(const s of ch._lodFade.mid)lodSoftStep(s,mid,k);
 for(const s of ch._lodFade.windows)lodSoftStep(s,windows,k);
 for(const s of ch._lodFade.far||[])lodSoftStep(s,far,k);
 // v259: Shadow casters are classified once per chunk. This NEVER changes visibility,
 // geometry, sprite rendering or the dithered LOD; only castShadow of STATIC batches.
 const shadowReach=Math.max(shadowDistanceMeters(),shadowSize*1.35);
 ensureChunkShadowCasters(ch,d<shadowReach);
}
function ensureChunkShadowCasters(ch,mainCast){
 if(!ch._shadowCasterGroups){
  const details=new Set([ch.detMesh,ch.binMesh,ch.lodNearMesh,ch.lodMidMesh].filter(o=>o&&o.isMesh&&!o.isSprite));
  const poles=new Set(ch.group.children.filter(o=>o.isMesh&&o.castShadow&&(o.geometry===city.M.poleGeo||o===ch.tlpMesh)));
  ch._shadowCasterGroups={
   main:ch.group.children.filter(o=>o.isMesh&&!o.isSprite&&o.castShadow&&!details.has(o)&&!poles.has(o)),
   details:[...details],poles:[...poles],
   /* v1 r68: sombra por tamanho — lixeiras e detalhes de telhado (< ~1 m) até 60 m do alvo da sombra; mobília de rua (det) e postes até 80 m */
   small:[ch.binMesh,ch.lodNearMesh,ch.lodMidMesh].filter(o=>o&&details.has(o)),medium:[ch.detMesh].filter(o=>o&&details.has(o))
  };
  ch._shadowStateMain=undefined;ch._shadowStateDetails=undefined;ch._shadowStatePoles=undefined;
 }
 const detailCast=S.detailedShadows===true&&mainCast;
 if(ch._shadowStateMain!==mainCast){
  for(const m of ch._shadowCasterGroups.main)m.castShadow=mainCast;
  ch._shadowStateMain=mainCast;
 }
 /* v1 r68: distância do chunk ao alvo da sombra (o mesmo para o cache estático e o passe normal) */
 const G=ch._shadowCasterGroups,tp=sun.target.position,SH=SHADOW_SIZE_CUT,dT=SH.on?Math.hypot(Math.max(ch.x0-tp.x,0,tp.x-ch.x1),Math.max(ch.z0-tp.z,0,tp.z-ch.z1)):0;
 const sm=detailCast&&dT<SH.small,md=detailCast&&dT<SH.medium,pl=dT<SH.pole;
 const key=(detailCast?1:0)+(sm?2:0)+(md?4:0)+(pl?8:0);
 if(ch._shadowStateDetails!==key){
  for(const m of G.details)m.castShadow=G.small.includes(m)?sm:G.medium.includes(m)?md:detailCast;
  if(ch._shadowStateDetails!==undefined)invalidateStaticShadows();ch._shadowStateDetails=key;
 }
 {const pc=S.poleShadows!==false&&mainCast&&pl;if(ch._shadowStatePoles!==pc){for(const m of G.poles||[])m.castShadow=pc;if(ch._shadowStatePoles!==undefined)invalidateStaticShadows();ch._shadowStatePoles=pc}}
}
const SHADOW_SIZE_CUT={small:60,medium:80,pole:80,on:true};
function cullChunks(){camera.updateMatrixWorld();_pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_fr.setFromProjectionMatrix(_pm);
 /* v1 r49: HLOD (js/66) decide antes quais grupos de 2×2 chunks distantes viram malha única; chunk em HLOD pula o chunkLod */
 let occOK=false;try{occBegin();occOK=OCC.ok&&OCC.on}catch(e){console.error(e);OCC.on=false}
 try{hlodTick(_fr,_bx,scene.fog?.far??drawDistanceMeters(),occOK)}catch(e){console.error(e);HLOD.on=false}
 for(const ch of city.chunks.values()){_bx.min.set(ch.x0-12,-5,ch.z0-12);_bx.max.set(ch.x1+12,(ch.y1||60)+8,ch.z1+12);const d=Math.hypot(Math.max(ch.x0-camera.position.x,0,camera.position.x-ch.x1),Math.max(ch.z0-camera.position.z,0,camera.position.z-ch.z1));
  let visible=d<=(scene.fog?.far??drawDistanceMeters())+12&&_fr.intersectsBox(_bx);
  /* v1 r66: culling de rua na CPU (js/71), sem atraso e também de perto: escondido aqui = escondido, e o da GPU esquece o chunk */
  if(visible&&!ch._hlodOn&&typeof occrChunk==='function'&&occrChunk(ch)){visible=false;if(occOK)occOut(ch)}
  /* v1 r50: occlusion culling (js/67) — chunk atrás de prédio some; chunk em HLOD segue o grupo dele */
  if(occOK){if(!visible||ch._hlodOn)occOut(ch);if(visible)visible=ch._hlodOn?!(ch._hlodCl&&ch._hlodCl._occ&&ch._hlodCl._occ.hid):occVisible(ch,d)}
  if(ch.group.visible!==visible)ch.group.visible=visible;
  if(visible&&!ch._hlodOn)chunkLod(ch,d)
 }
 syncFarMaterials();
 /* v1 r172: lotes por material (js/86) — lista de pedaços com os chunks visíveis */
 try{cbatSync()}catch(e){console.error(e);CBAT.on=false}
}

