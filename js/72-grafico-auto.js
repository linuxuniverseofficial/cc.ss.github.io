'use strict';
/* ================= v1 r67: GRÁFICO AUTO (governador de FPS) =================
   Ideia do src/perf.js do Palermo Drive, adaptada (pedido do José: AUTO padrão para todos, meta 60).
   - Base = perfil ALTO (sem mudar o modo dos personagens nem o portal). Mede o intervalo entre quadros desenhados em janelas
     de 3 s (só jogando: sem menu, loading, cutscene, aba escondida; 2,5 s de carência depois de cada mudança/volta).
   - Lento (mediana > 1,15× a meta) em 2 janelas seguidas (ou 1 muito lenta, > 1,7×) → desce (rápido, para aliviar na hora).
   - v1 r96 (sem "sanfona"): só SOBE depois de 5 min sem mudança, com 90% das janelas desses 5 min na meta e o trabalho do
     quadro ≤ 70% do tempo dele em 80% das janelas (folga real, não só "bateu 60"). Subida que precisar descer em até 5 min vira TETO
     do aparelho (nunca mais sobe acima dele; guardado em localStorage). O mesmo para voltar de 30 a 60 FPS (no60).
     RECALIBRAR apaga o teto.
   - Resolução: 100→90% cedo; 80% só do degrau 9 e 70% do 13 em diante (nunca menos, v1 r97). Ao baixar, se a janela seguinte não melhorou 7%, o gargalo é a CPU: a resolução volta,
     e por 2 min os passos vão direto para a escada (draw distance, object distance, sombras, densidades).
   - Escada (degraus acumulam): ver AUTO_RUNGS. O último (sombras desligadas) recompila shaders → só acontece numa transição
     (loading, porta de interior), nunca no meio da rua (regra da pré-carga).
   - Fundo da escada e ainda lento por 18 s → trava em 30 FPS espaçados por igual (cap do laço, js/47). Em 30, se o trabalho do
     quadro couber folgado em 60 por 60 s, testa 60 de novo (falhou → 30 e banido 10 min).
   - Lembra o nível por aparelho (tela + razão de pixel + nome da GPU) em localStorage `ccss_auto`. RECALIBRAR apaga e recomeça.
   - Controle mexido pelo jogador com o AUTO ligado fica TRAVADO no valor dele (🔒) e o AUTO não mexe mais nele.
   - BAIXO/MÉDIO/ALTO = fixos (desligam o AUTO). Benchmark: AUTO parado (usa os perfis fixos).
   Diagnóstico: AUTO (console), MONITOR (linha AUTO) e painel DEBUG. */
/* v1 r97 (José): 18 degraus, do que menos aparece para o que mais aparece (antes eram 9, em passos grandes).
   Cada degrau mexe pouco; os que aliviam CPU (distância, objetos, trânsito, sombra) vêm espalhados desde cedo. */
const AUTO_RUNGS=[{},
 {drawDistance:180,cloudQ:1},
 {objectDistance:80,poleShadows:false},
 {shadowDistance:80,waterQ:1},
 {drawDistance:160,objectDistance:60,grassQ:1},
 {shadowQuality:2,refl:false},
 {traffic:45,peds:45},
 {drawDistance:140,objectDistance:45,shadowDistance:60},
 {detailedShadows:false},
 {traffic:40,peds:40,drawDistance:120},
 {objectDistance:35,shadowDistance:50},
 {drawDistance:100,cloudQ:0},
 {traffic:35,peds:35,shadowQuality:1,grassQ:0},
 {drawDistance:80,objectDistance:25},
 {shadowDistance:30,waterQ:0},
 {drawDistance:60,traffic:30,peds:30},
 {objectDistance:15,bloom:false},
 {drawDistance:45,traffic:25,peds:25},
 {shadows:false}];
