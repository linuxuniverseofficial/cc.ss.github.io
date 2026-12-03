/* Perda de contexto: loseContext/restoreContext e confere que o jogo volta no lugar (sem recarregar). Uso: URL=... OUT=/tmp/ node tools/migrate/ctxcheck.cjs */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const OUT=process.env.OUT||'/tmp/';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:960,height:540}});const ev=(f,a)=>p.evaluate(f,a);const errs=[],warn=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{const t=m.text();if(/\[gl\]|context|Contexto|contexto/i.test(t))warn.push(t.slice(0,160));if(m.type()==='error')errs.push(t.slice(0,160))});
 await p.addInitScript(()=>{let a=1234567;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});
 await p.goto(process.env.URL);await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 await ev(()=>{$('#seed').value='716540';$('#seedPlay').click()});await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(3000);
 await p.screenshot({path:OUT+'ctx_antes.png'});
 const url0=await ev(()=>location.href);
 await ev(()=>{window.__LC=renderer.getContext().getExtension('WEBGL_lose_context');window.__LC.loseContext()});await sleep(2000);
 const mid=await ev(()=>({lost:GL_LOST,ov:!!document.getElementById('glLost')}));
 await ev(()=>window.__LC.restoreContext());await p.waitForFunction(()=>!GL_LOST,null,{timeout:120000,polling:500});await sleep(5000);
 const after=await ev(()=>({lost:GL_LOST,ov:!!document.getElementById('glLost'),href:location.href,info:renderer.info.render.calls,progs:renderer.info.programs.length}));
 await p.screenshot({path:OUT+'ctx_depois.png'});
 console.log(JSON.stringify({mid,after,same:after.href===url0,errs:errs.slice(0,6),warn:warn.slice(0,6)}));await b.close()})();
