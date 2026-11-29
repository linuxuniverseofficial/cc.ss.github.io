'use strict';
/* Coastal Chaos · js/58-carros-proprios.js — Carros do Nathan e da Claire, apreensão no pátio da delegacia (v4 r79).
   Script clássico (não é módulo): todos os js/NN-*.js dividem o mesmo escopo global e entram na ordem do index.html.
   - Vaga 1 da garagem = carro do Nathan (o antigo "conversível permanente", SAFE.conv/SAFE.convCar; antes da missão 1 acabar, SAFE.stored[0]/cars[0]).
     Vaga 2 = carro da Claire (SAFE.stored[1]/cars[1]). Comprar na concessionária troca o carro de quem está jogando (dealBuy → ownBuy).
     O tuning vai junto porque o registro é o carRec (tk), atualizado enquanto o dono dirige.
   - Mapa: ícone do carro com letra N/C (ownMapIcons). Trocar de personagem com o carro dele longe (>150 m) traz o carro para a calçada perto.
   - Apreensão: carro próprio largado (parado, sem ninguém, jogador a >40 m ou em outro veículo) dentro da área de busca (vermelha ou a do crime em
     andamento) por 20 s vai para o pátio cercado nos fundos da delegacia (city.polYard), só quando ninguém está vendo. Entrar no pátio com carro
     apreendido = 2 estrelas na hora. Sair do pátio dirigindo o carro = recuperado. Ou comprar outro. */
const OWN={imp:[false,false],gift:false,t:0,lastChar:-1,leftT:[0,0],yardHot:false,crimeCells:null,crimeKey:''};
const OWN_COL=['#1e3a8a','#c2185b'],OWN_L=['N','C']; /* v5 r25: letra na cor da setinha de cada um (azul-marinho / rosa escuro) */
function ownName(i){return i?'CLAIRE':'NATHAN'}
function ownRec(i){return i===0?(SAFE.conv||(SAFE.stored&&SAFE.stored[0])||null):((SAFE.stored&&SAFE.stored[1])||null)}
function ownCar(i){const c=i===0?(SAFE.conv?SAFE.convCar:(SAFE.cars&&SAFE.cars[0])):(SAFE.cars&&SAFE.cars[1]);return c&&c.alive&&!c.exploded&&vehicles.includes(c)?c:null}
function ownSetCar(i,c){if(i===0&&SAFE.conv)SAFE.convCar=c;else{if(!SAFE.cars)SAFE.cars=[null,null];SAFE.cars[i]=c}}
function ownIdxOf(c){if(!c)return -1;if(c===SAFE.convCar)return 0;const k=(SAFE.cars||[]).indexOf(c);return k}
function ownSave(){return{imp:OWN.imp.map(b=>b?1:0),g:OWN.gift?1:0}}
function ownLoad(o){OWN.imp=[!!(o&&o.imp&&o.imp[0]),!!(o&&o.imp&&o.imp[1])];OWN.gift=!!(o&&o.g);OWN.lastChar=-1;OWN.yardHot=false;for(let i=0;i<2;i++)if(OWN.imp[i]&&!ownRec(i))OWN.imp[i]=false}
function ownReset(){OWN.imp=[false,false];OWN.gift=false;OWN.lastChar=-1;OWN.yardHot=false}
/* ---- pátio da delegacia: vaga 0 (Nathan) no meio, vaga 1 (Claire) junto à abertura; os dois de frente para a saída (lado u0) ---- */
function ownYardSlot(i){const Y=city.polYard;if(!Y)return null;const u=i===0?Y.hu*.5:-Y.hu+3.4,v=-1.5;return{x:Y.x+Y.ux*u+Y.vx*v,z:Y.z+Y.uz*u+Y.vz*v,a:Math.atan2(-Y.uz,-Y.ux)}}
function ownInYard(x,z,m){const Y=city.polYard;if(!Y)return false;const dx=x-Y.x,dz=z-Y.z,u=dx*Y.ux+dz*Y.uz,v=dx*Y.vx+dz*Y.vz;return Math.abs(u)<Y.hu+(m||0)&&Math.abs(v)<Y.hv+(m||0)}
function ownSpawnFrom(R,x,z,a){const c=makeVehicle(R.type,x,z,a,R.color);c.hasNitro=!!R.nitro;c.turbo=!!R.turbo;if(R.neon){c.neon=true;c.neonCol=R.neon}if(R.tk)try{tkSet(c,R.tk)}catch(e){}if(R.plate)c.plate=normPlate(R.plate)||c.plate;c.special=!!R.special;c.legal=!!R.legal;c.owned=true;c.keep=true;c.hand=true;c.sleep=true;c.grime=+R.grime||0;try{dirtApply(c)}catch(e){}return c}
function ownUnseen(x,z){const f=PL.car||PL,d=Math.hypot(f.x-x,f.z-z);if(d>70)return true;if(d<20)return false;const v=NR_V3.set(x,1,z).project(camera);return v.z>1||Math.abs(v.x)>1.15||Math.abs(v.y)>1.15}
function ownStoryBusy(){try{return !!(PROLOGUE.active||(typeof CAMP!=='undefined'&&CAMP.id)||STORYINTRO.active||STORYFAIL.active)}catch(e){return false}}
/* área de busca que vale para a apreensão: as vermelhas (WZ.list) e a do crime em andamento (recortada do mesmo jeito) */
function ownInSearch(x,z){for(const zn of WZ.list)if(wzIn(zn,x,z))return true;const cr=POL.wanted&&WZ.crime;if(!cr)return false;const k=Math.round(cr.x)+','+Math.round(cr.z)+','+S.seed;if(OWN.crimeKey!==k){OWN.crimeKey=k;OWN.crimeCells=wzCells(cr.x,cr.z)}return wzIn({cells:OWN.crimeCells},x,z)}
function ownImpound(i,c){OWN.imp[i]=true;OWN.leftT[i]=0;if(c){if(PL.lastCar===c)PL.lastCar=null;removeVehicle(c)}ownSetCar(i,null);
 const mine=i===CHAR.cur;toast('<span style="color:#ff4a4a">'+translatePlain(mine?'SEU CARRO FOI APREENDIDO':i?'O CARRO DA CLAIRE FOI APREENDIDO':'O CARRO DO NATHAN FOI APREENDIDO')+'</span><br><small style="font-size:11px;color:#fff">'+translatePlain('pátio da delegacia')+'</small>');try{saveGame(true)}catch(e){}}
