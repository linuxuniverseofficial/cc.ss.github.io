'use strict';
/* v1 r172 · LOTES POR MATERIAL (CBAT) — etapa 1 do "juntar desenhos dos chunks"
   Antes: cada chunk visível mandava 1 desenho por material (paredes, telhados, calçadas, detalhes…): 20–48 por chunk,
   300–400 por quadro na cidade. Cada desenho custa CPU (troca de programa, uniforms, estado) mesmo sendo pequeno.
   Agora: no fim do generateCity, as malhas FIXAS de todos os chunks que usam o mesmo material (e camada, ordem de
   desenho e sombra recebida) viram UMA malha grande (THREE.BatchedMesh com a geometria emendada). A cada quadro, depois
   do cullChunks, a lista de pedaços desenhados é refeita com os chunks visíveis (o mesmo culling de antes: frustum,
   rua/oclusão, HLOD, DEBUG) e a placa recebe 1 desenho por lote (multi-draw: vários pedaços numa chamada só).
   - Material "vivo" (cbatLiveMat): objeto novo que herda TUDO do material original (cor, textura, uniforms, shader,
     versão). Mudança de dia/noite, clima e cheat aparece igual, sem cópia nem sincronização.
   - Longe (material Lambert do farMaterial): cada lote Standard tem um gêmeo Lambert que usa a MESMA geometria na GPU;
     o pedaço do chunk vai para um ou outro conforme ch._far (a mesma troca que o chunkLod já fazia).
   - As malhas originais continuam no lugar (colisão de raio, sombra, HLOD, DEBUG), mas saem da câmera principal e do
     reflexo pela camada: quem faz sombra fica na camada 2 (só a câmera da sombra vê) e todas ganham a camada 3
     (os Raycaster do jogo enxergam a 3, js/00). As que não fazem sombra nunca sobem para a GPU (warmCityGPU pula 3 e 4).
   - Fica de fora (etapa 2/3): o que tem fade de LOD (postes, placas, plantas, janelas de longe…), transparente,
     ShaderMaterial, instanciado e o que é montado depois do loading (chunk novo) — tudo isso desenha como antes.
   Desligar: CBAT.on=false (volta na hora) ou DEBUG › "Lotes por material". IMPOSSIBLETOSEE desliga sozinho. */
const CBAT={on:true,active:false,list:[],group:null,nid:0,ms:0,draws:0,pieces:0,bytes:0,items:0,built:false,
 L_RAY:8,L_MAIN1:16,ANY:24,noOff:false};
function cbatLiveMat(src){
 const m=Object.create(src);
 Object.defineProperty(m,'id',{value:9e6+(CBAT.nid++),enumerable:true});
 m.uuid=THREE.MathUtils.generateUUID();
 /* mesma versão do original: needsUpdate nele (sombras, isoFade, troca de mapa) recompila o lote também */
 Object.defineProperty(m,'version',{get(){return src.version},set(v){},configurable:true});
 m._listeners=undefined;m.userData=src.userData;m.cbatSrc=src;
 return m;
}
function cbatFadeSet(ch){const s=new Set([ch.lodNearMesh,ch.fenceMesh,ch.lodMidMesh,ch.markMesh,ch.binMesh,ch.wireIns,ch.tlpMesh,ch.plantMesh,ch.forestTreeMesh,ch.glowMesh,ch.neonMesh,ch.neonDNMesh,ch.adMesh,ch.magMesh,ch.lodFarWindowMesh,...(ch.tlIMs||[])]);
 if(ch.lampIM){s.add(ch.lampIM.pole);s.add(ch.lampIM.head);s.add(ch.lampIM.glow)}s.delete(undefined);s.delete(null);return s}
