'use strict';
/* Coastal Chaos · js/57-tuning-pecas.js — PEÇAS E PINTURAS DA OFICINA (v4 r76, pedido do José).
   Toda peça "de tuning" do carro é um item da oficina (Veloz e Nervoso): instala, tira e troca a cor.
   Peças: aerofólio (asa na tampa; de teto nos hatch), faixas laterais, estribos, santantônio, saídas de ar no capô.
   Pinturas especiais (uma por vez): fogo (chamas na lateral e no capô) e listras de corrida (capô, teto e tampa).
   - Dados: c.tk = {sp,sd,st,rb,hd,flame,stripes: '#rrggbb'} (só as instaladas) e c.tkSig = texto compacto ("sp141418.flameff3a00"),
     que vai no save (carRec/buildSave → tk), no online (s.c.tk / netCarRec) e na chave da malha (carGeoKey).
   - Desenho: geometria somada à lataria detalhada dentro do carParts (CAR_KIT_CUR → carKitParts), mesmo material da carroceria
     (cor por vértice) → nenhum shader/programa novo (regra da pré-carga), amassa/suja/queima junto. O LOD instanciado (longe) não mostra as peças.
   - Cidade: carro comum NÃO nasce com peça. Só o carro do trânsito que sorteia neon embaixo (ugRoll, js/21) pode vir com algumas (tkRandom).
   Script clássico (não é módulo): todos os js/NN-*.js dividem o mesmo escopo global e entram na ordem do index.html. */
const TK_LOW=['sedan','sports','hatch','wagon','mini','conv','roadster','crossover','longnose','muscle','coupe','regent','bubble','hothatch'];
const TK={
 items:[
  {k:'sp',n:['AEROFÓLIO','SPOILER'],d:['Asa na tampa traseira (de teto nos hatch).','Rear wing (roof spoiler on hatchbacks).'],p:250,col:'#141418',types:TK_LOW},
  {k:'sd',n:['FAIXAS LATERAIS','SIDE STRIPES'],d:['Faixas nas portas, entre as rodas.','Stripes on the doors, between the wheels.'],p:150,col:'#141418',types:[...TK_LOW,'suv','pickup','van','suv7','offroad']},
  {k:'hd',n:['SAÍDAS DE AR NO CAPÔ','HOOD VENTS'],d:['Tomada de ar e grelhas de corrida no capô.','Racing scoop and louvers on the hood.'],p:200,col:'#141418',types:[...TK_LOW,'suv','pickup','suv7','offroad']},
  {k:'st',n:['ESTRIBOS','SIDE STEPS'],d:['Degraus embaixo das portas.','Running boards under the doors.'],p:200,col:'#26262a',types:['suv','pickup','crossover','van','suv7','offroad']},
  {k:'rb',n:['SANTANTÔNIO','ROLL BAR'],d:['Arco de proteção atrás dos bancos.','Roll bar behind the seats.'],p:350,col:'#26262a',types:['pickup','conv','roadster']},
  {k:'flame',paint:true,n:['PINTURA FOGO','FLAME PAINT'],d:['Chamas nas laterais e no capô.','Flames on the sides and hood.'],p:450,col:'#ff3a00',types:[...TK_LOW,'suv','pickup','van','suv7','offroad']},
  {k:'stripes',paint:true,n:['LISTRAS DE CORRIDA','RACING STRIPES'],d:['Duas listras do capô à tampa.','Twin stripes from hood to trunk.'],p:300,col:'#f4f4f0',types:[...TK_LOW,'suv','pickup','van','suv7','offroad']}
 ],recol:50,sel:null,pick:null};
