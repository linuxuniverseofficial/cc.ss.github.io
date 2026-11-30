'use strict';
/* Coastal Chaos · js/65-gadgets.js — JETPACK e ARMA DE PORTAIS (v1 r28, pedido do José).
   Script clássico (não é módulo): todos os js/NN-*.js dividem o mesmo escopo global e entram na ordem do index.html.

   JETPACK (JP) — "veículo" vestível, como o skate: F veste/tira; tirado, fica parado no chão (ou no telhado) onde você estava.
   Vestido, o jogador continua andando, entra em interiores pelas setas e voa em qualquer lugar (inclusive dentro dos interiores,
   sem teto: dá para sair voando para o "vazio" onde ficam os palcos, de propósito). Espaço/✕ segurado (botão de pulo no toque) sobe,
   soltar desce planando, Shift/correr = turbo. Voando pelo mar até 300 m da costa leva a Point Haze (hazeTick conta o jogador a pé).
   Escondido no laboratório de Point Haze, sala 204 (gerador), entre as bobinas de Tesla: chegar nele dá choque.
   Estado: JP.own (já é seu), JP.ride (vestido), JP.item (o único jetpack largado no mundo: x,y,z,a,seed,style,inside,g).
   Altura em voo = JP.y (absoluta); o updatePlayer (js/22) usa JP.y no lugar do chão e chama jpMove no lugar da caminhada.

   ARMA DE PORTAIS (GUN.w 'portal', munição infinita) — 1º disparo abre o portal A (magenta), o 2º o B (ciano), depois alterna.
   Na parede, o portal fica colado nela; no chão/no ar, fica em pé virado para quem atirou. Tudo que entra em um sai pelo outro:
   jogador (a pé, de jetpack ou de carro), pedestres, carros do trânsito e os tiros (rayHit embrulhado aqui).
   Escondida no laboratório, B2, sala da fenda (precisa do cartão), em cima do console.
   Cheats: HIGHFLYER (jetpack) e RIFTMAKER (arma de portais), em js/40. */

/* ---------------- modelos (peças do weaponModel, materiais compartilhados WMOD = MeshStandard sem map → PBR genérico + grão) ---------------- */
function gadMats(){const M=wpnMats();if(!M.gadMag){const S=o=>{const m=new THREE.MeshStandardMaterial(o);m.userData.cached=true;return m};
  M.gadMag=S({color:0x5a1050,metalness:.4,roughness:.1,emissive:0xff3ad8,emissiveIntensity:.9});
  M.gadCya=S({color:0x10404a,metalness:.4,roughness:.1,emissive:0x2ee8ff,emissiveIntensity:.9});
  M.gadJet=S({color:0x3a2010,metalness:.4,roughness:.3,emissive:0xff8a2a,emissiveIntensity:.7});
  M.gadWhite=S({color:0xd8dce2,metalness:.25,roughness:.38})}return M}
wpnParts=(f=>function(kind){
 if(kind==='jetpack'){gadMats();
  /* x = lados, y = altura (0 = cintura), −z = para trás. Dois cilindros nas costas (como o tanque do lança-chamas) e duas turbinas nos ombros */
  return [['poly',wpnBox(.36,.56,.05),0,.3,-.15],
   ...[-1,1].map(s=>['chrome',wpnCyl(.1,.1,.46,14),s*.11,.3,-.27]),
   ...[-1,1].map(s=>['steel',new THREE.SphereGeometry(.1,12,6,0,Math.PI*2,0,Math.PI/2),s*.11,.53,-.27]),
   ...[-1,1].map(s=>['steel',new THREE.SphereGeometry(.1,12,6,0,Math.PI*2,Math.PI/2,Math.PI/2),s*.11,.07,-.27]),
   ...[.16,.44].map(y=>['edge',wpnCyl(.215,.215,.03,16,1),0,y,-.27,0,0,0,1,1,.6]),
   ...[-1,1].map(s=>['red',wpnCyl(.102,.102,.06,14),s*.11,.36,-.27]),
   /* turbinas nos ombros: corpo, faixa vermelha, entrada de ar em cima, bocal que abre para baixo, brilho dentro do bocal */
   ...[-1,1].map(s=>['gadWhite',wpnCyl(.09,.09,.3,16),s*.29,.6,-.2]),
   ...[-1,1].map(s=>['red',wpnCyl(.093,.093,.05,16),s*.29,.64,-.2]),
   ...[-1,1].map(s=>['edge',wpnCyl(.1,.09,.05,16),s*.29,.77,-.2]),
   ...[-1,1].map(s=>['poly',wpnCyl(.06,.06,.01,12),s*.29,.796,-.2]),
   ...[-1,1].map(s=>['steel',wpnCyl(.07,.1,.13,16),s*.29,.39,-.2]),
   ...[-1,1].map(s=>['gadJet',wpnCyl(.075,.075,.01,12),s*.29,.32,-.2]),
   ...[-1,1].map(s=>['steel',wpnBox(.16,.06,.08),s*.2,.62,-.19]),
   ...[-1,1].map(s=>['hose',new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s*.11,.56,-.3),new THREE.Vector3(s*.2,.66,-.3),new THREE.Vector3(s*.29,.6,-.28)]),8,.02,5,false)]),
   /* alças e cinto */
   ...[-1,1].map(s=>['poly',wpnBox(.05,.04,.33),s*.11,.56,0]),...[-1,1].map(s=>['poly',wpnBox(.05,.42,.025),s*.11,.33,.15]),['poly',wpnBox(.34,.05,.32),0,.04,0,0,0,0,1,1,.95],
   ['brass',wpnBox(.08,.06,.03),0,.05,.165],['gadJet',wpnBox(.05,.02,.01),0,.42,-.125]]}
 if(kind==='portal'){gadMats();
  /* arma de portais: cano para +x, cabo para baixo. Corpo branco, anéis de latão, tubo magenta em cima, emissor ciano com 3 garras */
  const cl=[0,1,2].map(i=>i*Math.PI*2/3+.5);
  return [['gadWhite',wpnBox(.56,.17,.15),0,.04,0],['poly',wpnBox(.5,.05,.16),.02,-.06,0],
   ['gadMag',wpnCyl(.042,.042,.46,10),-.02,.17,0,0,0,-WHX],...[-.2,.16].map(x=>['steel',wpnBox(.04,.07,.06),x,.15,0]),
   ...[-.14,-.04,.06].map(x=>['brass',wpnCyl(.1,.1,.035,14),x,.04,0,0,0,-WHX]),
   ['edge',wpnCyl(.11,.09,.08,16),.3,.04,0,0,0,-WHX],['gadCya',wpnCyl(.072,.072,.02,14),.345,.04,0,0,0,-WHX],
   ...cl.map(a=>['chrome',wpnBox(.2,.03,.03),.42,.04+Math.cos(a)*.085,Math.sin(a)*.085,a,0,0]),
   ['poly',wpnEx([[-.24,-.06],[-.06,-.06],[-.11,-.42],[-.15,-.46],[-.27,-.45],[-.29,-.4]],.12,.02)],
   ['steel',wpnEx([[-.06,-.06],[.08,-.06],[.07,-.1],[.04,-.18],[-.06,-.18]],.06,.008,[[[-.04,-.08],[.05,-.08],[.03,-.16],[-.04,-.16]]])],['steel',wpnBox(.025,.08,.03),.0,-.12,0,0,0,.3],
   ['gadMag',wpnBox(.06,.02,.155),-.25,.02,0]]}
 return f.apply(this,arguments)})(wpnParts);
