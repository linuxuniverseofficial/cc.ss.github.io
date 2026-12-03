'use strict';
/* ================= v1 r59: COLETÁVEIS INSTANCIADOS (PKI) =================
   Antes cada coletável no chão (arma, vida, colete, dinheiro, vinil...) eram 3–6 malhas soltas na cena + 1 aro de brilho,
   ~1,6 draw por item (74 itens ≈ 120 draws na seed 716540). Agora as malhas originais continuam existindo (toda a lógica
   de pegar, girar, quicar, esconder, salvar e online segue mexendo no p.g / p.glow), mas ficam invisíveis no desenho
   (o filho recebe visible=false + userData.pki) e um InstancedMesh por "peça igual" desenha todas de uma vez:
   - chave = geometria (mesma instância, ou mesmo tipo+parâmetros nas geometrias paramétricas) + material sem a cor
     (tipo, mapa, emissivo, metal/rugosidade, transparência, blending, lado, defines/patch). Cor vai por instância.
   - pickupInstTick() (chamado no render) recalcula as matrizes dos itens visíveis: grupo visível, camada de câmera,
     chunk visível (o chunk fora da vista/ocluso também some com os coletáveis dele).
   - Pré-carga (regra do José): pkiPreload() monta uma amostra de cada tipo antes do warmInitialViews e desenha junto,
     então nenhum programa de instancing compila no meio do jogo.
   - Fora daqui: HELD (arma na mão) é removido de `pickups` e não passa por isso. Desligar: PKI.on=false (volta ao antigo). */
const PKI={on:true,B:new Map(),gk:new WeakMap(),seen:new Set(),n:0,draws:0,
 KINDS:['gun','smg','magnum','rpg','grenade','remote','jammer','knife','bat','armor','hp','cash']};
const _pkiM=new THREE.Matrix4(),_pkiC=new THREE.Color();
function pkiGeoKey(g){let k=PKI.gk.get(g);if(k)return k;
 const p=g.parameters;if(p&&!g.type.startsWith('Extrude')&&!g.type.startsWith('Shape')&&!g.type.startsWith('Lathe')){try{k=g.type+JSON.stringify(p)}catch(e){k=g.uuid}}else k=g.uuid;
 PKI.gk.set(g,k);return k}
function pkiMatKey(m){if(m.userData.pkiK)return m.userData.pkiK;
 const h=c=>c?c.getHexString():'-';
 const k=[m.type,m.map?m.map.uuid:'-',h(m.emissive),m.emissiveIntensity,m.metalness,m.roughness,m.transparent?1:0,m.opacity,m.blending,m.side,m.depthWrite?1:0,m.depthTest?1:0,m.polygonOffset?m.polygonOffsetFactor+'/'+m.polygonOffsetUnits:'-',m.alphaTest,m.toneMapped?1:0,m.fog?1:0,
  JSON.stringify(m.defines||{}),m.onBeforeCompile&&m.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile?String(m.onBeforeCompile).length+(m.customProgramCacheKey?m.customProgramCacheKey():''):'-'].join('|');
 m.userData.pkiK=k;return k}
function pkiBucket(o){const key=pkiGeoKey(o.geometry)+'#'+pkiMatKey(o.material)+'#'+(o.castShadow?1:0)+(o.receiveShadow?1:0)+'#'+(o.renderOrder||0);
 let b=PKI.B.get(key);if(b)return b;
 const src=o.material,m=src.clone();m.color&&m.color.set(0xffffff);m.defines=Object.assign({},src.defines||{});
 if(src.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile)m.onBeforeCompile=src.onBeforeCompile;
 if(src.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey)m.customProgramCacheKey=src.customProgramCacheKey;
 m.userData.cached=true;m.userData.shared=true;
 const geo=o.geometry.clone();geo.userData.cached=true; /* cópia própria: o removePickup dá dispose na geometria do item que sai */
 b={key,geo,mat:m,idle:0,uid:pkiGeoKey(o.geometry)===o.geometry.uuid,cap:0,im:null,n:0,cs:o.castShadow,rs:o.receiveShadow,ro:o.renderOrder||0};PKI.B.set(key,b);return b}
