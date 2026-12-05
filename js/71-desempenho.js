'use strict';
/* ================= v1 r66: DESEMPENHO — matrizes sem recálculo à toa + culling de rua na CPU =================
   Ideias tiradas do Palermo Drive (docs/PERF.md e PERF-ENGINE.md deles), adaptadas ao Coastal Chaos.

   1) MXF — matrizes. O three r128 recalcula TODO quadro a matriz local (compose) e a do mundo (multiplicação) de todo objeto
      com matrixAutoUpdate, e o recálculo de um pai força o de todos os filhos. Aqui o updateMatrixWorld só refaz a local quando
      posição/rotação/escala mudaram de fato (10 números comparados) e só multiplica quando ela ou o pai mudaram. Mesmo resultado
      para tudo (objeto que se mexe continua sendo recalculado); o que está parado (coletáveis, props, grupos estáticos, partes
      de carro paradas) deixa de custar. Desligar: MXF.on=false.

   2) OCR — culling de rua na CPU (sem atraso). Mapa de alturas 2D dos prédios (células de 4 m, uma célula só bloqueia se está
      inteira dentro de um prédio, colisores 'bld' com .top). A cada quadro (ou quando a câmera mexe), um leque de raios cobre a
      visão horizontal; cada raio guarda, por distância, a maior "inclinação" de parede vista até ali. Uma caixa (chunk, carro,
      pedestre) some quando, em TODOS os raios que ela ocupa, alguma parede antes dela passa por cima do topo dela.
      - Chunks: no cullChunks (js/12), antes do occlusion da GPU (js/67, que segue valendo para a cidade distante).
      - Carros e pedestres: vão para a camada 2 (a câmera principal não desenha; a câmera da sombra do sol desenha, então a sombra
        de um carro atrás do prédio continua no chão da rua).
      - Conservador: parte da caixa fora do leque, câmera dentro da caixa, câmera olhando muito para baixo (vista de cima) = desenha.
      Desligar: OCR.on=false. Diagnóstico: OCR.stats. */
const MXF={on:true},MXH={on:true,lvl:0,n:0}; /* MXH: ver o comentário v1 r165 abaixo */
{const P=THREE.Object3D.prototype,orig=P.updateMatrixWorld;MXF.orig=orig;
 P.updateMatrixWorld=function(force){
  if(!MXF.on)return orig.call(this,force);
  if(this.matrixAutoUpdate){const p=this.position,q=this.quaternion,s=this.scale;let c=this._mxc;
   if(c===undefined)c=this._mxc=[NaN,0,0,0,0,0,0,0,0,0];
   if(p.x!==c[0]||p.y!==c[1]||p.z!==c[2]||q.x!==c[3]||q.y!==c[4]||q.z!==c[5]||q.w!==c[6]||s.x!==c[7]||s.y!==c[8]||s.z!==c[9]){
    this.matrix.compose(p,q,s);this.matrixWorldNeedsUpdate=true;
    c[0]=p.x;c[1]=p.y;c[2]=p.z;c[3]=q.x;c[4]=q.y;c[5]=q.z;c[6]=q.w;c[7]=s.x;c[8]=s.y;c[9]=s.z}}
  if(this.matrixWorldNeedsUpdate||force){if(this.parent===null)this.matrixWorld.copy(this.matrix);else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);
   this.matrixWorldNeedsUpdate=false;force=true}
  const ch=this.children;
  if(MXH.on&&!force&&(MXH.lvl>0||this.isScene)){MXH.lvl++;try{for(let i=0,l=ch.length;i<l;i++){const c=ch[i];
    if(!c.visible&&c._mxSeen===true){MXH.n++;continue}
    if(!c.visible)c._mxSeen=true;c.updateMatrixWorld(false)}}finally{MXH.lvl--}return}
  if(MXH.lvl>0&&force){for(let i=0,l=ch.length;i<l;i++){const c=ch[i];if(!c.visible&&c._mxSeen===true){c.matrixWorldNeedsUpdate=true;MXH.n++;continue}if(!c.visible)c._mxSeen=true;c.updateMatrixWorld(true)}return}
  const l0=MXH.lvl;MXH.lvl=0;try{for(let i=0,l=ch.length;i<l;i++)ch[i].updateMatrixWorld(force)}finally{MXH.lvl=l0}}}
