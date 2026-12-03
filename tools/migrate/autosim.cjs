/* Simula o Gráfico AUTO com relógio falso (janelas de 3 s): subida só com 5 min de folga e teto aprendido. Uso: URL=... node tools/migrate/autosim.cjs */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:960,height:540}});const ev=(f,a)=>p.evaluate(f,a);const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(process.env.URL);await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 await ev(()=>{$('#seed').value='716540';$('#seedPlay').click()});await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(1500);
 const r=await ev(()=>{const P=performance.now.bind(performance);let clk=P();performance.now=()=>clk;const out=[];
  autoEnable(false);AUTO.frame=null;AUTO.step=3;AUTO.res=100;AUTO.cpu=true;AUTO.cpuUntil=clk+1e9;AUTO.ceilStep=0;AUTO.no60=false;AUTO.hist.length=0;AUTO.lastRaise=null;AUTO.trial=null;AUTO.lastChange=clk;AUTO.ban={};
  const T=1000/60;const feed=(sec,med,busy,tag)=>{for(let s=0;s<sec;s+=3){clk+=3000;autoWindow(med,busy)}out.push(tag+': step '+AUTO.step+' teto '+AUTO.ceilStep)};
  feed(240,T*1.0,T*.5,'4 min folga');
  feed(90,T*1.0,T*.5,'+1,5 min folga');
  feed(60,T*1.5,T*1.3,'1 min pesado depois de subir');
  feed(1200,T*1.0,T*.5,'20 min folga');
  feed(600,T*1.0,T*.9,'10 min "60 fps" mas sem folga (trabalho 90%)');
  return {out,mon:autoMonText()}});
 console.log(JSON.stringify(r,null,1),JSON.stringify(errs.slice(0,3)));await b.close()})();