TK.byK={};for(const it of TK.items){TK.byK[it.k]=it;it.ts=new Set(it.types)}
const TK_RE=/^(sp|sd|hd|st|rb|flame|stripes)([0-9a-f]{6})$/i;
function tkL(a){return S.lang==='en'?a[1]:a[0]}
function tkAvail(type){return TK.items.filter(it=>it.ts.has(type))}
/* objeto ou texto → objeto limpo (só peças que existem para o tipo; uma pintura só) */
function tkNorm(v,type){let o=null;if(typeof v==='string'){o={};for(const p of v.split('.')){const m=TK_RE.exec(p);if(m)o[m[1].toLowerCase()]='#'+m[2].toLowerCase()}}else if(v&&typeof v==='object')o=v;if(!o)return null;
 const r={};let n=0;for(const it of TK.items){const h=o[it.k];if(typeof h!=='string'||!/^#[0-9a-f]{6}$/i.test(h)||(type&&!it.ts.has(type)))continue;if(it.paint&&(r.flame||r.stripes))continue;r[it.k]=h.toLowerCase();n++}return n?r:null}
function tkSigOf(o){if(!o)return'';let s='';for(const it of TK.items)if(o[it.k])s+=(s?'.':'')+it.k+o[it.k].slice(1);return s}
/* aplica no carro (remonta a malha detalhada se mudou) */
function tkSet(c,v){if(!c)return;const o=tkNorm(v,c.type),sig=tkSigOf(o);if((c.tkSig||'')===sig)return;c.tk=o;c.tkSig=sig;if(c.g){dropCarMesh(c);buildCarMesh(c)}}
/* carro noturno do trânsito (o que sorteou neon embaixo): pode vir com 1–3 peças e às vezes pintura especial */
const TK_RND_COLS=['#141418','#f4f4f0','#d62828','#ff6a1a','#f2c21a','#1ac8c8','#2a6ad6','#ff4fa3','#8a3ad6','#9aa0a8'];
function tkRandom(c){const av=tkAvail(c.type);if(!av.length)return;const parts=av.filter(it=>!it.paint),o={};const n=1+Math.floor(Math.random()*3);
 for(let i=0;i<n&&parts.length;i++){const it=parts.splice(Math.floor(Math.random()*parts.length),1)[0];o[it.k]=Math.random()<.5?it.col:TK_RND_COLS[Math.floor(Math.random()*TK_RND_COLS.length)]}
 if(Math.random()<.35){const pt=av.filter(it=>it.paint);if(pt.length){const it=pt[Math.floor(Math.random()*pt.length)];o[it.k]=it.k==='flame'?(Math.random()<.6?'#ff3a00':c.neonCol||'#2a6ad6'):(Math.random()<.5?'#f4f4f0':'#141418')}}
 tkSet(c,o)}
if(typeof ugRoll==='function')ugRoll=(f=>function(c){f.apply(this,arguments);try{if(c&&c.neon&&!c.tk&&Math.random()<.65)tkRandom(c)}catch(e){}})(ugRoll);

/* ================= GEOMETRIA (chamada de dentro do carParts, só na malha detalhada) ================= */
const TKG={box:new THREE.BoxGeometry(1,1,1)};TKG.box.userData.cached=true;
function tkSecTop(P,z){let y=-1e9;const n=P.length;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],z0=a[0]<b[0]?a[0]:b[0],z1=a[0]<b[0]?b[0]:a[0];if(z<z0||z>z1)continue;const yy=z1-z0<1e-6?Math.max(a[1],b[1]):a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0]);if(yy>y)y=yy}return y}
function tkSecsTop(SS,x,z){if(!SS||SS.length<2||x<SS[0].x||x>SS[SS.length-1].x)return -1e9;let i=0;while(i<SS.length-2&&SS[i+1].x<x)i++;const A=SS[i],B=SS[i+1],k=Math.max(0,Math.min(1,(x-A.x)/((B.x-A.x)||1)));const ya=tkSecTop(A.p,z),yb=tkSecTop(B.p,z);if(ya<-1e8||yb<-1e8)return Math.max(ya,yb);return ya+(yb-ya)*k}
function carKitParts(K,E){const{type,t,L,hw,body,LB,LO,CO,S,strip,yBase,dark}=E;if(!LB)return;
 const top=(x,z)=>{let y=tkSecsTop(LB,x,z);if(CO&&CO.CS){const yc=tkSecsTop(CO.CS,x,z);if(yc>y)y=yc}return y};
 const C=h=>COL(h),R0=E.R0,R1=E.R1,beltY=(CO?CO.yb:(LO?LO.yF:1))-.05,capF=t.arch?t.arch.capF:2*t.wr+.05;
 const hoodX0=CO?CO.xf0+.04:type==='conv'?L*.12+.06:type==='roadster'?L*.1+.06:null,hoodX1=L/2-.14; /* v5 r13: conversível/roadster (sem cabine) = capô começa no para-brisa */
 /* decalque colado na lateral: trapézio (x de a0→a1 embaixo em y0, b0→b1 em cima em y1) */
 const sideQuad=(a0,a1,b0,b1,y0,y1,col,o)=>{const n=Math.max(1,Math.ceil(Math.max(Math.abs(a1-a0),Math.abs(b1-b0))/.14));
  for(const zs of [-1,1]){const P=(x,y)=>[x,y,zs*(S(x,y)+o)];for(let k=0;k<n;k++){const u0=k/n,u1=(k+1)/n,xa0=a0+(a1-a0)*u0,xa1=a0+(a1-a0)*u1,xb0=b0+(b1-b0)*u0,xb1=b0+(b1-b0)*u1;
   body.qa(P(xa0,y0),P(xa1,y0),P(xb1,y1),P(xb0,y1),col,[(xa0+xa1)/2,(y0+y1)/2,0])}}};
 /* decalque no topo (capô/teto/tampa): trapézio em x por z */
 const topQuad=(a0,a1,b0,b1,z0,z1,col,o)=>{const n=Math.max(1,Math.ceil(Math.max(Math.abs(a1-a0),Math.abs(b1-b0))/.12));const P=(x,z)=>[x,top(x,z)+o,z];
  for(let k=0;k<n;k++){const u0=k/n,u1=(k+1)/n,xa0=a0+(a1-a0)*u0,xa1=a0+(a1-a0)*u1,xb0=b0+(b1-b0)*u0,xb1=b0+(b1-b0)*u1,pa=P(xa0,z0),pb=P(xa1,z0),pc=P(xb1,z1),pd=P(xb0,z1);
   if(pa[1]<-1e8||pb[1]<-1e8||pc[1]<-1e8||pd[1]<-1e8)continue;body.qa(pa,pb,pc,pd,col,[(xa0+xb1)/2,pa[1]-1,(z0+z1)/2])}};
 const tilted=(x0,x1,z,yOff,h,w,col)=>{const ya=top(x0,z),yb=top(x1,z);if(ya<-1e8||yb<-1e8)return;const rz=Math.atan2(yb-ya,x1-x0),len=Math.hypot(x1-x0,yb-ya),xm=(x0+x1)/2,ym=(ya+yb)/2;
  body.geo(TKG.box,mtx(xm-Math.sin(rz)*(yOff+h/2),ym+Math.cos(rz)*(yOff+h/2),z,len,h,w,0,0,rz),col)};
 /* ---- pinturas ---- */
 if(K.flame){const base=C(K.flame),warm=(()=>{const h={};base.getHSL(h);return h.h<.17||h.h>.9})(),
   mid=warm?base.clone().lerp(C('#ffb21a'),.6):base.clone().lerp(C('#ffffff'),.4),inn=warm?C('#ffe45a'):base.clone().lerp(C('#ffffff'),.78);
  const tong=(v,m,ph)=>.28+.72*Math.pow(Math.abs(Math.sin(Math.PI*m*v+ph)),1.25);
  /* laterais: as chamas nascem no para-lama dianteiro e lambem para trás */
  const ya=yBase+.1,yb=beltY,xS0=t.wb-R1-.03,xS1=Math.min(L/2-.32,t.wb+R0*.6),xMin=-t.wb+R1+.1,Lm=xS0-xMin,N=22;
  if(yb-ya>.12&&Lm>.6)for(const[v0,v1,sc,col,o] of [[0,1,1,base,.006],[.07,.93,.74,mid,.009],[.15,.85,.46,inn,.012]])for(let r=0;r<N;r++){
   const va=v0+(v1-v0)*r/N,vb=v0+(v1-v0)*(r+1)/N,y0=ya+(yb-ya)*va,y1=ya+(yb-ya)*vb,xs=y=>y>capF+.02?xS1:xS0,len=v=>Lm*sc*tong(v,2.5,.35)*(1-.25*Math.abs(v-.5));
   sideQuad(xs(y0),xs(y0)-len(va),xs(y1),xs(y1)-len(vb),y0,y1,col,o)}
  /* capô: chamas da frente para o para-brisa */
  if(hoodX0!==null&&hoodX1-hoodX0>.35){ /* v5 r13: .6 → .35 (capô curto do mini/bubble ficava sem fogo) */const zw=hw-.24,Lh=hoodX1-hoodX0-.05,M=26;
   for(const[v0,v1,sc,col,o] of [[0,1,1,base,.006],[.06,.94,.72,mid,.009],[.13,.87,.44,inn,.012]])for(let r=0;r<M;r++){const va=v0+(v1-v0)*r/M,vb=v0+(v1-v0)*(r+1)/M,len=v=>Lh*sc*tong(v,3,0)*(.55+.45*Math.sin(Math.PI*v));
    topQuad(hoodX1,hoodX1-len(va),hoodX1,hoodX1-len(vb),-zw+2*zw*va,-zw+2*zw*vb,col,o)}}}
 if(K.stripes){const col=C(K.stripes),zi=Math.max(.06,hw*.07),zo=zi+Math.max(.16,hw*.19),x0=-L/2+.12,x1=L/2-.12,step=.07;
  for(const zs of [-1,1]){const za=zs>0?zi:-zo,zb=zs>0?zo:-zi,zc=(za+zb)/2;for(let x=x0;x<x1-1e-4;x+=step){const xb=Math.min(x1,x+step),ya=top(x,zc),yb=top(xb,zc);if(ya<-1e8||yb<-1e8)continue;
    if(Math.abs((yb-ya)/(xb-x))>.35)continue; /* vidro (para-brisa, vigia) e quinas: sem listra */topQuad(x,xb,x,xb,za,zb,col,.007)}}}
 /* ---- peças ---- */
 if(K.sd){const col=C(K.sd),x0=-t.wb+R1+.1,x1=t.wb-R1-.1,ya=yBase+.12,yr=beltY-ya,y0=ya+yr*.32;
  if(x1-x0>.5&&yr>.15){strip(x0,x1,y0,y0+Math.min(.13,yr*.35),col,.017);strip(x0+.08,x1,y0-.055,y0-.03,col,.017) /* acima da camada mais alta do fogo (.012): sem z-fight */}}
 if(K.st){const col=C(K.st),x0=-t.wb+R1+.08,x1=t.wb-R1-.08,y=yBase-.02;
  for(const zs of [-1,1]){const zi=S((x0+x1)/2,yBase+.06)-.03,zo=zi+.2,za=zs>0?zi:-zo,zb=zs>0?zo:-zi;body.cbox(x0,y,za,x1,y+.05,zb,col,.015);
   for(let j=0;j<3;j++){const zz=zs*(zi+.05+j*.055);body.box(x0+.05,y+.05,zz-.012,x1-.05,y+.062,zz+.012,dark)}
   for(const xb of [x0+.3,x1-.3])body.box(xb-.04,y+.03,zs>0?zi-.12:-zi-.02,xb+.04,y+.05,zs>0?zi+.02:-zi+.12,dark)}}
 if(K.rb){const col=C(K.rb),R=.035;
  if(type==='pickup'){const x=-.56,zb=hw-.09,y0=1.29,y1=1.74;for(const zs of [-1,1])mbTube(body,[x,y0,zs*zb],[x,y1-.06,zs*zb],R,col,CARG.cyl);
   for(const zs of [-1,1])mbTube(body,[x,y1-.06,zs*zb],[x,y1,zs*(zb-.08)],R,col,CARG.cyl);mbTube(body,[x,y1,-(zb-.08)],[x,y1,zb-.08],R,col,CARG.cyl);mbTube(body,[x,y0+.04,-zb],[x,y1-.04,zb*.35],R*.8,col,CARG.cyl);
   for(const zs of [-1,1])body.cbox(x-.07,y0-.02,zs*zb-.06,x+.07,y0+.03,zs*zb+.06,col,.01)}
  else{const x=type==='roadster'?-L*.26-.14:-L*.22-.16,zb=hw-.3,yB=top(x,zb)>-1e8?top(x,zb):(LO?LO.yR:.8),y1=yB+.5;
   for(const zs of [-1,1]){mbTube(body,[x,yB-.02,zs*zb],[x,y1-.07,zs*zb],R,col,CARG.cyl);mbTube(body,[x,y1-.07,zs*zb],[x,y1,zs*(zb-.08)],R,col,CARG.cyl);mbTube(body,[x,y1-.07,zs*zb],[x-.32,yB+.01,zs*zb],R*.8,col,CARG.cyl)}
   mbTube(body,[x,y1,-(zb-.08)],[x,y1,zb-.08],R,col,CARG.cyl)}}
 if(K.hd&&hoodX0!==null){const col=C(K.hd),span=hoodX1-.12-hoodX0;if(span>.28){ /* v5 r13: .5 → .28 (mini/bubble) */const xa=hoodX0+.12,xb=xa+Math.min(.78,span*.6),wz=Math.min(.2,hw*.22);
   tilted(xa,xb,0,-.035,.11,wz*2,col);tilted(xb-.05,xb-.01,0,.0,.07,wz*2-.08,dark);
   for(const zs of [-1,1]){const zl=zs*Math.min(hw*.55,hw-.32);for(let j=0;j<4;j++){const x=xa+.06+j*Math.min(.12,(xb-xa-.1)/4);tilted(x,x+.06,zl,-.006,.025,.26,dark)}}}}
 if(K.sp){const col=C(K.sp);
  if(CO&&CO.xr0<-L/2+.5){/* hatch/perua/mini: aerofólio de teto na borda da vigia */const x0=CO.xr1-.22,x1=CO.xr1+.05,zw=hw-(CO.inT||.3)+.02; /* só na parte plana do teto (a borda já curva para baixo) */body.cbox(x0,CO.yR-.03,-zw,x1,CO.yR+.03,zw,col,.02);
   for(const zs of [-1,1])body.cbox(x0-.02,CO.yR-.07,zs*zw-(zs>0?.04:0),x1,CO.yR+.05,zs*zw+(zs>0?0:.04),col,.012)}
  else{const xa=-L/2+.05,xb=-L/2+(vbase(type)==='sports'?.46:.4),zst=hw*.55,xm=(xa+xb)/2,yd=top(xm,zst)>-1e8?top(xm,zst):(LO?LO.yR:.8),hs=vbase(type)==='sports'?.2:.16,yw=yd+hs,zw=Math.max(zst+.12,Math.min(hw-.06,S(xa+.06,yd-.08)-.01)); /* largura da traseira (estreita nas pontas), sem sobrar para fora */
   for(const zs of [-1,1]){body.cbox(xm-.08,yd-.02,zs*zst-.025,xm+.06,yw,zs*zst+.025,col,.01);body.cbox(xa-.03,yw-.07,zs>0?zw-.025:-zw,xb+.01,yw+.08,zs>0?zw:-zw+.025,col,.01)}
   body.geo(TKG.box,mtx(xm,yw+.02,0,xb-xa,.045,zw*2-.04,0,0,-.08),col);body.geo(TKG.box,mtx(xa+.01,yw+.05,0,.03,.03,zw*2-.06),dark)}}
}

