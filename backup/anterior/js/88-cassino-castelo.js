'use strict';
/* Coastal Chaos · js/88-cassino-castelo.js — CASSINO-CASTELO (José, v1 r195).
   O Sunset Royale deixou de ser um bloco: por fora agora é o castelo da Point Haze (mesma planta: torre de menagem em
   alas, 4 torres redondas nos cantos e muralha com portão ao sul), inteiro e repintado com as cores e os neons do
   cassino (reboco creme, pedra clara, telhados cônicos vermelho/dourado/azul, frisos de neon vermelho e dourado).
   Só o exterior mudou: porta (K.door), interior, marquise, letreiro e manobrista continuam onde estavam.
   - casCastleBuild(o): chamado pelo buildChunk (ramo info.casino, js/11). Malha estrutural no MESMO lote do castelo
     da ilha (`hazeCastle` → ch.hazeCastleMesh, M.solid fora da Point Haze): entra no CBAT, no HLOD, na sombra dos
     atores e na chave "Prédios" do DEBUG. Neon em `neon` (aceso sempre), lâmpadas em `neonDN`, vidro em `hwin`.
     Sorteio próprio (não consome o R do lote além do que já consumia).
   - O estacionamento em volta saiu: o pátio murado tem vagas próprias (carros parados, `cas-park:N`) e o acesso de
     carro é o portão da frente (rebaixamento de calçada centrado nele).
   - casGuardTick(dt): 2 seguranças na porta e 1 no portão (mesma roupa dos seguranças da danceteria), só perto e fora
     do Mundo Invertido. Somem com a chave "Pedestres" do DEBUG. */
