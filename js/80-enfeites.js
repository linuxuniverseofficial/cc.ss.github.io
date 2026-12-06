'use strict';
/* v1 r110 (José) · ENFEITES-IMPOSTOR: pedras, restos de mata, beira de rio, roça, canteiros/vasos/sebes da cidade, lixo amontoado e a
   mata seca da Point Haze. Todos são impostores com PBR (regra do js/78) gerados no tools/arvores e espalhados no loading por
   enfBuild() (js/12, depois do matoBuild/algaBuild e antes do timpFinish). Sorteio próprio da seed (sem R()), igual em todo aparelho.
   - Areia da praia: pedrinhas soltas e galhos trazidos pela maré (sem colisor).
   - Roça/mata (triângulos de grama do js/77, fora da faixa da orla): touceiras de capim, flores do campo, pedras, rochas (com colisor),
     e perto das árvores: troncos caídos e tocos (com colisor baixo) e galhos secos.
   - Rios limpos: juncos/taboas na beira (água a ≤1,4 m da margem) e aguapés boiando em grupos.
   - Cidade: flores nos parques, vasos de planta encostados nas fachadas (calçada), sebe nos fundos de alguns quintais (lado oposto à rua),
     pilhas de lixo e entulho nos terrenos baldios ('lot').
   - Point Haze: mais árvores secas (colisor), rochas, tocos, galhos, pedras e musgo.
   Synthwave: tom verde-azulado; Mundo Invertido: tons secos/escuros (nada de flor). Desligar: ENF.on=false antes de gerar a cidade. */
