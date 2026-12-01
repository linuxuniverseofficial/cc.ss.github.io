'use strict';
/* Coastal Chaos · js/67-oclusao.js — Occlusion culling dos chunks por consulta de oclusão da GPU (v1 r50).
   Script clássico (não é módulo): todos os js/NN-*.js dividem o mesmo escopo global e entram na ordem do index.html.

   Como funciona
   - Logo depois do passe principal (renderer.render(scene,camera), direto na tela ou no alvo do bloom), com o depth do
     quadro ainda preso, desenha a CAIXA de cada chunk candidato (no frustum, a mais de OCC.min metros, câmera fora da caixa)
     sem cor e sem gravar depth, dentro de uma consulta ANY_SAMPLES_PASSED_CONSERVATIVE (WebGL2). Grupo de HLOD (js/66)
     ligado conta como um alvo só.
   - O resultado chega 1–2 quadros depois (assíncrono, sem travar a GPU). O cullChunks esconde o alvo quando as últimas
     OCC.need respostas disseram "nenhum pixel passou" e já faz mais de OCC.keep quadros desde o último "visível".
     Qualquer resposta "visível" mostra na hora. Caixa com folga de OCC.margin metros: a borda da caixa aparece antes do
     conteúdo, então ao virar uma esquina o chunk volta antes de ficar à vista.
   - Segurança: sem WebGL2 não faz nada; alvo que sai do frustum zera o estado (volta desenhado); salto de câmera
     (teleporte, troca de vista) zera tudo; resposta atrasada demais (> OCC.late quadros) mostra o alvo.
   - Custo: 1 programa (MeshBasic sem cor, compilado no loading pelo gancho na cena) e ~1 draw call barato por candidato
     (a 1ª caixa passa pelo three, as outras só trocam a matriz e chamam drawElements).
   - Desligar: OCC.on=false (console). Diagnóstico: occStats(). */
const OCC={on:true,ok:false,gl:null,geo:null,mat:null,mesh:null,frame:0,want:false,cand:[],min:90,margin:8,need:2,keep:2,late:6,
 last:new THREE.Vector3(1e9,0,0),mv:new THREE.Matrix4(),hidden:0,queries:0};
function occInit(){if(OCC.gl)return;try{
 if(!renderer.capabilities.isWebGL2)return;OCC.gl=renderer.getContext();
 const g=new THREE.BoxGeometry(1,1,1);g.translate(.5,.5,.5);g.userData.cached=true;OCC.geo=g;
 const m=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:true,fog:false,toneMapped:false});m.userData.cached=true;m.name='occBox';OCC.mat=m;
 const me=new THREE.Mesh(g,m);me.matrixAutoUpdate=false;me.frustumCulled=false;OCC.mesh=me;
 /* gancho: malha sem cor, fora da tela (y −10 km), desenhada por último entre os opacos; o onAfterRender dela roda DENTRO
    do renderer.render da cena (o three só aceita renderBufferDirect com o estado de luzes do passe ativo) */
 const hk=new THREE.Mesh(g,m);hk.matrixAutoUpdate=false;hk.matrix.makeScale(.001,.001,.001).setPosition(0,-1e4,0);hk.matrixWorld.copy(hk.matrix);hk.frustumCulled=false;hk.renderOrder=1e9;hk.name='occHook';
 hk.updateMatrixWorld=function(){};hk.onAfterRender=function(r,s,c){if(OCC.want&&s===scene&&c===camera)occIssue()};OCC.hook=hk;scene.add(hk);
 OCC.ok=true}catch(e){console.error(e);OCC.ok=false}}
/* estado por alvo (chunk ou grupo de HLOD) */
function occState(t){return t._occ||(t._occ={q:null,pend:false,qf:0,res:true,nOcc:0,visF:0,hid:false,candF:-1})}
function occReset(t){const s=t._occ;if(!s)return;s.hid=false;s.nOcc=0;s.visF=OCC.frame}
/* lê as respostas que já chegaram (não bloqueia) */
function occPoll(){if(!OCC.ok)return;const gl=OCC.gl;
 const one=t=>{const s=t._occ;if(!s||!s.pend)return;if(gl.getQueryParameter(s.q,gl.QUERY_RESULT_AVAILABLE)){s.pend=false;const vis=gl.getQueryParameter(s.q,gl.QUERY_RESULT)>0;
   if(vis){s.nOcc=0;s.visF=OCC.frame;s.hid=false}else{s.nOcc++;if(s.nOcc>=OCC.need&&OCC.frame-s.visF>OCC.keep)s.hid=true}}
  else if(s.hid&&OCC.frame-s.qf>OCC.late){s.hid=false;s.visF=OCC.frame}};
 for(const ch of city.chunks.values())one(ch);if(typeof HLOD!=='undefined')for(const cl of HLOD.clusters)one(cl)}
