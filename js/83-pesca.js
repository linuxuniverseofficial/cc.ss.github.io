'use strict';
/* ================= v1 r131 (José): PESCA NA LAGOA =================
   Adaptado do "Pesca Mansa" (anexo do José), do jeito do Coastal Chaos. Os controles só respondem durante a pesca.
   AÇÃO = E ou clique esquerdo · □ (controle) · botão 🎣 (toque). LADO DA VARA = mouse (lateral) · A/D · ←/→ · analógico esquerdo.
   - VARA: pega no suporte ao lado do píer (E). Só aparece na mão dentro do quarteirão da lagoa. Vai no save.
   - ARREMESSO (igual em mouse, controle e toque; r151): segure a ação (barra de força, metros no HUD, marcador de onde cai) e mire
     com o lado da vara (até 35°); solte para lançar.
   - BOIA NA ÁGUA (r149, física da linha do Pesca Mansa): apertar = PUXÃO (0,45 m enrolados rumo à ponta da vara, atrai o peixe);
     segurar = RECOLHER (molinete até 3,8 m/s); estilingada da vara (centro→borda em 0,16 s) ou toque duplo A/D = puxão de lado;
     varrer a vara devagar com a linha esticada arrasta a boia; SHIFT (L2) + andar = anda com a linha (a linha estica e arrasta a boia).
     A vara gira até 60° para cada lado da linha (mola: sobe em 0,4 s, volta ao centro em 0,35 s). Arremesso balístico (gravidade 30,
     ângulo 0,55 rad) com marcador de onde cai; caiu na terra = boia na terra, é só recolher.
     Peixe vem chegando → belisca (não mexa!) → a boia afunda: toque para FISGAR.
   - BRIGA: toque/segure para recolher quando o peixe está calmo. Aviso (⚠) → ARRANCADA: pare de recolher e leve a vara
     para o lado OPOSTO ao peixe (cansa o peixe e alivia a linha). Tensão no máximo = a linha arrebenta; parado demais = escapa.
   - Andar para frente/trás (W/S) sem Shift recolhe tudo e sai da pesca. Na briga, recolher puxa o peixe para o lado da vara.
   - SACOLA: até 8 peixes. Lagoa suja: menos espécies, lixo no anzol, peixe vale metade.
   - VENDA: moradores na porta das casas da roça (E). CANOA: tipo 'canoe' (js/17), lenta e sem motor; parado nela, E pesca.
   v1 r176 (José): PESCA EM TODA ÁGUA — píeres (praia e rio), lancha (vara a bordo; E/□ alterna pilotar/pescar quando ela está
   devagar) e canoa. Peixes nadando aparecem em volta de onde se pesca; espécies por água (lagoa, rio, mar, alto mar). CARDUMES:
   de vez em quando, um ponto do rio ou do mar ferve de peixe pulando (bolhas e anéis): lá o peixe morde 3× mais e vem maior.
   Vara também com o pescador da marina (compra e venda). Água: fishWet/FISH.wy (nível da água onde se pesca).
   Desligar: FISH.on=false. DEBUG: chave 'pesca' (js/68). Pré-carga: fishPreload (embrulho do warmCityGPU). */
const FISH={on:true,rod:false,bag:[],seed:null,st:'off',t:0,p:0,pDir:1,aim:0,side:0,h:'',
 sp:null,dir:[1,0],bob:null,from:null,tgt:null,boat:false,
 kE:false,tE:false,down:false,prev:false,holdT:0,reelV:0,twitch:0,wakeD:0,
 ch:-1,chT:0,nib:0,nibT:0,win:0,fish:null,dist:0,ten:0,stam:1,fsd:1,ph:'calm',phT:0,idle:0,ang:0,show:0,
 zone:'lake',wy:-1.6,dirty:false,home:null,hot:[],hotT:12,spC:null,swC:null,swY:-1.6,
 msg:'',msgT:0,buyers:[],bT:0,hud:null,meshes:null,fishS:[],swimKey:null,loaded:false,raw:{}};
const FISH_BAG=8,FISH_SEG=12,FISH_ROD$=40;
/* v1 r149 (José: "adaptar controles, movimentação e física do Pesca Mansa"): números do Pesca Mansa (BOBBER_TUG, CAST_TUNING,
   ROD_YAW_LIMIT, mola da vara) ajustados à lagoa do jogo (arremesso 2–10 m em vez de 1,5–7). */
const FT={lim:Math.PI/3,tug:.45,flickC:.12,flickE:.92,flickW:.16,cool:.42,spring:.4,back:.35,dbl:.26,powerT:1.8,aimT:.8,aimLim:.61,grav:30,ang:.55,min:2,max:10,pick:1.6,reel:3.8,tapV:1.9};
/* espécies: [id, nome PT, nome EN, kg min, kg max, $ min, $ max, força 0..1, sorteio lagoa, lagoa suja, cor, rio, rio sujo, mar, alto mar] (r176) */
const FISH_SP=[
 ['lambari','LAMBARI','LAMBARI',.05,.2,6,12,.1,30,0,'#c9d2d2',25,0,0,0],
 ['tilapia','TILÁPIA','TILAPIA',.4,1.6,15,35,.35,30,35,'#8a9a8c',25,35,0,0],
 ['traira','TRAÍRA','TRAHIRA',.5,2.5,25,55,.6,15,12,'#55553a',14,12,0,0],
 ['tucunare','TUCUNARÉ','PEACOCK BASS',.6,3,35,80,.75,12,0,'#c8a636',8,0,0,0],
 ['bagre','BAGRE','CATFISH',.8,4,30,70,.55,10,23,'#6c6c68',16,23,0,0],
 ['pintado','PINTADO','SPOTTED SORUBIM',3,12,120,260,1,3,0,'#a6a688',4,0,0,0],
 ['dourado','DOURADO','GOLDEN DORADO',2,9,110,240,.95,0,0,'#d8a23a',6,0,0,0],
 ['sardinha','SARDINHA','SARDINE',.05,.15,5,10,.1,0,0,'#a9bccb',0,0,26,6],
 ['tainha','TAINHA','MULLET',.5,2,15,35,.35,0,0,'#8c98a0',0,0,26,10],
 ['robalo','ROBALO','SNOOK',1,5,40,90,.6,0,0,'#a8b0a4',0,0,18,12],
 ['anchova','ANCHOVA','BLUEFISH',.6,3,30,60,.65,0,0,'#6c8aa0',0,0,16,18],
 ['garoupa','GAROUPA','GROUPER',2,10,90,200,.85,0,0,'#8a5a3e',0,0,5,16],
 ['atum','ATUM','TUNA',6,22,180,380,1,0,0,'#3c5a7a',0,0,0,10]];
const FISH_JUNK=[['LATA VELHA','OLD CAN'],['BOTA FURADA','HOLEY BOOT'],['PNEU VELHO','OLD TIRE']];
const fishT=(pt,en)=>(typeof S!=='undefined'&&S.lang==='en')?en:pt;
function fishLake(){const L=city.lake;return L&&!city.haze&&FISH.on?L:null}
/* r176: água de pesca em qualquer lugar (lagoa, rio, mar); m = margem (com m≥.2 confere 4 vizinhos) */
function fishWorld(){return FISH.on&&!city.haze&&!!city.ext}
function fishWet(x,z,m){const L=city.lake;if(L&&!city.haze&&lakeIn(x,z))return lakeWet(x,z,m);if(!inWater(x,z))return false;if(!m||m<.2)return true;return inWater(x+m,z)&&inWater(x-m,z)&&inWater(x,z+m)&&inWater(x,z-m)}
function fishZoneAt(x,z){const L=city.lake;if(L&&!city.haze&&lakeIn(x,z))return'lake';if(riverZone(x,z))return'river';return outDist(x,z)>SHORE+70?'deep':'sea'}
function fishZoneSet(x,z){const zn=fishZoneAt(x,z);FISH.zone=zn;FISH.wy=zn==='lake'?LAKE_Y:waterLevel(x,z);FISH.dirty=zn==='lake'?!!city.lake.dirty:pollAt(x,z)>.3}
function fishOff(){return typeof dkOn==='function'&&dkOn('pesca')}
function fishReset(){FISH.rod=false;FISH.bag=[];FISH.seed=S.seed;fishStop(true)}
function fishInLot(x,z){const L=city.lake;if(!L)return false;const r=L.r;return x>r[0]-1&&x<r[2]+1&&z>r[1]-1&&z<r[3]+1}
/* ---------- onde dá para pescar ---------- */
function fishInBoat(){const c=PL.car;return!!(c&&c.alive&&(c.type==='canoe'||c.type==='boat'))}
/* lancha: a vara vai a bordo (não precisa do suporte); só entra na pesca devagar (senão E segue sendo buzina) */
function fishSpot(){if(!fishWorld()||PL.dead||PL.inside||PL.heli)return null;
 const c=PL.car;if(c){if(!c.alive)return null;const ca=Math.cos(c.a),sa=Math.sin(c.a);
  if(c.type==='canoe'){if(!FISH.rod)return null; /* r160: pesca em qualquer velocidade (a canoa freia sozinha) */return{x:c.x,z:c.z,y:(c.gy||waterLevel(c.x,c.z))+.95,dir:[ca,sa],boat:true}}
  if(c.type==='boat'){if(!boatOK(c.x,c.z)||(FISH.st==='off'&&Math.abs(c.fwd||0)>4))return null; /* r176: pesca pelo lado de boreste, em pé junto à borda */
   const nx=-sa,nz=ca;return{x:c.x+nx*.55-ca*.5,z:c.z+nz*.55-sa*.5,y:(c.gy||waterLevel(c.x,c.z))+1.9,dir:[nx,nz],boat:true}}
  return null}
 if(!FISH.rod)return null;if((typeof JP!=='undefined'&&JP.ride)||(typeof SKATE!=='undefined'&&SKATE.ride))return null;
 const px=PL.x,pz=PL.z,L=fishLake();
 if(L&&fishInLot(px,pz)){if(lakeWet(px,pz,.1))return null;
  const qx=clamp(px,L.cx-L.hx+1,L.cx+L.hx-1),qz=clamp(pz,L.cz-L.hz+1,L.cz+L.hz-1);let dx=qx-px,dz=qz-pz,d=Math.hypot(dx,dz);if(d<.01){dx=L.cx-px;dz=L.cz-pz;d=Math.hypot(dx,dz)||1}dx/=d;dz/=d;
  let ok=false;for(let s=1;s<=14;s+=.5)if(lakeWet(px+dx*s,pz+dz*s,.05)){ok=true;break}if(!ok)return null;
  return{x:px,z:pz,y:groundY(px,pz)+1.05,dir:[dx,dz],boat:false}}
 /* r176: em cima de qualquer píer (marina da praia e píeres do rio): pesca para o lado com água mais perto de onde o jogador olha */
 if(pierY(px,pz)===null)return null;
 const f=PL.face||[1,0],C=FISH.spC;if(C&&Math.abs(C.x-px)<.3&&Math.abs(C.z-pz)<.3&&C.f0===f[0]&&C.f1===f[1]&&simT-C.t<.3)return C.r;
 const fa=Math.atan2(f[1],f[0]);let best=null,bs=-9;
 for(let k=0;k<16;k++){const a=fa+k/16*6.2832,dx=Math.cos(a),dz=Math.sin(a),sc=Math.cos(k/16*6.2832);if(sc<=bs)continue;
  for(let st=1.5;st<=8;st+=1)if(fishWet(px+dx*st,pz+dz*st)&&fishWet(px+dx*(st+2.5),pz+dz*(st+2.5))){bs=sc;best=[dx,dz];break}}
 const r=best?{x:px,z:pz,y:groundY(px,pz)+1.05,dir:best,boat:false}:null;FISH.spC={x:px,z:pz,f0:f[0],f1:f[1],t:simT,r};return r}