/* v1 r165: MXH — grupo escondido (visible=false) não percorre as matrizes no quadro (José: "lista enxuta"; medido: 65% dos ~3.800
   objetos da cena ficam em grupos escondidos — chunks longe, LOD, interiores — e o updateMatrixWorld da cena passava por todos).
   - Só no passeio da CENA (scene.updateMatrixWorld do render). Chamada à mão num objeto (c.g.updateMatrixWorld(), ...(true))
     percorre tudo como antes: quem lê matrixWorld de peça escondida (rodas instanciadas, HLOD, caixa do chunk) continua certo.
   - O escondido é percorrido 1× ao aparecer pela 1ª vez escondido (_mxSeen) e de novo quando ganha filho (add); se o pai mudou
     enquanto ele estava escondido, fica marcado (matrixWorldNeedsUpdate) e recalcula no quadro em que voltar a aparecer.
   - O que muda de lugar escondido recalcula sozinho ao aparecer (a comparação do MXF pega a mudança da matriz local).
   Desligar: MXH.on=false. Diagnóstico: MXH.n (escondidos pulados, acumulado). */
{const P=THREE.Object3D.prototype,add0=P.add;P.add=function(){for(let q=this;q&&q._mxSeen===true;q=q.parent)q._mxSeen=false;return add0.apply(this,arguments)}}
/* updateMatrix() chamado à mão continua valendo: ele compõe e marca matrixWorldNeedsUpdate; a cópia fica velha e o próximo
   quadro compõe de novo uma vez (mesmo valor). */

const OCR={on:true,ready:false,C:4,N:0,H:null,gen:0,nDead:-1,
 RAYS:256,EYE_R:8,MAXR:420,D:null,K:0,cum:null,yaw:0,a0:0,da:0,fanOK:false,eye:new THREE.Vector3(),key:'',BIT:1<<2,
 stats:{chunks:0,cars:0,peds:0,ms:0}};
function occrBuild(){OCR.ready=false;try{
 const C=OCR.C,E=city.ext||(city.N*P),N=Math.ceil(E/C)+2;OCR.N=N;const H=OCR.H&&OCR.H.length===N*N?OCR.H.fill(0):new Float32Array(N*N);OCR.H=H;let n=0,dead=0;
 for(const b of colliders){if(!b||b.kind!=='bld'||!(b.top>=4))continue;if(b.dead){dead++;continue}
  const i0=Math.ceil(b.x0/C),i1=Math.floor(b.x1/C)-1,j0=Math.ceil(b.z0/C),j1=Math.floor(b.z1/C)-1;if(i1<i0||j1<j0)continue; /* só células inteiras dentro do prédio */
  const top=b.top+(groundY((b.x0+b.x1)/2,(b.z0+b.z1)/2)||0);
  for(let i=Math.max(0,i0);i<=Math.min(N-1,i1);i++)for(let j=Math.max(0,j0);j<=Math.min(N-1,j1);j++){const k=i*N+j;if(top>H[k])H[k]=top}n++}
 OCR.nDead=dead;
 /* distâncias da marcha: 4 m até 100 m, 8 m depois */
 const D=[];for(let d=OCR.EYE_R;d<=OCR.MAXR;d+=d<100?4:8)D.push(d);OCR.D=new Float32Array(D);OCR.K=D.length;OCR.cum=new Float32Array(OCR.RAYS*OCR.K);
 OCR.ready=n>0;OCR.key='';OCR.gen++}catch(e){console.warn('[ocr]',e);OCR.ready=false}}
{const f0=generateCity;generateCity=async function(){OCR.ready=false;const r=await f0.apply(this,arguments);occrBuild();return r}}
const _ocrF=new THREE.Vector3();
/* raios do quadro (refeitos só quando a câmera mexe) */
function occrBegin(){OCR.fanOK=false;if(!OCR.on||!OCR.ready||(typeof ROOM_STAGE!=='undefined'&&ROOM_STAGE.mode))return;
 const cam=camera;cam.getWorldDirection(_ocrF);const hz=Math.hypot(_ocrF.x,_ocrF.z);if(hz<.45)return; /* olhando muito para baixo (vista de cima): sem culling */
 const p=cam.position,yaw=Math.atan2(_ocrF.z,_ocrF.x),hf=2*Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect)+.2;
 const key=(p.x*4|0)+','+(p.y*4|0)+','+(p.z*4|0)+','+(yaw*500|0)+','+(hf*100|0)+','+OCR.gen;OCR.fanOK=true;if(key===OCR.key)return;OCR.key=key;
 const t0=performance.now();OCR.eye.copy(p);OCR.yaw=yaw;OCR.a0=-hf/2;OCR.da=hf/(OCR.RAYS-1);
 const N=OCR.N,C=OCR.C,H=OCR.H,D=OCR.D,K=OCR.K,cum=OCR.cum,ey=p.y,R=OCR.RAYS;
 for(let r=0;r<R;r++){const a=yaw+OCR.a0+r*OCR.da,cx=Math.cos(a),cz=Math.sin(a);let m=-1e9;const o=r*K;
  for(let k=0;k<K;k++){const d=D[k],i=((p.x+cx*d)/C)|0,j=((p.z+cz*d)/C)|0;
   if(i>=0&&j>=0&&i<N&&j<N){const h=H[i*N+j];if(h>0){const s=(h-ey)/d;if(s>m)m=s}}cum[o+k]=m}}
 OCR.stats.ms=performance.now()-t0}