/* v1 r174: malhas cuja posição muda no jogo (árvore/semáforo/lixeira derrubados e de volta, árvore que cresce): o lote copia o pedaço de novo */
function cbatEditSet(ch){const s=new Set([ch.plantMesh,ch.forestTreeMesh,ch.tlpMesh,ch.binMesh]);s.delete(undefined);s.delete(null);return s}
/* v1 r174: material do lote com fade de LOD: pontilhado pelo alfa da cor por pedaço (BatchedMesh colorsTexture). Mesmo pontilhado
   do lodSoftBind (js/12), sem um clone de material por chunk. Alfa negativo = fade invertido (janelas de longe). */
function cbatFadeMat(src){const m=cbatLiveMat(src),ob=src.onBeforeCompile;
 m.onBeforeCompile=function(sh,r){if(ob)ob.call(this,sh,r);
  sh.fragmentShader=sh.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
#ifdef USE_BATCHING_COLOR
 {float cbA=vColor.a,cbM=abs(cbA);
  if(cbM<.999){float cell=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);if(cbA<0.)cell=1.-cell;if(cell>cbM)discard;}
  diffuseColor.a/=(cbM<.001?1.:cbA);}
#endif`)};
 m.customProgramCacheKey=function(){return src.customProgramCacheKey()+'|cbatFade1'};
 return m}
function cbatFarOK(m){const M=city.M||{};return m.isMeshStandardMaterial&&m!==M.plant&&m!==M.cloth&&m!==M.signal&&!m.transparent}
function cbatTake(o,fade){
 if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.isBatchedMesh||(!o.visible&&!fade.has(o))||o.userData.noBatch)return false;
 const m=o.material,g=o.geometry;if(!m||Array.isArray(m)||!g||!g.attributes.position)return false;
 if(m.transparent||m.isShaderMaterial||m.isRawShaderMaterial||m.isSpriteMaterial||m.wireframe)return false;
 if(Object.prototype.hasOwnProperty.call(o,'onBeforeRender'))return false;
 if(g.groups.length||g.morphAttributes.position||g.drawRange.start!==0||g.drawRange.count!==Infinity)return false;
 for(const k in g.attributes){const a=g.attributes[k];if(!a.array||a.isInterleavedBufferAttribute)return false}
 if(g.index&&!g.index.array)return false;
 if(!o.matrixWorld.equals(CBAT_I4))return false;
 return true}
const CBAT_I4=new THREE.Matrix4();
function cbatClear(){for(const B of CBAT.list){try{cbatRestoreItems(B)}catch(e){}for(const bm of [B.bm,B.far])if(bm){if(bm.parent)bm.parent.remove(bm);try{bm.geometry.dispose()}catch(e){}
  try{bm._matricesTexture&&bm._matricesTexture.dispose();bm._indirectTexture&&bm._indirectTexture.dispose();if(B.indS)B.indS.dispose();if(B.indM)B.indM.dispose();bm._colorsTexture&&bm._colorsTexture.dispose()}catch(e){}try{bm.material.dispose()}catch(e){}}}
 if(CBAT.group&&CBAT.group.parent)CBAT.group.parent.remove(CBAT.group);CBAT.list=[];CBAT.group=null;CBAT.active=false;CBAT.built=false;CBAT.items=0;CBAT.bytes=0}
/* v1 r175: instanciados do chunk (postes, luminárias, semáforos, fios) — cada cópia vira um pedaço do lote com a matriz e a cor dela */
function cbatTakeIM(o){if(!o.isInstancedMesh||o.userData.noBatch)return false;
 const m=o.material,g=o.geometry;if(!m||Array.isArray(m)||!g||!g.attributes.position||!o.instanceMatrix||!o.instanceMatrix.array)return false;
 if(m.transparent||m.isShaderMaterial||m.isRawShaderMaterial||m.wireframe)return false;
 if(Object.prototype.hasOwnProperty.call(o,'onBeforeRender'))return false;
 if(g.groups.length||g.morphAttributes.position||g.drawRange.start!==0||g.drawRange.count!==Infinity)return false;
 for(const k in g.attributes){const a=g.attributes[k];if(!a.array||a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute)return false}
 if(g.index&&!g.index.array)return false;
 if(!o.matrixWorld.equals(CBAT_I4))return false;
 return true}