const AUTO_LADDER=2; /* versão da escada guardada no localStorage (1 = a de 9 degraus) */
/* resolução (v1 r97): nunca abaixo de 70%. 90% pode cedo (gargalo GPU); 80% só a partir do degrau 9 e 70% a partir do 13 */
function autoResFloor(){return AUTO.step>=13?70:AUTO.step>=9?80:90}
const AUTO_MAX=AUTO_RUNGS.length-1,AUTO_SAFE_MAX=AUTO_MAX-1; /* o último só em transição */
const AUTO_K={traffic:['traffic','v'],peds:['peds','v'],drawDistance:['drawDistance','v'],objectDistance:['objectDistance','v'],shadowDistance:['shadowDistance','v'],
 shadowQuality:['shadowQuality','q'],poleShadows:['optPoleShadows','c'],detailedShadows:['optDetailedShadows','c'],shadows:['optShadows','c'],renderScale:['renderScale','v'],
 cloudQ:['cloudQ','v'],grassQ:['grassQ','v'],waterQ:['waterQ','v'],refl:['optRefl','c'],bloom:['optBloom','c']};
const AUTO_ID2K={};for(const k in AUTO_K)AUTO_ID2K[AUTO_K[k][0]]=k;
const AUTO={on:true,step:0,res:100,cpu:false,cpuUntil:0,m30:false,cap:0,applying:false,locks:new Set(),
 win:[],busy:[],wT0:0,slowN:0,botSlow:0,goodT:0,backoff:15,grace:0,lastPlay:false,trial:null,ban:{},lastChange:0,savedAt:0,dirty:false,
 pendShadow:false,sig:'',minN:12,resQ:null,log:[],LS:'ccss_auto',last:0,lastMed:0,verdict:'-',fast30:0,ban30:0,
 /* v1 r96 (José: "efeito sanfona"): subir só com 5 min de folga de verdade; subida que cai em até 5 min vira TETO deste aparelho */
 hist:[],ceilStep:0,ceilRes:100,no60:false,lastRaise:null,UP_MS:5*60000};
function autoT(pt,en){return S.lang==='en'?en:pt}
function autoSig(){try{const g=typeof glInfo==='function'?glInfo().gpu:'';return screen.width+'x'+screen.height+'@'+(devicePixelRatio||1)+'|'+g}catch(e){return 'x'}}
function autoLoad(){try{return JSON.parse(localStorage.getItem(AUTO.LS)||'null')}catch(e){return null}}
function autoSave(){try{const o=autoLoad()||{dev:{}};o.on=AUTO.on;o.locks=[...AUTO.locks];o.dev=o.dev||{};
 if(AUTO.on)o.dev[AUTO.sig]={lad:AUTO_LADDER,step:AUTO.step,res:AUTO.res,m30:AUTO.m30,cpu:AUTO.cpu,ceilStep:AUTO.ceilStep,ceilRes:AUTO.ceilRes,no60:AUTO.no60,t:Date.now()};localStorage.setItem(AUTO.LS,JSON.stringify(o))}catch(e){}}
/* valores que o AUTO quer agora (base ALTO + degraus acumulados + resolução) */
function autoWanted(){const H=GRAPHICS_PRESETS.HIGH,w={};for(const k in AUTO_K)if(k in H)w[k]=H[k];
 for(let i=1;i<=AUTO.step;i++)Object.assign(w,AUTO_RUNGS[i]);w.renderScale=Math.min(H.renderScale,AUTO.res);
 if(AUTO.step<AUTO_MAX&&!AUTO.pendShadow)w.shadows=H.shadows;return w}
function autoCtlSet(k,v){const [id,kind]=AUTO_K[k],el=document.getElementById(id);if(!el)return;
 if(kind==='c'){if(el.checked===!!v)return;el.checked=!!v;el.dispatchEvent(new Event('change',{bubbles:true}))}
 else{const val=kind==='q'?String(Math.max(0,[1,2,4].indexOf(v))):String(v);if(el.value===val)return;el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}}
