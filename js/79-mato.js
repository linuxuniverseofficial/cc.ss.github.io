'use strict';
/* v1 r104 (José) · MATO DENSO, MAIS ÁRVORES E FOLHAS NO CHÃO
   1) matoBuild() — no loading, depois de montar todos os chunks (preloadCityRegions, antes do timpFinish). Usa os triângulos de grama
      guardados pelo grassScan (js/77) e sorteia (gerador próprio da seed, sem R()) árvores e arbustos extras:
      - só PERTO de onde já tem árvore (até 9 m da árvore mais próxima): adensa matas, parques e quintais sem fechar clareiras,
        campos, praias e o centro da mata das missões;
      - roça/mata: bem denso (árvore a cada ~2,6 m, arbustos entre elas) e sem sombra própria, como a mata original;
        cidade: mais ralo (~3,6 m entre árvores) e com sombra;
      - longe de prédio/casa/lixeira/cadeia/objeto pequeno (2,4 m); árvore extra tem colisor de árvore (bate e cai como as outras);
        arbusto é atravessável (só atrapalha a vista).
   2) leafBuild() — folhas secas no chão em volta das árvores da cidade (não coqueiro): 4–7 manchas de 1,2–1,9 m dentro da copa, na cor
      da árvore (verde-seco, outono, agulha marrom), só onde o chão tem a MESMA altura da base da árvore (não desce o degrau da calçada
      para a rua nem sobe nele). Uma InstancedMesh só, deitada a 1,5 cm com polygonOffset (sem z-fight).
   Mundo Invertido e Point Haze ficam como estavam. Desligar: MATO.on=false / MATO.leaf=false antes de gerar a cidade. */
const MATO={on:true,leaf:true,nT:0,nB:0,nL:0,leafMesh:null,leafMat:null,
 DENS:{ruralT:.06,ruralB:.08,cityT:.03,cityB:.02},MAXT:9000,MAXB:14000};
function matoBlocked(x,z,r){for(const k of city.matoKeep||[]){if(Math.hypot(x-k[0],z-k[1])<9.4+r||(x<k[0]&&x>k[2]-1&&Math.abs(z-k[1])<3.2+r))return true}
 for(const q of query(x,z,r)){if(q.dead)continue;const k=q.kind;if(!(k==='bld'||k==='house'||k==='roof'||k==='jail'||k==='bin'||k==='pole'||k==='tlight'||q.top||(k==='rock'&&(q.x1-q.x0)*(q.z1-q.z0)<40)))continue;
  const cx=clamp(x,q.x0,q.x1),cz=clamp(z,q.z0,q.z1);if(Math.hypot(x-cx,z-cz)<r)return true}return false}
/* v1 r171 (José: "remova as árvores dentro do lote do aeroporto, com certeza atrapalham"): lote do aeroporto (miolo, sem a calçada
   em volta) não recebe árvore extra nem de rua; arbusto e capim só nos canteiros verdes (tampas do grassCov, js/77). */