const ENF={on:true,n:{},ms:0};
function enfBuild(){ENF.n={};if(!ENF.on||!city||!city.chunks||typeof TIMP==='undefined'||!TIMP.on||typeof timpProp!=='function')return;
 const t0=performance.now(),rnd=mulberry32(((S.seed*1597334677)^0xe7f3)>>>0),E=city.ext,st=city.st||{},night=!!st.synth,inv=S.style==='inverted',haze=!!city.haze;
 const W=c=>night?[c[0]*.3,c[1]*.58,c[2]*.7]:inv?[c[0]*.62,c[1]*.56,c[2]*.5]:c,one=()=>[.92+rnd()*.16,.92+rnd()*.16,.9+rnd()*.14];
 const cnt=k=>{ENF.n[k]=(ENF.n[k]||0)+1},yaw=()=>rnd()*6.2832;
 const put=(k,x,y,z,h,w,cast,tint)=>{timpProp(k,x,y,z,h,w,yaw(),W(tint||one()),cast);cnt(k)};
 const col=(x,z,r,kind,low)=>{const c=addCol(x-r,z-r,x+r,z+r,kind||'rock');if(low)c.low=low;return c};
 const blocked=(x,z,r)=>{if(typeof matoBlocked==='function'&&matoBlocked(x,z,r))return true;for(const q of query(x,z,r)){if(q.dead)continue;if(q.kind==='tree'&&Math.hypot(x-(q.x0+q.x1)/2,z-(q.z0+q.z1)/2)<r+.3)return true}return false};
 /* árvores (para os restos de mata) */
 const G=new Map(),gk=(x,z)=>Math.floor(x/8)*100003+Math.floor(z/8);for(const ch of city.chunks.values())for(const t of ch.trees||[]){const k=gk(t.x,t.z);let l=G.get(k);if(!l){l=[];G.set(k,l)}l.push(t)}
 const nearTree=(x,z)=>{let d=1e9;const gx=Math.floor(x/8),gz=Math.floor(z/8);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=G.get((gx+a)*100003+gz+b);if(l)for(const t of l){const e=Math.hypot(t.x-x,t.z-z);if(e<d)d=e}}return d};
 if(haze){enfHaze(rnd,put,col,blocked);ENF.ms=Math.round(performance.now()-t0);return}
 /* 1) praia: pedrinhas e galhos da maré */
 if(city.coast>=0&&typeof outDist==='function'){const M=40;let ok=0,okg=0;
  for(let i=0;i<30000&&(ok<900||okg<60);i++){const x=-M+rnd()*(E+2*M),z=-M+rnd()*(E+2*M),u=outDist(x,z);if(!(u>SAND_FLAT+1&&u<SHORE-1.5))continue;if(inWater(x,z))continue;
   const y=groundY(x,z);if(blocked(x,z,.6))continue;
   if(u>SHORE-7&&okg<60&&rnd()<.15){put('galhos',x,y,z,.25,.7,false,[.8,.74,.62]);okg++;continue}
   if(ok<900){const s=rnd();put('pedra',x,y-.02,z,.08+s*.22,.14+s*.3,false,[.95+rnd()*.15,.92+rnd()*.12,.86+rnd()*.12]);ok++}}}
 /* 2) roça/mata e parques (triângulos de grama) */
 for(const ch of city.chunks.values()){const g=ch.grass;if(!g)continue;const T=g.t;
  for(let k=0;k<g.n;k++){if(g.f&&g.f[k])continue;const o=k*18,ax=T[o],ay=T[o+1],az=T[o+2],e1x=T[o+3]-ax,e1y=T[o+4]-ay,e1z=T[o+5]-az,e2x=T[o+6]-ax,e2y=T[o+7]-ay,e2z=T[o+8]-az;
   const area=Math.abs(e1x*e2z-e1z*e2x)/2;if(area<2)continue;const rural=isRural(ax+(e1x+e2x)/3,az+(e1z+e2z)/3);
   const D=rural?{capim:.012,flores:inv?0:.005,pedra:.004,rocha:.0005,tronco:.0012,toco:.002,galhos:.003}:{flores:inv?0:.003,pedra:.0008};
   for(const kk in D){let n=area*D[kk];n=Math.floor(n)+(rnd()<n-Math.floor(n)?1:0);
    for(let i=0;i<n;i++){let u=rnd(),w=rnd();if(u+w>1){u=1-u;w=1-w}const x=ax+e1x*u+e2x*w,y=ay+e1y*u+e2y*w,z=az+e1z*u+e2z*w;
     if(Math.abs(groundY(x,z)-y)>.06||grassCov(g,k,x,y,z))continue;const resto=kk==='tronco'||kk==='toco'||kk==='galhos';if((resto||kk==='rocha')&&matoNoTree(x,z,1))continue; /* v1 r171: nada em cima de pista/pátio; aeroporto sem tronco/rocha */if(resto&&nearTree(x,z)>8)continue;
     const r0=kk==='rocha'?2:kk==='tronco'?2:1;if(blocked(x,z,r0))continue;const s=rnd();
     if(kk==='capim')put('capim',x,y,z,.7+s*.6,.4+s*.3,false,inv?[.8,.66,.42]:[.9+rnd()*.2,.95+rnd()*.15,.85]);
     else if(kk==='flores')put('flores',x,y,z,.35+s*.2,.35+s*.2,false,[1,1,1]);
     else if(kk==='pedra')put('pedra',x,y-.03,z,.18+s*.3,.25+s*.35,true);
     else if(kk==='rocha'){put('rocha',x,y-.1,z,1+s*.9,1.4+s*1.1,true);col(x,z,.9+s*.7)}
     else if(kk==='tronco'){const a=yaw(),L=2.6+s*1.2;timpProp('tronco',x,y,z,.55+s*.3,L/2,a,W(one()),!rural);cnt('tronco');const dx=Math.abs(Math.cos(a))*L/2,dz=Math.abs(Math.sin(a))*L/2;const c=addCol(x-Math.max(dx,.35),z-Math.max(dz,.35),x+Math.max(dx,.35),z+Math.max(dz,.35),'rock');c.low=.55}
     else if(kk==='toco'){put('toco',x,y,z,.45+s*.3,.45+s*.25,!rural);col(x,z,.35,'rock',.6)}
     else put('galhos',x,y,z,.25+s*.15,.6+s*.4,false,inv?[.6,.55,.5]:[.9,.85,.8])}}}}
 /* 3) rios limpos: juncos na beira, aguapés boiando */
 if(city.riv&&city.riv.size&&typeof waterAt==='function'){let nj=0,na=0;const wet=(x,z)=>waterAt(x,z)&&riverZone(x,z);
  for(let i=0;i<60000&&(nj<1100||na<160);i++){const x=rnd()*E,z=rnd()*E;if(!wet(x,z)||(typeof pollAt==='function'&&pollAt(x,z)>.45))continue;
   /* v1 r180 (José): ponte sobre o rio (waterAt falso na pista, riverZone verdadeiro) não é margem — junco/aguapé ali ficava
      enfileirado na água ao lado da ponte (levadiça: "lama na água"). Mesmo consumo do rnd() (putIf gasta o yaw()), só não põe. */
   const putIf=(ok,k,x,y,z,h,w,cast,tint)=>{if(ok)put(k,x,y,z,h,w,cast,tint);else yaw()};
   let edge=9,bri=false;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])for(const d of [1.4,3,6])if(!wet(x+dx*d,z+dz*d)){edge=Math.min(edge,d);if(riverZone(x+dx*d,z+dz*d))bri=true;break}
   if(edge<=1.4&&nj<1100){const s=rnd();putIf(!bri,'junco',x,RY-.45,z,1.6+s*.8,.4+s*.2,false,inv?[.55,.5,.4]:one());nj++}
   else if(edge>=3&&edge<=6&&na<160){const n=3+Math.floor(rnd()*6);for(let j=0;j<n;j++){const a=yaw(),d=Math.sqrt(rnd())*1.6,ax=x+Math.cos(a)*d,az=z+Math.sin(a)*d;if(!wet(ax,az))continue;const s=rnd();putIf(!bri,'aguape',ax,RY-.05,az,.3+s*.15,.35+s*.2,false,inv?[.5,.5,.42]:one())}na++}}}
 /* 4) cidade: vasos nas fachadas (calçada) */
 if(!inv){const V=new Map(),vk=(x,z)=>Math.floor(x/6)*100003+Math.floor(z/6);
  for(const ch of city.chunks.values()){const pv=ch.pave;if(!pv)continue;
   for(let k=0;k<pv.length;k+=7){const ax=pv[k],az=pv[k+1],e1x=pv[k+2]-ax,e1z=pv[k+3]-az,e2x=pv[k+4]-ax,e2z=pv[k+5]-az,y=pv[k+6],area=Math.abs(e1x*e2z-e1z*e2x)/2;
    let n=area*.03;n=Math.floor(n)+(rnd()<n-Math.floor(n)?1:0);
    for(let i=0;i<n;i++){let u=rnd(),w=rnd();if(u+w>1){u=1-u;w=1-w}const x=ax+e1x*u+e2x*w,z=az+e1z*u+e2z*w;if(isRural(x,z)||V.has(vk(x,z)))continue;
     let wall=false;for(const q of query(x,z,1.1)){if(q.dead||q.kind!=='bld')continue;const cx=clamp(x,q.x0,q.x1),cz=clamp(z,q.z0,q.z1),d=Math.hypot(x-cx,z-cz);if(d>.2&&d<1.3){wall=true;break}}
     if(!wall||Math.abs(groundY(x,z)-y)>.03)continue;let pole=false;for(const q of query(x,z,1.2))if(!q.dead&&(q.kind==='pole'||q.kind==='tlight'||q.kind==='bin'||q.kind==='tree'||(q.kind==='rock'&&(q.x1-q.x0)*(q.z1-q.z0)<40)))pole=true;if(pole)continue;
     V.set(vk(x,z),1);const s=rnd();put('vaso',x,y,z,.95+s*.35,.32+s*.08,true,one());col(x,z,.3,'rock',.9)}}}
  for(const ch of city.chunks.values())ch.pave=null}
 /* 5) quintais: sebe nos fundos (lado oposto à rua), passável */
 if(!inv)for(const ch of city.chunks.values())for(const L of ch.lawns||[]){const [x0,z0,x1,z1,y]=L,w=x1-x0,d=z1-z0;if(w<4||d<4||w*d>600||isRural((x0+x1)/2,(z0+z1)/2)||rnd()>.32)continue;
  const sides=[[x0,z0,x1,z0,0,-1],[x0,z1,x1,z1,0,1],[x0,z0,x0,z1,-1,0],[x1,z0,x1,z1,1,0]];let front=-1;
  for(const dd of [3.2,6,9])if(front<0)for(let i=0;i<4;i++){const s2=sides[i],mx=(s2[0]+s2[2])/2+s2[4]*dd,mz=(s2[1]+s2[3])/2+s2[5]*dd;if(groundY(mx,mz)<.05&&!inWater(mx,mz)){front=i;break}}if(front<0)continue;
  const b=sides[front^1],L2=Math.hypot(b[2]-b[0],b[3]-b[1]),n=Math.max(1,Math.round(L2/1.5)),M=TIMP.meta.sebe,ya=Math.atan2(-(b[3]-b[1]),b[2]-b[0]),tint=W([.95+rnd()*.1,1,.95]);
  for(let i=0;i<n;i++){const t=(i+.5)/n,x=b[0]+(b[2]-b[0])*t-b[4]*.45,z=b[1]+(b[3]-b[1])*t-b[5]*.45;if(blocked(x,z,.4))continue;timpAddProp('sebe',x,y,z,(L2/n/2+.06)/M.wr,1.05/M.height,ya,tint,true);cnt('sebe')}}
 /* 6) terrenos baldios: lixo amontoado e entulho */
 for(let ri=0;ri<(city.info||[]).length;ri++){const f=city.info[ri],r=city.rects[ri];if(!f||!r||f.kind!=='lot')continue;const n=1+Math.floor(rnd()*3);if(f.airport||f.casino||f.club||f.deal||f.dealgas)continue; /* v1 r171: lote especial (aeroporto, cassino, boate, concessionária) não é terreno baldio: sem monte de lixo */
  for(let i=0;i<n;i++){const x=r[0]+2+rnd()*Math.max(.1,r[2]-r[0]-4),z=r[1]+2+rnd()*Math.max(.1,r[3]-r[1]-4);if(blocked(x,z,1.4))continue;const y=groundY(x,z),s=rnd();
   put('lixo',x,y,z,.8+s*.5,.8+s*.5,true,one());col(x,z,.8,'rock',.9);for(let j=0;j<4;j++){const a=yaw(),dd=1.2+rnd()*1.5;put('pedra',x+Math.cos(a)*dd,y-.02,z+Math.sin(a)*dd,.12+rnd()*.15,.2+rnd()*.25,false,[.78,.74,.7])}}}
 ENF.ms=Math.round(performance.now()-t0)}