/* aplica; `transition` = pode recompilar (desligar/ligar sombras) */
function autoApply(transition){if(!AUTO.on)return;const w=autoWanted();AUTO.applying=true;try{
 for(const k in w){if(AUTO.locks.has(AUTO_K[k][0]))continue;
  if(k==='shadows'){const want=AUTO.step>=AUTO_MAX?false:!!w.shadows;if(want!==!!S.shadows){if(transition)autoCtlSet(k,want);else AUTO.pendShadow=true}continue}
  if(k==='renderScale'&&played&&String(w[k])!==String(S.renderScale)){AUTO.resQ=w[k];continue} /* v1 r73: troca de resolução só logo antes de desenhar (redimensionar o canvas depois do desenho deixava 1 quadro preto) */
  autoCtlSet(k,w[k])}}finally{AUTO.applying=false}
 try{graphicsPresetUI()}catch(e){}}
/* liga o AUTO (base ALTO sem trocar personagens/portal) */
function autoEnable(fromUser){AUTO.on=true;AUTO.sig=autoSig();const o=autoLoad(),d=o&&o.dev&&o.dev[AUTO.sig];
 if(d&&(d.lad|0)<AUTO_LADDER){const k=AUTO_MAX/9;d.step=Math.round((d.step|0)*k);d.ceilStep=Math.round((d.ceilStep|0)*k)} /* escada antiga de 9 → 18 */
 if(d){AUTO.step=Math.min(AUTO_MAX,d.step|0);AUTO.res=Math.max(70,Math.min(100,d.res||100));AUTO.m30=!!d.m30;if(d.cpu){AUTO.cpu=true;AUTO.cpuUntil=performance.now()+15*60000;AUTO.verdict='CPU'}AUTO.ceilStep=Math.max(0,Math.min(AUTO_MAX,d.ceilStep|0));AUTO.ceilRes=Math.max(70,Math.min(100,d.ceilRes||100));AUTO.no60=!!d.no60}else{AUTO.step=0;AUTO.res=100;AUTO.m30=false;AUTO.ceilStep=0;AUTO.ceilRes=100;AUTO.no60=false}
 AUTO.cap=AUTO.m30?30:0;
 const H=GRAPHICS_PRESETS.HIGH,keep={sprite8:S.sprite8,char3d:S.char3d,portalView:S.portalView,msaa:false}; /* v1 r90: MSAA fica fora do AUTO */
 if(fromUser||!o){AUTO.applying=true;try{const v={...H,...keep};
   /* mesmos efeitos do ALTO, pelo caminho normal do preset (sem os campos que o AUTO controla, aplicados abaixo) */
   const fx={};for(const k of ['bloom','refl','lampLighting','lampCount','cloudQ','grassQ','waterQ','fxWet','fxGlow','fxPaint','fxWin','fxSurf'])fx[k]=v[k];
   const oldLamp=S.lampLighting,oldBloom=S.bloom;Object.assign(S,fx);try{waterQApply()}catch(e){}try{shfxApply();fxUI()}catch(e){}if(oldLamp!==S.lampLighting)try{refreshLampLighting()}catch(e){}
   try{syncMenu();cfgUI()}catch(e){}}finally{AUTO.applying=false}}
 autoReset();autoApply(!played);autoSave()}
function autoDisable(){AUTO.on=false;AUTO.cap=0;AUTO.locks.clear();autoSave();try{graphicsPresetUI()}catch(e){}}
function autoReset(){AUTO.win.length=0;AUTO.busy.length=0;AUTO.wT0=0;AUTO.slowN=0;AUTO.botSlow=0;AUTO.goodT=0;AUTO.grace=2.5;AUTO.trial=null;AUTO.fast30=0}
function autoRecal(){const o=autoLoad();if(o&&o.dev){delete o.dev[autoSig()];try{localStorage.setItem(AUTO.LS,JSON.stringify(o))}catch(e){}}
 AUTO.locks.clear();AUTO.ban={};AUTO.backoff=15;AUTO.ceilStep=0;AUTO.ceilRes=100;AUTO.no60=false;AUTO.hist.length=0;AUTO.lastRaise=null;AUTO.cpu=false;AUTO.cpuUntil=0;AUTO.ban30=0;AUTO.step=0;AUTO.res=100;AUTO.m30=false;AUTO.cap=0;
 autoEnable(true);for(const id of Object.keys(AUTO_ID2K))autoLockUI(id);
 try{toast(autoT('GRÁFICO AUTO RECALIBRANDO','AUTO GRAPHICS RECALIBRATING'))}catch(e){}}
