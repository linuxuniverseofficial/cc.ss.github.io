'use strict';
/* EFEITO DE VELOCIDADE — COR SELETIVA (v1 r111, José; substitui a lente da v5 r15): passando de 100 km/h a imagem vai para preto e branco
   rapidamente e fica no auge a 110 km/h; o nitro leva direto ao auge. Só o que é claro e saturado continua colorido (lanternas, neon, faróis,
   chama do nitro) — shader no lensPass (js/02-render.js). Sem mexer no FOV. Só dirigindo, em 3D (não na vista de cima), fora de
   interiores/foto/TV/menu. Desligar: S.fxLens=false (Gráficos › Efeito de velocidade). */
const LENS={k:0,nit:false};
function lensTarget(){const c=PL.car;if(!c||S.fxLens===false||camMode==='top'||ROOM_STAGE.mode||PL.inside||PHOTO.on||menuOpen||c.t.boat||c.t.hover||PL.heli)return 0;
 const kmh=Math.abs(c.fwd||0)*3.6;let t=Math.max(0,Math.min(1,(kmh-100)/10));t=t*t*(3-2*t);LENS.nit=!!(c.nitro&&kmh>15);if(LENS.nit)t=1;return t}
function lensTick(dt){const t=lensTarget(),r=t>LENS.k?(LENS.nit?7:5):2.2;LENS.k+=(t-LENS.k)*(1-Math.exp(-Math.max(0,dt)*r));if(LENS.k<.002&&t===0)LENS.k=0}
