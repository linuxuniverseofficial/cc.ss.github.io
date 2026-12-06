'use strict';
/* v1 r99 (José) · GRAMA: tufos de capim nas áreas verdes (parques, quintais, canteiros, faixa verde da orla, chão da roça),
   para o verde não ficar "liso".
   Onde nascem: no loading, logo depois de cada buildChunk (preloadCityRegions), grassScan(ch) sorteia pontos nos triângulos de chão
   marcados como grama pelo prepareSurfaceMesh (atributo surfaceKind = 1), virados para cima e fora de prédio e de objeto pequeno.
   Sorteio próprio (mulberry32 da seed + chunk): não toca no R() da cidade. Cada tufo tem um número 0..1 (giro e tamanho) e a cor do chão naquele lugar (o tufo fica da cor do gramado: seco, úmido, Synthwave, Mundo Invertido).
   Desenho: UMA malha (InstancedBufferGeometry: 3 cartões cruzados por tufo, 6 triângulos) com os tufos num raio em volta da câmera,
   refeita só quando a câmera anda 4 m. Vento, giro, tamanho e o encolher na borda do raio ficam no shader (Lambert + onBeforeCompile,
   compilado no loading pelo miscPreload: grassPreMesh). Normal para cima: o tufo acende igual ao chão. Não projeta sombra, recebe.
   Opção GRÁFICOS → GRAMA (0 desligada, 1 média, 2 alta) e degraus do AUTO. DEBUG: chave 'grama'. Desligar tudo: S.grassQ=0. */
const GRASS={mesh:null,mat:null,geo:null,base:null,cap:24000,lx:1e9,lz:1e9,lq:-1,lc:null,n:0,U:null,
 R:[0,30,45],D:[0,1.6,3],ON:true,ms:0,BAKE:true,PRE:40,KEEP:80,SLICE:1,bakeMs:0};
function grassTex(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=mulberry32(77123);g.clearRect(0,0,128,128);g.lineCap='round';
 /* folhas finas que afinam para cima, base escura e ponta clara (o tom vem da cor do chão, por instância) */
 for(let i=0;i<46;i++){const x=6+r()*116,h=60+r()*64,bend=(r()-.5)*26,w=2.2+r()*2.2,k=.84+r()*.2; /* r110: um pouco mais de contraste entre folhas; r107: tom mais uniforme (antes .75–1.1 com base escura = dois tons) */
  const gr=g.createLinearGradient(0,128,0,128-h);gr.addColorStop(0,'rgba('+Math.round(180*k)+','+Math.round(190*k)+','+Math.round(176*k)+',1)');gr.addColorStop(1,'rgba('+Math.round(236*k)+','+Math.round(242*k)+','+Math.round(222*k)+',1)');
  g.fillStyle=gr;g.beginPath();g.moveTo(x-w,128);g.quadraticCurveTo(x+bend*.4,128-h*.55,x+bend,128-h);g.quadraticCurveTo(x+bend*.4+w*.3,128-h*.55,x+w,128);g.closePath();g.fill()}
 return cardTexFromCanvas(c,2)}
/* r107: textura de recorte sem franja escura — o canvas guarda preto nos pixels transparentes e o mipmap mistura esse preto nas bordas
   (tufo de longe ficava bem mais escuro que o chão = 'dois tons'). Pixels transparentes recebem a cor média das folhas (alfa 0 mantido). */
function cardTexFromCanvas(c,aniso){const g=c.getContext('2d'),im=g.getImageData(0,0,c.width,c.height),d=im.data;let r=0,gg=0,b=0,n=0;
 for(let i=0;i<d.length;i+=4)if(d[i+3]>200){r+=d[i];gg+=d[i+1];b+=d[i+2];n++}if(n){r/=n;gg/=n;b/=n}
 for(let i=0;i<d.length;i+=4){const a=d[i+3];if(a<255){const k=a/255;d[i]=d[i]*k+r*(1-k);d[i+1]=d[i+1]*k+gg*(1-k);d[i+2]=d[i+2]*k+b*(1-k)}}
 const W=c.width,H=c.height,out=new Uint8Array(W*H*4);for(let y=0;y<H;y++)out.set(d.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4); /* linha de baixo primeiro (v=0), como a CanvasTexture virada */
 const t=new THREE.DataTexture(out,W,H,THREE.RGBAFormat);t.flipY=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=aniso||2;t.needsUpdate=true;return t}
