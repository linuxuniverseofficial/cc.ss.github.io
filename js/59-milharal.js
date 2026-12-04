'use strict';
/* v4 r84 · MILHARAL (pedido do José): lotes rurais marcados em generateCity (city.cornLots, f.corn) viram terra arada
   (buildChunk: laje, terra, sulcos e espantalho) e aqui recebem o milho.
   - 1 InstancedMesh por lote em city.group, material Lambert com cor por vértice (compartilhado, cached) → compilado no
     warmCityGPU junto com a cidade (mesmo padrão dos caixas eletrônicos). Sem sombra projetada.
   - Pé de milho ≈ 24 triângulos: caule de 3 faces, 3 folhas, espiga = 2 cones de base oposta, pendão no topo.
   - Ordem das instâncias por fileira → o balanço só reenvia o trecho mexido (updateRange).
   - Balanço: quem passa (a pé ou de carro) empurra os pés por perto; mola volta devagar. Não quebra, sem colisor.
   - Corte manual: lote longe (>CORN_FAR) ou fora da tela fica invisível. Point Haze: sem milho. */
const CORN={lots:[],mat:null,matKey:'',tmpM:new THREE.Matrix4(),tmpQ:new THREE.Quaternion(),tmpQ2:new THREE.Quaternion(),tmpP:new THREE.Vector3(),tmpS:new THREE.Vector3(1,1,1),up:new THREE.Vector3(0,1,0),ax:new THREE.Vector3(),fr:new THREE.Frustum(),pm:new THREE.Matrix4(),box:new THREE.Box3()};
const CORN_FAR=230;
/* r122 (José): fileira de pés a cada 2 sulcos da terra arada (CORN_ROW do js/10) — milharal espaçado, de baixa densidade */
const CORN_ROWP=CORN_ROW; /* r123: de volta a 1 fileira por sulco (r122: 2 sulcos) */
const CORN_IMP=false; /* r123: true = pé-impostor (js/78; ~4,5× mais pesado na GPU) */
function cornPalette(){const st=S.style;
 if(st==='inverted')return{stalk:'#4e4a3a',leaf:'#5a5440',leaf2:'#4a4434',husk:'#6a6248',ear:'#7a6a44',tas:'#6e6450'};
 if(STYLES[st]&&STYLES[st].synth)return{stalk:'#2a6a5e',leaf:'#2f7d6a',leaf2:'#25604f',husk:'#4f8a5a',ear:'#e0a43a',tas:'#c99a6a'};
 return{stalk:'#4c7424',leaf:'#57852b',leaf2:'#41691d',husk:'#8a9846',ear:'#d9a83a',tas:'#b8985a'}} /* v5 r14 (José): mais escuro (antes #6b9a34/#7fae3e/#5f8f2c…) */
/* geometria de 1 pé (base no 0,0,0, altura ~2,2 m) */
/* v5 r14 (José: "nada liso"): textura do pé de milho (multiplica a cor por vértice). Metade esquerda (u 0–.5) = folha/caule:
   nervuras no comprimento, nervura central clara, borda mais escura, pintinhas; metade direita = grãos da espiga. 64×128, cached. */
function cornTex(){if(CORN.tex)return CORN.tex;const W=64,H=128,c=cv(W,H),g=c.getContext('2d'),im=g.createImageData(W,H),d=im.data,rnd=mulberry32(0x5c0ffee);
 const col=[];for(let x=0;x<32;x++)col.push(.86+rnd()*.14);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v;
  if(x<32){const u=x/31,edge=Math.min(u,1-u),mid=Math.abs(u-.5);v=col[x]*(.82+.18*Math.min(1,edge*7))+(mid<.06?.1:0)+(rnd()-.5)*.07;if(x%4===1)v*=.93;if(rnd()<.012)v*=.78}
  else{const kx=(x-32)%5,ky=y%6,inK=kx>0&&kx<4&&ky>0&&ky<5;v=inK?.95+(rnd()-.5)*.1-(kx===3||ky===4?.12:0):.55}
  v=Math.max(0,Math.min(1,v));const i=(y*W+x)*4;d[i]=d[i+1]=d[i+2]=Math.round(v*255);d[i+3]=255}
 g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=2;CORN.tex=t;return t}
