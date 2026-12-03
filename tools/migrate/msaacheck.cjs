/* Opção MSAA (bordas lisas com bloom): presets, composer e benchmark. Uso: URL=... node tools/migrate/msaacheck.cjs */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:960,height:540}});const ev=(f,a)=>p.evaluate(f,a);const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(process.env.URL);await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 const pre=await ev(()=>({S:S.msaa,chk:$('#fxMsaa')&&$('#fxMsaa').checked,preset:graphicsPresetSelected()}));
 await ev(()=>{$('#seed').value='716540';$('#seedPlay').click()});await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(2000);
 await ev(()=>{DN.tod=21.5*60;updateDayNight(0,true)});await sleep(2500);
 const a=await ev(()=>({S:S.msaa,s1:composer.renderTarget1.samples,s2:composer.renderTarget2.samples}));
 await ev(()=>{graphicsPresetApply('MEDIUM')});await sleep(1500);const m=await ev(()=>({S:S.msaa,s1:composer.renderTarget1.samples,preset:graphicsPresetSelected()}));
 await ev(()=>{graphicsPresetApply('HIGH')});await sleep(1500);const h=await ev(()=>({S:S.msaa,s1:composer.renderTarget1.samples,preset:graphicsPresetSelected(),bench:benchPreset('HIGH').msaa}));
 console.log(JSON.stringify({pre,a,m,h,errs:errs.slice(0,4)}));await b.close()})();