/* ---------- modelos (materiais PBR compartilhados) ---------- */
function fishMeshes(){if(FISH.meshes)return FISH.meshes;
 const mk=(c,r,m)=>{const x=new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m||0});x.userData.cached=true;return x};
 const rodM=mk('#3a2a1c',.55),lineM=mk('#f2f2ea',.4),bobR=mk('#e8402e',.45),bobW=mk('#f4f2ea',.45),fishM=mk('#8a9a8c',.35,.15),ringM=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5,depthWrite:false});ringM.userData.cached=true;
 const g=new THREE.Group();g.name='pesca';
 const rod=new THREE.Mesh(new THREE.CylinderGeometry(.012,.03,1,6).translate(0,.5,0),rodM);
 const reel=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.05,8).rotateZ(Math.PI/2),rodM);
 const segG=new THREE.CylinderGeometry(.007,.007,1,3).translate(0,.5,0),seg=[];for(let i=0;i<FISH_SEG;i++){const m=new THREE.Mesh(segG,lineM);m.visible=false;m.castShadow=false;seg.push(m);g.add(m)}
 const bob=new THREE.Group(),b1=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6,0,Math.PI*2,0,Math.PI/2),bobR),b2=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6,0,Math.PI*2,Math.PI/2,Math.PI/2),bobW);bob.add(b1,b2);
 const fg=new THREE.SphereGeometry(.5,10,7).scale(1,.42,.24),tg=new THREE.ConeGeometry(.22,.36,4).rotateZ(Math.PI/2).scale(1,1,.25).translate(-.62,0,0);
 const held=new THREE.Group(),h1=new THREE.Mesh(fg,fishM),h2=new THREE.Mesh(tg,fishM);held.add(h1,h2);
 /* lixo da lagoa suja: lata, bota e pneu (não parece peixe) */
 const junkM=mk('#5d5f58',.75,.2),junk=[new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.24,10).rotateZ(Math.PI/2),junkM),new THREE.Group(),new THREE.Mesh(new THREE.TorusGeometry(.26,.1,6,14),mk('#1e1e20',.9))];
 {const b=junk[1],bm=mk('#4a3626',.85);const a=new THREE.Mesh(new THREE.BoxGeometry(.14,.34,.16),bm);a.position.y=.1;const f=new THREE.Mesh(new THREE.BoxGeometry(.32,.1,.16),bm);f.position.set(.09,-.07,0);b.add(a,f)}
 for(const j of junk){j.visible=false;g.add(j)}
 const mark=new THREE.Mesh(new THREE.RingGeometry(.22,.34,24).rotateX(-Math.PI/2),ringM.clone());mark.material.userData.cached=true;mark.material.opacity=.8;mark.visible=false;g.add(mark);
 const rings=[];for(let i=0;i<4;i++){const r=new THREE.Mesh(new THREE.RingGeometry(.3,.38,20).rotateX(-Math.PI/2),ringM.clone());r.material.userData.cached=true;r.visible=false;r.userData.t=9;r.userData.big=1;rings.push(r);g.add(r)}
 const im=new THREE.InstancedMesh(new THREE.SphereGeometry(.5,8,5).scale(1,.3,.36),mk('#1c2a26',.8),8);im.frustumCulled=false;im.count=0;
 const hring=[];for(let i=0;i<16;i++){const r=new THREE.Mesh(new THREE.RingGeometry(.3,.38,20).rotateX(-Math.PI/2),ringM.clone());r.material.userData.cached=true;r.visible=false;r.userData.t=9;r.userData.big=1;hring.push(r);g.add(r)}
 const jm=new THREE.InstancedMesh(fg,mk('#c4d0d6',.3,.35),32);jm.frustumCulled=false;jm.count=0;jm.castShadow=false; /* r176: peixes pulando nos cardumes */
 for(const o of [rod,reel,bob,held])g.add(o);g.add(im);g.add(jm);[rod,reel,bob,held].forEach(o=>o.visible=false);
 for(const o of [rod,reel,b1,b2,h1,h2,im])o.castShadow=false;
 scene.add(g);FISH.meshes={g,rod,reel,seg,bob,held,junk,fishM,lineM,rings,hring,mark,im,jm,mats:[rodM,lineM,bobR,bobW,fishM,ringM,im.material,junkM,jm.material]};return FISH.meshes}
/* pré-carga: compila os programas (padrão, instanciado e o anel) antes de jogar */
function fishPreload(){try{if(city.haze||typeof preCompileIn!=='function')return;const M=fishMeshes();const s=[];
 for(const o of [M.rod,M.seg[0],M.bob,M.held,M.rings[0],...M.junk]){const c=o.clone();c.visible=true;c.traverse(q=>q.visible=true);c.position.set(PL.x||0,-500,PL.z||0);s.push(c)}
 for(const q of [M.im,M.jm,...(typeof BIRDS!=='undefined'&&BIRDS.body?[BIRDS.body,BIRDS.left,BIRDS.right]:[])]){const im=q.clone(); /* r176: gaivotas também (o cardume chama gaivotas; antes o programa delas compilava na 1ª revoada) */im.count=1;im.position.set(PL.x||0,-500,PL.z||0);s.push(im)}M.mats.forEach(m=>{if(typeof preKeep==='function')preKeep(m)});
 preCompileIn(scene,camera,s);if(typeof lightVariantsCompile==='function')try{lightVariantsCompile(s)}catch(e){}for(const o of s)if(o.parent)o.parent.remove(o)}catch(e){console.warn('[pesca] pré-carga',e)}}
{const f0=typeof warmCityGPU==='function'?warmCityGPU:null;if(f0)warmCityGPU=async function(){const r=await f0.apply(this,arguments);fishPreload();return r}}
/* ---------- sons curtos ---------- */
function fishSnd(k,v){if(typeof AC==='undefined'||!AC||!S.sound||!AC._noise)return;try{const t=AC.currentTime;v=v||1;
 if(k==='splash'||k==='plip'||k==='tug'){const s=AC.createBufferSource();s.buffer=AC._noise;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=k==='plip'?1800:k==='tug'?1200:900;f.Q.value=1.2;const g=AC.createGain(),a=(k==='plip'?.05:k==='tug'?.07:.14)*v;g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.001,t+(k==='splash'?.35:.12));s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+.4)}
 else{const o=AC.createOscillator(),g=AC.createGain();o.type=k==='reel'?'square':'sine';const f0=k==='reel'?520+Math.random()*60:k==='catch'?660:k==='snap'?220:440;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(k==='catch'?990:k==='snap'?80:f0*.8,t+.15);g.gain.setValueAtTime((k==='reel'?.012:.06)*v,t);g.gain.exponentialRampToValueAtTime(.001,t+(k==='catch'?.35:k==='reel'?.05:.12));o.connect(g);g.connect(master);o.start(t);o.stop(t+.4)}}catch(e){}}
function fishRing(x,z,big){const M=fishMeshes();let r=M.rings[0];for(const q of M.rings)if(q.userData.t>r.userData.t)r=q;r.position.set(x,FISH.wy+.03,z);r.userData.t=0;r.userData.big=big?1.8:big===0?.5:1;r.visible=true}
/* ---------- HUD ---------- */
function fishHud(){if(FISH.hud)return FISH.hud;const d=document.createElement('div');d.id='fishHud';
 d.style.cssText='position:fixed;left:50%;bottom:21%;transform:translateX(-50%);z-index:30;pointer-events:none;font:700 13px/1.2 monospace;color:#fff;text-align:center;text-shadow:0 1px 2px #000;width:280px';
 d.innerHTML='<div class="ft" style="margin-bottom:5px;letter-spacing:.08em"></div>'+
  '<div class="fb" style="height:12px;border:2px solid #fff;background:rgba(0,0,0,.45);border-radius:3px;overflow:hidden"><div class="fi" style="height:100%;width:0%;background:#7fd36a"></div></div>'+
  '<div class="fw" style="position:relative;height:16px;margin-top:6px;border-bottom:2px solid rgba(255,255,255,.7)"><span class="ff" style="position:absolute;top:-2px;font-size:14px;transform:translateX(-50%)">🐟</span><span class="fr" style="position:absolute;top:-4px;width:4px;height:18px;background:#ffd23a;transform:translateX(-50%);box-shadow:0 0 3px #000"></span></div>'+
  '<div class="fc" style="margin-top:6px" hidden><div class="fcl" style="font-size:10px;opacity:.85;margin-bottom:2px"></div><div style="height:6px;background:rgba(0,0,0,.45);border-radius:3px;overflow:hidden"><div class="fci" style="height:100%;width:0%;background:#9ecde1"></div></div></div>'+
  '<div class="fs" style="margin-top:5px;font-size:11px;opacity:.92"></div>';
 d.hidden=true;document.body.appendChild(d);
 const t=document.createElement('button');t.id='fishTouch';t.textContent='🎣';t.style.cssText='position:fixed;right:22px;bottom:150px;z-index:40;width:84px;height:84px;border-radius:50%;border:3px solid #fff;background:rgba(30,90,120,.55);color:#fff;font-size:34px;pointer-events:auto;touch-action:none';t.hidden=true;
 const dn=e=>{e.preventDefault();FISH.tE=true},up=e=>{e.preventDefault();FISH.tE=false};t.addEventListener('pointerdown',dn);t.addEventListener('pointerup',up);t.addEventListener('pointercancel',up);t.addEventListener('pointerleave',up);document.body.appendChild(t);FISH.touchBtn=t;
 FISH.hud=d;return d}
function fishHudSet(title,frac,col,sub,side,fat){const d=fishHud();const tb=FISH.touchBtn,tShow=!!(typeof TOUCH!=='undefined'&&TOUCH.on&&FISH.st!=='off');if(tb.hidden===tShow)tb.hidden=!tShow;
 if(title===null){if(!d.hidden)d.hidden=true;return}if(d.hidden)d.hidden=false;
 const tt=translatePlain(title),ss=sub?translatePlain(sub):'';const a=d.querySelector('.ft'),s=d.querySelector('.fs'),b=d.querySelector('.fb'),i=d.querySelector('.fi'),w=d.querySelector('.fw');
 if(a.textContent!==tt)a.textContent=tt;if(s.textContent!==ss)s.textContent=ss;const show=frac!==null&&frac!==undefined;if(b.hidden===show)b.hidden=!show;if(show){i.style.width=Math.round(clamp(frac,0,1)*100)+'%';i.style.background=col||'#7fd36a'}
 const sw=!!side;if(w.hidden===sw)w.hidden=!sw;if(sw){const ff=w.querySelector('.ff');ff.style.left=(50+side[0]*42)+'%';ff.style.transform='translateX(-50%) scaleX('+(side[0]<0?1:-1)+')';ff.style.opacity=side[2]?1:.35;w.querySelector('.fr').style.left=(50+side[1]*45)+'%'}
 /* r140: cansaço do peixe (Pesca Mansa): enche quando a vara segura a arrancada do outro lado; verde forte = contra-força valendo */
 const c=d.querySelector('.fc'),sc=!!fat;if(c.hidden===sc)c.hidden=!sc;if(sc){const ci=c.querySelector('.fci'),cl=c.querySelector('.fcl'),lt=translatePlain('CANSAÇO DO PEIXE');if(cl.textContent!==lt)cl.textContent=lt;ci.style.width=Math.round(clamp(fat[0],0,1)*100)+'%';ci.style.background=fat[1]?'#9dff6a':'#9ecde1'}}