function cornGeo(pal){const P=[],C=[],UV=[],UVOF=new Map(),col=h=>new THREE.Color(h);
 const tri=(a,b,c,k)=>{P.push(...a,...b,...c);for(const q of [a,b,c]){const m=UVOF.get(q);if(m)UV.push(m[0],m[1]);else UV.push(.04+.42*((Math.atan2(q[2],q[0])/6.2832+1)%1),Math.min(1,q[1]/4.8))}for(let i=0;i<3;i++)C.push(k.r,k.g,k.b)};
 const quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k)},tri2=(a,b,c,k)=>{tri(a,b,c,k);tri(a,c,b,k)},quad2=(a,b,c,d,k)=>{tri2(a,b,c,k);tri2(a,c,d,k)}; /* folha fina: as 2 faces, com a mesma normal 'para cima' (material de uma face só = mesmo programa dos caixas eletrônicos) */
 const cs=col(pal.stalk),cl=col(pal.leaf),cl2=col(pal.leaf2),ch=col(pal.husk),ce=col(pal.ear),ct=col(pal.tas);
 /* caule: prisma de 3 faces afinando */
 /* v1 r123 (José): de volta ao modelo 3D (o impostor do milho pesava ~4,5× mais: pé fino e vazado = dezenas de quadrados
    transparentes por pixel). Agora com o DOBRO da altura e folhas maiores e em maior número, para fechar a visão dentro do milharal. */
 const H=4.1,r0=.07,r1=.03;for(let i=0;i<3;i++){const a0=i/3*6.2832,a1=(i+1)/3*6.2832;
  quad([Math.cos(a0)*r0,0,Math.sin(a0)*r0],[Math.cos(a1)*r0,0,Math.sin(a1)*r0],[Math.cos(a1)*r1,H,Math.sin(a1)*r1],[Math.cos(a0)*r1,H,Math.sin(a0)*r1],cs)}
 /* folhas: tiras arqueadas (2 triângulos cada + ponta) saindo do caule em alturas e direções diferentes */
 const leaf=(y,ang,len,k)=>{const dx=Math.cos(ang),dz=Math.sin(ang),px=-dz*.13,pz=dx*.13;
  const a=[px,y,pz],b=[-px,y,-pz],m1=[dx*len*.55+px*.9,y+.5,dz*len*.55+pz*.9],m2=[dx*len*.55-px*.9,y+.5,dz*len*.55-pz*.9],tip=[dx*len,y+.05,dz*len];
  UVOF.set(a,[.03,.02]);UVOF.set(b,[.47,.02]);UVOF.set(m1,[.05,.6]);UVOF.set(m2,[.45,.6]);UVOF.set(tip,[.25,.99]);
  quad(a,b,m2,m1,k);tri(m1,m2,tip,k)}; /* r125: uma face só (material DoubleSide com a normal sem virar): 3 triângulos por folha (antes 6) */
 leaf(.5,.3,1.45,cl);leaf(1.05,2.4,1.5,cl2);leaf(1.6,4.3,1.45,cl);leaf(2.2,1.2,1.35,cl2);leaf(2.8,3.3,1.2,cl);leaf(3.3,5.3,.95,cl2); /* r125: 6 folhas */
 /* espiga: 2 cones de base oposta (losango de 4 lados), inclinada para fora */
 const ey=2.1,ex=.12,eh=.26,er=.08;const top=[ex+.05,ey+eh,0],bot=[ex-.02,ey-eh,0];
 /* r125: espiga = 2 losangos cruzados (4 triângulos; antes 8) */
 for(const q of [[1,0],[0,1]]){const w=[ex+q[1]*er,ey,q[0]*er],w2=[ex-q[1]*er,ey,-q[0]*er];UVOF.set(w,[.52,.5]);UVOF.set(w2,[.88,.5]);UVOF.set(top,[.76,.98]);UVOF.set(bot,[.76,.02]);tri(w,w2,top,ce);tri(w2,w,bot,ch)}
 /* pendão: 3 hastes finas abertas no topo */
 for(let i=0;i<3;i++){const a=i/3*6.2832+.4,dx=Math.cos(a)*.3,dz=Math.sin(a)*.3;tri([-.02,H,0],[.02,H,0],[dx,H+.5,dz],ct)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.computeVertexNormals();
 /* normais "para cima" suavizadas: folha fina iluminada igual dos dois lados (sem preto no verso) */
 const n=g.attributes.normal;for(let i=0;i<n.count;i++){const y=n.getY(i);n.setXYZ(i,n.getX(i)*.45,Math.abs(y)*.4+.75,n.getZ(i)*.45)}g.computeBoundingSphere();return g}
