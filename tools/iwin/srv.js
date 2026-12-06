const {chromium}=require('playwright');const http=require('http');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SEED=process.env.SEED||'716540',W=+(process.env.VW||1280),H=+(process.env.VH||720);
let p;
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('PAGEERR',e.message));
 p.on('console',m=>{const t=m.text();if(/iwin|ERR|rror/.test(t))console.log('CON',t.slice(0,300))});
 const ev=(f,a)=>p.evaluate(f,a);const t0=Date.now();
 await p.goto('http://127.0.0.1:8777/');await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:120000});await sleep(2500);
 await ev(s=>{$('#seed').value=s;$('#seedPlay').click()},SEED);await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1500000,polling:3000});console.log('loaded',(Date.now()-t0)/1000);
 await ev(()=>{const st=document.createElement('style');st.textContent='body.capmode *:not(canvas){visibility:hidden!important} body.capmode canvas{visibility:visible!important}';document.head.appendChild(st);
  CHEAT.hp=true;try{callOK=()=>false}catch(e){}PHONE.notif=false;
  const uc=window.updateCamera;window.CAMOV=null;window.updateCamera=function(dt,s){uc(dt,s);if(window.CAMOV){const c=window.CAMOV;camera.position.set(c[0],c[1],c[2]);camera.lookAt(c[3],c[4],c[5])}};
  window.TOD=t=>{DN.tod=t;updateDayNight(0,true)};window.STEP=n=>{for(let i=0;i<n;i++)update(.05)}});
 console.log('READY');
})();
http.createServer(async(req,res)=>{let body='';req.on('data',d=>body+=d);req.on('end',async()=>{try{
 if(req.url.startsWith('/eval')){const r=await p.evaluate(new Function('return (async()=>{'+body+'})()'));res.end(JSON.stringify(r===undefined?null:r))}
 else if(req.url.startsWith('/shot')){const u=new URL(req.url,'http://x');const clean=u.searchParams.get('clean')!=='0';const wait=+(u.searchParams.get('wait')||1500);
  if(clean)await p.evaluate(()=>document.body.classList.add('capmode'));await sleep(wait);await p.screenshot({path:u.searchParams.get('path')});await p.evaluate(()=>document.body.classList.remove('capmode'));res.end('ok')}
 else if(req.url.startsWith('/cap')){const u=new URL(req.url,'http://x');const r=await p.evaluate(new Function('return (async()=>{'+body+'})()'));require('fs').writeFileSync(u.searchParams.get('path'),Buffer.from(String(r).split(',')[1],'base64'));res.end('ok')}
 else if(req.url.startsWith('/reload')){await p.reload();res.end('ok')}
 }catch(e){res.end('EXC '+e.message.slice(0,800))}})}).listen(+(process.env.PORT||9300));
