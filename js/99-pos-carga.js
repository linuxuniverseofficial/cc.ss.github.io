'use strict';
/* Coastal Chaos · js/99-pos-carga.js — roda depois de todos os arquivos.
   1) Anti z-fight dos interiores: embrulha funções definidas em vários arquivos (no index antigo isto ficava logo depois do zfWrap,
      mas lá todas as funções já existiam por causa do hoisting). Nada chama essas funções durante a carga, então o resultado é o mesmo.
   2) Solta os timers/rAF que 00-carga.js segurou. */
// interiores e prédios especiais (os chunks montam os exteriores): montagem com anti z-fight
ibox=(f=>function(){let a=arguments;if(ZF.on){a=[...a];const v=zfBoxAdj(a.slice(1,7));for(let i=0;i<6;i++)a[i+1]=v[i]}ZF.box++;try{return f.apply(this,a)}finally{ZF.box--}})(ibox);
buildSafehouse=zfWrap(buildSafehouse);ammoBuild=zfWrap(ammoBuild);buildShop=zfWrap(buildShop);buildMall=zfWrap(buildMall);casinoBuild=zfWrap(casinoBuild);buildPawn=zfWrap(buildPawn);
bankBuild=zfWrap(bankBuild);buildJail=zfWrap(buildJail);motelRoomBuild=zfWrap(motelRoomBuild);labBuild=zfWrap(labBuild);houseBuild=zfWrap(houseBuild);empEnter=zfWrap(empEnter);buildChunk=zfWrap(buildChunk);gasVisual=zfWrap(gasVisual);
/* v4 r28: ragdoll dos bonecos 3D (js/49) roda depois do quadro do mundo (inclui o palco dos interiores, que sai do update) */
update=(f=>function(dt){const r=f.apply(this,arguments);try{plCrashTick(dt)}catch(e){console.error(e)}try{ragTick(dt)}catch(e){console.error(e)}return r})(update);
__CC_CARGA.fim();
/* v4 r88: borda vermelha de dano anda no jogo aberto e nos interiores com palco (armadilha 2) */
{const f0=update;update=function(dt){const r=f0.apply(this,arguments);try{dmgFxTick()}catch(e){}try{vehDebTick(dt)}catch(e){}try{wiperTick(dt)}catch(e){if(!wiperTick.err){wiperTick.err=1;console.error('[wiper]',e)}}return r}}
{const f0=roomStageLocalTick;roomStageLocalTick=function(dt){const r=f0.apply(this,arguments);try{dmgFxTick()}catch(e){}return r}}
/* v5 r15: lente de velocidade (js/60-lente.js) depois de cada atualização de câmera */
{const f0=convRiderTick;convRiderTick=function(){const r=f0.apply(this,arguments);try{crackTick()}catch(e){if(!crackTick.err){crackTick.err=1;console.error('[crack]',e)}}return r}} /* v5 r28: vidro trincado */
{const f2=weaponTick;weaponTick=function(dt){const r=f2.apply(this,arguments);try{markTick(dt||0);carMarkTick()}catch(e){if(!markTick.err){markTick.err=1;console.error('[marks]',e)}}return r}} /* v5 r29: marcas de bala */
{const f4=blastAt;blastAt=function(cx,cz,c){const r=f4.apply(this,arguments);try{scorchAt(cx,cz,c&&c.t?Math.max(4.5,c.t.L*1.45):5.6)}catch(e){console.error(e)}return r}} /* v5 r30: mancha negra da explosão */
{const f3=clearDecals;clearDecals=function(){try{markClear()}catch(e){}return f3.apply(this,arguments)}}
{const f1=repairCar;repairCar=function(c){try{crackClear(c);carMarkClear(c)}catch(e){}return f1.apply(this,arguments)}}
{const f0=updateCamera;updateCamera=function(dt){const r=f0.apply(this,arguments);try{lensTick(dt||0)}catch(e){if(!lensTick.err){lensTick.err=1;console.error('[lens]',e)}}return r}}
/* v1 r87: faixa de tracking do VHS (modo foto) lê o canvas logo depois do desenho do quadro (js/27 vhsBandDraw) */
/* v1 r90: MSAA no composer (S.msaa, opção de Gráficos; ligado no ALTO manual e no benchmark ALTO; fora do AUTO).
   Só vale quando o quadro passa pelo composer (bloom/lente): sem composer o canvas já tem antialias. Troca = recria os 2 alvos. */
function ccMsaaSync(){if(!composer)return;const want=S.msaa===true?4:0;if(composer._ccMsaa===want)return;composer._ccMsaa=want;
 for(const rt of [composer.renderTarget1,composer.renderTarget2])if(rt){rt.samples=want;rt.dispose()}}
render=(f=>function(){try{ccMsaaSync()}catch(e){}const r=f.apply(this,arguments);try{if(PHOTO.on)vhsBandDraw()}catch(e){}return r})(render);