WPN.portal={name:'ARMA DE PORTAIS',cd:.32,dmg:0,spread:0,key:'0'};
WICON.portal='<path d="M2 9h13v5H9v2H7l-1 5H3l1-5H2z M15 8l3-2 1 2-2 2z M15 15l3 2 1-2-2-2z"/><circle cx="21" cy="11.5" r="2.5"/>';
WICON.jetpack='<path d="M8 3h8v14H8z M3 6h4v9H3z M17 6h4v9h-4z M3 16l2 5 2-5z M17 16l2 5 2-5z"/>';
FP_GUN_SVG.portal='<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path class="fl" fill="#2ee8ff" d="M6 0h4v1h1v1H5V1h1z"/><path fill="#8a8e98" d="M5 1h1v3H5z M10 1h1v3h-1z"/><path fill="#2ee8ff" d="M7 2h2v2H7z"/><path fill="#d8dce2" d="M5 4h6v7H5z"/><path fill="#ff3ad8" d="M7 4h2v6H7z"/><path fill="#b8913e" d="M5 6h6v1H5z M5 8h6v1H5z"/><path fill="#303238" d="M6 11h4v5H6z"/><path fill="'+FP_SK+'" d="M4 10h2v6H4z M10 11h2v4h-2z M5 14h6v2H5z"/><path fill="'+FP_SKD+'" d="M4 15h1v1H4z M10 14h2v1h-2z"/></svg>';
WEAPON_WHEEL_GROUPS[WEAPON_WHEEL_GROUPS.length-1].push('portal');

/* ---------------- JETPACK ---------------- */
const JP={own:false,ride:false,item:null,y:0,vy:0,air:false,thrust:0,near:null,g:null,lx:1e9,lz:1e9,zapT:0,taught:false,snd:null,lab:null,v1:new THREE.Vector3()};
const JP_LAB={x:5.5,z:4.4}; /* sala 204 (SE do B2): entre as duas bobinas (x 3,2 e 7,8; z 4,4), logo depois do portão da grade */
function jpSpace(){return{seed:S.seed,style:S.style,inside:PL.inside||false}}
function jpSame(o){return !!o&&o.seed===S.seed&&o.style===S.style&&(o.inside||false)===(PL.inside||false)}
function jpModel(){const g=weaponModel('jetpack');g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.layers.set(1)}});g.position.set(0,-9999,0);g.userData.jetpack=true;return g}
function jpDispose(g){if(g&&g.parent)g.parent.remove(g)} /* geometria e material compartilhados: só tira da cena */
/* altura do topo de um colisor (cache próprio em b.jpTop; não mexe no b.top usado por outros sistemas) */
const _jpR=new THREE.Raycaster(),_jpO=new THREE.Vector3(),_jpD=new THREE.Vector3(0,-1,0);
function jpTop(b){if(PL.inside)return 2.4;if(b.kind==='bld')return b.top??roofTop(b);if(b.top!=null)return b.top;if(b.jpTop!=null)return b.jpTop;
 if(b.kind==='bin')return b.bin?.height??.9;let best=null;try{const k=chunkOf((b.x0+b.x1)/2,(b.z0+b.z1)/2),ch=city.chunks.get(k[0]+','+k[1]);
  if(ch)for(const[u,v] of [[.5,.5],[.25,.25],[.75,.75]]){_jpO.set(b.x0+(b.x1-b.x0)*u,400,b.z0+(b.z1-b.z0)*v);_jpR.set(_jpO,_jpD);_jpR.far=420;const h=_jpR.intersectObject(ch.group,true).find(q=>q.object.isMesh&&q.object.visible);if(h)best=best===null?h.point.y:Math.max(best,h.point.y)}}catch(e){}
 b.jpTop=best===null?(b.low??2.4):Math.max(b.low||0,Math.min(best,120));return b.jpTop}
