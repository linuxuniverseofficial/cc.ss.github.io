'use strict';
/* Coastal Chaos · js/66-hlod.js — HLOD (v1 r49): grupos de 2×2 chunks distantes viram poucas malhas, uma por material.
   Script clássico (não é módulo): todos os js/NN-*.js dividem o mesmo escopo global e entram na ordem do index.html.

   Como funciona
   - hlodBuild() roda no fim do generateCity (loading), depois de tudo que mexe na geometria dos chunks (pylonsBuild abaixa
     telhados, finishParkingRoads etc.). Para cada grupo de HLOD.K×HLOD.K chunks junta, POR MATERIAL, as malhas estáticas que
     continuam aparecendo de longe (paredes, telhados, calçada, rua, vidros, castelo, prédios especiais...) numa malha só,
     em coordenada de mundo. Usa os MESMOS materiais (e o mesmo farMaterial Lambert que o chunk usaria de longe), então
     nenhum programa novo é compilado e o visual de longe é o mesmo do chunk.
   - Fica de fora (continua no chunk e no LOD normal): lotes com dither do chunkLod (já somem antes da distância do HLOD),
     InstancedMesh, malhas com material em array, onBeforeRender próprio, drawRange parcial, ou que se mexem
     (matrixAutoUpdate = portões, placas de semáforo).
   - hlodTick() (chamado pelo cullChunks): grupo cujo retângulo está a mais de hlodDist() da câmera liga o HLOD: as malhas
     de origem dos chunks dele ficam ocultas (junto com fios/cabos e InstancedMesh pequenos, que de longe nem aparecem) e o
     chunk pula o chunkLod. O brilho dos postes (lampIM.glow) continua. Distância = fim da faixa "far" do LOD (+folga) e
     nunca menos que HLOD.min, então tudo o que o HLOD não tem já estava invisível nessa distância.
   - Sombra: shadowChunksForce (js/02) chama hlodShadowShow/hlodShadowRestore para chunks perto do alvo da sombra.
   - Placas/cartazes com textura própria (1 draw call cada) vão para um atlas 64×64 por placa (hlodAtlasBuild); peças "lisas"
     (Lambert de longe só com cor) viram um material só (HLOD.bakeMat, cor do material gravada no vértice).
   - Memória: ~60 MB de geometria a mais na cidade 14×14. Não monta quando a distância de visão nunca chegaria ao HLOD.
   - Desligar: HLOD.on=false (console) volta ao caminho antigo no quadro seguinte. Diagnóstico: hlodStats(). */
const HLOD={on:true,K:2,min:150,tiny:2,clusters:[],group:null,ms:0,tris:0,bytes:0};
function hlodDist(){const factor=objectDistanceFactor(),far=(MOB_LITE?80:100)*factor,fw=(MOB_LITE?7:10)*factor;return Math.max(HLOD.min,far+fw+10)}
/* malhas controladas pelo dither do chunkLod (somem antes do HLOD; o chunkLod é dono do .visible delas) */
function hlodLodSet(ch){return new Set([ch.lodNearMesh,ch.fenceMesh,ch.lodMidMesh,ch.markMesh,ch.binMesh,ch.wireIns,ch.tlpMesh,ch.plantMesh,ch.forestTreeMesh,ch.glowMesh,ch.neonMesh,ch.neonDNMesh,ch.adMesh,ch.magMesh,ch.lodFarWindowMesh,...(ch.tlIMs||[]),ch.lampIM&&ch.lampIM.pole,ch.lampIM&&ch.lampIM.head].filter(Boolean))}
/* material que o chunk usa de longe: Standard opaco vira o farMaterial (mesmo critério do chunkLod) */
function hlodMat(ch,o){const m=o.material;const M=city.M;
 if(m&&m.isMeshStandardMaterial&&m!==M.plant&&m!==M.cloth&&m!==M.signal&&!m.transparent)return farMaterial(m);return m}
