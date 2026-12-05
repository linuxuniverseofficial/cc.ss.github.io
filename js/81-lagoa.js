'use strict';
/* ================= v1 r129 (José): LAGOA NA ROÇA =================
   - Sempre 1 lagoa por cidade (mapa normal 14×14; Point Haze e mapa do celular 7×7 ficam sem), num lote rural livre de 1 ou 2
     quarteirões (nunca no lugar de cemitério, motel, postos, indústria, mata, milharal, casa segura). Gerador próprio (seed ^ 0x1a6e0a):
     a cidade da seed não muda fora do lote da lagoa.
   - Sem muro de rio: margem de gramado que desce para a água (rampa); a pé, quem pisa na rampa escorrega para a água (como a foz da praia).
     Água em LAKE_Y (abaixo do chão), leito fundo no meio. Forma: superelipse dentro do lote (cantos arredondados).
   - 1 píer de madeira; só a lagoa grande (2 quarteirões) tem a canoa atracada (spot no JET, js/31; v1 r160: a pequena ficou sem). Sem barco/jet ski com piloto andando na lagoa.
   - Suja se cair na mancha de outono da indústria (vegAut, js/04): água marrom e lixo boiando.
   Funções: lakeChoose (geração, js/10), lakeH/lakeAt/lakeWet/lakeIn (chão, água, escorregar), lakeBlock (montagem, js/11),
   lakeRecut (corta o plano de asfalto sob o lote), lakeMap (mapa, js/15). Desligar: LAKE.on=false antes de gerar. */
const LAKE={on:true};
const LAKE_Y=-1.6,LAKE_BANK=5.5,LAKE_RIM=.2;
function lakeChoose(){city.lake=null;if(!LAKE.on||city.haze||city.N!==14||!city.info||!city.rects)return;
 const lr=mulberry32(((S.seed>>>0)^0x1a6e0a)>>>0);
 const taken=new Set();for(const l of city.lms||[])if(l.ri!=null)taken.add(l.ri);if(city.motelRi!=null)taken.add(city.motelRi);if(city.forest)taken.add(city.forest.ri);if(city.safeRi!=null)taken.add(city.safeRi);
 const ok=(f,r,i)=>f&&r&&f.kind==='rural'&&!f.forest&&!f.corn&&!f.reservedSpecial&&!f.airRestricted&&!f.isle&&!f.safe&&!f.para&&!f.tour&&!f.beachReserve&&!f.garage&&!taken.has(i)&&r[2]-r[0]>=44&&r[3]-r[1]>=44&&outDist((r[0]+r[2])/2,(r[1]+r[3])/2)<-P;
 const cand=[];city.info.forEach((f,i)=>{const r=city.rects[i];if(ok(f,r,i))cand.push(i)});if(!cand.length)return;
 const area=i=>{const r=city.rects[i];return(r[2]-r[0])*(r[3]-r[1])},big=cand.filter(i=>area(i)>BS*BS*1.6),one=cand.filter(i=>area(i)<=BS*BS*1.3);
 const want2=lr()<.5,pool=(want2&&big.length)?big:(one.length?one:cand),ri=pool[Math.floor(lr()*pool.length)],r=city.rects[ri],f=city.info[ri];
 f.lake=true;const cx=(r[0]+r[2])/2,cz=(r[1]+r[3])/2,w=r[2]-r[0],h=r[3]-r[1],B=LAKE_BANK+5;
 const L={ri,r:r.slice(),cx,cz,hx:w/2-B,hz:h/2-B,blocks:area(ri)>BS*BS*1.6?2:1,dirty:false};
 try{L.dirty=typeof vegAut==='function'&&vegAut(cx,cz)>.3}catch(e){}
 /* píer: de um dos 4 lados (sorteado), da borda do lote até ~6 m dentro da água */
 const sd=Math.floor(lr()*4),pw=1.3;let pr,jet;
 if(sd<2){const z=cz+(lr()-.5)*L.hz*.8,x0=sd===0?r[0]+1:r[2]-1,x1=sd===0?cx-L.hx+6:cx+L.hx-6;pr=[Math.min(x0,x1),z-pw,Math.max(x0,x1),z+pw];jet={x:x1+(sd===0?1.5:-1.5),z:z+3.2,a:sd===0?0:Math.PI}}
 else{const x=cx+(lr()-.5)*L.hx*.8,z0=sd===2?r[1]+1:r[3]-1,z1=sd===2?cz-L.hz+6:cz+L.hz-6;pr=[x-pw,Math.min(z0,z1),x+pw,Math.max(z0,z1)];jet={x:x+3.2,z:z1+(sd===2?1.5:-1.5),a:sd===2?Math.PI/2:-Math.PI/2}}
 L.pier=pr;L.jet=jet;L.rack=sd<2?{x:sd===0?r[0]+3.2:r[2]-3.2,z:(pr[1]+pr[3])/2+pw+1.4,ax:1}:{x:(pr[0]+pr[2])/2+pw+1.4,z:sd===2?r[1]+3.2:r[3]-3.2,ax:0}; /* v1 r131: suporte das varas de pesca (js/83) */city.lake=L;try{lakeRecut()}catch(e){console.warn('[lagoa] recorte',e)}}
