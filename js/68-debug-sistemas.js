'use strict';
/* Coastal Chaos · js/68-debug-sistemas.js — DEBUG de sistemas (v1 r56, pedido do José).
   Para achar o que pesa em cada máquina (RX 6600, BC-250, celular): MONITOR (F3 ou botão MONITOR do menu, também no toque) → DEBUG.
   Abrir o painel conta como cheat (save desativado), no PC e no celular.
   - SISTEMAS: cada um pode ser desligado ("morto"); só o jogador nunca some (José: "tudo pode sumir, até os carros do jogador"). Desligar = as malhas dele saem da camada da câmera (camada 31: não desenham nem fazem
     sombra; o LOD não mexe em camadas) e a função dele por quadro deixa de rodar. Ao lado, o tempo de CPU que ele gasta por quadro (ms).
     A escolha fica guardada (localStorage 'ccss_dbgk') e vale também no loading: sistemas desligados pulam as etapas deles
     (personagens, veículos, bichos, interiores). RECARREGAR CIDADE refaz a cidade com a mesma seed (mesmo caminho da viagem no tempo).
   - GRÁFICOS: espelho dos controles do menu Configurações › Gráficos (mesmo elemento de origem, mesmo evento): mexer aqui = mexer lá.
   - COLISÕES / WIREFRAME: os botões do debug visual (DBGWF, js/26).
   Nada aqui roda no jogo normal: os embrulhos só medem com o MONITOR ligado e só cortam com alguma chave desligada. */
const DBGK={k:{},open:false,L:31,hid:{},prof:{},acc:{},frames:0,t0:0,sweepT:0,LS:'ccss_dbgk',el:null,busy:false};
/* [chave, PT, EN, grupo, pula no loading (PT, EN)] */
const DBGK_DEF=[
 ['ceu','Céu','Sky','MUNDO'],
 ['nuvens','Nuvens e sombra das nuvens','Clouds and cloud shadows','MUNDO'],
 ['clima','Clima (chuva, raios, poças)','Weather (rain, lightning, puddles)','MUNDO'],
 ['agua','Água (rio, mar, peixes, lanchas)','Water (river, sea, fish, boats)','MUNDO'],
 ['predios','Prédios (paredes, telhados, janelas)','Buildings (walls, roofs, windows)','MUNDO'],
 ['detalhes','Detalhes da rua (postes, placas, neon, cercas)','Street details (lamps, signs, neon, fences)','MUNDO'],
 ['veg','Vegetação (árvores, plantas, milharal)','Vegetation (trees, plants, corn)','MUNDO'],
 ['chao','Chão e ruas (asfalto, calçadas, areia)','Ground and streets (asphalt, sidewalks, sand)','MUNDO'],
 ['grama','Grama (tufos nos gramados)','Grass (tufts on lawns)','MUNDO'],
 ['longe','Cidade distante (HLOD)','Distant city (HLOD)','MUNDO'],
 ['janint','Janelas com interior (foto + reflexo)','Interior windows (photo + reflection)','MUNDO'],
 ['lotes','Lotes por material (desligado = cada chunk desenha sozinho, como antes)','Material batches (off = each chunk draws on its own, as before)','MUNDO'],
 ['peds','Pedestres','Pedestrians','VIDA','personagens','characters'],
 ['carros','Veículos (trânsito e estacionados)','Vehicles (traffic and parked)','VIDA','veículos','vehicles'],
 ['bichos','Animais (cães, gatos, aves)','Animals (dogs, cats, birds)','VIDA','bichos','animals'],
 ['colet','Coletáveis no chão (armas, vida, colete, vinis)','Pickups on the ground (weapons, health, armor, vinyls)','VIDA'],
 ['part','Partículas (fumaça, faíscas)','Particles (smoke, sparks)','EFEITOS'],
 ['mini','Minimapa','Minimap','INTERFACE'],
 ['interiores','Interiores','Interiors','VIDA','interiores','interiors'],
 ['pesca','Pesca (vara, boia, peixes, cardumes, compradores)','Fishing (rod, bobber, fish, schools, buyers)','VIDA'],
 ['lanchonete','Lanchonete BURGÃO (porta, drive-thru, setas)','BURGÃO burger joint (door, drive-thru, arrows)','VIDA'],
 ['nado','Nado (desligado = afoga ao entrar na água funda, como antes)','Swimming (off = drown in deep water, as before)','VIDA'],
 ['resto','Resto do cenário (casa segura, missões, especiais, marcadores)','Everything else (safe house, missions, specials, markers)','VIDA']];
/* sistemas medidos (CPU, ms/quadro): função global → rótulo. 'k' = chave de sistema que ela pertence (mostra o ms na linha da chave) */
const DBGK_PROF=[['update','Mundo (update total)','World (update total)'],['render','Render (envio p/ GPU)','Render (GPU submit)'],
 ['updatePlayer','Jogador','Player'],['updatePeds','Pedestres','Pedestrians','peds'],['populate','Nascimento do trânsito','Traffic spawn','carros'],
 ['writeInstances','Carros instanciados','Instanced cars','carros'],['occIssue','Oclusão (pedidos à GPU)','Occlusion (GPU queries)'],['occPoll','Oclusão (respostas)','Occlusion (results)'],['updatePolice','Polícia','Police'],['aqTick','Água','Water','agua'],['riverBoatsTick','Lanchas do rio','River boats','agua'],
 ['updateWeather','Clima','Weather','clima'],['updateLightning','Raios','Lightning','clima'],['renderReflection','Reflexo das poças','Puddle reflection','clima'],['csTick','Nuvens','Clouds','nuvens'],
 ['updateDayNight','Dia/noite','Day/night'],['cullChunks','Chunks (LOD/culling)','Chunks (LOD/culling)'],['grassTick','Grama','Grass','grama'],['hlodTick','HLOD','HLOD','longe'],['cbatSync','Lotes por material','Material batches','lotes'],
 ['updatePickups','Coletáveis','Pickups','colet'],['animalsTick','Animais de rua','Street animals','bichos'],['petsTick','Pets','Pets','bichos'],['birdsTick','Aves','Birds','bichos'],
 ['updateParts','Partículas','Particles','part'],['drawMinimap','Minimapa','Minimap','mini'],['drawBigmap','Mapa grande','Big map'],
 ['weaponTick','Armas','Weapons'],['updateNearbyLampLights','Luz dos postes','Lamp lights'],['updateHeadlights','Faróis','Headlights'],
 ['updateAudio','Áudio','Audio'],['updateCamera','Câmera','Camera'],['cornTick','Milharal','Corn field','veg'],['sisleTick','Ilha no mar (bicho)','Sea island (creature)'],['fishTick','Pesca','Fishing','pesca'],['casGuardTick','Seguranças do cassino-castelo','Casino castle guards','peds'],['burgTick','Lanchonete BURGÃO','BURGÃO burger joint','lanchonete'],['gangTick','Gangues','Gangs'],
 ['updateHUD','HUD','HUD'],['worldUpdate','Mundo (vento, espuma)','World (wind, foam)'],['dbgWfTick','Debug colisões','Debug collisions']];
