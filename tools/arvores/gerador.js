'use strict';
/* Coastal Chaos · gerador de árvores (fora do jogo). Monta 4 modelos procedurais detalhados (copa, coqueiro, pinheiro,
   arbusto) com o three do próprio jogo (lib/three/three.r187.js) e "fotografa" cada um de 12×12 direções da metade de cima
   (hemi-octaedro) em dois atlas: cor+transparência e normal (espaço do objeto)+profundidade. O jogo só carrega os atlas
   prontos (tex/arvores/), sem montar nem fotografar nada no loading.
   Convenção das direções, da base dos quadros e do atlas = biblioteca @three.ez/octahedron-imposter (agargaro, MIT):
   quadro (col,lin) em uv (col/N, lin/N); direção = hemiOctaGridToDir((col,lin)/(N-1)); câmera ortográfica com
   direita = normalize(cross(up,dir)), cima = cross(dir,direita), up=(0,1,0) (ou (-1,0,0) olhando de cima).
   Uso: tools/arvores/bake.cjs (Playwright) abre tools/arvores/index.html e chama window.ARV.gerar(tipo). */
(function(){
const T=THREE;T.ColorManagement.enabled=false;
const ARV={N:10,SIZE:4096,NSIZE:1024,SIZES:{alga:2048,arbusto:2048,milho:2048,seca:2048,pedra:1024,rocha:1024,tronco:1024,toco:1024,galhos:1024,junco:1024,aguape:1024,capim:1024,flores:1024,sebe:1024,lixo:1024,vaso:1024}}; /* alga e arbusto ficam pequenos na tela: atlas 2048² */ /* v1 r101: 10×10 fotos de ~410 px (antes 12×12 de 170 px: embaçava de perto) */
const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hex=h=>new T.Color(h);

/* ---------------- texturas pintadas (canvas) ---------------- */
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.canvas=c;return t}
function leafShape(g,x,y,len,wid,ang){g.save();g.translate(x,y);g.rotate(ang);g.beginPath();g.moveTo(0,0);
 g.bezierCurveTo(len*.3,-wid,len*.75,-wid*.8,len,0);g.bezierCurveTo(len*.75,wid*.8,len*.3,wid,0,0);g.closePath();g.restore()}
/* cacho de folhas largas (copa e arbusto): folhas sobrepostas, claras em cima e escuras embaixo, borda irregular */
function texCacho(seed,leafLen,cols){return canvasTex(256,256,(g,w,h)=>{const r=mulberry(seed);g.clearRect(0,0,w,h);
 const dens=Math.pow(46/leafLen,1.6);for(let pass=0;pass<3;pass++){const n=Math.round((pass===0?34:pass===1?46:30)*dens);
  for(let i=0;i<n;i++){const a=r()*Math.PI*2,d=Math.sqrt(r())*(w*.4-leafLen*.3),x=w/2+Math.cos(a)*d,y=h/2+Math.sin(a)*d*.92;
   const top=1-y/h,c=cols[Math.floor(r()*cols.length)],k=(.62+.38*top)*(pass===0?.72:pass===1?.92:1.12)*(.9+r()*.2);
   const C=hex(c).multiplyScalar(k);g.fillStyle='#'+C.getHexString();
   leafShape(g,x,y,leafLen*(.75+r()*.5),leafLen*(.22+r()*.1),a+Math.PI+(r()-.5)*1.4);g.fill();
   if(pass===2&&r()<.5){g.strokeStyle='rgba(255,255,220,.18)';g.lineWidth=1;g.stroke()}}}
 /* veios escuros finos entre as folhas (profundidade) */
 g.globalCompositeOperation='source-atop';for(let i=0;i<70;i++){g.fillStyle='rgba(10,25,5,'+(.06+r()*.08)+')';g.beginPath();g.arc(r()*w,r()*h,3+r()*9,0,Math.PI*2);g.fill()}
 g.globalCompositeOperation='source-over'})}
/* agulhas (pinheiro): tufos de traços finos saindo de um galhinho */
function texAgulha(seed){return canvasTex(256,256,(g,w,h)=>{const r=mulberry(seed);g.clearRect(0,0,w,h);g.lineCap='round';
 for(let t=0;t<9;t++){const bx=w*(.15+r()*.7),by=h*(.2+r()*.65),ang=-Math.PI/2+(r()-.5)*.9;
  g.strokeStyle='#3b2a1c';g.lineWidth=2;g.beginPath();g.moveTo(bx,by);const L=40+r()*50;g.lineTo(bx+Math.cos(ang)*L,by+Math.sin(ang)*L);g.stroke();
  for(let i=0;i<70;i++){const s=r(),px=bx+Math.cos(ang)*L*s,py=by+Math.sin(ang)*L*s,aa=ang+(r()<.5?1:-1)*(.5+r()*.9),l=10+r()*20;
   const C=hex(['#1f4d2b','#25593a','#2f6b3f','#173f24'][Math.floor(r()*4)]).multiplyScalar(.8+r()*.45);g.strokeStyle='#'+C.getHexString();g.lineWidth=1.6;
   g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(aa)*l,py+Math.sin(aa)*l);g.stroke()}}})}
/* folha de coqueiro: nervura central ao longo de x, folíolos finos dos dois lados apontando para a ponta */
function texPalma(seed){return canvasTex(512,256,(g,w,h)=>{const r=mulberry(seed);g.clearRect(0,0,w,h);g.lineCap='round';
 /* metade de cima (v .5..1) = folha verde; de baixo (v 0..5) = folha seca. Nervura no meio de cada metade, folíolos retos e densos
    apontando para a ponta, verde com pontas amareladas (como a tamareira da referência) */
 for(const [mid,dry] of [[h*.25,false],[h*.75,true]]){const H2=h*.25;
  for(let i=0;i<170;i++){const s=i/169,x=6+s*(w-14),L=Math.sin(Math.min(1,s*1.15+.08)*Math.PI*.97)*H2*.97*(.88+r()*.18);
   for(const sd of [-1,1]){const a=.62+r()*.22,ex=x+Math.cos(a)*L,ey=mid+sd*Math.sin(a)*L;
    const base=dry?['#b9a172','#c8b083','#a88f60','#d2bd8f']:['#3f7a2a','#4b8a2f','#5a9a35','#35692a','#6a9e3a'];
    const C=hex(base[Math.floor(r()*base.length)]).multiplyScalar(.85+r()*.3);
    const grd=g.createLinearGradient(x,mid,ex,ey);grd.addColorStop(0,'#'+C.getHexString());
    grd.addColorStop(1,'#'+(dry?C.clone().multiplyScalar(.85):C.clone().lerp(hex('#c9b84a'),.35+r()*.3)).getHexString());
    g.strokeStyle=grd;g.lineWidth=(3.2-s*1.6)*(dry?.9:1);g.beginPath();g.moveTo(x,mid);g.lineTo(ex,ey);g.stroke()}}
  g.strokeStyle=dry?'#8d7550':'#8f8a45';g.lineWidth=3;g.beginPath();g.moveTo(3,mid);g.lineTo(w-6,mid);g.stroke()}})}

