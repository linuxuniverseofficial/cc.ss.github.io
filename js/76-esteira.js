'use strict';
/* v1 r82 · ESTEIRA DAS EMBARCAÇÕES (procedural, como marca de pneu)
   Pedido do José: o V desenhado no shader (r80) seguia o ângulo do barco (curva ficava estranha) e tinha emenda no meio.
   Agora cada lancha/jet ski/Vortex na água deixa pontos pelo caminho por onde passou (1 a cada ~1–2 m). Cada ponto vira
   pedaços de faixa de espuma: 2 braços de cada lado que se AFASTAM do centro com a idade (ondas opostas abrindo o V) e uma
   faixa turbulenta no meio, logo atrás do motor. Tudo esmaece e o ponto sai da memória (vida 2,5–5,5 s conforme a velocidade).
   Um único Mesh (1 draw), geometria dinâmica reaproveitada, material criado na carga (pré-carga: compila com a cena).
   Desligar: WAKE.on=false (ou a chave "Água" do DEBUG). */
const WAKE={on:true,max:900,pts:[],st:new WeakMap(),seq:0,mesh:null,geo:null,city:null,n:0};
const WAKE_STRIPS=[[0,1,1],[0,1,-1],[1,.55,1],[1,.55,-1],[2,.8,0]]; /* [tipo,força,lado]: 0/1 = braço interno/externo, 2 = meio */
function wakeTex(){const c=document.createElement('canvas');c.width=64;c.height=16;const x=c.getContext('2d'),im=x.createImageData(64,16);
 for(let j=0;j<16;j++)for(let i=0;i<64;i++){const u=(i+.5)/64*2-1,g=Math.exp(-u*u*4.2),n=.78+.22*Math.sin(j/16*6.283*2+i*.31),v=Math.round(255*g*n),k=(j*64+i)*4;im.data[k]=im.data[k+1]=im.data[k+2]=v;im.data[k+3]=255}
 x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapT=THREE.RepeatWrapping;t.wrapS=THREE.ClampToEdgeWrapping;return t}