const dkT=(pt,en)=>(typeof S!=='undefined'&&S.lang==='en')?en:pt;
function dkOn(k){return !!DBGK.k[k]}
function dkAny(){for(const d of DBGK_DEF)if(DBGK.k[d[0]])return true;return false}
function dkLoad(){try{const o=JSON.parse(localStorage.getItem(DBGK.LS)||'{}');for(const d of DBGK_DEF)DBGK.k[d[0]]=!!o[d[0]]}catch(e){}}
function dkSave(){try{const o={};for(const d of DBGK_DEF)if(DBGK.k[d[0]])o[d[0]]=1;localStorage.setItem(DBGK.LS,JSON.stringify(o))}catch(e){}}
dkLoad();
/* ---------- esconder pela camada ---------- */
function dkHide(key,o){if(!o)return;const S2=DBGK.hid[key]||(DBGK.hid[key]=new Set());o.traverse(x=>{if(x.userData._dkL===undefined){x.userData._dkL=x.layers.mask;x.layers.set(DBGK.L)}S2.add(x)})}
function dkRestore(key){const S2=DBGK.hid[key];if(!S2)return;const others=Object.keys(DBGK.hid).filter(k=>k!==key&&DBGK.hid[k].size&&(k.startsWith('ch:')||DBGK.k[k]));
 for(const x of S2){if(others.some(k=>DBGK.hid[k].has(x)))continue; /* outra chave desligada ainda esconde este objeto */if(x.userData&&x.userData._dkL!==undefined){x.layers.mask=x.userData._dkL;delete x.userData._dkL}}S2.clear()}
function dkMatSet(key){const M=city.M||{},s=new Set();const add=(...a)=>{for(const m of a)if(m)s.add(m)};
 if(key==='agua')add(M.water,M.wave,M.foam);
 else if(key==='predios')add(M.wall,M.abWall,M.surface2,M.hwin,M.hwinSoft);
 else if(key==='detalhes')add(M.sign,M.signB,M.neon,M.neonSt,M.neonDN,M.neonDNSt,M.glow,M.fence,M.cloth,M.signal,M.tl);if(typeof TIMP!=='undefined')add(TIMP.ledMat);
 else if(key==='veg'){add(M.plant);if(typeof CORN!=='undefined')add(CORN.mat)}
 else if(key==='chao')add(M.surface,M.mark,M.sand,M.bed,city.groundMat);
 return s}
const DK_CHF={predios:['actorWallMesh','actorAbWallMesh','actorRoofMesh','flatRoofMesh','roofDetMesh','lodNearMesh','lodMidMesh','lodFarWindowMesh','hazeCastleMesh'],
 detalhes:['detMesh','binMesh','tlpMesh','fenceMesh','neonMesh','neonStMesh','neonDNMesh','neonDNFixMesh','glowMesh','adMesh','grafMesh','magMesh'],veg:['plantMesh','forestTreeMesh']};
/* varredura: aplica as chaves desligadas no que existe agora (chunks novos, cidade nova, peds/carros que nasceram) */
function dkSweep(){if(!city||!city.chunks)return;
 for(const key of ['agua','predios','detalhes','veg','chao']){if(!dkOn(key))continue;const ms=dkMatSet(key),F=DK_CHF[key]||[];
  for(const ch of city.chunks.values()){for(const f of F){const o=ch[f];if(o&&o.isObject3D)dkHide(key,o)}if(key==='detalhes'){if(ch.group)for(const o of ch.group.children)if(o.isLine||o.isLineSegments||o.isPoints)dkHide(key,o); /* cabos */if(ch.tlIMs)for(const im of ch.tlIMs)dkHide(key,im);if(ch.lampIM)for(const k in ch.lampIM){const im=ch.lampIM[k];if(im&&im.isObject3D)dkHide(key,im)}}
   if(ch.group)ch.group.traverse(o=>{if(!o.isMesh)return;const m=Array.isArray(o.material)?o.material[0]:o.material;if(m&&ms.has(m)&&!(key==='chao'&&o===ch.flatRoofMesh))dkHide(key,o)})}
  if(ms.size)scene.traverse(o=>{if(!o.isMesh||o.userData._dkL!==undefined)return;const m=Array.isArray(o.material)?o.material[0]:o.material;if(m&&(ms.has(m)||key==='agua'&&m.userData&&m.userData.waterBoatOverlay))dkHide(key,o)})}
 if(dkOn('agua')){if(typeof AQ!=='undefined'&&AQ.fish)dkHide('agua',AQ.fish);if(city.floatMesh)dkHide('agua',city.floatMesh);if(city.synthInland)dkHide('agua',city.synthInland); /* v1 r159: lixo boiando (js/85) */if(typeof RIVER_BOATS!=='undefined')for(const b of RIVER_BOATS.list)if(b&&b.g)dkHide('agua',b.g)}
 if(dkOn('longe')&&typeof HLOD!=='undefined'&&HLOD.group)dkHide('longe',HLOD.group);
 if(dkOn('janint')&&typeof IWIN!=='undefined'&&IWIN.mesh)dkHide('janint',IWIN.mesh); /* v1 r200: janelas com interior (js/89) */
 if(dkOn('grama')&&typeof GRASS!=='undefined'&&GRASS.mesh)dkHide('grama',GRASS.mesh);
 if(dkOn('veg')&&city.timp)for(const m of city.timp.meshes)dkHide('veg',m); /* v1 r100: árvores-impostor */
 if(dkOn('veg')&&typeof MATO!=='undefined'&&MATO.leafMesh)dkHide('veg',MATO.leafMesh); /* v1 r104: folhas no chão */
 if(dkOn('ceu'))dkHide('ceu',sky);
 if(dkOn('clima')){dkHide('clima',rain);if(typeof WET!=='undefined'){if(WET.mesh)dkHide('clima',WET.mesh);if(WET.mesh2)dkHide('clima',WET.mesh2)}}
 if(dkOn('part')){dkHide('part',PART_NORM_IM);dkHide('part',PART_ADD_IM)}
 if(dkOn('colet')&&typeof pickups!=='undefined')for(const q of pickups){if(q.g)dkHide('colet',q.g);if(q.glow)dkHide('colet',q.glow)} /* v1 r58: eram ~110 draws no 'resto' (3 malhas + aro por coletável, fora dos chunks) */
 if(dkOn('bichos')){for(const a of ANIM.list){if(a.sp)dkHide('bichos',a.sp);if(a.g)dkHide('bichos',a.g)}if(typeof PET!=='undefined'){if(PET.dog)dkHide('bichos',PET.dog);if(PET.cat)dkHide('bichos',PET.cat)}for(const k of ['body','left','right'])if(BIRDS[k])dkHide('bichos',BIRDS[k])}
 if(dkOn('peds'))for(const p of peds){if(p.sp)dkHide('peds',p.sp);if(p.sh)dkHide('peds',p.sh)}
 if(dkOn('carros')){for(const c of vehicles)if(c.g)dkHide('carros',c.g);for(const o of [INST.group,CAR_WHEEL_IM,CAR_HUB_IM,typeof WIPER_IM!=='undefined'?WIPER_IM:null,typeof UG!=='undefined'?UG.glow:null])if(o)dkHide('carros',o)}
 if(dkOn('interiores'))for(const k of ['safe','ammo','shop','mall','casino','pawn','bank','jail','motel','lab','club','burger']){let r=null;try{r=roomStageRoot(k)}catch(e){}if(r)dkHide('interiores',r)}
 if(dkOn('resto'))dkResto();
 for(const k of DBGK.chOff){const ch=city.chunks.get(k);if(ch)dkHide('ch:'+k,ch.group)}}
