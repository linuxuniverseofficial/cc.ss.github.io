'use strict';
/* Coastal Chaos · js/87-lanchonete.js — BURGÃO: lanchonete de franquia com drive-thru, salão com piso espelhado e entregas iF0de.
   Script clássico (não é módulo): todos os js/NN-*.js dividem o mesmo escopo global e entram na ordem do index.html.
   v1 r189 (José): o lote do supermercado foi dividido ao meio (como posto + borracharia). Metade continua supermercado
   (Império inclusive); na outra fica o BURGÃO, um por seed (o supermercado é marco obrigatório, então sempre existe).
   - Fachada: burgLot(), chamado pelo buildChunk na montagem do lote 'mkt' (js/11). Tudo em MB da cidade (det/hwin/neon/marks),
     então cai nos lotes por material (CBAT) sozinho; placas de canvas ficam de fora (transparentes), como as do supermercado.
   - Drive-thru: pista em volta do prédio; parado na janela, E / □ / clique compra o combo (burgDriveAct).
   - Salão: palco de interior 'burger' (roomStageLocalTick → burgRoomTick). Piso espelhado = o salão duplicado de ponta-cabeça
     embaixo de um piso semitransparente engordurado (nenhum shader novo: roomLitMat com as luzes espelhadas).
   - Entregas iF0de: scooter de entrega parada ao lado do drive-thru; montado nela, T começa (MIS.type 'food', js/30).
     A moto é a scooter de entregador da r189 (vermelha, baú amarelo, piloto PIZZA_PAL). */
const BURG={IN:null,grp:null,arrIn:null,arrOut:null,lock:0,buyCd:0,peds:[],hint:'',bikeMsg:null,key:''};
const BURG_PRICE=15,BURG_HP=60;
const BURG_STAFF_PAL=CLERK_PAL; /* uniforme vermelho com boné: já pré-carregado (caixa da conveniência), sem atlas novo */
function burgOK(){return !!city.burg&&!city.haze&&S.style!=='inverted'}

/* ---------- marca: logo redondo (hambúrguer sorridente) e letreiro ---------- */
function burgLogo(g,cx,cy,r,night){
 g.save();g.translate(cx,cy);
 g.fillStyle=night?'#ff2a8a':'#d8202a';g.beginPath();g.arc(0,0,r,0,7);g.fill();
 g.lineWidth=r*.08;g.strokeStyle='#ffd21a';g.beginPath();g.arc(0,0,r*.92,0,7);g.stroke();
 const s=r/60;g.scale(s,s);
 g.fillStyle='#f2a43a';g.beginPath();g.moveTo(-40,-2);g.bezierCurveTo(-40,-44,40,-44,40,-2);g.closePath();g.fill(); /* pão de cima */
 g.fillStyle='#fff4d8';for(const[x,y] of [[-20,-22],[-4,-30],[12,-24],[24,-14],[-28,-10],[4,-14]]){g.beginPath();g.ellipse(x,y,3,1.8,.4,0,7);g.fill()}
 g.fillStyle='#4ac83a';g.beginPath();for(let x=-44;x<=44;x+=11){g.lineTo(x,2);g.lineTo(x+5.5,8)}g.lineTo(44,2);g.closePath();g.fill(); /* alface */
 g.fillStyle='#ffd21a';g.fillRect(-42,4,84,6); /* queijo */
 g.fillStyle='#5a2a14';g.beginPath();g.roundRect?g.roundRect(-42,10,84,13,6):g.rect(-42,10,84,13);g.fill(); /* carne */
 g.fillStyle='#f2a43a';g.beginPath();g.roundRect?g.roundRect(-40,24,80,13,7):g.rect(-40,24,80,13);g.fill(); /* pão de baixo */
 g.fillStyle='#1a1010';g.beginPath();g.arc(-13,-18,4,0,7);g.arc(13,-18,4,0,7);g.fill();g.strokeStyle='#1a1010';g.lineWidth=3;g.beginPath();g.arc(0,-14,9,.25,Math.PI-.25);g.stroke();
 g.restore()}
function burgSignCanvas(w,h,night){const c=cv(w,h),g=c.getContext('2d');g.clearRect(0,0,w,h);const r=h*.46;burgLogo(g,r+6,h/2,r,night);
 g.textAlign='left';g.textBaseline='middle';let f=Math.floor(h*.62);g.font='700 '+f+'px Fredoka, Arial Black, sans-serif';while(f>10&&g.measureText('BURGÃO').width>w-2*r-30){f--;g.font='700 '+f+'px Fredoka, Arial Black, sans-serif'}
 g.lineWidth=Math.max(4,f*.12);g.strokeStyle='#1a1010';g.strokeText('BURGÃO',2*r+18,h*.52);g.fillStyle=night?'#ffe85a':'#ffffff';g.fillText('BURGÃO',2*r+18,h*.52);return c}

/* ---------- fachada + drive-thru + estacionamento (chamado no buildChunk, lote 'mkt') ----------
   F = sub-frame da metade do lote (u 0..W ao longo da rua, v 0..D da calçada para o fundo; F.nrm aponta para a rua). */