/* cascas (repetem no tronco; a luminância também vira relevo na foto do impostor e na prévia) */
function texCasca(kind,seed){return canvasTex(256,256,(g,w,h)=>{const r=mulberry(seed);
 if(kind==='palma'){g.fillStyle='#5a4532';g.fillRect(0,0,w,h);
  /* "botas" das folhas antigas: escamas em losango sobrepostas, fileiras desencontradas */
  const rows=8,cols=4;for(let y=rows;y>=-1;y--)for(let x=0;x<=cols;x++){const cx=(x+(y%2)*.5)*w/cols,cy=(y+.5)*h/rows,sw=w/cols*.62,sh=h/rows*1.05;
   const C=hex(['#b49a74','#a68b63','#c2a882','#9a7f58'][Math.floor(r()*4)]).multiplyScalar(.85+r()*.25);
   const gr=g.createLinearGradient(cx,cy-sh,cx,cy+sh*.4);gr.addColorStop(0,'#'+C.clone().multiplyScalar(.55).getHexString());gr.addColorStop(1,'#'+C.getHexString());
   g.fillStyle=gr;g.beginPath();g.moveTo(cx-sw,cy-sh*.35);g.quadraticCurveTo(cx-sw*.6,cy+sh*.35,cx,cy+sh*.45);g.quadraticCurveTo(cx+sw*.6,cy+sh*.35,cx+sw,cy-sh*.35);g.lineTo(cx,cy-sh*.6);g.closePath();g.fill();
   g.strokeStyle='rgba(40,25,15,.55)';g.lineWidth=1.5;g.stroke();
   for(let k=0;k<5;k++){g.strokeStyle='rgba(60,40,20,.25)';g.lineWidth=1;g.beginPath();const fx=cx+(r()-.5)*sw;g.moveTo(fx,cy-sh*.3);g.lineTo(fx+(r()-.5)*4,cy+sh*.3);g.stroke()}}
  return}
 const base=kind==='pinho'?'#6b3f2a':'#6a5140';g.fillStyle=base;g.fillRect(0,0,w,h);
 if(kind==='pinho'){/* placas avermelhadas com frestas escuras */
  for(let i=0;i<60;i++){const x=r()*w,y=r()*h,pw=18+r()*26,ph=10+r()*16;g.fillStyle='#'+hex(['#8a5638','#7b4a31','#9a6644'][Math.floor(r()*3)]).multiplyScalar(.85+r()*.3).getHexString();
   g.beginPath();g.ellipse(x,y,pw/2,ph/2,(r()-.5)*.3,0,Math.PI*2);g.fill();g.strokeStyle='rgba(25,12,6,.6)';g.lineWidth=2;g.stroke()}
  return}
 /* copa: fissuras verticais onduladas e liquens claros */
 for(let i=0;i<46;i++){let x=r()*w;g.strokeStyle='rgba(30,18,10,'+(.35+r()*.4)+')';g.lineWidth=1+r()*3;g.beginPath();g.moveTo(x,-4);
  for(let y=0;y<=h+8;y+=16){x+=(r()-.5)*6;g.lineTo(x,y)}g.stroke()}
 for(let i=0;i<30;i++){g.fillStyle='rgba(190,175,140,'+(.12+r()*.15)+')';g.fillRect(r()*w,r()*h,2+r()*5,6+r()*14)}
 for(let i=0;i<10;i++){g.fillStyle='rgba(120,140,70,'+(.12+r()*.12)+')';g.beginPath();g.arc(r()*w,r()*h,3+r()*7,0,Math.PI*2);g.fill()}})}
function casca(kind,seed){const t=texCasca(kind,seed);t.wrapS=t.wrapT=T.RepeatWrapping;return t}

/* alga: fita comprida com nervura e borda rasgada (v = comprimento) */
function texAlga(seed){return canvasTex(64,256,(g,w,h)=>{const r=mulberry(seed);g.clearRect(0,0,w,h);
 for(let y=0;y<h;y++){const t=y/h,half=w*.5*(.55+.45*Math.sin(t*Math.PI))*(.8+r()*.2),cut=r()<.06?r()*.5:0;const C=hex(['#5e6a28','#4f5c22','#6a7430','#45501c'][(y>>4)%4]).multiplyScalar(.8+.4*t);
  g.fillStyle='#'+C.getHexString();g.fillRect(w/2-half*(1-cut),y,half*2*(1-cut),1)}
 g.strokeStyle='rgba(30,40,10,.6)';g.lineWidth=2;g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.stroke();
 for(let i=0;i<40;i++){g.fillStyle='rgba(200,210,120,.15)';g.fillRect(r()*w,r()*h,2,4+r()*8)}})}

/* folha de milho: fita com nervura central clara, nervuras paralelas e borda um pouco mais escura (u = largura, v = comprimento) */
function texMilho(seed){return canvasTex(64,256,(g,w,h)=>{const r=mulberry(seed);g.clearRect(0,0,w,h);
 for(let y=0;y<h;y++){const t=y/h,half=w*.5*Math.min(1,(1-t)*1.6+.15)*(.92+r()*.08);for(let x=0;x<w;x++){const u=Math.abs(x-w/2)/half;if(u>1)continue;
  const k=.78+.22*(1-u*u)+(Math.abs(x-w/2)<1.5?.12:0)+((x%5)===0?-.06:0)+(r()-.5)*.05;const C=hex('#5f8f2e').multiplyScalar(k*(.85+.25*t));g.fillStyle='#'+C.getHexString();g.fillRect(x,y,1,1)}}
 for(let i=0;i<18;i++){g.fillStyle='rgba(200,170,90,.35)';g.fillRect(r()*w,h*(.75+r()*.25),2,3)}})}

/* ---------- peças de cenário (v1 r110): pedra, rocha, tronco, toco, galhos, junco, aguapé, capim, flores, sebe, lixo, seca, vaso ---------- */
function n3(x,y,z,seed){const h=(a,b,c)=>{let t=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1274126177)+Math.imul(seed|0,40503);t=Math.imul(t^(t>>>13),1103515245);return((t^(t>>>16))>>>0)/4294967296};
 const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,s=v=>v*v*(3-2*v),u=s(xf),v=s(yf),w=s(zf),L=(a,b,t)=>a+(b-a)*t;
 return L(L(L(h(xi,yi,zi),h(xi+1,yi,zi),u),L(h(xi,yi+1,zi),h(xi+1,yi+1,zi),u),v),L(L(h(xi,yi,zi+1),h(xi+1,yi,zi+1),u),L(h(xi,yi+1,zi+1),h(xi+1,yi+1,zi+1),u),v),w)}
/* pedra: icosfera deformada por ruído, cor por vértice (cinza/bege com veios), musgo opcional no lado de cima */
function stoneGeo(seed,r,sq,moss,base,off){const g=new T.IcosahedronGeometry(r,4),P=g.attributes.position,C=[],v=new T.Vector3(),c=new T.Color();off=off||new T.Vector3();
 for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);const d=v.clone().normalize(),k=1+.32*(n3(d.x*2.2+9,d.y*2.2,d.z*2.2,seed)-.5)+.12*(n3(d.x*6,d.y*6,d.z*6,seed+3)-.5);v.copy(d).multiplyScalar(r*k);v.y*=sq;if(v.y<-r*sq*.35)v.y=-r*sq*.35+(v.y+r*sq*.35)*.2;v.add(off);P.setXYZ(i,v.x,v.y,v.z)}
 g.computeVertexNormals();const N=g.attributes.normal;
 for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);const nn=n3(v.x*3.1,v.y*3.1,v.z*3.1,seed+7),vein=Math.abs(n3(v.x*9,v.y*2,v.z*9,seed+11)-.5)<.03?.75:1;c.set(base).multiplyScalar((.78+.4*nn)*vein);
  if(moss){const up=N.getY(i),m=clamp((up-.35)*2.2,0,1)*clamp((n3(v.x*2.5,v.y*2.5,v.z*2.5,seed+21)-.35)*3,0,1);c.lerp(hex('#4f6e2a').multiplyScalar(.8+.3*nn),m)}
  C.push(c.r,c.g,c.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.count*2),2));return g}
function mergeG(list){const out=new T.BufferGeometry(),A={position:[],normal:[],color:[],uv:[]};for(const g0 of list){const g=g0.index?g0.toNonIndexed():g0;for(const k in A){const a=g.attributes[k];for(let i=0;i<a.array.length;i++)A[k].push(a.array[i])}}
 for(const k in A)out.setAttribute(k,new T.Float32BufferAttribute(A[k],k==='uv'?2:3));return out}