function grassBaseGeo(){if(GRASS.base)return GRASS.base;const P=[],U=[],N=[],W=.55,H=.5;
 for(let k=0;k<3;k++){const a=k*Math.PI/3,cx=Math.cos(a)*W/2,cz=Math.sin(a)*W/2,v=[[-cx,0,-cz,0,0],[cx,0,cz,1,0],[cx,H,cz,1,1],[-cx,H,-cz,0,1]];
  for(const i of [0,1,2,0,2,3]){P.push(v[i][0],v[i][1],v[i][2]);U.push(v[i][3],v[i][4]);N.push(0,1,0)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
 return GRASS.base=g}
function grassMat(){if(GRASS.mat)return GRASS.mat;const U={gT:{value:0},gR:{value:34},gCam:{value:new THREE.Vector3()}};GRASS.U=U;
 const m=new THREE.MeshStandardMaterial({map:grassTex(),alphaTest:.5,side:THREE.DoubleSide,roughness:.92,metalness:0});m.userData.cached=true; /* r110: PBR (antes Lambert) */
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader='attribute vec4 gP;\nattribute vec3 gC;\nuniform float gT,gR;\nuniform vec3 gCam;\nvarying vec3 vGC;\n'+sh.vertexShader
   .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.0,1.0,0.0);')
   .replace('#include <begin_vertex>',`vGC=gC*(.76+.32*fract(gP.w*13.71))*(.86+.14*sin(gP.x*.23+1.3)*sin(gP.z*.19+.7)); /* r110: contraste de tom por tufo + manchas largas */
    float gA=gP.w*62.8318,gS=.7+.65*fract(gP.w*7.31),gD=length(gP.xz-gCam.xz),gK=clamp((gR-gD)/(gR*.3),0.0,1.0);
    float gc=cos(gA),gs=sin(gA);vec3 transformed=vec3(position.x*gc-position.z*gs,position.y,position.x*gs+position.z*gc)*gS*gK;
    float gh=position.y*position.y*gK;transformed.x+=gh*.22*sin(gT*1.6+gP.x*.31+gP.z*.17);transformed.z+=gh*.16*cos(gT*1.25+gP.z*.29-gP.x*.11);
    transformed+=gP.xyz;`);
  sh.fragmentShader='varying vec3 vGC;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float gAu=clamp((vGC.r/max(vGC.g,.001)-1.)*4.,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))*1.32),gAu);diffuseColor.rgb*=vGC;')
   /* r107: cartão de duas faces com normal para cima: o three invertia a normal no verso (DOUBLE_SIDED) = metade dos tufos acesa por baixo (escura) */
   .replace('#include <normal_fragment_begin>','float faceDirection=1.0;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
 m.customProgramCacheKey=()=>'grama3';return GRASS.mat=m}
function grassGeo(cap){const g=new THREE.InstancedBufferGeometry(),b=grassBaseGeo();for(const k in b.attributes)g.setAttribute(k,b.attributes[k]);
 const p=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4),c=new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3);p.setUsage(THREE.DynamicDrawUsage);c.setUsage(THREE.DynamicDrawUsage);
 g.setAttribute('gP',p);g.setAttribute('gC',c);g.instanceCount=0;return g}
/* malha de pré-compilação (miscPreload): mesmo material, 1 tufo */
function grassPreMesh(){const g=grassGeo(1);g.instanceCount=1;const m=new THREE.Mesh(g,preKeep(grassMat()));m.position.set(0,-500,0);m.frustumCulled=false;m.receiveShadow=true;return m}
function grassEnsure(){if(GRASS.mesh)return GRASS.mesh;GRASS.geo=grassGeo(GRASS.cap);const m=new THREE.Mesh(GRASS.geo,grassMat());m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;
 m.layers.set(1);m.userData.grass=true;scene.add(m);return GRASS.mesh=m}

/* ---------- triângulos de grama por chunk (loading) ----------
   Guarda só os TRIÂNGULOS verdes (posição + cor dos 3 vértices) e os retângulos que barram tufo; os pontos são sorteados na hora,
   só nos triângulos perto da câmera, com um sorteio fixo por triângulo (mesmo lugar toda vez). Memória: ~100 KB na cidade toda
   (guardar 1,2 milhão de pontos custaria ~35 MB). */