function burgLot(K){const{F,W,D,night,det,hwin,neon,neonDN,glow,marks,roofD,doorAt,parking,ch,ri}=K;const C=h=>COL(h);
 const rect=(u0,u1,v0,v1)=>{const a=F.pt(u0,v0),b=F.pt(u1,v1);return[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]};
 const ry=Math.atan2(F.nrm[0],F.nrm[1]),U=(()=>{const a=F.pt(0,0),b=F.pt(1,0);return[b[0]-a[0],b[1]-a[1]]})(),sideRy=Math.atan2(U[0],U[1]);
 const lane=3.8,bx0=lane+1.6,bx1=W-lane-1.6,by0=12.6,by1=Math.min(D-19.5,26.6),H=4.4,uc=(bx0+bx1)/2,bl0=by1+1.1,bl1=bl0+lane;
 const brick=C(night?'#6a2a4a':'#a8322a'),brick2=brick.clone().multiplyScalar(.82),red=C(night?'#ff2a8a':'#d8202a'),cream=C(night?'#e8d0f0':'#f4ead2'),yel=C('#ffd21a'),
  glass=C(night?'#3a3050':'#4a5a68'),lit=C(night?'#ffb0d8':'#ffe2a8'),dark=C('#24202a'),metal=C(night?'#5a5868':'#9aa0a8'),asph=C(night?'#2a2434':'#3c3c42'),paint=C(night?'#ffe85a':'#f4f0e4'),curb=C(night?'#6a6478':'#b8b4aa');
 /* pista do drive-thru: entra pela esquerda, contorna pelos fundos, janela à direita e sai na frente.
    O miolo do quarteirão é calçada elevada (laje .2): a pista vira "pátio" (buraco na laje, chão y=0, como os estacionamentos)
    e ganha rebaixamento próprio até a rua na entrada e na saída (fora da regra de 1 rebaixamento por quadra: não tem vagas). */
 const r0=city.rects[ri],lanes=[];
 const pad=(u0,u1,v0,v1,tag,cut)=>{const r=rect(u0,u1,v0,v1),lot={ri,tag:tag+ri,x0:r[0],z0:r[1],x1:r[2],z1:r[3],slots:[],access:null,burg:true};
  if(cut&&r0){const p=F.pt((u0+u1)/2,0),ext=RW/2-3.9+.04,dist=F.f==='n'?p[1]-r0[1]:F.f==='s'?r0[3]-p[1]:F.f==='e'?r0[2]-p[0]:p[0]-r0[0],c=rect(u0,u1,-(dist+ext),Math.min(v1,1));
   lot.access={cut:c,width:u1-u0,face:F.f,x:p[0],z:p[1],a:Math.atan2(-F.nrm[1],-F.nrm[0])};parkingGroundAdd(...c);marks.flat(c[0],c[1],c[2],c[3],.036,asph)}
  city.parkingLots.push(lot);parkingGroundAdd(r[0],r[1],r[2],r[3]);lanes.push(r)};
 pad(.5,lane+.5,0,bl1,'bgl',true);pad(W-lane-.5,W-.5,0,bl1,'bgr',true);pad(lane+.5,W-lane-.5,bl0,bl1,'bgt',false);
 for(const r of lanes)marks.flat(r[0],r[1],r[2],r[3],.036,asph);
 const flat=(u0,u1,v0,v1,y,col)=>{const r=rect(u0,u1,v0,v1);marks.flat(r[0],r[1],r[2],r[3],y,col)},ylw=C(night?'#e8c020':'#e2b81e');
 for(const[u0,u1] of [[.6,.72],[lane+.28,lane+.4],[W-lane-.4,W-lane-.28],[W-.72,W-.6]])flat(u0,u1,.6,bl1-.1,.044,ylw);
 flat(.6,W-.6,bl1-.22,bl1-.1,.044,ylw);
 /* setas pixeladas no chão (3 degraus) */
 const arrow=(u,v,du,dv)=>{const seg=(a0,a1,w)=>{if(du){const x0=u+du*a0,x1=u+du*a1;flat(Math.min(x0,x1),Math.max(x0,x1),v-w,v+w,.046,paint)}else{const y0=v+dv*a0,y1=v+dv*a1;flat(u-w,u+w,Math.min(y0,y1),Math.max(y0,y1),.046,paint)}};
  seg(-2.2,0,.13);seg(0,.25,.7);seg(.25,.5,.46);seg(.5,.75,.22)};
 arrow(lane/2+.5,6,0,1);arrow(lane/2+.5,by1-2,0,1);arrow(uc,(bl0+bl1)/2,1,0);arrow(W-lane/2-.5,by0+3,0,-1);arrow(W-lane/2-.5,4,0,-1);
 /* prédio: tijolo, faixa xadrez, marquise vermelha e vitrines */
 F.box(bx0,bx1,by0,by1,.26,H,brick,det,true);
 F.box(bx0-.05,bx1+.05,by0-.05,by1+.05,.26,.75,brick2,det);
 F.box(bx0-.35,bx1+.35,by0-.45,by1+.35,H,H+1.15,red,det);F.box(bx0-.2,bx1+.2,by0-.3,by1+.2,H+1.15,H+1.35,cream,roofD);
 {const sq=.34,y0=H-.36;for(let u=bx0,k=0;u<bx1-.01;u+=sq,k++){const c=k%2?cream:red;F.box(u,Math.min(bx1,u+sq),by0-.1,by0-.05,y0,y0+sq/2,c,det);F.box(u,Math.min(bx1,u+sq),by0-.1,by0-.05,y0-sq/2,y0,k%2?red:cream,det)}
  for(const side of [0,1])for(let v=by0,k=0;v<by1-.01;v+=sq,k++){const c=k%2?cream:red,a=side?bx1+.05:bx0-.1,b=side?bx1+.1:bx0-.05;F.box(a,b,v,Math.min(by1,v+sq),y0,y0+sq/2,c,det);F.box(a,b,v,Math.min(by1,v+sq),y0-sq/2,y0,k%2?red:cream,det)}}
 /* vitrines da frente (salão aceso à noite) + porta de vidro */
 const win=(u0,u1)=>{F.box(u0,u1,by0-.08,by0-.02,.95,H-.6,lit,night?neonDN:hwin);for(let u=u0;u<=u1+.01;u+=Math.max(.9,(u1-u0)/Math.max(1,Math.round((u1-u0)/1.6)))){F.box(u-.05,u+.05,by0-.12,by0-.06,.95,H-.6,dark,det)}F.box(u0-.08,u1+.08,by0-.16,by0-.04,.85,.95,dark,det);F.box(u0-.08,u1+.08,by0-.16,by0-.04,H-.6,H-.5,dark,det)};
 win(bx0+.5,uc-1.1);win(uc+1.1,bx1-.5);
 for(const [a,b,k] of [[bx0+.5,uc-1.1,0],[uc+1.1,bx1-.5,1]])if(b-a>.8)iwinF('burger',F,(a+b)/2,by0-.02,.95,H-.6,b-a,{out:.065,D:12,f:.5,key:'burg'+ri+':'+k,grp:'burg'+ri,zoom:'cobre'}); /* v1 r200: salão atrás da vitrine (foto + paralaxe + reflexo, js/89), entre o vidro aceso e os montantes */
 F.box(uc-.95,uc+.95,by0-.08,by0-.02,.26,2.5,glass,det);F.box(uc-1.05,uc+1.05,by0-.14,by0-.04,2.5,2.62,dark,det);F.box(uc-.04,uc+.04,by0-.14,by0-.06,.26,2.5,dark,det);
 for(const s of [-1,1])F.box(uc+s*.35-.2,uc+s*.35+.2,by0-.2,by0-.14,1.05,1.1,metal,det);
 F.box(uc-1.6,uc+1.6,by0-1.5,by0,2.85,3.0,red,det); /* toldo da porta */
 /* lateral esquerda: janelas altas (das cabines) */
 for(let v=by0+1.2;v<by1-1.5;v+=2.6){F.box(bx0-.08,bx0-.02,v,v+1.9,1.4,H-.7,lit,night?neonDN:hwin);F.box(bx0-.12,bx0-.06,v-.08,v+1.98,1.3,1.4,dark,det)}
 /* janela do drive-thru (lateral direita) com toldo e placa */
 const wv=by0+(by1-by0)*.42;F.box(bx1+.02,bx1+.18,wv-.9,wv+.9,1.0,2.3,dark,det);F.box(bx1+.18,bx1+.22,wv-.75,wv+.75,1.15,2.15,lit,night?neonDN:hwin);
 F.box(bx1+.18,bx1+.75,wv-.95,wv+.95,.95,1.05,metal,det);F.box(bx1,bx1+1.1,wv-1.3,wv+1.3,2.6,2.75,red,det);
 {const c=F.pt(bx1+.24,wv);const m=mallSignMat('DRIVE-THRU','#ffd21a','#1a1010',256,48);signPlane(ch.group,m,c[0]+U[0]*0,3.2,c[1],2.4,.42,sideRy)}
 /* letreiro na marquise (frente) e na lateral da janela */
 {const t=new THREE.CanvasTexture(burgSignCanvas(768,160,night)),m=new THREE.MeshBasicMaterial({map:t,transparent:true,alphaTest:.4});const p=F.p3(uc,H+.58,by0-.47);signPlane(ch.group,m,p[0],p[1],p[2],Math.min(8.4,bx1-bx0-.4),1.75,ry);
  const q=F.pt(bx1+.37,(by0+by1)/2+2.2);signPlane(ch.group,m,q[0],H+.58,q[1],5.2,1.08,sideRy)}
 /* cardápio do drive-thru + alto-falante (na quina dos fundos, virado para a pista de trás) */
 {const mu=bx1-1.2,mv=by1+.55;F.box(mu-1.2,mu+1.2,mv-.12,mv+.02,.9,2.55,dark,det);F.box(mu-.08,mu+.08,mv-.1,mv,0,.9,metal,det);
  const t=new THREE.CanvasTexture(burgMenuCanvas(384,256)),m=dnSignMat(t,.9);const p=F.p3(mu,1.72,mv+.04);signPlane(ch.group,m,p[0],p[1],p[2],2.2,1.5,ry+Math.PI);
  F.box(mu-2.4,mu-2.1,mv-.15,mv+.15,0,1.25,red,det);F.box(mu-2.42,mu-2.08,mv-.17,mv+.17,1.0,1.2,dark,det)}
 /* telhado: condensadoras e exaustor da chapa */
 for(const[u,v] of [[bx0+2,by1-3],[bx1-2.5,by1-3]]){F.box(u-.8,u+.8,v-.6,v+.6,H+1.35,H+2.2,metal,roofD);F.box(u-.6,u+.6,v-.62,v-.58,H+1.5,H+2.05,dark,roofD)}
 {const p=F.pt(uc,by1-2);roofD.geo(GEO.cyl,mtx(p[0],H+2.4,p[1],.35,2.1,.35),metal);roofD.geo(GEO.cyl,mtx(p[0],H+3.5,p[1],.55,.18,.55),dark)}
 /* poste alto com o logo (frente, entre as pistas) */
 {const u=lane+1.35,v=1.6,p=F.pt(u,v);det.geo(GEO.cyl,mtx(p[0],4,p[1],.16,8,.16),metal);F.box(u-.5,u+.5,v-.5,v+.5,0,.4,curb,det,'pole');
  const c=cv(256,256),g=c.getContext('2d');g.clearRect(0,0,256,256);burgLogo(g,128,128,124,night);const t=new THREE.CanvasTexture(c),m=new THREE.MeshBasicMaterial({map:t,alphaTest:.5,side:THREE.DoubleSide});
  signPlane(ch.group,m,p[0],9.4,p[1],3,3,ry)}
 /* estacionamento da frente (entre as pistas) e dos fundos */
 const fr=rect(lane+2.2,W-lane-.5,.9,by0-2);parking(fr[0],fr[1],fr[2],fr[3],'bgf'+ri,true);
 const bk0=bl1,bkU1=W-7.2;if(D-1-bk0>7){const br=rect(.6,bkU1,bk0,D-.8);parking(br[0],br[1],br[2],br[3],'bgb'+ri,true)}
 /* ponto dos entregadores iF0de: quiosque, placa e a moto de entrega */
 const ku=W-3.6,kv=Math.min(D-3,bk0+4.6),pink=C(night?'#ff2a8a':'#e8143c');
 /* v1 r195 (José): quiosque virou loja de verdade, crescendo para o fundo do terreno (sem mochilas/caçamba no caminho) */
 const k0=kv+.6,k1=Math.min(D-.6,k0+6.5),kr=C(night?'#8a1050':'#b80e30');F.box(ku-2.6,ku+2.6,k0,k1,0,3.0,pink,det,'rock');F.box(ku-2.8,ku+2.8,k0-.2,k1+.2,3.0,3.2,cream,det);
 F.box(ku-1.8,ku+1.8,k0-.04,k0,1.0,2.2,lit,night?neonDN:hwin);F.box(ku-1.95,ku+1.95,k0-.45,k0-.04,.98,1.08,cream,det);F.box(ku-2.2,ku+2.2,k0-1.15,k0-.04,2.42,2.52,kr,det);
 F.box(ku-2.6,ku-1.95,k0-.03,k0,.0,.98,kr,det);F.box(ku+1.95,ku+2.6,k0-.03,k0,.0,.98,kr,det);F.box(ku-2.3,ku+2.3,k0+.1,k0+.2,3.2,3.95,dark,det);
 for(const u of[ku-2.6,ku+2.6]){const sd=u<ku?-1:1;F.box(sd<0?u-.04:u,sd<0?u:u+.04,k0+1.2,k0+3.2,1.1,2.3,lit,night?neonDN:hwin)} /* janelas laterais */
 {const p=F.p3(ku,3.58,k0+.04);if(!BURG.ifMat||BURG.ifL!==S.lang){BURG.ifL=S.lang;const c=cv(384,48),g=c.getContext('2d');g.fillStyle='#e8143c';g.fillRect(0,0,384,48);g.fillStyle='#fff';g.textBaseline='middle';g.font='900 34px Arial Black,Arial,sans-serif';g.fillText('iF0de',14,25);const w=g.measureText('iF0de').width;g.font='700 17px Silkscreen,monospace';g.fillText(translatePlain('ENTREGADORES'),w+28,26);BURG.ifMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)});BURG.ifMat.userData.cached=true}signPlane(ch.group,BURG.ifMat,p[0],p[1],p[2],4.6,.58,ry)}
 {const p=F.pt(ku,kv-1),a=Math.atan2(-F.nrm[1],-F.nrm[0]),id='bgk'+ri;
  city.burgBike={x:p[0],z:p[1],a,id};
  if(!city.taken.has(id)){const c=makeVehicle('scooter',p[0],p[1],a,'#d8282a');if(c){c.cargo='#f2c21a';c.pizza=true;try{c.rpal=PIZZA_PAL()}catch(e){}c.hand=true;c.sleep=true;c.spotId=id;c.food=true;ch.cars.push(c)}}}
 /* porta (entrada do salão) */
 const dp=doorAt(F,uc,by0),n=[F.nrm[0],F.nrm[1]];
 const wp=F.pt(W-lane/2-.5,wv),mp=F.pt(W-lane/2-.5,bl0+lane/2);
 city.burg={ri,f:F.f,nrm:n,door:{x:dp[0]+n[0]*.6,z:dp[1]+n[1]*.6},out:{x:dp[0]+n[0]*1.6,z:dp[1]+n[1]*1.6},win:{x:wp[0],z:wp[1]},menu:{x:mp[0],z:mp[1]},pick:{x:wp[0],z:wp[1]},center:(()=>{const c=F.pt(uc,(by0+by1)/2);return{x:c[0],z:c[1]}})()};
 if(night)glow.flat(...rect(bx0-2,bx1+2,by0-3,by0),.3,COL('#ff8ac8').multiplyScalar(.3))}

