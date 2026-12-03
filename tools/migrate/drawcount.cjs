/* Conta desenhos por grupo (chunk, veículo, grupos da cena) num quadro. Uso: URL=... node tools/migrate/drawcount.cjs */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:960,height:540}});const ev=(f,a)=>p.evaluate(f,a);
 await p.goto(process.env.URL);await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 await ev(()=>{$('#seed').value='716540';$('#seedPlay').click()});await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(6000);
 const r=await ev(()=>{const W=new Map();const carSet=new Set(vehicles.map(c=>c.g).filter(Boolean));
  const chunkSet=new Set();for(const ch of city.chunks.values())chunkSet.add(ch.group);
  const tag=o=>{let q=o;while(q){if(carSet.has(q))return 'veiculo';if(chunkSet.has(q))return 'chunk';if(typeof HLOD!=='undefined'&&HLOD.group===q)return 'hlod';if(q.parent===scene){const ch=q.children.length;return 'cena:'+(q.name||q.type)+(q.userData&&q.userData.kind?':'+q.userData.kind:'')+'#'+(q.uuid.slice(0,4))}q=q.parent}return '?'};
  const orig=renderer.renderBufferDirect;const cnt={};renderer.renderBufferDirect=function(c,s,g,m,o,gr){const t=tag(o);cnt[t]=(cnt[t]||0)+1;return orig.apply(this,arguments)};
  const ss=renderer.shadowMap.enabled;renderer.shadowMap.autoUpdate=false;renderer.render(scene,camera);renderer.renderBufferDirect=orig;renderer.shadowMap.autoUpdate=true;
  const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,25);let vc=0;for(const c of vehicles){let n=0;c.g&&c.g.traverse(o=>{if(o.isMesh&&o.visible)n++});vc=Math.max(vc,n)}const big=scene.children.filter(o=>o.isGroup).map(g=>{let n=0,types={};g.traverse(o=>{if(o.isMesh||o.isSprite){n++;const k=(o.isInstancedMesh?'IM:':'')+(o.material&&o.material.type)+'/'+(o.name||o.geometry&&o.geometry.type);types[k]=(types[k]||0)+1}});return {id:g.uuid.slice(0,4),name:g.name,n,isCity:g===city.group,types:Object.entries(types).sort((a,b)=>b[1]-a[1]).slice(0,8)}}).sort((a,b)=>b.n-a.n).slice(0,5);return {big,top,maxMeshPerCar:vc,cars:vehicles.length,carKeys:Object.keys(vehicles[0]).filter(k=>vehicles[0][k]&&vehicles[0][k].isObject3D)}});
 console.log(JSON.stringify(r,null,1));await b.close()})();