function pkiGrow(b,need){let cap=Math.max(8,b.cap);while(cap<need)cap*=2;if(cap===b.cap&&b.im)return;
 if(b.im){scene.remove(b.im);b.im.dispose()}
 const im=new THREE.InstancedMesh(b.geo,b.mat,cap);im.frustumCulled=false;im.castShadow=b.cs;im.receiveShadow=b.rs;im.renderOrder=b.ro;
 im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.instanceColor.setUsage(THREE.DynamicDrawUsage);
 im.count=0;im.name='pkiInst';im.userData.pki=true;b.im=im;b.cap=cap;scene.add(im)}
/* esconde do desenho uma malha original e devolve o balde dela */
/* a original sai do desenho pela camada 30 (nenhuma câmera/sombra usa). Não pelo visible: o updatePickups religa p.glow.visible
   todo quadro (o aro é a própria raiz) e o aro saía em dobro. O visible continua sendo o estado lógico (quem esconde o item). */
function pkiAdopt(o){if(!o.userData.pkiB){o.userData.pkiB=pkiBucket(o);if(o.userData._dkL!==undefined){o.userData.pkiL0=o.userData._dkL;o.userData._dkL=1<<30}else{o.userData.pkiL0=o.layers.mask;o.layers.mask=1<<30}}return o.userData.pkiB}
const pkiDk=o=>o.userData._dkL!==undefined; /* escondido pelo painel DEBUG (camada 31) */
function pkiRelease(){for(const p of pickups)for(const g of [p.g,p.glow])if(g){delete g.userData.pkiL;delete g.userData.pkiS;g.traverse(o=>{if(o.userData.pkiB){if(!pkiDk(o))o.layers.mask=o.userData.pkiL0;delete o.userData.pkiB}})}
 for(const b of PKI.B.values())if(b.im)b.im.count=0}
/* lista fixa de [malha, balde] por raiz (grupo do item e aro), montada 1x */
function pkiList(r){let L=r.userData.pkiL;if(L)return L;L=[];r.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.geometry||!o.material||Array.isArray(o.material))return;L.push([o,pkiAdopt(o)])});r.userData.pkiL=L;return L}
/* estado de cada raiz no quadro: visível + transformação. Os itens agora ficam parados (pickupLay), então quase sempre nada muda
   e o quadro sai sem reescrever nada (só confere ~2 números por item). */
function pkiTick(){if(!PKI.on){if(PKI.n)pkiRelease();PKI.n=0;PKI.sig=null;return}
 const lm=camera.layers.mask;let dirty=PKI.dirty||PKI.lm!==lm||PKI.len!==pickups.length;PKI.lm=lm;PKI.len=pickups.length;PKI.dirty=false;
 for(const p of pickups){const g=p.g;if(!g)continue;const ch=p.ch,chOff=!!(ch&&ch.group&&!ch.group.visible);
  for(const r of (p.glow?[g,p.glow]:[g])){const show=r.parent===scene&&r.visible&&!chOff&&!pkiDk(r);
   const q=r.position,e=r.rotation,k=show?q.x+q.y*7.1+q.z*13.3+e.x*3+e.y*5+e.z*11+r.scale.x*17:-1;
   if(r.userData.pkiS!==k||r.userData.pkiP!==p){r.userData.pkiS=k;r.userData.pkiP=p;dirty=true}}}
 if(!dirty)return;
 for(const b of PKI.B.values())b.n=0;let n=0;
 for(const p of pickups){const g=p.g;if(!g)continue;
  for(const r of (p.glow?[g,p.glow]:[g])){const L=pkiList(r);const sk=r.userData.pkiS;if(sk===-1)continue;if(r.userData.pkiM!==sk){r.userData.pkiM=sk;r.updateMatrixWorld(true)} /* só recalcula a matriz de quem mexeu */
   for(const [o,b] of L){if(!o.visible||pkiDk(o))continue;
    if(b.n>=b.cap)pkiGrow(b,b.n+1);b.im.setMatrixAt(b.n,o.matrixWorld);_pkiC.copy(o.material.color||_pkiC.set(0xffffff));b.im.setColorAt(b.n,_pkiC);b.n++;n++}}}
 let d=0;for(const [k,b] of PKI.B){if(!b.n&&b.uid&&++b.idle>20){if(b.im){scene.remove(b.im);b.im.dispose()}b.geo.dispose();b.mat.dispose();PKI.B.delete(k);continue} /* geometria única sem uso: solta o balde */
  if(b.n)b.idle=0;if(!b.im){if(b.n)pkiGrow(b,b.n);else continue}b.im.count=b.n;b.im.visible=b.n>0; /* v1 r97: balde vazio não vai para o desenho */if(b.n){b.im.instanceMatrix.needsUpdate=true;b.im.instanceColor.needsUpdate=true;d++}}
 PKI.n=n;PKI.draws=d}