function matoNoTree(x,z,m){const A=city.air;return !!A&&x>A.ix0-m&&x<A.ix1+m&&z>A.iz0-m&&z<A.iz1+m}
function matoBuild(){MATO.nT=MATO.nB=MATO.nS=0;if(!MATO.on||!city||!city.chunks||city.haze||typeof TIMP==='undefined'||!TIMP.on)return;const inv=S.style==='inverted'; /* r110: Invertido também (mata seca) */
 const t0=performance.now(),rnd=mulberry32(((S.seed*2246822519)^0x3a70f1)>>>0),night=!!(city.st&&city.st.synth);
 /* grade de 8 m com as árvores (as de antes e as que vão entrando) */
 const G=new Map(),key=(x,z)=>Math.floor(x/8)*100003+Math.floor(z/8),put=t=>{const k=key(t.x,t.z);let l=G.get(k);if(!l){l=[];G.set(k,l)}l.push(t)};
 for(const ch of city.chunks.values())for(const t of ch.trees||[])put(t);
 const near=(x,z)=>{let d=1e9;const gx=Math.floor(x/8),gz=Math.floor(z/8);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const l=G.get((gx+a)*100003+gz+b);if(l)for(const t of l){const e=Math.hypot(t.x-x,t.z-z);if(e<d)d=e}}return d};
 const bushes=[];
 for(const ch of city.chunks.values()){const g=ch.grass;if(!g||!(ch.trees&&ch.trees.length))continue;const T=g.t;
  for(let k=0;k<g.n;k++){if(g.f&&g.f[k])continue; /* faixa da orla: só tufo, sem árvore extra */const o=k*18,ax=T[o],ay=T[o+1],az=T[o+2],e1x=T[o+3]-ax,e1y=T[o+4]-ay,e1z=T[o+5]-az,e2x=T[o+6]-ax,e2y=T[o+7]-ay,e2z=T[o+8]-az;
   const area=Math.abs(e1x*e2z-e1z*e2x)/2;if(area<1)continue;const cx=ax+(e1x+e2x)/3,cz=az+(e1z+e2z)/3,rural=isRural(cx,cz);
   const D=MATO.DENS,nt=area*(rural?D.ruralT:D.cityT),nb=area*(rural?D.ruralB:D.cityB);
   const draw=(n)=>Math.floor(n)+(rnd()<n-Math.floor(n)?1:0),NT=draw(nt),NB=draw(nb);
   for(let i=0;i<NT+NB;i++){let u=rnd(),w=rnd();if(u+w>1){u=1-u;w=1-w}const x=ax+e1x*u+e2x*w,y=ay+e1y*u+e2y*w,z=az+e1z*u+e2z*w,isT=i<NT,s=rnd(),s2=rnd();
    const dn=near(x,z);if(dn>(isT?(rural?9:14):(rural?7:9)))continue; /* r106: cidade aceita até 14 m de uma árvore (mais árvores nos parques/quintais) */if(dn<(isT?(rural?2.6:3.2):1.5))continue;
    if(matoBlocked(x,z,isT?2.4:1.4))continue;if(Math.abs(groundY(x,z)-y)>.06)continue;
    if(grassCov(g,k,x,y,z)||(isT&&matoNoTree(x,z,2)))continue; /* v1 r171: nada em cima de pista/pátio; árvore nenhuma no aeroporto */
    if(isT){if(MATO.nT>=MATO.MAXT)continue;const sc=(rural?.85:.8)+s*(rural?.6:.4);
     const tr={x,z,y0:y,s:sc,big:false,v0:0,v1:0,night:false,ch,crown:y+4.1*sc,forest:rural,leaf:null,extra:true};ch.trees.push(tr);put(tr);
     timpAdd(tr,inv?{k:'seca',crown:tr.crown,tint:[.42,.38,.4]}:{palm:false,rural,night,crown:tr.crown});const tc=addCol(x-.3,z-.3,x+.3,z+.3,'tree');tc.tree=tr;ch.cols.push(tc);MATO.nT++}
    else{if(MATO.nB>=MATO.MAXB)continue;bushes.push([x,y,z,.75+s*.55,s2,rural,ch]);MATO.nB++}}}}
 /* v1 r106: árvores de rua nas calçadas (cidade): perto do meio-fio (rua a ≤1,6 m), ≥8 m de outra árvore, longe de prédio/poste/semáforo/objeto */
 for(const ch of city.chunks.values()){const pv=ch.pave;if(!pv)continue; /* ch.pave é solto no js/80 (vasos) */
  for(let k=0;k<pv.length;k+=7){const ax=pv[k],az=pv[k+1],e1x=pv[k+2]-ax,e1z=pv[k+3]-az,e2x=pv[k+4]-ax,e2z=pv[k+5]-az,y=pv[k+6],area=Math.abs(e1x*e2z-e1z*e2x)/2;
   let n=area*.06;n=Math.floor(n)+(rnd()<n-Math.floor(n)?1:0);
   for(let i=0;i<n&&MATO.nT<MATO.MAXT;i++){let u=rnd(),w=rnd();if(u+w>1){u=1-u;w=1-w}const x=ax+e1x*u+e2x*w,z=az+e1z*u+e2z*w,sc=.85+rnd()*.35;
    if(isRural(x,z)||near(x,z)<8||Math.abs(groundY(x,z)-y)>.03||matoNoTree(x,z,2))continue;
    if(drvNear(x,z))continue; /* v1 r195: nunca na boca de um rebaixamento (entrada de estacionamento/drive-thru) */
    let road=false;for(const [dx,dz] of [[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]]){const gy=groundY(x+dx,z+dz);if(gy<.05&&gy>-.5&&!inWater(x+dx,z+dz)){road=true;break}}if(!road)continue;
    if(matoBlocked(x,z,1.5))continue;
    const tr={x,z,y0:y,s:sc,big:false,v0:0,v1:0,night:false,ch,crown:y+4.1*sc,forest:false,leaf:null,extra:true,street:true};ch.trees.push(tr);put(tr);
    timpAdd(tr,inv?{k:'seca',crown:tr.crown,tint:[.42,.38,.4]}:{palm:false,rural:false,night,crown:tr.crown});const tc=addCol(x-.3,z-.3,x+.3,z+.3,'tree');tc.tree=tr;ch.cols.push(tc);MATO.nT++;MATO.nS=(MATO.nS||0)+1}}}
 const mobB=typeof IS_MOBILE!=='undefined'&&IS_MOBILE||typeof MOB_LITE!=='undefined'&&MOB_LITE;
 for(let i=0;i<bushes.length;i++){if(mobB&&(i&1))continue;const b=bushes[i];if(inv){timpProp(i%3?'galhos':'toco',b[0],b[1],b[2],b[3]*(i%3?.4:.6),b[3]*.8,b[4]*6.283,[.55,.5,.45],false);continue}timpAddBush(b[0],b[1],b[2],b[3],b[4],b[5],night)} /* celular/leve: metade dos arbustos (sem colisor: não muda o jogo entre aparelhos) */
 MATO.ms=Math.round(performance.now()-t0)}