/* v1 r124 (José — regra v1 r28: todo objeto com PBR): pé 3D em MeshStandard. Rugosidade/relevo/oclusão da própria textura de nervuras
   (pbrFromCanvas + mapPbrPatch do js/64, mesma chave sfOn das superfícies); oclusão pela altura no pé (base e miolo da touceira mais
   escuros) e folha fosca. Compila no loading junto com a cidade (o milharal entra no city.group). */
function cornPbrMat(){const m=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,map:cornTex(),roughness:.84,metalness:0});
 m.onBeforeCompile=sh=>{sh.vertexShader='varying float vCy;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCy=position.y/4.1;');
  sh.fragmentShader='varying float vCy;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=mix(.5,1.,smoothstep(.0,.55,vCy));')
   .replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = gl_FrontFacing \? 1\.0 : - 1\.0;/,'float faceDirection = 1.0;')) /* r125: folha de uma face, iluminada igual dos dois lados */
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+(.5-dot(diffuseColor.rgb,vec3(.3,.59,.11)))*.25,.62,.95);')};
 m.customProgramCacheKey=()=>'cornStd2';
 try{if(typeof pbrFromCanvas==='function'&&typeof mapPbrPatch==='function'){const pb=pbrFromCanvas(cornTex().image,{height:pbrLumHeight,mx:.01,my:.02,depth:.03,soft:1,wrap:true,occ:.7});mapPbrPatch(m,{value:pb})}}catch(e){console.warn('PBR milho',e)}
 return m}