function cbatSetMask(o,mask){if(o.userData._dkL!==undefined)o.userData._dkL=mask;else o.layers.mask=mask}
function cbatRestoreItems(B){for(const it of B.items)cbatSetMask(it.o,it.m0)}
/* monta os lotes: chamado no fim do generateCity (depois do HLOD, que lê as camadas originais) */
function cbatBuild(){cbatClear();if(!city.chunks||!city.group)return;const t0=performance.now();
 const groups=new Map(),keys=[...city.chunks.keys()].sort((a,b)=>{const [ai,aj]=a.split(',').map(Number),[bi,bj]=b.split(',').map(Number);return ai-bi||aj-bj});
 for(const key of keys){const ch=city.chunks.get(key);if(!ch||!ch.group)continue;const fade=cbatFadeSet(ch),ed=cbatEditSet(ch);
  const casters=new Set();if(ch._shadowCasterGroups)for(const k in ch._shadowCasterGroups)for(const o of ch._shadowCasterGroups[k])casters.add(o);
  for(const o of ch.group.children){
   if(o.isInstancedMesh){if(!cbatTakeIM(o))continue;const m=o.material,m0=o.userData._dkL!==undefined?o.userData._dkL:o.layers.mask;
    const k='I|'+m.id+'|'+m0+'|'+o.renderOrder+'|'+(o.receiveShadow?1:0)+'|'+(o.geometry.index?1:0);
    let G=groups.get(k);if(!G)groups.set(k,G={m,m0,ro:o.renderOrder,rs:o.receiveShadow,list:[],im:true});
    G.list.push({ch,o,cast:o.castShadow||casters.has(o),fade:fade.has(o)});continue}
   if(!cbatTake(o,fade))continue;
   const m=o.material,m0=o.userData._dkL!==undefined?o.userData._dkL:o.layers.mask;
   const k=m.id+'|'+m0+'|'+o.renderOrder+'|'+(o.receiveShadow?1:0)+'|'+(o.geometry.index?1:0);
   let G=groups.get(k);if(!G)groups.set(k,G={m,m0,ro:o.renderOrder,rs:o.receiveShadow,list:[]});
   G.list.push({ch,o,cast:o.castShadow||casters.has(o),fade:fade.has(o),ed:ed.has(o)})}}
 const grp=new THREE.Group();grp.name='cbat';grp.matrixAutoUpdate=false;CBAT.group=grp;city.group.add(grp);
 let items=0,bytes=0;
 for(const G of groups.values()){if(G.list.length<2)continue; /* 1 pedaço só: não ganha nada */
  try{const B=G.im?cbatMakeIM(G):cbatMake(G);if(!B)continue;CBAT.list.push(B);items+=B.items.length;bytes+=B.bytes;grp.add(B.bm);if(B.far)grp.add(B.far)}catch(e){console.warn('[cbat]',e)}}
 CBAT.items=items;CBAT.bytes=bytes;CBAT.built=true;CBAT.active=false;
 cbatActivate(true);
 /* celular (geoDrop): as originais que o jogo já soltava depois do envio (detalhes, lixo de telhado) nunca sobem agora → solta
    a cópia já aqui. Sem elas o lote não pode mais ser desligado nesta cidade (CBAT.noOff). */
 CBAT.noOff=false;if(typeof geoDropOn==='function'&&geoDropOn())for(const B of CBAT.list)for(const it of B.items){const o=it.o;if(!o.userData.geoDrop||it.ed)continue;
  const g=o.geometry;for(const k in g.attributes)g.attributes[k].array=null;if(g.index)g.index.array=null;CBAT.noOff=true}
 console.log('[cbat] lotes',CBAT.list.length,'pedaços',items,'MB',(bytes/1048576).toFixed(1),'ms',(performance.now()-t0).toFixed(0))}