function drvNear(x,z){for(const l of city.parkingLots||[]){const c=l.access&&l.access.cut;if(c&&x>c[0]-1.8&&x<c[2]+1.8&&z>c[1]-1.8&&z<c[3]+1.8)return true}return false}
/* ---------- folhas no chão ---------- */
function leafTex(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=mulberry32(91731);g.clearRect(0,0,256,256);
 /* mancha irregular: muitas folhinhas, mais densas no meio; cinza-claro (a cor vem da árvore, por instância) */
 for(let i=0;i<420;i++){const a=r()*6.283,d=Math.pow(r(),.7)*112,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d*.9,L=7+r()*9,W=L*(.35+r()*.2),k=.62+r()*.45;
  g.save();g.translate(x,y);g.rotate(r()*6.283);g.fillStyle='rgb('+Math.round(235*k)+','+Math.round(228*k)+','+Math.round(215*k)+')';
  g.beginPath();g.moveTo(-L/2,0);g.quadraticCurveTo(0,-W,L/2,0);g.quadraticCurveTo(0,W,-L/2,0);g.fill();g.strokeStyle='rgba(60,40,20,.35)';g.lineWidth=.8;g.beginPath();g.moveTo(-L/2,0);g.lineTo(L/2,0);g.stroke();g.restore()}
 return cardTexFromCanvas(c,4)} /* r107: sem franja escura no mipmap (js/77) */