function texFolhaPeq(seed,cols){return texCacho(seed,16,cols)}
function texFlor(seed){return canvasTex(128,128,(g,w,h)=>{const r=mulberry(seed);g.clearRect(0,0,w,h);const pal=['#f4d23a','#f2f2ea','#e86aa8','#9a6ad8','#f08a2a'];
 for(let k=0;k<9;k++){const cx=14+r()*100,cy=14+r()*100,R=7+r()*6,c=pal[Math.floor(r()*pal.length)],np=5+Math.floor(r()*3);
  for(let i=0;i<np;i++){const a=i/np*6.283+r()*.3;g.fillStyle=c;g.beginPath();g.ellipse(cx+Math.cos(a)*R*.55,cy+Math.sin(a)*R*.55,R*.55,R*.28,a,0,6.283);g.fill()}
  g.fillStyle=c==='#f4d23a'?'#8a5a1a':'#f4d23a';g.beginPath();g.arc(cx,cy,R*.28,0,6.283);g.fill()}})}
function texSaco(seed){return canvasTex(64,64,(g,w,h)=>{const r=mulberry(seed);g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<40;i++){g.strokeStyle='rgba(0,0,0,'+(.08+r()*.12)+')';g.lineWidth=1+r()*2;g.beginPath();g.moveTo(r()*w,r()*h);g.lineTo(r()*w,r()*h);g.stroke()}})}

/* ---------------- montagem ---------------- */
class GB{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
 quad(a,b,c,d,n,col,uv){const o=this.p.length/3;for(const v of [a,b,c,d])this.p.push(v.x,v.y,v.z);
  for(let k=0;k<4;k++){const nn=Array.isArray(n)?n[k]:n;this.n.push(nn.x,nn.y,nn.z);const cc=Array.isArray(col)?col[k]:col;this.c.push(cc.r,cc.g,cc.b)}
  const U=uv||[[0,0],[1,0],[1,1],[0,1]];for(const q of U)this.u.push(q[0],q[1]);this.i.push(o,o+1,o+2,o,o+2,o+3)}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return g}}
/* tubo afinando ao longo de uma curva (tronco/galho), cor por anel */
function tube(gb,pts,r0,r1,seg,colFn,uRep,vRep){uRep=uRep||1;vRep=vRep||1;const N=pts.length;const up=new T.Vector3(0,1,0);
 for(let i=0;i<N-1;i++){const A=pts[i],B=pts[i+1],dA=(pts[Math.min(i+1,N-1)].clone().sub(pts[Math.max(i-1,0)])).normalize(),dB=(pts[Math.min(i+2,N-1)].clone().sub(pts[i])).normalize();
  const frame=d=>{const x=new T.Vector3().crossVectors(Math.abs(d.y)>.95?new T.Vector3(1,0,0):up,d).normalize();const z=new T.Vector3().crossVectors(d,x);return [x,z]};
  const [xA,zA]=frame(dA),[xB,zB]=frame(dB),ra=lerp(r0,r1,i/(N-1)),rb=lerp(r0,r1,(i+1)/(N-1));
  for(let s=0;s<seg;s++){const a0=s/seg*Math.PI*2,a1=(s+1)/seg*Math.PI*2;const ring=(P,x,z,r,a)=>P.clone().addScaledVector(x,Math.cos(a)*r).addScaledVector(z,Math.sin(a)*r);
   const nrm=(x,z,a)=>x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z,Math.sin(a)).normalize();
   gb.quad(ring(A,xA,zA,ra,a0),ring(A,xA,zA,ra,a1),ring(B,xB,zB,rb,a1),ring(B,xB,zB,rb,a0),[nrm(xA,zA,a0),nrm(xA,zA,a1),nrm(xB,zB,a1),nrm(xB,zB,a0)],
    [colFn(i,s,a0),colFn(i,s,a1),colFn(i+1,s,a1),colFn(i+1,s,a0)],[[s/seg*uRep,i/(N-1)*vRep],[(s+1)/seg*uRep,i/(N-1)*vRep],[(s+1)/seg*uRep,(i+1)/(N-1)*vRep],[s/seg*uRep,(i+1)/(N-1)*vRep]])}}}
/* cartão de folhas: quadrado centrado em c, girado; normal "de copa" (para fora do centro), cor escurece por dentro/embaixo */
function card(gb,c,size,rot,crownC,crownR,tint,r,uv){const q=new T.Quaternion().setFromEuler(new T.Euler(rot.x,rot.y,rot.z));
 const ax=new T.Vector3(1,0,0).applyQuaternion(q).multiplyScalar(size/2),ay=new T.Vector3(0,1,0).applyQuaternion(q).multiplyScalar(size/2);
 const P=[c.clone().sub(ax).sub(ay),c.clone().add(ax).sub(ay),c.clone().add(ax).add(ay),c.clone().sub(ax).add(ay)];
 const N=P.map(p=>p.clone().sub(crownC).multiplyScalar(1/crownR).add(new T.Vector3(0,.35,0)).normalize());
 const C=P.map(p=>{const out=clamp(p.distanceTo(crownC)/crownR,0,1.2),hy=clamp((p.y-(crownC.y-crownR))/(2*crownR),0,1);return tint.clone().multiplyScalar(.5+.32*out+.28*hy)});
 gb.quad(P[0],P[1],P[2],P[3],N,C,uv)}

/* cartão virado para fora da copa (com giro e inclinação sorteados): de qualquer ângulo a copa fica cheia, sem folha "de lado" */
function cardOut(gb,p,size,crownC,crownR,tint,r){const n=p.clone().sub(crownC).normalize().add(new T.Vector3((r()-.5)*.9,(r()-.3)*.9,(r()-.5)*.9)).normalize();
 const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),n);q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),r()*Math.PI*2));
 const e=new T.Euler().setFromQuaternion(q);card(gb,p,size,new T.Vector3(e.x,e.y,e.z),crownC,crownR,tint,r)}