/* ---------- medição ---------- */
function autoPlaying(){try{return played&&running&&!menuOpen&&!cfgOpen&&!cmdsOpen&&!BENCH.active&&$('#loading').hidden&&!document.hidden&&!PROLOGUE.cut&&!STORYINTRO.active&&!STORYEND.active&&!STORYFAIL.active&&!TIMEJUMP.busy&&!(typeof NAV!=='undefined'&&NAV.open)&&!(typeof PHOTO!=='undefined'&&PHOTO.on)}catch(e){return false}}
const autoMed=a=>{const b=a.slice().sort((x,y)=>x-y);return b.length?b[b.length>>1]:0};
function autoTarget(){const L=S.fpsLimit;if(L&&L<60)return L;return AUTO.m30?30:60}
function autoFrame(now,busy){if(!AUTO.on)return;const play=autoPlaying();
 if(!play||!AUTO.lastPlay){AUTO.lastPlay=play;AUTO.last=now;if(!play){AUTO.win.length=0;AUTO.busy.length=0;AUTO.wT0=0}else AUTO.grace=Math.max(AUTO.grace,2.5);return}
 const dt=now-AUTO.last;AUTO.last=now;if(dt<=0||dt>1000){AUTO.win.length=0;AUTO.wT0=0;return}
 if(AUTO.grace>0){AUTO.grace-=dt/1000;AUTO.wT0=0;AUTO.win.length=0;AUTO.busy.length=0;return}
 if(!AUTO.wT0)AUTO.wT0=now;AUTO.win.push(dt);AUTO.busy.push(busy);
 if(now-AUTO.wT0>=3000){const n=AUTO.win.length,med=autoMed(AUTO.win),bm=autoMed(AUTO.busy);AUTO.win.length=0;AUTO.busy.length=0;AUTO.wT0=0;if(n>=AUTO.minN)autoWindow(med,bm)}}
function autoBanned(){const b=AUTO.ban[AUTO.step+'|'+AUTO.res+'|'+AUTO.m30];return b&&b>performance.now()}
function autoChange(){AUTO.log.push([Math.round(performance.now()/100)/10,AUTO.step,AUTO.res,AUTO.m30?30:60,AUTO.verdict,Math.round(AUTO.lastMed)]);if(AUTO.log.length>60)AUTO.log.shift();AUTO.lastChange=performance.now();AUTO.dirty=true;autoReset();autoApply(false)}
function autoWindow(med,busy){const T=1000/autoTarget(),now=performance.now();AUTO.lastMed=med;
 const slow=med>1.15*T,very=med>1.7*T,fast=med<1.05*T;
 AUTO.hist.push([now,fast?1:0,busy]);while(AUTO.hist.length&&now-AUTO.hist[0][0]>AUTO.UP_MS)AUTO.hist.shift();
 /* resultado da última mudança */
 const tr=AUTO.trial;if(tr){AUTO.trial=null;
  if(tr.kind==='res'&&!(med<tr.med*.93)&&slow){AUTO.cpu=true;AUTO.cpuUntil=now+15*60000;/* v1 r73: veredito CPU vale 15 min e fica guardado (cada teste de resolução redimensiona o canvas) */AUTO.verdict='CPU';AUTO.res=tr.res;autoLower(true);return}
  if(tr.kind==='res'&&med<tr.med*.93)AUTO.verdict='GPU';
  if(tr.kind==='up'&&med>1.12*T){AUTO.ceilStep=Math.max(AUTO.ceilStep,tr.step);AUTO.ceilRes=Math.min(AUTO.ceilRes,tr.res);AUTO.lastRaise=null;AUTO.ban[tr.key]=now+20*60000;AUTO.backoff=Math.min(600,AUTO.backoff*2);AUTO.step=tr.step;AUTO.res=tr.res;AUTO.m30=tr.m30;AUTO.cap=AUTO.m30?30:0;autoChange();return}
  if(tr.kind==='up30'&&med>1.12*(1000/60)){AUTO.m30=true;AUTO.cap=30;AUTO.ban30=now+10*60000;AUTO.no60=true;autoChange();return}}
 if(AUTO.cpu&&now>AUTO.cpuUntil)AUTO.cpu=false;
 /* em 30 FPS: o quadro cabe folgado em 60? */
 if(AUTO.m30){if(!AUTO.no60&&busy<.55*(1000/60)&&now>AUTO.ban30){AUTO.fast30+=3;if(AUTO.fast30>=AUTO.UP_MS/1000){AUTO.fast30=0;AUTO.trial={kind:'up30'};AUTO.m30=false;AUTO.cap=0;autoChange();AUTO.trial={kind:'up30'}}}else AUTO.fast30=0}
 if(slow){AUTO.goodT=0;AUTO.slowN++;if(very||AUTO.slowN>=2){AUTO.slowN=0;autoLower(false)}return}
 AUTO.slowN=0;if(!AUTO.m30&&autoCanRaise(now,T))autoRaise()}