/* ================= MENU (seção PEÇAS E PINTURAS do #tune) ================= */
function tkCar(){const c=TUNE.car;return c&&c.alive?c:null}
function tkApply(c,o,msg,price,paint){if(price&&!tunePay(price))return false;tkSet(c,o);clang(.25);toast(msg+(price?' · −$'+price.toLocaleString(S.lang==='en'?'en-US':'pt-BR'):''));if(paint&&c===PL.car)try{wzDisguise()}catch(e){} /* pintura especial nova também despista a polícia, como pintar o carro */tkSync();return true}
function tkInstall(k,hex){const c=tkCar(),it=TK.byK[k];if(!c||!it||!it.ts.has(c.type))return;hex=(hex||TK.pick||it.col).toLowerCase();const o=Object.assign({},c.tk||{});
 if(o[k]){if(o[k]===hex)return;o[k]=hex;tkApply(c,o,tkL(['COR TROCADA','COLOR CHANGED'])+' · '+tkL(it.n),TK.recol,it.paint);return}
 if(it.paint){delete o.flame;delete o.stripes}o[k]=hex;tkApply(c,o,tkL(it.n)+' · '+tkL(['INSTALADO','INSTALLED']),it.p,it.paint)}
function tkRemove(k){const c=tkCar(),it=TK.byK[k];if(!c||!c.tk||!c.tk[k])return;const o=Object.assign({},c.tk);delete o[k];tkApply(c,o,tkL(it.n)+' · '+tkL(['REMOVIDO','REMOVED']),0)}
function tkSync(){const c=tkCar(),box=$('#tuneKit');if(!box)return;const av=c?tkAvail(c.type):[];box.style.display=av.length?'':'none';if(!av.length)return;
 if(!TK.sel||!av.some(it=>it.k===TK.sel))TK.sel=av[0].k;const it=TK.byK[TK.sel],on=c.tk&&c.tk[it.k];
 $('#tuneKitH').textContent=tkL(['PEÇAS E PINTURAS','PARTS & PAINT JOBS']);
 const list=$('#tuneKitList');list.textContent='';for(const a of av){const b=document.createElement('button');b.type='button';b.className='btn';const has=c.tk&&c.tk[a.k];
  b.setAttribute('aria-pressed',a.k===TK.sel?'true':'false');b.style.cssText='display:flex;align-items:center;gap:8px'+(a.k===TK.sel?';background:var(--shop-selected,#493929);outline:2px solid var(--shop-accent,#efa950);outline-offset:1px':'');
  const dot=document.createElement('span');dot.style.cssText='width:14px;height:14px;border-radius:50%;flex:none;border:2px solid '+(has?'#fff':'#666')+';background:'+(has?c.tk[a.k]:'transparent');b.appendChild(dot);
  b.appendChild(document.createTextNode((a.paint?'🎨 ':'')+tkL(a.n)));b.addEventListener('click',()=>{TK.sel=a.k;TK.pick=null;tkSync();try{$('#tuneKitBuy').focus()}catch(e){}});list.appendChild(b)}
 $('#tuneKitName').textContent=tkL(it.n);$('#tuneKitInfo').textContent=tkL(it.d)+(it.paint?tkL([' Uma pintura especial por vez.',' One special paint job at a time.']):'');
 const buy=$('#tuneKitBuy'),del=$('#tuneKitDel');buy.disabled=!!on;buy.textContent=on?tkL(['INSTALADO','INSTALLED']):tkL(['INSTALAR','INSTALL'])+' · $'+it.p;del.disabled=!on;del.textContent=tkL(['REMOVER','REMOVE']);
 $('#tuneKitColL').textContent=on?tkL(['Cor','Color'])+' · $'+TK.recol+':':tkL(['Cor','Color'])+':';
 const cur=(on||TK.pick||it.col).toLowerCase();$('#tuneKitCol').value=cur;[...$('#tuneKitSw').children].forEach((b,i)=>{const sel=TUNE_COLS[i].toLowerCase()===cur;b.style.outline=sel?'3px solid #fff':'none';b.style.outlineOffset='2px'})}
function tkPick(hex){const c=tkCar();if(!c)return;const it=TK.byK[TK.sel];if(!it)return;if(c.tk&&c.tk[it.k])tkInstall(it.k,hex);else{TK.pick=hex.toLowerCase();tkSync()}}
{const sw=$('#tuneKitSw');if(sw){for(const c of TUNE_COLS){const b=document.createElement('button');b.type='button';b.className='sw';b.style.background=c;b.setAttribute('aria-label','cor '+c);b.addEventListener('click',()=>tkPick(c));sw.appendChild(b)}
 $('#tuneKitCol').addEventListener('change',e=>tkPick(e.target.value));$('#tuneKitBuy').addEventListener('click',()=>{if(TK.sel)tkInstall(TK.sel)});$('#tuneKitDel').addEventListener('click',()=>{if(TK.sel)tkRemove(TK.sel)})}}
syncTune=(f=>function(){f.apply(this,arguments);try{tkSync()}catch(e){console.error('[tkSync]',e)}})(syncTune);
openTune=(f=>function(c){TK.sel=null;TK.pick=null;return f.apply(this,arguments)})(openTune);