function wakeInit(){if(WAKE.mesh)return;const N=WAKE.max*WAKE_STRIPS.length*4,g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3).setUsage(THREE.DynamicDrawUsage));
 g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(N*2),2).setUsage(THREE.DynamicDrawUsage));
 g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(N*3),3).setUsage(THREE.DynamicDrawUsage));
 const Q=N/4,idx=new Uint32Array(Q*6);for(let q=0;q<Q;q++){const a=q*4,o=q*6;idx[o]=a;idx[o+1]=a+1;idx[o+2]=a+2;idx[o+3]=a+2;idx[o+4]=a+1;idx[o+5]=a+3}
 g.setIndex(new THREE.BufferAttribute(idx,1));g.setDrawRange(0,0);
 const m=new THREE.MeshBasicMaterial({map:wakeTex(),vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
 m.userData.cached=true;const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.renderOrder=3;me.position.set(0,0,0);me.matrixAutoUpdate=false;me.updateMatrix();
 WAKE.mesh=me;WAKE.geo=g;scene.add(me)}
/* embarcação na água → [x,z,vx,vz,meia-largura] */
function wakeBoats(cb){if(typeof RIVER_BOATS!=='undefined')for(const b of RIVER_BOATS.list){if(!b.alive||!b.g.visible)continue;const r=b.g.rotation.y,v=b.v||0;cb(b,b.g.position.x,b.g.position.z,Math.cos(r)*v,-Math.sin(r)*v,1.2)}
 for(const c of vehicles){if(!c.alive||c.sleep&&!(Math.abs(c.vx)+Math.abs(c.vz)>.5))continue;const hov=c.t.hover;if(!c.t.boat&&!hov)continue;if(hov&&(c.airY>.3||!(c.wet!==undefined?c.wet:inWater(c.x,c.z))))continue;
  cb(c,c.x,c.z,c.vx||0,c.vz||0,Math.max(.45,(c.t.W||1.4)*.42))}}
function wakeTick(dt){wakeInit();const me=WAKE.mesh;const off=!WAKE.on||(typeof DBGK!=='undefined'&&DBGK.k&&DBGK.k.agua)||!!PL.inside;
 if(WAKE.city!==city){WAKE.city=city;WAKE.pts.length=0;WAKE.st=new WeakMap()}
 if(off){me.visible=false;return}me.visible=true;const now=simT,P0=WAKE.pts;
 /* novos pontos */
 const HD=WAKE.heads||(WAKE.heads=[]);HD.length=0;
 wakeBoats((o,x,z,vx,vz,hw)=>{const v=Math.hypot(vx,vz);let st=WAKE.st.get(o);if(!st){st={x,z,seq:++WAKE.seq};WAKE.st.set(o,st)}
  if(v<.35){st.seq=++WAKE.seq;st.x=x;st.z=z;return} /* v1 r83: rastro sempre que anda, proporcional à velocidade */
  const s=Math.min(1,v/9),px=-vz/v,pz=vx/v,y=(typeof waterLevel==='function'?waterLevel(x,z):RY)+.05;
  /* ponto um pouco atrás do casco */
  const bx=x-vx/v*hw*1.4,bz=z-vz/v*hw*1.4,cur={x:bx,z:bz,y,px,pz,t:now,s,hw,seq:st.seq,L:.8+2*s};
  const d=Math.hypot(x-st.x,z-st.z),step=Math.max(.7,Math.min(2.2,v*.07));
  if(d>=step){if(d>step*4){st.seq=++WAKE.seq;cur.seq=st.seq}cur.prev=st.last&&st.last.seq===cur.seq?st.last:null;P0.push(cur);st.last=cur;st.x=x;st.z=z;return} /* v1 r86: liga ao ponto anterior do MESMO barco (antes pares vizinhos da lista: com vários barcos os pontos se intercalavam e quase nada era desenhado) */
  /* v1 r85: pedaço "vivo" do último ponto até a popa (antes o rastro começava até 2 m atrás do barco) */
  if(st.last&&st.last.seq===st.seq&&now-st.last.t<st.last.L)HD.push(st.last,cur)});
 /* expira (e corta o excesso pelos mais velhos) */
 let k=0;for(let i=0;i<P0.length;i++){const p=P0[i];if(now-p.t<p.L){if(p.prev&&now-p.prev.t>=p.prev.L)p.prev=null;P0[k++]=p}} /* solta o anterior vencido: a corrente prev não segura pontos velhos na memória */P0.length=k;if(P0.length>WAKE.max)P0.splice(0,P0.length-WAKE.max);
 /* geometria: um quad por (segmento, faixa) */
 const pos=WAKE.geo.attributes.position.array,uv=WAKE.geo.attributes.uv.array,col=WAKE.geo.attributes.color.array;
 const sy=S.style,cr=sy==='synthwave'?1:sy==='inverted'?.62:.78,cg=sy==='synthwave'?.5:sy==='inverted'?.36:.9,cb=sy==='synthwave'?.9:sy==='inverted'?.36:.95,nf=1-.55*(DN.nightF||0);
 let q=0;const cap=WAKE.max*WAKE_STRIPS.length;
 const NP=P0.length+HD.length/2;for(let i=0;i<NP&&q<cap;i++){let a,b;if(i<P0.length){b=P0[i];a=b.prev;if(!a||now-a.t>=a.L)continue}else{const h=(i-P0.length)*2;a=HD[h];b=HD[h+1];if(!a||!b)continue}if(a.seq!==b.seq)continue;
  for(const [tp,str,sd] of WAKE_STRIPS){if(q>=cap)break;let ok=true;const E=[];
   for(const p of [a,b]){const age=now-p.t,lf=age/p.L;if(lf>=1){ok=false;break}
    let off,w,al;if(tp===2){const l2=lf*1.8;if(l2>=1){ok=false;break}off=0;w=p.hw*1.1+age*.9;al=.55*(.15+.85*p.s)*(1-l2)*(1-l2)}
    else{const sp=(1.3+2.4*p.s)*(tp?1.55:1);off=sd*(p.hw+age*sp);w=.45+age*(tp?.55:.4);al=str*(.12+.88*p.s)*Math.pow(1-lf,1.6)*Math.min(1,age*6+.25)}
    E.push(p.x+p.px*off,p.z+p.pz*off,w,al*nf,p.px,p.pz,p.y,age)}
   if(!ok)continue;
   for(let e=0;e<2;e++){const o=e*8,cx=E[o],cz=E[o+1],w=E[o+2],al=E[o+3],px=E[o+4],pz=E[o+5],y=E[o+6],vv=(e?b:a).t*.9;
    for(let s2=0;s2<2;s2++){const vi=(q*4+e*2+s2),u=s2?1:0,sg=s2?1:-1;pos[vi*3]=cx+px*w*.5*sg;pos[vi*3+1]=y;pos[vi*3+2]=cz+pz*w*.5*sg;uv[vi*2]=u;uv[vi*2+1]=vv;col[vi*3]=cr*al;col[vi*3+1]=cg*al;col[vi*3+2]=cb*al}}
   q++}}
 WAKE.n=q;WAKE.geo.setDrawRange(0,q*6);if(q){WAKE.geo.attributes.position.needsUpdate=true;WAKE.geo.attributes.uv.needsUpdate=true;WAKE.geo.attributes.color.needsUpdate=true}}
try{wakeInit()}catch(e){console.warn('[wake]',e)}
try{if(typeof dkWrap==='function')dkWrap('wakeTick',['Esteira das lanchas','Boat wakes'],'agua')}catch(e){}