/* ---------- salão (palco de interior 'burger') ---------- */
function burgFloorTex(){const N=512,c=cv(N,N),g=c.getContext('2d'),tl=N/8;
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){g.fillStyle=(i+j)%2?'rgba(236,224,196,.80)':'rgba(176,40,36,.80)';g.fillRect(i*tl,j*tl,tl,tl)}
 /* grão do piso (regra NADA LISO) e rejunte */
 const id=g.getImageData(0,0,N,N),d=id.data;let s=1234567;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff};
 for(let k=0;k<d.length;k+=4){const n=(rnd()-.5)*18;d[k]+=n;d[k+1]+=n;d[k+2]+=n}g.putImageData(id,0,0);
 g.fillStyle='rgba(60,40,30,.95)';for(let i=0;i<=8;i++){g.fillRect(i*tl-1,0,2,N);g.fillRect(0,i*tl-1,N,2)}
 /* gordura: manchas foscas (mais opacas = reflexo some) e respingos */
 for(let k=0;k<22;k++){const x=rnd()*N,y=rnd()*N,r=12+rnd()*46,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(150,120,70,.55)');gr.addColorStop(1,'rgba(150,120,70,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
 for(let k=0;k<70;k++){g.fillStyle='rgba(90,70,40,.85)';g.beginPath();g.arc(rnd()*N,rnd()*N,1+rnd()*2.5,0,7);g.fill()}
 for(let k=0;k<6;k++){g.strokeStyle='rgba(120,95,60,.6)';g.lineWidth=2+rnd()*3;g.beginPath();const x=rnd()*N,y=rnd()*N;g.moveTo(x,y);g.bezierCurveTo(x+rnd()*90-45,y+rnd()*90-45,x+rnd()*90-45,y+rnd()*90-45,x+rnd()*120-60,y+rnd()*120-60);g.stroke()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
/* ---------- v1 r195 (José): PBR no salão ----------
   O salão continua com a luz de cômodo (roomLit: lâmpadas + penumbra), mas cada superfície ganha um DESENHO de detalhe
   (reboco, azulejo, madeira, inox escovado, courvin, forro) projetado pela posição no mundo (sem UV) → do próprio desenho
   saem relevo (normal), oclusão e aspereza (pbrFromCanvas, js/64), e cada lâmpada faz brilho especular GGX (inox e piso
   engordurado brilham, forro e reboco ficam foscos). Mesmo programa para todos (burgPbr1), compilado no loading. */
const BURG_PBR_GLSL=`uniform sampler2D bpD;uniform sampler2D bpP;uniform vec4 bpS;uniform vec3 bpO;uniform vec2 bpM;
vec3 bpN;float bpAO;float bpR;vec4 bpDet;
void bpSample(){vec3 n=normalize(vRN),w=vRW-bpO,a=abs(n);vec2 uv;vec3 T,B;
 if(a.y>a.x&&a.y>a.z){uv=w.xz;T=vec3(1.,0.,0.);B=vec3(0.,0.,1.);}else if(a.x>a.z){uv=vec2(w.z,w.y);T=vec3(0.,0.,1.);B=vec3(0.,1.,0.);}else{uv=vec2(w.x,w.y);T=vec3(1.,0.,0.);B=vec3(0.,1.,0.);}
 uv/=bpS.x;vec4 p=texture2D(bpP,uv);vec2 pd=(p.rg*2.-1.)*bpS.w;bpN=normalize(n+T*pd.x+B*pd.y);bpAO=p.b;bpR=clamp(bpS.z+(p.a-.5)*1.4,.05,1.);bpDet=texture2D(bpD,uv);}
vec3 bpSpec(vec3 base){vec3 V=normalize(cameraPosition-vRW),s=vec3(0.);float a=bpR*bpR,a2=a*a;vec3 f0=mix(vec3(.04),base,bpS.y);
 for(int i=0;i<8;i++){if(i>=uRN)break;vec3 d=uRL[i]-vRW;float dist=length(d);vec3 L=d/max(dist,.001);float at=clamp(1.-dist/(uRP.z*1.7),0.,1.);at*=at;float nl=max(dot(bpN,L),0.);
  vec3 H=normalize(L+V);float nh=max(dot(bpN,H),0.),dd=nh*nh*(a2-1.)+1.;float D=a2/(3.14159*dd*dd);vec3 F=f0+(1.-f0)*pow(1.-max(dot(H,V),0.),5.);s+=min(D,40.)*F*.25*nl*at;}
 return s*uRW*uRP.y*bpM.y*bpAO;}`;
const BURG_ROOM_GLSL_N=()=>ROOM_GLSL.replace('vec3 roomLit(){vec3 w=vRW,n=normalize(vRN);','vec3 roomLit(vec3 nIn){vec3 w=vRW,n=nIn;');
/* detalhes em tons de cinza (média ~128): o PBR sai deles; k = desenho, o = opções do pbrFromCanvas */
const BURG_DET={};
function burgDet(k){if(BURG_DET[k])return BURG_DET[k];const N=256,c=cv(N,N),g=c.getContext('2d');let s=({plaster:11,tile:23,wood:37,steel:41,vinyl:53,ceil:67,plain:79})[k]||5;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};
 const noise=(amp,blob)=>{const id=g.getImageData(0,0,N,N),d=id.data;for(let i=0;i<d.length;i+=4){const v=(r()-.5)*amp;d[i]+=v;d[i+1]+=v;d[i+2]+=v}g.putImageData(id,0,0);if(blob)for(let i=0;i<blob;i++){const x=r()*N,y=r()*N,rr=6+r()*30,gr=g.createRadialGradient(x,y,0,x,y,rr),t=r()<.5?'0,0,0':'255,255,255';gr.addColorStop(0,`rgba(${t},.10)`);gr.addColorStop(1,`rgba(${t},0)`);g.fillStyle=gr;for(const dx of[-N,0,N])for(const dy of[-N,0,N]){g.beginPath();g.arc(x+dx,y+dy,rr,0,7);g.fill()}}};
 g.fillStyle='#808080';g.fillRect(0,0,N,N);let o={height:pbrLumHeight,mx:.004,my:.004,depth:.004,soft:1,wrap:true,occ:.5},S=[1,0,.8,.6],K=1;
 if(k==='plaster'){noise(26,60);for(let i=0;i<40;i++){g.strokeStyle=`rgba(${r()<.5?'90,90,90':'170,170,170'},.18)`;g.lineWidth=4+r()*10;g.beginPath();const x=r()*N,y=r()*N;g.arc(x,y,20+r()*40,r()*6,r()*6+1.2);g.stroke()}
  o={...o,depth:.003};S=[1.6,0,.85,.55]}
 else if(k==='tile'){g.fillStyle='#8c8c8c';g.fillRect(0,0,N,N);noise(10,20);g.fillStyle='#3c3c3c';for(const p of[0,N/2]){g.fillRect(p-3,0,6,N);g.fillRect(0,p-3,N,6)}g.fillRect(N-3,0,3,N);g.fillRect(0,N-3,N,3);
  for(let i=0;i<4;i++){const x=(i%2)*N/2+8,y=(i>>1)*N/2+8,gr=g.createLinearGradient(x,y,x+N/2-16,y+N/2-16);gr.addColorStop(0,'rgba(255,255,255,.18)');gr.addColorStop(.5,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x,y,N/2-16,N/2-16)}
  o={...o,mx:.6/N,my:.6/N,depth:.005,occ:.8,roughOf:(R,G,B)=>R<80?.3:-.2};S=[.6,0,.18,.9]}
 else if(k==='wood'){for(let y=0;y<N;y+=2){const v=128+Math.sin(y*.21+Math.sin(y*.031)*4)*16+(r()-.5)*10;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(0,y,N,2)}
  for(let i=0;i<2;i++){const x=r()*N,y=r()*N;g.strokeStyle='rgba(70,70,70,.16)';g.lineWidth=1.5;for(let j=0;j<3;j++){g.beginPath();g.ellipse(x,y,10+j*7,4+j*3,0,0,7);g.stroke()}}noise(12);
  o={...o,depth:.002};S=[.9,0,.5,.6]}
 else if(k==='steel'){for(let y=0;y<N;y++){const v=128+(r()-.5)*34;g.fillStyle=`rgba(${v},${v},${v},.7)`;g.fillRect(0,y,N,1)}for(let i=0;i<30;i++){g.strokeStyle='rgba(200,200,200,.3)';g.lineWidth=1;g.beginPath();const x=r()*N,y=r()*N;g.moveTo(x,y);g.lineTo(x+r()*60-30,y+r()*20-10);g.stroke()}noise(6,14);
  o={...o,depth:.0006,occ:.2};S=[.8,.85,.32,.35]}
 else if(k==='vinyl'){noise(10);g.strokeStyle='#4a4a4a';g.lineWidth=5;for(const p of[N/4,3*N/4]){g.beginPath();g.moveTo(0,p);g.lineTo(N,p);g.stroke()}
  for(const x of[N/4,3*N/4])for(const y of[N/4,3*N/4]){const gr=g.createRadialGradient(x,y,0,x,y,40);gr.addColorStop(0,'#5a5a5a');gr.addColorStop(.25,'#9a9a9a');gr.addColorStop(1,'rgba(128,128,128,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,40,0,7);g.fill()}
  o={...o,depth:.008,soft:3,occ:.7};S=[.8,0,.32,.8]}
 else if(k==='ceil'){noise(14);for(let i=0;i<900;i++){g.fillStyle='rgba(40,40,40,.5)';g.beginPath();g.arc(r()*N,r()*N,.6+r()*1.4,0,7);g.fill()}g.fillStyle='#606060';g.fillRect(0,0,N,3);g.fillRect(0,0,3,N);
  o={...o,mx:1.2/N,my:1.2/N,depth:.003};S=[1.2,0,.95,.6]}
 else {noise(14,30);o={...o,depth:.0015};S=[1,0,.55,.4]}
 o.mx=o.my=S[0]/N;const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;
 return BURG_DET[k]={c,t,p:pbrFromCanvas(c,o),S}}
/* material PBR do salão: R = retângulo/luzes do roomLitMat, k = desenho, O = origem do desenho (alinha rejunte), floorTex = cor própria (piso) */
function burgPbrMat(R,k,O,floorTex){const m=roomLitMat(R,floorTex?{transparent:true}:null),U=m.userData.U,dt=k==='floor'?null:burgDet(k);
 let pb,S;if(k==='floor'){const c=floorTex.image;if(!BURG_DET.floor)BURG_DET.floor={p:pbrFromCanvas(c,{height:(r,g,b)=>r<90&&g<70?.1:.6+((r+g+b)/765-.5)*.1,mx:2/c.width,my:2/c.height,depth:.004,soft:1,wrap:true,occ:.8,roughOf:(r,g,b)=>r>120&&g>95&&b<110&&r-b>45&&r<200?.25:-.25})};pb=BURG_DET.floor.p;S=[2,0,.16,.8]}
 else{pb=dt.p;S=dt.S}
 Object.assign(U,{bpD:{value:k==='floor'?floorTex:dt.t},bpP:{value:pb},bpS:{value:new THREE.Vector4(...S)},bpO:{value:new THREE.Vector3(...(O||[0,0,0]))},bpM:{value:new THREE.Vector2(k==='floor'?1:0,1)}});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRW;varying vec3 vRN;').replace('#include <project_vertex>','#include <project_vertex>\nvRW=(modelMatrix*vec4(transformed,1.)).xyz;vRN=normalize(mat3(modelMatrix)*normal);');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+BURG_ROOM_GLSL_N()+BURG_PBR_GLSL)
   .replace('#include <color_fragment>','#include <color_fragment>\n bpSample();if(bpM.x>.5)diffuseColor=vec4(bpDet.rgb,bpDet.a*opacity);else diffuseColor.rgb*=bpDet.rgb*1.96;vec3 bpBase=diffuseColor.rgb;diffuseColor.rgb*=mix(1.,bpAO,.55)*(1.-bpS.y*.55)*roomLit(bpN);')
   .replace('#include <opaque_fragment>','outgoingLight+=bpSpec(bpBase);\n#include <opaque_fragment>')};
 m.customProgramCacheKey=()=>'burgPbr1';return m}

/* ---------- v1 r195 (José): cardápios detalhados (como as capas da banca, v1 r166) ----------
   Desenhos à mão em canvas (lanche, batata, refri, milk-shake, anéis, nuggets), preços, selo NOVO!, moldura de LED;
   relevo assado (pbrBakeCanvas) no loading. Texto curto com tradução local (BT), fora do LANG_RE. */
const BT=(pt,en)=>S.lang==='en'?en:pt;
function bgRR(g,x,y,w,h,r,c){g.fillStyle=c;g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);g.fill()}
function bgBurger(g,x0,y0,s,k){g.save();g.translate(x0,y0);g.scale(s,s);
 g.fillStyle='rgba(0,0,0,.32)';g.beginPath();g.ellipse(0,50,60,9,0,0,7);g.fill();
 bgRR(g,-50,30,100,17,9,'#c97f2e');bgRR(g,-50,30,100,6,4,'#e3a050');let y=30;
 const pats=k==='double'||k==='bacon'?2:1;
 for(let i=0;i<pats;i++){y-=15;if(k==='chicken'){bgRR(g,-56,y,112,15,8,'#c9862c');g.fillStyle='#eab45a';for(let j=0;j<16;j++){g.beginPath();g.arc(-50+j*6.6,y+3+(j%3)*3,2.2,0,7);g.fill()}}
  else{bgRR(g,-53,y,106,15,7,'#5a2a14');g.strokeStyle='#2e1206';g.lineWidth=2;for(let j=-40;j<=40;j+=13){g.beginPath();g.moveTo(j,y+3);g.lineTo(j+6,y+12);g.stroke()}}
  if(k!=='chicken'){g.fillStyle='#ffc21a';g.beginPath();g.moveTo(-52,y);g.lineTo(52,y);g.lineTo(50,y+4);for(let j=44;j>-50;j-=14){g.lineTo(j,y+4);g.lineTo(j-4,y+12+(j%3)*2);g.lineTo(j-8,y+4)}g.lineTo(-52,y+4);g.fill()}
  y-=3}
 if(k==='bacon'){for(let j=0;j<2;j++){g.strokeStyle='#b03a26';g.lineWidth=6;g.beginPath();for(let xx=-50;xx<=50;xx+=5)g.lineTo(xx,y-4-j*6+Math.sin(xx*.25+j)*3);g.stroke();g.strokeStyle='#f0b8a0';g.lineWidth=2;g.stroke()}y-=10}
 bgRR(g,-47,y-7,94,7,3,'#e2402a');g.fillStyle='#ff8a6a';for(let j=-36;j<40;j+=24){g.beginPath();g.arc(j,y-4,2,0,7);g.fill()}y-=7;
 g.fillStyle='#58c83a';g.beginPath();g.moveTo(-54,y);for(let xx=-54;xx<=54;xx+=9){g.lineTo(xx+4.5,y+7);g.lineTo(xx+9,y)}g.lineTo(54,y-4);g.lineTo(-54,y-4);g.fill();y-=3;
 const gr=g.createLinearGradient(0,y-50,0,y);gr.addColorStop(0,k==='chicken'?'#f5bb60':'#f2a845');gr.addColorStop(1,'#c9782a');g.fillStyle=gr;g.beginPath();g.moveTo(-53,y);g.bezierCurveTo(-55,y-58,55,y-58,53,y);g.closePath();g.fill();
 g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.ellipse(-18,y-30,16,7,-.4,0,7);g.fill();
 g.fillStyle='#fff3d0';for(const[a,b] of[[-30,-24],[-12,-34],[8,-36],[26,-28],[38,-16],[-40,-12],[-2,-22],[18,-18],[-22,-10]]){g.beginPath();g.ellipse(a,y+b,3.4,1.8,(a%5)*.3,0,7);g.fill()}
 g.restore()}
function bgFries(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(0,46,38,7,0,0,7);g.fill();
 for(let i=0;i<13;i++){const a=-30+i*5,h=40+((i*37)%17);bgRR(g,a,-h+5,6,h,2,i%2?'#ffd23a':'#f5c02a');g.fillStyle='#d89a1a';g.fillRect(a,-h+5,6,3)}
 g.fillStyle='#d8202a';g.beginPath();g.moveTo(-36,0);g.lineTo(36,0);g.lineTo(28,46);g.lineTo(-28,46);g.closePath();g.fill();
 g.fillStyle='#ffd21a';g.fillRect(-33,12,66,6);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(-30,2,8,42);burgLogo(g,0,30,10,false);g.restore()}
function bgSoda(g,x,y,s,col){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(0,52,26,6,0,0,7);g.fill();
 g.fillStyle='#f4f0e8';g.beginPath();g.moveTo(-26,-22);g.lineTo(26,-22);g.lineTo(20,52);g.lineTo(-20,52);g.closePath();g.fill();
 g.fillStyle=col||'#d8202a';g.beginPath();g.moveTo(-24,0);g.lineTo(24,0);g.lineTo(22,26);g.lineTo(-22,26);g.closePath();g.fill();
 g.fillStyle='rgba(0,0,0,.12)';g.fillRect(8,-22,10,74);bgRR(g,-29,-30,58,9,4,'#e0dcd4');g.fillStyle='#ffd21a';g.save();g.rotate(.18);g.fillRect(4,-74,6,48);g.fillStyle='#d8202a';for(let j=0;j<4;j++)g.fillRect(4,-74+j*12,6,5);g.restore();g.restore()}
function bgShake(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(0,52,24,6,0,0,7);g.fill();
 g.fillStyle='#ff9ac0';g.beginPath();g.moveTo(-24,-10);g.lineTo(24,-10);g.lineTo(17,52);g.lineTo(-17,52);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.35)';g.fillRect(-18,-6,6,54);
 g.fillStyle='#fff8f0';for(const[a,b,r] of[[-14,-14,12],[0,-20,14],[14,-14,12],[-6,-32,11],[8,-34,10],[1,-44,8]]){g.beginPath();g.arc(a,b,r,0,7);g.fill()}
 g.fillStyle='#d8102a';g.beginPath();g.arc(2,-54,6,0,7);g.fill();g.strokeStyle='#3a8a2a';g.lineWidth=2;g.beginPath();g.moveTo(2,-58);g.quadraticCurveTo(6,-68,12,-70);g.stroke();g.restore()}
function bgRings(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(0,30,44,7,0,0,7);g.fill();
 for(const[a,b] of[[-22,14],[20,16],[0,-2],[-16,-18],[18,-14]]){g.strokeStyle='#b8741e';g.lineWidth=12;g.beginPath();g.ellipse(a,b,20,13,0,0,7);g.stroke();g.strokeStyle='#e8a845';g.lineWidth=5;g.stroke()}g.restore()}
function bgNuggets(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);bgRR(g,-38,4,76,40,6,'#ffd21a');g.fillStyle='#d8202a';g.fillRect(-38,14,76,8);
 for(const[a,b] of[[-24,0],[-6,-4],[12,0],[28,2],[-14,-14],[6,-16],[22,-12]]){bgRR(g,a-11,b-8,22,16,7,'#c98a30');g.fillStyle='#e8b45a';g.beginPath();g.arc(a-3,b-2,3,0,7);g.fill()}g.restore()}