/* chão sem telhados: terreno; na água o jetpack não deixa afundar (paira a 0,9 m) */
function jpGround(x,z){if(PL.inside)return groundY(x,z);if(inWater(x,z)&&!shipAt(x,z))return Math.max(groundY(x,z),waterLevel(x,z)+.9);return groundY(x,z)}
function jpFloor(x,z,y){let f=jpGround(x,z);if(PL.inside)return f;for(const b of query(x,z,.5)){if(b.dead||x<=b.x0||x>=b.x1||z<=b.z0||z>=b.z1)continue;const t=jpTop(b);if(t<=y+.35&&t>f)f=t}return f}
function jpCol(o,r,y){for(const b of query(o.x,o.z,r+1)){if(b.dead)continue;if(y>=jpTop(b)-.05)continue;if(b.lhBase&&typeof LH!=='undefined'&&LH.up)continue;
  const cx=clamp(o.x,b.x0,b.x1),cz=clamp(o.z,b.z0,b.z1),dx=o.x-cx,dz=o.z-cz,d=Math.hypot(dx,dz);if(d>=r)continue;
  if(d>1e-5){o.x=cx+dx/d*r;o.z=cz+dz/d*r;const vn=o.vx*dx/d+o.vz*dz/d;if(vn<0){o.vx-=vn*dx/d;o.vz-=vn*dz/d}}
  else{const d0=o.x-b.x0,d1=b.x1-o.x,d2=o.z-b.z0,d3=b.z1-o.z,m=Math.min(d0,d1,d2,d3);if(m===d0)o.x=b.x0-r;else if(m===d1)o.x=b.x1+r;else if(m===d2)o.z=b.z0-r;else o.z=b.z1+r}}}
function jpHold(){return skHold()}
function jpBoost(){return !!(keys.ShiftLeft||keys.ShiftRight||(PAD.on&&PAD.run)||(TOUCH.on&&TOUCH.run))}
/* chamado pelo updatePlayer no lugar da caminhada */
function jpMove(dt){
 if(Math.abs(PL.x-JP.lx)>20||Math.abs(PL.z-JP.lz)>20){JP.y=jpGround(PL.x,PL.z);JP.vy=0} /* teleporte, porta de interior, troca de mundo: pousa no chão do lugar novo */
 let mx=0,mz=0;
 if(camMode==='top'){const sx=clamp(((keys.KeyD||keys.ArrowRight)?1:0)-((keys.KeyA||keys.ArrowLeft)?1:0)+PAD.lx,-1,1),sy=clamp(((keys.KeyW||keys.ArrowUp)?1:0)-((keys.KeyS||keys.ArrowDown)?1:0)-PAD.ly,-1,1),y=VIEW.orbit?ORB.yaw:0;mx=Math.cos(y)*sx-Math.sin(y)*sy;mz=-Math.sin(y)*sx-Math.cos(y)*sy}
 else{const f=clamp(((keys.KeyW||keys.ArrowUp)?1:0)-((keys.KeyS||keys.ArrowDown)?1:0)-PAD.ly,-1,1),s=clamp((keys.KeyD?1:0)-(keys.KeyA?1:0)+PAD.lx,-1,1);
  if(keys.ArrowLeft)PL.yaw+=dt*2.2;if(keys.ArrowRight)PL.yaw-=dt*2.2;const fx=-Math.sin(PL.yaw),fz=-Math.cos(PL.yaw),rx=Math.cos(PL.yaw),rz=-Math.sin(PL.yaw);mx=fx*f+rx*s;mz=fz*f+rz*s}
 const l=Math.min(1,Math.hypot(mx,mz)),up=jpHold(),boost=jpBoost();
 let fl=jpFloor(PL.x,PL.z,JP.y);const air=JP.y-fl>.08;
 const spd=air?(boost?17:10):(boost?7.8:4.3),k=Math.min(1,dt*(air?2.6:12)),tx=l?mx/Math.hypot(mx,mz)*spd*l:0,tz=l?mz/Math.hypot(mx,mz)*spd*l:0;
 PL.vx+=(tx-PL.vx)*k;PL.vz+=(tz-PL.vz)*k;
 if(up)JP.vy+=(7.5-JP.vy)*Math.min(1,dt*3.2);else JP.vy+=((air?-3.4:0)-JP.vy)*Math.min(1,dt*2.4);
 JP.y=Math.min(JP.y+JP.vy*dt,420);
 const bx=PL.x,bz=PL.z;PL.x+=PL.vx*dt;PL.z+=PL.vz*dt;jpCol(PL,.4,JP.y);if(!air&&!PL.inside)try{shipPlayerVsContainers(PL,.38)}catch(e){}
 fl=jpFloor(PL.x,PL.z,JP.y);if(JP.y<fl){JP.y=fl;if(JP.vy<0){if(JP.vy<-6)thud(2);JP.vy=0}}
 JP.air=JP.y-fl>.08;JP.thrust=up?1:0;
 if(l>.05){plFace(mx/Math.hypot(mx,mz),mz/Math.hypot(mx,mz));PL.anim+=JP.air?0:dt*(spd>5?11:7)}else PL.anim=0;
 if(JP.air){PL.anim=0}
 JP.lx=PL.x;JP.lz=PL.z;
 if(!JP.taught){JP.taught=true;const tc=!!TOUCH.on;toast('JETPACK<br><small style="font-size:11px;color:#fff">'+translatePlain(tc?'SEGURE ↑ PARA SUBIR · SOLTE PARA DESCER · F TIRA':(PAD.on?'SEGURE ✕ PARA SUBIR · SOLTE PARA DESCER':'SEGURE ESPAÇO PARA SUBIR · SOLTE PARA DESCER · SHIFT TURBO · F TIRA'))+'</small>')}}
