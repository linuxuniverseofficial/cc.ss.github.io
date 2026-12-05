'use strict';
/* ================= v1 r60: MEDIÇÃO (carregamento + teste seletivo do benchmark) =================
   1) CARREGAMENTO: tempo de cada passo do último loading (GENP do generateCity + quarteirões + GPU + vistas) e a maior
      travada da tela. Aparece no painel DEBUG (seção CARREGAMENTO) e em LOADP.last no console.
   2) TESTE SELETIVO (BSEL): depois das 5 ondas do benchmark, a câmera para num ponto fixo da rua, a hora e o clima congelam,
      e cada sistema do DEBUG e cada opção gráfica é desligado sozinho por alguns segundos. Entre um e outro, tudo ligado de novo
      (base). Custo do item = média das duas bases vizinhas − medição com ele desligado (desconta a variação lenta da cena).
      Ruído = diferença entre as duas bases; ganho menor que 2× o ruído vira "incerto". Resultado: tabela "o que mais pesa
      neste aparelho" na tela de resultados e no .txt exportado. */
const LOADP={last:null,cur:null,lt:[]};
const lpT=(pt,en)=>S.lang==='en'?en:pt;
try{new PerformanceObserver(l=>{if(!LOADP.cur)return;for(const e of l.getEntries())LOADP.cur.lt.push(e.duration)}).observe({entryTypes:['longtask']})}catch(e){} /* travadas > 50 ms (Chrome) */
{const f0=generateCity;generateCity=async function(){LOADP.cur={t0:performance.now(),ch:{n:0,ms:0,max:0,key:''},lt:[],gpu:0,views:0};return await f0.apply(this,arguments)}}
{const f0=buildChunk;buildChunk=function(ci,cj){const C=LOADP.cur;if(!C||!GENP.on)return f0.apply(this,arguments);const t=performance.now();try{return f0.apply(this,arguments)}finally{const d=performance.now()-t;C.ch.n++;C.ch.ms+=d;if(d>C.ch.max){C.ch.max=d;C.ch.key=ci+','+cj}}}}
{const f0=warmCityGPU;warmCityGPU=async function(){const t=performance.now();try{return await f0.apply(this,arguments)}finally{if(LOADP.cur)LOADP.cur.gpu+=performance.now()-t}}}
{const f0=warmInitialViews;warmInitialViews=async function(){const t=performance.now();try{return await f0.apply(this,arguments)}finally{const C=LOADP.cur;if(C){C.views+=performance.now()-t;lpClose()}}}}
function lpClose(){const C=LOADP.cur;if(!C)return;LOADP.cur=null;
 const steps=GENP.steps.map(s=>[s[0],s[1]]);steps.push(['GPU: texturas, shaders e personagens',C.gpu],['primeiras vistas (desenho inicial)',C.views]);
 const lt=C.lt;LOADP.last={total:performance.now()-C.t0,steps,ch:C.ch,freezeMax:lt.length?Math.max(...lt):0,freeze100:lt.filter(x=>x>100).length,ltOk:typeof PerformanceObserver!=='undefined'};
 try{lpPaint()}catch(e){}}
const LP_EN={'início (limpeza e rios)':'start (cleanup and rivers)','quadras fundidas e faixas':'merged blocks and lanes','materiais e texturas da cidade':'city materials and textures',
 'chão e mar':'ground and sea','plano dos quarteirões e especiais':'block plan and specials','mundo (orla, pontes, ilhas)':'world (shore, bridges, islands)','minimapa e poças':'minimap and puddles',
 'quarteirões (montagem)':'blocks (assembly)','torres, estacionamentos e final':'pylons, parking and wrap-up','HLOD (cidade distante)':'HLOD (distant city)',
 'GPU: texturas, shaders e personagens':'GPU: textures, shaders and characters','primeiras vistas (desenho inicial)':'first views (initial drawing)'};