/* v1 r96: só sobe com 5 min seguidos de folga (90% das janelas na meta e o trabalho do quadro ≤ 70% do tempo dele),
   5 min depois da última mudança e nunca acima do teto aprendido (uma subida que caiu em até 5 min) */
function autoCanRaise(now,T){if(now-AUTO.lastChange<AUTO.UP_MS)return false;const H=AUTO.hist;if(H.length<80||now-H[0][0]<AUTO.UP_MS*.9)return false;
 let f=0;const b=[];for(const h of H){f+=h[1];b.push(h[2])}if(f<H.length*.9)return false;b.sort((x,y)=>x-y);return b[Math.floor(b.length*.8)]<=.7*T} /* 80% das janelas com folga */
function autoLower(fromCpu){const resLocked=AUTO.locks.has('renderScale'),floor=autoResFloor();
 const LR=AUTO.lastRaise;if(LR&&performance.now()-LR.t<AUTO.UP_MS){AUTO.lastRaise=null;AUTO.ceilStep=Math.max(AUTO.ceilStep,LR.step);AUTO.ceilRes=Math.min(AUTO.ceilRes,LR.res);AUTO.dirty=true} /* subida não aguentou: vira teto */
 if(!fromCpu&&!AUTO.cpu&&!resLocked&&AUTO.res>floor){const prev={kind:'res',med:AUTO.lastMed,res:AUTO.res};AUTO.res-=10;autoChange();AUTO.trial=prev;return}
 if(AUTO.step<AUTO_SAFE_MAX){AUTO.step++;autoChange();return}
 if(AUTO.step===AUTO_SAFE_MAX&&S.shadows&&!AUTO.locks.has('optShadows')){AUTO.step=AUTO_MAX;AUTO.pendShadow=true;AUTO.dirty=true;autoApply(false);} /* sombras saem na próxima transição */
 if(!AUTO.m30){AUTO.botSlow++;if(AUTO.botSlow>=3){AUTO.botSlow=0;AUTO.m30=true;AUTO.cap=30;autoChange()}}}
