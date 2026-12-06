#!/usr/bin/env node
/* =====================================================================================================
   COASTAL CHAOS · Detector de z-fight (faces coplanares que piscam)
   -----------------------------------------------------------------------------------------------------
   O que faz: abre o jogo num Chromium sem janela (Playwright), monta todos os interiores e a cidade, e
   procura pares de faces que:
     · estão no mesmo plano (distância ≤ 2,5 mm) — nos 3 eixos (pisos/tetos ⟂Y, paredes ⟂X e ⟂Z) e, desde a
       v1 r12, também em planos girados ou inclinados (paredes de prédio girado, telhados, rampas);
     · têm aparência diferente (outra cor de vértice, outro material ou outra textura);
     · se sobrepõem de verdade (recorte exato dos 2 triângulos, ≥ 1 cm² por padrão);
     · são visíveis (um ponto 1,2 cm à frente da face não fica dentro de outro sólido nem fora do
       ambiente fechado — nos interiores, o raio tem que bater em algo nas 6 direções).
   Para cada conflito informa: ambiente, eixo, posição no mundo, área, distância entre os planos e as
   LINHAS (arquivo.js:linha) que geraram cada face (rastreia MB.quad). Ignora materiais com polygonOffset,
   sem depthTest ou invisíveis.

   Uso (servidor local servindo a pasta do jogo, ex.: python3 -m http.server 8791):
     npm i playwright            # uma vez (e: npx playwright install chromium)
     node tools/zfight-detector.js [url] [--seed 777] [--size 7] [--only lab,motel] [--ext] [--city] [--world synth|inv] [--off]
       url      padrão http://localhost:8791/index.html (precisa carregar o three.js; use a cópia local se
                o CDN não estiver acessível)
       --seed   semente da cidade (padrão 777)        --size  tamanho da cidade (padrão 7)
       --only   limita os interiores (safe,ammo,shop,mall,casino,pawn,bank,jail,motel,lab,burger)
       --ext    também varre os exteriores dos prédios especiais (landmarks, motel, loja de pneus, aeroporto)
       --city   varre a CIDADE INTEIRA (todos os chunks: casas, prédios, calçadas, mobiliário; sem carros), com
                resumo por tipo de face (piso/teto, parede ⟂X, parede ⟂Z, parede girada, rampa/telhado) e por linha
       --no-int pula os interiores           --world synth|inv  varre o Synthwave ou o Mundo Invertido
       --no-obl só planos alinhados aos eixos  --min A  área mínima de sobreposição (m², padrão 0,0001)
       --off    desliga o anti z-fight (ZF) do jogo — mostra o "antes"
       --top N  quantos conflitos listar por ambiente (padrão 15)
   Saída: resumo no terminal + zfight-report.json (todos os conflitos com posição e linhas).
   Regra do projeto: rodar ao criar/alterar QUALQUER ambiente, cenário ou objeto; o alvo é 0 conflitos
   com área relevante (> ~0,01 m²). Ver CONTEXT.md › "Detector de z-fight".
   ===================================================================================================== */
const fs=require('fs');
let chromium;try{({chromium}=require('playwright'))}catch(e){console.error('Instale o Playwright: npm i playwright && npx playwright install chromium');process.exit(1)}
const argv=process.argv.slice(2),opt={url:'http://localhost:8791/index.html',seed:777,size:7,only:null,ext:false,city:false,noint:false,obl:true,off:false,top:15,minArea:1e-4,oblQ:200};
for(let i=0;i<argv.length;i++){const a=argv[i];if(a==='--seed')opt.seed=+argv[++i];else if(a==='--size')opt.size=+argv[++i];else if(a==='--only')opt.only=argv[++i].split(',');
 else if(a==='--ext')opt.ext=true;else if(a==='--off')opt.off=true;else if(a==='--top')opt.top=+argv[++i];else if(a==='--city')opt.city=true;else if(a==='--world')opt.world=argv[++i];else if(a==='--no-int')opt.noint=true;else if(a==='--no-obl')opt.obl=false;else if(a==='--min')opt.minArea=+argv[++i];else if(!a.startsWith('--'))opt.url=a}

/* roda dentro da página: coleta faces planas de uma raiz (eixos X/Y/Z e, com cfg.obl, planos inclinados/girados),
   cruza as do mesmo plano, mede a sobreposição real (recorte de triângulos), filtra visibilidade e mapeia para linhas */