/* caixa escondida atrás das paredes? (x0,z0,x1,z1 no chão, top = altura do topo) */
function occrHidden(x0,z0,x1,z1,top){if(!OCR.fanOK)return false;const e=OCR.eye,ex=e.x,ez=e.z;
 if(ex>x0-2&&ex<x1+2&&ez>z0-2&&ez<z1+2)return false;
 const dx=Math.max(x0-ex,0,ex-x1),dz=Math.max(z0-ez,0,ez-z1),dmin=Math.hypot(dx,dz);if(dmin<OCR.EYE_R+6||dmin>OCR.MAXR)return false;
 const fx=Math.max(Math.abs(x0-ex),Math.abs(x1-ex)),fz=Math.max(Math.abs(z0-ez),Math.abs(z1-ez)),dmax=Math.hypot(fx,fz);
 /* faixa angular da caixa em relação ao centro do leque */
 let amin=1e9,amax=-1e9;const yaw=OCR.yaw;
 for(let c=0;c<4;c++){const x=c&1?x1:x0,z=c&2?z1:z0;let a=Math.atan2(z-ez,x-ex)-yaw;a=(a+Math.PI*3)%(Math.PI*2)-Math.PI;if(a<amin)amin=a;if(a>amax)amax=a}
 if(amax-amin>Math.PI)return false;const r0=Math.floor((amin-OCR.a0)/OCR.da),r1=Math.ceil((amax-OCR.a0)/OCR.da);if(r0<0||r1>OCR.RAYS-1)return false;
 const ey=e.y,st=top>=ey?(top-ey)/dmin:(top-ey)/dmax;
 /* última amostra antes da caixa (2 m de folga) */
 const D=OCR.D;let k=-1;const lim=dmin-2;let lo=0,hi=OCR.K-1;while(lo<=hi){const m=(lo+hi)>>1;if(D[m]<=lim){k=m;lo=m+1}else hi=m-1}if(k<0)return false;
 const cum=OCR.cum,K=OCR.K;for(let r=r0;r<=r1;r++)if(cum[r*K+k]<=st+.002)return false;return true}
/* chunk (chamado pelo cullChunks) */
function occrChunk(ch){if(!OCR.fanOK)return false;const h=occrHidden(ch.x0,ch.z0,ch.x1,ch.z1,(ch.y1||60)+2);if(h)OCR.stats.chunks++;return h}
/* carros e pedestres: camada 2 (a câmera principal não vê; a do sol vê) */
function occrSet(root,h){if(root._ocrH===h)return;root._ocrH=h;
 root.traverse(o=>{if(h){if(o._ocrM!==undefined)return;if(o.userData._dkL!==undefined||(o.layers.mask&(1<<30)))return;o._ocrM=o.layers.mask;o.layers.mask=OCR.BIT}
  else if(o._ocrM!==undefined){if(o.layers.mask===OCR.BIT)o.layers.mask=o._ocrM;else if(o.userData._dkL===OCR.BIT)o.userData._dkL=o._ocrM;o._ocrM=undefined}})}
function occrActors(){const S0=OCR.stats;S0.cars=0;S0.peds=0;const ok=OCR.fanOK;
 for(const c of vehicles){const g=c.g;if(!g)continue;let h=false;
  if(ok&&g.visible&&g.parent&&c!==PL.car&&!(PL.car&&PL.car.trailer===c)){const x=g.position.x,z=g.position.z,R=(c.len||5)*.6+1.2;h=occrHidden(x-R,z-R,x+R,z+R,g.position.y+(c.h||2.2)+1.5)}
  if(h)S0.cars++;if(h||g._ocrH)occrSet(g,h)}
 for(const p of peds){const s=p.sp;if(!s)continue;let h=false;
  if(ok&&s.visible&&s.parent&&!p.main){const x=s.position.x,z=s.position.z;h=occrHidden(x-.6,z-.6,x+.6,z+.6,s.position.y+1.6)}
  if(h)S0.peds++;if(h||s._ocrH)occrSet(s,h)}}