/* o jetpack que está largado perto dos pés */
function jpNear(){const it=JP.item;if(!it||JP.ride||PL.car||PL.dead||PL.heli||PL.down>0||(typeof SKATE!=='undefined'&&SKATE.ride)||TVM.on||PL.taxi)return null;
 if(!jpSame(it))return null;if(Math.hypot(it.x-PL.x,it.z-PL.z)>1.6||Math.abs((PL.gy||0)-it.y)>1.3)return null;return it}
function jpPlaceItem(x,y,z,a,sp){if(JP.item)jpDispose(JP.item.g);const g=jpModel();const it={x,y,z,a,...(sp||jpSpace()),g,zap:false};g.position.set(x,y,z);g.rotation.set(0,a,0);g.scale.setScalar(1.25);scene.add(g);JP.item=it;return it}
function jpMount(it){if(!it)return false;if(PARA.active&&PARA.active.roof){try{paraTargetClear()}catch(e){}PARA.active=null}
 jpDispose(it.g);JP.item=null;JP.own=true;JP.ride=true;JP.y=Math.max(PL.gy||0,it.y);JP.vy=0;JP.lx=PL.x;JP.lz=PL.z;PL.jy=0;PL.jv=0;
 if(!JP.g)JP.g=jpModel();if(JP.g.parent!==scene)scene.add(JP.g);try{clang(.25);thud(1.2)}catch(e){}
 if(it.zap)toast('<span style="color:#ffb04a">JETPACK</span><br><small style="font-size:11px;color:#fff">'+translatePlain('É SEU. F TIRA E DEIXA NO CHÃO')+'</small>');return true}
function jpUnwear(){JP.ride=false;JP.air=false;JP.thrust=0;JP.vy=0;if(JP.g)JP.g.visible=false;jpSndSet(0)}
/* F com o jetpack: só tira pousado (no chão ou num telhado de prédio) */
function jpDismount(){const fl=jpFloor(PL.x,PL.z,JP.y);if(JP.y-fl>.45){toast(translatePlain('POUSE PARA TIRAR O JETPACK'));return}
 if(!PL.inside&&inWater(PL.x,PL.z)&&!shipAt(PL.x,PL.z)){toast(translatePlain('NÃO DÁ PRA TIRAR O JETPACK NA ÁGUA'));return}
 const gr=jpGround(PL.x,PL.z);let roof=null;if(!PL.inside&&fl-gr>.8){roof=bldAt(PL.x,PL.z);if(!roof){toast(translatePlain('POUSE NO CHÃO OU NUM TERRAÇO'));return}}
 const f=PL.face||[1,0],x=PL.x-f[0]*.55,z=PL.z-f[1]*.55;jpUnwear();jpPlaceItem(x,fl,z,Math.atan2(f[0],f[1]));
 if(roof)standOnRoof(roof);else{PL.gy=fl;PL.vx=PL.vz=0}try{clang(.15)}catch(e){}}
/* tirado sem querer (atropelado, explosão, entrou num carro, morreu): fica no chão onde estava; morto = volta pra garagem */
function jpDrop(home){jpUnwear();if(home&&city.safe&&city.safe.slots&&city.safe.slots[0]&&!city.haze){const q=city.safe.slots[0],ca=Math.cos(q.a),sa=Math.sin(q.a),x=q.x+ca*2.85-sa*1.7,z=q.z+sa*2.85+ca*1.7;jpPlaceItem(x,groundY(x,z),z,q.a,{seed:S.seed,style:S.style,inside:false});return}
 const o={x:PL.x,z:PL.z,vx:0,vz:0};if(!PL.inside)circleVsWorld(o,.35);let y=PL.inside?groundY(o.x,o.z):jpFloor(o.x,o.z,(PL.gy||0)+.5);
 if(!PL.inside&&inWater(o.x,o.z)&&!shipAt(o.x,o.z)&&city.safe&&!city.haze){jpDrop(true);return}
 jpPlaceItem(o.x,y,o.z,Math.atan2((PL.face||[1,0])[0],(PL.face||[1,0])[1]))}
/* jetpack nas costas: mesmo encaixe do tanque do lança-chamas (c3PackTick) */
function jpWornPlace(){const g=JP.g;if(!g)return;const show=JP.ride&&!PL.car&&!PL.heli&&!PL.dead&&PL.sp&&PL.sp.visible&&running&&!(camMode==='fps'&&!VIEW.tp&&!(typeof c3Fp==='function'&&c3Fp()));
 if(!show){if(g.visible)g.visible=false;return}if(g.parent!==scene)scene.add(g);g.visible=true;
 const st=PL.sp.userData&&PL.sp.userData.c3,k=camMode==='top'&&!VIEW.orbit?1.5:1,f=PL.face||[1,0],a=st&&C3_ON()?(st.ang||0):Math.atan2(f[0],f[1]);
 g.position.set(PL.x,PL.gy+(PL.jy||0)+.86*k,PL.z);g.rotation.set(JP.air?.18*Math.min(1,Math.hypot(PL.vx,PL.vz)/10):0,a,0,'YXZ');g.scale.setScalar(k)}
/* som do jato: ruído (o mesmo buffer do helicóptero) passando por um passa-banda */
function jpSndSet(v){if(!AC||!AC._noise){return}if(!JP.snd){if(v<=0)return;try{const src=AC.createBufferSource();src.buffer=AC._noise;src.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=520;f.Q.value=.7;const g=AC.createGain();g.gain.value=0;src.connect(f);f.connect(g);g.connect(master);src.start();JP.snd={src,f,g}}catch(e){return}}
 const t=AC.currentTime;JP.snd.g.gain.setTargetAtTime(v*.22,t,.08);JP.snd.f.frequency.setTargetAtTime(380+v*520,t,.1)}
