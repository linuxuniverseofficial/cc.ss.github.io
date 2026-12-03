/* Conta os envios de uniform (gl.uniform*) por nome num quadro. Uso: URL=... node tools/migrate/uniformcount.cjs */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:960,height:540}});const ev=(f,a)=>p.evaluate(f,a);
 await p.addInitScript(()=>{const N=new WeakMap();const C=WebGL2RenderingContext.prototype;const gl0=C.getUniformLocation;C.getUniformLocation=function(pr,n){const l=gl0.call(this,pr,n);if(l)N.set(l,n);return l};
  window.__U={on:false,c:{}};for(const k of Object.getOwnPropertyNames(C))if(/^uniform(Matrix)?[1234]/.test(k)){const f=C[k];C[k]=function(l,...a){if(window.__U.on&&l){const n=N.get(l)||'?';window.__U.c[n]=(window.__U.c[n]||0)+1}return f.call(this,l,...a)}}});
 await p.goto(process.env.URL);await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 await ev(()=>{$('#seed').value='716540';$('#seedPlay').click()});await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(4000);
 const r=await ev(async()=>{__U.c={};__U.on=true;render();__U.on=false;const e=Object.entries(__U.c).sort((a,b)=>b[1]-a[1]);const tot=e.reduce((s,x)=>s+x[1],0);return {tot,top:e.slice(0,25)}});
 console.log(JSON.stringify(r));await b.close()})();