/* altura do chão dentro do lote da lagoa (null fora) */
function lakeQ(L,x,z){const u=Math.abs(x-L.cx)/L.hx,v=Math.abs(z-L.cz)/L.hz;return Math.pow(Math.pow(u,2.6)+Math.pow(v,2.6),1/2.6)} /* superelipse 2,6: entre círculo e quadrado */
function lakeH(x,z){const L=city.lake;if(!L)return null;const r=L.r;if(x<=r[0]||x>=r[2]||z<=r[1]||z>=r[3])return null;
 const d=(lakeQ(L,x,z)-1)*Math.min(L.hx,L.hz);
 if(d>=LAKE_BANK)return LAKE_RIM;if(d>=0){const t=d/LAKE_BANK,s=t*t*(3-2*t);return LAKE_Y-.15+(LAKE_RIM-LAKE_Y+.15)*s}
 const t=Math.min(1,-d/14);return LAKE_Y-.15-2.6*t*t*(3-2*t)}
/* chão do jogo (groundY): píer = tábua; água = nível da lagoa; resto = rampa/gramado */
function lakeGY(x,z){const L=city.lake;if(!L||!lakeIn(x,z))return null;const p=L.pier;if(p&&x>p[0]&&x<p[2]&&z>p[1]&&z<p[3])return LAKE_RIM+.25;const h=lakeH(x,z);return h===null?null:h<LAKE_Y?LAKE_Y:h}
function lakeIn(x,z){const L=city.lake;if(!L)return false;const r=L.r;return x>r[0]&&x<r[2]&&z>r[1]&&z<r[3]}
function lakeWet(x,z,m){const L=city.lake;if(!L||!lakeIn(x,z))return false;if(L.pier&&x>L.pier[0]&&x<L.pier[2]&&z>L.pier[1]&&z<L.pier[3])return false;const h=lakeH(x,z);return h!==null&&h<LAKE_Y-(m||.05)}
/* chão + descida (para escorregar): {ground,y,wet,edge,dx,dz,sl} */
function lakeAt(x,z,grad){const h=lakeH(x,z);if(h===null)return null;const L=city.lake;if(L.pier&&x>L.pier[0]&&x<L.pier[2]&&z>L.pier[1]&&z<L.pier[3])return null;
 const r={ground:h,y:LAKE_Y,wet:h<LAKE_Y-.05,edge:clamp((h-LAKE_Y)/(LAKE_RIM-LAKE_Y),0,1),dx:0,dz:0,sl:0};
 if(grad){const e=.4,gx=(lakeH(x+e,z)-lakeH(x-e,z))/(2*e),gz=(lakeH(x,z+e)-lakeH(x,z-e))/(2*e),g=Math.hypot(gx,gz);r.sl=g;if(g>1e-4){r.dx=-gx/g;r.dz=-gz/g}}return r}
