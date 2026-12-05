'use strict';
/* v5 r29 (José) · MARCAS DE BALA nas paredes e no chão (tiro do jogador).
   1 InstancedMesh (MARKS.max marcas, 1 draw call, material compartilhado pré-compilado no miscPreload). Anel: a mais velha
   é reaproveitada. Duram ~90 s e encolhem no último 1,5 s. Parede: face do colisor (b.x0..x1/z0..z1) mais perto do ponto;
   em cima do prédio = virada para cima. Chão: groundY. Some na troca de cidade/mundo. */
const MARKS=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),rnd=mulberry32(4471),c=32;
 const rg=g.createRadialGradient(c,c,4,c,c,17);rg.addColorStop(0,'rgba(70,64,58,.85)');rg.addColorStop(.6,'rgba(95,90,84,.5)');rg.addColorStop(1,'rgba(95,90,84,0)');g.fillStyle=rg;g.beginPath();g.arc(c,c,17,0,6.283);g.fill();
 g.strokeStyle='rgba(40,36,32,.8)';g.lineWidth=1.3;for(let i=0;i<7;i++){const a=rnd()*6.283,l=9+rnd()*13;g.beginPath();g.moveTo(c+Math.cos(a)*5,c+Math.sin(a)*5);g.lineTo(c+Math.cos(a+(rnd()-.5)*.4)*l,c+Math.sin(a+(rnd()-.5)*.4)*l);g.stroke()}
 g.fillStyle='rgba(18,16,14,.97)';g.beginPath();for(let i=0;i<9;i++){const a=i/9*6.283,r=4+rnd()*2.2;g.lineTo(c+Math.cos(a)*r,c+Math.sin(a)*r)}g.closePath();g.fill();
 const tex=new THREE.CanvasTexture(cv);const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});mat.userData.cached=true;
 const geo=new THREE.PlaneGeometry(1,1);geo.userData.cached=true;const max=180,im=new THREE.InstancedMesh(geo,mat,max);im.frustumCulled=false;im.renderOrder=1;im.castShadow=im.receiveShadow=false;
 const m=new THREE.Matrix4().makeTranslation(0,-9999,0);for(let i=0;i<max;i++)im.setMatrixAt(i,m);
 return{im,mat,geo,max,i:0,t:new Float32Array(max),s:new Float32Array(max),P:[],Q:[],world:-1,added:false}})();
const _mkQ=new THREE.Quaternion(),_mkZ=new THREE.Vector3(0,0,1),_mkN=new THREE.Vector3(),_mkM=new THREE.Matrix4(),_mkS=new THREE.Vector3(),_mkR=new THREE.Quaternion();
function markEnsure(){if(!MARKS.added){scene.add(MARKS.im);MARKS.added=true}}
function markAt(x,y,z,nx,ny,nz,s){markEnsure();const M=MARKS,k=M.i=(M.i+1)%M.max;if(M.world!==(city.worldNo||0))markClear();
 _mkN.set(nx,ny,nz).normalize();const q=(M.Q[k]||(M.Q[k]=new THREE.Quaternion())).setFromUnitVectors(_mkZ,_mkN);q.multiply(_mkR.setFromAxisAngle(_mkZ,Math.random()*6.283));
 (M.P[k]||(M.P[k]=new THREE.Vector3())).set(x+_mkN.x*.015,y+_mkN.y*.015,z+_mkN.z*.015);M.s[k]=s;M.t[k]=90;
 M.im.setMatrixAt(k,_mkM.compose(M.P[k],q,_mkS.setScalar(s)));M.im.instanceMatrix.needsUpdate=true}
/* ponto do tiro → marca (parede pelo colisor, chão pelo groundY); carro/ped/bicho/aeronave não */
function bulletMark(h){if(!h||!h.pt||h.car||h.ped||h.animal||h.air||h.player||PL.inside||(typeof ROOM_STAGE!=='undefined'&&ROOM_STAGE.mode))return;const p=h.pt,s=.22+Math.random()*.08;
 if(h.wall){const b=h.wall;if(b.kind==='bin')return; /* v1 r144: saco/caixa é derrubável: a marca ficaria no ar */const top=shotColTop(b);
  if(p.y>=top-.1){markAt(p.x,top,p.z,0,1,0,s);return}
  const dx0=Math.abs(p.x-b.x0),dx1=Math.abs(p.x-b.x1),dz0=Math.abs(p.z-b.z0),dz1=Math.abs(p.z-b.z1),mn=Math.min(dx0,dx1,dz0,dz1);
  if(mn===dx0)markAt(b.x0,p.y,p.z,-1,0,0,s);else if(mn===dx1)markAt(b.x1,p.y,p.z,1,0,0,s);else if(mn===dz0)markAt(p.x,p.y,b.z0,0,0,-1,s);else markAt(p.x,p.y,b.z1,0,0,1,s);return}
 if(p.y<=.06){const gy=groundY(p.x,p.z);if(Math.abs(gy-.05)<.6&&!inWater(p.x,p.z))markAt(p.x,gy+.005,p.z,0,1,0,s)}}