function cbatMake(G){
 /* atributos: união de todos (quem não tem recebe 0, o mesmo que o shader lê quando o atributo falta — igual ao HLOD) */
 const attrs=new Map();let V=0,I=0;
 for(const e of G.list){const g=e.o.geometry;V+=g.attributes.position.count;I+=g.index?g.index.count:g.attributes.position.count;
  for(const k in g.attributes){const a=g.attributes[k];let A=attrs.get(k);
   if(!A)attrs.set(k,A={size:a.itemSize,type:a.array.constructor,norm:a.normalized,mixed:false});
   else if(A.size!==a.itemSize)return null;
   else if(A.type!==a.array.constructor||A.norm!==a.normalized)A.mixed=true}}
 if(!V||!I)return null;
 const geo=new THREE.BufferGeometry();const out={};let bytes=0;
 for(const [k,A] of attrs){const T=A.mixed?Float32Array:A.type,arr=new T(V*A.size);out[k]={arr,A,float:A.mixed};
  const ba=new THREE.BufferAttribute(arr,A.size,A.mixed?false:A.norm);geo.setAttribute(k,ba);bytes+=arr.byteLength}
 const idx=V>65535?new Uint32Array(I):new Uint16Array(I);geo.setIndex(new THREE.BufferAttribute(idx,1));bytes+=idx.byteLength;
 const items=[];let vb=0,ib=0;
 for(const e of G.list){const g=e.o.geometry,n=g.attributes.position.count;
  for(const k in out){const {arr,A,float}=out[k],a=g.attributes[k];if(!a)continue;
   if(!float||(a.array.constructor===Float32Array&&!a.normalized))arr.set(a.array.subarray(0,n*A.size),vb*A.size);
   else for(let i=0;i<n;i++)for(let c=0;c<A.size;c++)arr[(vb+i)*A.size+c]=a.getComponent(i,c)}
  const s=ib;if(g.index){const src=g.index.array,cnt=g.index.count;for(let i=0;i<cnt;i++)idx[ib+i]=src[i]+vb;ib+=cnt}
  else{for(let i=0;i<n;i++)idx[ib+i]=vb+i;ib+=n}
  const it={ch:e.ch,o:e.o,s,c:ib-s,cast:e.cast,m0:G.m0,mb:0,fade:e.fade,k:items.length+1,vb,ed:null};
  if(e.ed){const pa=g.attributes.position;it.ed={pa,pv:pa.version,n}}
  items.push(it);vb+=n}
 /* camadas das originais: sombra (2) se fazem sombra e eram da camada 0; raio (3) se eram da camada 0; 4 = era só da 1 */
 /* v1 r174: a sombra também sai do lote (cbatShadowFill) → a original não é vista por câmera nenhuma (nem a da sombra) e nunca sobe
    para a GPU: camada 3 se era da 0 (Raycaster), 4 se era só da 1 */
 for(const it of items){const m0=it.m0;it.mb=((m0&1)?CBAT.L_RAY:0)|((m0&2)?CBAT.L_MAIN1:0)|((m0&~3)&~(1<<31)&~4)}
 const mk=mat=>{const bm=new THREE.BatchedMesh(items.length+1,1,1,mat);bm.geometry.dispose();bm.geometry=geo;
  bm.perObjectFrustumCulled=false;bm.sortObjects=false;bm.frustumCulled=false;bm.matrixAutoUpdate=false;bm.castShadow=false;bm.receiveShadow=G.rs;
  bm.renderOrder=G.ro;bm.layers.mask=G.m0&3?G.m0&3:G.m0;bm.name='cbat';bm.raycast=function(){};bm.onBeforeRender=function(){};bm.onBeforeShadow=function(){};
  bm.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e5);bm.boundingBox=new THREE.Box3(new THREE.Vector3(-1e5,-1e5,-1e5),new THREE.Vector3(1e5,1e5,1e5));
  const md=bm._matricesTexture.image.data;for(let i=0;i<=items.length;i++)CBAT_I4.toArray(md,i*16); /* identidade para todo pedaço (o fade usa 1 instância por pedaço) */bm._matricesTexture.needsUpdate=true;bm._indirectTexture.needsUpdate=true;
  bm._multiDrawBytesPerElement=idx.BYTES_PER_ELEMENT;bm._multiDrawCount=0;bm.visible=false;bm.userData.cbat=true;return bm};
 const anyFade=items.some(it=>it.fade),anyEd=items.some(it=>it.ed);
 const B={m:G.m,items,bytes,bpe:idx.BYTES_PER_ELEMENT,bm:null,far:null,n:0,nf:0,fade:anyFade,ed:anyEd?items.filter(it=>it.ed):null};
 B.bm=mk(anyFade?cbatFadeMat(G.m):cbatLiveMat(G.m));
 /* sombra: o passe da sombra vem ANTES do principal dentro do renderer.render; cada um usa a sua lista (troca de referência) */
 {const bm=B.bm,N=items.length+1;B.mSt=bm._multiDrawStarts;B.mCt=bm._multiDrawCounts;B.sSt=new Int32Array(N);B.sCt=new Int32Array(N);
  bm.castShadow=!!(G.m0&1)&&items.some(it=>it.cast);
  bm.onBeforeShadow=function(){cbatShadowFill(B)};
  bm.onBeforeRender=function(){bm._multiDrawStarts=B.mSt;bm._multiDrawCounts=B.mCt;bm._multiDrawCount=B.n}}
 if(anyFade){B.bm._initColorsTexture();B.bm._colorsTexture.needsUpdate=true;B.col=B.bm._colorsTexture.image.data;B.ind=B.bm._indirectTexture.image.data}
 if(cbatFarOK(G.m))B.far=mk(cbatLiveMat(farMaterial(G.m)));
 /* a cópia na CPU só serve para subir: depois do envio à GPU ela é solta (como o geoDrop do celular), então os lotes
    não dobram a memória RAM. Raio/colisão usam as malhas originais, que continuam com os dados. */
 if(CBAT.drop!==false){const drop=function(){if(this.array)this.array=null};for(const k in geo.attributes)if(!(anyEd&&k==='position'))geo.attributes[k].onUpload(drop);geo.index.onUpload(drop)}
 /* lote com malha que mexe (árvore/semáforo/lixeira): a posição fica na RAM para copiar o pedaço mexido (só ela, só nesses lotes) */
 return B}