function grassScan(ch){if(!ch||ch.grass!==undefined)return;ch.grass=null;if(!ch.group||(typeof city!=='undefined'&&city.haze))return;
 const T=[],v0=new THREE.Vector3(),v1=new THREE.Vector3(),v2=new THREE.Vector3(),e1=new THREE.Vector3(),e2=new THREE.Vector3(),nn=new THREE.Vector3(),I4=new THREE.Matrix4();
 let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;ch.group.updateMatrixWorld(true);
 const F=[],PV=[],sandM=city.M&&city.M.sand,co=city.coast;
 const CV=[]; /* v1 r171: tampas (chão de outra coisa por cima da grama) */
 ch.group.traverse(o=>{if(!o.isMesh||!o.geometry)return;const G=o.geometry,K=G.attributes.surfaceKind,P=G.attributes.position,C=G.attributes.color;
  if(P&&!o.isInstancedMesh&&o!==ch.flatRoofMesh&&o!==ch.actorRoofMesh)grassCovScan(o,G,K,P,CV);const orla=!K&&sandM&&o.material===sandM&&co>=0&&typeof orlaMix==='function';if((!K&&!orla)||!P||!C)return;
  if(o===ch.flatRoofMesh||o===ch.actorRoofMesh)return;const idx=G.index,nt=idx?idx.count/3:P.count/3,mw=o.matrixWorld,ident=mw.equals(I4);
  for(let t=0;t<nt;t++){const a=idx?idx.getX(t*3):t*3,b=idx?idx.getX(t*3+1):t*3+1,c=idx?idx.getX(t*3+2):t*3+2;
   if(!orla&&K.getX(a)===2&&K.getX(b)===2&&K.getX(c)===2&&o!==ch.flatRoofMesh){v0.fromBufferAttribute(P,a);v1.fromBufferAttribute(P,b);v2.fromBufferAttribute(P,c);if(!ident){v0.applyMatrix4(mw);v1.applyMatrix4(mw);v2.applyMatrix4(mw)}
    if(v0.y>.17&&v0.y<.27&&Math.abs(v1.y-v0.y)<.02&&Math.abs(v2.y-v0.y)<.02)PV.push(v0.x,v0.z,v1.x,v1.z,v2.x,v2.z,v0.y);continue} /* v1 r106: calçada (para as árvores de rua do js/79) */
   if(!orla&&(K.getX(a)!==1||K.getX(b)!==1||K.getX(c)!==1))continue;
   v0.fromBufferAttribute(P,a);v1.fromBufferAttribute(P,b);v2.fromBufferAttribute(P,c);if(!ident){v0.applyMatrix4(mw);v1.applyMatrix4(mw);v2.applyMatrix4(mw)}
   if(orla){const cx=(v0.x+v1.x+v2.x)/3,cz=(v0.z+v1.z+v2.z)/3;if(Math.min(v0.y,v1.y,v2.y)<.15||outDist(cx,cz)>SAND0+.2||Math.min(orlaMix(v0.x,v0.z),orlaMix(v1.x,v1.z),orlaMix(v2.x,v2.z))>.97)continue} /* v1 r106: faixa grama→areia da orla */
   e1.subVectors(v1,v0);e2.subVectors(v2,v0);nn.crossVectors(e1,e2);const L=nn.length();if(L<.02||Math.abs(nn.y)/L<.9)continue;
   F.push(orla?1:(city.lake&&typeof lakeIn==='function'&&lakeIn((v0.x+v1.x+v2.x)/3,(v0.z+v1.z+v2.z)/3)?2:0));T.push(v0.x,v0.y,v0.z,v1.x,v1.y,v1.z,v2.x,v2.y,v2.z,C.getX(a),C.getY(a),C.getZ(a),C.getX(b),C.getY(b),C.getZ(b),C.getX(c),C.getY(c),C.getZ(c));
   x0=Math.min(x0,v0.x,v1.x,v2.x);x1=Math.max(x1,v0.x,v1.x,v2.x);z0=Math.min(z0,v0.z,v1.z,v2.z);z1=Math.max(z1,v0.z,v1.z,v2.z)}});
 if(PV.length)ch.pave=new Float32Array(PV);
 if(!T.length)return;
 const cov=grassCovLink(T,F,CV);if(!T.length)return;
 /* o que barra tufo: prédio, cadeia, lixeira e objeto pequeno ('rock' também é usado para caixas grandes de área: essas não barram) */
 const B=[];for(const q of (ch.cols||[]))if(!q.dead&&(q.kind==='bld'||q.kind==='jail'||q.kind==='bin'||(q.kind==='rock'&&(q.x1-q.x0)*(q.z1-q.z0)<40)))B.push(q.x0-.1,q.z0-.1,q.x1+.1,q.z1+.1);
 const cij=String(ch.key||'').split(',').map(Number);
 ch.grass={t:new Float32Array(T),f:new Uint8Array(F),n:T.length/18,b:new Float32Array(B),cv:cov.cv,co:cov.co,cl:cov.cl,x0,z0,x1,z1,h:((S.seed*2654435761)^((cij[0]|0)*73856093)^((cij[1]|0)*19349663))>>>0}}
