/* MIGRAÇÃO three (MIGRATE.md degrau B): inventário estático dos remendos de shader.
   Para cada arquivo js/*.js: onde há onBeforeCompile, que chunks #include são substituídos e que variáveis internas do three
   aparecem perto (vUv, vNormal, vViewPosition, transformed, diffuseColor, totalEmissiveRadiance, reflectedLight, outgoingLight…).
   Uso: node tools/migrate/remendos.cjs > tools/migrate/remendos.md */
const fs=require('fs'),path=require('path');const dir=path.join(__dirname,'..','..','js');
const VARS=['vUv','vUv2','vMapUv','vNormal','vViewPosition','vWorldPosition','transformed','objectNormal','transformedNormal','mvPosition','diffuseColor','totalEmissiveRadiance','reflectedLight','outgoingLight','geometryNormal','normal','roughnessFactor','metalnessFactor','vColor','instanceMatrix','instanceColor','gl_FragColor','texture2D','encodings_fragment','output_fragment','colorspace_fragment','opaque_fragment'];
let out=['# Remendos de shader (gerado por tools/migrate/remendos.cjs)','','| arquivo | linha | chunks substituídos | variáveis internas usadas perto |','|---|---|---|---|'];let tot=0;
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.js')).sort()){const L=fs.readFileSync(path.join(dir,f),'utf8').split('\n');
 L.forEach((ln,i)=>{let k=0,pos=0;while((pos=ln.indexOf('onBeforeCompile',pos))>=0){k++;
   const seg=ln.slice(pos,pos+6000)+(L[i+1]||'').slice(0,3000)+(L[i+2]||'').slice(0,3000);
   const ch=[...new Set((seg.match(/#include <[a-z_0-9]+>/g)||[]).map(s=>s.slice(10,-1)))];
   const vs=VARS.filter(v=>new RegExp('\\b'+v+'\\b').test(seg));
   out.push(`| ${f} | ${i+1} | ${ch.join(', ')||'—'} | ${vs.join(', ')||'—'} |`);tot++;pos+=15}})}
out.push('',`Total: ${tot} ocorrências de onBeforeCompile (inclui atribuições que encadeiam/embrulham outro remendo).`);console.log(out.join('\n'));
