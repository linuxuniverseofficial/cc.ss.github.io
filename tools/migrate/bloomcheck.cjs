/* Vista rua ao entardecer com bloom ligado, sem bloom e sem lente. Uso: URL=... TAG=187 OUT=/tmp/ node tools/migrate/bloomcheck.cjs */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:960,height:540}});const ev=(f,a)=>p.evaluate(f,a);
 await p.addInitScript(()=>{let a=1234567;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});
 await p.goto(process.env.URL);await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 await ev(()=>{$('#seed').value='716540';$('#seedPlay').click()});await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(2000);
 await ev(()=>{CHEAT.hp=true;callOK=()=>false;DN.tod=18.6*60;updateDayNight(0,true);const c=city.startCar;const cam=[c.x+6,2.2,c.z+6,c.x+40,6,c.z-20];cheatWarp(cam[3]+3,cam[5]+3);const uc=window.updateCamera;window.updateCamera=function(dt,s){uc(dt,s);camera.position.set(cam[0],cam[1],cam[2]);camera.lookAt(cam[3],cam[4],cam[5])}});
 for(const [n,f] of [['on',()=>{}],['nobloom',()=>{window.__nb=1}],['nolens',()=>{window.__nl=1}]]){await ev(f);await ev(()=>{if(window.__nb){const r0=bloomPass.render.bind(bloomPass);bloomPass.enabled=false;Object.defineProperty(bloomPass,'enabled',{get(){return false},set(){}})}if(window.__nl&&typeof lensPass!=='undefined'&&lensPass){Object.defineProperty(lensPass,'enabled',{get(){return false},set(){}})}});await sleep(3500);await p.screenshot({path:''+(process.env.OUT||'/tmp/')+'bl_'+process.env.TAG+'_'+n+'.png'})}
 await b.close()})();