function jpTick(dt){
 /* jetpack escondido no laboratório (até ser pego a 1ª vez) */
 if(!JP.own&&!JP.ride&&city.haze&&PL.inside==='lab'&&LAB.grp&&!JP.item){const F=LAB.F.find(F=>F.f===2),r=F&&F.rooms&&F.rooms.SE;if(r){const it=jpPlaceItem(r.x0+JP_LAB.x,0,r.z0+JP_LAB.z,Math.PI,{seed:S.seed,style:S.style,inside:'lab'});it.zap=true}}
 const it=JP.item;if(it){const on=jpSame(it);if(it.g.visible!==on)it.g.visible=on;if(on&&!it.g.parent)scene.add(it.g);
  /* choque: o jetpack está ligado às bobinas — faíscas em volta e 20 de vida por segundo para quem chega perto */
  if(on&&it.zap){if(Math.random()<dt*14){const a=Math.random()*6.283;emit(it.x+Math.cos(a)*.5,.6+Math.random()*1.2,it.z+Math.sin(a)*.5,(Math.random()-.5)*3,1+Math.random()*2,(Math.random()-.5)*3,.25,.12,.03,0xbfe8ff,true,1)}
   if(!PL.dead&&Math.hypot(PL.x-it.x,PL.z-it.z)<1.6){PL.hp-=20*dt;if(simT-JP.zapT>2){JP.zapT=simT;think(PL,'AI! Choque!',1.4);try{shake=Math.max(shake,.25);rumble(.5,.5,160)}catch(e){}}if(PL.hp<=0)killPlayer()}}}
 JP.near=jpNear();
 if(JP.ride){
  if(PL.dead){jpDrop(true);return}
  if(PL.car||PL.heli||PL.taxi||TVM.on||PL.down>0||(typeof SKATE!=='undefined'&&SKATE.ride)||(PARA.active&&!PARA.active.roof)){jpDrop(false);return}
  /* chamas e som do jato */
  const g=JP.g,fl=JP.air||JP.thrust;jpSndSet(JP.thrust?1:JP.air?.45:0);
  if(g&&g.visible&&fl){const n=JP.thrust?2:1;for(const s of[-1,1])for(let i=0;i<n;i++){JP.v1.set(s*.29,.3,-.2);g.localToWorld(JP.v1);emit(JP.v1.x,JP.v1.y,JP.v1.z,(Math.random()-.5)*.6,-4-Math.random()*3*JP.thrust,(Math.random()-.5)*.6,.18+Math.random()*.1,.22*g.scale.x,.05,Math.random()<.5?0xffb040:0xff6a1a,true,1)}
   if(JP.thrust&&Math.random()<dt*10)emit(JP.v1.x,JP.v1.y-.3,JP.v1.z,(Math.random()-.5),-1.5,(Math.random()-.5),.9,.25,.9,0x8a8a8a,false,.35)}}
 else jpSndSet(0)}
function jpReset(){if(JP.item)jpDispose(JP.item.g);JP.item=null;JP.own=false;jpUnwear();JP.taught=false}
function jpSave(){if(!JP.own)return null;const it=JP.item;return{r:JP.ride?1:0,i:it?{x:+it.x.toFixed(2),y:+it.y.toFixed(2),z:+it.z.toFixed(2),a:+it.a.toFixed(2),seed:it.seed,style:it.style,inside:it.inside||false}:null}}
function jpLoad(d){if(JP.item){jpDispose(JP.item.g);JP.item=null}jpUnwear();JP.own=!!d;if(!d)return;
 if(d.r){JP.ride=true;JP.y=PL.gy||groundY(PL.x,PL.z);JP.vy=0;JP.lx=1e9;JP.lz=1e9;JP.taught=true;if(!JP.g)JP.g=jpModel();return}
 const i=d.i;if(i&&isFinite(i.x)&&isFinite(i.z)&&isFinite(i.y))jpPlaceItem(i.x,i.y,i.z,+i.a||0,{seed:i.seed,style:i.style,inside:i.inside||false});else jpDrop(true)}
/* cheat HIGHFLYER: veste na hora (no carro/helicóptero: deixa no chão do lado) */
function jpCheat(){if(JP.ride){toast(translatePlain('VOCÊ JÁ ESTÁ DE JETPACK'));return}JP.own=true;
 if(PL.car||PL.heli||PL.dead||PL.taxi){const c=PL.car||PL,x=c.x+1.8,z=c.z;jpPlaceItem(x,PL.inside?groundY(x,z):jpFloor(x,z,(PL.gy||0)+1),z,0);return}
 if(typeof SKATE!=='undefined'&&SKATE.ride)skDismount(false);const it=jpPlaceItem(PL.x,PL.gy||0,PL.z,0);jpMount(it)}