/* resto: tudo que está na cena e não é chunk, céu, luz, jogador, câmera ou o próprio debug */
function dkKeep(o){if(!o||o.isLight||o===sky||o===rain||o===camera||o===city.group||o===PL.sp||(typeof DBGWF!=='undefined'&&o===DBGWF.obj)||(typeof sun!=='undefined'&&o===sun.target))return true;
 if(PL.sp){let p=PL.sp;while(p){if(p===o)return true;p=p.parent}}return false} /* ancestral do jogador (o sprite dele não some) */
function dkResto(){const chunkG=new Set();for(const ch of city.chunks.values())if(ch.group)chunkG.add(ch.group);
 const hideTop=o=>{if(dkKeep(o))return;if(PL.sp&&o.getObjectById&&o.getObjectById(PL.sp.id)){for(const c of o.children)hideTop(c);return} /* contém o jogador: desce um nível */dkHide('resto',o)};
 for(const o of scene.children)hideTop(o);if(city.group)for(const o of city.group.children)if(!chunkG.has(o)&&!(typeof CBAT!=='undefined'&&o===CBAT.group))hideTop(o)}
/* ---------- embrulhos (medir + cortar) ---------- */
function dkWrap(name,label,key,kill){const f0=globalThis[name];if(typeof f0!=='function')return false;const P=DBGK.prof[name]={label,key,ms:0};
 const w=function(){const k=kill&&key&&DBGK.k[key];if(k){const r=kill.apply(this,arguments);if(r!==undefined)return r===DK_SKIP?undefined:r}
  if(!(MON.on||DBGK.open))return f0.apply(this,arguments);const t=performance.now();try{return f0.apply(this,arguments)}finally{DBGK.acc[name]=(DBGK.acc[name]||0)+performance.now()-t}};
 w._dk0=f0;globalThis[name]=w;return true}
const DK_SKIP={}; /* devolver DK_SKIP = não roda a função original */
/* função clássica (function x(){}) vira propriedade do globalThis e pode ser trocada; as chamadas usam o nome global, então pegam o embrulho */
function dkInstall(){const KILL={
  updatePeds:()=>DK_SKIP,burgTick:()=>{burgHide();return DK_SKIP},populate:()=>DK_SKIP,aqTick:()=>DK_SKIP,riverBoatsTick:()=>DK_SKIP,updateLightning:()=>DK_SKIP,renderReflection:()=>DK_SKIP,
  animalsTick:()=>DK_SKIP,petsTick:()=>DK_SKIP,birdsTick:()=>{for(const k of ['body','left','right'])if(BIRDS[k])BIRDS[k].count=0;return DK_SKIP},
  updateParts:()=>DK_SKIP,drawMinimap:()=>DK_SKIP,cornTick:()=>DK_SKIP,hlodTick:()=>undefined,writeInstances:()=>DK_SKIP,
  updateWeather:function(dt){const st=STYLES[S.style];if(S.style==='inverted')return DK_SKIP;const o=st.noWeather;st.noWeather=true;try{DBGK.prof.updateWeather._f0(dt)}finally{st.noWeather=o}return DK_SKIP},
  csTick:function(){try{DBGK.prof.csTick._f0()}catch(e){}const U=skyMat.uniforms;U.csQ.value.x=0;U.csOn.value=0;CLDSH.A.x=0;CLDSH.sun=0;U.csSun.value=0;return DK_SKIP}};
 for(const [name,pt,en,key] of DBGK_PROF){const ok=dkWrap(name,[pt,en],key,KILL[name]);if(ok)DBGK.prof[name]._f0=globalThis[name]._dk0}
 /* pedestres congelados: o laço de população não cria nem apaga (alvo = quantos já existem) e as funções de ped param */
 {const f0=pedTarget;pedTarget=function(){if(dkOn('peds')){let n=0;for(const q of peds)if(!q.fixed)n++;return n}return f0.apply(this,arguments)}}
 for(const n of ['npcMingleTick','casGuardTick','pedevTick','scnTick','carrxTick','gangTick','residentialPedTick']){const f0=globalThis[n];if(typeof f0!=='function')continue;globalThis[n]=function(){if(dkOn('peds'))return;return f0.apply(this,arguments)}}
 /* veículos congelados (todos, inclusive os do jogador): trilho, IA, física, malha detalhada e nascimento param; só o carro em que o jogador está segue a física */
 for(const n of ['railUpdate','aiUpdate','policeDrive','taxiAI','svcAI','driverlessTick','toPhys','ensureDetailB','polBoatAI','nrTrafficTick','parkingVisitorTick']){const f0=globalThis[n];if(typeof f0!=='function')continue;globalThis[n]=function(c){if(dkOn('carros')&&c!==PL.car)return;return f0.apply(this,arguments)}}
 for(const n of ['carStep','boatStep','syncCar','rampTick','fireTick']){const f0=globalThis[n];if(typeof f0!=='function')continue;globalThis[n]=function(c){if(dkOn('carros')&&c!==PL.car)return;return f0.apply(this,arguments)}}
 /* partículas: nada nasce */
 {const f0=emit;emit=function(){if(dkOn('part'))return;return f0.apply(this,arguments)}}
 /* ---------- loading: pula as etapas dos sistemas desligados ---------- */
 {const f0=pedAtlas3BuildAsync;pedAtlas3BuildAsync=async function(){if(dkOn('peds'))return;return f0.apply(this,arguments)}}
 {const f0=pedBakePreload;pedBakePreload=function(){if(dkOn('peds'))return 0;return f0.apply(this,arguments)}}
 {const f0=pedJobsDrain;pedJobsDrain=function(){if(dkOn('peds'))return 0;return f0.apply(this,arguments)}}
 {const f0=petPreload;petPreload=function(){if(dkOn('bichos'))return 0;return f0.apply(this,arguments)}}
 {const f0=mudPreload;mudPreload=function(){if(dkOn('carros'))return 0;return f0.apply(this,arguments)}}
 {const f0=stagePreload;stagePreload=function(){if(dkOn('interiores'))return 0;return f0.apply(this,arguments)}}
 /* fim do loading: aplica as chaves na cidade nova e, se alguma estiver desligada, marca cheat (a partida não é normal) */
 {const f0=warmInitialViews;warmInitialViews=async function(){if(dkAny()){try{dkSweep()}catch(e){console.error('[dbgk]',e)}}const r=await f0.apply(this,arguments);
  if(dkAny()||DBGK.opened){try{dkSweep();CHEAT.used=true;syncSave()}catch(e){}}dkBadge();return r}} /* aberto no menu inicial também vale como cheat na partida */
}
dkInstall();
/* ---------- v1 r75: RENDER POR DENTRO — de onde vêm os ms do "Render (envio p/ GPU)" ----------
   sombras (shadowMap.render), cena principal (renderer.render da câmera do jogo, sem a sombra), outros passes (bloom, lente, reflexo...).
   Chamadas GL (só com a seção aberta: embrulhar o contexto pesa um pouco): quantas e quanto tempo por tipo, esperas > 1 ms
   (o processo da GPU travou a página: memória de vídeo cheia, driver) e "JS do three" = render − tempo dentro do GL. */