function hlodClear(){for(const cl of HLOD.clusters)for(const ch of cl.chunks)if(ch._hlodOn)hlodHide(ch,false);HLOD.clusters=[];
 if(HLOD.group){if(HLOD.group.parent)HLOD.group.parent.remove(HLOD.group);HLOD.group.traverse(o=>{if(o.geometry)o.geometry.dispose()})}HLOD.group=null}
function hlodBuild(){const t0=performance.now();hlodClear();if(!city.chunks||!city.group)return;
 /* com a distância de visão atual o HLOD nunca ligaria (ex.: preset BAIXO): não gasta a memória. Volta na próxima cidade */
 if(drawDistanceMeters()<hlodDist()+20){HLOD.skipped=true;return}HLOD.skipped=false;
 /* material único das peças "lisas" (Lambert de longe só com cor por vértice): a cor do material vai para o vértice */
 HLOD.bakeMat=new THREE.MeshLambertMaterial({vertexColors:true});HLOD.bakeMat.name='hlodBake';if(city.mats)city.mats.push(HLOD.bakeMat);
 const NC=Math.ceil(city.N/CS),K=HLOD.K,grp=new THREE.Group(),shared=new Set(Object.values(city.M).filter(m=>m&&m.isMaterial));grp.name='hlod';grp.matrixAutoUpdate=false;HLOD.group=grp;city.group.add(grp);
 const I=new THREE.Matrix4(),NM=new THREE.Matrix3(),v=new THREE.Vector3();let tris=0,bytes=0;const all=[],atl=[];
 /* 1ª passada: separa o que entra em cada grupo */
 for(let ci0=0;ci0<NC;ci0+=K)for(let cj0=0;cj0<NC;cj0+=K){
  const cl={chunks:[],meshes:[],on:false,x0:Infinity,z0:Infinity,x1:-Infinity,z1:-Infinity,y1:0,group:new THREE.Group(),parts:new Map()},parts=cl.parts;
  for(let ci=ci0;ci<ci0+K&&ci<NC;ci++)for(let cj=cj0;cj<cj0+K&&cj<NC;cj++){const ch=city.chunks.get(ci+','+cj);if(!ch)continue;
   cl.chunks.push(ch);ch._hlodCl=cl;ch._hlodOn=false;ch._hlodHide=[];
   cl.x0=Math.min(cl.x0,ch.x0);cl.z0=Math.min(cl.z0,ch.z0);cl.x1=Math.max(cl.x1,ch.x1);cl.z1=Math.max(cl.z1,ch.z1);cl.y1=Math.max(cl.y1,ch.y1||60);
   const lod=hlodLodSet(ch),glow=ch.lampIM&&ch.lampIM.glow;ch.group.updateMatrixWorld(true);
   const walk=(o,stat)=>{for(const c of o.children){if(!c.visible)continue;const st=stat&&!c.matrixAutoUpdate;
     if(c.isLine||c.isPoints){if(o===ch.group)ch._hlodHide.push(c);continue}
     if(c.isInstancedMesh){if(o===ch.group&&!lod.has(c)&&c!==glow)ch._hlodHide.push(c);continue}
     if(c.isMesh&&!c.isSkinnedMesh&&!lod.has(c)&&st&&hlodTake(c)){
      if(c.material===city.M.cloth){ch._hlodHide.push(c);continue} /* roupa no varal: some de longe */
      if(!shared.has(c.material)){
       /* placa/cartaz com textura própria: vai para o atlas do HLOD (uma malha por grupo para todas) */
       const ak=hlodAtlasKind(c);if(ak){const key='atlas|'+ak+'|'+c.renderOrder;let L=parts.get(key);if(!L)parts.set(key,L={atlas:ak,src:c,list:[],layers:0});L.list.push(c);L.layers|=c.layers.mask;atl.push(c);ch._hlodHide.push(c);continue}
       /* peça pequena com material próprio que não cabe no atlas: poucos pixels a 150 m+ → só some */
       const g=c.geometry;if(!g.boundingSphere)g.computeBoundingSphere();if(g.boundingSphere.radius*c.matrixWorld.getMaxScaleOnAxis()<HLOD.tiny){ch._hlodHide.push(c);continue}}
      const m=hlodMat(ch,c);
      /* chave = material + ordem de desenho (camadas somadas: o reflexo também vê). Atributos diferentes (isoId, aTop,
         surfaceKind...) se juntam: quem não tem recebe 0, o mesmo valor que o shader lê quando o atributo falta.
         receiveShadow: o do 1º da lista (combinação já usada pelos chunks; a essa distância o mapa de sombra não chega) */
      const bake=hlodBakeable(m),key=(bake?'bake':m.uuid)+'|'+c.renderOrder;let L=parts.get(key);if(!L)parts.set(key,L={m:bake?HLOD.bakeMat:m,bake,src:c,list:[],layers:0});L.list.push(c);L.layers|=c.layers.mask;ch._hlodHide.push(c)}
     if(c.children.length&&!c.isInstancedMesh)walk(c,st)}};
   walk(ch.group,true)}
  if(cl.chunks.length)all.push(cl)}
 const AT=hlodAtlasBuild(atl);
 /* 2ª passada: monta as malhas */
 for(const cl of all){
  for(const L of cl.parts.values()){const {bake,src,list,layers}=L;
   for(const sub of (bake||L.atlas)?[list]:hlodAttrSplit(list)){const geo=L.atlas?hlodMergeAtlas(sub,AT,v,NM,I):bake?hlodMergeBake(sub,I,NM,v):hlodMerge(sub,I,NM,v);if(!geo)continue;
    const m=L.atlas?AT.mats[L.atlas]:L.m,mesh=new THREE.Mesh(geo,m);mesh.matrixAutoUpdate=false;mesh.castShadow=false;mesh.receiveShadow=(bake||L.atlas)?true:src.receiveShadow;mesh.layers.mask=layers;mesh.renderOrder=src.renderOrder;mesh.name='hlod';
    cl.group.add(mesh);cl.meshes.push(mesh);tris+=(geo.index?geo.index.count:geo.attributes.position.count)/3;for(const k in geo.attributes)bytes+=geo.attributes[k].array.byteLength;if(geo.index)bytes+=geo.index.array.byteLength}}
  delete cl.parts;cl.group.visible=false;cl.group.matrixAutoUpdate=false;grp.add(cl.group);HLOD.clusters.push(cl)}
 grp.updateMatrixWorld(true);for(const cl of HLOD.clusters)for(const m of cl.meshes)geoDropAfterUpload(m); /* v1 r93: celular solta a cópia em JS (js/03 GEODROP) */HLOD.tris=tris;HLOD.bytes=bytes;HLOD.atlasN=AT.n;HLOD.ms=performance.now()-t0}