function scanInPage(cfg){
 const v=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],e1=new THREE.Vector3(),e2=new THREE.Vector3(),n=new THREE.Vector3(),M=new THREE.Matrix4();
 const appear=(mat,col)=>(mat.map?mat.map.uuid:'')+'|'+(mat.color?mat.color.getHexString():'')+'|'+col+'|'+(mat.transparent?'T':'')+mat.uuid;
 const inZ=p=>{if(!cfg.zones)return 'in';for(const z of cfg.zones)if(p[0]>=z.x0&&p[0]<=z.x1&&p[2]>=z.z0&&p[2]<=z.z1)return z.n;return null};
 /* base 2D de cada família de planos: eixo → as outras 2 coordenadas; inclinado → base ortonormal da normal quantizada */
 const BASES=new Map(),basis=k=>{let b=BASES.get(k);if(b)return b;const q=k.split(',').map(Number),N=new THREE.Vector3(q[0],q[1],q[2]).normalize();
  const U=new THREE.Vector3().crossVectors(N,Math.abs(N.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0)).normalize(),W=new THREE.Vector3().crossVectors(N,U);BASES.set(k,b={N,U,W});return b};
 const area2=t=>(t[2]-t[0])*(t[5]-t[1])-(t[4]-t[0])*(t[3]-t[1]);
 /* área da interseção de 2 triângulos 2D (Sutherland–Hodgman; os dois em sentido anti-horário) + centro */
 const clip=(A,B)=>{let P=[[A[0],A[1]],[A[2],A[3]],[A[4],A[5]]];for(let e=0;e<3&&P.length;e++){const ax=B[e*2],ay=B[e*2+1],bx=B[(e*2+2)%6],by=B[(e*2+3)%6],side=p=>(bx-ax)*(p[1]-ay)-(by-ay)*(p[0]-ax);const Q=[];
   for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],sp=side(p),sq=side(q);if(sp>=0)Q.push(p);if((sp>=0)!==(sq>=0)){const t=sp/(sp-sq);Q.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}P=Q}
  if(P.length<3)return null;let a=0,cx=0,cy=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],c=p[0]*q[1]-q[0]*p[1];a+=c;cx+=(p[0]+q[0])*c;cy+=(p[1]+q[1])*c}a/=2;if(a<=1e-9)return null;return{a,cx:cx/(6*a),cy:cy/(6*a)}};
 const out={};
 for(const [rn,root] of cfg.roots){if(!root)continue;root.updateMatrixWorld(true);const B=new Map();let ntri=0;
  root.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;if(cfg.skipInst&&o.isInstancedMesh)return;if(cfg.skip){let q=o;while(q&&q!==root){if(cfg.skip.has(q))return;q=q.parent}}const mats=Array.isArray(o.material)?o.material:[o.material];
   const g=o.geometry,P=g.attributes.position,Cc=g.attributes.color,I=g.index,cnt=I?I.count:P.count,insts=o.isInstancedMesh?o.count:1;
   for(let k=0;k<insts;k++){if(o.isInstancedMesh){o.getMatrixAt(k,M);M.premultiply(o.matrixWorld)}else M.copy(o.matrixWorld);
    const grp=g.groups&&g.groups.length?g.groups:[{start:0,count:cnt,materialIndex:0}];
    for(const G of grp){const mat=mats[G.materialIndex||0]||mats[0];if(!mat||mat.visible===false||mat.polygonOffset||mat.depthTest===false||mat.opacity===0)continue;const ds=mat.side===THREE.DoubleSide;
     for(let t=G.start;t<Math.min(G.start+G.count,cnt);t+=3){const ia=I?I.getX(t):t,ib=I?I.getX(t+1):t+1,ic=I?I.getX(t+2):t+2;
      v[0].fromBufferAttribute(P,ia).applyMatrix4(M);v[1].fromBufferAttribute(P,ib).applyMatrix4(M);v[2].fromBufferAttribute(P,ic).applyMatrix4(M);
      e1.subVectors(v[1],v[0]);e2.subVectors(v[2],v[0]);n.crossVectors(e1,e2);const L=n.length();if(L<1e-7)continue;n.divideScalar(L);
      let a=-1;if(Math.abs(n.x)>.999)a=0;else if(Math.abs(n.y)>.999)a=1;else if(Math.abs(n.z)>.999)a=2;if(a<0&&!cfg.obl)continue;
      /* normal canônica (maior componente positiva) → mesma família para os dois lados do plano */
      let fam,N,U,W,sg;
      if(a>=0){fam='xyz'[a];sg=Math.sign(n.getComponent(a));N=[0,0,0];N[a]=1;U=[0,0,0];U[(a+1)%3]=1;W=[0,0,0];W[(a+2)%3]=1}
      else{const m=Math.abs(n.x)>=Math.abs(n.y)&&Math.abs(n.x)>=Math.abs(n.z)?n.x:Math.abs(n.y)>=Math.abs(n.z)?n.y:n.z;sg=Math.sign(m);
       fam=[n.x*sg,n.y*sg,n.z*sg].map(x=>Math.round(x*cfg.oblQ)).join(',');const b=basis(fam);N=b.N.toArray();U=b.U.toArray();W=b.W.toArray()}
      const dot=(p,q)=>p.x*q[0]+p.y*q[1]+p.z*q[2],s=ds?0:sg,c=(dot(v[0],N)+dot(v[1],N)+dot(v[2],N))/3;
      const tr=[dot(v[0],U),dot(v[0],W),dot(v[1],U),dot(v[1],W),dot(v[2],U),dot(v[2],W)];if(area2(tr)<0){let x=tr[2],y=tr[3];tr[2]=tr[4];tr[3]=tr[5];tr[4]=x;tr[5]=y}
      const bb=[Math.min(tr[0],tr[2],tr[4]),Math.max(tr[0],tr[2],tr[4]),Math.min(tr[1],tr[3],tr[5]),Math.max(tr[1],tr[3],tr[5])];
      const col=Cc?[Cc.getX(ia),Cc.getY(ia),Cc.getZ(ia)].map(x=>Math.round(x*40)).join(','):'';const key=fam+':'+Math.round(c/.004);ntri++;
      let arr=B.get(key);if(!arr)B.set(key,arr=[]);arr.push({fam,N,U,W,s,c,tr,bb,ap:appear(mat,col),nm:'#'+o.id+(o.name?' '+o.name:'')+(col?' rgb40('+col+')':'')})}}}});
  const hits=[],seen=new Set();
  for(const [key,arr] of B){const i0=key.lastIndexOf(':'),fam=key.slice(0,i0),q=+key.slice(i0+1),nb=[arr,B.get(fam+':'+(q+1))||[]];
   for(let i=0;i<arr.length;i++){const A=arr[i];for(const L2 of nb)for(let j=(L2===arr?i+1:0);j<L2.length;j++){const Bt=L2[j];
    if(Math.abs(A.c-Bt.c)>.0025||(A.s&&Bt.s&&A.s!==Bt.s)||A.ap===Bt.ap)continue;
    const ou=Math.min(A.bb[1],Bt.bb[1])-Math.max(A.bb[0],Bt.bb[0]),ow=Math.min(A.bb[3],Bt.bb[3])-Math.max(A.bb[2],Bt.bb[2]);if(ou<.01||ow<.01)continue;
    const X=clip(A.tr,Bt.tr);if(!X||X.a<cfg.minArea)continue;
    const cc=(A.c+Bt.c)/2,p=[0,1,2].map(k=>A.N[k]*cc+A.U[k]*X.cx+A.W[k]*X.cy);
    const zn=inZ(p);if(!zn)continue;const k2=fam+':'+p.map(x=>Math.round(x*5)).join(',')+':'+[A.ap,Bt.ap].sort().join('~');if(seen.has(k2))continue;seen.add(k2);
    const ax=fam.length===1?fam:'o',nn=A.N.map(x=>+x.toFixed(3));
    hits.push({zone:zn,sg:A.s||Bt.s,ax,n:nn,kind:ax==='y'?'piso/teto':ax==='o'?(Math.abs(nn[1])<.05?'parede girada':'rampa/telhado'):'parede ⟂'+ax.toUpperCase(),p:p.map(x=>+x.toFixed(3)),area:+X.a.toFixed(4),dc:+(A.c-Bt.c).toFixed(4),A:A.nm,B:Bt.nm})}}}
  // visibilidade (raio ao longo da normal)
  const meshes=[];root.traverse(o=>{if(o.isMesh&&o.material)meshes.push(o)});const saved=meshes.map(o=>o.material);
  for(const o of meshes)o.material=Array.isArray(o.material)?o.material.map(m=>{const c=m.clone();c.side=THREE.DoubleSide;return c}):(()=>{const c=o.material.clone();c.side=THREE.DoubleSide;return c})();
  const RC=new THREE.Raycaster(),D6=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const vis=h=>{const N=new THREE.Vector3(...h.n);for(const s of (h.sg?[h.sg]:[1,-1])){const d=N.clone().multiplyScalar(s),p=new THREE.Vector3(...h.p).addScaledVector(d,.012);
    let esc=0;for(const D of D6){RC.set(p,new THREE.Vector3(...D));RC.near=0;RC.far=80;if(!RC.intersectObjects(meshes,false).length)esc++}if(esc>=cfg.maxEscape)continue;
    RC.set(p,d);RC.near=0;RC.far=60;const r=RC.intersectObjects(meshes,false);if(r.length){const f=r[0],fn=f.face.normal.clone().transformDirection(f.object.matrixWorld);if(fn.dot(d)>0&&f.distance<3)continue}else if(cfg.maxEscape<6)continue;
    RC.set(p,d.clone().negate());RC.far=.03;const r2=RC.intersectObjects(meshes,false);if(r2.length&&r2[0].distance<.009)continue;return true}return false};
  const hv=hits.filter(vis);meshes.forEach((o,i)=>{o.material.dispose&&!Array.isArray(o.material)&&o.material.dispose();o.material=saved[i]});
  // linhas do código (registro de MB.quad feito antes da montagem): mesmo plano (normal e distância) e ponto dentro da caixa do quad
  for(const h of hv){const Ls=new Set();for(const q of (window.__ZFQ||[])){if(Math.abs(q.n[0]*h.n[0]+q.n[1]*h.n[1]+q.n[2]*h.n[2])<.999)continue;
    if(Math.abs(q.n[0]*h.p[0]+q.n[1]*h.p[1]+q.n[2]*h.p[2]-q.c)>.006)continue;let ok=true;for(let k=0;k<3;k++)if(h.p[k]<q.b0[k]-.006||h.p[k]>q.b1[k]+.006){ok=false;break}if(ok)Ls.add(q.st)}h.lines=[...Ls].slice(0,4)}
  hv.sort((x,y)=>y.area-x.area);out[rn]={tris:ntri,hits:hv.length,area:+hv.reduce((s,h)=>s+h.area,0).toFixed(3),list:hv}}
 return out}