/* ---------------- ARMA DE PORTAIS ---------------- */
const PGUN={p:[null,null],next:0,g:[null,null],col:[0xff3ad8,0x2ee8ff],v:new THREE.Vector3(),depth:0};
const PG_W=1.2,PG_H=2.8;
/* visual (pré-montado no loading, nunca descartado): anel oval, dois discos de brilho girando (aditivos) e brilho no chão (visível de cima) */
function riftVisual(i){if(PGUN.g[i])return PGUN.g[i];const g=new THREE.Group(),c=PGUN.col[i];
 const ring=new THREE.Mesh(new THREE.TorusGeometry(1,.07,8,40),new THREE.MeshBasicMaterial({color:c}));ring.scale.set(PG_W,PG_H/2,1);ring.position.y=PG_H/2;g.add(ring);
 const dm=()=>new THREE.MeshBasicMaterial({map:glowTex,color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:1});
 const d1=new THREE.Mesh(new THREE.PlaneGeometry(2,2),dm());d1.scale.set(PG_W*1.15,PG_H*.58,1);d1.position.set(0,PG_H/2,.02);g.add(d1);
 const d2=new THREE.Mesh(new THREE.PlaneGeometry(2,2),dm());d2.scale.set(PG_W*.9,PG_H*.42,1);d2.position.set(0,PG_H/2,.04);g.add(d2);
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(2,2),dm());fl.rotation.x=-Math.PI/2;fl.scale.set(1.6,1.1,1);fl.position.set(0,.06,.7);g.add(fl);
 g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.frustumCulled=false;o.renderOrder=3;if(o.material)o.material.userData.cached=true}});
 ring.name='pgRing';d1.name='pgGlow1';d2.name='pgGlow2';fl.name='pgFloor';g.userData.parts={ring,d1,d2,fl};g.position.set(0,-9999,0);g.visible=false;PGUN.g[i]=g;return g}
function riftSame(p){return !!p&&p.seed===S.seed&&p.style===S.style&&(p.inside||false)===(PL.inside||false)}
function riftOn(){return riftSame(PGUN.p[0])&&riftSame(PGUN.p[1])}
/* disparo: parede = colado na face mais perto do ponto atingido; senão, em pé no chão virado para quem atirou */
function riftFire(o,d){GUN.ammo=999;if(GUN.inv.portal)GUN.inv.portal.ammo=999;
 PGUN.depth++;let h;try{h=rayHit(o,d,70,PL.car||null,null,false)}finally{PGUN.depth--}
 const pt=h.pt;let x=pt.x,z=pt.z,nx,nz,wall=false;
 if(h.wall){const b=h.wall,dd=[[Math.abs(x-b.x0),-1,0],[Math.abs(b.x1-x),1,0],[Math.abs(z-b.z0),0,-1],[Math.abs(b.z1-z),0,1]];
  /* face que dá para o lado de quem atirou (a mais perto do ponto atingido entre elas) */
  let best=null;for(const q of dd){const fr=q[1]*(o.x-x)+q[2]*(o.z-z)>0,sc=q[0]+(fr?0:50);if(!best||sc<best[0])best=[sc,q]}
  const q=best[1];nx=q[1];nz=q[2];if(nx){x=(nx<0?b.x0:b.x1)+nx*.07;z=clamp(z,b.z0+PG_W*.6,b.z1-PG_W*.6)}else{z=(nz<0?b.z0:b.z1)+nz*.07;x=clamp(x,b.x0+PG_W*.6,b.x1-PG_W*.6)}wall=true}
 else{let dx=o.x-x,dz=o.z-z;const l=Math.hypot(dx,dz);if(l<.3){dx=-d.x;dz=-d.z}const L=Math.hypot(dx,dz)||1;nx=dx/L;nz=dz/L}
 const y=PL.inside?groundY(x+nx*.8,z+nz*.8):Math.min(jpGround(x+nx*.8,z+nz*.8),jpGround(x,z)+.2);
 const i=PGUN.next;PGUN.next=1-i;PGUN.p[i]={x,z,y,nx,nz,wall,...jpSpace(),t:simT};
 const g=riftVisual(i);if(g.parent!==scene)scene.add(g);g.position.set(x,y,z);g.rotation.set(0,Math.atan2(nx,nz),0);g.visible=true;g.userData.born=simT;
 for(let k=0;k<18;k++)emit(x,y+Math.random()*PG_H,z,nx*2+(Math.random()-.5)*3,(Math.random()-.5)*2,nz*2+(Math.random()-.5)*3,.5,.18,.04,PGUN.col[i],true,1);
 /* rastro do disparo */
 const mz=new THREE.Vector3(PL.x+d.x*.8,(PL.gy||0)+1.15,PL.z+d.z*.8);try{tracer(camMode==='top'?mz:o,new THREE.Vector3(x,y+1.4,z))}catch(e){}
 try{clang(.3);thud(.6);rumble(.3,.4,90)}catch(e){}
 toast('<span style="color:#'+PGUN.col[i].toString(16).padStart(6,'0')+'">'+translatePlain(i?'PORTAL B':'PORTAL A')+'</span>')}
/* leva um ponto/direção da boca de A para a de B: gira pelo ângulo que transforma −nA em nB */
function riftRot(A,B){return Math.atan2(B.nz,B.nx)-Math.atan2(-A.nz,-A.nx)}
function riftMap(A,B,x,z){const r=riftRot(A,B),c=Math.cos(r),s=Math.sin(r),rx=x-A.x,rz=z-A.z;return{r,c,s,x:B.x+rx*c-rz*s,z:B.z+rx*s+rz*c}}
/* entidade dentro da boca de A? (parede: encostou; em pé: entrando pela frente) */
function riftIn(A,x,z,y,R,vx,vz){if(y<A.y-1.2||y>A.y+PG_H-.3)return false;const rx=x-A.x,rz=z-A.z,al=rx*A.nx+rz*A.nz,lat=-rx*A.nz+rz*A.nx;if(Math.abs(lat)>PG_W)return false;
 if(A.wall)return al<R+.3&&al>-1;return al<R+.15&&al>-.35&&(vx*A.nx+vz*A.nz)<-.3}