const DKR={acc:{},ms:{},gc:{},gt:{},c:{},t:{},stall:0,stallN:0,stallMax:0,stallName:'',stallMs:0,stallMaxMs:0,stallNm:'',glOn:false,glInst:false};
function dkrOn(){return MON.on||DBGK.open}
function dkrAdd(k,v){DKR.acc[k]=(DKR.acc[k]||0)+v}
(function dkrInstall(){try{
 const sm=renderer.shadowMap,s0=sm.render;sm.render=function(){if(!dkrOn())return s0.apply(this,arguments);const t=performance.now();try{return s0.apply(this,arguments)}finally{dkrAdd('sombra',performance.now()-t)}};
 const r0=renderer.render;renderer.render=function(sc,cam){if(!dkrOn())return r0.apply(this,arguments);const t=performance.now();try{return r0.apply(this,arguments)}finally{dkrAdd(sc===scene&&cam===camera?'cena':'outros',performance.now()-t)}};
}catch(e){console.warn('[dbgk] render',e)}})();
const DKR_CAT=n=>/^draw/.test(n)?'draw':n==='useProgram'?'prog':n==='bindTexture'||n==='activeTexture'?'tex':/^uniform/.test(n)?'unif':/^(tex(Sub)?Image|compressedTex|bufferData|bufferSubData|generateMipmap)/.test(n)?'up':/^(get|readPixels|clientWaitSync|finish|isQuery|checkFramebufferStatus)/.test(n)?'sync':'outro';
function dkrGlInstall(){if(DKR.glInst)return;DKR.glInst=true;const gl=renderer.getContext();let p=Object.getPrototypeOf(gl);const seen=new Set();
 while(p&&p!==Object.prototype){for(const nm of Object.getOwnPropertyNames(p)){if(seen.has(nm)||nm==='constructor')continue;seen.add(nm);let f;try{f=gl[nm]}catch(e){continue}if(typeof f!=='function')continue;const cat=DKR_CAT(nm);
  gl[nm]=function(){if(!DKR.glOn)return f.apply(gl,arguments);const t=performance.now(),r=f.apply(gl,arguments),d=performance.now()-t;DKR.c[cat]=(DKR.c[cat]||0)+1;DKR.t[cat]=(DKR.t[cat]||0)+d;if(d>1){DKR.stall++;DKR.stallMs+=d;if(d>DKR.stallMaxMs){DKR.stallMaxMs=d;DKR.stallNm=nm}}return r}}
  p=Object.getPrototypeOf(p)}}
function dkrRoll(n){for(const k of ['sombra','cena','outros']){DKR.ms[k]=(DKR.acc[k]||0)/n;DKR.acc[k]=0}
 for(const k in DKR.c){DKR.gc[k]=DKR.c[k]/n;DKR.gt[k]=DKR.t[k]/n;DKR.c[k]=0;DKR.t[k]=0}
 DKR.stallN=DKR.stall/n;DKR.stallMax=DKR.stallMaxMs;DKR.stallName=DKR.stallNm;DKR.stallAvg=DKR.stallMs/n;DKR.stall=0;DKR.stallMs=0;DKR.stallMaxMs=0;DKR.stallNm=''}
function dkrHtml(){const m=DKR.ms,f=v=>(v||0).toFixed(2),sh=m.sombra||0,ce=Math.max(0,(m.cena||0)-sh),ot=m.outros||0,rd=DBGK.prof.render?DBGK.prof.render.ms:0;
 let h=`<span>${dkT('Sombras','Shadows')}</span><span>${f(sh)}</span><span>${dkT('Cena principal (sem sombra)','Main scene (no shadow)')}</span><span>${f(ce)}</span><span>${dkT('Outros passes (bloom, lente, reflexo)','Other passes (bloom, lens, reflection)')}</span><span>${f(ot)}</span><span>${dkT('Resto do render (culling, preparo)','Rest of render (culling, prep)')}</span><span>${f(Math.max(0,rd-(m.cena||0)-ot))}</span>`;
 return h}
function dkrGlHtml(){if(!DKR.glOn)return `<span>${dkT('abra para medir','open to measure')}</span><span></span>`;const L=[['draw',dkT('Desenhos','Draws')],['prog',dkT('Troca de shader','Shader switch')],['tex',dkT('Troca de textura','Texture bind')],['unif',dkT('Uniforms','Uniforms')],['up',dkT('Envio de textura/buffer','Texture/buffer upload')],['sync',dkT('Leituras que esperam a GPU','Reads that wait on GPU')],['outro',dkT('Outras (estado)','Other (state)')]];
 let tot=0,h='';for(const [k,l] of L){const c=DKR.gc[k]||0,t=DKR.gt[k]||0;tot+=t;h+=`<span>${l} · ${Math.round(c)}</span><span>${t.toFixed(2)}</span>`}
 const rd=DBGK.prof.render?DBGK.prof.render.ms:0;
 h+=`<span><b>${dkT('Tempo dentro do GL','Time inside GL')}</b></span><span><b>${tot.toFixed(2)}</b></span><span><b>${dkT('JS do three + jogo (render − GL)','three + game JS (render − GL)')}</b></span><span><b>${Math.max(0,rd-tot).toFixed(2)}</b></span>`;
 h+=`<span class="${DKR.stallN>.05?'hot':''}">${dkT('Esperas > 1 ms','Stalls > 1 ms')} · ${DKR.stallN.toFixed(2)}/${dkT('quadro','frame')}${DKR.stallMax?' · '+dkT('máx ','max ')+DKR.stallMax.toFixed(1)+' ms '+DKR.stallName:''}</span><span>${(DKR.stallAvg||0).toFixed(2)}</span>`;
 return h}