/* chamado pelo cullChunks para um alvo que passou no frustum e na névoa: devolve se deve desenhar */
function occVisible(t,d){if(!OCC.ok||!OCC.on)return true;const s=occState(t);
 if(d<OCC.min||occInside(t)){s.hid=false;s.nOcc=0;s.visF=OCC.frame;return true}
 if(s.candF!==OCC.frame){s.candF=OCC.frame;OCC.cand.push(t)}return !s.hid}
function occInside(t){const p=camera.position,m=OCC.margin;return p.x>t.x0-m&&p.x<t.x1+m&&p.z>t.z0-m&&p.z<t.z1+m&&p.y<(t.y1||60)+8}
/* começo do cullChunks: novo quadro, lê respostas, detecta salto de câmera */
function occBegin(){if(!OCC.ok)return;if(!OCC.hook.parent)scene.add(OCC.hook);if(!OCC.on){if(OCC.hidden){for(const ch of city.chunks.values())occReset(ch);if(typeof HLOD!=='undefined')for(const cl of HLOD.clusters)occReset(cl);OCC.hidden=0}return}
 OCC.frame++;OCC.cand.length=0;OCC.want=!ROOM_STAGE.mode;occPoll();
 if(camera.position.distanceTo(OCC.last)>12){for(const ch of city.chunks.values())occReset(ch);if(typeof HLOD!=='undefined')for(const cl of HLOD.clusters)occReset(cl)}
 OCC.last.copy(camera.position)}
/* fora do frustum/névoa: esquece o "escondido" (volta desenhado quando entrar de novo) */
function occOut(t){const s=t._occ;if(s&&(s.hid||s.nOcc)){s.hid=false;s.nOcc=0;s.visF=OCC.frame}}
/* depois do passe principal: desenha as caixas dentro das consultas */
function occIssue(){OCC.want=false;if(!OCC.ok||!OCC.on||!OCC.cand.length)return;
 const rt=renderer.getRenderTarget();if(rt&&!(typeof composer!=='undefined'&&composer&&(rt===composer.readBuffer||rt===composer.writeBuffer||rt===composer.renderTarget1||rt===composer.renderTarget2)))return;
 const gl=OCC.gl,me=OCC.mesh,m=OCC.margin,Q=gl.ANY_SAMPLES_PASSED_CONSERVATIVE;let first=true,uni=null,n=0,hid=0;
 for(const t of OCC.cand){const s=occState(t);if(s.hid)hid++;if(s.pend)continue;if(!s.q)s.q=gl.createQuery();
  me.matrixWorld.makeScale(t.x1-t.x0+2*m,(t.y1||60)+13,t.z1-t.z0+2*m).setPosition(t.x0-m,-5,t.z0-m);me.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse,me.matrixWorld);
  gl.beginQuery(Q,s.q);
  if(first){renderer.renderBufferDirect(camera,null,OCC.geo,OCC.mat,me,null);first=false;const pr=renderer.properties.get(OCC.mat).currentProgram;uni=pr&&pr.getUniforms()}
  else if(uni){uni.setValue(gl,'modelViewMatrix',me.modelViewMatrix);gl.drawElements(gl.TRIANGLES,36,gl.UNSIGNED_SHORT,0)}
  else renderer.renderBufferDirect(camera,null,OCC.geo,OCC.mat,me,null);
  gl.endQuery(Q);s.pend=true;s.qf=OCC.frame;n++}
 OCC.queries=n;OCC.hidden=hid}
/* pré-carga: o gancho fica na cena desde a carga do script, então o renderer.compile e o composer.render do
   warmCityGPU já compilam o programa da caixa (tela e alvo do bloom), e as caixas usam o mesmo material/estado */
function occStats(){let hid=0,cand=0;for(const ch of city.chunks.values())if(ch._occ&&ch._occ.hid)hid++;let hc=0;if(typeof HLOD!=='undefined')for(const cl of HLOD.clusters)if(cl._occ&&cl._occ.hid)hc++;
 return{ok:OCC.ok,on:OCC.on,frame:OCC.frame,queries:OCC.queries,chunksHidden:hid,hlodHidden:hc}}
occInit();
