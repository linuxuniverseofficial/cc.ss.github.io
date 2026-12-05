'use strict';
/* EFEITO DE VELOCIDADE — COR SELETIVA (v1 r111, José; substitui a lente da v5 r15): passando de 100 km/h a imagem vai para preto e branco
   rapidamente e fica no auge a 110 km/h [r143: auge a 120 km/h, entrada 2× mais lenta, metade da força]; o nitro leva ao auge em ~0,7 s numa rampa suave (r169). Só o que é claro e saturado continua colorido (lanternas, neon, faróis,
   chama do nitro) — shader no lensPass (js/02-render.js). Sem mexer no FOV. Só dirigindo, em 3D (não na vista de cima), fora de
   interiores/foto/TV/menu. Desligar: S.fxLens=false (Gráficos › Efeito de velocidade). */
const LENS={k:0,nit:false,nr:0,nOn:false};
function lensTarget(){const c=PL.car;if(!c||S.fxLens===false||camMode==='top'||ROOM_STAGE.mode||PL.inside||PHOTO.on||menuOpen||c.t.boat||c.t.hover||PL.heli)return 0;
 const kmh=Math.abs(c.fwd||0)*3.6;let t=Math.max(0,Math.min(1,(kmh-100)/20));t=t*t*(3-2*t);LENS.nit=!!(c.nitro&&kmh>15);return t*.5} /* r169: o auge do nitro vem pela rampa do lensTick, não mais aqui */ /* r143 (José): rampa 2× mais longa (auge a 120 km/h) e metade da força */
/* v1 r169 (José): com nitro o efeito não pula mais direto para o auge (a curva exponencial dava o salto inteiro no 1º quadro e a tela
   ia de colorida para P&B "do nada"). Agora uma rampa LENS.nr (0→1 em LENS_NIT_IN s) com suavização nas duas pontas (smoothstep) leva ao
   auge: começa devagar, acelera no meio e assenta no fim — rápido, mas sem degrau. Soltando o nitro a tela volta à cor como antes; ao religar
   a rampa continua do nível em que a tela está (não recomeça do zero nem salta). Sem nitro, o efeito por velocidade fica igual ao da r143. */
const LENS_NIT_IN=.7;
function lensTick(dt){dt=Math.max(0,dt);let t=lensTarget();
 if(LENS.nit){if(!LENS.nOn){const x=Math.min(1,LENS.k/.5);LENS.nr=x<=0?0:x>=1?1:.5-Math.sin(Math.asin(1-2*x)/3)} /* religou: continua do nível atual (inversa do smoothstep) */
  LENS.nOn=true;LENS.nr=Math.min(1,LENS.nr+dt/LENS_NIT_IN);t=Math.max(t,.5*LENS.nr*LENS.nr*(3-2*LENS.nr))}
 else{LENS.nOn=false;LENS.nr=Math.max(0,LENS.nr-dt/LENS_NIT_IN)}
 const r=t>LENS.k?(LENS.nOn?14:2.5):2.2; /* r143: entra na metade da velocidade de antes · r169: com nitro quem dita o ritmo é a rampa (o 14 só tira o serrilhado de quadro) */LENS.k+=(t-LENS.k)*(1-Math.exp(-dt*r));if(LENS.k<.002&&t===0)LENS.k=0}