/* Point Haze: ilha mais cheia — árvores secas (colisor), rochas, tocos, galhos, pedras e musgo */
/* v1 r164 (José: "a sujeira concentrada na borda espalhada proporcionalmente pela ilha toda"): antes tudo saía num anel de ~10 m entre
   a grade e a praia. Agora o sorteio é uniforme por ÁREA em toda a terra (até 2,5 m da água), mesmas quantidades; as árvores secas
   daqui só preenchem fora da grade (a grade recebe as do buildChunk, na mesma densidade — hazeTreePlan). Fora do castelo e do alçapão. */
function enfHaze(rnd,put,col,blocked){if(typeof hazeRay!=='function')return;const cm=city.hazeCalm,TP=hazeTreePlan(),lim={seca:TP.out,rocha:90,toco:70,galhos:110,pedra:320,musgo:420};const got={};
 const E=city.ext,M=SHORE+2,kp=hazeSafeKeep(1.5),hh=hazeHatchXZ();
 for(let i=0;i<60000;i++){const x=-M+rnd()*(E+2*M),z=-M+rnd()*(E+2*M),u=hazeU(x,z);if(u>HZ_LAND_U)continue;if(inWater(x,z))continue;if(cm&&Math.hypot(x-cm[0],z-cm[1])<18)continue;
  if(kp&&x>kp[0]&&x<kp[2]&&z>kp[1]&&z<kp[3])continue;if(Math.hypot(x-hh[0],z-hh[1])<6)continue;
  const ks=Object.keys(lim).filter(k=>(got[k]||0)<lim[k]);if(!ks.length)break;const k=ks[Math.floor(rnd()*ks.length)],y=groundY(x,z),s=rnd();
  if(k==='seca'&&u<=RW/2)continue;if(query(x,z,.6).some(q=>!q.dead&&q.kind==='bld'))continue;
  if(blocked(x,z,k==='seca'||k==='rocha'?1.8:.8))continue;if((k==='seca'||k==='rocha'||k==='toco')&&query(x,z,1.6).some(q=>!q.dead&&(q.x1-q.x0)<4&&Math.hypot(x-(q.x0+q.x1)/2,z-(q.z0+q.z1)/2)<1.6+(q.x1-q.x0)/2))continue; /* não encosta em outra árvore/rocha */
  if(k==='seca'){put('seca',x,y,z,3.2+s*2.4,1.5+s*1.1,true,[.62+rnd()*.1,.58+rnd()*.08,.55]);col(x,z,.35)}
  else if(k==='rocha'){put('rocha',x,y-.15,z,1.2+s*1.4,1.6+s*1.6,true,[.75,.75,.76]);col(x,z,1+s*.9)}
  else if(k==='toco'){put('toco',x,y,z,.45+s*.3,.45+s*.3,true,[.62,.58,.55]);col(x,z,.35,'rock',.6)}
  else if(k==='galhos')put('galhos',x,y,z,.25+s*.15,.6+s*.5,false,[.62,.58,.55]);
  else if(k==='pedra')put('pedra',x,y-.03,z,.15+s*.3,.2+s*.4,false,[.8,.8,.82]);
  else{timpProp('arbusto',x,y,z,.18+s*.22,.45+s*.4,rnd()*6.2832,[.55+rnd()*.1,.7+rnd()*.1,.4],false);ENF.n.musgo=(ENF.n.musgo||0)+1} /* musgo: tufo baixo, verde-oliva */
  got[k]=(got[k]||0)+1}}
