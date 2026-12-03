/* MIGRAÇÃO three (MIGRATE.md degrau B, item 3): acha remendo de shader que NÃO achou o alvo.
   Embrulha String.prototype.replace/replaceAll na página: quando o texto parece um shader do three (tem "#include <" ou
   "gl_Position"/"gl_FragColor"/"void main") e a troca não muda nada, registra o padrão procurado e o arquivo:linha que chamou.
   Também lista erros de compilação de shader do console. Uso: NODE_PATH=/opt/node-tools/node_modules node tools/migrate/shadercheck.cjs [seed] */
const {chromium}=require('playwright');const sleep=ms=>new Promise(r=>setTimeout(r,ms));const SEED=process.argv[2]||'716540';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:960,height:540}});const errs=[];p.on('pageerror',e=>errs.push('PAGE '+(e.stack||e.message).slice(0,500)));
 p.on('console',m=>{const t=m.text();if(/THREE\.WebGLProgram|Shader Error|ERROR:/.test(t))errs.push(t.slice(0,1500))});
 await p.addInitScript(()=>{const MISS=window.__SHMISS=new Map();const isSh=s=>s.length>300&&(s.includes('#include <')||s.includes('gl_Position')||s.includes('gl_FragColor')||s.includes('void main'));
  {const sp=String.prototype.split;String.prototype.split=function(a,l){const r=sp.call(this,a,l);if(typeof a==='string'&&a.length>3&&r.length===1&&isSh(this)){const st=(new Error().stack||'').split('\n').slice(2,4).map(x=>(x.match(/js\/[^?:]+\.js[^:]*:\d+/)||[''])[0].replace(/\?v=[^:]*/,'')).filter(Boolean).join(' < ');if(st){const k='split '+a.slice(0,90)+' @ '+st;MISS.set(k,(MISS.get(k)||0)+1)}}return r}}
  for(const nm of ['replace','replaceAll']){const f=String.prototype[nm];String.prototype[nm]=function(a,bb){const r=f.call(this,a,bb);
    if(r===this.valueOf()&&typeof a!=='undefined'&&isSh(this)){const st=(new Error().stack||'').split('\n').slice(2,4).map(l=>(l.match(/js\/[^?:]+\.js[^:]*:\d+/)||[''])[0].replace(/\?v=[^:]*/,'')).filter(Boolean).join(' < ');
     const k=String(a).slice(0,90)+' @ '+st;MISS.set(k,(MISS.get(k)||0)+1)}return r}}});
 const ev=(f,a)=>p.evaluate(f,a);
 try{await p.goto(process.env.URL||'http://127.0.0.1:8777/');await p.waitForFunction(()=>typeof generateCity==='function',null,{timeout:180000});await sleep(2500);
  await ev(s=>{$('#seed').value=s;$('#seedPlay').click()},SEED);await sleep(2500);await ev(()=>$('#mpFree').click());
  await p.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:1800000,polling:3000});await sleep(4000);
  console.log('three',await ev(()=>THREE.REVISION),'programas',await ev(()=>renderer.info.programs.length));
 }catch(e){console.log('FALHOU',e.message.slice(0,300))}
 const miss=await ev(()=>[...window.__SHMISS.entries()]).catch(()=>[]);
 console.log('\n== trocas que não acharam o alvo ('+miss.length+')');for(const [k,n] of miss.sort())console.log(n+'x  '+k);
 console.log('\n== erros de shader/página ('+errs.length+')');for(const e of [...new Set(errs)].slice(0,30))console.log('-',e.replace(/\n/g,' | ').slice(0,700));await b.close()})();