function cornClear(){for(const L of CORN.lots){if(L.mesh){if(L.mesh.parent)L.mesh.parent.remove(L.mesh);if(!L.mesh.userData.cornImp)L.mesh.geometry.dispose()}}CORN.lots.length=0} /* o quadrado do impostor é compartilhado */
function cornBuildAll(){cornClear();if(city.haze||!city.cornLots||!city.cornLots.length||!city.group)return;
 const pal=cornPalette(),key=S.style;
 /* v1 r109: pé de milho = impostor (foto de um pé detalhado do tools/arvores, js/78) no lugar do modelo de 24 triângulos; mesma física
    (balança, amassa e levanta: a rotação completa vem da instanceMatrix). Sem atlas carregado: volta ao modelo antigo. */
 const IMPC=CORN_IMP&&typeof timpCornMat==='function'&&typeof TIMP!=='undefined'&&TIMP.on&&TIMP.tex.milho&&TIMP.tex.milho.a;
 CORN.imp=!!IMPC;if(IMPC){CORN.mat=timpCornMat();const tt=CORN.mat.userData.cornU.tTint.value;if(S.style==='inverted')tt.set(.62,.56,.42);else if(STYLES[S.style]&&STYLES[S.style].synth)tt.set(.45,.8,.85);else tt.set(.95,.95,.92)}
 else if(!CORN.mat||CORN.mat.userData.cornU){CORN.mat=CORN.matOld||(CORN.matOld=cornPbrMat());CORN.mat.userData.cached=true} /* v1 r124: PBR (regra v1 r28) */
 const lite=typeof MOB_LITE!=='undefined'&&MOB_LITE,step=(lite?1.3:1.05); /* r126 (José): ~1/3 menos pés (r123: .72) — por dentro continua fechado */
 for(const ri of city.cornLots){const f=city.info[ri],r=city.rects[ri];if(!f||!f.corn||!r)continue;
  const rng=mulberry32((f.seed^0x0c0a11)>>>0),bx0=r[0],bz0=r[1],bx1=r[2],bz1=r[3],along=(bx1-bx0)>=(bz1-bz0),m=CORN_M;
  const a0=(along?bx0:bz0)+m+.3,a1=(along?bx1:bz1)-m-.3,c0=(along?bz0:bx0)+m,c1=(along?bz1:bx1)-m;
  /* v1 r128 (José): torre de alta tensão dentro do milharal → clareira em volta da base e um CAMINHO sem milho (2,6 m) da torre até um
     dos 4 lados do quarteirão, sorteado pela seed do lote + posição da torre (rng próprio: não mexe no resto). */
  const clr=[];if(city.pylons)for(const t of city.pylons.towers){if(t.x<bx0||t.x>bx1||t.z<bz0||t.z>bz1)continue;const sd=Math.floor(mulberry32((f.seed^Math.round(t.x*7.3+t.z*13.7))>>>0)()*4),w=1.3;
   clr.push([t.x-3.4,t.z-3.4,t.x+3.4,t.z+3.4]);clr.push(sd===0?[bx0,t.z-w,t.x,t.z+w]:sd===1?[t.x,t.z-w,bx1,t.z+w]:sd===2?[t.x-w,bz0,t.x+w,t.z]:[t.x-w,t.z,t.x+w,bz1])}
  const byRow=[];let row=0;
  for(let v=c0+CORN_ROWP/2;v<c1;v+=CORN_ROWP,row++){const pts=[];byRow.push(pts);
   for(let u=a0+rng()*step;u<a1;u+=step*(.85+rng()*.3)){const x=along?u:v+(rng()-.5)*.18,z=along?v+(rng()-.5)*.18:u;
    if(f.cornScare&&Math.hypot(x-f.cornScare[0],z-f.cornScare[1])<1.3){rng();rng();continue}
    let hit=false;for(const c of query(x,z,2)){if(c.dead)continue;if(x>c.x0-.25&&x<c.x1+.25&&z>c.z0-.25&&z<c.z1+.25){hit=true;break}}
    const s=.82+rng()*.36,yaw=rng()*6.2832,br=.82+rng()*.3;if(hit)continue;if(clr.length&&clr.some(q=>x>q[0]&&x<q[2]&&z>q[1]&&z<q[3]))continue;pts.push({x,z,s,yaw,br,row})}}
  /* LOD por quantidade: fileiras 0,4,8… primeiro, depois 2,6,10…, depois as ímpares; cada fileira continua contígua (balanço) */
  const pts=[],rows=new Array(byRow.length),lod=[0,0];
  for(const g of [0,2,1])for(let i=0;i<byRow.length;i++){if(g===1?i%2!==1:i%4!==g)continue;rows[i]=[pts.length,pts.length+byRow[i].length];pts.push(...byRow[i])}
  {let n=0;for(let i=0;i<byRow.length;i+=4)n+=byRow[i].length;lod[1]=n;for(let i=2;i<byRow.length;i+=4)n+=byRow[i].length;lod[0]=n}
  if(!pts.length)continue;
  const mesh=new THREE.InstancedMesh(IMPC?timpQuad():cornGeo(pal),CORN.mat,pts.length);if(IMPC)mesh.userData.cornImp=true;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const col=new THREE.Color(),VA=typeof vegAut==='function';for(let i=0;i<pts.length;i++){const p=pts[i];cornMatrix(p,0,0);mesh.setMatrixAt(i,CORN.tmpM);col.setScalar(p.br);
   if(VA){const A=Math.min(1,vegAut(p.x,p.z)/.6);if(A>0){const d=(p.yaw*3.7)%1;col.r*=1+(.3+.08*d)*A;col.g*=1-.04*A;col.b*=1-(.5+.06*d)*A}} /* v1 r117: milho seco (amarelo palha) perto da indústria, no degradê da grama */
   mesh.setColorAt(i,col)}
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.castShadow=false;mesh.receiveShadow=true;mesh.name='cornField';
  city.group.add(mesh);
  CORN.lots.push({ri,mesh,pts,rows,lod,along,a0,c0,step,x0:bx0,z0:bz0,x1:bx1,z1:bz1,act:new Map(),flat:new Map(),fScan:0,rising:0,key})}}