function autoRaise(){if(autoBanned())return;const tr={kind:'up',step:AUTO.step,res:AUTO.res,m30:AUTO.m30};
 AUTO.lastRaise={t:performance.now(),step:AUTO.step,res:AUTO.res};
 if(!AUTO.cpu&&AUTO.res<AUTO.ceilRes&&AUTO.res<100&&!AUTO.locks.has('renderScale')){AUTO.res+=10}
 else if(AUTO.step>AUTO.ceilStep){if(AUTO.step===AUTO_MAX){AUTO.step--;AUTO.pendShadow=true;AUTO.dirty=true;autoApply(false);return} /* religar sombras também só na transição */
  AUTO.step--}
 else{AUTO.lastRaise=null;return}
 tr.key=AUTO.step+'|'+AUTO.res+'|'+AUTO.m30;autoChange();AUTO.trial=tr}
/* transição (loading, porta): aplica o que recompila */
function autoTransition(){if(!AUTO.on)return;AUTO.pendShadow=false;autoApply(true)}
/* ---------- ganchos ---------- */
{let bT=0;const fu=update;update=function(){const t=performance.now();try{return fu.apply(this,arguments)}finally{bT=performance.now()-t}};
 const fr=render;render=function(){if(AUTO.resQ!=null){const v=AUTO.resQ;AUTO.resQ=null;AUTO.applying=true;try{autoCtlSet('renderScale',v)}catch(e){}finally{AUTO.applying=false}}const t=performance.now();try{return fr.apply(this,arguments)}finally{const n=performance.now();try{autoFrame(n,bT+(n-t))}catch(e){console.warn('[auto]',e)}bT=0}}}
{const f0=warmInitialViews;warmInitialViews=async function(){try{autoTransition()}catch(e){}return f0.apply(this,arguments)}}
{const f0=doorEnter;doorEnter=function(){try{autoTransition()}catch(e){}return f0.apply(this,arguments)}}
{const f0=doorExit;doorExit=function(){try{autoTransition()}catch(e){}return f0.apply(this,arguments)}}
/* salva o nível depois de 60 s parado */
setInterval(()=>{if(AUTO.on&&AUTO.dirty&&performance.now()-AUTO.lastChange>60000){AUTO.dirty=false;autoSave()}},5000);
/* ---------- interface ---------- */
function autoLockUI(id){const el=document.getElementById(id);if(!el)return;const lab=el.closest('label')||document.querySelector('label[for="'+id+'"]');if(!lab)return;
 let s=lab.querySelector('.auto-lock');const on=AUTO.on&&AUTO.locks.has(id);if(on&&!s){s=document.createElement('span');s.className='auto-lock';s.textContent=' 🔒';s.title=autoT('Travado por você (o AUTO não mexe). RECALIBRAR destrava.','Locked by you (AUTO leaves it). RECALIBRATE unlocks.');lab.appendChild(s)}else if(!on&&s)s.remove()}
function autoStatus(){const T=autoTarget(),st=AUTO.step+'/'+AUTO_MAX,lk=AUTO.locks.size;
 return autoT('AUTO · meta '+T+' FPS · degrau '+st+' · resolução '+Math.min(100,AUTO.res)+'%'+(AUTO.verdict!=='-'?' · gargalo '+AUTO.verdict:'')+(AUTO.m30?' · travado em 30':'')+(AUTO.pendShadow?' · sombras na próxima porta/loading':'')+(lk?' · '+lk+' travado(s) 🔒':''),
  'AUTO · target '+T+' FPS · step '+st+' · resolution '+Math.min(100,AUTO.res)+'%'+(AUTO.verdict!=='-'?' · bottleneck '+AUTO.verdict:'')+(AUTO.m30?' · locked at 30':'')+(AUTO.pendShadow?' · shadows at next door/loading':'')+(lk?' · '+lk+' locked 🔒':''))}