const MODELS={
 copa(seed,outono){const r=mulberry(seed),trunk=new GB(),leaf=new GB();const H=2.6+r()*.4;
  /* tília/bordo: tronco que se abre em 4-5 galhos principais subindo, cada um com galhos menores; copa oval alta,
     cachos de folhas pequenas nas pontas dos galhos + recheio (alguns vãos deixam ver os galhos por dentro) */
  const bark=()=>hex('#ffffff').multiplyScalar(.85+r()*.12);
  const lean=new T.Vector3((r()-.5)*.4,0,(r()-.5)*.4),pts=[];for(let i=0;i<=6;i++){const t=i/6;pts.push(new T.Vector3(lean.x*t*t,t*H,lean.z*t*t))}
  tube(trunk,pts,.36,.24,10,bark,2,2.5);
  const top=pts[pts.length-1].clone(),crownC=top.clone().add(new T.Vector3(0,3.0,0)),RX=2.7,RY=3.4,crownR=3.4,tips=[];
  const limb=(from,dir,len,r0,depth)=>{const bp=[];let p=from.clone(),d=dir.clone();for(let i=0;i<=5;i++){bp.push(p.clone());d.add(new T.Vector3((r()-.5)*.25,.06,(r()-.5)*.25)).normalize();p=p.clone().addScaledVector(d,len/5)}
   tube(trunk,bp,r0,r0*.45,depth?6:8,bark,1,2);const end=bp[bp.length-1];tips.push(end);
   if(depth<2)for(let k=0;k<(depth?2:3);k++){const at=bp[2+Math.floor(r()*3)],az=r()*Math.PI*2,nd=d.clone().add(new T.Vector3(Math.cos(az)*.8,.25,Math.sin(az)*.8)).normalize();limb(at,nd,len*.55,r0*.5,depth+1)}};
  const NL=4+Math.floor(r()*2);for(let b=0;b<NL;b++){const az=b/NL*Math.PI*2+r()*.5,d=new T.Vector3(Math.cos(az)*.55,1,Math.sin(az)*.55).normalize();limb(top,d,3.2+r()*.8,.17,0)}
  const tints=outono?['#e07a2a','#c9541f','#e8a03a','#b8401c','#d98c30']:['#5f9a32','#6aa83a','#4f8a2b','#78b444'];
  const inside=p=>{const q=p.clone().sub(crownC);return Math.hypot(q.x/RX,q.y/RY,q.z/RX)};
  const cl=[...tips];for(let k=0;k<26;k++){const v=r()*2-1,ph=r()*Math.PI*2,rr=Math.cbrt(r())*.85;cl.push(crownC.clone().add(new T.Vector3(Math.sqrt(1-v*v)*Math.cos(ph)*rr*RX,v*rr*RY,Math.sqrt(1-v*v)*Math.sin(ph)*rr*RX)))}
  for(const cc of cl){if(inside(cc)>1.05)cc.sub(crownC).multiplyScalar(1/inside(cc)).add(crownC);const tint=hex(tints[Math.floor(r()*tints.length)]),cr=.75+r()*.35;
   for(let j=0;j<16;j++){const v=r()*2-1,ph=r()*Math.PI*2,rr=Math.cbrt(r())*cr,p=cc.clone().add(new T.Vector3(Math.sqrt(1-v*v)*Math.cos(ph)*rr,v*rr,Math.sqrt(1-v*v)*Math.sin(ph)*rr));
    if(inside(p)>1.12)continue;cardOut(leaf,p,1.0+r()*.6,crownC,crownR,tint,r)}}
  const pal=outono?['#f0a040','#e2702a','#f5c04a','#c8501e','#d9902e','#a8401a']:['#8cc24e','#79b443','#9ed25a','#6aa33b','#b4dc6a'];
  return {parts:[{gb:trunk,map:casca('copa',seed),bark:1},{gb:leaf,map:texCacho(seed*7+1+(outono?3:0),24,pal)}],height:crownC.y+RY}},
 outono(seed){return MODELS.copa(seed,true)},
 coqueiro(seed){const r=mulberry(seed),trunk=new GB(),leaf=new GB(),nuts=new GB();const H=6.6+r()*.8,bend=.6+r()*.5,ang=r()*Math.PI*2;
  /* tronco grosso com escamas (cicatriz das folhas): anéis alternados em xadrez */
  const pts=[];for(let i=0;i<=22;i++){const t=i/22;pts.push(new T.Vector3(Math.cos(ang)*bend*t*t,t*H,Math.sin(ang)*bend*t*t))}
  tube(trunk,pts,.36,.3,14,(i,s,a)=>hex('#ffffff').multiplyScalar(.92+(i>19?-.15:0)),3,9);
  const top=pts[pts.length-1].clone();
  /* bulbo das bases das folhas no topo */
  for(let k=0;k<26;k++){const az=k*2.39996,el=-.6+(k%5)*.25,d=new T.Vector3(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el));
   const c=top.clone().addScaledVector(d,.32);card(leaf,c,.55,new T.Vector3(el-Math.PI/2,-az+Math.PI/2,0),top,1,hex('#c8a878').multiplyScalar(.7),r,[[0,0],[.15,0],[.15,.5],[0,.5]])}
  /* folhas: ~46 verdes em espiral (de pé no centro, arqueadas no meio, caídas embaixo) + ~12 secas penduradas rente ao tronco */
  const fronds=[];for(let f=0;f<58;f++){const k=f/57;fronds.push({el:lerp(1.3,-.2,k)+(r()-.5)*.18,len:lerp(3.2,4.6,Math.min(1,k*1.6))*(.92+r()*.16),droop:lerp(.22,.85,k),dry:false})}
  for(let f=0;f<16;f++)fronds.push({el:-1.15-r()*.25,len:3.0+r()*1.0,droop:.05,dry:true});
  fronds.forEach((F,f)=>{const az=f*2.39996+(r()-.5)*.15,dir=new T.Vector3(Math.cos(az)*Math.cos(F.el),Math.sin(F.el),Math.sin(az)*Math.cos(F.el)),side=new T.Vector3(-Math.sin(az),0,Math.cos(az));
   const out=new T.Vector3(Math.cos(az),0,Math.sin(az)),start=top.clone().addScaledVector(out,F.dry?.38:.18).add(new T.Vector3(0,F.dry?-.3:.05,0));
   const seg=12,P=[];for(let i=0;i<=seg;i++){const t=i/seg,p=start.clone().addScaledVector(dir,t*F.len);p.y+=Math.sin(t*Math.PI)*F.len*.1*(F.dry?0:1)-t*t*F.len*F.droop;if(F.dry)p.addScaledVector(out,Math.sin(t*Math.PI)*.12);P.push(p)}
   const roll=(r()-.5)*.5,vm=F.dry?.25:.75;
   for(let i=0;i<seg;i++){const t0=i/seg,t1=(i+1)/seg,W=t=>Math.sin(Math.min(1,t*1.15+.08)*Math.PI*.97)*(F.dry?.6:1.0),w0=W(t0),w1=W(t1);
    const col=hex('#ffffff').multiplyScalar((F.dry?.95:1.05)*(.72+.28*t0)*(F.el>.9?1.08:1));
    for(const sd of [-1,1]){const hang=F.dry?out.clone().multiplyScalar(.35):new T.Vector3(0,-.85,0).addScaledVector(side,sd*roll*.4);
     const a=P[i].clone(),b=P[i+1].clone(),c=P[i+1].clone().addScaledVector(side,sd*w1).addScaledVector(hang,w1),d=P[i].clone().addScaledVector(side,sd*w0).addScaledVector(hang,w0);
     const n=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(d,a)).normalize();if(n.y<0)n.negate();n.add(new T.Vector3(0,.9,0)).add(out.clone().multiplyScalar(.4)).normalize();
     leaf.quad(a,b,c,d,n,col,[[t0,vm],[t1,vm],[t1,vm+sd*.25],[t0,vm+sd*.25]])}}});
  return {parts:[{gb:trunk,map:casca('palma',seed),bark:1},{gb:leaf,map:texPalma(seed*3+5),side:T.DoubleSide}],height:H+1.6}},
 pinheiro(seed){const r=mulberry(seed),trunk=new GB(),leaf=new GB();const H=7.5+r()*1.5;
  const pts=[];for(let i=0;i<=6;i++)pts.push(new T.Vector3(0,i/6*H,0));tube(trunk,pts,.3,.06,10,(i,s,a)=>hex('#ffffff').multiplyScalar(.9),2,5);
  const tiers=16,crownC=new T.Vector3(0,H*.55,0),crownR=H*.5;
  for(let t=0;t<tiers;t++){const y=1.4+t/(tiers-1)*(H-1.7),rad=lerp(2.4,.35,t/(tiers-1))*(.9+r()*.2),n=Math.round(lerp(32,11,t/(tiers-1)));
   for(let k=0;k<n;k++){const a=k/n*Math.PI*2+r()*.4,dist=rad*(.55+r()*.4),p=new T.Vector3(Math.cos(a)*dist,y-dist*.32,Math.sin(a)*dist);
    card(leaf,p,rad*1.05+.6,new T.Vector3(-.5-r()*.4,-a+Math.PI/2,(r()-.5)*.5),crownC,crownR,hex('#ffffff').multiplyScalar(.95),r)}}
  card(leaf,new T.Vector3(0,H-.1,0),.9,new T.Vector3(0,0,0),crownC,crownR,hex('#ffffff'),r);card(leaf,new T.Vector3(0,H-.1,0),.9,new T.Vector3(0,Math.PI/2,0),crownC,crownR,hex('#ffffff'),r);
  return {parts:[{gb:trunk,map:casca('pinho',seed),bark:1},{gb:leaf,map:texAgulha(seed*5+3),side:T.DoubleSide}],height:H+.4}},
 milho(seed){const r=mulberry(seed),stalk=new GB(),leaf=new GB(),ear=new GB();const H=2.15;
  /* pé de milho: caule com nós, 11 folhas compridas arqueando e caindo em espiral, pendão no topo e 2 espigas com palha */
  const pts=[];for(let i=0;i<=8;i++)pts.push(new T.Vector3(Math.sin(i*.7)*.02,i/8*H,Math.cos(i*.5)*.02));tube(stalk,pts,.035,.016,6,(i,s,a)=>hex(i%2?'#6f8f34':'#5f7e2c').multiplyScalar(.9+.15*Math.cos(a)));
  for(let f=0;f<14;f++){const y=.15+f/13*(H-.45),az=f*2.4+r()*.4,L=.8+r()*.35-(f>11?.3:0),W=.09+r()*.03,dir=new T.Vector3(Math.cos(az),0,Math.sin(az)),side=new T.Vector3(-Math.sin(az),0,Math.cos(az)),seg=8,P=[];
   for(let i=0;i<=seg;i++){const t=i/seg;const p=new T.Vector3(0,y,0).addScaledVector(dir,t*L).add(new T.Vector3(0,Math.sin(t*Math.PI*.6)*L*.45-t*t*L*.55,0));P.push(p)}
   for(let i=0;i<seg;i++){const t0=i/seg,t1=(i+1)/seg,w0=W*(1-t0*.85),w1=W*(1-t1*.85),tw=Math.sin(t0*3)*.4,A=P[i].clone().addScaledVector(side,-w0).add(new T.Vector3(0,tw*w0,0)),B=P[i].clone().addScaledVector(side,w0),C=P[i+1].clone().addScaledVector(side,w1),D=P[i+1].clone().addScaledVector(side,-w1);
    const n=new T.Vector3().subVectors(B,A).cross(new T.Vector3().subVectors(D,A)).normalize();if(n.y<0)n.negate();n.add(new T.Vector3(0,.5,0)).normalize();leaf.quad(A,B,C,D,n,hex('#ffffff').multiplyScalar(.85+.2*(y/H)),[[0,t0],[1,t0],[1,t1],[0,t1]])}}
  for(let k=0;k<7;k++){const a=k/7*6.28+r(),b=[0,H,0],e=new T.Vector3(Math.cos(a)*.18,H+.28+r()*.1,Math.sin(a)*.18),tp=[new T.Vector3(...b),new T.Vector3(...b).lerp(e,.5).add(new T.Vector3(0,.06,0)),e];tube(stalk,tp,.008,.004,3,()=>hex('#c8aa60'))}
  for(const [ey,az] of [[1.05,.6],[.82,3.6]]){const d=new T.Vector3(Math.cos(az)*.35,1,Math.sin(az)*.35).normalize(),b=new T.Vector3(Math.cos(az)*.04,ey,Math.sin(az)*.04),ep=[];for(let i=0;i<=5;i++)ep.push(b.clone().addScaledVector(d,i/5*.26));
   tube(ear,ep,.045,.015,7,(i,s,a)=>hex(i>3?'#d9b84a':'#9aa84e').multiplyScalar(.85+.2*Math.cos(a)))}
  return {parts:[{gb:stalk},{gb:ear},{gb:leaf,map:texMilho(seed*5+11),side:T.DoubleSide}],height:H+.4}},
 pedra(seed){const g=stoneGeo(seed,.5,.62,false,hex('#9a948a'));return {parts:[{geo:g}],height:.65}},
 rocha(seed){const r=mulberry(seed),L=[stoneGeo(seed,1.1,.7,true,hex('#8e8a82')),stoneGeo(seed+5,.7,.75,true,hex('#a09a8e'),new T.Vector3(1.05,0,.35)),stoneGeo(seed+9,.5,.7,true,hex('#868278'),new T.Vector3(-.75,0,.75))];return {parts:[{geo:mergeG(L)}],height:1.6}},
 tronco(seed){const r=mulberry(seed),tr=new GB(),moss=new GB();const L=3.2,pts=[];for(let i=0;i<=8;i++){const t=i/8;pts.push(new T.Vector3(t*L-L/2,.26+Math.sin(t*3)*.04,Math.sin(t*2.2+1)*.12))}
  tube(tr,pts,.3,.22,12,(i,s,a)=>hex('#ffffff').multiplyScalar(.8+.15*Math.cos(a)),3,4);
  for(const [x,a,l] of [[-.6,1.2,.7],[.5,-.9,.55],[1.1,2.2,.45]]){const b=new T.Vector3(x,.32,0),d=new T.Vector3(Math.cos(a)*.6,.5,Math.sin(a)*.6).normalize();tube(tr,[b,b.clone().addScaledVector(d,l*.5),b.clone().addScaledVector(d,l)],.07,.025,6,()=>hex('#ffffff').multiplyScalar(.85),1,1)}
  for(let k=0;k<18;k++){const t=r()*L-L/2,c=new T.Vector3(t,.5+r()*.05,(r()-.5)*.25);card(moss,c,.35+r()*.25,new T.Vector3(-Math.PI/2+(r()-.5)*.6,r()*6,0),new T.Vector3(t,0,0),1,hex('#5a7a2e'),r)}
  return {parts:[{gb:tr,map:casca('copa',seed),bark:1},{gb:moss,map:texFolhaPeq(seed*3+1,['#4f6e2a','#5e7e30','#3f5e22']),side:T.DoubleSide}],height:.9}},
 toco(seed){const r=mulberry(seed),tr=new GB(),top=new GB();const pts=[];for(let i=0;i<=4;i++)pts.push(new T.Vector3(0,i/4*.55,0));tube(tr,pts,.38,.3,12,(i,s,a)=>hex('#ffffff').multiplyScalar(.85),3,1);
  for(let k=0;k<5;k++){const a=k/5*6.283+r()*.4,b=new T.Vector3(Math.cos(a)*.25,.12,Math.sin(a)*.25),e=new T.Vector3(Math.cos(a)*.75,-.05,Math.sin(a)*.75);tube(tr,[b,b.clone().lerp(e,.5).add(new T.Vector3(0,.05,0)),e],.12,.03,6,()=>hex('#ffffff').multiplyScalar(.8),1,1)}
  const disk=new T.CircleGeometry(.31,20);disk.rotateX(-Math.PI/2);disk.translate(0,.555,0);const P=disk.attributes.position,C=[];for(let i=0;i<P.count;i++){const d=Math.hypot(P.getX(i),P.getZ(i)),ring=.82+.18*Math.sin(d*60);C.push(.78*ring,.62*ring,.42*ring)}disk.setAttribute('color',new T.Float32BufferAttribute(C,3));
  return {parts:[{gb:tr,map:casca('copa',seed+2),bark:1},{geo:disk}],height:.75}},
 galhos(seed){const r=mulberry(seed),tr=new GB(),lv=new GB();for(let k=0;k<11;k++){const a=r()*6.283,c=new T.Vector3((r()-.5)*1.2,.06+r()*.12,(r()-.5)*1.2),d=new T.Vector3(Math.cos(a),(r()-.5)*.25,Math.sin(a)),L=.7+r()*.9,mid=c.clone().addScaledVector(d,L*.5).add(new T.Vector3((r()-.5)*.15,.05,(r()-.5)*.15));
   tube(tr,[c.clone().addScaledVector(d,-L*.5),mid,c.clone().addScaledVector(d,L*.5)],.04+r()*.03,.015,5,()=>hex('#ffffff').multiplyScalar(.75+r()*.2),1,1)}
  for(let k=0;k<14;k++){const c=new T.Vector3((r()-.5)*1.6,.03,(r()-.5)*1.6);card(lv,c,.3+r()*.2,new T.Vector3(-Math.PI/2,r()*6,0),new T.Vector3(0,-1,0),2,hex('#8a6a3a'),r)}
  return {parts:[{gb:tr,map:casca('pinho',seed),bark:1},{gb:lv,map:texCacho(seed*7+3,22,['#8a6a3a','#9a7a40','#6e5430','#a08048']),side:T.DoubleSide}],height:.45}},
 junco(seed){const r=mulberry(seed),lf=new GB(),st=new GB();for(let k=0;k<34;k++){const a=r()*6.283,b=new T.Vector3(Math.cos(a)*r()*.35,0,Math.sin(a)*r()*.35),L=1+r()*.8,lean=new T.Vector3(Math.cos(a),0,Math.sin(a)).multiplyScalar(.15+r()*.25),side=new T.Vector3(-Math.sin(a+1),0,Math.cos(a+1)),W=.025+r()*.015,P=[];
   for(let i=0;i<=6;i++){const t=i/6;P.push(b.clone().addScaledVector(lean,t*t*L).add(new T.Vector3(0,t*L,0)))}
   for(let i=0;i<6;i++){const t0=i/6,t1=(i+1)/6,w0=W*(1-t0),w1=W*(1-t1);lf.quad(P[i].clone().addScaledVector(side,-w0),P[i].clone().addScaledVector(side,w0),P[i+1].clone().addScaledVector(side,w1),P[i+1].clone().addScaledVector(side,-w1),new T.Vector3(0,1,0),hex('#6a8a3a').multiplyScalar(.75+.4*t0),[[0,t0],[1,t0],[1,t1],[0,t1]])}}
  for(let k=0;k<6;k++){const a=r()*6.283,b=new T.Vector3(Math.cos(a)*r()*.3,0,Math.sin(a)*r()*.3),H=1.3+r()*.6;tube(st,[b,b.clone().add(new T.Vector3(0,H,0))],.012,.01,4,()=>hex('#7a8a4a'),1,1);
   tube(st,[b.clone().add(new T.Vector3(0,H-.32,0)),b.clone().add(new T.Vector3(0,H-.02,0))],.035,.035,8,(i,s,a2)=>hex('#5a3a22').multiplyScalar(.85+.2*Math.cos(a2)),1,1)}
  return {parts:[{gb:lf,map:texAlga(seed*3+2),side:T.DoubleSide},{gb:st}],height:2.1}},
 aguape(seed){const r=mulberry(seed),lf=new GB(),fl=new GB();for(let k=0;k<16;k++){const a=k*2.4+r()*.3,d=.08+r()*.32,c=new T.Vector3(Math.cos(a)*d,.06+r()*.1,Math.sin(a)*d);card(lf,c,.32+r()*.14,new T.Vector3(-Math.PI/2+.5+r()*.6,-a+Math.PI/2,0),new T.Vector3(0,-.5,0),1,hex('#3f7a30').multiplyScalar(.9+r()*.25),r)}
  for(let k=0;k<2;k++){const c=new T.Vector3((r()-.5)*.2,.3+r()*.1,(r()-.5)*.2);card(fl,c,.22,new T.Vector3(0,r()*3,0),new T.Vector3(0,0,0),1,hex('#ffffff'),r);card(fl,c,.22,new T.Vector3(0,r()*3+1.5,0),new T.Vector3(0,0,0),1,hex('#ffffff'),r)}
  return {parts:[{gb:lf,map:texCacho(seed*5+1,40,['#3f7a30','#4a8a36','#356a2a']),side:T.DoubleSide},{gb:fl,map:texFlor(seed+3),side:T.DoubleSide}],height:.5}},
 capim(seed){const r=mulberry(seed),lf=new GB();for(let k=0;k<46;k++){const a=r()*6.283,b=new T.Vector3(Math.cos(a)*r()*.25,0,Math.sin(a)*r()*.25),L=.7+r()*.6,arch=new T.Vector3(Math.cos(a),0,Math.sin(a)).multiplyScalar(.25+r()*.35),side=new T.Vector3(-Math.sin(a),0,Math.cos(a)),W=.02+r()*.012,P=[];
   for(let i=0;i<=6;i++){const t=i/6;P.push(b.clone().addScaledVector(arch,t*t*L).add(new T.Vector3(0,t*L-t*t*L*.25,0)))}
   const dry=r()<.3;for(let i=0;i<6;i++){const t0=i/6,t1=(i+1)/6,w0=W*(1-t0*.8),w1=W*(1-t1*.8);lf.quad(P[i].clone().addScaledVector(side,-w0),P[i].clone().addScaledVector(side,w0),P[i+1].clone().addScaledVector(side,w1),P[i+1].clone().addScaledVector(side,-w1),new T.Vector3(0,1,0),hex(dry?'#b8a868':'#7a9a3e').multiplyScalar(.75+.35*t0),[[0,t0],[1,t0],[1,t1],[0,t1]])}}
  return {parts:[{gb:lf,map:texMilho(seed*7+4),side:T.DoubleSide}],height:1.3}},
 flores(seed){const r=mulberry(seed),lf=new GB(),fl=new GB(),C=new T.Vector3(0,.2,0);for(let j=0;j<26;j++){const v=r()*.8+.1,ph=r()*6.283,rr=Math.sqrt(r())*.42,p=new T.Vector3(Math.cos(ph)*rr,v*.28,Math.sin(ph)*rr);cardOut(lf,p,.22+r()*.12,C,.5,hex('#4e8a30'),r)}
  for(let j=0;j<22;j++){const ph=r()*6.283,rr=Math.sqrt(r())*.42,p=new T.Vector3(Math.cos(ph)*rr,.28+r()*.18,Math.sin(ph)*rr);card(fl,p,.26+r()*.1,new T.Vector3(-1.2+(r()-.5)*.6,r()*6,0),C,.5,hex('#ffffff'),r)}
  return {parts:[{gb:lf,map:texFolhaPeq(seed*3+9,['#4e8a30','#5a9636','#3f7a28']),side:T.DoubleSide},{gb:fl,map:texFlor(seed*5+1),side:T.DoubleSide}],height:.55}},
 sebe(seed){const r=mulberry(seed),lf=new GB(),C=new T.Vector3(0,.5,0);for(let j=0;j<150;j++){const x=(r()-.5)*1.6,y=.08+r()*.95,z=(r()-.5)*.72;const p=new T.Vector3(x,y,z);const n=new T.Vector3(x*.4,(y-.45),z*1.2);
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),n.normalize().add(new T.Vector3((r()-.5)*.8,(r()-.5)*.8,(r()-.5)*.8)).normalize());q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),r()*6.283));const e=new T.Euler().setFromQuaternion(q);
   card(lf,p,.28+r()*.14,new T.Vector3(e.x,e.y,e.z),C,.8,hex(['#3f7a30','#4a8a36','#356a2a'][Math.floor(r()*3)]),r)}
  return {parts:[{gb:lf,map:texFolhaPeq(seed*13+5,['#4a8a36','#3f7a30','#5a9a40','#356a2a']),side:T.DoubleSide}],height:1.1}},
 lixo(seed){const r=mulberry(seed),bags=[],bx=new GB(),pp=new GB();const cols=['#1c1c1e','#2a2a2e','#24402a','#2a3a5a','#1a1a1c','#4a4a50'];
  for(let k=0;k<8;k++){const a=r()*6.283,d=r()*.55,g=new T.SphereGeometry(.28+r()*.12,12,8),P=g.attributes.position,C=[],c=hex(cols[Math.floor(r()*cols.length)]);
   for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const k2=1+.18*(n3(x*6,y*6,z*6,seed+k)-.5);x*=k2;z*=k2;y=y*.85*k2;if(y>.2)y+=(Math.abs(x)<.05&&Math.abs(z)<.05)?.08:0;P.setXYZ(i,x+Math.cos(a)*d,y+.2+(k>5?.3:0),z+Math.sin(a)*d);const sh=.85+.3*n3(x*9,y*9,z*9,seed);C.push(c.r*sh,c.g*sh,c.b*sh)}
   g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(C,3));bags.push(g)}
  for(let k=0;k<2;k++){const x=(r()-.5)*1.1,z=(r()-.5)*1.1,s2=.25+r()*.15,col=hex('#a07a4a').multiplyScalar(.8+r()*.3);const g=new T.BoxGeometry(s2*1.4,s2,s2);g.rotateY(r()*3);g.translate(x,s2/2,z);const P=g.attributes.position,C=[];for(let i=0;i<P.count;i++)C.push(col.r,col.g,col.b);g.setAttribute('color',new T.Float32BufferAttribute(C,3));bags.push(g)}
  const geo=mergeG(bags);for(let k=0;k<10;k++){const c=new T.Vector3((r()-.5)*1.8,.02,(r()-.5)*1.8);card(pp,c,.15+r()*.15,new T.Vector3(-Math.PI/2,r()*6,0),new T.Vector3(0,-1,0),2,hex(['#f2f2ea','#d8d0c0','#c83a2a','#3a6ad8'][k%4]),r)}
  return {parts:[{geo},{gb:pp,map:texSaco(seed)}],height:1}},
 seca(seed){const r=mulberry(seed),tr=new GB();const H=3.2+r()*.6,pts=[];let p=new T.Vector3(0,0,0),d=new T.Vector3(0,1,0);for(let i=0;i<=8;i++){pts.push(p.clone());d.add(new T.Vector3((r()-.5)*.35,0,(r()-.5)*.35)).normalize();p=p.clone().addScaledVector(d,H/8)}
  tube(tr,pts,.32,.12,10,()=>hex('#ffffff').multiplyScalar(.7+r()*.15),2,3);
  const limb=(from,dir,len,r0,depth)=>{const bp=[];let q=from.clone(),dd=dir.clone();for(let i=0;i<=5;i++){bp.push(q.clone());dd.add(new T.Vector3((r()-.5)*.6,(r()-.4)*.3,(r()-.5)*.6)).normalize();q=q.clone().addScaledVector(dd,len/5)}
   tube(tr,bp,r0,r0*.3,depth?5:7,()=>hex('#ffffff').multiplyScalar(.7+r()*.15),1,2);if(depth<3)for(let k=0;k<(depth?2:3);k++){const at=bp[2+Math.floor(r()*3)],az=r()*6.283;limb(at,dd.clone().add(new T.Vector3(Math.cos(az)*.9,.15,Math.sin(az)*.9)).normalize(),len*.6,r0*.45,depth+1)}};
  for(let b=0;b<4;b++){const az=b/4*6.283+r(),at=pts[4+Math.floor(r()*4)];limb(at,new T.Vector3(Math.cos(az)*.8,.7,Math.sin(az)*.8).normalize(),2.2+r()*.8,.13,0)}
  return {parts:[{gb:tr,map:casca('pinho',seed+4),bark:1}],height:H+2.5}},
 vaso(seed){const r=mulberry(seed),pot=new GB(),lf=new GB();const pts=[];for(let i=0;i<=4;i++)pts.push(new T.Vector3(0,i/4*.5,0));tube(pot,pts,.2,.28,14,(i,s,a)=>hex('#b0603a').multiplyScalar(.85+.15*Math.cos(a)),1,1);
  tube(pot,[new T.Vector3(0,.5,0),new T.Vector3(0,.56,0)],.31,.31,14,()=>hex('#c0704a'),1,1);
  const C=new T.Vector3(0,.95,0);for(let j=0;j<40;j++){const v=r()*.9+.1,ph=r()*6.283,rr=Math.cbrt(r())*.38,p=new T.Vector3(Math.cos(ph)*rr,.6+v*.55,Math.sin(ph)*rr);cardOut(lf,p,.28+r()*.12,C,.5,hex('#4e8a30'),r)}
  return {parts:[{gb:pot},{gb:lf,map:texFolhaPeq(seed*9+2,['#4e8a30','#5a9636','#3f7a28','#6aa040']),side:T.DoubleSide}],height:1.3}},
 alga(seed){const r=mulberry(seed),leaf=new GB();
  /* moita de algas do fundo do mar/rio: ~16 fitas que sobem ondulando, duas faces */
  for(let f=0;f<16;f++){const a=r()*Math.PI*2,base=new T.Vector3(Math.cos(a)*r()*.5,0,Math.sin(a)*r()*.5),L=1.2+r()*1.4,W=.14+r()*.08,ph=r()*6,lean=new T.Vector3(Math.cos(a),0,Math.sin(a)).multiplyScalar(.25+r()*.3);
   const side=new T.Vector3(-Math.sin(a+1.2),0,Math.cos(a+1.2)),seg=10,P=[];for(let i=0;i<=seg;i++){const t=i/seg;P.push(base.clone().addScaledVector(lean,t*L*.6).add(new T.Vector3(Math.sin(t*5+ph)*.18,t*L,Math.cos(t*4+ph)*.12)))}
   for(let i=0;i<seg;i++){const t0=i/seg,t1=(i+1)/seg,w0=W*(1-t0*.4),w1=W*(1-t1*.4),A=P[i].clone().addScaledVector(side,-w0),B=P[i].clone().addScaledVector(side,w0),C=P[i+1].clone().addScaledVector(side,w1),D=P[i+1].clone().addScaledVector(side,-w1);
    const n=new T.Vector3().subVectors(B,A).cross(new T.Vector3().subVectors(D,A)).normalize();if(n.y<0)n.negate();n.add(new T.Vector3(0,.5,0)).normalize();
    leaf.quad(A,B,C,D,n,hex('#ffffff').multiplyScalar(.75+.3*t0),[[0,t0],[1,t0],[1,t1],[0,t1]])}}
  return {parts:[{gb:leaf,map:texAlga(seed*13+7),side:T.DoubleSide}],height:2.7}},
 arbusto(seed){const r=mulberry(seed),leaf=new GB(),trunk=new GB();const crownC=new T.Vector3(0,.85,0),RX=1.35,RY=.95,crownR=1.35;const tints=['#4e8a30','#5a9636','#467d2b','#66a03c'];
  for(let b=0;b<6;b++){const az=r()*Math.PI*2,end=new T.Vector3(Math.cos(az)*.8,1.1+r()*.4,Math.sin(az)*.8);tube(trunk,[new T.Vector3(0,0,0),end.clone().multiplyScalar(.5),end],.06,.02,5,()=>hex('#ffffff'),1,1)}
  for(let j=0;j<120;j++){const v=r()*1.6-.6,ph=r()*Math.PI*2,rr=Math.cbrt(r())*.95,p=crownC.clone().add(new T.Vector3(Math.sqrt(1-v*v)*Math.cos(ph)*rr*RX,v*rr*RY,Math.sqrt(1-v*v)*Math.sin(ph)*rr*RX));
   if(p.y<.15)p.y=.15+r()*.1;cardOut(leaf,p,.75+r()*.45,crownC,crownR,hex(tints[Math.floor(r()*4)]),r)}
  return {parts:[{gb:trunk,map:casca('copa',seed+9),bark:1},{gb:leaf,map:texCacho(seed*11+2,20,['#6aa53c','#5b9435','#7fb24a','#4e8a30','#8cbf52'])}],height:1.9}}
};
ARV.tipos=Object.keys(MODELS);