function lpPaint(){const box=document.getElementById('dkLoad');if(!box)return;const L=LOADP.last;
 if(!L){box.innerHTML=`<div class="dkn">${lpT('Gere uma cidade para medir.','Generate a city to measure.')}</div>`;return}
 const rows=L.steps.slice().sort((a,b)=>b[1]-a[1]).map(([n,ms])=>`<div class="dkr"><label>${lpT(n,LP_EN[n]||n)}</label><span class="ms${ms>1500?' hot':''}">${(ms/1000).toFixed(2)} s</span></div>`).join('');
 box.innerHTML=`<div class="dkn">${lpT('Total','Total')}: <b>${(L.total/1000).toFixed(1)} s</b> · ${lpT('quarteirões','blocks')}: ${L.ch.n} (${lpT('o mais lento','slowest')} ${L.ch.key} = ${Math.round(L.ch.max)} ms)`+
  (L.ltOk?` · ${lpT('maior travada da tela','longest screen freeze')}: <b>${Math.round(L.freezeMax)} ms</b> (${L.freeze100}× > 100 ms)`:'')+`</div>`+rows}
/* seção no painel DEBUG */
{const f0=dkBuild;dkBuild=function(){const had=!!DBGK.el,d=f0.apply(this,arguments);if(!had&&d&&!d.querySelector('#dkLoad')){const det=document.createElement('details');det.className='dkd';
  det.innerHTML=`<summary>${lpT('CARREGAMENTO (último)','LOADING (last)')}</summary><div id="dkLoad"></div>`;d.appendChild(det);lpPaint()}return d}}

/* ================= TESTE SELETIVO DO BENCHMARK ================= */
const BSEL={want:true,active:false,done:false,list:[],i:0,st:'',t:0,win:null,B:[],R:[],dkWas:null,cam:null,tod:1230,
 T:{base0:4,base0m:5,vw:2.5,offS:3,offM:5,onS:2,baseM:4}};
const BSEL_GFX=[['renderScale','min'],['optFsr',false],['drawDistance','min'],['objectDistance','min'],['shadowDistance','min'],['shadowQuality','min'],['cloudQ','min'],['waterQ','min'],
 ['optShadows',false],['optDetailedShadows',false],['optPoleShadows',false],['optBloom',false],['optRefl',false],['fxWet',false],['fxGlow',false],['fxPaint',false],['fxWin',false],['fxSurf',false],['optLampLighting',false],['optMobLite',true]];
function bselCtlSet(el,v){if(el.type==='checkbox')el.checked=!!v;else el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}
function bselCtlGet(el){return el.type==='checkbox'?el.checked:el.value}
function bselCheap(el,want){if(el.type==='checkbox')return want;if(el.type==='range')return el.min;if(el.tagName==='SELECT'){let best=null,bv=Infinity;for(const o of el.options){const n=parseFloat(o.value);const v=Number.isFinite(n)?n:Infinity;if(best===null||v<bv){best=o.value;bv=v}}return best}return null}
function bselBuild(){const L=[];
 for(const d of DBGK_DEF){const k=d[0];if(k==='mini'||k==='interiores')continue;L.push({kind:'sys',k,name:dkT(d[1],d[2]),grp:dkT('sistema','system')})}
 for(const [id,want] of BSEL_GFX){const el=document.getElementById(id);if(!el||el.disabled)continue;const cheap=bselCheap(el,want);const cur=bselCtlGet(el);if(cheap===null||String(cheap)===String(cur))continue;
  const lab=(DK_GFX.find(g=>g[0]===id)||[id,id,id]);let what=el.type==='checkbox'?(want?dkT('ligar','turn on'):dkT('desligar','turn off')):dkT('no mínimo','at minimum');
  L.push({kind:'gfx',id,el,was:cur,cheap,name:dkT(lab[1],lab[2])+' · '+what,grp:dkT('gráfico','graphics')})}
 return L}