function cbatActivate(on){if(!CBAT.built||(!on&&CBAT.noOff))return;for(const B of CBAT.list){for(const it of B.items)if(!it.off)cbatSetMask(it.o,on?it.mb:it.m0);if(!on){B.bm.visible=false;if(B.far)B.far.visible=false}}CBAT.active=on}
/* lista de pedaços (por quadro, depois do cullChunks; e antes de cada render com outra câmera: reflexo, portal) */
function cbatSync(){if(!CBAT.built)return;
 const want=CBAT.on&&!(typeof ITS!=='undefined'&&ITS.on)&&!(typeof dkOn==='function'&&dkOn('lotes'));
 if(want!==CBAT.active)cbatActivate(want);if(!CBAT.active)return;
 const ANY=CBAT.ANY;let draws=0,pieces=0;
 for(const B of CBAT.list){const bm=B.bm,st=B.mSt||bm._multiDrawStarts,ct=B.mCt||bm._multiDrawCounts,F=B.far,fst=F&&F._multiDrawStarts,fct=F&&F._multiDrawCounts,bpe=B.bpe;
  if(B.im){pieces+=cbatSyncIM(B);if(B.n)draws++;continue}
  if(B.ed)cbatEdits(B);
  const col=B.col,ind=B.ind;let n=0,nf=0,end=-1,endF=-1,last=0,indCh=false,colCh=false;
  for(const it of B.items){const o=it.o;if(!it.ch.group.visible||!o.visible||!(o.layers.mask&ANY))continue;pieces++;
   if(F&&it.ch._far&&!it.fade){if(nf&&endF===it.s)fct[nf-1]+=it.c;else{fst[nf]=it.s*bpe;fct[nf]=it.c;nf++}endF=it.s+it.c;continue}
   let inst=0;if(col&&it.fade){const ls=o._cbLS;if(ls&&ls.alpha<.999){inst=it.k;const v=ls.rev?-ls.alpha:ls.alpha,j=inst*4+3;if(col[j]!==v){col[j]=v;colCh=true}}}
   if(n&&inst===0&&last===0&&end===it.s)ct[n-1]+=it.c;
   else{st[n]=it.s*bpe;ct[n]=it.c;if(ind&&ind[n]!==inst){ind[n]=inst;indCh=true}n++}
   end=it.s+it.c;last=inst}
  if(indCh)bm._indirectTexture.needsUpdate=true;if(colCh)bm._colorsTexture.needsUpdate=true;
  bm._multiDrawStarts=st;bm._multiDrawCounts=ct;bm._multiDrawCount=n;B.n=n;bm.visible=n>0||bm.castShadow;if(n)draws++;
  if(F){F._multiDrawCount=nf;F.visible=nf>0;if(nf)draws++}}
 CBAT.draws=draws;CBAT.pieces=pieces}