/* v1 r171 (José: "aeroporto virou um matagal"): o aeroporto (e qualquer lote montado assim) tem UMA laje de grama embaixo do lote
   inteiro e a pista, o pátio, o heliponto e o estacionamento desenhados POR CIMA, uns milímetros acima. O grassScan via a laje inteira
   como gramado: tufos, mato (js/79) e enfeites (js/80) nasciam no asfalto. Agora cada triângulo de grama guarda as "tampas" que o
   cobrem: triângulo virado para cima que não é grama, mais alto que ela (até 35 cm), com pelo menos 2 m² (faixinha pintada não conta).
   Ponto sorteado embaixo de tampa = descartado (grassCov); triângulo todo embaixo de uma tampa só = nem entra. */
/* v1 r205 (José: "a porta da universidade tá cheia de mato na passagem"): a tampa só valia a partir de 17 cm de altura; o pátio da
   universidade tem a grama a 6 cm e o caminho de pedra a 14 cm, então o caminho não barrava nada. Piso mínimo da tampa agora é
   GRASS.COVY0 (7 cm); continua valendo só o que fica ACIMA da grama daquele triângulo (rua a 0 cm nunca tampa nada). */
GRASS.COVY0=.07;
function grassCovScan(o,G,K,P,CV){const idx=G.index,nt=idx?idx.count/3:P.count/3,mw=o.matrixWorld,ident=mw.elements[0]===1&&mw.elements[5]===1&&mw.elements[10]===1&&mw.elements[1]===0&&mw.elements[2]===0&&mw.elements[4]===0&&mw.elements[6]===0&&mw.elements[8]===0&&mw.elements[9]===0,ty=mw.elements[13];
 const v=GRASS._cv||(GRASS._cv=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()]);
 for(let t=0;t<nt;t++){const a=idx?idx.getX(t*3):t*3,b=idx?idx.getX(t*3+1):t*3+1,c=idx?idx.getX(t*3+2):t*3+2;
  if(K&&K.getX(a)===1&&K.getX(b)===1&&K.getX(c)===1)continue;
  if(ident){const y=P.getY(a)+ty;if(y<GRASS.COVY0||y>.75)continue}
  v[0].fromBufferAttribute(P,a);v[1].fromBufferAttribute(P,b);v[2].fromBufferAttribute(P,c);if(!ident){v[0].applyMatrix4(mw);v[1].applyMatrix4(mw);v[2].applyMatrix4(mw)}else{v[0].y+=ty;v[1].y+=ty;v[2].y+=ty;v[0].x+=mw.elements[12];v[1].x+=mw.elements[12];v[2].x+=mw.elements[12];v[0].z+=mw.elements[14];v[1].z+=mw.elements[14];v[2].z+=mw.elements[14]}
  const y=Math.min(v[0].y,v[1].y,v[2].y);if(y<GRASS.COVY0||y>.75||Math.max(v[0].y,v[1].y,v[2].y)-y>.02)continue;
  const ux=v[1].x-v[0].x,uz=v[1].z-v[0].z,wx=v[2].x-v[0].x,wz=v[2].z-v[0].z,ar=Math.abs(ux*wz-uz*wx)/2;if(ar<1)continue; /* metade de um retângulo de 2 m² */
  CV.push(Math.min(v[0].x,v[1].x,v[2].x),Math.min(v[0].z,v[1].z,v[2].z),Math.max(v[0].x,v[1].x,v[2].x),Math.max(v[0].z,v[1].z,v[2].z),y)}}
