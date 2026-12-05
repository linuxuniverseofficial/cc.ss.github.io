'use strict';
/* v1 r152 · NADO (José). Antes o jogador se afogava ao tocar a água funda; agora nada no mar, no rio e na lagoa.
   - Entra nadando onde antes afogava (drownAt + pé na superfície): swimEnter() substitui o drown() nesses pontos
     (js/45 por quadro, estuário e pouso de paraquedas em js/22). Sai quando a água fica rasa (dá pé com folga) ou sai da água.
   - Fôlego (a mesma barra 💨 do STAM, js/22): nadando normal fica estável; com Shift (nado rápido) cai em ~9 s;
     parado na água enche devagar (~25 s). Se zerar, afoga (drown() de sempre: AFOGADO, notícia, falha de missão).
   - Nadando não pula nem atira; a arma da mão some (heldGunTick).
   - Visual: 3D (js/49) = uniforme uSwim no mesmo shader do boneco (deitado de bruços, braços esticados para a frente,
     braçada alternada e pernada curta). 2D/2.5D = atlas próprio do nado (boneco 3D fotografado deitado, 16 direções × 3 quadros),
     pronto no loading (embrulho do warmCityGPU) e refeito junto com a roupa (applyPlayerLook) — nada é montado na 1ª braçada.
   - DEBUG: chave 'nado' (js/68) desliga o nado = volta o afogamento antigo.
   Remover: apagar este arquivo + a linha no index.html; trocar swimEnter() por drown() em js/22 e js/45. */
const SWIM={on:false,Y:-.1,spN:2.6,spF:4.6,drain:1/9,refill:.04,outT:0,map:null,cache:new Map(),cam:null,cell:54,spY:.06};
function swimOn(){return SWIM.on}
function swimOff(){return typeof dkOn==='function'&&dkOn('nado')}
function swimCan(){return !PL.dead&&!PL.car&&!PL.heli&&!PARA.active&&!PL.inside&&!(typeof LH!=='undefined'&&LH.fall)&&!SKATE.ride&&!(typeof JP!=='undefined'&&JP.ride)&&!maskOn()}
function swimEnter(){if(SWIM.on)return;if(swimOff()||!swimCan()){drown();return}
 SWIM.on=true;PL.gy+=PL.jy||0;PL.jy=0;PL.jv=0;GUN.firing=false;
 const wl=waterLevel(PL.x,PL.z);for(let i=0;i<14;i++)emit(PL.x,wl+.2,PL.z,(Math.random()-.5)*4,1.5+Math.random()*3,(Math.random()-.5)*4,.7,.45,.12,0xd8ecff,false,.85);try{thud(1.2)}catch(e){}}
function swimEnd(){if(!SWIM.on)return;SWIM.on=false;SWIM.outT=.8;if(PL.dead){STAM.v=1;STAM.ex=false}}
/* sai do nado: fora da água, água rasa (fundo a menos de 1,35 m: histerese contra o 1,7 m de entrada) ou qualquer estado que não nada */
function swimTick(dt){if(SWIM.outT>0)SWIM.outT-=dt;if(!SWIM.on)return;
 if(!swimCan()||swimOff()){swimEnd();return}
 if(!inWater(PL.x,PL.z)||wadeSea(PL.x,PL.z)&&waterLevel(PL.x,PL.z)-waterBed(PL.x,PL.z)<WADE_D-.35){swimEnd();return} /* v1 r159: fundo real (waterBed) em mar, foz, rio e lagoa */
 const v=Math.hypot(PL.vx,PL.vz);if(v>.8&&Math.random()<dt*(v>3.5?14:7)){const wl=waterLevel(PL.x,PL.z),a=Math.random()*6.28;emit(PL.x+Math.cos(a)*.4,wl+.05,PL.z+Math.sin(a)*.4,(Math.random()-.5)*1.4,.8+Math.random()*1.2,(Math.random()-.5)*1.4,.45,.28,.09,0xd8ecff,false,.7)}}
/* fôlego na água: rápido gasta, normal mantém, parado recupera devagar; zerou = afoga */
function swimStam(dt,fast,moving){if(fast){STAM.v=Math.max(0,STAM.v-dt*SWIM.drain);if(STAM.v<=0){STAM.ex=true;stamFx(dt);swimEnd();drown();STAM.v=1;STAM.ex=false;return}}
 else if(!moving)STAM.v=Math.min(1,STAM.v+dt*SWIM.refill);
 if(STAM.ex&&STAM.v>=.35)STAM.ex=false;stamFx(dt)}
