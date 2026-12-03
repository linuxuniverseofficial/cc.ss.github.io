/* Vértice menor (js/03 MBC): print da rua com/sem compactação (window.__MBCn/__MBCc = false desliga normal/cor). Uso: URL=... node tools/migrate/mbccheck.cjs */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 for(const [tag,n,c,h] of [['all',true,true,true]]){
 const p=await b.newPage({viewport:{width:960,height:540}});const ev=(f,a)=>p.evaluate(f,a);
 await p.addInitScript(([n,c,h])=>{window.__MBCn=n?undefined:false;window.__MBCc=c?undefined:false;window.__MBCh=h?undefined:false;let a=1234567;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}},[n,c,h]);
 await p.goto(process.env.URL);await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 await ev(()=>{$('#seed').value='716540';$('#seedPlay').click()});await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(2000);
 await ev(()=>{CHEAT.hp=true;callOK=()=>false;DN.tod=13*60;updateDayNight(0,true);const c=city.startCar;const cam=[c.x+6,2.2,c.z+6,c.x+40,6,c.z-20];const uc=window.updateCamera;window.updateCamera=function(dt,s){uc(dt,s);camera.position.set(cam[0],cam[1],cam[2]);camera.lookAt(cam[3],cam[4],cam[5])}});
 await sleep(3500);await p.screenshot({path:(process.env.OUT||'/tmp/')+'ab_'+tag+'.png'});await p.close()}
 await b.close()})();