/* Atlas das placas: malha pequena (≤ 24 triângulos) com MeshBasic/MeshLambert + mapa de imagem/canvas, opaca, sem emissão,
   sem shader próprio e com UV dentro da imagem (sem repetir). Tipo = basic|lambert + lado (frente/dupla). */
function hlodAtlasKind(o){const m=o.material,g=o.geometry;if(!m||!(m.isMeshBasicMaterial||m.isMeshLambertMaterial)||!m.map||m.transparent&&!(m.alphaTest>0)||m.alphaMap||m.emissiveMap||m.vertexColors&&!g.attributes.color)return null;
 if(m.onBeforeCompile&&m.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile)return null;if(m.isMeshLambertMaterial&&m.emissive&&(m.emissive.r+m.emissive.g+m.emissive.b)>0)return null;
 if(m.blending!==THREE.NormalBlending||DN_SIGNS.has(m)||m.side===THREE.BackSide)return null;
 const img=m.map.image;if(!img||!(img.width>0&&img.height>0)||!(img instanceof HTMLCanvasElement||img instanceof HTMLImageElement||(typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap)))return null;
 const uv=g.attributes.uv;if(!uv)return null;const n=g.index?g.index.count:g.attributes.position.count;if(n>72)return null;
 const t=m.map;if(t.matrixAutoUpdate)t.updateMatrix();const e=t.matrix.elements;
 for(let i=0;i<uv.count;i++){const u=uv.getX(i),w=uv.getY(i),x=e[0]*u+e[3]*w+e[6],y=e[1]*u+e[4]*w+e[7];if(x<-.02||x>1.02||y<-.02||y>1.02)return null}
 return (m.isMeshLambertMaterial?'lambert':'basic')+(m.side===THREE.DoubleSide?'2':'1')+(m.alphaTest>0?'a':'')}