/* malha "de verdade" (prévia e, no jogo, a árvore que cai) */
ARV.modelo=function(tipo,seed){const m=MODELS[tipo](seed||1),g=new T.Group();
 for(const pt of m.parts){const geo=pt.geo||pt.gb.geo();const mat=new T.MeshLambertMaterial({vertexColors:true,map:pt.map||null,alphaTest:pt.map&&!pt.bark?.5:0,side:pt.side||T.FrontSide,bumpMap:pt.bark?pt.map:null,bumpScale:pt.bark?2.5:1});
  const mesh=new T.Mesh(geo,mat);mesh.userData.map=pt.map||null;mesh.userData.bark=!!pt.bark;g.add(mesh)}
 g.userData.height=m.height;return g};

/* ---------------- fotografia (hemi-octaedro) ---------------- */
const VS=`in vec3 position;in vec3 normal;in vec2 uv;in vec3 color;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vN;out vec2 vUv;out vec3 vC;out float vZ;out vec3 vP;void main(){vN=normal;vUv=uv;vC=color;vP=(modelMatrix*vec4(position,1.0)).xyz;vec4 v=viewMatrix*modelMatrix*vec4(position,1.0);vZ=-v.z;gl_Position=projectionMatrix*v;}`;
const FS=`precision highp float;in vec3 vN;in vec2 vUv;in vec3 vC;in float vZ;in vec3 vP;uniform sampler2D map;uniform float useMap,pass,R,bark;out vec4 o;
void main(){vec4 t=useMap>.5?texture(map,vUv):vec4(1.0);if(t.a<.5)discard;
 if(pass<.5)o=vec4(t.rgb*vC,1.0);else{vec3 n=normalize((gl_FrontFacing||useMap>.5)?vN:-vN);
 if(bark>.5){/* relevo da casca (luminância) gravado na normal do impostor: detalhe de graça no jogo */
  float hh=dot(t.rgb,vec3(.3,.59,.11))*.05;vec3 sx=dFdx(vP),sy=dFdy(vP),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1);
  vec3 gr=sign(det)*(dFdx(hh)*r1+dFdy(hh)*r2);n=normalize(abs(det)*n-gr);}o=vec4(n*.5+.5,clamp((vZ-R)/(2.0*R),0.0,1.0));}}`;