/* ---------- atlas do nado (2D e 2.5D) ---------- */
function swimKey(){return charModeOf()+'|'+JSON.stringify(PLAYER_PAL)}
function swimAtlasBuild(p0,N,RES){const A=ATLAS8,CW=Math.round(SWIM.cell*RES),rt=char3DStage(CW,CW),H=SWIM.cell/2;
 if(!SWIM.cam){const t=.5;SWIM.cam=new THREE.OrthographicCamera(-H,H,H,-H,-80,80);SWIM.cam.position.set(0,40*Math.sin(t),40*Math.cos(t));SWIM.cam.lookAt(0,0,0)}
 const M=charModel3D(p0),outer=new THREE.Group(),out=cv(4*CW,N*CW),oc=out.getContext('2d');
 M.g.rotation.x=Math.PI/2;M.g.position.z=-21;outer.add(M.g);A.scene.add(outer);M.setFace({eyes:'closed'});
 const pose=f=>{const s=[0,1,-1][f];M.arms[0].rotation.x=Math.PI-.45*s;M.arms[1].rotation.x=Math.PI+.45*s;M.legs[0].rotation.x=.3*s;M.legs[1].rotation.x=-.3*s};
 char3DLight(0);try{char3DWith(()=>{for(let r=0;r<N;r++){outer.rotation.y=Math.PI-r*Math.PI*2/N;for(let f=0;f<3;f++){pose(f);oc.drawImage(char3DShoot(SWIM.cam,rt,CW,CW,Math.max(1,RES|0),false),f*CW,r*CW)}oc.drawImage(out,0,r*CW,CW,CW,3*CW,r*CW,CW,CW)}})}
 finally{A.scene.remove(outer);M.dispose()}
 return out}
function swimPrepare(){if(typeof C3_ON==='function'&&C3_ON())return null;const k=swimKey();let t=SWIM.cache.get(k);if(t)return t;
 const RES=S.sprite8===true?3:1,c=swimAtlasBuild({...PLAYER_PAL,pack:false},16,RES);t=atlas8NewTex(c,16,'swim|'+k);t.isSwim=true;try{renderer.initTexture(t)}catch(e){}
 SWIM.cache.set(k,t);if(SWIM.cache.size>4){const k0=SWIM.cache.keys().next().value,t0=SWIM.cache.get(k0);SWIM.cache.delete(k0);if(t0!==SWIM.map)t0.dispose()}return t}
/* chamado no fim do updatePlayer: troca o mapa do sprite enquanto nada (3D: quem desenha é o boneco, js/49) */
function swimSprite(){const sp=PL.sp;if(!sp)return;const on=SWIM.on&&!(typeof C3_ON==='function'&&C3_ON());
 if(!on){if(SWIM.map){if(sp.material.map===SWIM.map)sp.material.map=PL.tex;SWIM.map=null;sp.center.set(.5,0)}return}
 const t=SWIM.cache.get(swimKey())||swimPrepare();if(!t)return;if(sp.material.map!==t)sp.material.map=t;SWIM.map=t;
 const ph=Math.floor(PL.anim)%4,fr=ph===1?1:ph===3?2:0;setFrame(t,pickDir(PL.face[0],PL.face[1],PL.x,PL.z),fr);
 const top=camMode==='top'&&!VIEW.orbit,k=top?2.9/1.9:1,w=SWIM.cell*(1.9/49)*k;sp.center.set(.5,.5);sp.scale.set(w,w,1);sp.material.rotation=0;
 sp.position.set(PL.x,waterLevel(PL.x,PL.z)+(top?.9:0)+SWIM.spY*k,PL.z);PL.sh.visible=false}
/* roupa nova / troca de personagem / troca de modo: o atlas do nado sai junto (mesma hora da travada do atlas normal) */
applyPlayerLook=(f=>function(){const r=f.apply(this,arguments);try{swimPrepare()}catch(e){console.error('[nado]',e)}return r})(applyPlayerLook);
{const f0=typeof warmCityGPU==='function'?warmCityGPU:null;if(f0)warmCityGPU=async function(){const r=await f0.apply(this,arguments);try{swimPrepare()}catch(e){console.error('[nado]',e)}return r}}
if(typeof dkWrap==='function')dkWrap('swimTick',['Nado','Swimming'],'nado');