/* v1 r174: árvore/semáforo/lixeira mexidos na malha original (js/13: derrubar, voltar, crescer) → copia o pedaço para o lote */
function cbatEdits(B){const ga=B.bm.geometry.attributes.position;if(!ga.array)return;
 for(const it of B.ed){const E=it.ed;if(E.pa.version===E.pv)continue;E.pv=E.pa.version;if(!E.pa.array)continue;
  ga.array.set(E.pa.array.subarray(0,E.n*3),it.vb*3);ga.addUpdateRange(it.vb*3,E.n*3);ga.needsUpdate=true}}
/* v1 r174: lista da sombra = pedaços cuja original faria sombra agora (castShadow do ensureChunkShadowCasters, chunk ligado — inclusive
   os que a sombra liga sozinha, shadowChunksForce —, visível e sem DEBUG). Sem o fade: a sombra das originais também não tinha. */
function cbatShadowFill(B){const bm=B.bm,st=B.sSt,ct=B.sCt,bpe=B.bpe,R=CBAT.L_RAY;let n=0,end=-1;
 if(CBAT.active)for(const it of B.items){const o=it.o;if(!it.cast||!o.castShadow||!it.ch.group.visible||!o.visible||!(o.layers.mask&R))continue;
  if(n&&end===it.s)ct[n-1]+=it.c;else{st[n]=it.s*bpe;ct[n]=it.c;n++}end=it.s+it.c}
 bm._multiDrawStarts=st;bm._multiDrawCounts=ct;bm._multiDrawCount=n}