function hemiDir(gx,gy,out){out.set(gx-gy,0,-1+gx+gy);out.y=1-Math.abs(out.x)-Math.abs(out.z);return out.normalize()}
ARV.fotografar=function(renderer,grupo,SZ0){const N=ARV.N,SZ=SZ0||ARV.SIZE;grupo.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(grupo),sph=box.getBoundingSphere(new T.Sphere());
 /* esfera justa: maior distância de vértice ao centro */
 let R=0;grupo.traverse(o=>{if(!o.isMesh)return;const P=o.geometry.attributes.position;for(let i=0;i<P.count;i++)R=Math.max(R,Math.hypot(P.getX(i)-sph.center.x,P.getY(i)-sph.center.y,P.getZ(i)-sph.center.z))});
 const C=sph.center.clone(),cam=new T.OrthographicCamera(-R,R,R,-R,.001,R*4+.01);
 const scene=new T.Scene(),mats=[];
 grupo.traverse(o=>{if(!o.isMesh)return;const m=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:FS,side:o.material.side,
  uniforms:{map:{value:o.userData.map},useMap:{value:o.userData.map?1:0},pass:{value:0},R:{value:R},bark:{value:o.userData.bark?1:0}}});mats.push(m);const c=new T.Mesh(o.geometry,m);c.matrixAutoUpdate=false;c.matrix.copy(o.matrixWorld);scene.add(c)});
 const out={};const old={rt:renderer.getRenderTarget(),sc:renderer.getScissorTest(),pr:renderer.getPixelRatio(),ca:renderer.getClearAlpha(),cc:renderer.getClearColor(new T.Color())};
 renderer.setPixelRatio(1);
 for(const pass of [0,1]){const rt=new T.WebGLRenderTarget(SZ,SZ,{type:T.UnsignedByteType,depthBuffer:true});for(const m of mats)m.uniforms.pass.value=pass;
  renderer.setRenderTarget(rt);renderer.setClearColor(pass?0x8080ff:0x000000,0);renderer.setScissorTest(false);renderer.clear();renderer.setScissorTest(true);
  const d=new T.Vector3(),up=new T.Vector3(),rgt=new T.Vector3(),cu=new T.Vector3();
  for(let row=0;row<N;row++)for(let col=0;col<N;col++){hemiDir(col/(N-1),row/(N-1),d);up.set(0,1,0);if(d.y>.999)up.set(-1,0,0);
   rgt.crossVectors(up,d).normalize();cu.crossVectors(d,rgt);
   cam.position.copy(C).addScaledVector(d,R*2);const m4=new T.Matrix4().makeBasis(rgt,cu,d);cam.quaternion.setFromRotationMatrix(m4);cam.updateMatrixWorld(true);
   const s=SZ/N;renderer.setViewport(col*s,row*s,s,s);renderer.setScissor(col*s,row*s,s,s);renderer.render(scene,cam)}
  const buf=new Uint8Array(SZ*SZ*4);renderer.readRenderTargetPixels(rt,0,0,SZ,SZ,buf);rt.dispose();out[pass?'nd':'al']=buf}
 renderer.setRenderTarget(old.rt);renderer.setScissorTest(old.sc);renderer.setPixelRatio(old.pr);renderer.setClearColor(old.cc,old.ca);for(const m of mats)m.dispose();
 /* sangria de cor (sem franja escura no mipmap) e profundidade espalhada para os texels vazios, por quadro */
 dilate(out.al,out.al,SZ,N,true);dilate(out.nd,out.al,SZ,N,false);
 return {al:out.al,nd:out.nd,R,center:[C.x,C.y,C.z],N,size:SZ}};
