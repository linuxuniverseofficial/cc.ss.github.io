/* MIGRAÇÃO three (MIGRATE.md, Fase 0): gabarito de prints + inventário + hash da seed + teste de comportamento.
   Uso: NODE_PATH=/opt/node-tools/node_modules node tools/migrate/snap.cjs <rótulo> [partes]
   partes (vírgula): views,worlds,inv,seed,beh  (padrão: todas)   saída: migrate/<rótulo>/
   Determinístico o quanto dá: Math.random fixo (mulberry32), hora fixa, câmera fixa, celular calado. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const LABEL=process.argv[2]||'agora',PARTS=(process.argv[3]||'views,worlds,inv,seed,beh').split(',');const OUT=path.join(__dirname,'..','..','migrate',LABEL);fs.mkdirSync(OUT,{recursive:true});
const URL=process.env.URL||'http://127.0.0.1:8777/';
async function boot(b,seed){const p=await b.newPage({viewport:{width:960,height:540}});const errs=[];p.on('pageerror',e=>errs.push('PAGE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,300))});
 await p.addInitScript(()=>{let a=1234567;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});
 const ev=(f,a)=>p.evaluate(f,a);await p.goto(URL);await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 await ev(s=>{$('#seed').value=String(s);$('#seedPlay').click()},seed);await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(2000);
 await ev(()=>{const st=document.createElement('style');st.textContent='body.capmode *:not(canvas){visibility:hidden!important} body.capmode canvas{visibility:visible!important}';document.head.appendChild(st);
  CHEAT.hp=true;callOK=()=>false;try{PHONE.notif=false}catch(e){}
  const uc=window.updateCamera;window.CAMOV=null;window.updateCamera=function(dt,s){uc(dt,s);if(window.CAMOV){const c=window.CAMOV;camera.position.set(c[0],c[1],c[2]);camera.lookAt(c[3],c[4],c[5])}};
  window.TOD=t=>{DN.tod=t;updateDayNight(0,true)};window.RAINOFF=()=>{try{WX.rain=0;WX.target=0}catch(e){}};});
 return {p,ev,errs}}
const shot=async(P,name,wait=3500)=>{await P.ev(()=>document.body.classList.add('capmode'));await sleep(wait);await P.p.screenshot({path:path.join(OUT,name+'.png')});await P.ev(()=>{document.body.classList.remove('capmode');window.CAMOV=null});console.log('shot',name)};
/* vistas da cidade (Sunset Shores, seed 716540): câmera calculada a partir de coisas da própria cidade (independe do three) */
const VIEWS=[
 ['centro_13',13,()=>{const c=city.startCar;return [c.x+40,45,c.z+40,c.x,0,c.z]}],
 ['rua_13',13,()=>{const c=city.startCar;return [c.x+6,2.2,c.z+6,c.x+40,6,c.z-20]}],
 ['centro_23',23,()=>{const c=city.startCar;return [c.x+40,45,c.z+40,c.x,0,c.z]}],
 ['rua_19',18.6,()=>{const c=city.startCar;return [c.x+6,2.2,c.z+6,c.x+40,6,c.z-20]}],
 ['praia_13',13,()=>{const q=JET.spots[0],d=inland();return [q.x+d[0]*6+d[1]*10,30,q.z+d[1]*6+d[0]*10,q.x+d[1]*40,0,q.z+d[0]*40]}],
 ['praia_19',18.6,()=>{const q=JET.spots[0],d=inland();return [q.x+d[0]*30,8,q.z+d[1]*30,q.x-d[0]*20,0,q.z-d[1]*20]}],
 ['rio_13',13,()=>{const b=RIVER_BOATS.list[0];const x=b?b.g.position.x:0,z=b?b.g.position.z:0;return [x+14,16,z+14,x,0,z]}],
 ['ponte_13',13,()=>{const d=city.dbs&&city.dbs[0];if(!d)return null;return [d.cx+25,18,d.cz+25,d.cx,0,d.cz]}],
 ['aereo_8',8,()=>{const c=city.startCar;return [c.x+160,140,c.z+160,c.x,0,c.z]}],
];
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const R={label:LABEL,when:new Date().toISOString()};
 try{
 if(PARTS.includes('views')||PARTS.includes('inv')||PARTS.includes('beh')){const P=await boot(b,716540);
  R.three=await P.ev(()=>THREE.REVISION);
  if(PARTS.includes('inv')){R.inv=await P.ev(()=>{const o={};o.globals=Object.keys(window).filter(k=>!/^(webkit|on)/.test(k)).length;
    o.dbgk=typeof DBGK_DEF!=='undefined'?Object.keys(DBGK_DEF).sort():null;o.tv=typeof TVCAT!=='undefined'?TVCAT.map(c=>c.k):null;o.langEN=typeof LANG_EN!=='undefined'?Object.keys(LANG_EN).length:null;
    o.S=Object.keys(S).sort();o.rungs=typeof AUTO_RUNGS!=='undefined'?AUTO_RUNGS.length:null;o.programs=renderer.info.programs?renderer.info.programs.length:null;return o});console.log('inv ok')}
  if(PARTS.includes('views')){for(const [n,h,cf] of VIEWS){try{const cam=await P.ev(`(${cf.toString()})()`);if(!cam){console.log('skip',n);continue}
     await P.ev(([h,c])=>{TOD(h*60);RAINOFF();cheatWarp(c[3]+3,c[5]+3);window.CAMOV=c},[h,cam]);await shot(P,'v_'+n)}catch(e){console.log('FAIL',n,e.message.slice(0,160))}}
   /* personagem de perto: 3D e 2D, ao sol e à noite sob poste */
   for(const m of ['3d','2d'])for(const h of [13,23]){try{await P.ev(([m,h])=>{S.char3d=m==='3d';try{c3ApplyMode()}catch(e){}TOD(h*60);RAINOFF();const c=city.startCar;cheatWarp(c.x+2,c.z+2);setTimeout(()=>{window.CAMOV=[PL.x+2.2,PL.gy+1.8,PL.z+2.2,PL.x,PL.gy+1,PL.z]},300)},[m,h]);await shot(P,`p_${m}_${h}`,4500)}catch(e){console.log('FAIL p',e.message.slice(0,160))}}
   /* carro de perto (vidro) de manhã e à tarde */
   for(const h of [9,17]){try{await P.ev(h=>{S.char3d=true;try{c3ApplyMode()}catch(e){}TOD(h*60);RAINOFF();const s=city.startCar;const c=makeVehicle('police',s.x+4,s.z+4,.6,'#fff');window.CAMOV=[c.x+4,c.gy+2.2,c.z+4.5,c.x,c.gy+.9,c.z]},h);await shot(P,'c_viatura_'+h,4500)}catch(e){console.log('FAIL c',e.message.slice(0,160))}}
  }
  if(PARTS.includes('beh')){R.beh=await P.ev(()=>{const o={};const s=city.startCar;
    /* carro: 150 passos de 0,033 s acelerando a partir do carro inicial */
    const c=vehicles.find(v=>v.x===s.x&&v.z===s.z)||makeVehicle('sedan',s.x,s.z,s.a||0,'#888');cheatWarp(c.x+2,c.z+2);campBoard(c);keys.KeyW=true;for(let i=0;i<150;i++)update(.033);keys.KeyW=false;
    o.car=[+c.x.toFixed(2),+c.z.toFixed(2),+(c.fwd||0).toFixed(3)];for(let i=0;i<60;i++)update(.033);o.carStop=[+c.x.toFixed(2),+c.z.toFixed(2),+(c.fwd||0).toFixed(3)];
    let sx=0,sz=0;for(let i=0;i<300;i++)updatePeds(.033);for(const q of peds){sx+=q.x;sz+=q.z}o.peds=[peds.length,+sx.toFixed(1),+sz.toFixed(1)];
    let vx=0;for(const v of vehicles)vx+=v.x+v.z;o.traffic=[vehicles.length,+vx.toFixed(1)];return o});console.log('beh',JSON.stringify(R.beh))}
  R.errs=P.errs.slice(0,30);await P.p.close()}
 if(PARTS.includes('worlds')){for(const W of ['inv','synth']){try{const P=await boot(b,716540);
   if(W==='inv'){await P.ev(()=>{void invertShiftWorld('inverted')});await P.p.waitForFunction(()=>S.style==='inverted'&&!INVERT.switching,null,{timeout:1500000,polling:3000})}
   else{await P.ev(async()=>{S.style='synthwave';clearRiverBoats();await generateCity();initRiverBoats();applyShadows();await warmCityGPU();cheatWarp(city.startCar.x,city.startCar.z)})}
   await sleep(3000);for(const [n,h,cf] of VIEWS.slice(0,4)){try{const cam=await P.ev(`(${cf.toString()})()`);await P.ev(([h,c])=>{TOD(h*60);RAINOFF();cheatWarp(c[3]+3,c[5]+3);window.CAMOV=c},[h,cam]);await shot(P,`w_${W}_${n}`)}catch(e){console.log('FAIL',W,n,e.message.slice(0,160))}}
   (R.worldErrs=R.worldErrs||{})[W]=P.errs.slice(0,20);await P.p.close()}catch(e){console.log('FAIL world',W,e.message.slice(0,200))}}}
 if(PARTS.includes('seed')){const P=await boot(b,716540);R.seed={};
  for(const sd of [716540,473195072,509166,653267]){R.seed[sd]=await P.ev(async sd=>{S.seed=sd;await generateCity();const H=a=>{let h=0;const s=JSON.stringify(a);for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return h};
    const r2=v=>Math.round(v*100)/100;let vs=0,vn=0;city.group.traverse(o=>{const g=o.geometry;if(!g||!g.attributes||!g.attributes.position)return;const a=g.attributes.position.array;vn+=a.length;for(let i=0;i<a.length;i+=97)vs+=a[i]});
    return {rects:H(city.rects.map(r=>r.map(r2))),info:H(city.info.map(f=>f.kind)),cols:H((typeof colliders!=='undefined'?colliders:[]).map(c=>[r2(c.x0??c.x??0),r2(c.z0??c.z??0)])),bridges:H(city.bridges||[]),dbs:H((city.dbs||[]).map(d=>d.q)),tolls:H((typeof tollChoose==='function'?tollChoose():[]).map(t=>t.q)),jet:H(JET.spots.map(q=>[r2(q.x),r2(q.z)])),verts:vn,vsum:Math.round(vs)}},sd);console.log('seed',sd,JSON.stringify(R.seed[sd]))}
  await P.p.close()}
 }finally{fs.writeFileSync(path.join(OUT,'dados.json'),JSON.stringify(R,null,1));await b.close();console.log('fim',OUT)}})();