function markTick(dt){try{scorchTick(dt)}catch(e){}const M=MARKS;if(M.world!==-1&&M.world!==(city.worldNo||0)){markClear();return}if(!M.added)return;let dirty=false;
 for(let k=0;k<M.max;k++){if(M.t[k]<=0)continue;M.t[k]-=dt;if(M.t[k]<=0)M.im.setMatrixAt(k,_mkM.makeTranslation(0,-9999,0));else if(M.t[k]<1.5)M.im.setMatrixAt(k,_mkM.compose(M.P[k],M.Q[k],_mkS.setScalar(M.s[k]*M.t[k]/1.5)));else continue;dirty=true}
 if(dirty)M.im.instanceMatrix.needsUpdate=true}
function markClear(){try{scorchClear()}catch(e){}const M=MARKS;_mkM.makeTranslation(0,-9999,0);for(let k=0;k<M.max;k++){M.t[k]=0;M.im.setMatrixAt(k,_mkM)}M.im.instanceMatrix.needsUpdate=true;M.world=city.worldNo||0}

/* v5 r30 (José) · MANCHA NEGRA no chão das explosões (bazuca, granada, bomba, posto, carro explodindo = mancha maior sob o carro).
   InstancedMesh de 40 (1 draw call); a opacidade por mancha vai no canal r da cor da instância (shader 'scorch': alfa *= vColor.r,
   a cor fica preta da textura). Dura 150 s e apaga nos últimos 12 s. Some na troca de cidade/mundo (markClear). */
const SCORCH=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d'),rnd=mulberry32(7307),c=64;
 for(let i=0;i<46;i++){const a=rnd()*6.283,r=rnd()*34,x=c+Math.cos(a)*r,y=c+Math.sin(a)*r,R=14+rnd()*26,rg=g.createRadialGradient(x,y,0,x,y,R);
  rg.addColorStop(0,'rgba(8,6,5,'+(.28+rnd()*.25)+')');rg.addColorStop(1,'rgba(8,6,5,0)');g.fillStyle=rg;g.beginPath();g.arc(x,y,R,0,6.283);g.fill()}
 g.strokeStyle='rgba(10,8,6,.55)';g.lineCap='round';for(let i=0;i<22;i++){const a=rnd()*6.283,r0=18+rnd()*14,r1=r0+12+rnd()*22;g.lineWidth=1.5+rnd()*3;g.beginPath();g.moveTo(c+Math.cos(a)*r0,c+Math.sin(a)*r0);g.lineTo(c+Math.cos(a)*r1,c+Math.sin(a)*r1);g.stroke()}
 const rg=g.createRadialGradient(c,c,0,c,c,30);rg.addColorStop(0,'rgba(4,3,3,.9)');rg.addColorStop(1,'rgba(4,3,3,0)');g.fillStyle=rg;g.beginPath();g.arc(c,c,30,0,6.283);g.fill();
 const tex=new THREE.CanvasTexture(cv);const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});mat.userData.cached=true;
 mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#ifdef USE_COLOR\n diffuseColor.a*=vColor.r;\n#endif')};mat.customProgramCacheKey=()=>'scorch';
 const geo=new THREE.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);geo.userData.cached=true;const max=40,im=new THREE.InstancedMesh(geo,mat,max);im.frustumCulled=false;im.renderOrder=1;im.castShadow=im.receiveShadow=false;
 const m=new THREE.Matrix4().makeTranslation(0,-9999,0),w=new THREE.Color(1,1,1);for(let i=0;i<max;i++){im.setMatrixAt(i,m);im.setColorAt(i,w)}
 return{im,mat,geo,max,i:0,t:new Float32Array(max),added:false}})();
const _scC=new THREE.Color();
function scorchAt(x,z,size){if(PL.inside||(typeof ROOM_STAGE!=='undefined'&&ROOM_STAGE.mode)||inWater(x,z))return;const M=SCORCH;if(!M.added){scene.add(M.im);M.added=true}
 if(MARKS.world!==(city.worldNo||0))markClear();const k=M.i=(M.i+1)%M.max;const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.random()*6.283);
 M.im.setMatrixAt(k,_mkM.compose(new THREE.Vector3(x,groundY(x,z)+.03+k*.0005,z),q,_mkS.set(size,1,size*(.85+Math.random()*.3))));M.im.setColorAt(k,_scC.setRGB(1,1,1));M.t[k]=150;
 M.im.instanceMatrix.needsUpdate=true;M.im.instanceColor.needsUpdate=true}