function cbatMakeIM(G){
 /* geometrias únicas (+ as que o jogo troca no lugar: poste simples de longe, lampLodTick) */
 const geos=[];const seen=new Set();const addG=g=>{if(g&&!seen.has(g)&&g.attributes&&g.attributes.position){seen.add(g);geos.push(g)}};
 for(const e of G.list)addG(e.o.geometry);
 const M=city.M||{};if(G.list.some(e=>e.o.geometry===M.poleGeo||e.o.geometry===M.poleGeoLo)){addG(M.poleGeo);addG(M.poleGeoLo)}
 for(const g of geos){for(const k in g.attributes)if(!g.attributes[k].array)return null;if(g.index&&!g.index.array)return null}
 const attrs=new Map();let V=0,I=0;
 for(const g of geos){V+=g.attributes.position.count;I+=g.index?g.index.count:g.attributes.position.count;
  for(const k in g.attributes){const a=g.attributes[k];let A=attrs.get(k);
   if(!A)attrs.set(k,A={size:a.itemSize,type:a.array.constructor,norm:a.normalized,mixed:false});
   else if(A.size!==a.itemSize)return null;
   else if(A.type!==a.array.constructor||A.norm!==a.normalized)A.mixed=true}}
 const geo=new THREE.BufferGeometry();const out={};let bytes=0;
 for(const [k,A] of attrs){const T=A.mixed?Float32Array:A.type,arr=new T(V*A.size);out[k]={arr,A,float:A.mixed};geo.setAttribute(k,new THREE.BufferAttribute(arr,A.size,A.mixed?false:A.norm));bytes+=arr.byteLength}
 const idx=V>65535?new Uint32Array(I):new Uint16Array(I);geo.setIndex(new THREE.BufferAttribute(idx,1));bytes+=idx.byteLength;
 const gmap=new Map();let vb=0,ib=0;
 for(const g of geos){const n=g.attributes.position.count;
  for(const k in out){const {arr,A,float}=out[k],a=g.attributes[k];if(!a)continue;
   if(!float||(a.array.constructor===Float32Array&&!a.normalized))arr.set(a.array.subarray(0,n*A.size),vb*A.size);
   else for(let i=0;i<n;i++)for(let c=0;c<A.size;c++)arr[(vb+i)*A.size+c]=a.getComponent(i,c)}
  const s0=ib;if(g.index){const src=g.index.array,cnt=g.index.count;for(let i=0;i<cnt;i++)idx[ib+i]=src[i]+vb;ib+=cnt}else{for(let i=0;i<n;i++)idx[ib+i]=vb+i;ib+=n}
  gmap.set(g,{s:s0,c:ib-s0});vb+=n}
 const items=[];let base=1;
 for(const e of G.list){const o=e.o,cap=o.instanceMatrix.count;const m0=G.m0;
  items.push({ch:e.ch,o,base,cap,cast:e.cast,fade:e.fade,m0,mb:((m0&1)?CBAT.L_RAY:0)|((m0&2)?CBAT.L_MAIN1:0)|((m0&~3)&~(1<<31)&~4),mv:-1,cv:-1,la:1,off:false});base+=cap}
 const N=base;
 const bm=new THREE.BatchedMesh(N,1,1,cbatFadeMat(G.m));bm.geometry.dispose();bm.geometry=geo;
 bm.perObjectFrustumCulled=false;bm.sortObjects=false;bm.frustumCulled=false;bm.matrixAutoUpdate=false;bm.receiveShadow=G.rs;bm.renderOrder=G.ro;
 bm.layers.mask=G.m0&3?G.m0&3:G.m0;bm.name='cbat';bm.raycast=function(){};bm.userData.cbat=true;bm.visible=false;
 bm.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e5);bm.boundingBox=new THREE.Box3(new THREE.Vector3(-1e5,-1e5,-1e5),new THREE.Vector3(1e5,1e5,1e5));
 bm._initColorsTexture();bm._colorsTexture.needsUpdate=true;
 const md=bm._matricesTexture.image.data;CBAT_I4.toArray(md,0);bm._matricesTexture.needsUpdate=true;
 const indM=bm._indirectTexture,indS=new THREE.DataTexture(new Uint32Array(indM.image.data.length),indM.image.width,indM.image.height,THREE.RedIntegerFormat,THREE.UnsignedIntType);indS.needsUpdate=true;indM.needsUpdate=true;
 bm._multiDrawBytesPerElement=idx.BYTES_PER_ELEMENT;bm._multiDrawCount=0;
 const B={im:true,m:G.m,items,bytes,bpe:idx.BYTES_PER_ELEMENT,bm,far:null,n:0,gmap,md,col:bm._colorsTexture.image.data,indM,indS,
  mSt:bm._multiDrawStarts,mCt:bm._multiDrawCounts,sSt:new Int32Array(N),sCt:new Int32Array(N),fade:true,ed:null};
 bm.castShadow=!!(G.m0&1)&&items.some(it=>it.cast);
 bm.onBeforeShadow=function(){cbatShadowFillIM(B)};
 bm.onBeforeRender=function(){bm._multiDrawStarts=B.mSt;bm._multiDrawCounts=B.mCt;bm._multiDrawCount=B.n;bm._indirectTexture=B.indM};
 if(CBAT.drop!==false){const drop=function(){if(this.array)this.array=null};for(const k in geo.attributes)geo.attributes[k].onUpload(drop);geo.index.onUpload(drop)}
 return B}
