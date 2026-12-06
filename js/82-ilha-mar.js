'use strict';
/* ================= v1 r129 (José): ILHA NO MAR =================
   - Do tamanho da lagoa (1 quarteirão → ilha de 1; 2 → ilha de 2), a ~70 m da linha d'água, cercada de praia (como a Point Haze),
     com 1 casinha de roça e mata fechada; no meio da mata, um bicho escondido guardando uma arma (mesma mecânica da mata da roça:
     DEMOGORGON, js/34 forestTick, e a arma no chão do js/13 makePickup). Só de barco, jet ski ou helicóptero.
   - Escolhida depois dos píeres (buildPiers): longe da marina e da foz. Gerador próprio (seed ^ 0x15e5ea).
   - Montagem no buildChunk (js/11) pelo chunk dono do ponto mais perto (as funções de casa/árvore são de lá).
   Funções: sisleChoose, sisleH/sisleLand/sisleGY (chão), sisleTick (bicho), sisleMap (mapa). Desligar: SSISLE.on=false antes de gerar. */
const SISLE={on:true,enemy:null};
const ISLE_RING=16,ISLE_Y=.2;
function sisleChoose(){city.seaIsle=null;if(!SISLE.on||city.haze||city.coast==null||!city.ext||city.N!==14)return;
 const ir=mulberry32(((S.seed>>>0)^0x15e5ea)>>>0),E=city.ext,cs=city.coast,blocks=city.lake?city.lake.blocks:1;
 const Wt=blocks===2?2*BS+RW:BS,Du=BS,u0=SHORE+235, /* r130: logo depois da rota dos 2 navios (SHORE+150 e +200, js/34 shipInit) */uc=u0+ISLE_RING+Du/2;
 const avoid=[];for(const p of city.piers||[])if(p.id==='marina')avoid.push(cs<2?p.cx:p.cz);{const m=typeof mouthGeo==='function'?mouthGeo():null;if(m)avoid.push(m.mid)}
 let tc=null;for(let k=0;k<40;k++){const t=E*(.15+ir()*.7);if(avoid.every(a=>Math.abs(a-t)>Wt/2+ISLE_RING+70)){tc=t;break}}if(tc===null)tc=E*(.15+ir()*.7);
 const c=wTU(cs,tc,uc),hx=cs<2?Wt/2:Du/2,hz=cs<2?Du/2:Wt/2;
 const I={cx:c[0],cz:c[1],hx,hz,ring:ISLE_EXT,blocks,cs,tc,uc,lootId:'isleLoot_'+S.seed,enemyId:'isleDemo_'+S.seed,loot:['remote','magnum','smg','grenade'][Math.floor(ir()*4)]};
 /* casa numa ponta (a do lado de terra, de frente para o continente); mata e o bicho na outra */
 const along=cs<2?[1,0]:[0,1],sd=ir()<.5?-1:1,tl=Wt/2-14;I.house=[I.cx+along[0]*sd*tl,I.cz+along[1]*sd*tl];I.site=[I.cx-along[0]*sd*(Wt/2-16)*.6,I.cz-along[1]*sd*(Wt/2-16)*.6];
 if(blocks===1){const inl=cs===0?[0,1]:cs===1?[0,-1]:cs===2?[1,0]:[-1,0];I.house=[I.cx+inl[0]*14,I.cz+inl[1]*14];I.site=[I.cx-inl[0]*12+along[0]*8,I.cz-inl[1]*12+along[1]*8]}
 city.seaIsle=I}
/* v1 r192 (José: "a ilha está quadradona; acabamento da praia principal, talude igual: rampa mar adentro e depois desce"):
   contorno = retângulo de cantos bem redondos (distância de verdade, a praia tem a mesma largura nas pontas e nos lados) + ondulação
   pela seed (até ~5 m, gerador próprio, não mexe no ir() da escolha); perfil = o da praia principal: areia seca → rampa até a linha
   d'água (beachProfile), plataforma rasa e o talude até o piso do mar (SEABED.floor), mesma curva do seabedY (mais curta). */
const ISLE_BEACH=SHORE-SAND_FLAT,ISLE_SHELF=20,ISLE_SLOPE=26,ISLE_EXT=ISLE_BEACH+2+ISLE_SHELF+ISLE_SLOPE;
function sisleWob(I){if(I.wob)return I.wob;const r=mulberry32(((S.seed>>>0)^0x15e5ec)>>>0);return I.wob=[r()*6.28,r()*6.28,r()*6.28,r()*6.28]}
function sisleD(I,x,z){const px=x-I.cx,pz=z-I.cz,rc=Math.min(I.hx,I.hz)*.92,qx=Math.abs(px)-(I.hx-rc),qz=Math.abs(pz)-(I.hz-rc);
 const sd=Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-rc,w=sisleWob(I),a=Math.atan2(pz/I.hz,px/I.hx);
 return sd-(2.6*Math.sin(2*a+w[0])+1.6*Math.sin(3*a+w[1])+1.1*Math.sin(5*a+w[2])+.6*Math.sin(9*a+w[3]))}