function dilate(buf,alphaSrc,SZ,N,isAlbedo){const s=SZ/N;const solid=new Uint8Array(SZ*SZ);for(let i=0;i<SZ*SZ;i++)solid[i]=alphaSrc[i*4+3]>127?1:0;
 const keepA=isAlbedo?null:null;let cur=solid.slice();
 for(let it=0;it<10;it++){const nxt=cur.slice();
  for(let y=0;y<SZ;y++){const cy=Math.floor(y/s);for(let x=0;x<SZ;x++){const i=y*SZ+x;if(cur[i])continue;const cx=Math.floor(x/s);let r=0,g=0,b=0,a=0,n=0;
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=SZ||Y>=SZ||Math.floor(X/s)!==cx||Math.floor(Y/s)!==cy)continue;const j=Y*SZ+X;if(!cur[j])continue;
    r+=buf[j*4];g+=buf[j*4+1];b+=buf[j*4+2];a+=buf[j*4+3];n++}
   if(n){buf[i*4]=r/n;buf[i*4+1]=g/n;buf[i*4+2]=b/n;if(!isAlbedo)buf[i*4+3]=a/n;nxt[i]=1}}}cur=nxt}
 if(isAlbedo)for(let i=0;i<SZ*SZ;i++)buf[i*4+3]=solid[i]?255:0}