function hlodAtlasBuild(list){const cells=new Map();for(const o of list){const t=o.material.map;if(!cells.has(t))cells.set(t,null)}
 const n=cells.size,CSZ=64,cols=Math.max(1,Math.ceil(Math.sqrt(n))),S=Math.max(64,THREE.MathUtils.ceilPowerOfTwo(cols*CSZ)),AT={n,S,CSZ,cells,mats:{}};if(!n)return AT;
 const cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d');let k=0;
 for(const t of cells.keys()){const cx=(k%cols)*CSZ,cy=Math.floor(k/cols)*CSZ;k++;try{g.drawImage(t.image,cx,cy,CSZ,CSZ)}catch(e){}cells.set(t,{cx,cy})}
 const tex=new THREE.CanvasTexture(cv);tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.anisotropy=1;tex.isHlodAtlas=true;AT.tex=tex;if(city.mats)city.mats.push(tex);
 for(const kind of ['basic1','basic2','lambert1','lambert2','basic1a','basic2a','lambert1a','lambert2a']){const P={map:tex,vertexColors:true,side:kind[kind.length-1]==='2'||kind.endsWith('2a')?THREE.DoubleSide:THREE.FrontSide,alphaTest:kind.endsWith('a')?.4:0};
  const m=kind.startsWith('lambert')?new THREE.MeshLambertMaterial(P):new THREE.MeshBasicMaterial(P);m.name='hlodAtlas-'+kind;AT.mats[kind]=m;if(city.mats)city.mats.push(m)}
 return AT}
function hlodMergeAtlas(list,AT,v,NM,I){let nv=0,ni=0;for(const o of list){const g=o.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
 if(!nv||!ni)return null;const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=new Float32Array(nv*3),uvs=new Float32Array(nv*2),idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let vo=0,io=0;const S=AT.S,cs=AT.CSZ;
 for(const o of list){const g=o.geometry,m=o.material,t=m.map,cell=AT.cells.get(t),P=g.attributes.position,N=g.attributes.normal,C=m.vertexColors?g.attributes.color:null,U=g.attributes.uv,cnt=P.count,mw=o.matrixWorld,ident=mw.equals(I),flip=!ident&&mw.determinant()<0,mc=m.color,e=t.matrix.elements;if(!ident)NM.getNormalMatrix(mw);
  for(let i=0;i<cnt;i++){const j=(vo+i)*3;v.fromBufferAttribute(P,i);if(!ident)v.applyMatrix4(mw);pos[j]=v.x;pos[j+1]=v.y;pos[j+2]=v.z;
   if(N){v.fromBufferAttribute(N,i);if(!ident)v.applyMatrix3(NM).normalize();nor[j]=v.x;nor[j+1]=v.y;nor[j+2]=v.z}else nor[j+1]=1;
   if(C){col[j]=C.getX(i)*mc.r;col[j+1]=C.getY(i)*mc.g;col[j+2]=C.getZ(i)*mc.b}else{col[j]=mc.r;col[j+1]=mc.g;col[j+2]=mc.b}
   const u0=U.getX(i),w0=U.getY(i);let x=Math.min(1,Math.max(0,e[0]*u0+e[3]*w0+e[6])),y=Math.min(1,Math.max(0,e[1]*u0+e[4]*w0+e[7]));
   /* imagem com flipY: v=1 é a linha de cima; o atlas também usa flipY */const top=t.flipY?1-y:y;const X=cell.cx+.5+x*(cs-1),Y=cell.cy+.5+top*(cs-1);
   uvs[(vo+i)*2]=X/S;uvs[(vo+i)*2+1]=1-Y/S}
  if(g.index){const s=g.index.array,c=g.index.count;for(let i=0;i<c;i+=3){const a=s[i]+vo,b=s[i+1]+vo,f=s[i+2]+vo;if(flip){idx[io++]=a;idx[io++]=f;idx[io++]=b}else{idx[io++]=a;idx[io++]=b;idx[io++]=f}}}
  else{for(let i=0;i<cnt;i+=3){if(flip){idx[io++]=vo+i;idx[io++]=vo+i+2;idx[io++]=vo+i+1}else{idx[io++]=vo+i;idx[io++]=vo+i+1;idx[io++]=vo+i+2}}}
  vo+=cnt}
 const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(pos,3));out.setAttribute('normal',new THREE.BufferAttribute(nor,3));out.setAttribute('color',new THREE.BufferAttribute(col,3));out.setAttribute('uv',new THREE.BufferAttribute(uvs,2));out.setIndex(new THREE.BufferAttribute(idx,1));
 out.computeBoundingBox();out.computeBoundingSphere();return out}