/* ---------- laço: varre a cada 0,5 s e fecha a média de ms ---------- */
{const f0=myTick;myTick=function(dt){f0.apply(this,arguments);DBGK.frames++;DBGK.sweepT-=dt;if(DBGK.sweepT<=0){DBGK.sweepT=.5;if(dkAny()||DBGK.chOff.size)try{dkSweep()}catch(e){if(!DBGK.err){DBGK.err=1;console.error('[dbgk]',e)}}}}}
function dkProfRoll(){const now=performance.now(),el=now-(DBGK.t0||now);if(el<500)return;const n=Math.max(1,DBGK.frames);
 for(const k in DBGK.prof){DBGK.prof[k].ms=(DBGK.acc[k]||0)/n;DBGK.acc[k]=0}try{dkrRoll(n)}catch(e){}DBGK.frames=0;DBGK.t0=now}
/* ---------- chave liga/desliga ---------- */
function dkSet(key,off){DBGK.k[key]=!!off;dkSave();
 if(!off){dkRestore(key);
  if(key==='nuvens'){try{csTick()}catch(e){}}
  }
 else{try{dkSweep()}catch(e){console.error('[dbgk]',e)}if(key==='ceu')dkClear()}
 if(!off&&key==='ceu')dkClear();
 dkBadge();dkPaint()}
/* céu desligado: o fundo vira a cor da neblina (sem domo do céu) */
const DK_CLEAR={c:new THREE.Color(),a:1,saved:false};
function dkClear(){if(dkOn('ceu')){if(!DK_CLEAR.saved){renderer.getClearColor(DK_CLEAR.c);DK_CLEAR.a=renderer.getClearAlpha();DK_CLEAR.saved=true}renderer.setClearColor(scene.fog?scene.fog.color:0x8fb3cc,1)}
 else if(DK_CLEAR.saved){renderer.setClearColor(DK_CLEAR.c,DK_CLEAR.a);DK_CLEAR.saved=false}}
/* aviso fixo na tela: quantos sistemas estão desligados (para não esquecer ligado) */
function dkBadge(){let b=document.getElementById('dbgkBadge');const n=DBGK_DEF.filter(d=>DBGK.k[d[0]]).length;
 if(!n){if(b)b.hidden=true;return}if(!b){b=document.createElement('div');b.id='dbgkBadge';document.body.appendChild(b)}
 b.hidden=false;b.textContent=dkT('DEBUG · '+n+(n>1?' SISTEMAS DESLIGADOS':' SISTEMA DESLIGADO'),'DEBUG · '+n+(n>1?' SYSTEMS OFF':' SYSTEM OFF'))}
/* ---------- recarregar a cidade (mesma seed), como a viagem no tempo ---------- */
async function dkReload(){if(DBGK.busy)return;if(!played){toast(dkT('VALE NO PRÓXIMO JOGO','APPLIES ON NEXT GAME'));return}
 if(GAMEMODE!=='free'||PL.inside||(typeof eventLock==='function'&&eventLock())){toast(dkT('RECARREGAR SÓ NO MODO LIVRE, NA RUA','RELOAD ONLY IN FREE MODE, OUTSIDE'));return}
 DBGK.busy=true;const loading=$('#loading');let snap=null;try{snap=buildSave()}catch(e){console.error(e)}
 try{loading.hidden=false;setLoadProgress(5,ldT('GERANDO CIDADE','GENERATING CITY'));await nextTimeFrame();
  for(const k in DBGK.hid)DBGK.hid[k].clear();DBGK.chOff.clear();DBGK.chStat=null;
  clearRiverBoats();await generateCity();initRiverBoats();applyShadows();setLoadProgress(45,ldT('GERANDO TEXTURAS','GENERATING TEXTURES'));await nextTimeFrame();
  await warmCityGPU();if(snap)try{applySave(snap)}catch(e){console.error(e)}await warmInitialViews();updateDayNight(0,true);
  setLoadProgress(100,ldT('CIDADE PRONTA!','CITY READY!'));CHEAT.used=true;try{syncSave()}catch(e){}}
 catch(e){console.error('[dbgk reload]',e)}finally{loading.hidden=true;setLoadProgress(0,ldT('GERANDO CIDADE','GENERATING CITY'));DBGK.busy=false;dkClear();dkPaint()}}
/* ---------- chunks (debug por quarteirão; sem acompanhar o jogador) ---------- */
DBGK.chOff=new Set();DBGK.chStat=null;
function dkChunkSet(ch,off){const key='ch:'+ch.key;if(off){DBGK.chOff.add(ch.key);dkHide(key,ch.group)}else{DBGK.chOff.delete(ch.key);dkRestore(key);delete DBGK.hid[key]}}
function dkChunkAt(x,z){let best=null,ba=1e18;for(const ch of city.chunks.values()){if(x<ch.x0||x>ch.x1||z<ch.z0||z>ch.z1)continue;const a=(ch.x1-ch.x0)*(ch.z1-ch.z0);if(a<ba){ba=a;best=ch}}return best}
function dkChunkStats(){const out=[];for(const ch of city.chunks.values()){let t=0,m=0;ch.group.traverse(o=>{if(!(o.isMesh||o.isInstancedMesh)||!o.geometry)return;const g=o.geometry,n=g.index?g.index.count:(g.attributes.position?g.attributes.position.count:0);t+=n/3*(o.isInstancedMesh?o.count:1);m++});out.push({ch,t,m})}
 out.sort((a,b)=>b.t-a.t);return DBGK.chStat=out}
function dkChunkList(measure){const box=document.getElementById('dkChunks');if(!box||!city.chunks)return;if(measure||!DBGK.chStat)dkChunkStats();
 const me=dkChunkAt((PL.car||PL).x,(PL.car||PL).z);
 box.innerHTML=DBGK.chStat.slice(0,14).map(({ch,t,m})=>`<div class="dkr${DBGK.chOff.has(ch.key)?' off':''}"><label><input type="checkbox" data-ch="${ch.key}"${DBGK.chOff.has(ch.key)?'':' checked'}>${ch.key}${ch===me?dkT(' (você)',' (you)'):''}</label><span class="ms">${(t/1000).toFixed(0)}k tri · ${m}</span></div>`).join('')+
  `<div class="dkn">${dkT('desligados: ','off: ')}${DBGK.chOff.size} / ${city.chunks.size}</div>`}