/* ---------- entrada (só conta durante a pesca) ---------- */
addEventListener('keydown',e=>{if(e.code==='KeyE')FISH.rep=!!e.repeat},true);addEventListener('keyup',e=>{if(e.code==='KeyE')FISH.rep=false},true);addEventListener('blur',()=>{FISH.mE=FISH.tE=false});
/* glifos dos botões conforme o aparelho: ação (clique/✕/🎣), lado da vara (mouse/analógico/direcional) e guardar (E/□/INTERAGIR) */
function fishG(k){const pad=typeof padActive==='function'&&padActive(),tch=typeof TOUCH!=='undefined'&&TOUCH.on;if(k==='w')return pad?'L2':'SHIFT';return k==='a'?(tch?'🎣':pad?'✕':'🖱'):k==='s'?(tch?'↔':pad?'L↔':'🖱↔'):(tch?(fishInBoat()?'BUZINA':'☝'):pad?'□':'E')}
/* v1 r160 (José): canoa — embarcar com a vara na mão e alternar NAVEGAR/PESCAR de cima dela */
function fishInCanoe(){const c=PL.car;return!!(c&&c.type==='canoe'&&c.alive)}
function fishCanoeNear(){if(PL.car||PL.dead||PL.inside)return null;let best=null,bd=4;for(const c of carsNearTmp(PL.x,PL.z,8)){if(c.type!=='canoe'||!c.alive||c.net)continue;const d=Math.hypot(c.x-PL.x,c.z-PL.z)-c.t.W/2;if(d<bd){bd=d;best=c}}return best}
function fishBoatToggle(){if(!fishInBoat())return false;if(FISH.st!=='off'){fishStop();return true}const sp=fishSpot();if(sp){fishStart(sp);return true}return false}
function fishPadDown(){try{if(typeof PAD==='undefined'||!PAD.on||typeof padGetRaw!=='function')return false;const g=padGetRaw();return!!(g&&g.buttons&&g.buttons[0]&&g.buttons[0].pressed)}catch(e){return false}}
function fishSideIn(){const r=FISH.raw;return clamp(((r.KeyD||r.ArrowRight)?1:0)-((r.KeyA||r.ArrowLeft)?1:0)+(r.lx||0)+FISH.mX,-1,1)}
function fishWalkMod(){const r=FISH.raw;if(r.ShiftLeft||r.ShiftRight)return true;try{if(typeof PAD!=='undefined'&&PAD.on&&typeof padGetRaw==='function'){const g=padGetRaw();return!!(g&&g.buttons&&g.buttons[6]&&g.buttons[6].pressed)}}catch(e){}return false}
/* mola da vara (Pesca Mansa, modo A/D): FISH.side vai de -1 a 1; teclas sobem até o lado em FT.spring s e voltam ao centro em FT.back s;
   analógico e mouse seguem direto (mistura exp 12). Toque duplo no mesmo lado = vara chutada para o lado oposto + puxão diagonal. */
function fishSideUpd(dt,walking){const r=FISH.raw,ks=((r.KeyD||r.ArrowRight)?1:0)-((r.KeyA||r.ArrowLeft)?1:0),an=clamp((r.lx||0)+FISH.mX,-1,1);
 if(ks&&ks!==FISH.kPrev&&!walking){if(ks===FISH.tapS&&simT-FISH.tapT<=FT.dbl){FISH.side=-ks;FISH.kick=-ks;FISH.tapT=-9}else{FISH.tapS=ks;FISH.tapT=simT}}FISH.kPrev=ks;
 const prev=FISH.side;if(walking){FISH.side+=clamp(-FISH.side,-dt/FT.back,dt/FT.back)}
 else if(ks){FISH.side=clamp(FISH.side+clamp(ks-FISH.side,-dt/FT.spring,dt/FT.spring),-1,1)}
 else if(Math.abs(an)>.02||Math.abs(r.lx||0)>.02){FISH.side+=(an-FISH.side)*(1-Math.exp(-12*dt))}
 else FISH.side+=clamp(-FISH.side,-dt/FT.back,dt/FT.back);
 FISH.sideV=(FISH.side-prev)/Math.max(dt,.001);return FISH.side}
/* "estilingada" da vara (Pesca Mansa readRodFlick): do centro até a borda em menos de FT.flickW s = puxão diagonal para aquele lado */
function fishFlick(dt,ok){const m=Math.abs(FISH.side),pv=FISH.flPrev||0;FISH.flPrev=FISH.side;if(!ok){FISH.flAge=null;return 0}
 if(m<=FT.flickC){FISH.flAge=0;return 0}if(FISH.flAge===null||FISH.flAge===undefined)return 0;FISH.flAge+=dt;
 if((Math.abs(pv)>FT.flickC&&pv*FISH.side<0)||FISH.flAge>FT.flickW){FISH.flAge=null;return 0}if(m<FT.flickE)return 0;FISH.flAge=null;return Math.sign(FISH.side)}
/* v1 r133 (José): MOUSE NA PESCA — durante a pesca o movimento lateral do mouse move a vara (no lugar de girar a câmera)
   e o clique esquerdo é a ação (no lugar do tiro/soco). Captura na janela: roda antes dos ouvintes do jogo (js/24). */
FISH.mX=0;FISH.mE=false;
function fishMouseOn(){return FISH.st!=='off'&&!menuOpen&&!(typeof NAV!=='undefined'&&NAV.open)&&!(typeof WHL!=='undefined'&&WHL.open)&&!(typeof PHONE!=='undefined'&&PHONE.open)}
addEventListener('mousedown',e=>{if(!fishMouseOn()||e.button!==0)return;if(e.target&&e.target.closest&&e.target.closest('button,a,input,select,#menu,#phone'))return;FISH.mE=true;e.preventDefault();e.stopImmediatePropagation()},true);
addEventListener('mouseup',e=>{if(e.button===0)FISH.mE=false},true);
addEventListener('mousemove',e=>{if(!fishMouseOn())return;const dx=e.movementX||0,dy=e.movementY||0;if(dx)FISH.mX=clamp(FISH.mX+dx/260,-1,1);e.stopImmediatePropagation()},true);
function fishWalkIn(){const r=FISH.raw;return!!(r.KeyW||r.KeyS||r.ArrowUp||r.ArrowDown)||Math.abs(r.ly||0)>.5}
/* durante a pesca: A/D e o analógico mexem a vara (não andam nem viram a canoa); W/S saem da pesca */
updatePlayer=(f=>function(dt){const R=FISH.raw;R.KeyA=keys.KeyA;R.KeyD=keys.KeyD;R.ArrowLeft=keys.ArrowLeft;R.ArrowRight=keys.ArrowRight;R.KeyW=keys.KeyW;R.KeyS=keys.KeyS;R.ArrowUp=keys.ArrowUp;R.ArrowDown=keys.ArrowDown;R.lx=PAD.lx;R.ly=PAD.ly;R.ShiftLeft=keys.ShiftLeft;R.ShiftRight=keys.ShiftRight;R.run=PAD.run;
 if(FISH.st==='off')return f.apply(this,arguments);
 /* r149: Shift (LT no controle) = anda com a linha na água, sem correr (Pesca Mansa); fora disso as teclas só mexem a vara */
 const walk=FISH.walk=!FISH.boat&&fishWalkMod()&&(FISH.st==='float'||FISH.st==='nibble'||FISH.st==='bite'||FISH.st==='land'||FISH.st==='ready');
 keys.ShiftLeft=keys.ShiftRight=false;PAD.run=false;if(!walk){keys.KeyA=keys.KeyD=keys.ArrowLeft=keys.ArrowRight=false;PAD.lx=0}if(FISH.boat){keys.KeyW=keys.KeyS=keys.ArrowUp=keys.ArrowDown=false;PAD.ly=0}
 try{return f.apply(this,arguments)}finally{keys.KeyA=R.KeyA;keys.KeyD=R.KeyD;keys.ArrowLeft=R.ArrowLeft;keys.ArrowRight=R.ArrowRight;keys.KeyW=R.KeyW;keys.KeyS=R.KeyS;keys.ArrowUp=R.ArrowUp;keys.ArrowDown=R.ArrowDown;PAD.lx=R.lx;PAD.ly=R.ly;keys.ShiftLeft=R.ShiftLeft;keys.ShiftRight=R.ShiftRight;PAD.run=R.run}})(updatePlayer);
/* ---------- ações (E fora da pesca: vara, venda, começar) ---------- */
function fishRackNear(){const L=fishLake();if(!L||!fishWorld())return null;if(!L||!L.rack||FISH.rod||PL.car||PL.dead||PL.inside)return null;const q=L.rack;return Math.hypot(PL.x-q.x,PL.z-q.z)<2.6?q:null}
function fishBuyerNear(){if(PL.car||PL.dead||PL.inside)return null;let best=null,bd=2.6;for(const b of FISH.buyers){const p=b.p;if(!FISH.bag.length&&!(b.d.marina&&!FISH.rod))continue;if(!p||!peds.includes(p)||p.state==='dead'||p.hp<=0)continue;const d=Math.hypot(PL.x-p.x,PL.z-p.z);if(d<bd){bd=d;best=b}}return best}
function fishValue(){let v=0;for(const f of FISH.bag)v+=f.v;return v}
function fishAct(){if(!FISH.on||fishOff())return false;if(FISH.st!=='off'){if(!FISH.rep)fishStop();return true} /* E de novo = guarda a vara e sai da pesca */
 if(FISH.rep)return false;
 if(fishRackNear()){FISH.rod=true;FISH.seed=S.seed;toast(fishT('VARA DE PESCA','FISHING ROD')+'<br><small style="font-size:11px;color:#fff">'+((city.lake&&city.lake.blocks>=2)?fishT('na margem ou na canoa: E para pescar','on the bank or in the canoe: E to fish'):fishT('na margem: E para pescar','on the bank: E to fish'))+'</small>');clang(.4);try{syncSave()}catch(e){}return true}
 const b=fishBuyerNear();if(b&&b.d.marina&&!FISH.rod){if(PL.money<FISH_ROD$){toast(fishT('SEM DINHEIRO','NOT ENOUGH MONEY')+'<br><small style="font-size:11px;color:#fff">$'+FISH_ROD$+'</small>');return true}money(-FISH_ROD$,fishT('VARA DE PESCA','FISHING ROD'));FISH.rod=true;FISH.seed=S.seed;try{say(b.p,fishT('Boa pescaria! Do píer ou da lancha.','Good fishing! From the pier or a boat.'),3)}catch(e){}clang(.4);try{syncSave()}catch(e){}return true}
 if(b){const v=fishValue(),dirty=FISH.bag.some(f=>f.dirty);money(v,fishT('PEIXES','FISH'));FISH.bag=[];try{say(b.p,fishT(dirty?pick2(['Hmm, da lagoa suja… levo assim mesmo.','Cheiro de fábrica, mas serve.']):pick2(['Que peixão!','Hoje tem peixe frito!','Volta amanhã com mais!','Fresquinho, hein?']),dirty?pick2(['Hmm, from the dirty pond… I\'ll take it.','Smells like the factory, but okay.']):pick2(['What a fish!','Fried fish tonight!','Bring more tomorrow!','Nice and fresh!'])),3)}catch(e){}try{syncSave()}catch(e){}return true}
 if(fishCanoeNear()){enterExit();return true} /* r160: ao lado da canoa, E/△/INTERAGIR embarca (antes começava a pescar no píer e nunca entrava) */
 const sp=fishSpot();if(sp){fishStart(sp);return true}return false}