function bgStar(g,x,y,r,txt){g.save();g.translate(x,y);g.rotate(-.2);g.fillStyle='#ffd21a';g.beginPath();for(let i=0;i<24;i++){const a=i/24*Math.PI*2,R=i%2?r*.78:r;g.lineTo(Math.cos(a)*R,Math.sin(a)*R)}g.closePath();g.fill();
 g.fillStyle='#d8202a';g.textAlign='center';g.textBaseline='middle';fitFill(g,txt,0,2,r*1.4,Math.floor(r*.5),'Fredoka, Arial Black, sans-serif');g.restore()}
function bgPrice(g,x,y,txt,big){const w=big?150:112,h=big?62:46;bgRR(g,x-w/2,y-h/2,w,h,h/2,'#ffd21a');g.fillStyle='#2a0c0c';g.textAlign='center';g.textBaseline='middle';fitFill(g,txt,x,y+2,w-16,big?44:32,'Fredoka, Arial Black, sans-serif')}
function bgFrame(g,W,H,bg){g.fillStyle='#120808';g.fillRect(0,0,W,H);const gr=g.createRadialGradient(W/2,H*.45,40,W/2,H/2,W*.7);gr.addColorStop(0,bg[0]);gr.addColorStop(1,bg[1]);g.fillStyle=gr;g.fillRect(14,14,W-28,H-28);
 g.fillStyle='rgba(255,220,140,.85)';for(let x=24;x<W-14;x+=20){g.beginPath();g.arc(x,7,3,0,7);g.arc(x,H-7,3,0,7);g.fill()}for(let y=24;y<H-14;y+=20){g.beginPath();g.arc(7,y,3,0,7);g.arc(W-7,y,3,0,7);g.fill()}}
function bgTitle(g,W,y,txt){g.textAlign='center';g.textBaseline='middle';g.lineWidth=10;g.strokeStyle='#1a0606';g.font='700 64px Fredoka, Arial Black, sans-serif';g.strokeText(txt,W/2,y);g.fillStyle='#ffd21a';g.fillText(txt,W/2,y);
 for(let i=0;i<W;i+=32){g.fillStyle=(i/32)%2?'#ffffff':'#d8202a';g.fillRect(i+14,y+40,Math.min(32,W-28-i),8)}}
/* 1 · COMBOS (o de verdade é o primeiro: $15, +60 de vida) */
function burgBoardCombos(){const W=1024,H=672,c=cv(W,H),g=c.getContext('2d');bgFrame(g,W,H,['#4a1210','#200808']);bgTitle(g,W,64,'COMBOS');
 const rows=[['burg',BT('COMBO BURGÃO','BURGÃO COMBO'),BT('+60 DE VIDA · batata e refri','+60 HEALTH · fries and soda'),'$'+BURG_PRICE],['double',BT('DUPLO BURGÃO','DOUBLE BURGÃO'),BT('2 carnes · 2 queijos','2 patties · 2 cheeses'),'$18'],['bacon',BT('BACON BRUTO','BRUTAL BACON'),BT('bacon em dobro','double bacon'),'$19'],['chicken',BT('FRANGO CROCANTE','CRISPY CHICKEN'),BT('empanado na hora','fried to order'),'$14']];
 rows.forEach(([k,n,sub,p],i)=>{const y=150+i*128;if(!i){const gr=g.createLinearGradient(30,0,W-30,0);gr.addColorStop(0,'#d8202a');gr.addColorStop(1,'#8a1010');bgRR(g,30,y-12,W-60,118,16,gr)}else bgRR(g,30,y-12,W-60,118,16,'rgba(255,255,255,.05)');
  bgBurger(g,120,y+52,.92,k);g.textAlign='left';g.textBaseline='middle';g.fillStyle='#ffffff';fitFill(g,n,210,y+26,520,46,'Fredoka, Arial Black, sans-serif');g.fillStyle=i?'#ffb0a0':'#ffe2a0';fitFill(g,sub,210,y+74,520,28,'Silkscreen,monospace');
  bgPrice(g,W-130,y+50,p,!i)});
 bgStar(g,W-90,118,54,BT('NOVO!','NEW!'));try{pbrBakeCanvas(c,.8)}catch(e){}return c}
