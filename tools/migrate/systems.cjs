/* MIGRAÇÃO three: confere os sistemas que mexem nas partes internas do three e o exportador GLB.
   Cache de sombra (SHADOW_CACHE), oclusão por GPU (OCC), culling de rua (OCR), LEVE, MXF, OSORT, DEBUG (render por dentro),
   pré-carga (programas novos andando) e exporta um .glb da ÁREA (valida cabeçalho e conta malhas/materiais).
   Uso: URL=http://127.0.0.1:8778/ NODE_PATH=/opt/node-tools/node_modules node tools/migrate/systems.cjs */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:960,height:540},acceptDownloads:true});const errs=[];p.on('pageerror',e=>errs.push('PAGE '+(e.stack||e.message).slice(0,400)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,300))});
 const ev=(f,a)=>p.evaluate(f,a);
 await p.goto(process.env.URL||'http://127.0.0.1:8777/');await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 await ev(()=>{$('#seed').value='716540';$('#seedPlay').click()});await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});
 await ev(()=>{CHEAT.hp=true;callOK=()=>false;window.__NP=0;const rb=renderer.renderBufferDirect;window.__PROG0=renderer.info.programs.length;try{dkOpen(true)}catch(e){}});
 await sleep(8000);
 const r=await ev(()=>{const o={three:THREE.REVISION,programs0:__PROG0};
  try{o.shadowCache={en:SHADOW_CACHE.enabled,hits:SHADOW_CACHE.hits,misses:SHADOW_CACHE.misses,verified:SHADOW_CACHE._verified,fall:SHADOW_CACHE._fallActive}}catch(e){o.shadowCache='ERRO '+e.message}
  try{o.occ={ok:OCC.ok,on:OCC.on,cand:OCC.cand.length}}catch(e){o.occ='ERRO '+e.message}
  try{o.ocr={ready:OCR.ready,N:OCR.N}}catch(e){o.ocr='ERRO '+e.message}
  try{o.leve={n:LEVE.n,nf:LEVE.nf}}catch(e){o.leve='ERRO '+e.message}
  try{o.mxf=MXF.on;o.osort=OSORT.on}catch(e){}
  try{o.render=JSON.parse(JSON.stringify(DKR.ms))}catch(e){o.render='ERRO '+e.message}
  o.info={calls:renderer.info.render.calls,tris:renderer.info.render.triangles,programs:renderer.info.programs.length};return o});
 console.log(JSON.stringify(r));
 /* pré-carga: anda 60 s pela cidade e conta programas novos */
 await ev(()=>{window.__P1=renderer.info.programs.length;const s=city.startCar;cheatWarp(s.x+2,s.z+2);const c=vehicles.find(v=>Math.hypot(v.x-s.x,v.z-s.z)<4);if(c)campBoard(c)});
 await p.keyboard.down('KeyW');await sleep(25000);await p.keyboard.up('KeyW');
 console.log('programas novos andando:',await ev(()=>renderer.info.programs.length-__P1));
 /* GLB direto (sem download) */
 console.log('GLB direto',await ev(async()=>{try{await glbLoadExporter();const {root,n}=glbCollect('area');const data=await new Promise((ok,no)=>{try{new THREE.GLTFExporter().parse(root,ok,no,{binary:true,onlyVisible:false,truncateDrawRange:true})}catch(e){no(e)}});
   const t=Object.prototype.toString.call(data);let len=data&&data.byteLength;return {n,tipo:t,len}}catch(e){return 'ERRO '+String(e&&e.message||e).slice(0,200)}}));
 /* GLB */
 try{const [dl]=await Promise.all([p.waitForEvent('download',{timeout:240000}),ev(()=>glbExport('area'))]);const f='/tmp/migrate-area.glb';await dl.saveAs(f);
  const buf=require('fs').readFileSync(f);const magic=buf.readUInt32LE(0),len=buf.readUInt32LE(8),jl=buf.readUInt32LE(12);const J=JSON.parse(buf.slice(20,20+jl).toString());
  console.log('GLB',magic===0x46546C67?'ok':'CABEÇALHO RUIM',(len/1048576).toFixed(1)+' MB','malhas',(J.meshes||[]).length,'materiais',(J.materials||[]).length,'texturas',(J.textures||[]).length,'extensões',(J.extensionsUsed||[]).join(','))}
 catch(e){console.log('GLB FALHOU',e.message.slice(0,200))}
 console.log('erros',[...new Set(errs)].slice(0,12));await b.close()})();