function occrClearActors(){for(const c of vehicles)if(c.g&&c.g._ocrH)occrSet(c.g,false);for(const p of peds)if(p.sp&&p.sp._ocrH)occrSet(p.sp,false)}
/* ganchos */
{const f0=cullChunks;cullChunks=function(){OCR.stats.chunks=0;try{occrBegin()}catch(e){console.warn('[ocr]',e);OCR.on=false}return f0.apply(this,arguments)}}
{const f0=render;render=function(){try{if(OCR.on&&OCR.fanOK)occrActors();else if(OCR.wasOn)occrClearActors();OCR.wasOn=OCR.on&&OCR.fanOK}catch(e){console.warn('[ocr]',e);OCR.on=false;occrClearActors()}return f0.apply(this,arguments)}}
/* colisor de prédio que sumiu (demolição/interior) → refaz o mapa */
setInterval(()=>{if(!OCR.ready||!played)return;let d=0;for(const b of colliders)if(b&&b.kind==='bld'&&b.dead&&b.top>=4)d++;if(d!==OCR.nDead)occrBuild()},3000);
try{sun.shadow.camera.layers.enable(2)}catch(e){} /* carro escondido continua com sombra */
/* DEBUG (regra v1 r58): tempo no medidor de CPU */
try{if(typeof dkWrap==='function'){dkWrap('occrBegin',['Culling de rua (raios)','Street culling (rays)']);dkWrap('occrActors',['Culling de rua (carros e pedestres)','Street culling (cars and pedestrians)'])}}catch(e){}
/* teste seletivo do benchmark (js/70): mede quanto cada otimização ajuda (ganho NEGATIVO = desligar piora = ela ajuda) */
{const f0=bselBuild;bselBuild=function(){const L=f0.apply(this,arguments);
  L.push({kind:'fn',k:'ocr',name:dkT('Culling de rua na CPU · desligar','CPU street culling · turn off'),grp:dkT('otimização','optimization'),set:off=>{OCR.on=!off;if(off)occrClearActors()}});
  L.push({kind:'fn',k:'osort',name:dkT('Recortados depois dos sólidos · desligar','Cut-outs after solids · turn off'),grp:dkT('otimização','optimization'),set:off=>{OSORT.on=!off}});
  L.push({kind:'fn',k:'mxf',name:dkT('Matrizes só quando mexe · desligar','Matrices only on change · turn off'),grp:dkT('otimização','optimization'),set:off=>{MXF.on=!off}});
  return L}}
{const f0=bselApply;bselApply=function(test,off){if(test.kind==='fn'){try{test.set(off)}catch(e){console.warn('[bsel]',e)}return}return f0.apply(this,arguments)}}
{const f0=bselRestore;bselRestore=function(){OCR.on=true;MXF.on=true;if(typeof OSORT!=='undefined')OSORT.on=true;return f0.apply(this,arguments)}} /* cancelado no meio de um desses testes */
/* v1 r68 (ideia do Palermo Drive, src/engine-lean.js): ordem dos opacos = a do three (grupo, renderOrder, programa, material,
   profundidade), mas os RECORTADOS (alphaTest: folhas, grades, sprites) vão depois dos sólidos do mesmo renderOrder. GPU de
   celular (principalmente iPhone, que esconde superfície antes de pintar) só pinta pixel sólido que fica na frente; um pixel que
   pode ser descartado é pintado onde nada sólido desenhado antes está na frente. Material com userData.keepOrder fica onde o three
   põe. Desligar: OSORT.on=false. */
const OSORT={on:true,kind:[]};
function osortKind(m){const k=OSORT.kind[m.id];if(k)return k;return OSORT.kind[m.id]=(m.alphaTest>0&&!(m.userData&&m.userData.keepOrder))?2:1}
renderer.setOpaqueSort((a,b)=>{
 if(a.groupOrder!==b.groupOrder)return a.groupOrder-b.groupOrder;
 if(a.renderOrder!==b.renderOrder)return a.renderOrder-b.renderOrder;
 if(OSORT.on){const ka=osortKind(a.material),kb=osortKind(b.material);if(ka!==kb)return ka-kb}
 if(a.program!==b.program)return a.program.id-b.program.id;
 if(a.material.id!==b.material.id)return a.material.id-b.material.id;
 if(a.z!==b.z)return a.z-b.z;
 return a.id-b.id});
