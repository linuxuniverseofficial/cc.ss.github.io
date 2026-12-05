'use strict';
/* ================= v1 r159 (José): ÁGUA ÚNICA + LIXO QUE BOIA =================
   1) Regra única da água (mar, foz, rio, lagoa, vão da levadiça) mora no js/04: waterLevel (nível), waterBed (fundo real),
      waterKind (tipo), waterCalm (quanto balança), wadeDepth/drownAt (dá pé até WADE_D = 1,7 m; mais fundo = nada, js/84).
      Por que não um "mar" físico embaixo do mapa: a lagoa fica 1,4 m acima do mar/rio (LAKE_Y −1,6 × −3) e há coisa abaixo de −3 m
      dentro da cidade (metrô, poços, fundos de rio); um plano só alagaria esses lugares. Então o "mar debaixo de tudo" é a função,
      não a malha: todo lugar molhado pergunta à mesma função e recebe a mesma física.
   2) Barris e lixo do rio sujo e da lagoa suja eram caixas paradas no lote de detalhes do chunk. Agora vão para UMA malha
      (city.floatMesh, material M.solid = o mesmo programa dos detalhes, nada novo para compilar) e sobem, descem e inclinam com a
      mesma onda dos barcos (waterBob × waterCalm). Por quadro: só os itens a até FLOAT.R da câmera são recalculados (dezenas de
      vértices cada); longe ficam parados. Manchas de óleo continuam no plano da água (são película).
   3) Synthwave (José): a grade neon do mar (synthGrid, js/07) agora cobre também o rio e a lagoa — mesma malha/material do mar
      (mesmo programa), numa malha só de retângulos no nível de cada água (synthInlandGrid). A margem/ponte por cima tapa o excesso.
   DEBUG: chave Água (some/congela junto); medidor 'floatTick'. Desligar: FLOAT.on=false antes de gerar (volta a ser estático). */
const FLOAT={on:true,R:170,last:0};
/* chamado na montagem (buildChunk/lakeBlock): draw(mb) desenha o objeto; (x,y0,z) = ponto de apoio na linha d'água */
function floatAdd(x,y0,z,draw,fallback){if(!FLOAT.on){draw(fallback);return}
 const F=city.floats||(city.floats={mb:new MB(),items:[]}),mb=F.mb,v0=mb.p.length/3;draw(mb);const v1=mb.p.length/3;if(v1<=v0)return;
 F.items.push({x,y:y0,z,v0,v1,ph:(F.items.length*2.399)%6.283})}
function floatBuild(){try{synthInlandGrid()}catch(e){console.warn('[grade synth]',e)}const F=city.floats;city.floatMesh=null;if(!F||!F.items.length||!city.M||!city.M.solid)return;
 const m=F.mb.mesh(city.M.solid,true,true);if(!m)return;try{ageTopAttr(m.geometry)}catch(e){}
 const g=m.geometry,pa=g.attributes.position,na=g.attributes.normal;pa.setUsage(THREE.DynamicDrawUsage);na.setUsage(THREE.DynamicDrawUsage);
 F.p0=new Float32Array(pa.array);F.n0=new Float32Array(na.array);
 for(const it of F.items)for(let i=it.v0;i<it.v1;i++){F.p0[i*3]-=it.x;F.p0[i*3+1]-=it.y;F.p0[i*3+2]-=it.z} /* posição relativa ao ponto de apoio */
 g.computeBoundingSphere();if(g.boundingSphere)g.boundingSphere.radius+=1;m.layers.set(1); /* igual ao lote de detalhes (fora do reflexo) */
 city.group.add(m);city.floatMesh=m;F.mesh=m;F.items.forEach(it=>it.k=-1)}
/* por quadro (de dentro do aqTick, js/07) */
function floatTick(){const F=city.floats,m=city.floatMesh;if(!F||!m||!m.visible||PL.inside)return;
 const cp=camera.position,R2=FLOAT.R*FLOAT.R,pa=m.geometry.attributes.position,na=m.geometry.attributes.normal,P=pa.array,N=na.array,p0=F.p0,n0=F.n0;let dirty=false;
 for(const it of F.items){const dx=it.x-cp.x,dz=it.z-cp.z;if(dx*dx+dz*dz>R2)continue;
  const w=waterBob(it.x,it.z,simT),k=2.2,h=w.h+Math.sin(simT*1.3+it.ph)*.025,ax=-w.gz*k+Math.sin(simT*1.1+it.ph)*.04,az=w.gx*k+Math.cos(simT*.9+it.ph)*.04; /* inclina pela encosta da onda + um balanço próprio */
  const cx=Math.cos(ax),sx=Math.sin(ax),cz=Math.cos(az),sz=Math.sin(az);
  for(let i=it.v0;i<it.v1;i++){const o=i*3;let x=p0[o],y=p0[o+1],z=p0[o+2];let y1=y*cx-z*sx,z1=y*sx+z*cx;let x2=x*cz-y1*sz,y2=x*sz+y1*cz;P[o]=it.x+x2;P[o+1]=it.y+h+y2;P[o+2]=it.z+z1;
   x=n0[o];y=n0[o+1];z=n0[o+2];y1=y*cx-z*sx;z1=y*sx+z*cx;N[o]=x*cz-y1*sz;N[o+1]=x*sz+y1*cz;N[o+2]=z1}
  dirty=true}
 if(dirty){pa.needsUpdate=true;na.needsUpdate=true}}
function synthInlandGrid(){city.synthInland=null;const sg=city.synthGrid;if(!sg||city.haze||!(city.st&&city.st.synth)||sg.parent!==city.group)return; /* city.synthGrid fica do último Synthwave: só vale se a grade do mar está na cidade atual */const mb=new MB(),w=COL('#ffffff'),y=RY+.05;
 for(const r of city.water||[]){if(r.cutOnly||r.length<4)continue;mb.quad([r[0],y,r[3]],[r[2],y,r[3]],[r[2],y,r[1]],[r[0],y,r[1]],0,1,0,[0,0,1,1],w)}
 const L=city.lake;if(L){const yl=LAKE_Y+.05,x0=L.cx-L.hx-1,x1=L.cx+L.hx+1,z0=L.cz-L.hz-1,z1=L.cz+L.hz+1;mb.quad([x0,yl,z1],[x1,yl,z1],[x1,yl,z0],[x0,yl,z0],0,1,0,[0,0,1,1],w)}
 const m=mb.mesh(sg.material,false,false);if(!m)return;m.renderOrder=2;m.name='synth-grid-inland';m.onBeforeRender=sg.onBeforeRender;city.group.add(m);city.synthInland=m}
if(typeof dkWrap==='function')dkWrap('floatTick',['Lixo boiando (rio e lagoa sujos)','Floating junk (dirty river and pond)'],'agua');