/* posição de saída: mesma posição lateral, à frente de B (fora da zona de entrada) */
function riftOut(A,B,x,z,R){const m=riftMap(A,B,x,z),lat=clamp(-(m.x-B.x)*B.nz+(m.z-B.z)*B.nx,-PG_W*.7,PG_W*.7),dist=R+.95;m.x=B.x-B.nz*lat+B.nx*dist;m.z=B.z+B.nx*lat+B.nz*dist;return m}
function riftVel(m,o,B,min){const vx=o.vx*m.c-o.vz*m.s,vz=o.vx*m.s+o.vz*m.c;o.vx=vx;o.vz=vz;const vn=vx*B.nx+vz*B.nz;if(vn<min){o.vx+=B.nx*(min-vn);o.vz+=B.nz*(min-vn)}}
function riftFx(P,i){for(let k=0;k<10;k++)emit(P.x+P.nx*.3,P.y+.4+Math.random()*2,P.z+P.nz*.3,P.nx*3+(Math.random()-.5)*2,(Math.random()-.5)*2,P.nz*3+(Math.random()-.5)*2,.45,.2,.04,PGUN.col[i],true,1)}
function riftPlayer(A,B,ia){const car=PL.car,o=car||PL,R=car?car.t.L/2:.4,y=car?(car.gy||0):(PL.gy||0);
 if(!riftIn(A,o.x,o.z,y,R,o.vx||0,o.vz||0))return false;
 const ox=o.x,oz=o.z,m=riftOut(A,B,o.x,o.z,R);
 if(car){if(car.mode==='rail')toPhys(car);car.x=m.x;car.z=m.z;car.a+=m.r;riftVel(m,car,B,4);car.sleep=false;try{syncCar(car,0)}catch(e){}PL.x=car.x;PL.z=car.z;car._riftT=simT+.7}
 else{PL.x=m.x;PL.z=m.z;riftVel(m,PL,B,1.5);const f=PL.face||[1,0];PL.face=[f[0]*m.c-f[1]*m.s,f[0]*m.s+f[1]*m.c];const fx=-Math.sin(PL.yaw),fz=-Math.cos(PL.yaw);PL.yaw=Math.atan2(-(fx*m.c-fz*m.s),-(fx*m.s+fz*m.c));
  if(JP.ride){JP.y=Math.max(jpGround(PL.x,PL.z),JP.y-A.y+B.y);JP.lx=PL.x;JP.lz=PL.z}else PL.gy=B.y}
 camT.x+=o.x-ox;camT.z+=o.z-oz;chasePos.x+=o.x-ox;chasePos.z+=o.z-oz;PL._riftT=simT+.7;riftFx(B,1-ia);try{clang(.2)}catch(e){}return true}
function riftTick(dt){for(let i=0;i<2;i++){const g=PGUN.g[i],P=PGUN.p[i];if(!g)continue;const on=riftSame(P);if(g.visible!==on)g.visible=on;if(!on)continue;
  const u=g.userData.parts,b=Math.min(1,(simT-(g.userData.born||0))*4);u.ring.scale.set(PG_W*b,PG_H/2*b,1);u.d1.rotation.z=simT*1.6;u.d2.rotation.z=-simT*2.3;u.d1.material.opacity=.75+.2*Math.sin(simT*5+i);u.fl.material.opacity=.55+.25*Math.sin(simT*3+i);
  if(Math.random()<dt*8){const a=Math.random()*6.283;emit(P.x-P.nz*Math.cos(a)*PG_W+P.nx*.1,P.y+PG_H/2+Math.sin(a)*PG_H/2,P.z+P.nx*Math.cos(a)*PG_W+P.nz*.1,P.nx*.8,.3,P.nz*.8,.5,.12,.02,PGUN.col[i],true,1)}}
 if(!riftOn())return;
 for(let i=0;i<2;i++){const A=PGUN.p[i],B=PGUN.p[1-i];
  if(!PL.dead&&!PL.heli&&!PL.taxi&&(PL._riftT||0)<simT&&riftPlayer(A,B,i))break;
  for(const q of peds){if(!q||q.net||q.fixed||q.state==='inside'||q.inCar||q.hidden||!q.sp||(q._riftT||0)>simT)continue;if(Math.abs(q.x-A.x)>3||Math.abs(q.z-A.z)>3)continue;
   if(!riftIn(A,q.x,q.z,q.gy||0,.35,q.vx||0,q.vz||0))continue;const m=riftOut(A,B,q.x,q.z,.35);q.x=m.x;q.z=m.z;riftVel(m,q,B,1);q.gy=B.y;q._riftT=simT+.8;
   if(q.tx!==undefined){q.tx=q.x+B.nx*4;q.tz=q.z+B.nz*4}riftFx(B,1-i)}
  if(PL.inside)continue;
  for(const c of carsNearTmp(A.x,A.z,7)){if(!c||c===PL.car||c.net||!c.alive||c.t.boat||c.display||(c._riftT||0)>simT)continue;if(Math.hypot(c.vx,c.vz)<.8)continue;
   if(!riftIn(A,c.x,c.z,c.gy||0,c.t.L/2,c.vx,c.vz))continue;if(c.mode==='rail')toPhys(c);const m=riftOut(A,B,c.x,c.z,c.t.L/2);c.x=m.x;c.z=m.z;c.a+=m.r;riftVel(m,c,B,4);c.sleep=false;c._riftT=simT+.8;try{syncCar(c,0)}catch(e){}riftFx(B,1-i)}}}
