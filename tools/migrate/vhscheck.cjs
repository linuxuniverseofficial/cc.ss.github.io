/* Filtro VHS do modo foto: print ao vivo (faixa de tracking, texto) e a foto assada (vhsBake). Uso: URL=... OUT=/tmp/ node tools/migrate/vhscheck.cjs */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:960,height:540}});const ev=(f,a)=>p.evaluate(f,a);const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(process.env.URL);await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 await ev(()=>{$('#seed').value='716540';$('#seedPlay').click()});await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(2000);
 const st=await ev(()=>{try{if(typeof openMenu==='function')openMenu();else menuOpen=true}catch(e){menuOpen=true}photoEnter();PHOTO.f=PHOTO_FILTERS.findIndex(f=>f.n==='VHS');photoFilterSync();return {on:PHOTO.on,hid:$('#vhsOSD').hidden,menuOpen}});console.log(JSON.stringify(st));
 const dbg=await ev(()=>{const c=$('#vhsBand');let sum=0;try{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=0;i<d.length;i+=4)sum+=d[i]+d[i+1]+d[i+2]}catch(e){sum=String(e)}const cs=getComputedStyle(c);return {w:c.width,h:c.height,sum,disp:cs.display,vis:cs.visibility,hgt:cs.height,top:c.getBoundingClientRect().top,PH:PHOTO.on,src:renderer.domElement.width}});console.log(JSON.stringify(dbg));await sleep(3000);await p.screenshot({path:''+(process.env.OUT||'/tmp/')+'vhs_live.png'});
 const ph=await ev(async()=>{const c=document.createElement('canvas');c.width=960;c.height=540;const x=c.getContext('2d');render();x.drawImage(renderer.domElement,0,0,960,540);vhsBake(x,960,540);return c.toDataURL('image/png')});
 require('fs').writeFileSync(''+(process.env.OUT||'/tmp/')+'vhs_bake.png',Buffer.from(ph.split(',')[1],'base64'));
 console.log('errs',JSON.stringify(errs.slice(0,5)));await b.close()})();
