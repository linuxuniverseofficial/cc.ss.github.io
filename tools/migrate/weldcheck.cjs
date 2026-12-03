/* Solda de vértices (Fase 9): conta vértices/triângulos dos chunks, MBW, e quebra árvore/semáforo/lixeira (fragmento com índice). Uso: URL=... TAG=x OUT=/tmp/ node tools/migrate/weldcheck.cjs */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:960,height:540}});const ev=(f,a)=>p.evaluate(f,a);const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});
 await p.addInitScript(()=>{let a=1234567;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});
 await p.goto(process.env.URL);await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 await ev(()=>{$('#seed').value='716540';$('#seedPlay').click()});await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(2000);
 const r=await ev(()=>{let vb=0,tri=0;for(const ch of city.chunks.values())ch.group.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh){vb+=o.geometry.attributes.position.count;tri+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3}});
  const hash=JSON.stringify(city.rects.slice(0,30));
  return {MBW:typeof MBW!=='undefined'?{v0:MBW.v0,v1:MBW.v1}:null,vb,tri:Math.round(tri),hashLen:hash.length,hash:hash.slice(0,200)}});
 console.log(JSON.stringify(r));
 const rb=await ev(()=>{const out={};const all=[];for(const ch of city.chunks.values())for(const c of ch.cols)all.push(c);
  const near=(k)=>all.filter(c=>c[k]&&!c.dead).sort((a,b)=>Math.hypot(a[k].x-PL.x,a[k].z-PL.z)-Math.hypot(b[k].x-PL.x,b[k].z-PL.z))[0];
  const fall=()=>{const f=fallers[fallers.length-1];if(!f)return null;let m=null;f.g.traverse(o=>{if(o.isMesh&&!m)m=o});return m&&{v:m.geometry.attributes.position.count,i:m.geometry.index?m.geometry.index.count:0,maxI:m.geometry.index?Math.max(...m.geometry.index.array):-1}};
  const t=near('tree');if(t){const tr=t.tree;out.tree={v:tr.v1-tr.v0,x:tr.x,z:tr.z};breakTree(t,{vx:6,vz:0});out.treeFrag=fall()}
  const l=near('tl');if(l){out.tl={v:l.tl.v1-l.tl.v0};breakTL(l,{vx:6,vz:0});out.tlFrag=fall()}
  const bn=near('bin');if(bn){out.bin={v:bn.bin.v1-bn.bin.v0,x:bn.bin.x,z:bn.bin.z};knockBin(bn,4,0);out.binFrag=fall()}
  return out});
 console.log(JSON.stringify(rb));
 if(rb.tree){await ev(t=>{cheatWarp(t.x-8,t.z-6)},rb.tree);await sleep(2500);await p.screenshot({path:''+(process.env.OUT||'/tmp/')+''+process.env.TAG+'_tree.png'})}
 for(let i=0;i<40;i++)await ev(()=>{try{updateFallers&&updateFallers(.05)}catch(e){}});
 await ev(()=>{photoEnter();PHOTO.f=PHOTO_FILTERS.findIndex(f=>f.n==='VHS');photoFilterSync()});await sleep(3000);await p.screenshot({path:''+(process.env.OUT||'/tmp/')+''+process.env.TAG+'_vhs.png'});
 console.log('errs',JSON.stringify(errs.slice(0,8)));await b.close()})();