/* 2 · destaque do meio: o de sempre */
function burgBoardPromo(){const W=1024,H=672,c=cv(W,H),g=c.getContext('2d');bgFrame(g,W,H,['#e8302a','#8a0c0c']);
 g.save();g.translate(W/2,H*.56);for(let i=0;i<20;i++){g.rotate(Math.PI/10);g.fillStyle=i%2?'rgba(255,210,26,.18)':'rgba(255,255,255,.08)';g.beginPath();g.moveTo(0,0);g.lineTo(-60,-700);g.lineTo(60,-700);g.fill()}g.restore();
 g.textAlign='center';g.textBaseline='middle';g.lineWidth=12;g.strokeStyle='#2a0606';g.font='700 92px Fredoka, Arial Black, sans-serif';const t=BT('O DE SEMPRE','THE USUAL');let f=92;while(g.measureText(t).width>W-80&&f>40){f-=4;g.font=`700 ${f}px Fredoka, Arial Black, sans-serif`}g.strokeText(t,W/2,92);g.fillStyle='#ffffff';g.fillText(t,W/2,92);
 bgBurger(g,W/2,H*.6,2.9,'double');bgFries(g,W*.18,H*.66,1.5);bgSoda(g,W*.83,H*.64,1.55,'#d8202a');
 bgPrice(g,W*.78,H*.88,'$'+BURG_PRICE,true);g.fillStyle='#ffe2a0';g.textAlign='left';fitFill(g,BT('GORDURA DE RESPEITO','GREASE YOU CAN RESPECT'),60,H*.88,560,34,'Silkscreen,monospace');
 try{pbrBakeCanvas(c,.8)}catch(e){}return c}
/* 3 · acompanhamentos e bebidas */
function burgBoardSides(){const W=1024,H=672,c=cv(W,H),g=c.getContext('2d');bgFrame(g,W,H,['#3a1410','#1a0808']);bgTitle(g,W,64,BT('ACOMPANHA','SIDES & DRINKS'));
 const it=[[bgFries,BT('BATATA GRANDE','LARGE FRIES'),'$3'],[bgRings,BT('ANÉIS DE CEBOLA','ONION RINGS'),'$4'],[bgNuggets,'NUGGETS ×6','$5'],[(g,x,y,s)=>bgSoda(g,x,y,s,'#d8202a'),BT('REFRI · REFIL GRÁTIS','SODA · FREE REFILL'),'$2'],[bgShake,BT('MILK-SHAKE','MILKSHAKE'),'$6'],[(g,x,y,s)=>bgSoda(g,x,y,s,'#2a8ad6'),BT('SUCO GELADO','ICED JUICE'),'$3']];
 it.forEach(([f,n,p],i)=>{const cx=W/6+(i%3)*W/3,cy=i<3?250:500;bgRR(g,cx-150,cy-120,300,232,18,'rgba(255,255,255,.05)');f(g,cx,cy-20,1.25);g.fillStyle='#ffffff';g.textAlign='center';g.textBaseline='middle';fitFill(g,n,cx,cy+70,280,26,'Silkscreen,monospace');bgPrice(g,cx+92,cy-88,p,false)});
 try{pbrBakeCanvas(c,.8)}catch(e){}return c}
/* placa de cardápio do drive-thru (mesma arte dos combos) */
function burgMenuCanvas(w,h){const src=burgBoardCombos(),c=cv(w,h);c.getContext('2d').drawImage(src,0,0,w,h);return c}
/* janelas do salão: vidro com a rua desfocada atrás (dia) — a cor do vidro segue a hora (burgRoomTick) */
function burgWinCanvas(){const W=256,H=128,c=cv(W,H),g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#dfeaf2');gr.addColorStop(.62,'#f4ead2');gr.addColorStop(1,'#a8a49a');g.fillStyle=gr;g.fillRect(0,0,W,H);
 g.filter='blur(5px)';let s=7;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};for(let i=0;i<7;i++){g.fillStyle=['#7a8a6a','#5a6a5a','#9a7a6a','#6a7a9a'][i%4];g.beginPath();g.ellipse(r()*W,H*.55+r()*10,20+r()*30,14+r()*18,0,0,7);g.fill()}
 for(let i=0;i<3;i++){g.fillStyle=['#c84a3a','#3a6ab0','#e8e4dc'][i];bgRR(g,r()*W,H*.72,44,16,6,g.fillStyle)}g.filter='none';
 g.fillStyle='rgba(255,255,255,.14)';for(let y=4;y<H;y+=9)g.fillRect(0,y,W,3);g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=10;g.beginPath();g.moveTo(-20,H);g.lineTo(90,-10);g.stroke();
 g.fillStyle='rgba(60,50,40,.25)';for(let i=0;i<40;i++){g.beginPath();g.arc(r()*W,r()*H,.6+r()*1.2,0,7);g.fill()}return c}

/* ---------- v1 r195 (José): supermercado por fora — letreiro em bloco, gradil do estacionamento e banners de oferta ----------
   Chamados pelo ramo 'mkt' do buildChunk (js/11), dentro do gerador próprio do lote (não mexem no R da cidade). */
const MKT_TEX={};
function mktBlockMat(night){const key='blk'+(night?1:0)+S.lang;if(MKT_TEX[key])return MKT_TEX[key];const W=1024,H=580,c=cv(W,H),g=c.getContext('2d');
 const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,night?'#e01860':'#e8262a');gr.addColorStop(1,night?'#a00c48':'#c01418');g.fillStyle=gr;g.fillRect(0,0,W,H);
 g.fillStyle='rgba(255,255,255,.08)';for(let x=-H;x<W;x+=46){g.beginPath();g.moveTo(x,H);g.lineTo(x+H,0);g.lineTo(x+H+18,0);g.lineTo(x+18,H);g.fill()}
 g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=10;g.strokeRect(26,26,W-52,H-52);
 const t=translatePlain('SUPERMERCADO');let f=170;g.font=`700 ${f}px Fredoka, Arial Black, sans-serif`;while(g.measureText(t).width>W-110&&f>50){f-=4;g.font=`700 ${f}px Fredoka, Arial Black, sans-serif`}
 g.textAlign='center';g.textBaseline='middle';g.lineWidth=14;g.strokeStyle='rgba(60,0,0,.55)';g.strokeText(t,W/2,H*.44);g.fillStyle=night?'#ffe85a':'#ffffff';g.fillText(t,W/2,H*.44);
 g.fillStyle=night?'#ffffff':'#ffe2a0';fitFill(g,BT('PREÇO BAIXO TODO DIA','LOW PRICES EVERY DAY'),W/2,H*.74,W-180,54,'Silkscreen,monospace');
 try{pbrBakeCanvas(c,.6)}catch(e){}
 const m=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)});m.userData.cached=true;return MKT_TEX[key]=m}
/* banner de oferta da grade (ref. do José: faixa vermelha OFERTA + produto + preço) */
function mktBannerMat(k){const key='ban'+k+S.lang;if(MKT_TEX[key])return MKT_TEX[key];const W=512,H=192,c=cv(W,H),g=c.getContext('2d');
 g.fillStyle='#fdfaf2';g.fillRect(0,0,W,H);g.fillStyle='#d8202a';g.fillRect(0,0,W,52);g.fillStyle='#ffd21a';g.fillRect(0,52,W,6);
 g.fillStyle='#ffffff';g.textAlign='center';g.textBaseline='middle';fitFill(g,BT('OFERTA','DEAL'),W/2,28,W-40,40,'Fredoka, Arial Black, sans-serif');
 const P=[['PICANHA','STEAK','$9/kg'],['LEITE','MILK','$1'],['PÃO FRANCÊS','BREAD','$2/kg'],['BANANA','BANANAS','$1/kg']][k%4];
 g.save();g.translate(96,124);
 if(k%4===0){g.fillStyle='#b8262a';g.beginPath();g.ellipse(0,0,60,34,-.15,0,7);g.fill();g.strokeStyle='#f6e2d0';g.lineWidth=10;g.beginPath();g.ellipse(0,-4,58,30,-.15,3.6,5.6);g.stroke();g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.ellipse(-14,6,18,8,0,0,7);g.fill()}
 else if(k%4===1){g.fillStyle='#ffffff';g.fillRect(-28,-44,56,92);g.fillStyle='#2a6ad6';g.fillRect(-28,-10,56,30);g.beginPath();g.moveTo(-28,-44);g.lineTo(0,-62);g.lineTo(28,-44);g.fill();g.strokeStyle='#888';g.lineWidth=2;g.strokeRect(-28,-44,56,92)}
 else if(k%4===2){for(let i=0;i<3;i++){g.fillStyle='#d8963a';g.beginPath();g.ellipse(-40+i*40,4-i*4,34,22,-.3,0,7);g.fill();g.strokeStyle='#a8661a';g.lineWidth=4;g.beginPath();g.moveTo(-58+i*40,4-i*4);g.quadraticCurveTo(-40+i*40,-14-i*4,-22+i*40,0-i*4);g.stroke()}}
 else{for(let i=0;i<4;i++){g.strokeStyle='#f2d02a';g.lineWidth=18;g.beginPath();g.arc(-6+i*6,-40,62,1.0+i*.12,2.0+i*.12);g.stroke()}g.fillStyle='#5a3a10';g.fillRect(-18,-58,14,14)}
 g.restore();
 g.fillStyle='#2a1a10';g.textAlign='left';fitFill(g,BT(P[0],P[1]),186,96,W-200,34,'Fredoka, Arial Black, sans-serif');
 g.fillStyle='#ffd21a';const x0=186,y0=118;g.beginPath();g.moveTo(x0,y0);g.lineTo(W-24,y0);g.lineTo(W-24,y0+58);g.lineTo(x0+20,y0+58);g.closePath();g.fill();
 g.fillStyle='#d8202a';g.textAlign='center';fitFill(g,P[2],(x0+W-24)/2,y0+31,W-240,46,'Fredoka, Arial Black, sans-serif');
 g.strokeStyle='#d8202a';g.lineWidth=6;g.strokeRect(3,3,W-6,H-6);try{pbrBakeCanvas(c,.6)}catch(e){}
 const m=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)});m.userData.cached=true;return MKT_TEX[key]=m}