function bselStart(){BSEL.active=true;BSEL.done=false;BSEL.list=bselBuild();BSEL.i=0;BSEL.B=[];BSEL.R=[];BSEL.st='base0';BSEL.t=0;BSEL.win=null;
 BSEL.dkWas={...DBGK.k};for(const d of DBGK_DEF)if(DBGK.k[d[0]])dkSet(d[0],false); /* tudo ligado durante o teste; volta como estava no fim */
 if(BENCH.wave){try{benchClearWave(BENCH.wave)}catch(e){}BENCH.wave=null}BENCH.camPolice=null;
 /* câmera fixa na rua do benchmark olhando para o centro da cidade */
 const E=city.ext,f=BENCH.focus,dx=E/2-f.x,dz=E/2-f.z,l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l,gy=groundY(f.x,f.z);
 BSEL.cam0=BSEL.cam={p:new THREE.Vector3(f.x-ux*6,gy+5.5,f.z-uz*6),t:new THREE.Vector3(f.x+ux*80,gy+3,f.z+uz*80)};BSEL.base0=null;
 const tot=BSEL.T.base0+BSEL.T.base0m+BSEL.list.length*(BSEL.T.vw+BSEL.T.offS+BSEL.T.offM+BSEL.T.onS+2*BSEL.T.baseM);BSEL.total=tot;BSEL.el=0;
 $('#benchStage').textContent=dkT('TESTE SELETIVO · preparando','SELECTIVE TEST · preparing')}
function bselApply(test,off){try{if(test.kind==='sys')dkSet(test.k,off);else bselCtlSet(test.el,off?test.cheap:test.was)}catch(e){console.warn('[bsel]',e)}}
function bselStat(w){if(!w||!w.length)return null;const med=a=>{a=a.filter(Number.isFinite).sort((x,y)=>x-y);return a.length?a[a.length>>1]:null};
 return{ft:med(w.map(s=>s.ft)),cpu:med(w.map(s=>s.cpu)),gpu:med(w.map(s=>s.gpu)),draw:med(w.map(s=>s.draw)),n:w.length}}
function bselSample(s){if(!BSEL.win||!(s.fps>0))return;const ft=1000/s.fps;BSEL.win.push({ft,cpu:Number.isFinite(s.cpu)?s.cpu/100*ft:NaN,gpu:Number.isFinite(s.gpu)?s.gpu/100*ft:NaN,draw:s.draw})}
/* v1 r61 (José): a câmera mira no que está sendo testado (céu, água, pedestres, carros, chão, horizonte...). Como a vista muda,
   cada item tem a PRÓPRIA base antes e depois (mesma câmera): custo = média das 2 bases − medição sem o item. */
const BSEL_VIEW={ceu:'sky',nuvens:'sky',cloudQ:'sky',clima:'ground',agua:'water',waterQ:'water',peds:'ped',carros:'car',bichos:'pet',colet:'pick',
 chao:'ground',optShadows:'ground',optDetailedShadows:'ground',shadowDistance:'ground',shadowQuality:'ground',optRefl:'ground',fxWet:'ground',fxSurf:'ground',
 longe:'high',drawDistance:'high',objectDistance:'high',optPoleShadows:'ground',veg:'street',predios:'street',detalhes:'street'};