/* cópia que mudou (vento no semáforo, cor do sinal, poste derrubado, luminária acesa) → copia a matriz/cor para o lote */
function cbatSyncIM(B){const md=B.md,col=B.col,ANY=CBAT.ANY,st=B.mSt,ct=B.mCt,ind=B.indM.image.data,bpe=B.bpe;let n=0,matCh=false,colCh=false,indCh=false,pieces=0;
 for(const it of B.items){if(it.off)continue;const o=it.o,IMa=o.instanceMatrix;
  if(IMa.version!==it.mv){it.mv=IMa.version;if(IMa.array){md.set(IMa.array.subarray(0,it.cap*16),it.base*16);matCh=true}}
  const IC=o.instanceColor;if(IC&&IC.version!==it.cv){it.cv=IC.version;const a=IC.array;if(a)for(let i=0;i<it.cap;i++){const j=(it.base+i)*4;col[j]=a[i*3];col[j+1]=a[i*3+1];col[j+2]=a[i*3+2]}colCh=true}
  if(!it.ch.group.visible||!o.visible||!(o.layers.mask&ANY)||!o.count)continue;
  const r=B.gmap.get(o.geometry);if(!r){cbatUnbatch(it);continue}
  let a=1;const ls=o._cbLS;if(it.fade&&ls&&ls.alpha<.999)a=ls.rev?-ls.alpha:ls.alpha;
  if(a!==it.la){it.la=a;for(let i=0;i<it.cap;i++)col[(it.base+i)*4+3]=a;colCh=true}
  const cnt=Math.min(o.count,it.cap),s0=r.s*bpe;pieces+=cnt;
  for(let i=0;i<cnt;i++){st[n]=s0;ct[n]=r.c;const v=it.base+i;if(ind[n]!==v){ind[n]=v;indCh=true}n++}}
 if(matCh)B.bm._matricesTexture.needsUpdate=true;if(colCh)B.bm._colorsTexture.needsUpdate=true;if(indCh)B.indM.needsUpdate=true;
 B.n=n;B.bm._multiDrawCount=n;B.bm._multiDrawStarts=st;B.bm._multiDrawCounts=ct;B.bm._indirectTexture=B.indM;B.bm.visible=n>0||B.bm.castShadow;return pieces}
function cbatShadowFillIM(B){const bm=B.bm,st=B.sSt,ct=B.sCt,ind=B.indS.image.data,bpe=B.bpe,R=CBAT.L_RAY;let n=0,ch=false;
 if(CBAT.active)for(const it of B.items){if(it.off||!it.cast)continue;const o=it.o;if(!o.castShadow||!it.ch.group.visible||!o.visible||!(o.layers.mask&R)||!o.count)continue;
  const r=B.gmap.get(o.geometry);if(!r)continue;const cnt=Math.min(o.count,it.cap),s0=r.s*bpe;
  for(let i=0;i<cnt;i++){st[n]=s0;ct[n]=r.c;const v=it.base+i;if(ind[n]!==v){ind[n]=v;ch=true}n++}}
 if(ch)B.indS.needsUpdate=true;bm._multiDrawStarts=st;bm._multiDrawCounts=ct;bm._multiDrawCount=n;bm._indirectTexture=B.indS}
/* geometria que o lote não conhece (troca no meio do jogo) → essa malha volta a desenhar sozinha */
function cbatUnbatch(it){it.off=true;cbatSetMask(it.o,it.m0)}