/* matriz de um pé com inclinação (tx,tz = vetor de inclinação em radianos, no plano do chão) */
function cornMatrix(p,tx,tz){const K=CORN,t=Math.hypot(tx,tz);K.tmpQ.setFromAxisAngle(K.up,p.yaw);
 if(t>1e-4){K.ax.set(tz/t,0,-tx/t);K.tmpQ2.setFromAxisAngle(K.ax,-t);K.tmpQ.premultiply(K.tmpQ2)}
 /* v1 r113: deitado, 1 pé em cada 2 some aos poucos (encolhe entre 63° e 80°): o tapete de pés deitados se sobrepunha demais (GPU) */
 let sk=1;const wq=K.imp?.75:1;if(K.imp&&t>1.1&&((p.yaw*997)%2)<1)sk=1-.999*Math.min(1,(t-1.1)/.3);
 K.tmpP.set(p.x,.24,p.z);K.tmpS.set(p.s*sk*wq,p.s*sk*(.92+.16*((p.yaw*7)%1)),p.s*sk*wq); /* r122: pé mais esbelto (largura 75%): quadrado menor na tela */K.tmpM.compose(K.tmpP,K.tmpQ,K.tmpS);return K.tmpM}
/* empurrão: pés num raio rad em volta de (x,z) inclinam para longe, força k (0..1) */
function cornPush(L,x,z,rad,k){const r2=rad*rad,cv=L.along?z:x,cu=L.along?x:z;
 const i0=Math.max(0,Math.floor((cv-rad-L.c0)/CORN_ROWP-.5)),i1=Math.min(L.rows.length-1,Math.ceil((cv+rad-L.c0)/CORN_ROWP));
 for(let i=i0;i<=i1;i++){const[s,e]=L.rows[i];for(let j=s;j<e;j++){const p=L.pts[j],pu=L.along?p.x:p.z;if(pu<cu-rad)continue;if(pu>cu+rad)break;
  const dx=p.x-x,dz=p.z-z,d2=dx*dx+dz*dz;if(d2>r2)continue;if(L.flat.has(j))continue;const d=Math.sqrt(d2)||.01,f=(1-d/rad)*k;
  let a=L.act.get(j);if(!a){a={tx:0,tz:0,vx:0,vz:0};L.act.set(j,a)}a.vx+=dx/d*f*9;a.vz+=dz/d*f*9}}}
/* v5 r13 (José): carro AMASSA o milho até o chão (dá para desenhar padrões). Pés dentro do retângulo do carro deitam no sentido
   em que ele anda (CORN_FLAT rad ≈ rente ao solo) e ficam assim 5 min (CORN_HOLD=300 s, José v1 r112; antes 60 s); depois levantam devagar (CORN_RISE s).
   L.flat: j → {fx,fz,t0 (simT do amasso),k (0..1 = quanto ainda está deitado)}. Fase parada não custa nada por quadro
   (só uma varredura dos timers a cada .5 s); só os pés amassando agora ou levantando reenviam matriz. */
