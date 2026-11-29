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
 if(h.wall){const b=h.wall,top=b.kind==='bld'?(b.top??roofTop(b)):(b.low??2.4);
  if(p.y>=top-.1){markAt(p.x,top,p.z,0,1,0,s);return}
  const dx0=Math.abs(p.x-b.x0),dx1=Math.abs(p.x-b.x1),dz0=Math.abs(p.z-b.z0),dz1=Math.abs(p.z-b.z1),mn=Math.min(dx0,dx1,dz0,dz1);
  if(mn===dx0)markAt(b.x0,p.y,p.z,-1,0,0,s);else if(mn===dx1)markAt(b.x1,p.y,p.z,1,0,0,s);else if(mn===dz0)markAt(p.x,p.y,b.z0,0,0,-1,s);else markAt(p.x,p.y,b.z1,0,0,1,s);return}
 if(p.y<=.06){const gy=groundY(p.x,p.z);if(Math.abs(gy-.05)<.6&&!inWater(p.x,p.z))markAt(p.x,gy+.005,p.z,0,1,0,s)}}
function markTick(dt){const M=MARKS;if(!M.added)return;if(M.world!==(city.worldNo||0)){markClear();return}let dirty=false;
 for(let k=0;k<M.max;k++){if(M.t[k]<=0)continue;M.t[k]-=dt;if(M.t[k]<=0)M.im.setMatrixAt(k,_mkM.makeTranslation(0,-9999,0));else if(M.t[k]<1.5)M.im.setMatrixAt(k,_mkM.compose(M.P[k],M.Q[k],_mkS.setScalar(M.s[k]*M.t[k]/1.5)));else continue;dirty=true}
 if(dirty)M.im.instanceMatrix.needsUpdate=true}
function markClear(){const M=MARKS;_mkM.makeTranslation(0,-9999,0);for(let k=0;k<M.max;k++){M.t[k]=0;M.im.setMatrixAt(k,_mkM)}M.im.instanceMatrix.needsUpdate=true;M.world=city.worldNo||0}