function fishStart(sp){if(FISH.bag.length>=FISH_BAG){toast(fishT('SACOLA CHEIA','BAG FULL')+'<br><small style="font-size:11px;color:#fff">'+fishT('venda na roça ou na marina','sell at the farm or the marina')+'</small>');return}
 {const d=sp.dir;let wx=sp.x+d[0]*5,wz=sp.z+d[1]*5;if(!fishWet(wx,wz))for(let k=2;k<=10;k++){wx=sp.x+d[0]*k;wz=sp.z+d[1]*k;if(fishWet(wx,wz))break}fishZoneSet(wx,wz);if(FISH.zone!=='lake')fishSwimSpot(sp)}
 FISH.sp=sp;FISH.dir=sp.dir.slice();FISH.boat=sp.boat;FISH.aim=0;FISH.side=0;FISH.mX=0;FISH.t=0;FISH.down=FISH.prev=true;FISH.holdT=0;FISH.mE=false;
 FISH.st='ready';fishSnd('reel',.5);FISH.p=0;FISH.pDir=1;fishLineReset()}
function fishLineReset(){FISH.pull=FISH.diag=FISH.diagS=FISH.tugCD=0;FISH.reelV=0;FISH.slack=null;FISH.wlen=null;FISH.prevYaw=null;FISH.flAge=null;FISH.shake=0;FISH.kick=0;FISH.sag=0}
function fishStop(silent){const M=FISH.meshes;FISH.st='off';FISH.mE=false;FISH.mX=0;FISH.fish=null;FISH.ch=-1;if(M){M.rod.visible=M.reel.visible=M.bob.visible=M.held.visible=false;for(const s of M.seg)s.visible=false;for(const j of M.junk)j.visible=false}if(FISH.hud)fishHudSet(null);if(!silent)fishSnd('reel')}
function fishCastDir(){const a=FISH.aim,d=FISH.dir,c=Math.cos(a),s=Math.sin(a);return[d[0]*c-d[1]*s,d[0]*s+d[1]*c]}
function fishCast(){const tp=fishTip(),D0=FT.min+FISH.p*(FT.max-FT.min),cd=fishCastDir(),lx=FISH.sp.x+cd[0]*D0,lz=FISH.sp.z+cd[1]*D0,wet=fishWet(lx,lz,.05),ly=wet?FISH.wy:groundY(lx,lz),
 D=Math.max(.5,D0-((tp.x-FISH.sp.x)*cd[0]+(tp.z-FISH.sp.z)*cd[1])),h=Math.max(.1,tp.y-ly),th=FT.ang,v=Math.sqrt(FT.grav*D*D/(2*Math.cos(th)**2*(h+D*Math.tan(th)))),vh=v*Math.cos(th); /* D0 = do corpo; D = da ponta da vara */
 FISH.st='cast';FISH.t=0;FISH.bob={x:tp.x,y:tp.y,z:tp.z};FISH.hv={x:cd[0]*vh,y:v*Math.sin(th),z:cd[1]*vh};fishLineReset();fishSnd('tug',.7)}
/* aonde a boia vai cair (marcador durante a carga) */
function fishCastPoint(){const D=FT.min+FISH.p*(FT.max-FT.min),cd=fishCastDir();const x=FISH.sp.x+cd[0]*D,z=FISH.sp.z+cd[1]*D,wet=fishWet(x,z,.05);return{x,z,y:(wet?FISH.wy:groundY(x,z))+.06,wet}}
function fishLineDir(){const sp=FISH.sp,b=FISH.bob,st=FISH.st;if(b&&(st==='float'||st==='nibble'||st==='bite'||st==='fight'||st==='land')){const dx=b.x-sp.x,dz=b.z-sp.z,d=Math.hypot(dx,dz);if(d>.3)return[dx/d,dz/d]}return fishCastDir()}
function fishTip(){const sp=FISH.sp,st=FISH.st,water=st==='float'||st==='nibble'||st==='bite'||st==='fight'||st==='land',ld=fishLineDir(),sd=water?FISH.side*FT.lim:0,c=Math.cos(sd),s=Math.sin(sd),d=[ld[0]*c-ld[1]*s,ld[0]*s+ld[1]*c];
 const bp=st==='fight'?fishBurst():0,vib=bp*(Math.sin(simT*21)*.02+Math.sin(simT*13)*.012)*6;
 const k=st==='fight'?.35+.55*(1-FISH.ten)-vib:st==='charge'?1.25-FISH.p*.7:st==='ready'?1.1:(st==='float'||st==='land')&&FISH.reelV>.5?.55:.7,L=2.1;
 return{x:sp.x+d[0]*(.3+L*Math.cos(k)),y:sp.y+L*Math.sin(k),z:sp.z+d[1]*(.3+L*Math.cos(k)),d}}
function fishPick(){const dirty=FISH.dirty,b=FISH.bob,hot=!!(b&&fishHotAt(b.x,b.z));if(dirty&&Math.random()<(hot?.12:.3))return{junk:true,n:FISH_JUNK[Math.floor(Math.random()*FISH_JUNK.length)],str:.15};
 const zn=b?fishZoneAt(b.x,b.z):FISH.zone,col=zn==='lake'?(dirty?9:8):zn==='river'?(dirty?12:11):zn==='deep'?14:13;
 let W=FISH_SP.map(s=>s[col]);if(!W.some(w=>w>0))W=FISH_SP.map(s=>s[8]);if(hot)W=W.map((w,i)=>w*(.6+FISH_SP[i][7]*1.6)); /* cardume: mais peixe grande */
 const tot=W.reduce((a,b)=>a+b,0);let r=Math.random()*tot,i=0;for(;i<W.length-1;i++){r-=W[i];if(r<=0)break}const s=FISH_SP[i],u=Math.pow(Math.random(),hot?1.05:1.6),kg=s[3]+(s[4]-s[3])*u;
 return{s,kg,str:Math.min(1,s[7]*(.7+.5*u)),v:Math.round((s[5]+(s[6]-s[5])*u)*(dirty?.5:1)),dirty}}
function fishHook(){FISH.fish=fishPick();FISH.st='fight';FISH.fsd=Math.random()<.5?-1:1;
 const sp=FISH.sp,b=FISH.bob;FISH.dist=Math.max(2,Math.hypot(b.x-sp.x,b.z-sp.z));{const L=city.lake;if(FISH.zone==='lake'&&L)FISH.home={x:L.cx,z:L.cz};else{const dx=b.x-sp.x,dz=b.z-sp.z,dd=Math.hypot(dx,dz)||1;FISH.home={x:b.x+dx/dd*12,z:b.z+dz/dd*12}}}fishFightStart();const cd=fishCastDir();FISH.ang=Math.atan2(b.z-sp.z,b.x-sp.x)-Math.atan2(cd[1],cd[0]);fishSnd('splash');fishRing(b.x,b.z,true);try{rumble(.3,.3,120)}catch(e){}}
function fishLand(){const f=FISH.fish;FISH.st='show';FISH.show=2;FISH.ch=-1;const M=fishMeshes();fishSnd('catch');
 if(f.junk){toast(fishT(f.n[0],f.n[1])+'<br><small style="font-size:11px;color:#fff">'+fishT('lixo · não conta · jogado fora','trash · does not count · thrown away')+'</small>');FISH.junkI=FISH_JUNK.indexOf(f.n);return}FISH.junkI=-1;
 STATS.fish=(STATS.fish||0)+1;FISH.bag.push({id:f.s[0],kg:Math.round(f.kg*100)/100,v:f.v,dirty:f.dirty});M.fishM.color.set(f.s[10]);if(f.dirty)M.fishM.color.multiplyScalar(.75);M.held.scale.setScalar(clamp(.45+f.kg*.12,.45,1.6));
 const kgT=(S.lang==='en'?f.kg.toFixed(2):f.kg.toFixed(2).replace('.',','))+' kg';toast(fishT(f.s[1],f.s[2])+' · '+kgT+' · $'+f.v+'<br><small style="font-size:11px;color:#fff">'+fishT('sacola','bag')+' '+FISH.bag.length+'/'+FISH_BAG+(f.dirty?' · '+fishT('água suja','dirty water'):'')+'</small>');try{syncSave()}catch(e){}}