const CORN_FLAT=1.47,CORN_HOLD=300,CORN_RISE=24;
function cornFlatten(L,c,dirx,dirz,ch){const t=c.t||{L:4.4,W:1.9},hl=t.L/2+.1,hw=t.W/2+.12,rad=Math.hypot(hl,hw),ca=Math.cos(c.a),sa=Math.sin(c.a),cv=L.along?c.z:c.x,cu=L.along?c.x:c.z;
 const i0=Math.max(0,Math.floor((cv-rad-L.c0)/CORN_ROWP-.5)),i1=Math.min(L.rows.length-1,Math.ceil((cv+rad-L.c0)/CORN_ROWP));
 for(let i=i0;i<=i1;i++){const[s,e]=L.rows[i];for(let j=s;j<e;j++){const p=L.pts[j],pu=L.along?p.x:p.z;if(pu<cu-rad)continue;if(pu>cu+rad)break;
  const dx=p.x-c.x,dz=p.z-c.z,lx=dx*ca+dz*sa,lz=-dx*sa+dz*ca;if(Math.abs(lx)>hl||Math.abs(lz)>hw)continue;
  const o=L.flat.get(j);if(o&&o.k>.98){o.t0=simT;continue}
  const n={fx:dirx*CORN_FLAT,fz:dirz*CORN_FLAT,t0:simT,k:1};L.flat.set(j,n);L.act.delete(j);cornMatrix(p,n.fx,n.fz);L.mesh.setMatrixAt(j,CORN.tmpM);ch.ix.push(j)}}}
