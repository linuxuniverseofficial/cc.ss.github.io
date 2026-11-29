'use strict';
/* LENTE DE VELOCIDADE (v5 r15, José): acima de 80 km/h, aos poucos (v5 r17: régua 80 km/h → 95% da vel. máx. do tipo, VT.vmax; mín. 110), a câmera abre (FOV), a borda da tela puxa (barril),
   borra em direção ao centro (borrão radial), separa as cores na borda e escurece os cantos — inspirado em NFS MW 2004/ProStreet e GTA V/SA.
   Cheio perto da velocidade máxima do carro. Pass `lensPass` (js/02-render.js) só entra no composer quando LENS.k>0; compilado no loading (warmCityGPU).
   Só dirigindo, em 3D (não na vista de cima), fora de interiores/foto/TV. Desligar: S.fxLens=false (Gráficos). */
const LENS={k:0,base:null,applied:null,max:14};
function lensTarget(){const c=PL.car;if(!c||S.fxLens===false||camMode==='top'||ROOM_STAGE.mode||PL.inside||PHOTO.on||menuOpen||c.t.boat||c.t.hover||PL.heli)return 0;
 const kmh=Math.abs(c.fwd||0)*3.6,top=Math.max(110,(c.t.vmax||42)*3.6*.95);let t=Math.max(0,Math.min(1,(kmh-80)/(top-80)));t=t*t*(3-2*t);LENS.nit=!!(c.nitro&&kmh>15);if(LENS.nit)t=Math.max(t,.85);return t} /* v5 r18 (José): nitro aciona a lente na hora (85% ou mais), entrando mais rápido */
function lensTick(dt){
 /* o FOV da câmera volta ao que o modo de câmera pôs (setLens) antes de abrir de novo: não acumula se o modo não chamou setLens no quadro */
 if(LENS.applied!==null&&camera.fov===LENS.applied){camera.fov=LENS.base;camera.updateProjectionMatrix()}LENS.applied=null;
 const t=lensTarget(),r=t>LENS.k?(LENS.nit?5:1.6):3.2;LENS.k+=(t-LENS.k)*(1-Math.exp(-Math.max(0,dt)*r));if(LENS.k<.002&&t===0)LENS.k=0;
 if(LENS.k>0){LENS.base=camera.fov;camera.fov=LENS.base+LENS.k*LENS.max;camera.updateProjectionMatrix();LENS.applied=camera.fov}}