function dkChunkAct(a){if(!city.chunks)return;const p=PL.car||PL,me=dkChunkAt(p.x,p.z);
 if(a==='chMeasure'){dkChunkList(true);return}
 if(a==='chOn'){for(const k of [...DBGK.chOff]){const ch=city.chunks.get(k);if(ch)dkChunkSet(ch,false)}DBGK.chOff.clear()}
 else if(a==='chMine'){if(me)dkChunkSet(me,true)}
 else if(a==='chAll'){for(const ch of city.chunks.values())dkChunkSet(ch,true)}
 else if(a==='chOthers'){for(const ch of city.chunks.values())dkChunkSet(ch,ch!==me)}
 else if(a==='chAround'&&me){const cx=(me.x0+me.x1)/2,cz=(me.z0+me.z1)/2,w=(me.x1-me.x0)*1.6,h=(me.z1-me.z0)*1.6;for(const ch of city.chunks.values()){if(ch===me)continue;const x=(ch.x0+ch.x1)/2,z=(ch.z0+ch.z1)/2;if(Math.abs(x-cx)<=w&&Math.abs(z-cz)<=h)dkChunkSet(ch,true)}}
 CHEAT.used=true;dkChunkList(false)}
/* ---------- painel ---------- */
const DK_GFX=[['renderScale','Resolução interna','Internal resolution'],['optFsr','AMD FSR 1 (ampliação)','AMD FSR 1 (upscaling)'],['drawDistance','Draw distance','Draw distance'],['objectDistance','Object distance','Object distance'],
 ['shadowDistance','Shadow distance','Shadow distance'],['shadowQuality','Qualidade das sombras','Shadow quality'],['cloudQ','Nuvens','Clouds'],['grassQ','Grama','Grass'],['waterQ','Água','Water'],
 ['optShadows','Sombras','Shadows'],['optDetailedShadows','Sombras detalhadas','Detailed shadows'],['optPoleShadows','Sombras de postes','Pole shadows'],['optBloom','Bloom','Bloom'],
 ['optRefl','Reflexos nas poças','Puddle reflections'],['fxWet','Brilho do sol/lua no molhado','Sun/moon glint on wet'],['fxGlow','Brilho de janelas e neons','Window and neon glow'],
 ['fxPaint','Reflexo do céu na lataria','Sky reflection on paint'],['fxWin','Reflexo e cômodos nas janelas','Window reflection and rooms'],['fxSurf','Texturas de areia, asfalto e prédios','Sand, asphalt and building textures'],
 ['fxLens','Efeito de velocidade (cor seletiva)','Speed effect (selective color)'],['fxMsaa','Bordas lisas com bloom (MSAA)','Smooth edges with bloom (MSAA)'],['optPortalView','Vista pelos portais','Portal view'],['optLampLighting','Iluminação dos postes','Lamp lighting'],
 ['optCharMode','Visual dos personagens','Character look'],['optMobLite','Modo leve (celular)','Lite mode (mobile)'],['traffic','Trânsito','Traffic'],['peds','Pedestres (quantidade)','Pedestrians (amount)'],['fpsLimit','Limite de FPS','FPS limit']];