(function autoUI(){const row=document.querySelector('.graphics-preset-actions');if(!row||document.getElementById('graphicsAuto'))return;
 const b=document.createElement('button');b.className='btn graphics-preset';b.type='button';b.id='graphicsAuto';b.setAttribute('aria-pressed','false');b.textContent='AUTO';row.prepend(b);
 b.addEventListener('click',()=>{if(BENCH.active)return;autoEnable(true)});
 const st=document.getElementById('graphicsPresetStatus');const rc=document.createElement('button');rc.className='btn';rc.type='button';rc.id='graphicsAutoRecal';rc.textContent='RECALIBRAR AUTO';rc.hidden=true;rc.style.cssText='margin:6px 0 0;padding:8px 12px;font-size:14px';
 if(st)st.after(rc);rc.addEventListener('click',()=>autoRecal());
 const help=document.createElement('p');help.className='graphics-preset-help';help.textContent='AUTO ajusta sozinho para manter 60 FPS e lembra o nível deste aparelho. Controle que você mexer fica travado no seu valor.';const h0=document.querySelector('.graphics-preset-help');if(h0)h0.before(help)})();
{const f0=graphicsPresetUI;graphicsPresetUI=function(){const r=f0.apply(this,arguments);const b=document.getElementById('graphicsAuto'),rc=document.getElementById('graphicsAutoRecal');
  if(b)b.setAttribute('aria-pressed',String(!!AUTO.on));if(rc)rc.hidden=!AUTO.on;
  if(AUTO.on){for(const x of document.querySelectorAll('[data-graphics-preset]'))x.setAttribute('aria-pressed','false');const s=document.getElementById('graphicsPresetStatus');if(s)s.textContent=autoStatus()}
  for(const id of Object.keys(AUTO_ID2K))autoLockUI(id);return r}}
{const f0=graphicsPresetApply;graphicsPresetApply=function(name){if(AUTO.on&&!BENCH.active)autoDisable();return f0.apply(this,arguments)}}
/* controle mexido pelo jogador com o AUTO ligado = travado */
{const p=document.getElementById('cfg-panel-3');if(p){const lock=e=>{if(!AUTO.on||AUTO.applying||BENCH.active||(typeof DBGK!=='undefined'&&DBGK.gfxApplying))return;const id=e.target&&e.target.id;if(!id||!AUTO_ID2K[id])return;if(!AUTO.locks.has(id)){AUTO.locks.add(id);autoSave();autoLockUI(id);try{graphicsPresetUI()}catch(_){}}};
  p.addEventListener('input',lock,true);p.addEventListener('change',lock,true)}}
/* MONITOR e DEBUG */
/* v1 r92 (José): linha AUTO saiu da grade CENA e fica logo abaixo dela, embaixo da linha da GPU (#mAuto), com quebra de linha: degrau, resolução,
   gargalo e o que o AUTO mudou em relação ao ALTO (🔒 = travado pelo jogador) */
const AUTO_MON_L={traffic:['trânsito','traffic'],peds:['pedestres','peds'],drawDistance:['distância','draw dist.'],objectDistance:['objetos','objects'],shadowDistance:['dist. sombra','shadow dist.'],
 shadowQuality:['qualid. sombra','shadow qual.'],poleShadows:['sombra postes','pole shadows'],detailedShadows:['sombras detalhadas','detailed shadows'],shadows:['sombras','shadows'],renderScale:['resolução','resolution'],
 cloudQ:['nuvens','clouds'],grassQ:['grama','grass'],waterQ:['água','water'],refl:['reflexo poças','puddle refl.'],bloom:['bloom','bloom']};
