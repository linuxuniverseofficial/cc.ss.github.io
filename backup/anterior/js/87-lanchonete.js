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
function burgMenuCanvas(w,h){const c=cv(w,h),g=c.getContext('2d');g.fillStyle='#2a0c0c';g.fillRect(0,0,w,h);
 for(let i=0;i<w;i+=16){g.fillStyle=(i/16)%2?'#ffffff':'#d8202a';g.fillRect(i,0,16,10);g.fillRect(i,h-10,16,10)}
 burgLogo(g,h*.3,h*.42,h*.2,false);g.fillStyle='#ffd21a';g.textAlign='left';g.textBaseline='middle';
 fitFill(g,translatePlain('COMBO BURGÃO'),h*.56,h*.28,w-h*.6,Math.floor(h*.14),'Silkscreen,monospace');
 g.fillStyle='#ffffff';fitFill(g,translatePlain('$'+BURG_PRICE+' · +'+BURG_HP+' VIDA'),h*.56,h*.5,w-h*.6,Math.floor(h*.12),'Silkscreen,monospace');
 g.fillStyle='#ff8a8a';fitFill(g,translatePlain('GORDURA DE RESPEITO'),h*.56,h*.7,w-h*.6,Math.floor(h*.09),'Silkscreen,monospace');return c}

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
   lot.access={cut:c,width:u1-u0,face:F.f,x:p[0],z:p[1],a:Math.atan2(-F.nrm[1],-F.nrm[0])};parkingGroundAdd(...c)}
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
 F.box(ku-2.4,ku+2.4,kv+1.6,kv+2.4,.0,2.5,pink,det,'rock');F.box(ku-2.6,ku+2.6,kv+1.2,kv+2.5,2.5,2.65,cream,det);F.box(ku-2.2,ku+2.2,kv+1.55,kv+1.6,1.0,2.0,lit,night?neonDN:hwin);
 {const p=F.p3(ku,2.95,kv+1.15);if(!BURG.ifMat||BURG.ifL!==S.lang){BURG.ifL=S.lang;const c=cv(384,48),g=c.getContext('2d');g.fillStyle='#e8143c';g.fillRect(0,0,384,48);g.fillStyle='#fff';g.textBaseline='middle';g.font='900 34px Arial Black,Arial,sans-serif';g.fillText('iF0de',14,25);const w=g.measureText('iF0de').width;g.font='700 17px Silkscreen,monospace';g.fillText(translatePlain('ENTREGADORES'),w+28,26);BURG.ifMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)});BURG.ifMat.userData.cached=true}signPlane(ch.group,BURG.ifMat,p[0],p[1],p[2],4.6,.55,ry)}
 for(let k=0;k<3;k++){const u=ku-1.9+k*1.05;F.box(u,u+.8,kv+1.0,kv+1.55,0,.75,C(['#e8143c','#ffd21a','#e8143c'][k]),det)} /* mochilas térmicas empilhadas */
 {const p=F.pt(ku,kv-1),a=Math.atan2(-F.nrm[1],-F.nrm[0]),id='bgk'+ri;
  city.burgBike={x:p[0],z:p[1],a,id};
  if(!city.taken.has(id)){const c=makeVehicle('scooter',p[0],p[1],a,'#d8282a');if(c){c.cargo='#f2c21a';c.pizza=true;try{c.rpal=PIZZA_PAL()}catch(e){}c.hand=true;c.sleep=true;c.spotId=id;c.food=true;ch.cars.push(c)}}}
 /* lixeira e caçamba na quina de trás */
 {const u=bkU1+1.2,v=D-2;F.box(u,u+2.2,v-.9,v+.6,0,1.25,C(night?'#3a5a4a':'#2e6a3e'),det,'rock');F.box(u-.05,u+2.25,v-.95,v+.65,1.25,1.35,dark,det)}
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
function burgBuild(){if(BURG.grp){scene.remove(BURG.grp);disposeGroup(BURG.grp)}if(!BURG.arrIn)BURG.arrIn=makeArrow();
 const X=SAFE.IN.x-220,Z=SAFE.IN.z-220,W=8.5,D=6,H=3.3,C=h=>COL(h);BURG.IN={x:X,z:Z,W,D,H};const g=new THREE.Group();BURG.grp=g;scene.add(g);g.visible=false;
 const mb=new MB();const B=(x0,y0,z0,x1,y1,z1,c)=>ibox(mb,Math.min(x0,x1),y0,Math.min(z0,z1),Math.max(x0,x1),y1,Math.max(z0,z1),typeof c==='string'?C(c):c);
 const wall=C('#a8322a'),wall2=C('#8a2a24'),cream=C('#f2e6c8'),red=C('#d8202a'),wood=C('#7a4a2a'),steel=C('#b8bcc4'),dark=C('#2a2226'),seat=C('#9a1a22'),seatD=C('#6a1016');
 /* paredes: lambri xadrez embaixo, reboco vermelho em cima, faixa creme */
 mb.qa([X-W,0,Z-D],[X+W,0,Z-D],[X+W,H,Z-D],[X-W,H,Z-D],wall,[X,1,Z-D+9]);mb.qa([X-W,0,Z+D],[X+W,0,Z+D],[X+W,H,Z+D],[X-W,H,Z+D],wall,[X,1,Z+D-9]);
 mb.qa([X-W,0,Z-D],[X-W,0,Z+D],[X-W,H,Z+D],[X-W,H,Z-D],wall2,[X-W+9,1,Z]);mb.qa([X+W,0,Z-D],[X+W,0,Z+D],[X+W,H,Z+D],[X+W,H,Z-D],wall2,[X+W-9,1,Z]);
 mb.qa([X-W,H,Z-D],[X+W,H,Z-D],[X+W,H,Z+D],[X-W,H,Z+D],C('#e8dcc0'),[X,H-9,Z]);
 const sq=.3;for(let x=X-W,k=0;x<X+W-.01;x+=sq,k++)for(const z of [Z-D+.03,Z+D-.06])for(let r=0;r<3;r++)B(x,.1+r*sq,z,Math.min(X+W,x+sq),.1+(r+1)*sq,z+.03,(k+r)%2?cream:dark);
 for(let z=Z-D,k=0;z<Z+D-.01;z+=sq,k++)for(const x of [X-W+.03,X+W-.06])for(let r=0;r<3;r++)B(x,.1+r*sq,z,x+.03,.1+(r+1)*sq,Math.min(Z+D,z+sq),(k+r)%2?cream:dark);
 for(const z of [Z-D+.06,Z+D-.09])B(X-W,1.0,z,X+W,1.08,z+.03,cream);for(const x of [X-W+.06,X+W-.09])B(x,1.0,Z-D,x+.03,1.08,Z+D,cream);
 for(const z of [Z-D+.04,Z+D-.07])B(X-W,0,z,X+W,.1,z+.03,dark);
 /* forro de placas e luminárias redondas */
 for(let x=X-W+1.2;x<X+W;x+=1.2)B(x-.015,H-.03,Z-D,x+.015,H,Z+D,'#c8bca0');for(let z=Z-D+1.2;z<Z+D;z+=1.2)B(X-W,H-.03,z-.015,X+W,H,z+.015,'#c8bca0');
 const L=[[X-6.6,Z-2.6],[X-6.6,Z+.4],[X-6.6,Z+3.4],[X-2.4,Z+.8],[X+1.6,Z+.8],[X-2,Z-3.6],[X+3,Z-3.6],[X+6.4,Z+2.6]];
 for(const[lx,lz] of L){mb.geo(GEO.cyl,mtx(lx,H-.06,lz,.32,.06,.32),C('#e8e4dc'))}
 /* balcão (fundo): frente vermelha com xadrez, tampo inox, caixas, máquina de refri */
 const cz0=Z-D+2.2,cz1=Z-D+2.9,cx0=X-4.4,cx1=X+4.8;B(cx0,0,cz0,cx1,1.0,cz1,red);B(cx0-.05,1.0,cz0-.05,cx1+.05,1.08,cz1+.05,steel);
 for(let x=cx0,k=0;x<cx1-.01;x+=.25,k++){B(x,.1,cz1,Math.min(cx1,x+.25),.35,cz1+.02,k%2?cream:dark);B(x,.35,cz1,Math.min(cx1,x+.25),.6,cz1+.02,k%2?dark:cream)}
 for(const x of [X-2.4,X,X+2.4]){B(x-.25,1.08,cz0+.1,x+.25,1.36,cz0+.5,dark);B(x-.2,1.36,cz0+.15,x+.2,1.62,cz0+.2,'#3aff8a')} /* caixas registradoras */
 B(X+3.6,1.08,cz0+.05,X+4.6,1.95,cz0+.55,'#c8c8d0');for(let k=0;k<4;k++)B(X+3.7+k*.23,1.3,cz0+.56,X+3.88+k*.23,1.62,cz0+.6,['#d8202a','#ffd21a','#2a8ad6','#3ab36a'][k]); /* refri */
 for(let k=0;k<5;k++)B(X-4.2+k*.32,1.08,cz0+.2,X-3.95+k*.32,1.2,cz0+.6,'#f2a43a'); /* bandejas com lanche esperando */
 /* cozinha atrás: chapa, fritadeira, coifa, estante */
 B(X-4,0,Z-D+.3,X-1,.95,Z-D+1.1,steel);B(X-3.9,.95,Z-D+.35,X-1.1,.98,Z-D+1.05,'#1a1a1a');B(X-4.1,1.95,Z-D,X-.9,2.15,Z-D+1.2,steel);
 B(X-.6,0,Z-D+.3,X+1.2,1.0,Z-D+1.1,'#c8c8d0');B(X-.5,.85,Z-D+.4,X+.2,.98,Z-D+1.0,'#d8a020');B(X+.4,.85,Z-D+.4,X+1.1,.98,Z-D+1.0,'#d8a020');
 B(X+1.6,0,Z-D+.1,X+4.6,2.0,Z-D+.6,'#8a8e98');for(let r=0;r<3;r++)for(let k=0;k<7;k++)B(X+1.7+k*.42,.3+r*.6,Z-D+.15,X+2.0+k*.42,.6+r*.6,Z-D+.5,['#f2e6c8','#d8202a','#ffd21a'][(r+k)%3]);
 /* cabines (lado esquerdo, embaixo das janelas) */
 const seats=[];
 for(const bz of [Z-3,Z,Z+3]){B(X-W+.05,0,bz-.42,X-W+1.6,.72,bz+.42,wood);B(X-W+.05,.72,bz-.45,X-W+1.62,.77,bz+.45,C('#c89a6a'));
  for(const s of [-1,1]){const z0=bz+s*.62,z1=bz+s*1.18;B(X-W+.05,0,Math.min(z0,z1),X-W+1.75,.46,Math.max(z0,z1),seat);B(X-W+.05,.46,s>0?z1-.22:z1,X-W+1.75,1.25,s>0?z1:z1+.22,seatD);seats.push({x:X-W+.9,z:bz+s*.9,angle:s>0?Math.PI:0,booth:true})}
  B(X-W+.02,1.4,bz-1.18,X-W+.08,2.62,bz+1.18,dark)}
 /* mesas com cadeiras no meio */
 for(const[tx,tz] of [[X-2.6,Z-.6],[X+1.2,Z-.6],[X-2.6,Z+2.8],[X+1.2,Z+2.8]]){B(tx-.55,.74,tz-.55,tx+.55,.79,tz+.55,C('#c89a6a'));mb.geo(GEO.cyl,mtx(tx,.37,tz,.06,.74,.06),dark);B(tx-.3,0,tz-.3,tx+.3,.03,tz+.3,dark);
  for(const[dx,dz,a] of [[0,-.95,0],[0,.95,Math.PI],[-.95,0,Math.PI/2],[.95,0,-Math.PI/2]]){const sx=tx+dx,sz=tz+dz;B(sx-.22,.44,sz-.22,sx+.22,.5,sz+.22,wood);for(const[ox,oz] of [[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]])B(sx+ox-.025,0,sz+oz-.025,sx+ox+.025,.44,sz+oz+.025,dark);
   const bx=dx?sx+Math.sign(dx)*.2:sx,bz=dz?sz+Math.sign(dz)*.2:sz;if(dx)B(bx-.03,.5,sz-.22,bx+.03,1.0,sz+.22,wood);else B(sx-.22,.5,bz-.03,sx+.22,1.0,bz+.03,wood);
   seats.push({x:sx,z:sz,angle:a,table:[tx,tz]})}}
 /* bandejas com lanche nas mesas de quem está comendo (sorteio fixo) */
 let sd=97;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
 const used=seats.filter(()=>rnd()<.38).slice(0,6);if(used.length<3)used.push(...seats.slice(0,3-used.length));
 for(const s of used){const tx=s.booth?X-W+.9:s.x+(s.table[0]-s.x)*.45,tz=s.booth?s.z+(s.z<Z-3||(s.z>Z-1&&s.z<Z)||(s.z>Z+2&&s.z<Z+3)?.45:-.45):s.z+(s.table[1]-s.z)*.45,y=s.booth?.77:.79;
  B(tx-.2,y,tz-.14,tx+.2,y+.02,tz+.14,'#d8202a');mb.geo(GEO.cyl,mtx(tx-.06,y+.07,tz,.08,.1,.08),C('#f2a43a'));B(tx+.07,y+.02,tz-.06,tx+.15,y+.14,tz+.04,'#ffd21a');mb.geo(GEO.cyl,mtx(tx+.13,y+.1,tz+.09,.035,.18,.035),C('#e8e8e8'))}
 BURG.seats=used;
 /* lado direito: lixeiras, totem de autoatendimento, cartazes */
 B(X+W-.7,0,Z+.2,X+W-.1,1.05,Z+.8,'#3a7a3a');B(X+W-.7,0,Z+.9,X+W-.1,1.05,Z+1.5,'#3a3a44');B(X+W-.72,1.05,Z+.18,X+W-.08,1.1,Z+1.52,dark);
 B(X+W-.55,0,Z-1.6,X+W-.15,1.5,Z-1.1,dark);B(X+W-.6,1.0,Z-1.55,X+W-.56,1.45,Z-1.15,'#ff4a4a');
 /* vitrine da frente (luz da rua) e porta */
 B(X-W+.5,.86,Z+D-.05,X-1.2,2.54,Z+D-.02,dark);B(X+1.2,.86,Z+D-.05,X+W-.5,2.54,Z+D-.02,dark);B(X-1,0,Z+D-.06,X+1,2.3,Z+D-.02,C('#c8e0e8'));B(X-1.05,2.3,Z+D-.08,X+1.05,2.4,Z+D,dark);
 B(X-1.3,.004,Z+D-1.6,X+1.3,.02,Z+D-.12,dark);
 const lit=roomLitMat({x0:X-W,z0:Z-D,x1:X+W,z1:Z+D,H,lights:L.map(([x,z])=>[x,H-.1,z]),warm:'#ffcf8a',amb:.46,pow:1.0,rad:4.4,grime:.25});
 const m=mb.mesh(lit,false,false);g.add(m);
 /* piso espelhado: o mesmo salão de ponta-cabeça embaixo do piso semitransparente (mesmo programa, luzes espelhadas) */
 const litM=roomLitMat({x0:X-W,z0:Z-D,x1:X+W,z1:Z+D,y0:-H,H,lights:L.map(([x,z])=>[x,-(H-.1),z]),warm:'#ffcf8a',amb:.34,pow:.8,rad:4.4,grime:.25});
 const mir=new THREE.Mesh(m.geometry,litM);mir.scale.y=-1;mir.position.y=-.002;g.add(mir);BURG.mirror=mir;
 {const fm=new MB();fm.quad([X-W,0,Z+D],[X+W,0,Z+D],[X+W,0,Z-D],[X-W,0,Z-D],0,1,0,[0,0,W/2,D/2],C('#ffffff'));const fl=roomLitMat({x0:X-W,z0:Z-D,x1:X+W,z1:Z+D,H,lights:L.map(([x,z])=>[x,H-.1,z]),warm:'#ffcf8a',amb:.46,pow:1.0,rad:4.4},{map:burgFloorTex(),transparent:true});
  const f=fm.mesh(fl,false,false);f.renderOrder=2;g.add(f);BURG.floor=f}
 /* luminárias acesas (discos) e placas pintadas */
 const sgs=new THREE.Group();g.add(sgs);
 for(const[lx,lz] of L){const l=new THREE.Mesh(new THREE.CircleGeometry(.26,16),new THREE.MeshBasicMaterial({color:0xfff2d0}));l.rotation.x=Math.PI/2;l.position.set(lx,H-.095,lz);sgs.add(l)}
 const sg=(cnv,w,h,x,y,z,ry)=>{const t=new THREE.CanvasTexture(cnv);const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));o.position.set(x,y,z);o.rotation.y=ry||0;sgs.add(o);return o};
 /* janelas (vidro jateado claro: luz da rua) */
 {const wm=new THREE.MeshBasicMaterial({color:0xfff0cc});const pl=(w,h,x,y,z,r)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),wm);o.position.set(x,y,z);o.rotation.y=r;sgs.add(o)};
  for(const bz of [Z-3,Z,Z+3])pl(2.2,1.1,X-W+.09,2.01,bz,Math.PI/2);pl(X-1.3-(X-W+.6),1.5,(X-W+.6+X-1.3)/2,1.7,Z+D-.06,Math.PI);pl(X+W-.6-(X+1.3),1.5,(X+1.3+X+W-.6)/2,1.7,Z+D-.06,Math.PI)}
 /* 3 painéis de cardápio acima da cozinha */
 sg(burgMenuCanvas(384,256),1.6,1.05,X-2.4,2.72,Z-D+.03,0);
 {const c=cv(384,256),q=c.getContext('2d');q.fillStyle='#d8202a';q.fillRect(0,0,384,256);burgLogo(q,192,110,92,false);q.fillStyle='#fff';q.textAlign='center';fitFill(q,translatePlain('O DE SEMPRE'),192,226,360,30,'Silkscreen,monospace');sg(c,1.6,1.05,X,2.72,Z-D+.03,0)}
 {const c=cv(384,256),q=c.getContext('2d');q.fillStyle='#2a0c0c';q.fillRect(0,0,384,256);q.fillStyle='#ffd21a';q.textAlign='center';fitFill(q,translatePlain('BATATA GRANDE'),192,70,360,34,'Silkscreen,monospace');q.fillStyle='#fff';fitFill(q,'$3',192,130,360,52,'Silkscreen,monospace');q.fillStyle='#ff8a8a';fitFill(q,translatePlain('REFIL GRÁTIS'),192,200,360,26,'Silkscreen,monospace');sg(c,1.6,1.05,X+2.4,2.72,Z-D+.03,0)}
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
 doorEnter('burger','burg:'+b.ri,b.out,b.nrm);PL.inside='burger';BURG.grp.visible=true;PL.x=I.x;PL.z=I.z+I.D-1.8;PL.vx=PL.vz=0;PL.face=[0,-1];PL.yaw=0;BURG.lock=1;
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