function grassCovLink(T,F,CV){const nc=CV.length/5,co=[0],cl=[],keepT=[],keepF=[],seen=new Set(),cv=[];let m=0;
 /* tira repetidas (os 2 triângulos de um retângulo têm a mesma caixa) */
 for(let i=0;i<nc;i++){const o=i*5,k=CV[o].toFixed(2)+','+CV[o+1].toFixed(2)+','+CV[o+2].toFixed(2)+','+CV[o+3].toFixed(2)+','+CV[o+4].toFixed(3);if(seen.has(k))continue;seen.add(k);cv.push(CV[o],CV[o+1],CV[o+2],CV[o+3],CV[o+4]);m++}
 const n=T.length/18;
 for(let k=0;k<n;k++){const o=k*18,tx0=Math.min(T[o],T[o+3],T[o+6]),tx1=Math.max(T[o],T[o+3],T[o+6]),tz0=Math.min(T[o+2],T[o+5],T[o+8]),tz1=Math.max(T[o+2],T[o+5],T[o+8]),ty0=Math.min(T[o+1],T[o+4],T[o+7]),ty1=Math.max(T[o+1],T[o+4],T[o+7]);
  const L=[];let full=false;
  for(let i=0;i<m;i++){const c=i*5;if(cv[c+4]<=ty0+.003||cv[c+4]>ty1+.35||cv[c+2]<=tx0||cv[c]>=tx1||cv[c+3]<=tz0||cv[c+1]>=tz1)continue;
   if(cv[c]<=tx0+.01&&cv[c+2]>=tx1-.01&&cv[c+1]<=tz0+.01&&cv[c+3]>=tz1-.01&&cv[c+4]>ty1+.003){full=true;break}L.push(i)}
  if(full)continue;for(let j=0;j<18;j++)keepT.push(T[o+j]);keepF.push(F[k]);for(const i of L)cl.push(i);co.push(cl.length)}
 T.length=0;for(const x of keepT)T.push(x);F.length=0;for(const x of keepF)F.push(x);
 return {cv:new Float32Array(cv),co:new Int32Array(co),cl:new Int32Array(cl)}}
/* ponto (x,y,z) do triângulo k de ch.grass está embaixo de uma tampa? */
function grassCov(g,k,x,y,z){if(!g||!g.co)return false;const c=g.cv,L=g.cl;for(let j=g.co[k];j<g.co[k+1];j++){const i=L[j]*5;if(x>c[i]&&x<c[i+2]&&z>c[i+1]&&z<c[i+3]&&c[i+4]>y+.003)return true}return false}
function grassScanAll(){if(!city||!city.chunks)return 0;let n=0;for(const ch of city.chunks.values()){if(ch.grass===undefined)grassScan(ch);if(ch.grass)n+=ch.grass.n}return n}

/* ---------- por quadro ---------- */
function grassTick(dt){const q=GRASS.ON?(S.grassQ|0):0;const m=GRASS.mesh;
 if(!q||typeof played==='undefined'||!played||PL.inside||!city||!city.chunks||city.haze){if(m)m.visible=false;GRASS.lq=-1;return}
 grassEnsure();GRASS.mesh.visible=true;const U=GRASS.U;U.gT.value+=Math.min(.1,dt||0);
 const cx=camera.position.x,cz=camera.position.z,R=GRASS.R[q]*(typeof MOB_LITE!=='undefined'&&MOB_LITE?.7:1);U.gR.value=R;U.gCam.value.set(cx,0,cz);
 grassPreBake(cx,cz,R,q); /* v1 r177: assa em fatias os chunks que estão chegando */
 if(GRASS.lq===q&&GRASS.lc===city&&Math.hypot(cx-GRASS.lx,cz-GRASS.lz)<4)return;
 GRASS._t0=performance.now();GRASS.lq=q;GRASS.lc=city;GRASS.lx=cx;GRASS.lz=cz;
 const RR=R+4,R2=RR*RR,P=GRASS.geo.attributes.gP,C=GRASS.geo.attributes.gC,pa=P.array,ca=C.array,cap=GRASS.cap,FAR=RR+GRASS.KEEP;let n=0;
 for(const ch of city.chunks.values()){const g=ch.grass;if(!g)continue;
  if(cx<g.x0-RR||cx>g.x1+RR||cz<g.z0-RR||cz>g.z1+RR){if(g.bk&&(cx<g.x0-FAR||cx>g.x1+FAR||cz<g.z0-FAR||cz>g.z1+FAR)){g.bk=null;g.bq=0;g.bw=null;g.bwq=0}continue}
  if(g.bq!==q||!GRASS.BAKE)grassBake(g,q);const B=g.bk,m=g.bn;
  for(let i=0;i<m&&n<cap;i++){const o=i*7,dx=B[o]-cx,dz=B[o+2]-cz;if(dx*dx+dz*dz>R2)continue;
   const po=n*4,co=n*3;pa[po]=B[o];pa[po+1]=B[o+1];pa[po+2]=B[o+2];pa[po+3]=B[o+3];ca[co]=B[o+4];ca[co+1]=B[o+5];ca[co+2]=B[o+6];n++}}
 GRASS.n=n;GRASS.geo.instanceCount=n;P.clearUpdateRanges();P.addUpdateRange(0,n*4);P.needsUpdate=true;C.clearUpdateRanges();C.addUpdateRange(0,n*3);C.needsUpdate=true;
 GRASS.ms=performance.now()-GRASS._t0}