function bselView(test){const kind=BSEL_VIEW[test.kind==='sys'?test.k:test.id]||'street',f=BENCH.focus,E=city.ext,V=THREE.Vector3;
 const base=BSEL.cam0,fw=new V().subVectors(base.t,base.p).setY(0).normalize();
 const near=(L,get)=>{let best=null,bd=1e9;for(const o of L){const q=get(o);if(!q)continue;const d=Math.hypot(q[0]-f.x,q[1]-f.z);if(d<bd&&d<220){bd=d;best=q}}return best};
 const orbit=(q,dist,h,th)=>{const dx=q[0]-f.x,dz=q[1]-f.z,l=Math.hypot(dx,dz)||1,gy=groundY(q[0],q[1]);return{p:new V(q[0]-dx/l*dist,gy+h,q[1]-dz/l*dist),t:new V(q[0],gy+(th||1),q[1])}};
 let q;
 if(kind==='sky')return{p:base.p.clone(),t:base.p.clone().addScaledVector(fw,40).add(new V(0,38,0))};
 if(kind==='ground')return{p:base.p.clone(),t:new V(base.p.x+fw.x*14,groundY(base.p.x+fw.x*14,base.p.z+fw.z*14),base.p.z+fw.z*14)};
 if(kind==='high'){const p=base.p.clone();p.y+=38;return{p,t:p.clone().addScaledVector(fw,400).setY(p.y-30)}}
 if(kind==='water'){q=null;let bd=1e9;for(let r=20;r<=600&&!q;r+=20)for(let a=0;a<6.283;a+=.35){const x=f.x+Math.cos(a)*r,z=f.z+Math.sin(a)*r;if(x>-200&&x<E+200&&z>-200&&z<E+200&&inWater(x,z)){q=[x,z];break}}
  if(q)return orbit(q,28,9,0)}
 if(kind==='ped'){q=near(peds,o=>o.sp&&o.sp.parent&&!o.dead?[o.x,o.z]:null);if(q)return orbit(q,9,3,1.2)}
 if(kind==='car'){q=near(vehicles,o=>o.alive&&o!==PL.car?[o.x,o.z]:null);if(q)return orbit(q,13,4.5,1)}
 if(kind==='pet'){q=near(ANIM.list,o=>o.sp&&!o.dead?[o.x,o.z]:null);if(q)return orbit(q,7,2.5,.5)}
 if(kind==='pick'){q=near(pickups,o=>o.g&&o.g.parent?[o.x,o.z]:null);if(q)return orbit(q,6,3,0)}
 return{p:base.p.clone(),t:base.t.clone()}}
function bselTick(dt){
 DN.tod=(BSEL.tod-dt+1440)%1440;const storm=WX.stormCell;if(storm){storm.fading=false;storm.s=.55;storm.max=1;storm.life=10000;storm.age=1}
 for(const k in keys)keys[k]=false;GUN.firing=false;
 BSEL.t+=dt;BSEL.el+=dt;const T=BSEL.T,test=BSEL.list[BSEL.i];
 const go=(st)=>{BSEL.st=st;BSEL.t=0};
 /* acomodação adaptativa: ligar/desligar opção pode compilar shader (travada de vários segundos no celular); só mede depois que
    ficou 1 s sem programa novo (limite: +8 s). */
 const pc=renderer.info.programs?renderer.info.programs.length:0;if(pc!==BSEL.pc){BSEL.pc=pc;BSEL.pcT=0}else BSEL.pcT=(BSEL.pcT||0)+dt;
 const calm=x=>BSEL.t>=x&&(BSEL.pcT>=1||BSEL.t>=x+8);
 const next=()=>{const nx=BSEL.list[BSEL.i];if(!nx)return false;BSEL.cam=bselView(nx);go('vw');return true};
 if(BSEL.st==='base0'&&calm(T.base0)){BSEL.win=[];go('base0m')}
 else if(BSEL.st==='base0m'&&BSEL.t>=T.base0m){BSEL.base0=bselStat(BSEL.win);BSEL.win=null;if(!next())return bselEnd()}
 else if(BSEL.st==='vw'&&calm(T.vw)){BSEL.win=[];go('bA')}
 else if(BSEL.st==='bA'&&BSEL.t>=T.baseM){test.bA=bselStat(BSEL.win);BSEL.win=null;bselApply(test,true);go('offS')}
 else if(BSEL.st==='offS'&&calm(T.offS)){BSEL.win=[];go('offM')}
 else if(BSEL.st==='offM'&&BSEL.t>=T.offM){test.off=bselStat(BSEL.win);BSEL.win=null;bselApply(test,false);go('onS')}
 else if(BSEL.st==='onS'&&calm(T.onS)){BSEL.win=[];go('bB')}
 else if(BSEL.st==='bB'&&BSEL.t>=T.baseM){test.bB=bselStat(BSEL.win);BSEL.win=null;bselResult(BSEL.i);BSEL.i++;if(!next())return bselEnd()}
 const cur=BSEL.list[BSEL.i];
 if(Math.floor(BSEL.el*4)!==Math.floor((BSEL.el-dt)*4)){
  $('#benchProgress').style.width=Math.min(100,BSEL.el/BSEL.total*100).toFixed(1)+'%';
  $('#benchStage').textContent=(BSEL.st.startsWith('base0')?dkT('TESTE SELETIVO · BASE (tudo ligado)','SELECTIVE TEST · BASELINE (all on)'):dkT('TESTE SELETIVO','SELECTIVE TEST')+' '+(BSEL.i+1)+'/'+BSEL.list.length+' · '+(cur?cur.name:''));
  const b=BSEL.base0,left=Math.max(0,BSEL.total-BSEL.el);
  $('#benchLive').textContent=dkT('base','baseline')+' '+(b&&b.ft?(1000/b.ft).toFixed(1):'--')+' FPS · '+(BSEL.st.startsWith('off')?dkT('item desligado','item off'):dkT('tudo ligado','all on'))+' · '+dkT('faltam','left')+' '+Math.floor(left/60)+':'+String(Math.floor(left%60)).padStart(2,'0')}}