/* malha original que alguém tornou invisível de propósito depois de adotada (ex.: p.g.children[i].visible=false) é rara;
   o estado de visibilidade que vale é o do grupo/aro (p.g.visible, p.glow.visible) e a camada, como antes. */
{const f0=render;render=function(){try{pkiTick()}catch(e){console.warn('[pki]',e);PKI.on=false}return f0.apply(this,arguments)}}
/* pré-carga: uma amostra de cada tipo + vinil, desenhadas no warmInitialViews (programas de instancing com e sem sombra) */
function pkiPreload(){const L=[];if(!PKI.on||!city||!city.ext)return L;const fake={pickups:[]};
 for(const k of PKI.KINDS){try{const p=makePickup('__pki_'+k,0,0,1,fake,k);L.push(p)}catch(e){}}
 try{vinylAssets();const g=new THREE.Group(),b=new THREE.Mesh(VINYL.geo.box,VINYL.mat.box),dd=new THREE.Mesh(VINYL.geo.disc,VINYL.mat.disc),r=new THREE.Mesh(VINYL.geo.ring,VINYL.mat.ring);
  for(const o of [b,dd,r])o.userData.shared=true;g.add(b,dd);r.renderOrder=2;scene.add(g,r);const p={id:'__pki_vinyl',x:0,z:0,ammo:0,g,glow:r,ch:fake,kind:'vinyl',y0:0};pickups.push(p);L.push(p)}catch(e){}
 for(const p of L){p.pkiPre=true;p.netDrop=true;p.lay=1;p.x=PL.x+60;p.z=PL.z+60;p.g.position.set(p.x,-60,p.z);if(p.glow)p.glow.position.set(p.x,-60,p.z)} /* debaixo do chão, longe do alcance de pegar; netDrop: o removePickup não avisa o servidor online */
 try{pkiTick();renderer.compile(scene,camera)}catch(e){console.warn('pkiPreload',e)}return L}
function pkiPreloadDone(L){for(const p of L)try{removePickup(p)}catch(e){}try{pkiTick()}catch(e){}}
{const f0=warmInitialViews;warmInitialViews=async function(){const L=pkiPreload();try{return await f0.apply(this,arguments)}finally{pkiPreloadDone(L)}}}
/* DEBUG (regra v1 r58): medidor de CPU na chave de coletáveis; os InstancedMesh seguem a camada dos originais (colet esconde o original → some daqui) */
try{if(typeof dkWrap==='function')dkWrap('pkiTick',['Coletáveis (instâncias)','Pickups (instances)'],'colet') /* v1 r60: rótulo é [pt,en] (era texto solto: aparecia só uma letra) */}catch(e){}