/* Lambert opaco sem textura, sem emissão e sem shader próprio (só o GRÃO global, que o material do HLOD também ganha):
   desenha igual com a cor do material multiplicada na cor do vértice → tudo isso vira UMA malha por grupo */
function hlodBakeable(m){if(!m||!m.isMeshLambertMaterial||m.map||m.emissiveMap||m.alphaMap||m.transparent||m.alphaTest>0||m.side!==THREE.FrontSide||!m.visible)return false;
 if(m.emissive&&(m.emissive.r+m.emissive.g+m.emissive.b)>0)return false;const u=m.userData||{};if(u.surfaceAtlas||u.bldLit!=null||u.fwAtlas)return false;
 if(DN_SIGNS.has(m))return false;for(const p of FAR_MATERIAL_PAIRS)if(p.m===m){const s=p.src;if(s.emissive&&(s.emissive.r+s.emissive.g+s.emissive.b)>0)return false;break}return true}
function hlodMergeBake(list,I,NM,v){let nv=0,ni=0;for(const o of list){const g=o.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
 if(!nv||!ni)return null;const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=new Float32Array(nv*3),idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let vo=0,io=0;
 for(const o of list){const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,C=g.attributes.color,cnt=P.count,mw=o.matrixWorld,ident=mw.equals(I),flip=!ident&&mw.determinant()<0,mc=hlodMat(null,o).color;if(!ident)NM.getNormalMatrix(mw);
  for(let i=0;i<cnt;i++){const j=(vo+i)*3;v.fromBufferAttribute(P,i);if(!ident)v.applyMatrix4(mw);pos[j]=v.x;pos[j+1]=v.y;pos[j+2]=v.z;
   if(N){v.fromBufferAttribute(N,i);if(!ident)v.applyMatrix3(NM).normalize();nor[j]=v.x;nor[j+1]=v.y;nor[j+2]=v.z}else nor[j+1]=1;
   if(C){col[j]=C.getX(i)*mc.r;col[j+1]=C.getY(i)*mc.g;col[j+2]=C.getZ(i)*mc.b}else{col[j]=mc.r;col[j+1]=mc.g;col[j+2]=mc.b}}
  if(g.index){const s=g.index.array,c=g.index.count;for(let i=0;i<c;i+=3){const a=s[i]+vo,b=s[i+1]+vo,e=s[i+2]+vo;if(flip){idx[io++]=a;idx[io++]=e;idx[io++]=b}else{idx[io++]=a;idx[io++]=b;idx[io++]=e}}}
  else{for(let i=0;i<cnt;i+=3){if(flip){idx[io++]=vo+i;idx[io++]=vo+i+2;idx[io++]=vo+i+1}else{idx[io++]=vo+i;idx[io++]=vo+i+1;idx[io++]=vo+i+2}}}
  vo+=cnt}
 const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(pos,3));out.setAttribute('normal',new THREE.BufferAttribute(nor,3));out.setAttribute('color',new THREE.BufferAttribute(col,3));out.setIndex(new THREE.BufferAttribute(idx,1));
 out.computeBoundingBox();out.computeBoundingSphere();return out}