function dkCss(){if(document.getElementById('dbgkCss'))return;const s=document.createElement('style');s.id='dbgkCss';s.textContent=`
#dbgk{position:fixed;right:10px;top:10px;width:min(420px,calc(100vw - 20px));max-height:calc(100vh - 20px);overflow:auto;z-index:60;background:rgba(8,10,16,.94);border:1px solid #3a4660;border-radius:8px;color:#e8eefc;font:12px/1.3 system-ui,sans-serif;pointer-events:auto;padding:8px 10px;box-shadow:0 6px 24px rgba(0,0,0,.6);-webkit-overflow-scrolling:touch}
#dbgk[hidden]{display:none}#dbgk h3{cursor:move;touch-action:none;user-select:none;margin:2px 0 6px;font-size:14px;letter-spacing:.06em;display:flex;align-items:center;gap:8px}#dbgk h3 small{color:#ff8a8a;font-size:10px;font-weight:600}
#dbgk .dkx{margin-left:auto;background:#222a3a;border:1px solid #445;color:#fff;border-radius:5px;padding:3px 9px;font-weight:700;cursor:pointer}
#dbgk .dkst{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-bottom:6px}#dbgk .dkst div{background:#121826;border-radius:4px;padding:3px 5px}#dbgk .dkst b{display:block;font-size:13px}
#dbgk .dkg{margin:8px 0 3px;color:#8fb3ff;font-weight:700;font-size:11px;letter-spacing:.08em}
#dbgk .dkr{display:flex;align-items:center;gap:6px;padding:3px 2px;border-bottom:1px solid rgba(255,255,255,.05)}#dbgk .dkr label{flex:1;cursor:pointer;display:flex;align-items:center;gap:6px}
#dbgk .dkr .ms{min-width:58px;text-align:right;color:#9fb0c8;font-variant-numeric:tabular-nums}#dbgk .dkr .ms.w{color:#ffd35a}#dbgk .dkr .ms.b{color:#ff7a7a}
#dbgk .dkr.off label{color:#ff9a9a;text-decoration:line-through}#dbgk .dkr .ld{font-size:10px;color:#7fd0a0}
#dbgk input[type=checkbox]{width:18px;height:18px}#dbgk input[type=range]{width:46%}#dbgk select{max-width:46%;background:#141a26;color:#fff;border:1px solid #445;border-radius:4px}
#dbgk .dkb{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#dbgk .dkb button{flex:1;background:#1c2436;border:1px solid #3a4660;color:#fff;border-radius:5px;padding:7px 6px;font-weight:700;cursor:pointer;min-width:30%}
#dbgk .dkb button.on{background:#2f6b3a;border-color:#4fae5e}#dbgk .dkb button.warn{background:#5a2a2a;border-color:#a44}
#dbgk .dkp{display:grid;grid-template-columns:1fr auto;gap:1px 8px;font-variant-numeric:tabular-nums}#dbgk .dkp span:nth-child(even){text-align:right;color:#cfe0ff}#dbgk .dkp .hot{color:#ff8a8a;font-weight:700}
#dbgk details{margin-top:4px}#dbgk summary{cursor:pointer;color:#8fb3ff;font-weight:700;font-size:11px;letter-spacing:.08em;margin:6px 0}
#dbgk .dkn{color:#9fb0c8;font-size:11px;margin:4px 0}
#dbgkBadge{position:fixed;left:50%;top:4px;transform:translateX(-50%);z-index:59;background:rgba(150,20,20,.85);color:#fff;font:700 11px system-ui,sans-serif;padding:3px 10px;border-radius:10px;pointer-events:none;letter-spacing:.05em}
#dbgkBadge[hidden]{display:none}
#mon #mDbgOpen{font-weight:800}`;document.head.appendChild(s)}
function dkBuild(){if(DBGK.el)return DBGK.el;dkCss();const d=document.createElement('div');d.id='dbgk';d.hidden=true;
 const st=e=>e.stopPropagation();for(const ev of ['pointerdown','click','keydown','keyup','wheel','touchstart'])d.addEventListener(ev,st);
 let h=`<h3>DEBUG<small>${dkT('CHEAT · SAVE DESATIVADO','CHEAT · SAVE DISABLED')}</small><button type="button" class="dkx" data-a="close">✕</button></h3>
 <div class="dkst"><div>FPS<b id="dkFps">--</b></div><div>CPU<b id="dkCpu">--</b></div><div>GPU<b id="dkGpu">--</b></div><div>${dkT('desenhos','draws')}<b id="dkDc">--</b></div></div>
 <div class="dkn">${dkT('Desligue um sistema e veja o FPS/GPU mudar (custo de GPU). O número ao lado é o tempo de CPU dele por quadro.','Turn a system off and watch FPS/GPU change (GPU cost). The number on the right is its CPU time per frame.')}</div>
 <div class="dkb"><button type="button" data-a="col" id="dkCol">${dkT('COLISÕES','COLLISIONS')}</button><button type="button" data-a="wire" id="dkWire">WIREFRAME</button></div>`;
 let g='';for(const [k,pt,en,grp,lp,le] of DBGK_DEF){if(grp!==g){g=grp;h+=`<div class="dkg">${dkT(grp,{MUNDO:'WORLD',VIDA:'LIFE',EFEITOS:'EFFECTS',INTERFACE:'INTERFACE',CARGA:'LOADING'}[grp]||grp)}</div>`}
  h+=`<div class="dkr" data-k="${k}"><label><input type="checkbox" data-k="${k}">${dkT(pt,en)}${lp?` <span class="ld">${dkT('· pula '+lp+' no loading','· skips '+le+' on loading')}</span>`:''}</label><span class="ms" data-ms="${k}"></span></div>`}
 h+=`<div class="dkb"><button type="button" data-a="all">${dkT('TUDO LIGADO','ALL ON')}</button><button type="button" data-a="reload" class="warn">${dkT('RECARREGAR CIDADE','RELOAD CITY')}</button></div>
 <div class="dkn">${dkT('As chaves ficam guardadas: no próximo loading os sistemas desligados pulam as etapas deles.','Switches are saved: on the next loading, systems that are off skip their steps.')}</div>
 <details open><summary>${dkT('CPU POR SISTEMA (ms/quadro)','CPU PER SYSTEM (ms/frame)')}</summary><div class="dkp" id="dkProf"></div></details>
 <details open><summary>${dkT('RENDER POR DENTRO (ms/quadro)','RENDER BREAKDOWN (ms/frame)')}</summary><div class="dkp" id="dkRnd"></div></details>
 <details id="dkGlD"><summary>${dkT('CHAMADAS GL (aberto = medindo, pesa um pouco)','GL CALLS (open = measuring, costs a bit)')}</summary><div class="dkp" id="dkGl"></div></details>
 <details><summary>CHUNKS</summary><div class="dkn">${dkT('Ações de uma vez (não acompanham você andando). De longe, o HLOD pode continuar desenhando a área.','One-off actions (they do not follow you). From far away, HLOD may still draw the area.')}</div>
 <div class="dkb"><button type="button" data-a="chMine">${dkT('DESLIGAR O MEU','TURN MINE OFF')}</button><button type="button" data-a="chAround">${dkT('DESLIGAR VIZINHOS','TURN NEIGHBORS OFF')}</button><button type="button" data-a="chOthers">${dkT('SÓ O MEU LIGADO','ONLY MINE ON')}</button><button type="button" data-a="chAll">${dkT('DESLIGAR TODOS','TURN ALL OFF')}</button><button type="button" data-a="chOn">${dkT('LIGAR TODOS','TURN ALL ON')}</button><button type="button" data-a="chMeasure">${dkT('MEDIR CHUNKS','MEASURE CHUNKS')}</button></div>
 <div id="dkChunks"></div></details>
 <details><summary>${dkT('GRÁFICOS (mesmos controles das Configurações)','GRAPHICS (same controls as Settings)')}</summary><div id="dkGfx"></div></details>`;
 d.innerHTML=h;document.body.appendChild(d);DBGK.el=d;dkDragInit(d);
 d.addEventListener('change',e=>{const t=e.target;if(t&&t.matches('input[type=checkbox][data-k]'))dkSet(t.dataset.k,!t.checked);
  else if(t&&t.matches('input[type=checkbox][data-ch]')){const ch=city.chunks.get(t.dataset.ch);if(ch)dkChunkSet(ch,!t.checked);dkChunkList(false)}});
 d.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='close')dkOpen(false);else if(a==='all'){for(const x of DBGK_DEF)if(DBGK.k[x[0]])dkSet(x[0],false)}else if(a==='reload')dkReload();
  else if(a.startsWith('ch'))dkChunkAct(a);
  else if(a==='col'){dbgWfSet(!DBGWF.col,DBGWF.wire);dkPaint()}else if(a==='wire'){dbgWfSet(DBGWF.col,!DBGWF.wire);dkPaint()}});
 dkGfxBuild();return d}
/* espelho dos controles de Gráficos: o original continua sendo o dono (mesmo valor e mesmos eventos) */
function dkGfxBuild(){const box=document.getElementById('dkGfx');if(!box)return;box.innerHTML='';
 for(const [id,pt,en] of DK_GFX){const o=document.getElementById(id);if(!o)continue;const row=document.createElement('div');row.className='dkr';const lab=document.createElement('label');lab.textContent=dkT(pt,en);let m;
  if(o.type==='checkbox'){m=document.createElement('input');m.type='checkbox';lab.prepend(m);row.append(lab);
   m.addEventListener('change',()=>{o.checked=m.checked;o.dispatchEvent(new Event('input',{bubbles:true}));o.dispatchEvent(new Event('change',{bubbles:true}))})}
  else if(o.tagName==='SELECT'){m=document.createElement('select');for(const op of o.options){const q=document.createElement('option');q.value=op.value;q.textContent=op.textContent;m.append(q)}row.append(lab,m);
   m.addEventListener('change',()=>{o.value=m.value;o.dispatchEvent(new Event('input',{bubbles:true}));o.dispatchEvent(new Event('change',{bubbles:true}))})}
  else if(o.type==='range'){m=document.createElement('input');m.type='range';m.min=o.min;m.max=o.max;m.step=o.step||1;const out=document.createElement('span');out.className='ms';row.append(lab,m,out);m._out=out;
   m.addEventListener('input',()=>{o.value=m.value;o.dispatchEvent(new Event('input',{bubbles:true}))});m.addEventListener('change',()=>{o.value=m.value;o.dispatchEvent(new Event('change',{bubbles:true}))})}
  else continue;m._src=o;box.append(row)}}