/* corta o plano de asfalto (y 0) sob o lote: senão ele tapa a água e a rampa (mesmo esquema de recorte do js/10) */
function lakeRecut(){const L=city.lake,gnd=city.gndMesh,CUTS0=city.gndCuts;if(!L||!gnd||!CUTS0)return;const E=city.ext,gsize=E+1600,CUTS=[...CUTS0,L.r];
 const G0=E/2-gsize/2,G1=E/2+gsize/2,xs=new Set([G0,G1]),zs=new Set([G0,G1]);for(const w of CUTS){xs.add(clamp(w[0],G0,G1));xs.add(clamp(w[2],G0,G1));zs.add(clamp(w[1],G0,G1));zs.add(clamp(w[3],G0,G1))}
 const X=[...xs].sort((a,b)=>a-b),Z=[...zs].sort((a,b)=>a-b),mb=new MB(),wc=COL('#ffffff');const em=(x0,x1,z0,z1)=>mb.quad([x0,0,z1],[x1,0,z1],[x1,0,z0],[x0,0,z0],0,1,0,[x0/9,z1/9,x1/9,z0/9],wc);
 for(let a=0;a<X.length-1;a++){let st=null;for(let b=0;b<Z.length-1;b++){const cx=(X[a]+X[a+1])/2,cz=(Z[b]+Z[b+1])/2,wet=CUTS.some(w=>cx>w[0]&&cx<w[2]&&cz>w[1]&&cz<w[3]);if(!wet){if(st===null)st=b}else if(st!==null){em(X[a],X[a+1],Z[st],Z[b]);st=null}}if(st!==null)em(X[a],X[a+1],Z[st],Z[Z.length-1])}
 for(const q of city.bridges||[]){const o=RW/2;if(!segExists(q[1],q[2],q[0]==='h'?0:1))continue;if(q[0]==='h')em(q[1]*P+o,(q[1]+1)*P-o,q[2]*P-o,q[2]*P+o);else em(q[1]*P-o,q[1]*P+o,q[2]*P+o,(q[2]+1)*P-o)}
 const m=mb.mesh(null);if(!m)return;const old=gnd.geometry;gnd.geometry=m.geometry;try{old.dispose()}catch(e){}}