/* entra no HLOD? malha comum, material único, sem onBeforeRender, drawRange inteiro, sem morph */
function hlodTake(o){const g=o.geometry,m=o.material;if(!g||!g.isBufferGeometry||!g.attributes.position||!m||Array.isArray(m))return false;
 if(o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender||o.onAfterRender!==THREE.Object3D.prototype.onAfterRender)return false;
 if(g.morphAttributes&&Object.keys(g.morphAttributes).length)return false;if(g.groups&&g.groups.length>1)return false;
 const n=g.index?g.index.count:g.attributes.position.count;if(g.drawRange.start!==0||(Number.isFinite(g.drawRange.count)&&g.drawRange.count<n))return false;
 for(const k in g.attributes){const a=g.attributes[k];if(a.isInterleavedBufferAttribute||!a.array)return false}
 /* atributo extra (clothPin, windPivot...) guarda posição de mundo: só junta se a malha já está em coordenada de mundo */
 const extra=Object.keys(g.attributes).some(k=>!['position','normal','uv','uv2','color','aTop','isoId','surfaceKind','streetWindow'].includes(k));
 if(extra&&!o.matrixWorld.equals(new THREE.Matrix4()))return false;return true}
/* separa a lista em grupos com atributos compatíveis (mesmo nome = mesmo tamanho/tipo; color/normal/uv obrigatórios iguais) */
function hlodAttrSplit(list){const out=[];
 for(const o of list){const g=o.geometry;let hit=null;
  for(const grp of out){let ok=true;for(const k of ['normal','uv','color'])if(!!g.attributes[k]!==!!grp.desc[k]){ok=false;break}
   if(ok)for(const k in g.attributes){const a=g.attributes[k],d=grp.desc[k];if(d&&(d.n!==a.itemSize||d.t!==a.array.constructor||d.norm!==a.normalized)){ok=false;break}}
   if(ok){hit=grp;break}}
  if(!hit)out.push(hit={desc:{},list:[]});hit.list.push(o);for(const k in g.attributes){const a=g.attributes[k];if(!hit.desc[k])hit.desc[k]={n:a.itemSize,t:a.array.constructor,norm:a.normalized}}}
 return out.map(g=>{g.list.desc=g.desc;return g.list})}
