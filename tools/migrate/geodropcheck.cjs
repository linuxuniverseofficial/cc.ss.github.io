/* Soltar cópia JS das malhas (js/03 GEODROP, só celular): compara heap com/sem (window.__GEODROP força), raycast e GLB. Uso: URL=... node tools/migrate/geodropcheck.cjs */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-precise-memory-info','--js-flags=--expose-gc']});
 const res={};for(const on of [false,true]){
 const p=await b.newPage({viewport:{width:960,height:540}});const ev=(f,a)=>p.evaluate(f,a);const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.addInitScript(on=>{window.__GEODROP=on},on);
 await p.goto(process.env.URL);await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 await ev(()=>{$('#seed').value='716540';$('#seedPlay').click()});await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(4000);
 /* anda de carro (passo manual) e usa os raios de telhado */
 const r=await ev(async()=>{const c=city.startCar;PL.car=c;PL.inCar=true;let err=null;try{for(let i=0;i<120;i++){c.thr=1;c.steer=.2;try{updateCars&&updateCars(.033)}catch(e){};if(i%20==0)await new Promise(r=>requestAnimationFrame(r))}}catch(e){err=String(e)}
  let ray=null;try{const R=new THREE.Raycaster(new THREE.Vector3(c.x,400,c.z),new THREE.Vector3(0,-1,0));R.camera=camera;ray=R.intersectObject(city.group,true).length}catch(e){ray='ERR '+e}
  for(let k=0;k<3;k++){if(window.gc)gc();await new Promise(r=>setTimeout(r,400))}
  return {dropN:GEODROP.n,dropMB:Math.round(GEODROP.bytes/1048576),heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,ray,err,calls:renderer.info.render.calls}});
 const glb=await ev(async()=>{try{GLB.dropped=0;const o=glbCollect('area');return {n:o.n,dropped:GLB.dropped}}catch(e){return 'ERR '+e}});
 res[on?'on':'off']={...r,glb,errs:errs.slice(0,4)};await p.close()}
 console.log(JSON.stringify(res,null,0));await b.close()})();