/* montagem do lote (chamado no buildChunk, js/11, no lugar do lote rural). K = malhas do chunk. */
function lakeBlock(K){const L=city.lake;if(!L)return;const r=L.r,night=K.night,o=RW/2;
 const cG=K.cGrass,dirt=COL(night?'#3a3040':'#6e5a3e'),mud=COL(night?'#2a2430':'#4e3e2c'),wc=COL(night?'#141a40':'#2a78a4'),wd=L.dirty?COL(night?'#2a2420':'#4e5a3a'):wc;
 const S0=2,nx=Math.ceil((r[2]-r[0])/S0),nz=Math.ceil((r[3]-r[1])/S0),xs=[],zs=[];for(let i=0;i<=nx;i++)xs.push(r[0]+(r[2]-r[0])*i/nx);for(let j=0;j<=nz;j++)zs.push(r[1]+(r[3]-r[1])*j/nz);
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x0=xs[i],x1=xs[i+1],z0=zs[j],z1=zs[j+1],P4=[[x0,z1],[x1,z1],[x1,z0],[x0,z0]].map(([x,z])=>[x,lakeH(x,z),z]);
  const yc=(P4[0][1]+P4[1][1]+P4[2][1]+P4[3][1])/4,ref=[(x0+x1)/2,-30,(z0+z1)/2];
  if(Math.max(P4[0][1],P4[1][1],P4[2][1],P4[3][1])<LAKE_Y-.3){K.bed.qa(P4[0],P4[1],P4[2],P4[3],L.dirty?mud:riverBedCol(yc-LAKE_Y+RY,night),ref);continue}
  const col=yc>=LAKE_RIM-.01?cG:yc>LAKE_Y+.55?cG.clone().lerp(dirt,clamp((LAKE_RIM-yc)/1.6,0,.55)):dirt;K.side.qa(P4[0],P4[1],P4[2],P4[3],col,ref)}
 /* água: retângulo que cobre a área molhada (a rampa acima da água tapa o excesso) */
 const wx=L.hx+1,wz=L.hz+1;K.wat.flat(L.cx-wx,L.cz-wz,L.cx+wx,L.cz+wz,LAKE_Y,wd);
 if(!L.dirty)K.wave.quad([L.cx-wx,LAKE_Y+.012,L.cz+wz],[L.cx+wx,LAKE_Y+.012,L.cz+wz],[L.cx+wx,LAKE_Y+.012,L.cz-wz],[L.cx-wx,LAKE_Y+.012,L.cz-wz],0,1,0,[(L.cx-wx)/16,(L.cz+wz)/16,(L.cx+wx)/16,(L.cz-wz)/16],COL('#ffffff'));
 else{const jr=mulberry32(((S.seed>>>0)^0x1a7e5)>>>0);for(let k=0;k<14;k++){const a=jr()*6.283,q=Math.sqrt(jr())*.8,x=L.cx+Math.cos(a)*L.hx*q,z=L.cz+Math.sin(a)*L.hz*q;
   if(jr()<.5)K.det.geo(GEO.cyl,mtx(x,LAKE_Y+.12,z,.3,.7,.3,Math.PI/2,jr()*6,0),COL(jr()<.5?'#c8a020':'#3a6a3a'));else K.det.box(x-.4,LAKE_Y-.02,z-.3,x+.4,LAKE_Y+.15,z+.3,COL('#d8d4c8'))}}
 /* píer de madeira sobre estacas */
 if(L.pier){const p=L.pier,wood=COL(night?'#4a3a4a':'#8a6a46'),post=COL(night?'#3a2a36':'#5a4430');K.det.box(p[0],LAKE_RIM+.03,p[1],p[2],LAKE_RIM+.25,p[3],wood,{bottom:true});
  const along=(p[2]-p[0])>(p[3]-p[1]),len=along?p[2]-p[0]:p[3]-p[1];for(let t=1;t<len;t+=3)for(const s of[-1,1]){const x=along?p[0]+t:(p[0]+p[2])/2+s*1.05,z=along?(p[1]+p[3])/2+s*1.05:p[1]+t,g=lakeH(x,z);K.det.box(x-.12,Math.min(g,LAKE_Y)-.6,z-.12,x+.12,LAKE_RIM+.03,z+.12,post)}}
 if(L.rack){const q=L.rack,wood=COL(night?'#4a3a4a':'#7a5636'),rod=COL(night?'#2a2a3a':'#3a2a1c'),y=LAKE_RIM,ax=q.ax,A=(u,v)=>ax?[q.x+u,q.z+v]:[q.x+v,q.z+u]; /* suporte: 2 postes, travessa, 3 varas encostadas e um balde */
  for(const u of[-.7,.7]){const c=A(u,0);K.det.box(c[0]-.06,y,c[1]-.06,c[0]+.06,y+1.25,c[1]+.06,wood)}{const a=A(-.8,-.06),b=A(.8,.06);K.det.box(Math.min(a[0],b[0]),y+1.1,Math.min(a[1],b[1]),Math.max(a[0],b[0]),y+1.2,Math.max(a[1],b[1]),wood)}
  for(const u of[-.4,0,.4]){const c=A(u,.25);K.det.geo(GEO.cyl,mtx(c[0],y+.85,c[1],.025,1.8,.025,ax?.22:0,0,ax?0:.22),rod)}
  {const c=A(1.25,.3);K.det.geo(GEO.cyl,mtx(c[0],y+.2,c[1],.22,.4,.22),COL(night?'#3a4a6a':'#4a7aa8'))}addCol(q.x-.9,q.z-.9,q.x+.9,q.z+.9,'rock')}
 K.pierAdd&&K.pierAdd();}
/* gramado da margem: só tufo, sem árvore/arbusto extra do mato (flag 2 do grassScan, js/77) */
function lakeNoTrees(x,z){return lakeIn(x,z)}
/* mapa: água da lagoa por cima do lote (desenha a superelipse em faixas) */
function lakeMap(fr,colW,colB){const L=city.lake;if(!L)return;const r=L.r;fr(r[0],r[1],r[2],r[3],colB);for(let x=r[0];x<r[2];x+=2)for(let z=r[1];z<r[3];z+=2){const h=lakeH(x+1,z+1);if(h!==null&&h<LAKE_Y)fr(x,z,x+2.05,z+2.05,colW)}}
/* jet ski atracado no píer: um spot a mais na lista do JET (js/31) */
{const f0=typeof jetInit==='function'?jetInit:null;if(f0)jetInit=function(){const r=f0.apply(this,arguments);try{const L=city.lake;if(L&&L.jet&&!city.haze&&L.blocks>=2)JET.spots.push({x:L.jet.x,z:L.jet.z,a:L.jet.a,v:null,cd:0,lake:true,canoe:true})}catch(e){}return r}}