function sisleQ(I,x,z){return 1+sisleD(I,x,z)/Math.min(I.hx,I.hz)} /* compatível: <1 dentro do miolo */
function sisleProf(d){if(d<=0)return ISLE_Y;const u0=SAND_FLAT+d;if(d<=ISLE_BEACH+2)return beachProfile(u0)+(ISLE_Y-beachProfile(SAND_FLAT))*Math.max(0,1-d/8);
 const y0=beachProfile(SHORE+2),a=d-ISLE_BEACH-2,end=ISLE_SHELF+ISLE_SLOPE,lin=y0-SEABED.lin*Math.min(a,end),q=clamp((a-ISLE_SHELF)/ISLE_SLOPE,0,1);
 return lin-(y0-SEABED.lin*end-SEABED.floor)*q*q*q*(q*(q*6-15)+10)}
/* altura: miolo plano (ISLE_Y), praia + plataforma + talude até o fundo do mar; null fora */
function sisleH(x,z){const I=city.seaIsle;if(!I)return null;if(Math.abs(x-I.cx)>I.hx+I.ring+8||Math.abs(z-I.cz)>I.hz+I.ring+8)return null;
 const d=sisleD(I,x,z);if(d>=I.ring)return null;return sisleProf(d)}
function sisleLand(x,z,m){const h=sisleH(x,z);return h!==null&&h>SEA_Y-(m||0)}
function sisleGY(x,z){const h=sisleH(x,z);return h===null||h<SEA_Y-2?null:h}
/* guardião da mata da ilha: cópia do forestTick (js/34), com estado próprio */
function sisleTick(dt){const I=city.seaIsle,p=PL.car||PL;if(!I||!played||city.haze||S.style==='inverted'||!p)return;if(typeof worldOn==='function'&&!worldOn('forest'))return;
 const id=I.enemyId,sx=I.site[0],sz=I.site[1],dist=Math.hypot(p.x-sx,p.z-sz),q=SISLE.enemy;
 if(q&&(!peds.includes(q)||q.state==='dead'||q.hp<=0)){if(q.state==='dead'||q.hp<=0){city.picked.add(id);if(!q.isleCounted){q.isleCounted=true;toast('DEMOGORGON DERROTADO')}}SISLE.enemy=null}
 if(city.picked.has(id))return;
 if(SISLE.enemy&&dist>125){if(peds.includes(SISLE.enemy))removePed(SISLE.enemy);SISLE.enemy=null;return}
 if(!SISLE.enemy&&dist<60&&!PL.inside&&!PL.dead){const x=sx+3,z=sz+4,e=spawnPed(null,{x,z,vx:0,vz:0,pal:{...DEMO_PAL}});e.state='clerk';e.fixed=true;e.at={x,z};e.mx=0;e.mz=1;e.timer=0;e.demo=true;e.forestEnemy=true;e.hp=9;e.hitT=0;SISLE.enemy=e}
 const e=SISLE.enemy;if(!e||!peds.includes(e)||e.state==='dead'||PL.dead||PL.inside||(typeof hostileHold==='function'&&hostileHold(e)))return;
 const dx=PL.x-e.x,dz=PL.z-e.z,d=Math.hypot(dx,dz)||1;e.mx=dx/d;e.mz=dz/d;
 if(!PL.car&&d<35){if(d>1.5){const v=Math.min(Math.max(0,d-1.5),3.5*dt),x=e.at.x+dx/d*v,z=e.at.z+dz/d*v;if(!bldAt(x,z,.6)&&!inWater(x,z)){e.at.x=x;e.at.z=z}}
  else{e.hitT-=dt;if(e.hitT<=0){e.hitT=1.2;if(!CHEAT.hp){PL.hp-=armorHit(12);rumble(.35,.5,120);if(PL.hp<=0)killPlayer('DEMOGORGON DA ILHA')}}}}}
{const f0=typeof forestTick==='function'?forestTick:null;if(f0)forestTick=function(dt){f0.apply(this,arguments);try{sisleTick(dt)}catch(e){}}}
/* escolhe a ilha logo depois dos píeres (precisa saber onde fica a marina) */
{const f0=typeof buildPiers==='function'?buildPiers:null;if(f0)buildPiers=function(){const r=f0.apply(this,arguments);try{sisleChoose()}catch(e){console.error('[ilha]',e);city.seaIsle=null}return r}}
/* mapa: areia + mata + casinha */
function sisleMap(fr,sand,green,roof){const I=city.seaIsle;if(!I)return;const m=ISLE_BEACH+10,x0=I.cx-I.hx-m,x1=I.cx+I.hx+m,z0=I.cz-I.hz-m,z1=I.cz+I.hz+m;
 for(let x=x0;x<x1;x+=2)for(let z=z0;z<z1;z+=2){const h=sisleH(x+1,z+1);if(h===null||h<SEA_Y)continue;const d=sisleD(I,x+1,z+1);fr(x,z,x+2.05,z+2.05,d>-3?sand:green)}
 fr(I.house[0]-7,I.house[1]-7,I.house[0]+7,I.house[1]+7,roof)}