function bselResult(i){const t=BSEL.list[i],a=t.bA,b=t.bB,o=t.off;if(!a||!b||!o||!a.ft||!b.ft||!o.ft){t.res=null;return}
 const avg=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)?(x+y)/2:NaN,base={ft:avg(a.ft,b.ft),cpu:avg(a.cpu,b.cpu),gpu:avg(a.gpu,b.gpu),draw:avg(a.draw,b.draw)};
 const noise=Math.abs(a.ft-b.ft),gain=base.ft-o.ft;
 t.res={base,gain,cpu:base.cpu-o.cpu,gpu:base.gpu-o.gpu,draw:base.draw-o.draw,noise,fpsOn:1000/base.ft,fpsOff:1000/o.ft,conf:gain>Math.max(.25,2*noise)?2:gain>noise?1:0};BSEL.R.push(t)}
function bselEnd(){BSEL.active=false;BSEL.done=true;BSEL.win=null;bselRestore();benchFinish('complete')}
function bselRestore(){for(const t of BSEL.list)if(t.kind==='gfx')try{if(String(bselCtlGet(t.el))!==String(t.was))bselCtlSet(t.el,t.was)}catch(e){}
 if(BSEL.dkWas){for(const d of DBGK_DEF){const k=d[0];if(!!DBGK.k[k]!==!!BSEL.dkWas[k])dkSet(k,!!BSEL.dkWas[k])}BSEL.dkWas=null}}