/* RGBA → dataURL PNG (y para cima, como a textura do three: linha 0 = base) */
ARV.png=function(buf,SZ,out){const c=document.createElement('canvas');c.width=c.height=out||SZ;const g=c.getContext('2d');const t=document.createElement('canvas');t.width=t.height=SZ;
 const tg=t.getContext('2d'),im=tg.createImageData(SZ,SZ);for(let y=0;y<SZ;y++)im.data.set(buf.subarray((SZ-1-y)*SZ*4,(SZ-y)*SZ*4),y*SZ*4);tg.putImageData(im,0,0);
 g.imageSmoothingQuality='high';g.drawImage(t,0,0,c.width,c.height);return c.toDataURL('image/png')};
ARV.gerar=function(tipo,seed){const renderer=ARV.renderer||(ARV.renderer=new T.WebGLRenderer({antialias:false,alpha:true,preserveDrawingBuffer:true}));
 const g=ARV.modelo(tipo,seed);const f=ARV.fotografar(renderer,g,(ARV.SIZES||{})[tipo]);
 let tris=0;g.traverse(o=>{if(o.isMesh)tris+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3});
 return {tipo,tris,height:g.userData.height,R:f.R,center:f.center,N:f.N,albedo:ARV.png(f.al,f.size),normalDepth:ARV.png(f.nd,f.size,f.size<=1024?f.size/2:Math.min(ARV.NSIZE,f.size))}};
/* prévia: modelo iluminado de 4 ângulos */
ARV.previa=function(tipo,seed){const W=1024,H=384,renderer=ARV.prevR||(ARV.prevR=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}));renderer.setSize(W,H);
 const sc=new T.Scene();sc.background=new T.Color('#9fc4e8');sc.add(new T.HemisphereLight(0xdfefff,0x5a5040,1.1));const sun=new T.DirectionalLight(0xfff2d8,2.2);sun.position.set(5,9,4);sc.add(sun);
 const ground=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshLambertMaterial({color:0x6f9a48}));ground.rotation.x=-Math.PI/2;sc.add(ground);
 const g=ARV.modelo(tipo,seed),h=g.userData.height;const cam=new T.PerspectiveCamera(40,W/4/H,.1,200);renderer.setScissorTest(true);
 for(let k=0;k<4;k++){const a=k/4*Math.PI*2+.4,d=Math.max(h*1.9,6.5),el=k===3?.9:.18;cam.position.set(Math.cos(a)*d*Math.cos(el),h*.5+Math.sin(el)*d,Math.sin(a)*d*Math.cos(el));cam.lookAt(0,h*.45,0);
  if(!sc.children.includes(g))sc.add(g);renderer.setViewport(k*W/4,0,W/4,H);renderer.setScissor(k*W/4,0,W/4,H);renderer.render(sc,cam)}
 renderer.setScissorTest(false);return renderer.domElement.toDataURL('image/png')};
window.ARV=ARV;
})();
