'use strict';
/* v5 r28 (José) · VIDRO TRINCADO dos veículos fechados.
   - Vida do carro chegando a ~50% (qualquer dano: batida, tiro, fogo): 2–3 trincas diversas nos vidros; ~30%: mais 2.
   - Tiro que mata ocupante (carOccShot): furo na hora no ponto do vidro atingido (bolinha com raios saindo do centro).
   Decalques = quadradinhos com textura de canvas (2 materiais compartilhados, pré-compilados no miscPreload), filhos da malha
   do vidro (c.glassMesh): seguem o carro, somem junto com o vidro na explosão. Dados em c.cracks (espaço local do vidro)
   para remontar quando a malha do carro é refeita (LOD/amassado). Conserto (repairCar) limpa. */
const CRACK=(()=>{
 const mk=draw=>{const cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d');draw(g);const t=new THREE.CanvasTexture(cv);t.anisotropy=2;return t};
 const rnd=mulberry32(90211);
 const jag=(g,x,y,a,len,w,depth)=>{const pts=[[x,y]];let cx=x,cy=y,ca=a;const n=6+(len/18|0);
  for(let i=0;i<n;i++){ca+=(rnd()-.5)*.55;const s=len/n;cx+=Math.cos(ca)*s;cy+=Math.sin(ca)*s;pts.push([cx,cy]);
   if(depth>0&&rnd()<.28)jag(g,cx,cy,ca+(rnd()<.5?-1:1)*(.5+rnd()*.6),len*(.25+rnd()*.3),w*.7,depth-1)}
  for(const [col,lw,o] of [['rgba(0,0,0,.6)',w+2,1],['rgba(240,248,255,.95)',w,0]]){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(pts[0][0]+o,pts[0][1]+o);for(const p of pts)g.lineTo(p[0]+o,p[1]+o);g.stroke()}};
 /* batida: trincas longas e ramificadas saindo de um ponto de impacto fora do centro */
 const crack=mk(g=>{g.lineCap=g.lineJoin='round';const x=96+rnd()*30,y=110+rnd()*30;
  for(let i=0;i<7;i++)jag(g,x,y,i/7*6.283+rnd()*.5,60+rnd()*60,2.4,2);
  g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(x,y,5,0,6.283);g.fill()});
 /* tiro: furo escuro, borda estilhaçada esbranquiçada, raios e anéis ligando os raios (teia) */
 const hole=mk(g=>{g.lineCap=g.lineJoin='round';const c=128,n=14,ang=[];for(let i=0;i<n;i++)ang.push(i/n*6.283+(rnd()-.5)*.3);
  const rg=g.createRadialGradient(c,c,6,c,c,20);rg.addColorStop(0,'rgba(255,255,255,.75)');rg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg;g.beginPath();g.arc(c,c,20,0,6.283);g.fill();
  for(const a of ang)jag(g,c+Math.cos(a)*8,c+Math.sin(a)*8,a,55+rnd()*60,1.4,1);
  for(const R of [30+rnd()*6,58+rnd()*10])for(let i=0;i<n;i++){if(rnd()<.3)continue;const a0=ang[i],a1=ang[(i+1)%n]+(i===n-1?6.283:0),r0=R*(.9+rnd()*.2),r1=R*(.9+rnd()*.2);
   for(const [col,lw,o] of [['rgba(0,0,0,.3)',2.2,1],['rgba(235,245,255,.8)',1.1,0]]){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(c+Math.cos(a0)*r0+o,c+Math.sin(a0)*r0+o);g.lineTo(c+Math.cos((a0+a1)/2)*(r0+r1)*.47+o,c+Math.sin((a0+a1)/2)*(r0+r1)*.47+o);g.lineTo(c+Math.cos(a1)*r1+o,c+Math.sin(a1)*r1+o);g.stroke()}}
  g.fillStyle='rgba(10,10,12,.92)';g.beginPath();for(let i=0;i<10;i++){const a=i/10*6.283,r=5+rnd()*2.5;g.lineTo(c+Math.cos(a)*r,c+Math.sin(a)*r)}g.closePath();g.fill()});
 const mat=t=>{const m=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});m.userData.cached=true;return m};
 const geo=new THREE.PlaneGeometry(1,1);geo.userData.cached=true;
 return{mats:[mat(crack),mat(hole)],geo,max:8}})();