function scorchTick(dt){const M=SCORCH;if(!M.added)return;let dm=false,dc=false;
 for(let k=0;k<M.max;k++){if(M.t[k]<=0)continue;M.t[k]-=dt;if(M.t[k]<=0){M.im.setMatrixAt(k,_mkM.makeTranslation(0,-9999,0));dm=true}else if(M.t[k]<12){M.im.setColorAt(k,_scC.setRGB(M.t[k]/12,1,1));dc=true}}
 if(dm)M.im.instanceMatrix.needsUpdate=true;if(dc)M.im.instanceColor.needsUpdate=true}
function scorchClear(){const M=SCORCH;_mkM.makeTranslation(0,-9999,0);for(let k=0;k<M.max;k++){M.t[k]=0;M.im.setMatrixAt(k,_mkM)}M.im.instanceMatrix.needsUpdate=true}
/* v1 r6 (José) · MARCAS DE BALA NA LATARIA. Tiro do jogador que pega na carroceria (raio contra as malhas do carro, vidro e
   lanternas não) deixa uma marca presa ao carro (filha de c.ch: anda junto). 30 no mundo todo: a 31ª apaga a mais antiga,
   esteja em que carro estiver. Mesma textura/material das marcas de parede (MARKS.mat, já pré-compilado), uma malha por marca.
   Dados em espaço local de c.ch (c.bmarks) para recolocar quando a malha do carro é refeita (LOD/tuning). Conserto limpa;
   explosão, carro removido ou troca de cidade apagam. */
const CARMARK={max:30,list:[]};const _cmRay=new THREE.Raycaster();
function carMarkMesh(c,q){if(!c.ch)return null;const m=new THREE.Mesh(MARKS.geo,MARKS.mat);const n=_mkN.fromArray(q.n);m.position.fromArray(q.p).addScaledVector(n,.01);
 m.quaternion.setFromUnitVectors(_mkZ,n);m.rotateZ(q.r);m.scale.setScalar(q.s);m.renderOrder=2;m.castShadow=m.receiveShadow=false;m.userData.bmark=true;m.raycast=()=>{};c.ch.add(m);return m}
function carBulletMark(c,o,d){if(!c||!c.ch||!c.g||!c.g.visible||c.exploded||!c.alive)return;c.ch.updateWorldMatrix(true,true);_cmRay.set(o,d);_cmRay.far=250;
 const hs=_cmRay.intersectObjects(c.ch.children,false);let h=null;for(const x of hs){if(x.object.userData.bmark||x.object.userData.crack)continue;h=x;break}
 if(!h||!h.face||h.object===c.glassMesh||h.object===c.lampMesh)return;
 const p=c.ch.worldToLocal(h.point.clone()),n=h.face.normal.clone().transformDirection(h.object.matrix);if(n.dot(_mkN.copy(d).transformDirection(c.ch.matrixWorld.clone().invert()))>0)n.negate();
 const q={p:p.toArray(),n:n.toArray(),r:Math.random()*6.283,s:.12+Math.random()*.05};(c.bmarks||(c.bmarks=[])).push(q);c.bmOn=c.ch;q.mesh=carMarkMesh(c,q);
 CARMARK.list.push({c,q});while(CARMARK.list.length>CARMARK.max){const e=CARMARK.list.shift();carMarkDrop(e.c,e.q)}}
function carMarkDrop(c,q){if(q.mesh&&q.mesh.parent)q.mesh.parent.remove(q.mesh);q.mesh=null;if(c.bmarks){const i=c.bmarks.indexOf(q);if(i>=0)c.bmarks.splice(i,1)}}
function carMarkClear(c){if(!c||!c.bmarks)return;for(const q of c.bmarks.slice())carMarkDrop(c,q);c.bmarks=null;CARMARK.list=CARMARK.list.filter(e=>e.c!==c)}
function carMarkTick(){const L=CARMARK.list;if(!L.length)return;
 for(let i=L.length-1;i>=0;i--){const {c,q}=L[i];if(!c.alive||c.exploded||!vehicles.includes(c)){carMarkClear(c);continue}
  if(c.ch&&c.bmOn!==c.ch){c.bmOn=c.ch;for(const k of c.bmarks||[])k.mesh=carMarkMesh(c,k)}}} /* malha refeita: recoloca */