(async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await (await b.newContext({viewport:{width:800,height:450}})).newPage();
 const err=[];pg.on('pageerror',e=>err.push(e.message));
 await pg.goto(opt.url);await pg.waitForFunction(()=>typeof startGame==='function'&&typeof MB==='function',null,{timeout:120000});
 await pg.evaluate(o=>{ // rastreio de linhas: quem chamou MB.quad (pula o próprio MB, ibox e wrappers)
  window.__ZFQ=[];const own=new Set();const q0=MB.prototype.quad;
  MB.prototype.quad=function(a,b,c,d,nx,ny,nz){const nl=Math.hypot(nx,ny,nz);
   if(nl>1e-6&&(o.obl||Math.max(Math.abs(nx),Math.abs(ny),Math.abs(nz))>.999*nl)&&window.__ZFQ.length<4e6){const N=[nx/nl,ny/nl,nz/nl],P=[a,b,c,d];const fr=(new Error().stack||'').split('\n').slice(2).map(l=>{const m=l.match(/\/([^\/?#:]+\.(?:js|html))(?:\?[^:]*)?:(\d+):\d+\)?$/);return m?m[1]+':'+m[2]:0}).filter(Boolean);
    const skip=n=>{const [f,ln]=n.split(':');return (f===window.__ZFmbFile&&+ln<=window.__ZFmbEnd&&+ln>=window.__ZFmbStart)||(window.__ZFskip||[]).includes(n)};const st=fr.filter(n=>!skip(n)).slice(0,3).join('>');
    window.__ZFQ.push({n:N,c:N[0]*a[0]+N[1]*a[1]+N[2]*a[2],b0:[0,1,2].map(k=>Math.min(...P.map(p=>p[k]))),b1:[0,1,2].map(k=>Math.max(...P.map(p=>p[k]))),st})}
   return q0.apply(this,arguments)};
  window.__ZFmbStart=0;window.__ZFmbEnd=0; // preenchido abaixo pelo script Node (linhas da class MB)
  if(o.off&&typeof zfBegin==='function')zfBegin=function(){};
  S.renderScale=60;modeSel='free';GAMEMODE='free';S.size=o.size;S.seed=o.seed;S.hour=15;startGame(null)},opt);
 // faixa de linhas da class MB/ibox para não poluir o rastreio
 try{/* v3 r37: o jogo agora é index.html + js/NN-*.js → as linhas viram "arquivo.js:linha" */
  const html=await (await pg.request.get(opt.url)).text();const names=[...html.matchAll(/<script src="(js\/[^"?]+)/g)].map(m=>m[1]);
  let mbF='',a=0,b=0;const sk=[];
  for(const n of names){const src=await (await pg.request.get(new URL(n,opt.url).href)).text(),L=src.split('\n'),f=n.split('/').pop();
   const s0=L.findIndex(l=>/^class MB\b/.test(l));if(s0>=0){let s1=s0;for(let i=s0;i<L.length&&i<s0+200;i++)if(/^const GEO=/.test(L[i])){s1=i;break}mbF=f;a=s0+1;b=s1+1}
   L.forEach((l,i)=>{if(/^function ibox\b|^ibox=\(f=>|^for\(const k of \['box','cbox'\]\)|^function zf[A-Z]/.test(l))sk.push(f+':'+(i+1))})}
  await pg.evaluate(([mf,a,b,sk])=>{window.__ZFmbFile=mf;window.__ZFmbStart=a;window.__ZFmbEnd=b;window.__ZFskip=sk},[mbF,a,b,sk])}catch(e){}
 await pg.waitForFunction(()=>played&&$('#loading').hidden,null,{timeout:600000});await pg.waitForTimeout(1500);
 /* --world synth | inv: troca de mundo antes de varrer (mesmo caminho do tools/tvcat-capture.js) */
 if(opt.world==='synth'){await pg.evaluate(async()=>{S.style='synthwave';clearRiverBoats();await generateCity();initRiverBoats();applyShadows();await warmCityGPU()});await pg.waitForTimeout(3000)}
 else if(opt.world==='inv'){await pg.evaluate(()=>{void invertShiftWorld('inverted')});await pg.waitForFunction(()=>S.style==='inverted'&&!INVERT.switching,null,{timeout:900000,polling:3000});await pg.waitForTimeout(3000)}
 const report={opt,when:new Date().toISOString(),interiors:{},exteriors:null,errors:[]};
 // interiores: remonta cada um (registra as linhas) e varre
 const names=['safe','ammo','shop','mall','casino','pawn','bank','jail','motel','lab','burger'].filter(n=>!opt.only||opt.only.includes(n));
 report.interiors=opt.noint?{}:await pg.evaluate(([names,scanSrc,o])=>{const scan=eval('('+scanSrc+')');const B={safe:['SAFE','buildSafehouse'],ammo:['AMMO','ammoBuild'],shop:['SHOP','buildShop'],mall:['MALL','buildMall'],casino:['CAS','casinoBuild'],bank:['BANK','bankBuild'],jail:['JAIL','buildJail'],motel:['MOTEL','motelRoomBuild'],lab:['LAB','labBuild'],burger:['BURG','burgBuild']};
  const roots=[];for(const n of names){try{if(n==='pawn'){if(HEIST.pawnGrp){scene.remove(HEIST.pawnGrp);HEIST.pawnGrp=null}buildPawn();roots.push([n,HEIST.pawnGrp]);continue}
    const [o,f]=B[n],O=eval(o);if(O.grp){scene.remove(O.grp);O.grp=null}eval(f)();roots.push([n,O.grp])}catch(e){roots.push([n,null])}}
  return scan({roots,zones:null,maxEscape:1,obl:o.obl,oblQ:o.oblQ,minArea:o.minArea})},[names,scanInPage.toString(),opt]);
 if(opt.ext)report.exteriors=await pg.evaluate(([scanSrc,o])=>{const scan=eval('('+scanSrc+')');const Z=[];const add=(n,r,m=6)=>{if(r)Z.push({n,x0:r[0]-m,z0:r[1]-m,x1:r[2]+m,z1:r[3]+m})};
  for(const l of city.lms||[])add(l.name,city.rects[l.ri]);add('motel',city.rects[city.motelRi]);add('tire',city.rects[city.tireRi]);const A=city.air;if(A)add('air',[A.ix0,A.iz0,A.ix1,A.iz1],2);
  if(typeof HLOD!=='undefined'){HLOD.on=false;cullChunks()} /* v1 r49: HLOD (js/66) esconde as malhas de origem dos chunks distantes */
  const roots=[];for(const ch of city.chunks.values())roots.push(['chunk '+ch.key,ch.group]);const r=scan({roots,zones:Z,maxEscape:6,obl:o.obl,oblQ:o.oblQ,minArea:o.minArea});
  const byZone={};for(const k in r)for(const h of r[k].list){(byZone[h.zone]=byZone[h.zone]||{hits:0,area:0,list:[]});const z=byZone[h.zone];z.hits++;z.area=+(z.area+h.area).toFixed(3);z.list.push(h)}
  for(const z of Object.values(byZone))z.list.sort((a,b)=>b.area-a.area);return byZone},[scanInPage.toString(),opt]);
 /* --city: a cidade inteira (todos os chunks, prédios comuns, calçadas, mobiliário), agrupada por tipo de face e por linha de código */
 if(opt.city)report.city=await pg.evaluate(([scanSrc,o])=>{const scan=eval('('+scanSrc+')');const res={kinds:{},lines:{},list:[]};
  if(typeof HLOD!=='undefined'){HLOD.on=false;cullChunks()} /* v1 r49: HLOD (js/66) */
  for(const ch of city.chunks.values()){/* carros estacionados ficam de fora: aqui é só o cenário */const skip=new Set();for(const v of [...(ch.cars||[]),...(typeof vehicles!=='undefined'?vehicles:[])])for(const k in v)if(v[k]&&v[k].isObject3D&&v[k]!==ch.group)skip.add(v[k]);const r=scan({skip,roots:[['c',ch.group]],zones:null,maxEscape:6,obl:o.obl,oblQ:o.oblQ,minArea:o.minArea,skipInst:true});
   for(const h of (r.c?r.c.list:[])){h.zone='chunk '+ch.key;res.list.push(h);const K=res.kinds[h.kind]||(res.kinds[h.kind]={hits:0,area:0});K.hits++;K.area+=h.area;
    const ln=(h.lines&&h.lines[0])||'(fora do MB)',Lr=res.lines[ln]||(res.lines[ln]={hits:0,area:0,ex:h});Lr.hits++;Lr.area+=h.area}}
  res.list.sort((a,b)=>b.area-a.area);res.hits=res.list.length;res.area=+res.list.reduce((s,h)=>s+h.area,0).toFixed(3);return res},[scanInPage.toString(),opt]);
 report.errors=err;fs.writeFileSync('zfight-report.json',JSON.stringify(report,null,1));
 const show=(title,obj)=>{console.log('\n== '+title);for(const [k,o] of Object.entries(obj||{})){console.log(`${k.padEnd(10)} conflitos ${String(o.hits).padStart(4)}  área ${o.area} m²`);
  for(const h of o.list.slice(0,opt.top))console.log(`   ${h.kind} ${h.ax==='o'?'n'+JSON.stringify(h.n):h.ax}${h.sg>0?'+':h.sg<0?'-':'±'} ${JSON.stringify(h.p)}  ${h.area} m²  Δ${h.dc}  linhas ${h.lines&&h.lines.length?h.lines.join(' | '):'(fora do MB)'}\n      ${h.A}  ×  ${h.B}`)}};
 if(!opt.noint)show('INTERIORES (seed '+opt.seed+', tamanho '+opt.size+(opt.off?', ZF desligado':'')+')',report.interiors);if(opt.ext)show('EXTERIORES ESPECIAIS',report.exteriors);
 if(report.city){const C=report.city;console.log(`\n== CIDADE INTEIRA: ${C.hits} conflitos, ${C.area} m²`);console.log('-- por tipo de face (piso/teto = normal Y; parede ⟂X / ⟂Z = paredes alinhadas; parede girada / rampa = planos inclinados)');
  for(const [k,o] of Object.entries(C.kinds).sort((a,b)=>b[1].area-a[1].area))console.log(`   ${k.padEnd(14)} ${String(o.hits).padStart(5)}  ${o.area.toFixed(3)} m²`);
  console.log('-- por linha de código (1ª linha que gerou a face)');for(const [k,o] of Object.entries(C.lines).sort((a,b)=>b[1].area-a[1].area).slice(0,opt.top))console.log(`   ${String(o.hits).padStart(5)}  ${o.area.toFixed(3).padStart(8)} m²  ${k}\n          ex.: ${o.ex.kind} ${JSON.stringify(o.ex.p)}  ${o.ex.A} × ${o.ex.B}`);
  console.log('-- maiores');for(const h of C.list.slice(0,opt.top))console.log(`   ${h.kind} ${JSON.stringify(h.p)}  ${h.area} m²  Δ${h.dc}  ${h.lines&&h.lines.length?h.lines.join(' | '):'(fora do MB)'}`)}
 if(err.length)console.log('\nErros da página:',err.slice(0,5));console.log('\nRelatório completo: zfight-report.json');await b.close()})();