function fishLose(msg,en,snap){FISH.ch=-1;FISH.fish=null;FISH.st='ready';FISH.msg=msg;FISH.msgT=simT+2.2;toast(fishT(msg,en));if(snap){fishSnd('snap');try{rumble(.6,.6,200)}catch(e){}}}
/* ---------- quadro ---------- */
function fishPadSq(){try{if(typeof PAD==='undefined'||!PAD.on||typeof padGetRaw!=='function')return false;const g=padGetRaw();return!!(g&&g.buttons&&g.buttons[2]&&g.buttons[2].pressed)}catch(e){return false}}
function fishTick(dt){if(!played)return;const W=fishWorld();
 {const sq=fishPadSq(),ed=sq&&!FISH.sqPrev;FISH.sqPrev=sq;if(ed&&!menuOpen&&W&&fishInBoat()&&(FISH.st!=='off'||fishSpot()))fishBoatToggle()} /* r160/r176: □ no barco alterna navegar/pescar */
 if(FISH.seed!==S.seed&&FISH.seed!==null&&!FISH.loaded)fishReset();FISH.loaded=false;
 if(fishOff()||!W){if(FISH.st!=='off')fishStop(true);if(FISH.meshes)FISH.meshes.g.visible=false;FISH.hot.length=0;buyersTick(dt,true);return}
 const L=fishLake(),pc=PL.car||PL,M=fishMeshes();M.g.visible=!PL.inside;
 {const away=FISH.st!=='off'&&FISH.zone!=='lake',C=FISH.swC,spotNear=FISH.swimKey==='spot'&&C&&Math.hypot(pc.x-C.x,pc.z-C.z)<45,lakeNear=!away&&L&&Math.hypot(pc.x-L.cx,pc.z-L.cz)<Math.max(L.hx,L.hz)+160;
  if(away||(spotNear&&!lakeNear))fishSwim(dt);else if(lakeNear){if(FISH.swimKey!==L)fishSwimLake(L);fishSwim(dt)}else if(M.im.count){M.im.count=0;FISH.swimKey=null}}
 for(const r of M.rings){if(r.userData.t<1){r.userData.t+=dt/1.1;const k=r.userData.t;r.scale.setScalar((.4+k*2.4)*r.userData.big);r.material.opacity=.55*(1-k);if(k>=1)r.visible=false}}
 fishHotTick(dt);
 buyersTick(dt,false);
 if(FISH.st==='off'){fishCarry();fishHudSet(FISH.msgT>simT&&FISH.msg?FISH.msg:null,null);fishBagTag();return}
 const sp=fishSpot();if(!sp||(!FISH.boat&&PL.car)||(FISH.boat&&!PL.car)){fishStop(true);return}
 if(!FISH.sp)FISH.sp=sp;if(!FISH.boat&&Math.hypot(sp.x-FISH.sp.x,sp.z-FISH.sp.z)>1.2){fishStop();return}
 if(fishWalkIn()&&!FISH.walk&&FISH.st!=='show'){fishStop();return}
 if(FISH.boat||FISH.st==='ready')FISH.dir=sp.dir;FISH.sp=sp;FISH.t+=dt;
 if(FISH.boat){const c=PL.car,k=Math.exp(-1.4*dt);c.thr=0;c.steerT=0;c.vx*=k;c.vz*=k;c.w*=k} /* r160: pescando, a canoa vai parando sozinha (sem remo) e segue ondulando na água */
 /* ação: segurar/soltar */
 FISH.prev=FISH.down;{const raw=FISH.tE||FISH.mE||fishPadDown();if(!raw)FISH.lockDown=false;FISH.down=raw&&!FISH.lockDown} /* r150: o clique que arremessa não vira molinete se continuar apertado */
 const pressed=FISH.down&&!FISH.prev,released=!FISH.down&&FISH.prev,held=FISH.holdT;if(FISH.down)FISH.holdT+=dt;else FISH.holdT=0;
 const sideIn=fishSideIn();fishSideUpd(dt,FISH.walk);FISH.twitch=Math.max(0,FISH.twitch-dt);
 {const ld=fishLineDir();if(!FISH.boat&&!FISH.walk)plFace(ld[0],ld[1])}
 {const M=fishMeshes();const mkOn=FISH.st==='charge';if(M.mark)M.mark.visible=mkOn;if(mkOn&&M.mark){const q=fishCastPoint();M.mark.position.set(q.x,q.y,q.z);M.mark.material.color.set(q.wet?'#e3fff1':'#ffcf8a')}}
 const st=FISH.st;
 if(st==='ready'){if(pressed){FISH.st='charge';FISH.p=0;FISH.pDir=1}fishHudSet(FISH.msgT>simT?FISH.msg:'SEGURE PARA ARREMESSAR',null,null,fishG('a')+' SEGURE E SOLTE · '+fishG('s')+' MIRA A VARA · '+fishG('e')+(FISH.boat?(PL.car&&PL.car.type==='boat'?' VOLTA A PILOTAR':' VOLTA A NAVEGAR'):' GUARDA A VARA'))}
 else if(st==='charge'){FISH.p+=FISH.pDir*dt/FT.powerT;if(FISH.p>=1){FISH.p=1;FISH.pDir=-1}if(FISH.p<=0){FISH.p=0;FISH.pDir=1}FISH.aim=clamp(FISH.aim+sideIn*FT.aimLim*dt/FT.aimT,-FT.aimLim,FT.aimLim);
  if(released){fishCast();FISH.mX=0}fishHudSet('FORÇA DO ARREMESSO',FISH.p,FISH.p>.85?'#ffcf3a':'#7fd36a',fishG('a')+' SOLTE PARA LANÇAR · '+(FT.min+FISH.p*(FT.max-FT.min)).toFixed(0)+' m · '+fishG('s')+' MIRA A VARA',[0,FISH.aim/.61,false])}
 else if(st==='cast'){/* r149: voo balístico da boia (Pesca Mansa): gravidade FT.grav; na água vira boia, na terra quica e fica ('land') */
  const b=FISH.bob,v=FISH.hv;v.y-=FT.grav*dt;b.x+=v.x*dt;b.y+=v.y*dt;b.z+=v.z*dt;const wet=fishWet(b.x,b.z,.05),w=wet?FISH.wy:groundY(b.x,b.z)+.08;
  if(b.y<=w){if(wet){b.y=FISH.wy;FISH.st='float';FISH.ch=-1;FISH.chT=0;FISH.reelV=0;fishSnd('splash');fishRing(b.x,b.z,false)}
   else{b.y=w;if(v.y<-2){v.y*=-.3;v.x*=.5;v.z*=.5;fishSnd('tug',.3)}else{FISH.st='land';FISH.ch=-1}}}
  if(FISH.t>4){FISH.st='ready';fishLineReset()}fishHudSet(null)}
 else if(st==='float'||st==='nibble'||st==='bite'||st==='land')fishFloat(dt,pressed,released,held);
 else if(st==='fight')fishFight(dt,pressed);
 else if(st==='show'){FISH.show-=dt;fishHudSet(null);if(FISH.show<=0)FISH.st='ready'}
 if(FISH.st!=='off')fishDraw(dt);fishBagTag()}
/* boia na água: toque = puxar (atrai), segurar = recolher deslizando; peixe vem, belisca, morde */
/* r149: física da linha do Pesca Mansa (hookStep): apertar = puxão (FT.tug m enrolados a 1,9 m/s rumo à PONTA DA VARA, não ao corpo);
   segurar > .16 s = molinete (até 3,8 m/s); estilingada da vara ou toque duplo A/D = puxão diagonal; varrer a vara devagar com a linha
   esticada arrasta a boia de lado; andar (Shift/LT) estica a linha e arrasta a boia; perto da margem (ou da ponta) a linha é recolhida. */
function fishTug(side){FISH.pull+=FT.tug;if(side){FISH.diag=FT.tug;FISH.diagS=side;FISH.tugCD=FT.cool}if(FISH.st==='float'){FISH.twitch=5}FISH.dip=.12;fishSnd('tug');if(FISH.bob)fishRing(FISH.bob.x,FISH.bob.z,0)}
function fishFloat(dt,pressed,released,held){const b=FISH.bob,sp=FISH.sp,st0=FISH.st;FISH.tugCD=Math.max(0,FISH.tugCD-dt);
 if(pressed&&st0==='bite'){fishHook();return}
 const canReel=st0==='float'||st0==='land',reeling=canReel&&FISH.down&&FISH.holdT>.16;
 if(pressed&&canReel)fishTug(0);
 if(FISH.kick&&st0==='float'&&FISH.tugCD<=0&&FISH.diag<=0)fishTug(FISH.kick);FISH.kick=0;
 if(reeling){FISH.reelV+=(FT.reel-FISH.reelV)*(1-Math.exp(-6*dt));if((FISH.rT=(FISH.rT||0)-dt)<=0){FISH.rT=.12;fishSnd('reel')}}else FISH.reelV=0;
 if(st0==='nibble'&&(FISH.pull>.05||reeling)){FISH.pull=FISH.diag=0;fishScare();return}
 const tp=fishTip(),tx=tp.x-b.x,tz=tp.z-b.z,reach=Math.hypot(tx,tz);
 if(FISH.slack===null)FISH.slack=reach+.18;
 const yaw=FISH.side*FT.lim,sweep=FISH.prevYaw===null?0:yaw-FISH.prevYaw;FISH.prevYaw=yaw;
 if(canReel&&!FISH.walk){const fl=fishFlick(dt,st0==='float'&&!FISH.down&&FISH.tugCD===0&&FISH.diag===0&&FISH.pull<.08);
  if(fl)fishTug(fl);else if(FISH.diag===0&&Math.abs(sweep)>.001&&reach>FISH.slack)FISH.pull+=Math.min(Math.abs(sweep)*.36,(reach-FISH.slack)*.5,dt*.85)}else fishFlick(dt,false);
 const dx=sp.x-b.x,dz=sp.z-b.z,dist=Math.hypot(dx,dz);if(FISH.wlen===null)FISH.wlen=dist+.32;
 const winding=st0!=='bite'&&(FISH.pull>0||reeling),pick=Math.max(FT.pick,Math.hypot(tp.x-sp.x,tp.z-sp.z)+.35);
 if(winding&&(dist<=pick||reach<=.35)){FISH.st='ready';FISH.ch=-1;fishLineReset();fishSnd('reel');return}
 const tapStep=winding?Math.min(FISH.pull,FT.tapV*dt):0,auto=reeling?Math.min(FISH.reelV,.45+(dist-pick)*6)*dt:0,wound=Math.min(tapStep+auto,reach),tapW=Math.min(tapStep,wound),
  dg=Math.min(FISH.diag,tapW),lat=dg*Math.SQRT1_2,fwd=wound-dg+lat,stretch=Math.max(0,dist-fwd-FISH.wlen),drag=stretch*(1-Math.exp(-8*dt));
 if(wound>0||drag>0){const r=reach||1,dd=dist||1,stx=(tx*fwd-tz*lat*FISH.diagS)/r+dx*drag/dd,stz=(tz*fwd+tx*lat*FISH.diagS)/r+dz*drag/dd,step=Math.hypot(stx,stz);
  b.x+=stx;b.z+=stz;FISH.pull=Math.max(0,FISH.pull-tapW);FISH.diag=Math.max(0,FISH.diag-dg);FISH.wlen=Math.max(FT.pick,FISH.wlen-fwd);FISH.slack=Math.max(.5,FISH.slack-fwd);
  const wet=fishWet(b.x,b.z,.05);
  if(st0==='bite'&&FISH.ch>=0){const f=FISH.fishS[FISH.ch];if(!wet||!f||Math.hypot(f.x-b.x,f.z-b.z)>.32+.5){fishScare();FISH.msg='O PEIXE SOLTOU A ISCA';FISH.msgT=simT+1.8;return}}
  if(FISH.st!=='bite'){const ns=wet?'float':'land';if(ns!==FISH.st){FISH.st=ns;if(!wet)FISH.ch=-1;else fishRing(b.x,b.z,0)}}
  if(wet&&step>0){FISH.wakeD+=step;if(FISH.wakeD>.28){FISH.wakeD=0;fishRing(b.x,b.z,0)}}}
 if(FISH.st==='land'){fishHudSet(FISH.msgT>simT?FISH.msg:'A BOIA CAIU NA TERRA',null,null,fishG('a')+' TOQUE DÁ UM PUXÃO · SEGURE E RECOLHE');return}
 /* interesse dos peixes */
 const F=FISH.fishS;if(FISH.ch<0&&FISH.st==='float'){const hot=fishHotAt(b.x,b.z),rate=(FISH.dirty?.07:.11)*(hot?3:1)*(FISH.twitch>0?2.6:1)*(reeling?.25:1);if(Math.random()<1-Math.exp(-rate*dt)&&F.length){let bi=0,bd=1e9;for(let i=0;i<F.length;i++){if(F[i].flee>0)continue;const d=Math.hypot(F[i].x-b.x,F[i].z-b.z);if(d<bd){bd=d;bi=i}}
  if(bd>9){const a=Math.random()*6.28,x=b.x+Math.cos(a)*3.5,z=b.z+Math.sin(a)*3.5;if(fishWet(x,z,.5)){F[bi].x=x;F[bi].z=z}}FISH.ch=bi;FISH.chT=0}}
 if(FISH.ch>=0){const f=F[FISH.ch],d=Math.hypot(f.x-b.x,f.z-b.z);
  if(FISH.st==='float'&&d<.6&&!reeling&&FISH.pull<.05){FISH.st='nibble';FISH.nib=1+Math.floor(Math.random()*3);FISH.nibT=.5+Math.random()*.5}
  if(FISH.st==='nibble'){FISH.nibT-=dt;if(FISH.nibT<=0){FISH.nib--;fishSnd('plip');fishRing(b.x,b.z,0);FISH.dip=.07;if(FISH.nib<=0){FISH.st='bite';FISH.win=1.6;fishSnd('splash');fishRing(b.x,b.z,true);try{rumble(.25,.25,90)}catch(e){}}else FISH.nibT=.6+Math.random()*.7}}
  else if(FISH.st==='bite'){FISH.win-=dt;if(FISH.win<=0){fishScare();FISH.msg='O PEIXE SOLTOU A ISCA';FISH.msgT=simT+1.8;return}}}
 const msg=FISH.msgT>simT?FISH.msg:null;
 if(FISH.st==='bite')fishHudSet('FISGAR!',FISH.win/1.6,'#ff5a3a',fishG('a')+' FISGA O PEIXE');
 else if(FISH.st==='nibble')fishHudSet('BELISCANDO… NÃO MEXA',null);
 else fishHudSet(msg||(FISH.walk?'ANDANDO COM A LINHA':reeling?'RECOLHENDO':FISH.ch>=0?'UM PEIXE VEM VINDO…':fishHotAt(b.x,b.z)?'CARDUME! ESPERANDO O PEIXE':'ESPERANDO O PEIXE'),null,null,fishG('a')+' TOQUE DÁ UM PUXÃO (ATRAI) · SEGURE E RECOLHE · '+fishG('s')+' RÁPIDO PUXA DE LADO'+(FISH.boat||(typeof TOUCH!=='undefined'&&TOUCH.on)?'':' · '+fishG('w')+' ANDA COM A LINHA'))}