function bselRows(){return BSEL.R.slice().sort((x,y)=>y.res.gain-x.res.gain)}
const bselConf=c=>c===2?dkT('alta','high'):c===1?dkT('média','medium'):dkT('incerto','uncertain');
const bselMs=v=>Number.isFinite(v)?(v>=0?'+':'')+v.toFixed(2):'n/d';
function bselPaint(){let box=document.getElementById('benchSel');const card=$('#benchResults .card');if(!card)return;
 if(!box){box=document.createElement('div');box.id='benchSel';const tb=card.querySelector('.bench-table');tb.after(box)}
 if(!BSEL.R.length){box.innerHTML='';return}
 const R=bselRows();const b0=BSEL.base0;
 box.innerHTML=`<h3 style="margin:6px 0">${dkT('O QUE MAIS PESA NESTE APARELHO','WHAT WEIGHS THE MOST ON THIS DEVICE')}</h3>
 <p style="margin:0 0 6px;font-size:12px;opacity:.85">${dkT('Câmera fixa, hora e chuva congeladas. Cada item foi desligado sozinho; ganho = quanto o quadro ficou mais rápido sem ele (ms por quadro). Base com tudo ligado:','Fixed camera, frozen time and rain. Each item was turned off alone; gain = how much faster the frame got without it (ms per frame). Baseline with everything on:')} <b>${b0&&b0.ft?(1000/b0.ft).toFixed(1):'--'} FPS</b>${BSEL.done?'':' · '+dkT('PARCIAL','PARTIAL')}</p>
 <table class="bench-table bsel"><thead><tr><th style="text-align:left">${dkT('Item','Item')}</th><th>FPS</th><th>${dkT('ganho','gain')}</th><th>CPU</th><th>GPU</th><th>${dkT('confiança','confidence')}</th></tr></thead><tbody>`+
 R.map(t=>{const r=t.res;return `<tr style="${r.conf===0?'opacity:.55':''}"><td style="text-align:left">${t.name} <small style="opacity:.6">${t.grp}</small></td><td>${r.fpsOn.toFixed(1)} → ${r.fpsOff.toFixed(1)}</td><td><b>${bselMs(r.gain)}</b></td><td>${bselMs(r.cpu)}</td><td>${bselMs(r.gpu)}</td><td>${bselConf(r.conf)}</td></tr>`}).join('')+`</tbody></table>`}
function bselText(){if(!BSEL.R.length)return'';const b0=BSEL.base0,L=['',dkT('TESTE SELETIVO · O QUE MAIS PESA (ms por quadro ganhos ao desligar o item sozinho)','SELECTIVE TEST · WHAT WEIGHS THE MOST (ms per frame gained by turning the item off alone)'),
 dkT('Câmera fixa, hora 20:30 e chuva congeladas. Base (tudo ligado): ','Fixed camera, 20:30 and rain frozen. Baseline (all on): ')+(b0&&b0.ft?(1000/b0.ft).toFixed(1):'--')+' FPS'+(BSEL.done?'':' · '+dkT('PARCIAL','PARTIAL')),
 dkT('Item','Item').padEnd(58)+'FPS'.padStart(16)+dkT('ganho','gain').padStart(9)+'CPU'.padStart(8)+'GPU'.padStart(8)+'  '+dkT('confiança','confidence')];
 for(const t of bselRows()){const r=t.res;L.push((t.name+' ('+t.grp+')').slice(0,57).padEnd(58)+(r.fpsOn.toFixed(1)+' → '+r.fpsOff.toFixed(1)).padStart(16)+bselMs(r.gain).padStart(9)+bselMs(r.cpu).padStart(8)+bselMs(r.gpu).padStart(8)+'  '+bselConf(r.conf))}
 L.push(dkT('Confiança: alta = ganho > 2× a diferença entre as bases vizinhas (e > 0,25 ms); incerto = dentro do ruído.','Confidence: high = gain > 2× the difference between neighbouring baselines (and > 0.25 ms); uncertain = within noise.'));return L.join('\n')+'\n'}
