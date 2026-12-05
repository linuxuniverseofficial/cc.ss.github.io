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
 L_SH:4,L_RAY:8,L_MAIN1:16,ANY:28};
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
function cbatFarOK(m){const M=city.M||{};return m.isMeshStandardMaterial&&m!==M.plant&&m!==M.cloth&&m!==M.signal&&!m.transparent}
function cbatTake(o,fade){
 if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.isBatchedMesh||fade.has(o)||!o.visible||o.userData.pcLodSoft||o.userData.noBatch)return false;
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
  try{bm._matricesTexture&&bm._matricesTexture.dispose();bm._indirectTexture&&bm._indirectTexture.dispose()}catch(e){}try{bm.material.dispose()}catch(e){}}}
 if(CBAT.group&&CBAT.group.parent)CBAT.group.parent.remove(CBAT.group);CBAT.list=[];CBAT.group=null;CBAT.active=false;CBAT.built=false;CBAT.items=0;CBAT.bytes=0}
function cbatSetMask(o,mask){if(o.userData._dkL!==undefined)o.userData._dkL=mask;else o.layers.mask=mask}
function cbatRestoreItems(B){for(const it of B.items)cbatSetMask(it.o,it.m0)}
/* monta os lotes: chamado no fim do generateCity (depois do HLOD, que lê as camadas originais) */
function cbatBuild(){cbatClear();if(!city.chunks||!city.group)return;const t0=performance.now();
 const groups=new Map(),keys=[...city.chunks.keys()].sort((a,b)=>{const [ai,aj]=a.split(',').map(Number),[bi,bj]=b.split(',').map(Number);return ai-bi||aj-bj});
 for(const key of keys){const ch=city.chunks.get(key);if(!ch||!ch.group)continue;const fade=cbatFadeSet(ch);
  const casters=new Set();if(ch._shadowCasterGroups)for(const k in ch._shadowCasterGroups)for(const o of ch._shadowCasterGroups[k])casters.add(o);
  for(const o of ch.group.children){if(!cbatTake(o,fade))continue;
   const m=o.material,m0=o.userData._dkL!==undefined?o.userData._dkL:o.layers.mask;
   const k=m.id+'|'+m0+'|'+o.renderOrder+'|'+(o.receiveShadow?1:0)+'|'+(o.geometry.index?1:0);
   let G=groups.get(k);if(!G)groups.set(k,G={m,m0,ro:o.renderOrder,rs:o.receiveShadow,list:[]});
   G.list.push({ch,o,cast:o.castShadow||casters.has(o)})}}
 const grp=new THREE.Group();grp.name='cbat';grp.matrixAutoUpdate=false;CBAT.group=grp;city.group.add(grp);
 let items=0,bytes=0;
 for(const G of groups.values()){if(G.list.length<2)continue; /* 1 pedaço só: não ganha nada */
  try{const B=cbatMake(G);if(!B)continue;CBAT.list.push(B);items+=B.items.length;bytes+=B.bytes;grp.add(B.bm);if(B.far)grp.add(B.far)}catch(e){console.warn('[cbat]',e)}}
 CBAT.items=items;CBAT.bytes=bytes;CBAT.built=true;CBAT.active=false;
 cbatActivate(true);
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
  items.push({ch:e.ch,o:e.o,s,c:ib-s,cast:e.cast,m0:G.m0,mb:0});vb+=n}
 /* camadas das originais: sombra (2) se fazem sombra e eram da camada 0; raio (3) se eram da camada 0; 4 = era só da 1 */
 for(const it of items){const m0=it.m0;it.mb=((m0&1)?(CBAT.L_RAY|(it.cast?CBAT.L_SH:0)):0)|((m0&2)?CBAT.L_MAIN1:0)|((m0&~3)&~(1<<31))}
 const mk=mat=>{const bm=new THREE.BatchedMesh(items.length+1,1,1,mat);bm.geometry.dispose();bm.geometry=geo;
  bm.perObjectFrustumCulled=false;bm.sortObjects=false;bm.frustumCulled=false;bm.matrixAutoUpdate=false;bm.castShadow=false;bm.receiveShadow=G.rs;
  bm.renderOrder=G.ro;bm.layers.mask=G.m0&3?G.m0&3:G.m0;bm.name='cbat';bm.raycast=function(){};
  bm.onBeforeRender=function(){};bm.onBeforeShadow=function(){};
  bm.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e5);bm.boundingBox=new THREE.Box3(new THREE.Vector3(-1e5,-1e5,-1e5),new THREE.Vector3(1e5,1e5,1e5));
  const md=bm._matricesTexture.image.data;CBAT_I4.toArray(md,0);bm._matricesTexture.needsUpdate=true;bm._indirectTexture.needsUpdate=true;
  bm._multiDrawBytesPerElement=idx.BYTES_PER_ELEMENT;bm._multiDrawCount=0;bm.visible=false;bm.userData.cbat=true;return bm};
 const B={m:G.m,items,bytes,bpe:idx.BYTES_PER_ELEMENT,bm:null,far:null,n:0,nf:0};
 B.bm=mk(cbatLiveMat(G.m));
 if(cbatFarOK(G.m))B.far=mk(cbatLiveMat(farMaterial(G.m)));
 /* a cópia na CPU só serve para subir: depois do envio à GPU ela é solta (como o geoDrop do celular), então os lotes
    não dobram a memória RAM. Raio/colisão usam as malhas originais, que continuam com os dados. */
 if(CBAT.drop!==false){const drop=function(){if(this.array)this.array=null};for(const k in geo.attributes)geo.attributes[k].onUpload(drop);geo.index.onUpload(drop)}
 return B}
function cbatActivate(on){if(!CBAT.built)return;for(const B of CBAT.list){for(const it of B.items)cbatSetMask(it.o,on?it.mb:it.m0);if(!on){B.bm.visible=false;if(B.far)B.far.visible=false}}CBAT.active=on}
/* lista de pedaços (por quadro, depois do cullChunks; e antes de cada render com outra câmera: reflexo, portal) */
function cbatSync(){if(!CBAT.built)return;
 const want=CBAT.on&&!(typeof ITS!=='undefined'&&ITS.on)&&!(typeof dkOn==='function'&&dkOn('lotes'));
 if(want!==CBAT.active)cbatActivate(want);if(!want)return;
 const ANY=CBAT.ANY;let draws=0,pieces=0;
 for(const B of CBAT.list){const bm=B.bm,st=bm._multiDrawStarts,ct=bm._multiDrawCounts,F=B.far,fst=F&&F._multiDrawStarts,fct=F&&F._multiDrawCounts,bpe=B.bpe;
  let n=0,nf=0,end=-1,endF=-1;
  for(const it of B.items){const o=it.o;if(!it.ch.group.visible||!o.visible||!(o.layers.mask&ANY))continue;pieces++;
   if(F&&it.ch._far){if(nf&&endF===it.s)fct[nf-1]+=it.c;else{fst[nf]=it.s*bpe;fct[nf]=it.c;nf++}endF=it.s+it.c}
   else{if(n&&end===it.s)ct[n-1]+=it.c;else{st[n]=it.s*bpe;ct[n]=it.c;n++}end=it.s+it.c}}
  bm._multiDrawCount=n;bm.visible=n>0;if(n)draws++;
  if(F){F._multiDrawCount=nf;F.visible=nf>0;if(nf)draws++}}
 CBAT.draws=draws;CBAT.pieces=pieces}
