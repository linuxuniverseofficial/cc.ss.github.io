/* MIGRAÇÃO three: teste de fumaça rápido. Carrega a seed, entra no modo livre e lista erros do console/página,
   a versão do three, programas de shader e um print. Uso: NODE_PATH=/opt/node-tools/node_modules node tools/migrate/smoke.cjs [seed] [saida.png] */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SEED=process.argv[2]||'716540',OUT=process.argv[3]||'/tmp/smoke.png';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:960,height:540}});const errs=[];p.on('pageerror',e=>errs.push('PAGE '+(e.stack||e.message).slice(0,600)));p.on('console',m=>{const t=m.text();if(m.type()==='error'||/THREE\.|ERROR|WebGL/.test(t))errs.push(m.type()+' '+t.slice(0,600))});
 const ev=(f,a)=>p.evaluate(f,a);const t0=Date.now();
 try{await p.goto(process.env.URL||'http://127.0.0.1:8777/');await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});
  console.log('three',await ev(()=>THREE.REVISION));await sleep(2500);
  await ev(s=>{$('#seed').value=s;$('#seedPlay').click()},SEED);await sleep(2500);await ev(()=>$('#mpFree').click());
  await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(5000);
  console.log('ok em',Math.round((Date.now()-t0)/1000),'s',JSON.stringify(await ev(()=>({prog:renderer.info.programs.length,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,tex:renderer.info.memory.textures,geo:renderer.info.memory.geometries}))));
 }catch(e){console.log('FALHOU',e.message.slice(0,300))}
 try{await p.screenshot({path:OUT})}catch(e){}
 const u=[...new Set(errs)];console.log('erros',u.length);for(const e of u.slice(0,25))console.log(' -',e);await b.close()})();