/* v1 r177: GRAMA ASSADA POR CHUNK. Antes, a cada 4 m de câmera o grassTick sorteava de novo TODOS os tufos do raio (posição, cor,
   recorte de bloqueios, tampas e orla): 4–6 ms a cada ~6 quadros dirigindo. Agora cada chunk sorteia os tufos dele UMA vez (mesma
   semente por triângulo, mesma ordem → exatamente os mesmos tufos de antes) e guarda em g.bk [x,y,z,semente,r,g,b]; a troca de 4 m só
   filtra pela distância e copia. grassPreBake assa em fatias de até GRASS.SLICE ms por quadro os chunks que chegam a GRASS.PRE m do raio; chunk que se
   afasta mais que GRASS.KEEP m além do raio solta o que assou (memória). Desligar: GRASS.BAKE=false (volta ao sorteio a cada troca). */
function grassBake(g,q,until){if(g.bwq!==q){g.bw=[];g.bwk=0;g.bwq=q}const D=GRASS.D[q],t=g.t,bl=g.b,out=g.bw;
 for(let k=g.bwk;k<g.n;k++){if(until&&k>g.bwk&&performance.now()>until){g.bwk=k;return false} /* fatia: continua no próximo quadro */
  const o=k*18,ax=t[o],ay=t[o+1],az=t[o+2],bx=t[o+3],by=t[o+4],bz=t[o+5],qx=t[o+6],qy=t[o+7],qz=t[o+8];
  const e1x=bx-ax,e1y=by-ay,e1z=bz-az,e2x=qx-ax,e2y=qy-ay,e2z=qz-az,area=Math.abs(e1x*e2z-e1z*e2x)/2;
  const rnd=mulberry32((g.h^Math.imul(k+1,0x9E3779B1))>>>0);let cnt=area*D;cnt=Math.floor(cnt)+(rnd()<cnt-Math.floor(cnt)?1:0);
  for(let i=0;i<cnt;i++){let u=rnd(),w=rnd();const sd=rnd();if(u+w>1){u=1-u;w=1-w}const x=ax+e1x*u+e2x*w,z=az+e1z*u+e2z*w;
   let hit=false;for(let j=0;j<bl.length;j+=4)if(x>bl[j]&&x<bl[j+2]&&z>bl[j+1]&&z<bl[j+3]){hit=true;break}if(hit)continue;
   const y=ay+e1y*u+e2y*w;
   if(g.co&&g.co[k+1]>g.co[k]&&grassCov(g,k,x,y,z))continue; /* v1 r171: embaixo de pista/pátio/caminho */
   if(g.f&&g.f[k]===1){const m=orlaMix(x,z);if(sd<m*1.15)continue} /* orla: tufo rareia conforme vira areia */
   const s0=1-u-w;out.push(x,y,z,sd,t[o+9]*s0+t[o+12]*u+t[o+15]*w,t[o+10]*s0+t[o+13]*u+t[o+16]*w,t[o+11]*s0+t[o+14]*u+t[o+17]*w)}}
 g.bk=new Float32Array(out);g.bn=out.length/7;g.bq=q;g.bw=null;g.bwq=0;return true}
/* até GRASS.SLICE ms por quadro assando os chunks que estão chegando (o mais perto primeiro não importa: a fatia é pequena) */
function grassPreBake(cx,cz,R,q){if(!GRASS.BAKE)return;const A=R+4+GRASS.PRE,t0=performance.now(),until=t0+GRASS.SLICE;
 for(const ch of city.chunks.values()){const g=ch.grass;if(!g||g.bq===q)continue;if(cx<g.x0-A||cx>g.x1+A||cz<g.z0-A||cz>g.z1+A)continue;
  if(!grassBake(g,q,until)||performance.now()>until)break}
 GRASS.bakeMs=performance.now()-t0}
{const f0=render;let tl=0;render=function(){const t=performance.now()/1000,dt=tl?t-tl:0;tl=t;try{grassTick(dt)}catch(e){console.warn('[grama]',e);GRASS.ON=false}return f0.apply(this,arguments)}}