function mktFence(F,W,v0,night,det,ch,ry,ri){const lot=city.parkingLots.find(l=>l.tag==='mk'+ri);
 /* entrada de carros: se o pátio não ganhou rebaixamento (1 por quadra), abre um de 5 m na ponta esquerda, como as pistas do drive-thru */
 if(lot&&!lot.access){const r0=city.rects[ri],u0=2.9,u1=7.9,p=F.pt((u0+u1)/2,0),ext=RW/2-3.9+.04,dist=F.f==='n'?p[1]-r0[1]:F.f==='s'?r0[3]-p[1]:F.f==='e'?r0[2]-p[0]:p[0]-r0[0],a=F.pt(u0,-(dist+ext)),b=F.pt(u1,1.6),c=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
  lot.access={cut:c,width:u1-u0,face:F.f,x:p[0],z:p[1],a:Math.atan2(-F.nrm[1],-F.nrm[0])};parkingGroundAdd(...c)}
 const cut=lot&&lot.access&&lot.access.cut;
 const inCut=(u,v)=>{if(!cut)return false;const p=F.pt(u,v);return p[0]>cut[0]-.6&&p[0]<cut[2]+.6&&p[1]>cut[1]-.6&&p[1]<cut[3]+.6};
 const bar=COL(night?'#3a3848':'#22252a'),base=COL(night?'#5a5468':'#bdb8ae'),fv=.95,ve=v0-5.7,uL=2.55,uR=W-2.55,gate=[W/2-1,W/2+1];
 const U=(()=>{const a=F.pt(0,0),b=F.pt(1,0);return[b[0]-a[0],b[1]-a[1]]})();
 /* 1 m de gradil: mureta, 2 travessas e barras verticais; along = ao longo de u (frente) ou de v (laterais) */
 const piece=(a0,a1,c,along)=>{const B=(p0,p1,q0,q1,y0,y1,col,tag)=>along?F.box(p0,p1,q0,q1,y0,y1,col,det,tag):F.box(q0,q1,p0,p1,y0,y1,col,det,tag);
  B(a0,a1,c-.1,c+.1,0,.42,base,'rock');B(a0,a1,c-.03,c+.03,.62,.67,bar);B(a0,a1,c-.03,c+.03,1.7,1.75,bar);
  for(let t=a0+.06;t<a1-.02;t+=.13)B(t,t+.035,c-.018,c+.018,.42,1.85,bar)};
 const run=(a0,a1,c,along,skip)=>{for(let a=a0;a<a1-.01;a+=1){const b=Math.min(a1,a+1),m=(a+b)/2;if(skip&&skip(m))continue;if(along?inCut(m,c):inCut(c,m))continue;piece(a,b,c,along)}
  for(let a=a0;a<=a1+.01;a+=3){const m=Math.min(a,a1);if(skip&&skip(m))continue;if(along?inCut(m,c):inCut(c,m))continue;along?F.box(m-.07,m+.07,c-.07,c+.07,0,1.95,bar,det):F.box(c-.07,c+.07,m-.07,m+.07,0,1.95,bar,det)}};
 run(uL,uR,fv,true,m=>m>gate[0]&&m<gate[1]);run(fv,ve,uL,false);run(fv,ve,uR,false);
 /* banners de oferta presos na grade, virados para a rua */
 let k=0;for(const u of[W*.24,W*.76]){if(inCut(u,fv)||Math.abs(u-W/2)<2.4)continue;const p=F.p3(u,1.18,fv-.13);signPlane(ch.group,mktBannerMat(k++),p[0],p[1],p[2],2.4,.9,ry)}
 const v=Math.min(ve-1.6,fv+4.5);for(const[u,sd] of[[uL,-1],[uR,1]]){if(inCut(u,v))continue;const p=F.pt(u+sd*.13,v);signPlane(ch.group,mktBannerMat(k++),p[0],1.18,p[1],2.4,.9,Math.atan2(sd*U[0],sd*U[1]))}}

function burgBuild(){if(BURG.grp){scene.remove(BURG.grp);disposeGroup(BURG.grp)}if(!BURG.arrIn)BURG.arrIn=makeArrow();
 const X=SAFE.IN.x-220,Z=SAFE.IN.z-220,W=8.5,D=6,H=3.3,C=h=>COL(h);BURG.IN={x:X,z:Z,W,D,H};const g=new THREE.Group();BURG.grp=g;scene.add(g);g.visible=false;
 const MBS={plaster:new MB(),tile:new MB(),wood:new MB(),steel:new MB(),vinyl:new MB(),ceil:new MB(),plain:new MB()};let mb=MBS.plaster;const K=k=>{mb=MBS[k]};const B=(x0,y0,z0,x1,y1,z1,c,k)=>ibox(k?MBS[k]:mb,Math.min(x0,x1),y0,Math.min(z0,z1),Math.max(x0,x1),y1,Math.max(z0,z1),typeof c==='string'?C(c):c);
 const wall=C('#a8322a'),wall2=C('#8a2a24'),cream=C('#f2e6c8'),red=C('#d8202a'),wood=C('#7a4a2a'),steel=C('#b8bcc4'),dark=C('#2a2226'),seat=C('#9a1a22'),seatD=C('#6a1016');
 /* paredes: lambri xadrez embaixo, reboco vermelho em cima, faixa creme */
 mb.qb([X-W,0,Z-D],[X+W,0,Z-D],[X+W,H,Z-D],[X-W,H,Z-D],wall,[X,1,Z-D+9]);mb.qb([X-W,0,Z+D],[X+W,0,Z+D],[X+W,H,Z+D],[X-W,H,Z+D],wall,[X,1,Z+D-9]);
 mb.qb([X-W,0,Z-D],[X-W,0,Z+D],[X-W,H,Z+D],[X-W,H,Z-D],wall2,[X-W+9,1,Z]);mb.qb([X+W,0,Z-D],[X+W,0,Z+D],[X+W,H,Z+D],[X+W,H,Z-D],wall2,[X+W-9,1,Z]);
 MBS.ceil.qb([X-W,H,Z-D],[X+W,H,Z-D],[X+W,H,Z+D],[X-W,H,Z+D],C('#e8dcc0'),[X,H-9,Z]);K('tile');
 const sq=.3;for(let x=X-W,k=0;x<X+W-.01;x+=sq,k++)for(const z of [Z-D+.03,Z+D-.06])for(let r=0;r<3;r++)B(x,.1+r*sq,z,Math.min(X+W,x+sq),.1+(r+1)*sq,z+.03,(k+r)%2?cream:dark);
 for(let z=Z-D,k=0;z<Z+D-.01;z+=sq,k++)for(const x of [X-W+.03,X+W-.06])for(let r=0;r<3;r++)B(x,.1+r*sq,z,x+.03,.1+(r+1)*sq,Math.min(Z+D,z+sq),(k+r)%2?cream:dark);
 for(const z of [Z-D+.06,Z+D-.09])B(X-W,1.0,z,X+W,1.08,z+.03,cream);for(const x of [X-W+.06,X+W-.09])B(x,1.0,Z-D,x+.03,1.08,Z+D,cream);
 for(const z of [Z-D+.04,Z+D-.07])B(X-W,0,z,X+W,.1,z+.03,dark);
 /* forro de placas e luminárias redondas */K('steel');
 for(let x=X-W+1.2;x<X+W;x+=1.2)B(x-.015,H-.03,Z-D,x+.015,H,Z+D,'#c8bca0');for(let z=Z-D+1.2;z<Z+D;z+=1.2)B(X-W,H-.03,z-.015,X+W,H,z+.015,'#c8bca0');
 const L=[[X-6.6,Z-2.6],[X-6.6,Z+.4],[X-6.6,Z+3.4],[X-2.4,Z+.8],[X+1.6,Z+.8],[X-2,Z-3.6],[X+3,Z-3.6],[X+6.4,Z+2.6]];
 K('plain');for(const[lx,lz] of L){mb.geo(GEO.cyl,mtx(lx,H-.06,lz,.32,.06,.32),C('#e8e4dc'))}
 /* balcão (fundo): frente vermelha com xadrez, tampo inox, caixas, máquina de refri */
 const cz0=Z-D+2.2,cz1=Z-D+2.9,cx0=X-4.4,cx1=X+4.8;B(cx0,0,cz0,cx1,1.0,cz1,red);B(cx0-.05,1.0,cz0-.05,cx1+.05,1.08,cz1+.05,steel,'steel');
 for(let x=cx0,k=0;x<cx1-.01;x+=.25,k++){B(x,.1,cz1,Math.min(cx1,x+.25),.35,cz1+.02,k%2?cream:dark,'tile');B(x,.35,cz1,Math.min(cx1,x+.25),.6,cz1+.02,k%2?dark:cream,'tile')}
 for(const x of [X-2.4,X,X+2.4]){B(x-.25,1.08,cz0+.1,x+.25,1.36,cz0+.5,dark);B(x-.2,1.36,cz0+.15,x+.2,1.62,cz0+.2,'#3aff8a')} /* caixas registradoras */
 B(X+3.6,1.08,cz0+.05,X+4.6,1.95,cz0+.55,'#c8c8d0','steel');for(let k=0;k<4;k++)B(X+3.7+k*.23,1.3,cz0+.56,X+3.88+k*.23,1.62,cz0+.6,['#d8202a','#ffd21a','#2a8ad6','#3ab36a'][k]); /* refri */
 for(let k=0;k<5;k++)B(X-4.2+k*.32,1.08,cz0+.2,X-3.95+k*.32,1.2,cz0+.6,'#f2a43a'); /* bandejas com lanche esperando */
 /* cozinha atrás: chapa, fritadeira, coifa, estante */K('steel');
 B(X-4,0,Z-D+.3,X-1,.95,Z-D+1.1,steel);B(X-3.9,.95,Z-D+.35,X-1.1,.98,Z-D+1.05,'#1a1a1a');B(X-4.1,1.75,Z-D,X-.9,1.95,Z-D+1.2,steel);
 B(X-.6,0,Z-D+.3,X+1.2,1.0,Z-D+1.1,'#c8c8d0');B(X-.5,.85,Z-D+.4,X+.2,.98,Z-D+1.0,'#d8a020');B(X+.4,.85,Z-D+.4,X+1.1,.98,Z-D+1.0,'#d8a020');
 B(X+1.6,0,Z-D+.1,X+4.6,1.9,Z-D+.6,'#8a8e98');for(let r=0;r<3;r++)for(let k=0;k<7;k++)B(X+1.7+k*.42,.3+r*.6,Z-D+.15,X+2.0+k*.42,.6+r*.6,Z-D+.5,['#f2e6c8','#d8202a','#ffd21a'][(r+k)%3],'plain');
 /* cabines (lado esquerdo, embaixo das janelas) */
 const seats=[];K('vinyl');
 for(const bz of [Z-3,Z,Z+3]){B(X-W+.05,0,bz-.42,X-W+1.6,.72,bz+.42,wood,'wood');B(X-W+.05,.72,bz-.45,X-W+1.62,.77,bz+.45,C('#c89a6a'),'wood');
  for(const s of [-1,1]){const z0=bz+s*.62,z1=bz+s*1.18;B(X-W+.05,0,Math.min(z0,z1),X-W+1.75,.46,Math.max(z0,z1),seat);B(X-W+.05,.46,s>0?z1-.22:z1,X-W+1.75,1.25,s>0?z1:z1+.22,seatD);seats.push({x:X-W+.9,z:bz+s*.9,angle:s>0?Math.PI:0,booth:true})}
  B(X-W+.1,1.4,bz-1.18,X-W+.14,2.62,bz+1.18,dark,'plain')}
 /* mesas com cadeiras no meio */K('wood');
 for(const[tx,tz] of [[X-2.6,Z-.6],[X+1.2,Z-.6],[X-2.6,Z+2.8],[X+1.2,Z+2.8]]){B(tx-.55,.74,tz-.55,tx+.55,.79,tz+.55,C('#c89a6a'));MBS.steel.geo(GEO.cyl,mtx(tx,.37,tz,.06,.74,.06),dark);B(tx-.3,0,tz-.3,tx+.3,.03,tz+.3,dark,'steel');
  for(const[dx,dz,a] of [[0,-.95,0],[0,.95,Math.PI],[-.95,0,Math.PI/2],[.95,0,-Math.PI/2]]){const sx=tx+dx,sz=tz+dz;B(sx-.22,.44,sz-.22,sx+.22,.5,sz+.22,wood);for(const[ox,oz] of [[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]])B(sx+ox-.025,0,sz+oz-.025,sx+ox+.025,.44,sz+oz+.025,dark,'steel');
   const bx=dx?sx+Math.sign(dx)*.2:sx,bz=dz?sz+Math.sign(dz)*.2:sz;if(dx)B(bx-.03,.5,sz-.22,bx+.03,1.0,sz+.22,wood);else B(sx-.22,.5,bz-.03,sx+.22,1.0,bz+.03,wood);
   seats.push({x:sx,z:sz,angle:a,table:[tx,tz]})}}
 /* bandejas com lanche nas mesas de quem está comendo (sorteio fixo) */
 K('plain');let sd=97;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
 const used=seats.filter(()=>rnd()<.38).slice(0,6);if(used.length<3)used.push(...seats.slice(0,3-used.length));
 for(const s of used){const tx=s.booth?X-W+.9:s.x+(s.table[0]-s.x)*.45,tz=s.booth?s.z+(s.z<Z-3||(s.z>Z-1&&s.z<Z)||(s.z>Z+2&&s.z<Z+3)?.45:-.45):s.z+(s.table[1]-s.z)*.45,y=s.booth?.77:.79;
  B(tx-.2,y,tz-.14,tx+.2,y+.02,tz+.14,'#d8202a');mb.geo(GEO.cyl,mtx(tx-.06,y+.07,tz,.08,.1,.08),C('#f2a43a'));B(tx+.07,y+.02,tz-.06,tx+.15,y+.14,tz+.04,'#ffd21a');mb.geo(GEO.cyl,mtx(tx+.13,y+.1,tz+.09,.035,.18,.035),C('#e8e8e8'))}
 BURG.seats=used;
 /* lado direito: lixeiras, totem de autoatendimento, cartazes */
 B(X+W-.7,0,Z+.2,X+W-.1,1.05,Z+.8,'#3a7a3a');B(X+W-.7,0,Z+.9,X+W-.1,1.05,Z+1.5,'#3a3a44');B(X+W-.72,1.05,Z+.18,X+W-.08,1.1,Z+1.52,dark);
 B(X+W-.55,0,Z-1.6,X+W-.15,1.5,Z-1.1,dark);B(X+W-.6,1.0,Z-1.55,X+W-.56,1.45,Z-1.15,'#ff4a4a');
 /* vitrine da frente (luz da rua) e porta */
 B(X-W+.5,.86,Z+D-.15,X-1.2,2.54,Z+D-.11,dark);B(X+1.2,.86,Z+D-.15,X+W-.5,2.54,Z+D-.11,dark);B(X-1,0,Z+D-.15,X+1,2.3,Z+D-.11,C('#c8e0e8'));B(X-1.1,2.3,Z+D-.17,X+1.1,2.42,Z+D-.11,dark);for(const s of [-1,1])B(X+s*1.04-.06,0,Z+D-.17,X+s*1.04+.06,2.3,Z+D-.09,dark);B(X-.03,0,Z+D-.18,X+.03,2.3,Z+D-.15,dark);
 B(X-1.3,.004,Z+D-1.6,X+1.3,.02,Z+D-.12,dark);
 /* v1 r195: PBR — um material por desenho (mesmo programa burgPbr1), cada um com o seu reflexo no piso */
 const RL={x0:X-W,z0:Z-D,x1:X+W,z1:Z+D,H,lights:L.map(([x,z])=>[x,H-.1,z]),warm:'#ffcf8a',amb:.46,pow:1.0,rad:4.4,grime:.25},RM={...RL,y0:-H,lights:L.map(([x,z])=>[x,-(H-.1),z]),amb:.34,pow:.8},O=[X-W,.1,Z-D];
 BURG.mats=[];for(const k in MBS){const m=MBS[k].mesh(burgPbrMat(RL,k,O),false,false);if(!m)continue;g.add(m);const mm=burgPbrMat(RM,k,O);const mir=new THREE.Mesh(m.geometry,mm);mir.scale.y=-1;mir.position.y=-.002;g.add(mir);BURG.mats.push(m.material,mm)}
 {const fm=new MB();fm.quad([X-W,0,Z+D],[X+W,0,Z+D],[X+W,0,Z-D],[X-W,0,Z-D],0,1,0,[0,0,W/2,D/2],C('#ffffff'));const fl=burgPbrMat(RL,'floor',[X-W,0,Z-D],burgFloorTex());
  const f=fm.mesh(fl,false,false);f.renderOrder=2;g.add(f);BURG.floor=f}
 /* luminárias acesas (discos) e placas pintadas */
 const sgs=new THREE.Group();g.add(sgs);
 for(const[lx,lz] of L){const l=new THREE.Mesh(new THREE.CircleGeometry(.26,16),new THREE.MeshBasicMaterial({color:0xfff2d0}));l.rotation.x=Math.PI/2;l.position.set(lx,H-.095,lz);sgs.add(l)}
 const sg=(cnv,w,h,x,y,z,ry)=>{const t=new THREE.CanvasTexture(cnv);const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));o.position.set(x,y,z);o.rotation.y=ry||0;sgs.add(o);return o};
 /* janelas (vidro jateado claro: luz da rua) */
 {const wt=new THREE.CanvasTexture(burgWinCanvas());const wm=new THREE.MeshBasicMaterial({map:wt,color:0xffffff});BURG.winMat=wm;const pl=(w,h,x,y,z,r)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),wm);o.position.set(x,y,z);o.rotation.y=r;sgs.add(o)};
  for(const bz of [Z-3,Z,Z+3])pl(2.2,1.1,X-W+.18,2.01,bz,Math.PI/2);pl(X-1.3-(X-W+.6),1.5,(X-W+.6+X-1.3)/2,1.7,Z+D-.2,Math.PI);pl(X+W-.6-(X+1.3),1.5,(X+1.3+X+W-.6)/2,1.7,Z+D-.2,Math.PI)}
 /* 3 painéis de cardápio acima da cozinha */
 sg(burgBoardCombos(),1.98,1.3,X-2.3,2.6,Z-D+.03,0);sg(burgBoardPromo(),1.98,1.3,X,2.6,Z-D+.03,0);sg(burgBoardSides(),1.98,1.3,X+2.3,2.6,Z-D+.03,0);
 {const c=burgSignCanvas(512,110,false);const o=sg(c,3.2,.7,X,.62,cz1+.03,0);o.material.transparent=true;o.material.alphaTest=.4} /* logo na frente do balcão */
 {const c=cv(256,160),q=c.getContext('2d');q.fillStyle='#ffd21a';q.fillRect(0,0,256,160);q.fillStyle='#d8202a';q.textAlign='center';fitFill(q,translatePlain('PEÇA PELO iF0de'),128,60,236,26,'Silkscreen,monospace');q.fillStyle='#1a1010';fitFill(q,translatePlain('ENTREGA RÁPIDA'),128,110,236,20,'Silkscreen,monospace');sg(c,1.3,.8,X+W-.03,1.9,Z+2.8,-Math.PI/2)}
 {const c=cv(256,160),q=c.getContext('2d');q.fillStyle='#2a0c0c';q.fillRect(0,0,256,160);burgLogo(q,128,70,52,false);q.fillStyle='#ffd21a';q.textAlign='center';fitFill(q,translatePlain('GORDURA DE RESPEITO'),128,140,236,18,'Silkscreen,monospace');sg(c,1.3,.8,X+W-.03,1.9,Z-3,-Math.PI/2)}
 const sgm=sgs.clone();sgm.scale.y=-1;sgm.position.y=-.002;g.add(sgm); /* placas e luminárias no reflexo */
 /* colisões */
 const col=(x0,z0,x1,z1,k)=>addCol(x0,z0,x1,z1,k||'rock');
 col(X-W-.5,Z-D-.5,X+W+.5,Z-D);col(X-W-.5,Z+D,X+W+.5,Z+D+.5);col(X-W-.5,Z-D,X-W,Z+D);col(X+W,Z-D,X+W+.5,Z+D);
 col(cx0,Z-D,cx1,cz1+.05);col(cx1,Z-D,X+W,Z-D+1.2);col(X-W,Z-D,cx0,Z-D+1.2);
 for(const bz of [Z-3,Z,Z+3])col(X-W,bz-1.2,X-W+1.75,bz+1.2);
 for(const[tx,tz] of [[X-2.6,Z-.6],[X+1.2,Z-.6],[X-2.6,Z+2.8],[X+1.2,Z+2.8]])col(tx-.6,tz-.6,tx+.6,tz+.6,'pole');
 col(X+W-.75,Z+.15,X+W,Z+1.55);col(X+W-.6,Z-1.65,X+W,Z-1.05);
 BURG.counter={x:X+.2,z:cz1+.7};BURG.exitAt={x:X,z:Z+D-.9};BURG.staffAt=[{x:X-2.4,z:cz0-.55},{x:X+2.4,z:cz0-.55},{x:X-2.6,z:Z-D+1.7}];BURG.arrIn.visible=false}