function fishScare(){const F=FISH.fishS;if(FISH.ch>=0&&F[FISH.ch]){const f=F[FISH.ch];f.flee=2.5;f.a=Math.atan2(f.z-FISH.bob.z,f.x-FISH.bob.x)}if(FISH.st==='nibble'){FISH.msg='ASSUSTOU O PEIXE';FISH.msgT=simT+1.6}FISH.ch=-1;FISH.st='float'}
/* briga — balanço copiado do Pesca Mansa (FIGHT_BALANCE): calmo → aviso (1 s) → arrancada; clique recolhe;
   na arrancada, vara no lado oposto (≥80%) cansa o peixe e alivia a linha. Só cliques recolhem (segurar não). */
const FB={click:.48,tired:.28,slope:.45,ten0:.05,calmT:.022,thrT:.05,thrX:.07,relief:.13,fatigue:.075,counter:.8,peak:.8,burst:.11,burstX:.09,idle:22,minRes:.28,fresh:.72,retreat:3.9,calmRet:.12,give:1.5,giveX:5.5,cue:1,rod:.78};
const fishSm=x=>x*x*(3-2*x);
function fishP(){const f=FISH.fish;return .4+(f.str||0)*1.3}
function fishStr(){return clamp((fishP()-.65)/1.05,0,1)}
function fishBurst(){if(FISH.ph!=='thrash')return 0;const pr=clamp(1-FISH.phT/FISH.burstDur,0,1);return Math.min(fishSm(clamp(pr/.15,0,1)),fishSm(clamp((1-pr)/.2,0,1)))}
function fishFightStart(){const p=fishP(),k=fishStr();FISH.ph='calm';const first=(FISH.fish.str||0)<.2?2.6:1.95;FISH.phT=first+(FB.cue+.25-first)*k;FISH.burstDur=1;FISH.ten=FB.ten0;FISH.stam=1;FISH.idle=0;FISH.d0=FISH.dist;FISH.tgt=FISH.dist;FISH.ft=1.4;FISH.turn=0;FISH.fr=0;FISH.bankT=0}
function fishFightClick(){const p=fishP(),k=fishStr(),thr=FISH.ph==='thrash',fresh=1-k*FISH.stam*FB.fresh,gain=(FB.click+(1-FISH.stam)*FB.tired)*FB.rod*fresh/(1+p*FB.slope);
 FISH.tgt=Math.max(.8,FISH.tgt-gain*(thr?.15:1));const peak=FB.thrT+FB.thrX*k*FISH.stam,pen=FB.calmT+(peak-FB.calmT)*fishBurst();FISH.ten=Math.min(1,FISH.ten+pen);FISH.idle=0;fishSnd('reel');
 if(FISH.ten>=1)fishLose('A LINHA ARREBENTOU','THE LINE SNAPPED',true)}
function fishFight(dt,pressed){const p=fishP(),k=fishStr();if(pressed){fishFightClick();if(FISH.st!=='fight')return}
 FISH.phT-=dt;if(FISH.phT<=0){const thr=FISH.ph!=='thrash';FISH.ph=thr?'thrash':'calm';
  if(thr){FISH.shake=.42;FISH.phT=(1.8+p*.65+k*.8)*(.75+FISH.stam*.25);FISH.burstDur=FISH.phT;FISH.tgt=Math.max(FISH.tgt,FISH.dist);fishSnd('splash');fishRing(FISH.bob.x,FISH.bob.z,true);try{rumble(.4,.4,150)}catch(e){}}
  else{FISH.phT=Math.max(FB.cue+.25,2.15+Math.random()*1.05+(1-FISH.stam)*.9-k*FISH.stam*1.2);fishRing(FISH.bob.x,FISH.bob.z,false);FISH.ft=.65}}
 if(FISH.ph==='calm'&&FISH.phT<=FB.cue&&!FISH.cueOn){FISH.cueOn=true;fishSnd('plip')}if(FISH.ph!=='calm'||FISH.phT>FB.cue)FISH.cueOn=FISH.ph==='calm'&&FISH.phT<=FB.cue;
 const thr=FISH.ph==='thrash',cue=FISH.ph==='calm'&&FISH.phT<=FB.cue,cn=Math.max(0,-FISH.fsd*FISH.side),bp=fishBurst();
 if(thr&&bp>=FB.peak&&cn>=FB.counter){FISH.stam=Math.max(0,FISH.stam-cn*FB.fatigue*(1-k*.25)*dt);FISH.idle=0}
 const res=FB.minRes+FISH.stam*(1-FB.minRes),rise=thr?(FB.burst+k*FB.burstX)*bp*res*(1-cn):0,rel=thr?cn*.11:FB.relief;FISH.ten=clamp(FISH.ten+(rise-rel)*dt,0,1);
 FISH.idle+=dt;if(Math.abs(FISH.side-(FISH.lastSide||0))>=.2){FISH.idle=0;FISH.lastSide=FISH.side}
 if(FISH.ten>=1){fishLose('A LINHA ARREBENTOU','THE LINE SNAPPED',true);return}
 if(FISH.idle>=FB.idle){fishLose('O PEIXE ESCAPOU','THE FISH GOT AWAY');return}
 const retS=(.22+p*.14+k*FB.retreat)*res*(thr?1:FB.calmRet),ret=retS*(1-cn*(.7+k*.24)),lim=FISH.d0+FB.give+k*FB.giveX;FISH.tgt=Math.max(FISH.tgt,Math.min(lim,FISH.tgt+ret*dt));
 const dB=FISH.dist;FISH.dist+=(FISH.tgt-FISH.dist)*(1-Math.exp(-9*dt));
 const sp=FISH.sp,cd=fishCastDir(),a0=Math.atan2(cd[1],cd[0]);
 /* r140: peixe forte e descansado arranca de novo perto da margem (Pesca Mansa) em vez de sair da água */
 if(FISH.dist<=1.2){const run=Math.max(2.45,FISH.dist+.75),ra=a0+FISH.ang;
  if(k>=.65&&FISH.stam>.4&&fishWet(sp.x+Math.cos(ra)*run,sp.z+Math.sin(ra)*run,.1)){if(FISH.ph!=='thrash')FISH.phT=0;FISH.tgt=Math.max(FISH.tgt,run);FISH.bankT=simT+1.6}else{fishLand();return}}
 /* r140: nado lateral do Pesca Mansa: velocidade em m/s virada em ângulo pela distância (antes o ângulo ia direto a ±0,7 rad e o peixe
    cruzava metros de lado em meio segundo). Na calmaria o peixe troca de lado sozinho a cada 1,6–3,2 s; a contra-força (cn) segura o nado. */
 if(!thr&&!cue&&(FISH.ft=(FISH.ft??1.4)-dt)<=0){FISH.fsd=Math.random()<.5?-1:1;FISH.ft=1.6+Math.random()*1.6}
 const turn=FISH.fsd*(2+p)*(.4+.6*FISH.stam)*(thr?1.4:cue?.2:.44)*(1-.65*cn);FISH.turn=(FISH.turn||0)+(turn-(FISH.turn||0))*(1-Math.exp(-10*dt));
 const na=FISH.ang+FISH.turn*dt/Math.max(2,FISH.dist);
 /* r149 (Pesca Mansa): o que o molinete recolhe puxa o peixe rumo à PONTA da vara: com a vara de lado, recolher traz o peixe para aquele lado */
 let ra=null;{const adv=Math.max(0,dB-FISH.dist),bb=FISH.bob,tp=fishTip(),tx=tp.x-bb.x,tz=tp.z-bb.z,rc=Math.hypot(tx,tz),tw=rc>.001?Math.min(1,adv/rc):0;
  if(tw>0){const pa=Math.atan2(bb.z+tz*tw-sp.z,bb.x+tx*tw-sp.x)-a0;let dA=pa-FISH.ang;dA=Math.atan2(Math.sin(dA),Math.cos(dA));ra=na+dA}}
 if(ra!==null&&Math.abs(ra)<1.2&&fishWet(sp.x+Math.cos(a0+ra)*FISH.dist,sp.z+Math.sin(a0+ra)*FISH.dist,.2))FISH.ang=ra;
 else if(Math.abs(na)<1.2&&fishWet(sp.x+Math.cos(a0+na)*FISH.dist,sp.z+Math.sin(a0+na)*FISH.dist,.2))FISH.ang=na;
 else if(!fishWet(sp.x+Math.cos(a0+FISH.ang)*FISH.dist,sp.z+Math.sin(a0+FISH.ang)*FISH.dist,.2)){const L0=FISH.home||{x:sp.x+Math.cos(a0)*12,z:sp.z+Math.sin(a0)*12};let dc=Math.atan2(L0.z-sp.z,L0.x-sp.x)-a0-FISH.ang;dc=Math.atan2(Math.sin(dc),Math.cos(dc));FISH.ang=clamp(FISH.ang+clamp(dc,-.8*dt,.8*dt),-1.2,1.2);FISH.turn=0} /* r149: preso na margem: volta para o meio da lagoa (r176: ou para longe do píer/barco) */
 else{if(Math.sign(FISH.turn)===FISH.fsd)FISH.fsd=-FISH.fsd;FISH.turn=0;FISH.ft=1.5}
 const nx=sp.x+Math.cos(a0+FISH.ang)*FISH.dist,nz=sp.z+Math.sin(a0+FISH.ang)*FISH.dist;if(!fishWet(nx,nz,.2))FISH.tgt=Math.max(1,FISH.tgt-.6*dt);
 FISH.bob={x:nx,z:nz,y:FISH.wy-.1};if((FISH.fr=(FISH.fr||0)-dt)<=0){FISH.fr=thr?.19:.75;fishRing(nx,nz,false)}
 const ten=FISH.ten,col=ten>.8?'#ff3a2a':ten>.55?'#ffb23a':'#7fd36a',side=[FISH.fsd*(thr?1:.5),FISH.side,thr||cue];
 const tiring=thr&&bp>=FB.peak&&cn>=FB.counter,bank=(FISH.bankT||0)>simT;
 fishHudSet(bank?'ARRANCOU PERTO DA MARGEM':thr?(tiring?'ISSO! SEGURE A VARA AÍ':'ARRANCADA! VARA PARA O OUTRO LADO'):cue?'⚠ VAI PUXAR · PARE DE RECOLHER':'TENSÃO DA LINHA',ten,col,(thr?fishG('s')+' VARA PARA O OUTRO LADO':fishG('a')+' CLIQUES RECOLHEM A LINHA')+' · '+Math.max(0,FISH.dist).toFixed(0)+' m',side,[1-FISH.stam,tiring])}