function cornTick(dt){if(!CORN.lots.length)return;dt=Math.min(dt,.05);
 const cam=camera,K=CORN;K.pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);K.fr.setFromProjectionMatrix(K.pm);
 const pc=PL.car||PL,inv=S.style==='inverted',far2=CORN_FAR*CORN_FAR,show=!PL.inside;
 for(const L of K.lots){const cx=Math.max(L.x0,Math.min(L.x1,cam.position.x)),cz=Math.max(L.z0,Math.min(L.z1,cam.position.z)),dd=(cx-cam.position.x)**2+(cz-cam.position.z)**2;
  K.box.min.set(L.x0,0,L.z0);K.box.max.set(L.x1,3,L.z1);L.mesh.visible=show&&dd<far2&&K.fr.intersectsBox(K.box);
  {const lite=typeof MOB_LITE!=='undefined'&&MOB_LITE,d=Math.sqrt(dd);L.mesh.count=d<(lite?30:42)?L.pts.length:d<(lite?75:100)?L.lod[0]:L.lod[1]} /* r126: LOD mais cedo (r121: 50/120) */
  const CH={ix:[]};
  const near=Math.hypot(pc.x-(L.x0+L.x1)/2,pc.z-(L.z0+L.z1)/2)<Math.max(L.x1-L.x0,L.z1-L.z0)*.75+20;
  if(near&&show){/* jogador a pé */
   if(!PL.car&&!PL.dead){const sp=Math.hypot(PL.vx||0,PL.vz||0);if(pc.x>L.x0&&pc.x<L.x1&&pc.z>L.z0&&pc.z<L.z1)cornPush(L,pc.x,pc.z,.9,clamp(.25+sp*.08,0,.6)*dt*6)}
   /* carros (do jogador e trânsito) que passam por dentro */
   for(const c of carsNear((L.x0+L.x1)/2,(L.z0+L.z1)/2,Math.max(L.x1-L.x0,L.z1-L.z0)*.75)){if(!c.alive&&c.alive!==undefined)continue;if(c.x<L.x0||c.x>L.x1||c.z<L.z0||c.z>L.z1)continue;
    const sp=Math.abs(c.fwd||Math.hypot(c.vx||0,c.vz||0));if(sp<.5)continue;
    /* em volta balança (como antes); embaixo do carro amassa, deitando no sentido do movimento */cornPush(L,c.x,c.z,(c.t&&c.t.W?c.t.W*.6:1.1)+.9,clamp(sp*.05,.15,1)*dt*6);
    {const v=Math.hypot(c.vx||0,c.vz||0),dx=v>.3?c.vx/v:Math.cos(c.a)*Math.sign(c.fwd||1),dz=v>.3?c.vz/v:Math.sin(c.a)*Math.sign(c.fwd||1);cornFlatten(L,c,dx,dz,CH)}}}
  /* amassados: varre os timers a cada .5 s; levantando = interpola até o prumo */
  if(L.flat.size&&((L.fScan-=dt)<=0||L.rising)){L.fScan=.5;let rising=0;for(const [j,o] of L.flat){const age=simT-o.t0;if(age<CORN_HOLD)continue;const k=1-Math.min(1,(age-CORN_HOLD)/CORN_RISE),e=k*k*(3-2*k);
    if(k<=0){L.flat.delete(j);cornMatrix(L.pts[j],0,0)}else{rising++;o.k=k;cornMatrix(L.pts[j],o.fx*e,o.fz*e)}L.mesh.setMatrixAt(j,K.tmpM);CH.ix.push(j)}L.rising=rising}
  if(!L.act.size){cornFlush(L,CH.ix);continue}
  /* mola: volta ao prumo; teto de inclinação ~35° (não quebra) */
  for(const [j,a] of L.act){if(L.flat.has(j)){L.act.delete(j);continue}a.vx-=a.tx*26*dt;a.vz-=a.tz*26*dt;const dm=Math.exp(-4.2*dt);a.vx*=dm;a.vz*=dm;a.tx+=a.vx*dt;a.tz+=a.vz*dt;
   const t=Math.hypot(a.tx,a.tz);if(t>.6){a.tx*=.6/t;a.tz*=.6/t}
   if(t<.002&&Math.abs(a.vx)+Math.abs(a.vz)<.01){a.tx=a.tz=0;L.act.delete(j)}
   cornMatrix(L.pts[j],a.tx,a.tz);L.mesh.setMatrixAt(j,K.tmpM);CH.ix.push(j)}
  cornFlush(L,CH.ix)}}
/* v1 r118: reenvio só dos pés mexidos, em faixas. Antes ia UMA faixa do menor ao maior índice mexido; como as fileiras vizinhas ficam em
   grupos de LOD diferentes (0,4,8… / 2,6… / ímpares), a faixa pegava quase o lote inteiro (~1 MB por quadro andando no milharal). */
function cornFlush(L,ix){if(!ix.length)return;ix.sort((a,b)=>a-b);const u=L.mesh.instanceMatrix;u.clearUpdateRanges();let s=ix[0],e=s,n=0;
 for(let k=1;k<=ix.length;k++){const j=k<ix.length?ix[k]:-1;if(j>=0&&j<=e+6){if(j>e)e=j;continue}u.addUpdateRange(s*16,(e-s+1)*16);n++;if(j<0)break;s=e=j}
 if(n>160){u.clearUpdateRanges();u.addUpdateRange(ix[0]*16,(ix[ix.length-1]-ix[0]+1)*16)}u.needsUpdate=true}
{const f0=generateCity;generateCity=async function(){cornClear();const r=await f0.apply(this,arguments);try{cornBuildAll()}catch(e){console.error('[milharal]',e)}return r}}
{const f0=update;update=function(dt){const r=f0.apply(this,arguments);try{cornTick(dt)}catch(e){if(!CORN.err){CORN.err=1;console.error('[milharal]',e)}}return r}}