function ownTick(dt){if(!played||ONLINE.on||!city.safe||PL.dead)return;OWN.t-=dt;if(OWN.t>0)return;const step=.5;OWN.t=step;const pc=PL.car||PL;
 /* carro inicial da Claire quando ela fica livre (uma vez só; se for destruído, compra outro) */
 if(!OWN.gift&&claireFree()&&storyOK('safe')){OWN.gift=true;if(!Array.isArray(SAFE.stored))SAFE.stored=[SAFE.stored||null,null];if(!SAFE.stored[1])SAFE.stored[1]={type:'hatch',color:'#e0559a',nitro:false,special:false,legal:true,turbo:false,neon:null,plate:randomPlate(),grime:0,t:Date.now()}}
 /* troca de personagem: o carro dele vem para perto se estiver longe */
 if(OWN.lastChar!==CHAR.cur){const first=OWN.lastChar<0;OWN.lastChar=CHAR.cur;if(!first&&!PL.inside&&!PL.car&&!ownStoryBusy())ownBringNear(CHAR.cur)}
 for(let i=0;i<2;i++){const c=ownCar(i);if(c&&!c.keep)c.keep=true; /* carro próprio não é recolhido pela limpeza de carros longe (como o conversível); assim pode ser apreendido */
  if(OWN.imp[i]){ /* apreendido: mora no pátio; sair do pátio dirigindo = recuperado */
   if(c&&c.impound&&PL.car===c&&!ownInYard(c.x,c.z,7)){OWN.imp[i]=false;c.impound=false;toast('<span style="color:#5aff6a">'+translatePlain('CARRO RECUPERADO')+'</span>');try{saveGame(true)}catch(e){}continue}
   if(!c&&city.polYard){const sl=ownYardSlot(i),R=ownRec(i);if(sl&&R&&VT[R.type]&&Math.hypot(pc.x-sl.x,pc.z-sl.z)<240&&!carsNear(sl.x,sl.z,3).some(v=>v.alive&&Math.hypot(v.x-sl.x,v.z-sl.z)<2.5)){const n=ownSpawnFrom(R,sl.x,sl.z,sl.a);n.impound=true;ownSetCar(i,n)}}
   continue}
  if(!c||c===PL.car||ownStoryBusy()||S.style==='inverted'||city.haze){OWN.leftT[i]=0;continue}
  const sl=city.safe.slots&&city.safe.slots[i];if(sl&&Math.hypot(c.x-sl.x,c.z-sl.z)<4){OWN.leftT[i]=0;continue} /* na própria vaga está em casa */
  const away=Math.hypot(PL.x-c.x,PL.z-c.z)>40||(PL.car&&PL.car!==c),still=Math.hypot(c.vx||0,c.vz||0)<.5,driven=(typeof DUO!=='undefined'&&DUO.car===c)||c.ai||c.mode==='rail';
  if(away&&still&&!driven&&ownInSearch(c.x,c.z)){OWN.leftT[i]+=step;if(OWN.leftT[i]>=20&&ownUnseen(c.x,c.z)&&city.polYard)ownImpound(i,c)}else OWN.leftT[i]=0}
 /* invadir o pátio com carro apreendido lá = 2 estrelas na hora */
 const inY=city.polYard&&!PL.inside&&ownInYard(pc.x,pc.z,.4)&&(OWN.imp[0]||OWN.imp[1]);
 if(inY&&!OWN.yardHot){OWN.yardHot=true;if(!POL.wanted||(POL.level||1)<2){startWanted(true);wantedUp(2);toast('<span style="color:#ff4a4a">'+translatePlain('INVADIU O PÁTIO DA POLÍCIA!')+'</span>')}}
 else if(!inY&&OWN.yardHot&&!(city.polYard&&ownInYard(pc.x,pc.z,6)))OWN.yardHot=false}