/* vara no ombro quando anda pelo quarteirão da lagoa (fora dele, guardada) */
function fishCarry(){const M=FISH.meshes;if(!M)return;const show=FISH.rod&&!PL.car&&!PL.dead&&!PL.inside&&fishWorld()&&(fishInLot(PL.x,PL.z)||pierY(PL.x,PL.z)!==null);
 M.rod.visible=M.reel.visible=show;M.bob.visible=false;for(const s of M.seg)s.visible=false;M.held.visible=false;if(!show)return;
 const f=PL.face||[1,0],y=groundY(PL.x,PL.z)+1.05,base={x:PL.x+f[0]*.15-f[1]*.25,y,z:PL.z+f[1]*.15+f[0]*.25},tip={x:base.x-f[0]*.6,y:y+2,z:base.z-f[1]*.6};fishSeg(M.rod,base,tip);M.reel.position.set(base.x,base.y+.15,base.z)}
/* desenho: vara, linha com barriga, boia e peixe na mão */
const _fcB=new THREE.Color(),_fv=new THREE.Vector3(),_fu=new THREE.Vector3(0,1,0),_fq=new THREE.Quaternion();
function fishSeg(m,a,b){_fv.set(b.x-a.x,b.y-a.y,b.z-a.z);const l=_fv.length()||.001;m.position.set(a.x,a.y,a.z);_fq.setFromUnitVectors(_fu,_fv.multiplyScalar(1/l));m.quaternion.copy(_fq);m.scale.set(1,l,1)}
function fishDraw(dt){const M=fishMeshes(),st=FISH.st,sp=FISH.sp,tip=fishTip(),d=tip.d;const base={x:sp.x+d[0]*.3-d[1]*.18,y:sp.y-.05,z:sp.z+d[1]*.3+d[0]*.18};
 M.rod.visible=M.reel.visible=st!=='show';fishSeg(M.rod,base,tip);M.reel.position.set(base.x+(tip.x-base.x)*.12,base.y+(tip.y-base.y)*.12-.05,base.z+(tip.z-base.z)*.12);
 FISH.dip=Math.max(0,(FISH.dip||0)-dt*.5);let b=null,sag=0;
 if(st==='ready'||st==='charge'){b={x:tip.x,y:tip.y-.65+Math.sin(simT*2.5)*.03,z:tip.z};sag=0}
 else if(st==='cast'){b=FISH.bob;sag=0}
 else if(st==='fight'){b={x:FISH.bob.x,y:FISH.wy-.08+(FISH.ph==='thrash'?Math.sin(simT*20)*.025:0),z:FISH.bob.z};sag=(1-FISH.ten)*.05}
 else if(st==='bite'){b={x:FISH.bob.x,y:FISH.wy-.2+Math.sin(simT*30)*.04,z:FISH.bob.z};sag=.02}
 else if(st==='float'||st==='nibble'){b={x:FISH.bob.x,y:FISH.wy+Math.sin(simT*3)*.02-FISH.dip,z:FISH.bob.z};sag=FISH.reelV>.3?.015:.07}
 else if(st==='land'){b={x:FISH.bob.x,y:groundY(FISH.bob.x,FISH.bob.z)+.08,z:FISH.bob.z};sag=.02}
 const show=!!b&&st!=='show';M.bob.visible=show;for(const s of M.seg)s.visible=show;
 if(show){M.bob.position.set(b.x,b.y,b.z);const len=Math.hypot(b.x-tip.x,b.z-tip.z,b.y-tip.y),hl=Math.hypot(b.x-tip.x,b.z-tip.z)||.01;
  /* r149 (Pesca Mansa updateFishingLine): barriga em metros pela folga (andar/linha solta) ou pela tensão; tremor na arrancada; cor vai do branco ao vermelho com a tensão */
  let sg=sag*len;if(st==='fight'){const tq=clamp(FISH.ten+(FISH.ph==='thrash'?.72:.35),0,1);sg=.25*(1-tq)}else if((st==='float'||st==='land'||st==='nibble'||st==='bite')&&FISH.wlen!==null){const dd=Math.hypot(b.x-sp.x,b.z-sp.z),sl=clamp((FISH.wlen-dd)/.32,0,1);sg=Math.max(sg,sl*(FISH.reelV>.3?.06:.32))}
  FISH.sag+=(Math.min(sg,len*.16)-FISH.sag)*(1-Math.exp(-13*dt));const dropY=FISH.sag,shk=st==='fight'?(FISH.shake/.42)*.065:0;FISH.shake=Math.max(0,FISH.shake-dt);let pa={x:tip.x,y:tip.y,z:tip.z};
  for(let i=1;i<=FISH_SEG;i++){const u=i/FISH_SEG,env=4*u*(1-u),wv=env*shk*Math.sin((.42-FISH.shake)*42-u*8),yb=tip.y+(b.y+.06-tip.y)*u-dropY*env,q={x:tip.x+(b.x-tip.x)*u-(b.z-tip.z)/hl*wv,y:i<FISH_SEG?Math.max(FISH.wy+.02,yb):b.y+.06,z:tip.z+(b.z-tip.z)*u+(b.x-tip.x)/hl*wv};fishSeg(M.seg[i-1],pa,q);pa=q}
  const tn=st==='fight'?clamp(FISH.ten,0,1):0;if(tn>=.9)M.lineM.color.set('#ff3a2a').lerp(_fcB.set('#7a1010'),(tn-.9)/.1);else M.lineM.color.set('#f2f2ea').lerp(_fcB.set('#ff3a2a'),tn/.9)}
 const ji=st==='show'?FISH.junkI:-1,hd=ji>=0?M.junk[ji]:M.held;M.held.visible=st==='show'&&ji<0;M.junk.forEach((j,i)=>j.visible=i===ji);
 if(st==='show'){hd.position.set(sp.x+d[0]*.5,sp.y+.5+Math.sin(simT*9)*.04,sp.z+d[1]*.5);hd.rotation.set(Math.sin(simT*12)*.25,-Math.atan2(d[1],d[0])+Math.PI/2,.15)}}
/* silhuetas de peixe nadando (só perto); na lagoa suja ficam poucas */
const _fm=new THREE.Matrix4(),_fe=new THREE.Euler(),_fqq=new THREE.Quaternion(),_fs=new THREE.Vector3(),_fp=new THREE.Vector3();
function fishSwimLake(L){const F=FISH.fishS,n=L.dirty?3:7;FISH.swimKey=L;FISH.swY=LAKE_Y;FISH.swC=null;F.length=0;const r=mulberry32(((S.seed>>>0)^0x7f15a)>>>0);for(let i=0;i<n;i++)F.push({x:L.cx+(r()-.5)*L.hx*1.4,z:L.cz+(r()-.5)*L.hz*1.4,a:r()*6.28,v:.4+r()*.5,s:.35+r()*.45,t:r()*10,flee:0})}
/* r176: pescando no píer/barco: uns peixes aparecem na água em volta, do lado para onde se pesca */
function fishSwimSpot(sp){const F=FISH.fishS,n=FISH.dirty?3:7,d=sp.dir,a0=Math.atan2(d[1],d[0]),deep=FISH.zone==='deep'||FISH.zone==='sea';FISH.swimKey='spot';FISH.swY=FISH.wy;FISH.swC={x:sp.x,z:sp.z};F.length=0;
 for(let i=0;i<n;i++){let x=sp.x+d[0]*5,z=sp.z+d[1]*5;for(let k=0;k<12;k++){const a=a0+(Math.random()-.5)*3.2,r=3+Math.random()*9,qx=sp.x+Math.cos(a)*r,qz=sp.z+Math.sin(a)*r;if(fishWet(qx,qz,.5)){x=qx;z=qz;break}}
  F.push({x,z,a:Math.random()*6.28,v:.4+Math.random()*.5,s:(deep?.45:.35)+Math.random()*.5,t:Math.random()*10,flee:0})}}
function fishSwim(dt){const M=fishMeshes(),F=FISH.fishS;
 const b=FISH.bob;let k=0;
 for(let i=0;i<F.length;i++){const f=F[i];f.t+=dt;let v=f.v*.6;
  if(f.flee>0){f.flee-=dt;v=2.2}
  else if(i===FISH.ch&&b&&(FISH.st==='float'||FISH.st==='nibble'||FISH.st==='bite')){const dx=b.x-f.x,dz=b.z-f.z,d=Math.hypot(dx,dz);f.a=Math.atan2(dz,dx);v=d<.5?0:Math.min(.8,d)}
  else f.a+=Math.sin(f.t*.7+i)*.6*dt;
  if(FISH.st==='fight'&&i===0&&b){f.x=b.x;f.z=b.z;f.a=Math.atan2(FISH.sp.z-b.z,FISH.sp.x-b.x)+Math.PI+FISH.fsd*.6;v=0}
  const nx=f.x+Math.cos(f.a)*v*dt,nz=f.z+Math.sin(f.a)*v*dt,chase=i===FISH.ch;if(fishWet(nx,nz,chase?.02:.5)){f.x=nx;f.z=nz}else if(v>0)f.a+=Math.PI*.7;
  _fe.set(0,-f.a,Math.sin(f.t*(v>1?14:6))*.06);_fqq.setFromEuler(_fe);_fp.set(f.x,FISH.swY-.45,f.z);_fs.set(f.s,f.s,f.s+Math.sin(f.t*8)*.03);_fm.compose(_fp,_fqq,_fs);M.im.setMatrixAt(k++,_fm)}
 M.im.count=k;M.im.instanceMatrix.needsUpdate=true}
/* ---------- r176: CARDUMES (pontos bons de pesca no rio e no mar) ----------
   A cada 25–55 s (até 2 ao mesmo tempo), um ponto de água limpa do rio ou do mar a 45–175 m do jogador vira cardume por ~2 min:
   peixes pulando (InstancedMesh, mesmo programa da silhueta) + anéis na água + um cardume do js/07 por baixo + gaivotas rodando em cima. Boia num raio de
   FHOT.r m: o peixe morde 3× mais e o sorteio puxa para os grandes. Some longe (>320 m) e no fim da vida. Lagoa fica de fora. */
