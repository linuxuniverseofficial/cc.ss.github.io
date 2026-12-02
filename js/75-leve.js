'use strict';
/* ================= v1 r68: LEVE — não desenhar o vazio + atualização espaçada de longe =================
   1) Desenho vazio. O three r128 manda para a GPU (e paga o setProgram/estado, o caro na CPU) até malha sem nada:
      InstancedMesh com count 0 (partículas, coletáveis sem item daquele tipo, faíscas, rastros), geometria com 0 vértices ou
      drawRange 0 (lotes de chunk que ficaram vazios). Medido parado na rua (seed 716540): ~146 dos ~290 desenhos por quadro
      eram assim (contando o passe de sombra). Agora o renderBufferDirect devolve na hora para esses — o mesmo que o three faria
      depois, sem o custo. Exceção: material que ainda não tem programa passa (a pré-carga continua compilando tudo no loading).
   2) Longe: barcos do rio > 300 m andam a cada 4 quadros e > 800 m a cada 8 com o tempo acumulado (js/18 riverBoatsTick).
   Desligar: LEVE.skip=false (desenho vazio), LEVE.far=false (barcos). Medir: LEVE.n (desenhos pulados no último quadro). */
const LEVE={skip:true,far:true,n:0,nf:0,fr:0};
{const f0=renderer.renderBufferDirect.bind(renderer),props=renderer.properties;
 renderer.renderBufferDirect=function(camera,scn,geometry,material,object,group){
  if(LEVE.skip&&geometry){let empty=false;
   if(object.isInstancedMesh&&object.count===0)empty=true;
   else if(geometry.drawRange.count===0)empty=true;
   else{const ix=geometry.index;if(ix){if(ix.count===0)empty=true}else{const ps=geometry.attributes.position;if(ps&&ps.count===0)empty=true}}
   if(!empty&&group&&group.count===0)empty=true;
   if(empty){const mp=props.get(material);if(mp&&mp.currentProgram){LEVE.nf++;return}}}
  return f0(camera,scn,geometry,material,object,group)}}
/* contador por quadro (para o DEBUG/console) */
{const f0=render;render=function(){LEVE.nf=0;const r=f0.apply(this,arguments);LEVE.n=LEVE.nf;return r}}