function burgEnsure(){if(!BURG.grp||!BURG.grp.parent||BURG.city!==city){BURG.city=city;burgBuild()}}
function burgEnter(){if(POL.wanted){toast('NÃO DÁ PRA ENTRAR PROCURADO');BURG.lock=1.5;return}burgEnsure();const b=city.burg,I=BURG.IN;fadeFlash();
 doorEnter('burger','burg:'+b.ri,b.out,b.nrm);PL.inside='burger';BURG.grp.visible=true;if(BURG.winMat){const n=(typeof DN!=='undefined'&&DN.nightF)||0;BURG.winMat.color.setRGB(1-.8*n,1-.78*n,1-.68*n)} /* vidro segue a hora */PL.x=I.x;PL.z=I.z+I.D-1.8;PL.vx=PL.vz=0;PL.face=[0,-1];PL.yaw=0;BURG.lock=1;
 if(camMode==='fps')chasePos.set(PL.x,2.4,PL.z+3);camT.x=PL.x;camT.z=PL.z;
 BURG.peds=[];for(let i=0;i<BURG.staffAt.length;i++){const a=BURG.staffAt[i],q=spawnPed(null,{x:a.x,z:a.z,vx:0,vz:0,pal:BURG_STAFF_PAL});if(!q)continue;q.state='clerk';q.fixed=true;q.at={x:a.x,z:a.z};q.hp=3;q.mx=0;q.mz=1;q.burgStaff=true;BURG.peds.push(q)}
 for(const s of BURG.seats){const p=spawnLying(s.x,s.z);if(!p)continue;p.state='patio';p.fixed=true;p.rot=0;p.patioSpot={x:s.x,z:s.z,angle:s.angle,kind:'sit'};p.mx=Math.sin(s.angle);p.mz=Math.cos(s.angle);p.gy=0;p.sp.visible=true;p.sh.visible=false;p.burgGuest=true;try{placeSprite(p)}catch(e){}BURG.peds.push(p)}
 if(BURG.peds[0])setTimeout(()=>{if(PL.inside==='burger'&&BURG.peds[0])say(BURG.peds[0],translatePlain('Bem-vindo ao Burgão!'))},700)}
function burgExit(){const b=city.burg;fadeFlash();PL.inside=false;doorExit({x:b.out.x,z:b.out.z,nx:b.nrm[0],nz:b.nrm[1]});BURG.lock=1.2;camT.x=PL.x;camT.z=PL.z;
 for(const q of BURG.peds)if(peds.includes(q)){if(q.patioSpot)q.patioSpot=null;removePed(q)}BURG.peds=[];if(BURG.grp)BURG.grp.visible=false;if(BURG.arrIn)BURG.arrIn.visible=false}