const FHOT={max:2,r:11,see:230};
function fishHotAt(x,z){for(const h of FISH.hot)if(h.t>2&&h.t<h.life-2&&Math.hypot(x-h.x,z-h.z)<FHOT.r)return h;return null}
function fishHotRing(x,y,z,big){const M=fishMeshes();let r=M.hring[0];for(const q of M.hring)if(q.userData.t>r.userData.t)r=q;r.position.set(x,y+.03,z);r.userData.t=0;r.userData.big=big;r.visible=true}
function fishHotTick(dt){const H=FISH.hot,M=fishMeshes(),pc=PL.car||PL;
 for(let i=H.length-1;i>=0;i--){const h=H[i];h.t+=dt;if(h.t>h.life||Math.hypot(pc.x-h.x,pc.z-h.z)>320)H.splice(i,1)}
 if((FISH.hotT-=dt)<=0){FISH.hotT=25+Math.random()*30;if(H.length<FHOT.max&&!PL.inside)for(let k=0;k<14;k++){const a=Math.random()*6.2832,d=45+Math.random()*130,x=pc.x+Math.cos(a)*d,z=pc.z+Math.sin(a)*d;
   if(city.lake&&lakeIn(x,z))continue;if(!fishWet(x,z,3)||pollAt(x,z)>.3||H.some(q=>Math.hypot(q.x-x,q.z-z)<70))continue;const zn=fishZoneAt(x,z),wy=waterLevel(x,z);
   const life=100+Math.random()*60;H.push({x,z,wy,zn,t:0,life,jT:0,rT:0,J:[]});
   try{if(typeof birdFlock==='function'&&BIRDS.body&&BIRDS.flocks.length<6){const f=birdFlock('gull',{x,z});f.cx=x;f.cz=z;f.r=6+Math.random()*4;f.y=wy+7+Math.random()*3;f.age=95-life;BIRDS.flocks.push(f)}}catch(e){} /* gaivotas rodando baixo em cima do cardume (mesmas malhas do js/19) */
   try{const n=10+Math.floor(Math.random()*8),sea=zn!=='river';AQ.schools.push({x,z,y:sea?SEA_Y-.9:RY-.55,h:Math.random()*6.28,sp:.6,sea,f:Array.from({length:n},()=>[(Math.random()-.5)*3,(Math.random()-.5)*2.2,Math.random()*6.28,(Math.random()-.5)*.25])})}catch(e){}break}}
 for(const r of M.hring){if(r.userData.t<1){r.userData.t+=dt/1.3;const k=r.userData.t;r.scale.setScalar((.4+k*2.2)*r.userData.big);r.material.opacity=.85*(1-k)*(1-k*.3);if(k>=1)r.visible=false}}
 const jm=M.jm;let n=0;
 for(const h of H){const fade=Math.min(1,h.t/6,(h.life-h.t)/8);if(fade<=0||Math.hypot(pc.x-h.x,pc.z-h.z)>FHOT.see){h.J.length=0;continue}
  if((h.rT-=dt)<=0){h.rT=(.05+Math.random()*.1)/Math.max(.35,fade);const a=Math.random()*6.28,q=Math.sqrt(Math.random())*FHOT.r*.8;fishHotRing(h.x+Math.cos(a)*q,h.wy,h.z+Math.sin(a)*q,1.1+Math.random()*1.4)}
  if((h.jT-=dt)<=0&&h.J.length<10){h.jT=(.08+Math.random()*.25)/Math.max(.35,fade);const a=Math.random()*6.28,q=Math.sqrt(Math.random())*FHOT.r*.7,x=h.x+Math.cos(a)*q,z=h.z+Math.sin(a)*q;if(fishWet(x,z)){h.J.push({x,z,a:Math.random()*6.28,t:0,d:.6+Math.random()*.4,hh:.7+Math.random()*.9,s:.42+Math.random()*.4});fishHotRing(x,h.wy,z,1.1)}}
  for(let i=h.J.length-1;i>=0;i--){const j=h.J[i];j.t+=dt;const u=j.t/j.d;if(u>=1){fishHotRing(j.x+Math.cos(j.a)*.5,h.wy,j.z+Math.sin(j.a)*.5,1.2);h.J.splice(i,1);continue}if(n>=32)continue;
   const y=h.wy-.15+4*j.hh*u*(1-u),fw=(u-.5)*.9;_fe.set(0,-j.a,-(u-.5)*2.4);_fqq.setFromEuler(_fe);_fp.set(j.x+Math.cos(j.a)*fw,y,j.z+Math.sin(j.a)*fw);_fs.set(j.s,j.s,j.s);_fm.compose(_fp,_fqq,_fs);jm.setMatrixAt(n++,_fm)}}
 if(n||jm.count){jm.count=n;jm.instanceMatrix.needsUpdate=true}}
/* ---------- compradores na porta das casas da roça ---------- */
function buyersTick(dt,off){const B=FISH.buyers;
 if(off||!fishWorld()||S.style==='inverted'||PL.inside){for(const b of B.splice(0))if(b.p&&peds.includes(b.p))removePed(b.p);return}
 FISH.bT-=dt;if(FISH.bT>0)return;FISH.bT=.8;const D=fishDoors(),pc=PL.car||PL;
 for(let i=B.length-1;i>=0;i--){const b=B[i];if(!b.p||!peds.includes(b.p)||b.p.state==='dead'||Math.hypot(pc.x-b.d.x,pc.z-b.d.z)>130){if(b.p&&peds.includes(b.p)&&b.p.state!=='dead')removePed(b.p);B.splice(i,1)}}
 if(B.length>=3)return;const cand=D.filter(d=>!B.some(b=>b.d===d)&&!d.gone).map(d=>[d,Math.hypot(pc.x-d.x,pc.z-d.z)]).filter(q=>q[1]<75&&q[1]>14).sort((a,b)=>a[1]-b[1]);
 for(const [d] of cand.slice(0,3-B.length)){if(bldAt(d.x,d.z,.3)){d.gone=true;continue}try{const p=spawnPed(null,{x:d.x,z:d.z,vx:0,vz:0});p.state='clerk';p.fixed=true;p.at={x:d.x,z:d.z};p.mx=d.nx;p.mz=d.nz;p.timer=0;p.fishBuyer=true;if(d.marina)p.mx=d.nx,p.mz=d.nz;B.push({p,d})}catch(e){console.warn('[pesca] comprador',e);d.gone=true}}}
/* r176: pescador na raiz do píer da marina (compra peixe e vende a vara); fica na areia, de lado, olhando o píer */
function fishDoors(){const D=city.fishDoors||[];if(city.fishMarina===undefined){city.fishMarina=null;try{const p=(city.piers||[]).find(q=>q.beach&&q.sea);if(p){const r=p.r,ax=(r[2]-r[0])>(r[3]-r[1]);
   const e0=ax?[r[0],(r[1]+r[3])/2]:[(r[0]+r[2])/2,r[1]],e1=ax?[r[2],(r[1]+r[3])/2]:[(r[0]+r[2])/2,r[3]],land=outDist(e0[0],e0[1])<outDist(e1[0],e1[1])?e0:e1,sea=land===e0?e1:e0,ux=Math.sign(sea[0]-land[0]),uz=Math.sign(sea[1]-land[1]);
   for(const sd of [1,-1]){const x=land[0]-ux*1.5+(ax?0:sd*3.4),z=land[1]-uz*1.5+(ax?sd*3.4:0);if(!inWater(x,z)&&pierY(x,z)===null){city.fishMarina={x,z,nx:ax?0:-sd,nz:ax?-sd:0,marina:true};break}}}}catch(e){console.warn('[pesca] marina',e)}}
 return city.fishMarina?D.concat([city.fishMarina]):D}
/* ---------- textos do E ---------- */
function fishHint(){FISH.h='';if(fishOff()||!fishWorld())return'';
 const K='<kbd>E</kbd><kbd>F</kbd><kbd>→</kbd>';
 const r=fishRackNear();if(r){ctxAt(r,1.6);return FISH.h=K+'PEGAR A VARA DE PESCA'}
 const b=fishBuyerNear();if(b&&b.d.marina&&!FISH.rod){ctxAt(b.p,2.2);return FISH.h=K+'COMPRAR VARA DE PESCA · $'+FISH_ROD$}
 if(b){ctxAt(b.p,2.2);return FISH.h=K+'VENDER PEIXES · '+FISH.bag.length+' · $'+fishValue()}
 if(fishInBoat()){const KB='<kbd>'+fishG('e')+'</kbd>';if(FISH.st!=='off')return FISH.h=KB+(PL.car.type==='boat'?'VOLTAR A PILOTAR':'VOLTAR A NAVEGAR');const sp=fishSpot();return sp?FISH.h=KB+'PESCAR'+(FISH.bag.length?' · '+FISH.bag.length+'/'+FISH_BAG:''):''}
 if(FISH.st==='off'){const cn=fishCanoeNear();if(cn){ctxAt(cn,1.2);return FISH.h=K+'ENTRAR NA CANOA'}const sp=fishSpot();if(sp)return FISH.h=K+'PESCAR'+(FISH.bag.length?' · '+FISH.bag.length+'/'+FISH_BAG:'')}
 else return FISH.h=K+'GUARDAR A VARA';
 return''}
/* E no carro é a buzina: na canoa parada, vira pescar (e na pesca é lido direto) */
{const d0=typeof hornDown==='function'?hornDown:null;if(d0)hornDown=function(src){try{if(fishInBoat()&&fishWorld()&&!fishOff()){if(FISH.rep&&(FISH.st!=='off'||fishSpot()))return;if(fishBoatToggle())return}}catch(e){console.error(e)}return d0.apply(this,arguments)}}
{const a0=typeof ctxAct==='function'?ctxAct:null;if(a0)ctxAct=function(n){try{if(n===1&&fishAct())return}catch(e){console.error(e)}return a0.apply(this,arguments)}}
/* save */
buildSave=(f=>function(){const d=f.apply(this,arguments);try{if(d)d.fish={rod:FISH.rod,bag:FISH.bag.slice(0,FISH_BAG)}}catch(e){}return d})(buildSave);
applySave=(f=>function(d){const r=f.apply(this,arguments);try{const q=d&&d.fish;FISH.rod=!!(q&&q.rod);FISH.bag=q&&Array.isArray(q.bag)?q.bag.filter(x=>x&&Number.isFinite(+x.v)).slice(0,FISH_BAG).map(x=>({id:String(x.id||''),kg:+x.kg||0,v:Math.max(0,Math.round(+x.v)),dirty:!!x.dirty})):[];FISH.seed=S.seed;FISH.loaded=true;fishStop(true)}catch(e){console.error(e)}return r})(applySave);
/* por quadro: junto do myTick (js/20) */
myTick=(f=>function(dt){const r=f.apply(this,arguments);try{fishTick(dt)}catch(e){console.error('[pesca]',e)}return r})(myTick);
/* estatísticas: peixes pegos (STATS vai inteiro no save) */
STATS.fish=STATS.fish||0;
statsHtml=(f=>function(){const en=S.lang==='en';return f.apply(this,arguments)+'<div class="records-stat" style="margin-top:6px">'+(en?'Fish caught':'Peixes pegos')+': <strong>'+(STATS.fish||0)+'</strong></div>'})(statsHtml);
/* contador da sacola: aparece com a vara na mão (quarteirão da lagoa ou na canoa) e enquanto pesca */
function fishBagTag(){let el=FISH.bagEl;if(!el){el=document.createElement('div');el.id='fishBag';el.style.cssText='position:fixed;right:14px;top:96px;z-index:30;pointer-events:none;font:700 13px monospace;color:#fff;background:rgba(10,30,40,.55);border:1px solid rgba(255,255,255,.5);border-radius:6px;padding:4px 8px;text-shadow:0 1px 2px #000';el.hidden=true;document.body.appendChild(el);FISH.bagEl=el}
 const show=!!(fishWorld()&&!PL.inside&&(FISH.st!=='off'||(FISH.rod&&(PL.car?PL.car.type==='canoe':(fishInLot(PL.x,PL.z)||pierY(PL.x,PL.z)!==null)))));if(el.hidden===show)el.hidden=!show;if(!show)return;
 const t='🐟 '+FISH.bag.length+'/'+FISH_BAG+(FISH.bag.length?' · $'+fishValue():'');if(el.textContent!==t)el.textContent=t}

/* r160: na canoa com a vara, o □ do controle é navegar/pescar (não dispara a arma) */
playerShoot=(f=>function(){try{if(fishInBoat()&&fishPadSq()&&(FISH.st!=='off'||fishSpot()))return}catch(e){}return f.apply(this,arguments)})(playerShoot);