function autoMonText(){const en=S.lang==='en';if(!AUTO.on)return en?'off':'desligado';const H=GRAPHICS_PRESETS.HIGH,ch=[];
 for(const k in AUTO_K){if(!(k in H)||S[k]===H[k])continue;const v=S[k],L=AUTO_MON_L[k]||[k,k];const lk=AUTO.locks.has(AUTO_K[k][0])?' 🔒':'';
  ch.push(L[en?1:0]+' '+(v===true?'on':v===false?'off':v)+(typeof v==='number'&&/Distance|renderScale/.test(k)?(k==='renderScale'?'%':''):'')+lk)}
 return (en?'step ':'degrau ')+AUTO.step+'/'+AUTO_MAX+' · '+Math.min(100,AUTO.res)+'%'+(AUTO.verdict!=='-'?(en?' · bottleneck ':' · gargalo ')+AUTO.verdict:'')+(AUTO.m30?(en?' · locked 30':' · travado 30'):'')+(AUTO.pendShadow?(en?' · shadows at next loading':' · sombras no próximo loading'):'')
  +((AUTO.ceilStep>0||AUTO.ceilRes<100||AUTO.no60)?(en?' · ceiling ':' · teto ')+AUTO.ceilStep+'/'+AUTO_MAX+(AUTO.ceilRes<100?' '+AUTO.ceilRes+'%':'')+(AUTO.no60?' 30fps':''):'')
  +(ch.length?' — '+(en?'changed: ':'mudou: ')+ch.join(', '):(en?' — same as HIGH':' — igual ao ALTO'))}
{const f0=monKV;monKV=function(id,rows){if(id==='mScene'){const e=document.getElementById('mAuto');if(e){const t=autoMonText();if(e.textContent!==t)e.textContent=t}}return f0.call(this,id,rows)}}
try{if(typeof dkWrap==='function')dkWrap('autoFrame',['Gráfico AUTO','AUTO graphics'])}catch(e){}
/* ---------- partida: padrão para todos (pedido do José, v1 r67) ---------- */
(function autoBoot(){const o=autoLoad();AUTO.sig=autoSig();if(o&&Array.isArray(o.locks))for(const id of o.locks)AUTO.locks.add(id);
 if(o&&o.on===false){AUTO.on=false;return}
 try{autoEnable(false)}catch(e){console.warn('[auto]',e)}})();
/* v1 r67: pré-carga das variantes de LOD com dither (js/12 lodSoftBind). Mexer em OBJECT/DRAW DISTANCE (o AUTO mexe, o jogador
   também) leva chunks para outras faixas de LOD e o clone com dither de um material que ainda não tinha passado por isso
   compilava no meio do jogo (achado no teste do AUTO: MeshBasic com mapa do lote "mid"). Agora todos os clones de todos os
   chunks são compilados no loading, junto das vistas iniciais. */
function lodDitherPreload(){const seen=new Map(),px=PL.x,pz=PL.z;
 for(const ch of city.chunks.values()){try{if(!ch._lodFade){const d=Math.hypot(Math.max(ch.x0-px,0,px-ch.x1),Math.max(ch.z0-pz,0,pz-ch.z1));chunkLod(ch,d,true)}}catch(e){}
  const F=ch._lodFade;if(!F)continue;for(const k of ['near','mid','windows','far'])for(const s of F[k]||[]){const key=s.srcMat.uuid+'|'+(s.mesh.isInstancedMesh?1:0)+'|'+(s.mesh.castShadow?1:0);if(!seen.has(key))seen.set(key,s)}}
 const tmp=[];for(const s of seen.values()){const o=s.mesh.isInstancedMesh?new THREE.InstancedMesh(s.mesh.geometry,s.ditherMat,1):new THREE.Mesh(s.mesh.geometry,s.ditherMat);
  o.frustumCulled=false;o.position.set(0,-9999,0);o.castShadow=s.mesh.castShadow;o.receiveShadow=s.mesh.receiveShadow;o.layers.mask=s.mesh.layers.mask;scene.add(o);tmp.push(o)}
 try{renderer.compile(scene,camera)}catch(e){console.warn('[lodDither]',e)}finally{for(const o of tmp){scene.remove(o);if(o.isInstancedMesh)o.dispose()}}
 return seen.size}
{const f0=warmInitialViews;warmInitialViews=async function(){try{if(city&&city.chunks&&!ROOM_STAGE.mode)LOADP_DITHER=lodDitherPreload()}catch(e){console.warn(e)}return f0.apply(this,arguments)}}
var LOADP_DITHER=0;
setInterval(()=>{if(!AUTO.on||!cfgOpen)return;const s=document.getElementById('graphicsPresetStatus');if(s){const t=autoStatus();if(s.textContent!==t)s.textContent=t}},1000); /* status ao vivo com o menu aberto */
