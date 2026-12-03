/* Prévia (não liga nada no jogo): noite com e sem MSAA no composer (bordas lisas com bloom) e dia/entardecer com e sem envMap do céu (PMREM) na lataria. Uso: URL=... OUT=/tmp/ node tools/migrate/previa-msaa-envmap.cjs */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const OUT=process.env.OUT||'/tmp/';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:960,height:540}});const ev=(f,a)=>p.evaluate(f,a);const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.addInitScript(()=>{let a=1234567;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});
 await p.goto(process.env.URL);await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 await ev(()=>{$('#seed').value='716540';$('#seedPlay').click()});await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(2000);
 console.log('prog',await ev(()=>JSON.stringify(PRELOAD.ms.prog)));
 await ev(()=>{CHEAT.hp=true;callOK=()=>false;try{WX&&(WX.force='clear')}catch(e){};const c=city.startCar;window.__cam=[c.x+3.2,1.5,c.z+3.4,c.x,0.7,c.z];const uc=window.updateCamera;window.updateCamera=function(dt,s){uc(dt,s);const k=window.__cam;camera.position.set(k[0],k[1],k[2]);camera.lookAt(k[3],k[4],k[5])}});
 const shot=async n=>{await sleep(3000);await p.screenshot({path:OUT+'pv_'+n+'.png'})};
 /* noite: base x MSAA no composer */
 await ev(()=>{DN.tod=21.5*60;updateDayNight(0,true)});await shot('noite_base');
 await ev(()=>{for(const rt of [composer.renderTarget1,composer.renderTarget2]){rt.samples=4;rt.dispose()}});await shot('noite_msaa');
 await ev(()=>{for(const rt of [composer.renderTarget1,composer.renderTarget2]){rt.samples=0;rt.dispose()}});
 /* dia e entardecer: base x envMap do céu na lataria */
 for(const [h,n] of [[11,'dia'],[18.4,'tarde']]){await ev(h=>{DN.tod=h*60;updateDayNight(0,true)},h);await shot(n+'_base');
  await ev(()=>{const pm=new THREE.PMREMGenerator(renderer);const sc=new THREE.Scene();const m=new THREE.Mesh(sky.geometry,skyMat);sc.add(m);const rt=pm.fromScene(sc,0,.1,4000);window.__env=rt;
   const c=city.startCar;const mats=new Set();for(const v of vehicles){if(Math.hypot(v.x-c.x,v.z-c.z)>40||!v.g)continue;v.g.traverse(o=>{if(o.isMesh&&o.material&&!Array.isArray(o.material)&&(o.material.isMeshStandardMaterial||o.material.isMeshLambertMaterial||o.material.isMeshPhongMaterial))mats.add(o.material)})}
   for(const mt of mats){mt.userData._env=[mt.envMap,mt.envMapIntensity];mt.envMap=rt.texture;if(mt.isMeshStandardMaterial){mt.envMapIntensity=1}else mt.reflectivity=.35;mt.needsUpdate=true}window.__envMats=[...mats];return mats.size});
  await shot(n+'_env');
  await ev(()=>{for(const mt of window.__envMats){mt.envMap=mt.userData._env[0];mt.envMapIntensity=mt.userData._env[1];mt.needsUpdate=true}window.__env.dispose()})}
 console.log('errs',JSON.stringify(errs.slice(0,5)));await b.close()})();