/* triângulos do vidro: centro, normal (para fora do carro) e área; guardado por geometria */
const CRACK_TRIS=new WeakMap();
function crackTris(g){let L=CRACK_TRIS.get(g);if(L)return L;L=[];const P=g.attributes.position.array,I=g.index?g.index.array:null,nt=I?I.length/3|0:P.length/9|0;
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3();
 for(let t=0;t<nt;t++){const i0=I?I[t*3]:t*3,i1=I?I[t*3+1]:t*3+1,i2=I?I[t*3+2]:t*3+2;a.fromArray(P,i0*3);b.fromArray(P,i1*3);c.fromArray(P,i2*3);
  n.subVectors(b,a).cross(c.clone().sub(a));const ar=n.length()/2;if(ar<.04)continue;n.normalize();const m=a.clone().add(b).add(c).multiplyScalar(1/3);
  if(n.x*m.x+n.y*(m.y-.8)+n.z*m.z<0)n.negate();L.push({m,n:n.clone(),ar})}
 CRACK_TRIS.set(g,L);return L}
function crackMesh(c,q){const gm=c.glassMesh;if(!gm)return;const o=new THREE.Mesh(CRACK.geo,CRACK.mats[q.k]);const n=new THREE.Vector3().fromArray(q.n);
 o.position.fromArray(q.p).addScaledVector(n,.012);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);o.rotateZ(q.r);o.scale.setScalar(q.s);o.renderOrder=2;o.castShadow=o.receiveShadow=false;o.userData.crack=true;gm.add(o)}
function crackAdd(c,q){if(!c.cracks)c.cracks=[];c.crackOn=c.glassMesh;if(c.cracks.length>=CRACK.max)return;c.cracks.push(q);crackMesh(c,q)}
/* trinca de batida: num triângulo de vidro sorteado (pesado pela área) */
function crackRandom(c,n){const gm=c.glassMesh;if(!gm)return;const L=crackTris(gm.geometry);if(!L.length)return;let tot=0;for(const t of L)tot+=t.ar;
 for(let k=0;k<n;k++){let r=Math.random()*tot,t=L[0];for(const x of L){r-=x.ar;if(r<=0){t=x;break}}
  crackAdd(c,{k:0,p:t.m.toArray(),n:t.n.toArray(),r:Math.random()*6.283,s:Math.max(.3,Math.min(.75,Math.sqrt(t.ar*2)*.95))})}}
/* furo de bala: ponto do vidro onde o raio do tiro entra; sem acerto (câmera de cima), o vidro mais perto do alvo */
const _crRay=new THREE.Raycaster();
function crackShot(c,o,d,tgt){const gm=c.glassMesh;if(!gm||!c.g||!c.g.visible)return;gm.updateWorldMatrix(true,false);_crRay.set(o,d);_crRay.far=200;let p=null,n=null;
 const h=_crRay.intersectObject(gm,false)[0];if(h&&h.face){p=gm.worldToLocal(h.point.clone());n=h.face.normal.clone();if(n.x*p.x+n.y*(p.y-.8)+n.z*p.z<0)n.negate()}
 else{const L=crackTris(gm.geometry),lt=gm.worldToLocal(tgt.clone());let bd=1e9;for(const t of L){const q=t.m.distanceToSquared(lt);if(q<bd){bd=q;p=t.m;n=t.n}}}
 if(!p)return;crackAdd(c,{k:1,p:p.toArray(),n:n.toArray(),r:Math.random()*6.283,s:.42+Math.random()*.12})}
function crackTick(){for(const c of vehicles){const gm=c.glassMesh;if(!gm||!c.alive)continue;
 if(c.cracks&&c.crackOn!==gm){c.crackOn=gm;for(const q of c.cracks)crackMesh(c,q)} /* malha refeita: recoloca */
 else if(!c.crackOn)c.crackOn=gm;
 const lv=c.hp<=30?2:c.hp<=55?1:0;if(lv>(c.crackLv|0)){const add=lv-(c.crackLv|0);c.crackLv=lv;crackRandom(c,add>1?4:lv===1?2+(Math.random()<.5?1:0):2)}}}
function crackClear(c){c.cracks=null;c.crackLv=0;c.crackOn=null;const gm=c.glassMesh;if(gm)for(const o of gm.children.slice())if(o.userData.crack)gm.remove(o)}