function burgBuy(src){if(BURG.buyCd>0)return true;BURG.buyCd=.9;if(PL.hp>=100){toast('VOCÊ JÁ ESTÁ SATISFEITO');return true}
 if((PL.money||0)<BURG_PRICE){toast('DINHEIRO INSUFICIENTE · O COMBO CUSTA $'+BURG_PRICE);clang(.1);return true}
 money(-BURG_PRICE);const g0=PL.hp;PL.hp=Math.min(100,PL.hp+BURG_HP);toast('COMBO BURGÃO · +'+Math.round(PL.hp-g0)+' VIDA · −$'+BURG_PRICE);clang(.25);
 if(src==='counter'){const q=BURG.peds.find(p=>p.burgStaff&&peds.includes(p)&&p.state==='clerk');if(q)say(q,SAY.thanks)}return true}
/* E / □ / clique (ctxAct, js/06): balcão a pé ou janela do drive-thru de carro */
function burgAct(n){if(!CTX.burg)return false;if(n!==1)return CTX.burg==='drive'; /* outros botões do carro não fazem nada na janela */
 return burgBuy(CTX.burg)}
function burgHide(){if(BURG.arrOut)BURG.arrOut.visible=false;BURG.hint='';CTX.burg=null}
/* tique na rua (v67Tick, depois do posto: o CTX.car do drive-thru usa o mesmo caminho de entrada do abastecer) */
function burgTick(dt){BURG.lock=Math.max(0,BURG.lock-dt);BURG.buyCd=Math.max(0,BURG.buyCd-dt);BURG.hint='';CTX.burg=null;
 if(!played||!burgOK()||PL.inside){if(BURG.arrOut)BURG.arrOut.visible=false;return}const b=city.burg,pc=PL.car||PL;
 if(!BURG.arrOut)BURG.arrOut=makeArrow();const d=Math.hypot(pc.x-b.door.x,pc.z-b.door.z),show=!PL.car&&d<140;BURG.arrOut.visible=show;if(show){BURG.arrOut.position.set(b.door.x,1.5+Math.sin(simT*3)*.18,b.door.z);BURG.arrOut.rotation.y=simT*1.8}
 burgBikeTick(dt);
 if(PL.dead)return;
 if(!PL.car){if(BURG.lock<=0&&d<1.1)burgEnter();return}
 const c=PL.car;if(c.t.boat||PL.heli||d>60)return;const dw=Math.hypot(c.x-b.win.x,c.z-b.win.z),sp=Math.hypot(c.vx,c.vz);
 if(dw<3.4&&sp<1.6){CTX.car=true;CTX.burg='drive';const k=PAD.on?'□':'E';BURG.hint='<kbd>'+k+'</kbd>COMBO BURGÃO $'+BURG_PRICE+' · +'+BURG_HP+' VIDA'}
 else if(dw<14)BURG.hint='DRIVE-THRU · PARE NA JANELA'}
/* scooter de entrega: aviso ao montar (o baú amarelo e o piloto de vermelho são da própria scooter de pizza, js/17) */
function burgBikeTick(dt){const c=PL.car;if(c&&c.food&&!MIS.type){if(BURG.bikeMsg!==c){BURG.bikeMsg=c;toast('iF0de · ENTREGAS<br><small style="font-size:11px;color:#fff">'+(PAD.on?'▶ no direcional':'T')+' começa</small>')}}else if(!c)BURG.bikeMsg=null}
/* salão: balcão, saída e atendentes olhando para o jogador */
function burgRoomTick(dt){BURG.lock=Math.max(0,BURG.lock-dt);BURG.buyCd=Math.max(0,BURG.buyCd-dt);CTX.burg=null;BURG.hint='';
 if(PL.inside!=='burger'||!BURG.IN)return;const a=BURG.arrIn;if(a){a.visible=true;a.position.set(BURG.exitAt.x,1.5+Math.sin(simT*3)*.18,BURG.exitAt.z);a.rotation.y=simT*1.8}
 if(BURG.lock<=0&&!PL.dead&&Math.hypot(PL.x-BURG.exitAt.x,PL.z-BURG.exitAt.z)<.8){burgExit();return}
 const I=BURG.IN;PL.x=clamp(PL.x,I.x-I.W+.3,I.x+I.W-.3);PL.z=clamp(PL.z,I.z-I.D+.3,I.z+I.D-.3);
 for(const q of BURG.peds)if(q.burgStaff&&peds.includes(q)&&q.state==='clerk'){q.mx=PL.x-q.x;q.mz=PL.z-q.z}
 if(!PL.dead&&Math.hypot(PL.x-BURG.counter.x,PL.z-BURG.counter.z)<1.9&&BURG.peds.some(q=>q.burgStaff&&peds.includes(q)&&q.state==='clerk')){CTX.burg='counter';BURG.hint='<kbd>E</kbd><kbd>F</kbd><kbd>→</kbd>COMBO BURGÃO $'+BURG_PRICE+' · +'+BURG_HP+' VIDA'}}
/* ---------- ENTREGAS iF0de (MIS.type 'food', ligado no misStart/misUpdate do js/30) ----------
   Cada rodada leva 3 pedidos na caixa; entrega = parar a moto perto do cliente (na calçada da casa). Pagamento = taxa pela
   distância + gorjeta pela pressa, menos a "taxa do app". Acabou a caixa: volte à janela do BURGÃO buscar mais (bônus). */
const FOOD_NAMES=['Seu Jorge','Dona Cida','Tonhão','Marquinhos','Bia','Kleber','Dona Neide','Rafa','Jéssica','Seu Lúcio','Duda','Paulinho'];
function foodDoors(){const out=[];if(!city.doors)return out;for(const L of city.doors.values())for(const d of L)if(d.house&&Number.isFinite(d.ox))out.push(d);return out}
function foodStart(c){MIS.type='food';MIS.food=c;MIS.earned=0;MIS.done=0;MIS.bag=3;MIS.round=0;toast('iF0de · VOCÊ ESTÁ ONLINE<br><small style="font-size:11px;color:#fff">3 pedidos na caixa · siga o GPS</small>');foodNext()}
function foodNext(){const c=MIS.food;if(MIS.type!=='food'||!c)return;
 if(MIS.bag<=0){const b=city.burg;if(!b){misEnd('SEM LANCHONETE');return}MIS.stage='back';MIS.dest={x:b.pick.x,z:b.pick.z};MIS.t=Math.round(40+Math.hypot(b.pick.x-c.x,b.pick.z-c.z)/7);misGPS(MIS.dest.x,MIS.dest.z);toast('CAIXA VAZIA<br><small style="font-size:11px;color:#fff">volte à janela do BURGÃO buscar mais pedidos</small>');return}
 const L=foodDoors().filter(d=>{const k=Math.hypot(d.ox-c.x,d.oz-c.z);return k>110&&k<520&&!inWater(d.ox,d.oz)});let d=L.length?L[Math.floor(Math.random()*L.length)]:null;
 let x,z;if(d){x=d.ox;z=d.oz}else{const sp=sidewalkPoint(110,420);if(!sp){misEnd('SEM PEDIDOS POR PERTO');return}x=sp.x;z=sp.z}
 const dist=Math.hypot(x-c.x,z-c.z);MIS.dest={x,z,dist,name:FOOD_NAMES[Math.floor(Math.random()*FOOD_NAMES.length)]};MIS.fare={p:null,x,z};MIS.stage='deliver';MIS.t=Math.round(22+dist/7.5);misGPS(x,z);
 toast('NOVO PEDIDO · '+MIS.dest.name+'<br><small style="font-size:11px;color:#fff">'+Math.round(dist)+' m · 📦 '+MIS.bag+'/3</small>')}
function foodUpdate(dt){const c=MIS.food,f=MIS.fare;MIS.t-=dt;if(NAV.misMarker&&!NAV.marker&&MIS.dest)misGPS(MIS.dest.x,MIS.dest.z);
 if(MIS.stage==='deliver'&&f){const d=Math.hypot(c.x-f.x,c.z-f.z);
  if(!f.p&&d<70){const q=spawnPed(null,{x:f.x,z:f.z,vx:0,vz:0});if(q){q.state='clerk';q.fixed=true;q.at={x:f.x,z:f.z};q.mx=c.x-f.x;q.mz=c.z-f.z;f.p=q}}
  if(f.p&&peds.includes(f.p)){f.p.mx=c.x-f.p.x;f.p.mz=c.z-f.p.z}
  if(d<9&&Math.abs(c.fwd)<2.5){const late=MIS.t<=0,base=Math.round(12+MIS.dest.dist/14),tip=late?0:Math.round(Math.min(14,MIS.t/3)),gross=late?Math.round(base*.4):base+tip,fee=Math.round(gross*.3),pay=CHEAT.used?0:gross-fee;
   const stars=late?1:MIS.t>20?5:MIS.t>8?4:3;MIS.bag--;MIS.done++;
   if(f.p&&peds.includes(f.p)){say(f.p,late?'Chegou frio, hein…':'Valeu!',2.2);const q=f.p;setTimeout(()=>{if(peds.includes(q))removePed(q)},4500)}
   if(pay){MIS.earned+=pay;money(pay,'PEDIDO ENTREGUE · +$'+pay+'<br><small style="font-size:11px;color:#fff">'+'★'.repeat(stars)+'☆'.repeat(5-stars)+' · o iF0de ficou com $'+fee+'</small>')}
   else toast('PEDIDO ENTREGUE · SEM PAGAMENTO<br><small>Cheat usado nesta partida</small>');clang(.2);
   MIS.fare=null;MIS.dest=null;NAV.marker=null;NAV.route=null;if(NAV.beam)NAV.beam.visible=false;MIS.stage='wait';setTimeout(()=>{if(MIS.type==='food')foodNext()},1800)}}
 else if(MIS.stage==='back'&&MIS.dest){const d=Math.hypot(c.x-MIS.dest.x,c.z-MIS.dest.z);
  if(d<6&&Math.abs(c.fwd)<2){MIS.round++;const bonus=CHEAT.used?0:20+MIS.round*5;if(bonus){MIS.earned+=bonus;money(bonus,'CAIXA REABASTECIDA · BÔNUS +$'+bonus)}else toast('CAIXA REABASTECIDA');MIS.bag=3;
   MIS.dest=null;NAV.marker=null;NAV.route=null;if(NAV.beam)NAV.beam.visible=false;MIS.stage='wait';setTimeout(()=>{if(MIS.type==='food')foodNext()},1500)}}}
function foodHud(c,mm){const s=MIS.stage==='deliver'&&MIS.dest?('entregue para '+MIS.dest.name+' · '+Math.round(Math.hypot(c.x-MIS.dest.x,c.z-MIS.dest.z))+' m · '+(MIS.t>0?mm(MIS.t):'ATRASADO')):MIS.stage==='back'?'volte ao BURGÃO · '+(MIS.dest?Math.round(Math.hypot(c.x-MIS.dest.x,c.z-MIS.dest.z))+' m':''):'procurando pedido…';
 const en=S.lang==='en';return '<b>iF0de</b> · '+s+(en?' · bag ':' · caixa ')+MIS.bag+'/3 · '+(en?'delivered ':'entregues ')+MIS.done+' · '+(en?'earned $':'ganho $')+MIS.earned+(en?' · T quits':' · T encerra')}