/* calçada perto do jogador para estacionar o carro dele (rua existente, fora do cruzamento, sem carro em volta, em terra firme) */
function ownParkNear(x,z){for(let k=0;k<14;k++){const sx=k%2?1:-1,step=Math.floor((k+1)/2)*9;for(const ax of [0,1]){
  const kx=Math.round(x/P),kz=Math.round(z/P);let px,pz,a;
  if(ax===0){const j=Math.floor(z/P),zz=z+sx*step;if(!segExists(kx,Math.floor(zz/P),1))continue;const loc=zz-Math.floor(zz/P)*P;if(loc<RW/2+5||loc>P-RW/2-5)continue;px=kx*P+(x>=kx*P?1:-1)*6.2;pz=zz;a=Math.PI/2*(x>=kx*P?1:-1)}
  else{const xx=x+sx*step;if(!segExists(Math.floor(xx/P),kz,0))continue;const loc=xx-Math.floor(xx/P)*P;if(loc<RW/2+5||loc>P-RW/2-5)continue;pz=kz*P+(z>=kz*P?1:-1)*6.2;px=xx;a=z>=kz*P?Math.PI:0}
  if(inWater(px,pz)||(city.dbs&&city.dbs.length&&dbAt(px,pz))||carsNear(px,pz,7).some(v=>Math.hypot(v.x-px,v.z-pz)<6)||Math.hypot(px-PL.x,pz-PL.z)<4)continue;return{x:px,z:pz,a}}}return null}
function ownBringNear(i){const R=ownRec(i);if(!R||OWN.imp[i]||!VT[R.type]||S.style==='inverted'||city.haze)return;let c=ownCar(i);if(c&&(c===PL.car||Math.hypot(c.x-PL.x,c.z-PL.z)<150))return;if(typeof DUO!=='undefined'&&c&&DUO.car===c)return;
 const sp=ownParkNear(PL.x,PL.z);if(!sp)return;if(c){if(!ownUnseen(c.x,c.z))return;removeVehicle(c)}const n=ownSpawnFrom(R,sp.x,sp.z,sp.a);if(i===0&&SAFE.conv)n.homeConv=true;ownSetCar(i,n);syncCar(n,0)}
/* concessionária: o carro comprado vira o carro de quem está jogando; o anterior fica na rua sem dono (ou some, se estava apreendido) */
function ownBuy(c){const i=CHAR.cur===1?1:0;if(!Array.isArray(SAFE.stored))SAFE.stored=[SAFE.stored||null,null];if(!SAFE.cars)SAFE.cars=[null,null];
 const old=ownCar(i);if(old&&old!==c&&old!==PL.car){if(old.impound)removeVehicle(old);else{old.owned=false;old.keep=false;old.homeConv=false;old.hand=true}}OWN.imp[i]=false;OWN.leftT[i]=0;
 c.legal=true;c.owned=true;if(i===0&&SAFE.conv){SAFE.conv={...carRec(c),legal:true};SAFE.convCar=c;c.homeConv=true;c.keep=true}else{SAFE.stored[i]={...carRec(c),t:Date.now()};SAFE.cars[i]=c}return i}
/* ---- mapa: carro de cada um com a letra N/C (se ainda não está na rua, aparece na vaga ou no pátio) ---- */
function ownMapPos(i){const c=ownCar(i);if(c)return c===PL.car?null:c;if(!ownRec(i))return null;if(OWN.imp[i])return ownYardSlot(i);return city.safe&&city.safe.slots&&city.safe.slots[i]||null}
function ownMapIcons(g,sc,mini,pRef,rot){if(ONLINE.on||!city.safe)return;const cf=claireFree();for(let i=0;i<2;i++){if(i===1&&!cf)continue;const p=ownMapPos(i);if(!p)continue; /* v5 r25: o do Nathan aparece com o N mesmo antes de a Claire ficar livre (antes sumia e o carro dele virava o ícone ciano de 'último veículo', sem letra) */if(mini&&pRef&&(Math.abs(p.x-pRef.x)>135||Math.abs(p.z-pRef.z)>135))continue;drawMapIcon(g,'owncar'+i,p.x+MOFF,p.z+MOFF,mini?13/sc:17/sc,rot,{L:OWN_L[i],c:OWN_COL[i]})}}
function ownLetterBadge(g,b,r){g.save();g.translate(r*.72,-r*.72);g.beginPath();g.arc(0,0,r*.52,0,7);g.fillStyle=b.c;g.fill();g.lineWidth=r*.12;g.strokeStyle='#15131d';g.stroke();g.fillStyle='#fff';g.font='900 '+(r*.68).toFixed(2)+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(b.L,0,r*.04);g.restore()}