/* ganchos no benchmark (js/26) */
{const f0=benchTick;benchTick=function(dt){if(BSEL.active){if(BENCH.running)bselTick(dt);return}return f0.apply(this,arguments)}}
{const f0=benchRecord;benchRecord=function(s){if(BSEL.active){bselSample(s);return}return f0.apply(this,arguments)}}
{const f0=benchCamera;benchCamera=function(dt){if(BSEL.active&&BSEL.cam){camera.up.set(0,1,0);if(camera.fov!==66){camera.fov=66;camera.updateProjectionMatrix()}camera.position.copy(BSEL.cam.p);camera.lookAt(BSEL.cam.t);sky.position.copy(camera.position);return}return f0.apply(this,arguments)}}
{const f0=benchFinish;benchFinish=function(reason='complete'){
  if(reason==='complete'&&BENCH.running&&!BSEL.active&&!BSEL.done&&BSEL.want){bselStart();return}
  if(BSEL.active){BSEL.active=false;BSEL.win=null;bselRestore()} /* cancelado no meio: devolve tudo e mostra o parcial */
  const r=f0.apply(this,arguments);try{bselPaint()}catch(e){console.warn('[bsel]',e)}return r}}
{const f0=benchMakeReport;benchMakeReport=function(){return f0.apply(this,arguments)+bselText()}}
{const f0=benchStart;benchStart=function(){const c=document.getElementById('benchSelOn');BSEL.want=!c||c.checked;BSEL.done=false;BSEL.active=false;BSEL.R=[];BSEL.B=[];BSEL.list=[];try{bselPaint()}catch(e){}return f0.apply(this,arguments)}}
{const f0=updateLightning;updateLightning=function(){if(BSEL.active)return;return f0.apply(this,arguments)}} /* relâmpago aleatório = ruído na medição */
/* v1 r62 (José): MONITOR (F3) e DEBUG mostram a versão do WebGL, se o occlusion culling está ativo, o timer da GPU e a placa.
   WebGL 1 = sem occlusion culling (precisa de WebGL2) e sem tempo de GPU. */
const GLINFO={done:false};
function glInfo(){if(GLINFO.done)return GLINFO;GLINFO.done=true;try{const gl=renderer.getContext();GLINFO.v=renderer.capabilities.isWebGL2?2:1;
 let name='';try{const e=gl.getExtension('WEBGL_debug_renderer_info');name=e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}catch(e){}
 GLINFO.gpu=String(name||'?').replace(/^ANGLE \(|\)$/g,'').replace(/\s*\(0x[0-9a-f]+\)/ig,'').replace(/Direct3D11 vs_5_0 ps_5_0,?\s*/,'').replace(/,\s*D3D11.*$/,'').trim();
 GLINFO.timer=!!(GLINFO.v===2&&gl.getExtension('EXT_disjoint_timer_query_webgl2'))}catch(e){GLINFO.v=0;GLINFO.gpu='?'}return GLINFO}
function glOccOn(){try{return!!(OCC.on&&OCC.ok)}catch(e){return false}}
{const f0=monKV;monKV=function(id,rows){if(id==='mScene'){const g=glInfo(),en=S.lang==='en';rows=rows.concat([
  [en?'WebGL Version':'Versão WebGL',String(g.v),g.v<2?'bad':''],[en?'occlusion':'oclusão',glOccOn()?(en?'on':'ligada'):(en?'off':'desligada'),glOccOn()?'':'warn'],
  [en?'GPU timer':'timer GPU',g.timer?(en?'yes':'sim'):(en?'no':'não')],['GPU',g.gpu]])}const r=f0.call(this,id,rows);
  if(id==='mScene'){const el=document.getElementById('mScene'),L=el&&el.lastElementChild;if(L&&L.style.gridColumn!=='1 / -1'){L.style.gridColumn='1 / -1';L.style.alignItems='flex-start';const b=L.querySelector('b');if(b){b.style.whiteSpace='normal';b.style.textAlign='right';b.style.overflowWrap='anywhere';b.style.marginLeft='10px'}}} /* v1 r63: linha da GPU ocupa a largura toda e quebra linha */
  return r}}
function glInfoLine(){const g=glInfo();return 'WebGL '+g.v+' · '+dkT('oclusão ','occlusion ')+(glOccOn()?dkT('ligada','on'):dkT('desligada','off'))+' · '+g.gpu}
{const f0=dkBuild;dkBuild=function(){const had=!!DBGK.el,d=f0.apply(this,arguments);if(!had&&d&&!d.querySelector('#dkGl')){const st=d.querySelector('.dkst');const n=document.createElement('div');n.id='dkGl';n.className='dkn';n.textContent=glInfoLine();if(st)st.after(n);else d.prepend(n)}return d}}
setInterval(()=>{const n=document.getElementById('dkGl');if(n&&DBGK.open){const t=glInfoLine();if(n.textContent!==t)n.textContent=t}},1000);