/* tiros atravessam: o raio que cruza a boca de um portal continua saindo do outro (todos os rayHit: jogador, polícia, gangues) */
function riftCross(o,d,lim){if(!riftOn())return null;let best=null;
 for(let i=0;i<2;i++){const A=PGUN.p[i],dn=d.x*A.nx+d.z*A.nz;if(dn>=-1e-4)continue;const t=((A.x-o.x)*A.nx+(A.z-o.z)*A.nz)/dn;if(t<=.05||t>=lim||(best&&t>=best.t))continue;
  const hx=o.x+d.x*t,hy=o.y+d.y*t,hz=o.z+d.z*t,lat=-(hx-A.x)*A.nz+(hz-A.z)*A.nx;if(Math.abs(lat)>PG_W||hy<A.y-.05||hy>A.y+PG_H)continue;best={t,i,hx,hy,hz}}
 if(!best)return null;const A=PGUN.p[best.i],B=PGUN.p[1-best.i],m=riftMap(A,B,best.hx,best.hz);
 const no=new THREE.Vector3(m.x+B.nx*.12,best.hy-A.y+B.y,m.z+B.nz*.12),nd=new THREE.Vector3(d.x*m.c-d.z*m.s,d.y,d.x*m.s+d.z*m.c);return{t:best.t,o:no,d:nd}}
rayHit=(f=>function(o,d,maxD){const h=f.apply(this,arguments);if(PGUN.depth>0||!PGUN.p[0]||!PGUN.p[1])return h;
 let x;try{x=riftCross(o,d,h&&h.pt?o.distanceTo(h.pt):maxD)}catch(e){x=null}if(!x)return h;
 const a=[...arguments];a[0]=x.o;a[1]=x.d;a[2]=Math.max(1,maxD-x.t);PGUN.depth++;try{return f.apply(this,a)}finally{PGUN.depth--}})(rayHit);
/* cheat RIFTMAKER */
function riftCheat(){gunGive('portal',999);gunSelect('portal',true)}
function riftReset(){PGUN.p[0]=PGUN.p[1]=null;PGUN.next=0;for(const g of PGUN.g)if(g)g.visible=false}

/* ---------------- laboratório: arma de portais na sala da fenda (B2, console oeste) ---------------- */
function gadLabTick(dt){if(PL.inside!=='lab'||!LAB.grp)return;
 if(!JP.lab||JP.lab.grp!==LAB.grp){const F=LAB.F.find(F=>F.f===2),r=F&&F.rooms&&F.rooms.S;if(!r)return;
  const g=weaponModel('portal');g.traverse(o=>{if(o.isMesh)o.castShadow=false});g.scale.setScalar(.75);g.position.set(r.x0+.58,1.0,r.z0+3.6);g.rotation.set(-Math.PI/2,.9,0);LAB.grp.add(g);
  JP.lab={grp:LAB.grp,g,x:r.x0+.58,z:r.z0+3.6,f:2}}
 const L=JP.lab,F=labFloorAt();L.g.visible=!GUN.inv.portal;if(!L.g.visible)return;
 if(Math.random()<dt*4)emit(L.x+(Math.random()-.5)*.4,1.1,L.z+(Math.random()-.5)*.4,0,.5,0,.6,.1,.02,Math.random()<.5?0xff3ad8:0x2ee8ff,true,1);
 if(F&&F.f===L.f&&!PL.dead&&Math.hypot(PL.x-L.x,PL.z-L.z)<1.2){gunGive('portal',999);gunSelect('portal',true);L.g.visible=false;try{clang(.5)}catch(e){}
  toast('<span style="color:#ff3ad8">'+translatePlain('ARMA DE PORTAIS')+'</span><br><small style="font-size:11px;color:#fff">'+translatePlain('1º TIRO: PORTAL A · 2º TIRO: PORTAL B')+'</small>')}}

/* ---------------- pré-carga (js/56 chama): modelos e portais compilados no loading (mundo e palcos) ---------------- */
function gadPreMeshes(){if(gadPreMeshes.list)return gadPreMeshes.list;const L=[];for(const k of['jetpack','portal']){const g=weaponModel(k);g.position.set(0,-9999,0);L.push(g)}
 for(let i=0;i<2;i++){const g=riftVisual(i);const c=g.clone();c.visible=true;c.position.set(0,-9999,0);c.traverse(o=>{o.frustumCulled=false;o.visible=true});L.push(c)}
 return gadPreMeshes.list=L}

/* ---------------- ganchos ---------------- */
enterExit=(f=>function(){{
  if(JP.ride&&!PL.car&&!PL.dead&&!menuOpen&&!(PL.inside&&(CTX.shop||CTX.mall||CTX.club))){jpDismount();return}
  if(!JP.ride&&!PL.car&&!menuOpen){const it=jpNear();if(it){jpMount(it);return}}}
 return f.apply(this,arguments)})(enterExit);
updatePlayer=(f=>function(dt){const r=f.apply(this,arguments);try{jpWornPlace()}catch(e){if(!jpWornPlace.err){jpWornPlace.err=1;console.error('[jetpack]',e)}}return r})(updatePlayer);
weaponTick=(f=>function(dt){const r=f.apply(this,arguments);try{jpTick(dt||0);riftTick(dt||0);gadLabTick(dt||0)}catch(e){if(!jpTick.err){jpTick.err=1;console.error('[gadgets]',e)}}return r})(weaponTick);
plJump=(f=>function(){if(JP.ride)return;return f.apply(this,arguments)})(plJump);
generateCity=(f=>function(){try{jpReset();riftReset()}catch(e){}return f.apply(this,arguments)})(generateCity);
buildSave=(f=>function(){const d=f.apply(this,arguments);try{if(d)d.jp=jpSave()}catch(e){}return d})(buildSave);
applySave=(f=>function(d){const r=f.apply(this,arguments);try{jpLoad(d&&d.jp)}catch(e){console.error(e)}return r})(applySave);