var CASG=CASG||{q:[],cool:0};
function casCastleBuild(o){
 const {K,ix0,iz0,ix1,iz1,night,cast,det,roofD,neon,neonDN,hwin,marks,ch,curRi}=o;
 const r=mulberry32(((S.seed>>>0)^0xca57e1)>>>0),rp=a=>a[Math.floor(r()*a.length)];
 const cx=K.cx,fz=K.fz,X0=cx-14.5,X1=cx+14.5,Z0=Math.max(iz0+7,fz-26),Z1=fz,zm=Z0+(Z1-Z0)*.45;
 const wallC=COL(night?'#d9c3cf':'#ece2cf'),wall2=COL(night?'#cbb6c6':'#e2d6c0'),tan=COL(night?'#a99ab8':'#d2bd98'),tanD=COL(night?'#8a7c9a':'#b9a27e'),
  dk=COL('#140c16'),gold=COL(night?'#e8b830':'#c9a03a'),red=COL(night?'#ff2a6a':'#b4283c'),blue=COL(night?'#5a4aff':'#2c4fae'),
  nRed=COL(night?'#ff2a6a':'#d8304a'),nGold=COL(night?'#ffd23a':'#e8b830'),glass=COL(night?'#3a4a7a':'#9cc4dc'),green=COL(night?'#2f6a5a':'#3f7a3c');
 const hF=12,hB=15.5;
 /* ameias ao longo de um segmento horizontal (eixo x ou z) */
 const crenX=(x0,x1,z0,z1,y,col)=>{for(let x=x0+.25;x+.75<=x1-.2;x+=1.55)cast.box(x,y,z0,x+.75,y+.85,z1,col)};
 const crenZ=(z0,z1,x0,x1,y,col)=>{for(let z=z0+.25;z+.75<=z1-.2;z+=1.55)cast.box(x0,y,z,x1,y+.85,z+.75,col)};
 const crenRect=(x0,z0,x1,z1,y,col,t=.55)=>{crenX(x0,x1,z1-t,z1,y,col);crenX(x0,x1,z0,z0+t,y,col);crenZ(z0+t,z1-t,x0,x0+t,y,col);crenZ(z0+t,z1-t,x1-t,x1,y,col)};
 /* cornija saliente (4 faixas em volta) */
 const band=(x0,z0,x1,z1,y0,y1,out,col)=>{cast.box(x0-out,y0,z1,x1+out,y1,z1+out,col);cast.box(x0-out,y0,z0-out,x1+out,y1,z0,col);cast.box(x0-out,y0,z0,x0,y1,z1,col);cast.box(x1,y0,z0,x1+out,y1,z1,col)};
 /* janela em arco (vidro do hwin + moldura de pedra) numa face: ax 'z' = face de z constante (nz = lado), 'x' idem */
 const win=(ax,c,u,y0,y1,s,w=.55)=>{const f=s*.07,F=(a0,a1,b0,b1,mb,col,d)=>ax==='z'?mb.box(a0,b0,Math.min(c,c+s*d),a1,b1,Math.max(c,c+s*d),col):mb.box(Math.min(c,c+s*d),b0,a0,Math.max(c,c+s*d),b1,a1,col);
  F(u-w-.14,u+w+.14,y0-.22,y0,cast,tan,.2);F(u-w,u+w,y0,y1,hwin,glass,.07);F(u-w*.68,u+w*.68,y1,y1+.26,hwin,glass,.07);F(u-w*.3,u+w*.3,y1+.26,y1+.4,hwin,glass,.07);
  F(u-w-.12,u-w,y0,y1+.28,cast,tan,.12);F(u+w,u+w+.12,y0,y1+.28,cast,tan,.12);F(u-w*.68-.1,u+w*.68+.1,y1+.4,y1+.52,cast,tan,.12);void f};
 /* torre redonda: corpo, cornija, telhado cônico (com anel de neon e pináculo dourado) ou topo com ameias */
 const tower=(x,z,R,H,roofCol,nCol,slits)=>{cast.geo(GEO.cyl16,mtx(x,H/2,z,R,H,R),wallC);cast.geo(GEO.cyl16,mtx(x,.5,z,R+.12,1,R+.12),tanD);
  cast.geo(GEO.cyl16,mtx(x,H-.45,z,R+.38,.9,R+.38),tan);
  if(roofCol){const h=R*2.5+1.2;cast.geo(GEO.cone,mtx(x,H+h/2,z,R+.55,h,R+.55),roofCol);if(nCol)neon.geo(GEO.cyl16,mtx(x,H+.05,z,R+.6,.12,R+.6),nCol);
   cast.geo(GEO.cyl,mtx(x,H+h+.35,z,.05,.8,.05),gold);cast.geo(GEO.sph,mtx(x,H+h+.12,z,.2,.2,.2),gold)}
  else{const n=Math.max(8,Math.round(R*3.4));for(let k=0;k<n;k++){const a=k/n*6.2832;cast.geo(GEO.box,mtx(x+Math.cos(a)*(R+.12),H+.42,z+Math.sin(a)*(R+.12),.62,.85,.5,0,-a+Math.PI/2,0),tan)}
   if(nCol)neon.geo(GEO.cyl16,mtx(x,H-.95,z,R+.42,.1,R+.42),nCol)}
  for(const[a,y] of slits||[]){const px=x+Math.cos(a)*(R+.01),pz=z+Math.sin(a)*(R+.01);hwin.geo(GEO.box,mtx(px,y,pz,.06,1.3,.42,0,-a,0),glass);cast.geo(GEO.box,mtx(px,y+.78,pz,.1,.16,.62,0,-a,0),tan)}
  addCol(x-R*.92,z-R*.92,x+R*.92,z+R*.92,'bld')};
 /* ===== torre de menagem (o prédio do cassino) — ala da frente mais baixa, ala do fundo mais alta ===== */
 cast.box(X0,0,zm,X1,hF,Z1,wallC);cast.box(X0+.6,0,Z0,X1-.6,hB,zm,wall2);addCol(X0,Z0,X1,Z1,'bld');
 cast.box(X0-.12,0,zm,X1+.12,1.05,Z1+.12,tanD);cast.box(X0+.48,0,Z0-.12,X1-.48,1.05,zm,tanD); /* soco de pedra */
 band(X0,zm,X1,Z1,hF-.75,hF,.32,tan);crenRect(X0-.32,zm-.32,X1+.32,Z1+.32,hF,tan,.6);
 band(X0+.6,Z0,X1-.6,zm,hB-.75,hB,.32,tan);crenRect(X0+.28,Z0-.32,X1-.28,zm,hB,tan,.6);
 {const pav=COL(night?'#4a4258':'#a39a8c');roofD.box(X0+.55,hF-.02,zm,X1-.55,hF+.04,Z1-.55,pav);roofD.box(X0+1.15,hB-.02,Z0+.55,X1-1.15,hB+.04,zm-.05,pav)} /* laje de pedra (sem sombra) */
 neon.box(X0+.4,hF-1.02,Z1+.3,X1-.4,hF-.86,Z1+.44,nRed); /* friso vermelho sob a cornija da fachada */
 for(const s of [-1,1])neon.box(s<0?X0-.44:X1+.3,hF-1.02,zm+.4,s<0?X0-.3:X1+.44,hF-.86,Z1-.4,nRed);
 neon.box(X0+1.2,hB-1.02,Z0-.44,X1-1.2,hB-.86,Z0-.3,nGold);
 /* janelas em arco: fachada (2 andares, fora da porta e do letreiro), laterais e fundos */
 for(let x=X0+2.2;x<=X1-2.2;x+=2.7){if(Math.abs(x-cx)>6){win('z',Z1,x,2.1,4.1,1);iwinAdd('casino',x,3.1,Z1+.082,0,1,1.1,2,{D:16,f:.55,key:'cas'+Math.round(x*10)})} /* v1 r200: salão do cassino atrás do vidro (js/89) */if(Math.abs(x-cx)>7.6)win('z',Z1,x,6.4,8.4,1)}
 for(let z=zm+1.6;z<=Z1-1.6;z+=2.7)for(const y of [2.1,6.4]){win('x',X0,z,y,y+2,-1);win('x',X1,z,y,y+2,1)}
 for(let z=Z0+2;z<=zm-1.4;z+=2.7)for(const y of [2.1,6.4,10.6]){win('x',X0+.6,z,y,y+2,-1);win('x',X1-.6,z,y,y+2,1)}
 for(let x=X0+2.6;x<=X1-2.6;x+=2.7){if(Math.abs(x-cx)>2.6)win('z',Z0,x,2.1,4.1,-1);win('z',Z0,x,6.4,8.4,-1);if(Math.abs(x-cx)>3.5)win('z',Z0,x,10.6,12.6,-1)}
 for(let x=X0+2.6;x<=X1-2.6;x+=2.7)if(Math.abs(x-cx)>4.2)win('z',zm,x,hF+.9,hF+2.2,1,.42); /* ala alta vista por cima da frente */
 /* torres: 4 cantos, 2 flanqueando a entrada, torreões no telhado e a torre maior no centro */
 const tw=[[X0-.4,Z1+.4,3,17.5,red,nRed],[X1+.4,Z1+.4,3,17.5,red,nRed],[X0+.2,Z0-.4,3.1,21,blue,nGold],[X1-.2,Z0-.4,3.1,21,blue,nGold]];
 for(const[x,z,R,H,rc,nc] of tw){const fa=z>zm?Math.PI/2:-Math.PI/2;tower(x,z,R,H,rc,nc,[[fa,6],[fa,11],[x<cx?Math.PI:0,8.5],[x<cx?Math.PI:0,13.5]])}
 for(const s of [-1,1])tower(cx+s*10.7,Z1+.5,1.35,15.2,gold,nGold,[[Math.PI/2,10.5]]);
 for(const s of [-1,1]){tower(cx+s*9.5,Z0+3.4,1.8,hB+6.5,red,nRed,[[Math.PI/2,hB+3]]);tower(cx+s*4.2,zm-1.6,1.25,hB+4,null,nGold)}
 tower(cx,Z0+(zm-Z0)*.45,3.2,hB+11,gold,nGold,[[Math.PI/2,hB+2.5],[Math.PI/2,hB+6.5],[0,hB+5],[Math.PI,hB+5]]);
 /* entrada: portal escuro em arco, colunas e as luzes de antes (marquise dourada, lâmpadas, letreiro) */
 const dx0=K.door.x;
 det.box(dx0-3.4,0,Z1,dx0+3.4,4.2,Z1+.12,dk);cast.box(dx0-3.9,4.2,Z1,dx0+3.9,5.6,Z1+.3,tan);cast.box(dx0-2.6,5.6,Z1,dx0+2.6,6.2,Z1+.3,tan);cast.box(dx0-1.2,6.2,Z1,dx0+1.2,6.6,Z1+.3,tan);
 det.box(dx0-4.2,4.2,Z1,dx0+4.2,4.62,Z1+3.8,gold);
 for(const sx of [-3.95,3.95])det.box(dx0+sx-.18,0,Z1+3.42,dx0+sx+.18,4.2,Z1+3.8,gold);
 neon.box(dx0-4.25,4.62,Z1+3.64,dx0+4.25,4.78,Z1+3.82,nRed);
 for(const x of [dx0-5.4,dx0+5.4])neon.box(x-.11,1.1,Z1,x+.11,7.4,Z1+.12,x<cx?nRed:nGold);
 signPlane(ch.group,mallSignMat('CASSINO SUNSET ROYALE','#120a18','#ffd21a',512,80),dx0,9.25,Z1+.42,13.5,2.45,0);
 cast.box(dx0-7.05,7.82,Z1,dx0+7.05,10.68,Z1+.3,dk);
 {const bulb=COL(mallPal().d),B=night?neon:neonDN,dot=(x,y,z)=>B.box(x-.07,y-.07,z-.07,x+.07,y+.07,z+.07,bulb);
  for(let x=dx0-4.1;x<=dx0+4.1;x+=.45)dot(x,4.5,Z1+3.86);for(let z=Z1+.3;z<=Z1+3.7;z+=.45){dot(dx0-4.26,4.5,z);dot(dx0+4.26,4.5,z)}
  for(let x=dx0-6.8;x<=dx0+6.8;x+=.5){dot(x,7.98,Z1+.38);dot(x,10.52,Z1+.38)}for(let y=7.98;y<=10.52;y+=.5){dot(dx0-6.85,y,Z1+.38);dot(dx0+6.85,y,Z1+.38)}
  /* holofotes do pé das torres da frente (luz da noite) */
  for(const s of [-1,1]){const x=s<0?X0-.4:X1+.4;for(let k=0;k<7;k++){const a=Math.PI*(.15+k*.12);dot(x+Math.cos(a)*3.45,1.25,Z1+.4+Math.sin(a)*3.45)}}}
 /* tapete vermelho do portão até a porta */
 const wx0=ix0+.5,wx1=ix1-.5,wz0=iz0+.5,wz1=iz1-.5,wt=.8,wH=3.6,gw=5.2;
 marks.flat(dx0-1.5,Z1+.15,dx0+1.5,wz1-.1,.046,COL(night?'#8a1a4a':'#9a1c2c'));marks.flat(dx0-1.62,Z1+.15,dx0-1.5,wz1-.1,.047,gold);marks.flat(dx0+1.5,Z1+.15,dx0+1.62,wz1-.1,.047,gold);
 /* manobrista: púlpito com caixa de chaves e cone */
 {const x=dx0+5.4,z=Z1+2.4;det.box(x-.35,0,z-.3,x+.35,1.15,z+.3,COL('#1a1218'));det.box(x-.42,1.15,z-.37,x+.42,1.22,z+.37,gold);det.box(x-.3,.6,z+.3,x+.3,1,z+.33,red);addCol(x-.4,z-.35,x+.4,z+.35,'rock');det.geo(GEO.cone,mtx(x+1.2,.35,z+.4,.25,.7,.25),COL('#ff8a1a'))}
 /* vasos com plantas dos dois lados da porta */
 {const pot=COL('#7a5538'),leaf=COL('#3c8c4a');for(const px of [dx0-6.6,dx0+6.9]){const pz=Z1+.9;det.box(px-.5,0,pz-.4,px+.5,.6,pz+.4,pot);det.geo(GEO.ico,mtx(px,.95,pz,.55,.5,.45),leaf);addCol(px-.5,pz-.4,px+.5,pz+.4,'rock')}}
 /* porta de serviço nos fundos (luz, caçambas, engradados) */
 {const z=Z0,metal=COL(night?'#5a5e6a':'#a8acb4'),dmetal=COL(night?'#2e3038':'#5a5e66');det.box(cx-1.1,0,z-.08,cx+1.1,2.5,z,dmetal);det.box(cx-1.5,2.6,z-1.2,cx+1.5,2.7,z,metal);neon.box(cx-.15,2.75,z-.25,cx+.15,2.9,z-.02,COL('#ffe2a0'));
  for(let k=0;k<2;k++){const x=cx+2.6+k*2.2;det.box(x,0,z-1.6,x+1.9,1.4,z-.2,k?COL('#2e6a44'):COL('#4a5a6a'));addCol(x,z-1.6,x+1.9,z-.2,'rock')}
  for(let k=0;k<4;k++)det.box(cx-4.5+(k%2)*.95,(k>>1)*.42,z-1.1,cx-3.6+(k%2)*.95,(k>>1)*.42+.38,z-.5,COL(k%2?'#d8202a':'#f2c21a'))}
 /* ===== muralha em volta do lote, com portão na frente ===== */
 const wallSeg=(x0,z0,x1,z1)=>{if(x1-x0<.3||z1-z0<.3)return;cast.box(x0,0,z0,x1,wH,z1,wallC);cast.box(x0-.06,0,z0-.06,x1+.06,.7,z1+.06,tanD);addCol(x0,z0,x1,z1,'bld');
  if(x1-x0>z1-z0)crenX(x0,x1,z0,z1,wH,tan);else crenZ(z0,z1,x0,x1,wH,tan)};
 const gx0=dx0-gw,gx1=dx0+gw;
 /* friso dourado no alto da muralha da frente (lado da rua) */
 for(const[a,b] of [[wx0+1.6,gx0-2.9],[gx1+2.9,wx1-1.6]])if(b-a>1)neon.box(a,wH-.42,wz1+.02,b,wH-.3,wz1+.1,nGold);
 wallSeg(wx0,wz0,wx1,wz0+wt);wallSeg(wx0,wz0+wt,wx0+wt,wz1-wt);wallSeg(wx1-wt,wz0+wt,wx1,wz1-wt);wallSeg(wx0,wz1-wt,gx0-1.2,wz1);wallSeg(gx1+1.2,wz1-wt,wx1,wz1);
 for(const[x,z,c] of [[wx0+.4,wz0+.4,red],[wx1-.4,wz0+.4,red],[wx0+.4,wz1-.4,null],[wx1-.4,wz1-.4,null]])tower(x,z,2,c?6.6:6,c,c?nRed:nGold);
 /* portão: 2 torres com telhado vermelho, arco com ameias, friso dourado e lâmpadas */
 for(const s of [-1,1])tower(dx0+s*(gw+1.3),wz1-.4,1.75,8.2,red,nRed,[[Math.PI/2,5]]);
 cast.box(gx0-.3,5.7,wz1-wt-.1,gx1+.3,6.9,wz1+.1,wallC);cast.box(gx0-.3,5.5,wz1-wt-.16,gx1+.3,5.72,wz1+.16,tan);crenX(gx0-.3,gx1+.3,wz1-wt-.1,wz1+.1,6.9,tan);
 neon.box(gx0,5.36,wz1+.12,gx1,5.5,wz1+.24,nGold);
 signPlane(ch.group,mallSignMat('SUNSET ROYALE','#120a18','#ffd21a',384,64),dx0,6.3,wz1+.13,6.4,.9,0);
 {const B=night?neon:neonDN,bulb=COL(mallPal().d);for(let x=gx0+.2;x<=gx1-.2;x+=.5)B.box(x-.06,5.24,wz1+.22,x+.06,5.36,wz1+.34,bulb)}
 /* cercas vivas e árvores no pátio, junto da muralha da frente */
 for(const[a,b] of [[wx0+wt+.2,gx0-3.2],[gx1+3.2,wx1-wt-.2]])if(b-a>1){det.box(a,0,wz1-wt-1.1,b,1.05,wz1-wt,green);addCol(a,wz1-wt-1.1,b,wz1-wt,'rock')}
 /* ===== carros estacionados dentro dos muros ===== */
 const used=[],TYPES=['super','sports','conv','roadster','coupe','regent','muscle','longnose','suv','sedan'];
 const busy=(x0,z0,x1,z1)=>query((x0+x1)/2,(z0+z1)/2,Math.max(x1-x0,z1-z0)+4).some(c=>!c.dead&&c.x1>x0&&c.x0<x1&&c.z1>z0&&c.z0<z1)||used.some(q=>q[2]>x0&&q[0]<x1&&q[3]>z0&&q[1]<z1);
 const slot=(x,z,a,id)=>{const along=Math.abs(Math.sin(a))>.5,hx=along?1.25:2.6,hz=along?2.6:1.25;if(busy(x-hx,z-hz,x+hx,z+hz))return false;used.push([x-hx,z-hz,x+hx,z+hz]);
  const pc=COL(night?'#c8c0d8':'#f4f0e6');if(along){marks.flat(x-hx-.06,z-hz+.2,x-hx+.06,z+hz-.2,.042,pc);marks.flat(x+hx-.06,z-hz+.2,x+hx+.06,z+hz-.2,.042,pc)}else{marks.flat(x-hx+.2,z-hz-.06,x+hx-.2,z-hz+.06,.042,pc);marks.flat(x-hx+.2,z+hz-.06,x+hx-.2,z+hz+.06,.042,pc)}
  if(r()<.72&&!city.taken.has(id)){const ty=rp(TYPES),c=makeVehicle(ty,x,z,a,parkedCityColor(ty,id));c.hand=true;c.sleep=true;c.spotId=id;ch.cars.push(c)}return true};
 let n=0;const id=()=>'cas-park'+curRi+':'+(n++);
 for(let x=wx0+wt+2.2;x<=wx1-wt-2.2;x+=2.75)slot(x,wz0+wt+2.9,Math.PI/2,id()); /* fundo: de frente para a muralha */
 for(let z=wz0+wt+6.4;z<=wz1-wt-3.2;z+=5.4){slot(wx0+wt+1.5,z,Math.PI/2,id());slot(wx1-wt-1.5,z,-Math.PI/2,id())} /* laterais: junto da muralha */
 for(let x=wx0+wt+3;x<=gx0-4;x+=5.4)slot(x,wz1-wt-2.6,0,id());for(let x=wx1-wt-3;x>=gx1+4;x-=5.4)slot(x,wz1-wt-2.6,Math.PI,id()); /* frente */
 {const vid='cas-vip'+curRi;if(!city.taken.has(vid)&&!busy(dx0-10,Z1+5.6,dx0-5,Z1+8)){const c=makeVehicle('super',dx0-7.5,Z1+6.8,-Math.PI/2,'#121216');c.hand=true;c.sleep=true;c.spotId=vid;ch.cars.push(c)}}
 /* seguranças: 2 na porta (dos lados da marquise) e 1 no portão */
 K.guards=[{x:dx0-2.9,z:Z1+1.6,mx:0,mz:1},{x:dx0+2.9,z:Z1+1.6,mx:0,mz:1},{x:gx1-.9,z:wz1-1.6,mx:-.3,mz:1}];
 K.castle={X0,X1,Z0,Z1,wx0,wx1,wz0,wz1,gx0,gx1};
 }
/* seguranças do cassino (mesmo esquema dos da danceteria, js/43 clubFxTick) */
function casGuardTick(dt){const K=city&&city.casino,G=CASG;
 const n0=G.q.length;G.q=G.q.filter(q=>peds.includes(q)&&q.state==='fare'&&q.casGuard);if(G.q.length<n0)G.cool=30;G.cool=Math.max(0,G.cool-dt);
 const pc=PL.car||PL,ok=played&&K&&K.guards&&!PL.inside&&!city.haze&&S.style!=='inverted'&&Math.hypot(pc.x-K.door.x,pc.z-K.door.z)<140;
 if(!ok){for(const q of G.q)removePed(q);G.q=[];return}
 if(G.cool>0)return;
 for(const s of K.guards){if(G.q.some(q=>q.casGuard===s))continue;const q=spawnPed(null,{x:s.x,z:s.z,vx:0,vz:0,pal:CLUB_GUARD_PAL});if(!q)continue;
  q.state='fare';q.fixed=true;q.x=s.x;q.z=s.z;q.vx=q.vz=0;q.mx=s.mx;q.mz=s.mz;q.casGuard=s;G.q.push(q)}}