function dkGfxSync(){const box=document.getElementById('dkGfx');if(!box)return;for(const m of box.querySelectorAll('input,select')){const o=m._src;if(!o||document.activeElement===m)continue;
 if(m.type==='checkbox')m.checked=o.checked;else m.value=o.value;if(m._out){const ot=document.getElementById(o.id+'Out')||o.parentElement&&o.parentElement.querySelector('output,b,span[id$="Out"]');m._out.textContent=ot&&ot!==o?ot.textContent.slice(0,14):o.value}}}
function dkPaint(){const d=DBGK.el;if(!d||d.hidden)return;
 for(const r of d.querySelectorAll('.dkr[data-k]')){const k=r.dataset.k,off=!!DBGK.k[k];r.classList.toggle('off',off);const c=r.querySelector('input');if(c)c.checked=!off}
 for(const [id,on] of [['dkCol',DBGWF.col],['dkWire',DBGWF.wire]]){const b=document.getElementById(id);if(b)b.classList.toggle('on',!!on)}}
function dkLive(){const d=DBGK.el;if(!d||d.hidden)return;dkProfRoll();
 const tx=(id,v)=>{const e=document.getElementById(id);if(e&&e.textContent!==v)e.textContent=v};
 const mt=id=>{const e=document.getElementById(id);return e?e.textContent:'--'}; /* os mesmos números do MONITOR */
 tx('dkFps',mt('mFps'));tx('dkCpu',mt('mCpu'));tx('dkGpu',mt('mGpu'));
 tx('dkDc',String(renderer.info.render.calls));
 const byK={};for(const k in DBGK.prof){const P=DBGK.prof[k];if(P.key)byK[P.key]=(byK[P.key]||0)+P.ms}
 for(const e of d.querySelectorAll('[data-ms]')){const v=byK[e.dataset.ms];const s=v==null?'':v.toFixed(2)+' ms';if(e.textContent!==s){e.textContent=s;e.classList.toggle('w',v>1);e.classList.toggle('b',v>3)}}
 const L=Object.values(DBGK.prof).filter(P=>P.ms>.005).sort((a,b)=>b.ms-a.ms).slice(0,16);
 const hh=L.map(P=>`<span>${dkT(P.label[0],P.label[1])}</span><span>${P.ms.toFixed(2)}</span>`).join('');const pr=document.getElementById('dkProf');if(pr&&pr.dataset.h!==hh){pr.dataset.h=hh;pr.innerHTML=hh}
 {const gd=document.getElementById('dkGlD'),on=!!(gd&&gd.open);if(on&&!DKR.glInst)try{dkrGlInstall()}catch(e){console.warn('[dbgk] gl',e)}DKR.glOn=on&&DKR.glInst;
  for(const [id,fn] of [['dkRnd',dkrHtml],['dkGl',dkrGlHtml]]){const e=document.getElementById(id);if(!e)continue;const x=fn();if(e.dataset.h!==x){e.dataset.h=x;e.innerHTML=x}}}
 dkGfxSync()}
setInterval(()=>{try{dkLive()}catch(e){}},500);
/* v1 r57: painel flutuante e arrastável pela barra do título (posição em ccss_dbgk_pos; duplo clique volta ao canto) */
function dkClamp(){const d=DBGK.el;if(!d||!d.style.left)return;const r=d.getBoundingClientRect(),hh=40;
 d.style.left=Math.round(Math.max(-r.width+80,Math.min(innerWidth-80,r.left)))+'px';d.style.top=Math.round(Math.max(0,Math.min(innerHeight-hh,r.top)))+'px'}
function dkDragInit(d){const h=d.querySelector('h3');if(!h)return;let D=null;
 try{const q=JSON.parse(localStorage.getItem('ccss_dbgk_pos')||'null');if(q&&Number.isFinite(q.x)&&Number.isFinite(q.y)){d.style.left=q.x+'px';d.style.top=q.y+'px';d.style.right='auto'}}catch(e){}
 h.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const r=d.getBoundingClientRect();D={id:e.pointerId,x0:e.clientX,y0:e.clientY,l:r.left,t:r.top};try{h.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
 h.addEventListener('pointermove',e=>{if(!D||e.pointerId!==D.id)return;e.preventDefault();d.style.right='auto';d.style.left=(D.l+e.clientX-D.x0)+'px';d.style.top=(D.t+e.clientY-D.y0)+'px';dkClamp()});
 const up=e=>{if(!D||e.pointerId!==D.id)return;D=null;try{const r=d.getBoundingClientRect();localStorage.setItem('ccss_dbgk_pos',JSON.stringify({x:Math.round(r.left),y:Math.round(r.top)}))}catch(_){}};
 h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);
 h.addEventListener('dblclick',e=>{if(e.target.closest('button'))return;d.style.left=d.style.top='';d.style.right='';try{localStorage.removeItem('ccss_dbgk_pos')}catch(_){}});
 addEventListener('resize',()=>{try{dkClamp()}catch(_){}})}
/* v1 r57: fechar o MONITOR (F3/botão) com o DEBUG aberto só esconde o MONITOR; a medição continua (o painel usa os números dele).
   DBGK.monKeep = MONITOR escondido mas medindo. Fechar o DEBUG nesse estado desliga a medição de verdade. */
const _dkMonSet=monSet;
monSet=function(on){if(DBGK.monKeep&&!on)on=true; /* F3 manda !MON.on: com a medição ligada e o MONITOR escondido, o pedido é para mostrar */
 if(on){DBGK.monKeep=false;return _dkMonSet(true)}
 if(DBGK.open){_dkMonSet(false);DBGK.monKeep=true;MON.on=true;try{renderer.info.autoReset=false}catch(e){}return}
 return _dkMonSet(false)};
function dkOpen(on){const d=dkBuild();if(on){DBGK.opened=true;CHEAT.used=true;try{syncSave()}catch(e){}if(!MON.on)try{monSet(true)}catch(e){}if(!DBGK.open)toast(dkT('DEBUG<br><small style="font-size:11px;color:#fff">cheat: save desativado</small>','DEBUG<br><small style="font-size:11px;color:#fff">cheat: save disabled</small>'))}
 DBGK.open=!!on;d.hidden=!on;if(!on&&DBGK.monKeep){DBGK.monKeep=false;_dkMonSet(false)}if(on){DBGK.t0=performance.now();DBGK.frames=0;for(const k in DBGK.acc)DBGK.acc[k]=0;dkPaint();dkLive()}}
/* botão DEBUG no MONITOR (a linha antiga COLISÕES/WIREFRAME continua lá; o painel tem os mesmos botões) */
{const row=document.getElementById('mDbg');if(row&&!document.getElementById('mDbgOpen')){dkCss();const b=document.createElement('button');b.type='button';b.id='mDbgOpen';b.textContent=dkT('SISTEMAS ▸','SYSTEMS ▸');b.title=dkT('Debug de sistemas (conta como cheat)','Systems debug (counts as cheat)');
 b.addEventListener('click',e=>{e.stopPropagation();dkOpen(!DBGK.open)});row.appendChild(b)}}
dkBadge();