function hlodMerge(list,I,NM,v){let nv=0,ni=0;for(const o of list){const g=o.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
 if(!nv||!ni)return null;const out=new THREE.BufferGeometry(),A={};
 for(const k in list.desc){const d=list.desc[k];A[k]={arr:new d.t(nv*d.n),n:d.n,norm:d.norm}}
 const idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let vo=0,io=0;
 for(const o of list){const g=o.geometry,P=g.attributes.position,cnt=P.count,mw=o.matrixWorld,ident=mw.equals(I),flip=!ident&&mw.determinant()<0;if(!ident)NM.getNormalMatrix(mw);
  for(const k in A){const a=g.attributes[k],d=A[k];if(a)d.arr.set(a.array.subarray(0,cnt*d.n),vo*d.n);else if(d.n===4)for(let i=vo;i<vo+cnt;i++)d.arr[i*4+3]=1}
  if(!ident){const p=A.position.arr;for(let i=vo;i<vo+cnt;i++){v.fromArray(p,i*3).applyMatrix4(mw).toArray(p,i*3)}
   if(A.normal){const q=A.normal.arr;for(let i=vo;i<vo+cnt;i++){v.fromArray(q,i*3).applyMatrix3(NM).normalize().toArray(q,i*3)}}}
  if(g.index){const s=g.index.array,c=g.index.count;for(let i=0;i<c;i+=3){const a=s[i]+vo,b=s[i+1]+vo,e=s[i+2]+vo;if(flip){idx[io++]=a;idx[io++]=e;idx[io++]=b}else{idx[io++]=a;idx[io++]=b;idx[io++]=e}}}
  else{for(let i=0;i<cnt;i+=3){if(flip){idx[io++]=vo+i;idx[io++]=vo+i+2;idx[io++]=vo+i+1}else{idx[io++]=vo+i;idx[io++]=vo+i+1;idx[io++]=vo+i+2}}}
  vo+=cnt}
 for(const k in A){const d=A[k];out.setAttribute(k,new THREE.BufferAttribute(d.arr,d.n,d.norm))}out.setIndex(new THREE.BufferAttribute(idx,1));
 out.computeBoundingBox();out.computeBoundingSphere();return out}
/* esconde/mostra as malhas de origem do chunk (guarda o .visible de antes) */
function hlodHide(ch,on){if(ch._hlodOn===on)return;ch._hlodOn=on;
 if(on){for(const o of ch._hlodHide){o.userData.hlodV=o.visible;o.visible=false}}
 else{for(const o of ch._hlodHide){if(o.userData.hlodV!==undefined){o.visible=o.userData.hlodV;delete o.userData.hlodV}}}}
/* chamado pelo cullChunks antes do laço dos chunks: decide grupo a grupo; devolve false se o HLOD está desligado */
function hlodTick(fr,bx,fogFar,occOK){
 if(!HLOD.clusters.length)return false;const on=HLOD.on&&!(typeof ITS!=='undefined'&&ITS.on),D=hlodDist(),cx=camera.position.x,cz=camera.position.z;
 for(const cl of HLOD.clusters){const d=Math.hypot(Math.max(cl.x0-cx,0,cx-cl.x1),Math.max(cl.z0-cz,0,cz-cl.z1));
  const want=on&&d>(cl.on?D-8:D+8);
  if(want!==cl.on){cl.on=want;for(const ch of cl.chunks)hlodHide(ch,want)}
  let vis=false;if(cl.on&&d<=fogFar+12){bx.min.set(cl.x0-12,-5,cl.z0-12);bx.max.set(cl.x1+12,cl.y1+8,cl.z1+12);vis=fr.intersectsBox(bx)}
  if(occOK){if(vis)vis=occVisible(cl,d);else occOut(cl)} /* v1 r50: occlusion culling (js/67) */
  if(cl.group.visible!==vis)cl.group.visible=vis}
 return true}
/* sombra: chunk em HLOD perto do alvo da sombra volta a mostrar as malhas de origem só durante o passe de sombra */
function hlodShadowShow(ch,list){if(!ch._hlodOn)return;for(const o of ch._hlodHide)o.visible=o.userData.hlodV!==undefined?o.userData.hlodV:true;list.push(ch)}
function hlodShadowRestore(list){for(const ch of list)if(ch._hlodOn)for(const o of ch._hlodHide)o.visible=false;list.length=0}
function hlodStats(){let on=0,vis=0,calls=0;for(const cl of HLOD.clusters){if(cl.on)on++;if(cl.group.visible){vis++;calls+=cl.meshes.length}}
 return{skipped:!!HLOD.skipped,clusters:HLOD.clusters.length,on,visible:vis,meshesDrawn:calls,dist:Math.round(hlodDist()),buildMs:Math.round(HLOD.ms),tris:HLOD.tris,MB:+(HLOD.bytes/1e6).toFixed(1)}}