function leafMatGet(){if(MATO.leafMat)return MATO.leafMat;const m=new THREE.MeshLambertMaterial({map:leafTex(),alphaTest:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 m.userData.cached=true;return MATO.leafMat=m}
const LEAF_COL={copa:['#6f7a34','#8a6a30','#9a7a3c','#5e6a2e'],outono:['#d9822e','#c8501e','#e0a040','#b8441a'],pinheiro:['#7a5a32','#6a4a2a','#8a6a3a']};
function leafBuild(){MATO.nL=0;if(MATO.leafMesh){if(MATO.leafMesh.parent)MATO.leafMesh.parent.remove(MATO.leafMesh);MATO.leafMesh.dispose&&MATO.leafMesh.dispose();MATO.leafMesh=null}
 if(!MATO.leaf||!city||!city.chunks||city.haze||S.style==='inverted')return;
 const P=[],rnd=mulberry32(((S.seed*40503)^0x1eaf)>>>0),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),v=new THREE.Vector3(),sc=new THREE.Vector3(),e=new THREE.Euler(),col=new THREE.Color();
 for(const ch of city.chunks.values())for(const t of ch.trees||[]){const L=LEAF_COL[t.timpK];if(!L||t.forest)continue;
  const n=4+Math.floor(rnd()*4),R=1.7*t.s;
  for(let i=0;i<n;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*R,x=t.x+Math.cos(a)*d,z=t.z+Math.sin(a)*d,s=1.2+rnd()*.7,c=L[Math.floor(rnd()*L.length)],rot=rnd()*6.283;
   if(Math.abs(groundY(x,z)-t.y0)>.03)continue; /* mesmo nível da árvore: não passa o degrau calçada/rua */
   if(matoBlocked(x,z,.5))continue;P.push(x,t.y0+.015,z,s,rot,c)}}
 const n=P.length/6;if(!n)return;const im=new THREE.InstancedMesh(MATO.leafGeo||(MATO.leafGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),leafMatGet(),n);
 for(let i=0;i<n;i++){const o=i*6;e.set(0,P[o+4],0);q.setFromEuler(e);m4.compose(v.set(P[o],P[o+1],P[o+2]),q,sc.set(P[o+3],1,P[o+3]));im.setMatrixAt(i,m4);col.set(P[o+5]);im.setColorAt(i,col)}
 im.frustumCulled=false;im.receiveShadow=true;im.castShadow=false;im.layers.set(1);im.userData.leafLitter=true;city.group.add(im);MATO.leafMesh=im;MATO.nL=n}
/* pré-compilação (miscPreload) */
function leafPreMesh(){const im=new THREE.InstancedMesh(MATO.leafGeo||(MATO.leafGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),preKeep(leafMatGet()),1);
 im.setMatrixAt(0,new THREE.Matrix4().makeTranslation(0,-500,0));im.setColorAt(0,new THREE.Color(1,1,1));im.frustumCulled=false;im.receiveShadow=true;return im}
/* ---------- algas (mar e rios) e musgo (piscina suja do motel) ----------
   Impostores do tipo 'alga' (tools/arvores) no fundo: mar entre 3 e 60 m depois da linha da praia e rios limpos (fora da mancha de
   poluição), sempre com o topo ~0,3 m abaixo da lâmina d'água (a água é transparente: vê-se de cima, de barco e de jetpack).
   Balançam com o vento das plantas (parece correnteza). Piscina do motel: tufos de 'arbusto' baixinhos e verde-amarelados no piso.
   Sem colisor, sem sombra, sorteio próprio da seed. Desligar: MATO.alga=false antes de gerar a cidade. */
MATO.alga=true;MATO.nA=0;MATO.nM=0;
function algaBuild(){MATO.nA=MATO.nM=0;if(!MATO.alga||!city||!city.chunks||city.haze||typeof TIMP==='undefined'||!TIMP.on||!city.ext)return;
 const rnd=mulberry32(((S.seed*2654435761)^0xa16a)>>>0),E=city.ext,st=city.st||{},inv=S.style==='inverted',night=!!st.synth;
 const tintA=()=>{const u=rnd();return inv?[.45,.42,.38]:night?[.35+u*.1,.85,.95]:[1.05+u*.3,1.15+u*.25,.85+u*.2]}; /* mais claro: a água (70% opaca) escurece */
 const add=(x,y,z,top)=>{const room=top-y-.25;if(room<.6)return false;const sv=Math.min(1.4,room/2.7)*(.75+rnd()*.25),sc=sv*(1+rnd()*.5);
  timpAddProp('alga',x,y,z,sc,sv,rnd()*6.2832,tintA(),false);MATO.nA++;return true};
 /* mar */
 if(city.coast>=0&&typeof outDist==='function'&&typeof seabedY==='function'){const M=120;let ok=0;
  for(let i=0;i<40000&&ok<4500;i++){const x=-M+rnd()*(E+2*M),z=-M+rnd()*(E+2*M),u=outDist(x,z);if(!(u>SHORE+3&&u<SHORE+40))continue;
   if(typeof shipAt==='function'&&shipAt(x,z))continue;if(city.lh&&typeof lhLand==='function'&&lhLand(x,z))continue;
   if(add(x,seabedY(u),z,SEA_Y))ok++}}
 /* rios */
 if(city.riv&&city.riv.size&&typeof riverBedY==='function'){let ok=0;
  for(let i=0;i<30000&&ok<1500;i++){const x=rnd()*E,z=rnd()*E;if(!waterAt(x,z)||!riverZone(x,z))continue;if(typeof pollAt==='function'&&pollAt(x,z)>.3)continue;
   if(add(x,riverBedY(x,z),z,RY))ok++}}
 /* musgo da piscina do motel */
 const M=city.motel;if(M&&M.pool&&!inv){const [cx,cz]=M.pool;for(let i=0;i<22;i++){const a=rnd()*6.2832,d=Math.sqrt(rnd())*1.7,h=.12+rnd()*.2;
  timpAddProp('arbusto',cx+Math.cos(a)*d,.05,cz+Math.sin(a)*d,h/1.9*1.4,h/1.9,rnd()*6.2832,night?[.3,.6,.5]:[.62+rnd()*.15,.66+rnd()*.1,.32],false);MATO.nM++}}}
