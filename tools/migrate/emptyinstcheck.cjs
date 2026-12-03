/* Conta desenhos com/sem os grupos de instâncias vazios (carros/coletáveis) na seed 208817. Uso: URL=... node tools/migrate/emptyinstcheck.cjs */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:1280,height:720}});const ev=(f,a)=>p.evaluate(f,a);
 await p.goto(process.env.URL);await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
 await ev(()=>{$('#seed').value='208817';$('#seedPlay').click()});await sleep(2500);await ev(()=>$('#mpFree').click());
 await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(2000);
 await ev(()=>{CHEAT.hp=true;cheatWarp(765,260)});await sleep(6000);
 const r=await ev(()=>{const cnt=()=>{let n=0;const o=renderer.renderBufferDirect;renderer.renderBufferDirect=function(){n++;return o.apply(this,arguments)};renderer.shadowMap.autoUpdate=false;renderer.render(scene,camera);renderer.shadowMap.autoUpdate=true;renderer.renderBufferDirect=o;return n};
  const a=cnt();const hid=[];INST.group.traverse(o=>{if(o.isInstancedMesh&&!o.visible){hid.push(o);o.visible=true}});for(const b of PKI.B.values())if(b.im&&!b.im.visible){hid.push(b.im);b.im.visible=true}
  const bb=cnt();for(const o of hid)o.visible=false;return {agora:a,antes:bb,vazios:hid.length}});
 console.log(JSON.stringify(r));await b.close()})();
