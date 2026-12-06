'use strict';
/* Coastal Chaos · js/17-veiculos.js — Veículos e ferramentas de modelagem.
   Script clássico (não é módulo): todos os js/NN-*.js dividem o mesmo escopo global e entram na ordem do index.html. */
/* ================= VEHICLES ================= */
const VT={
 sedan:{L:4.5,W:1.9,H:1.42,m:1250,acc:7.4,vmax:46,mu:1.12,steer:.6,wr:.34,wb:1.4},
 taxi:{L:4.6,W:1.9,H:1.42,m:1300,acc:7.2,vmax:45,mu:1.1,steer:.6,wr:.34,wb:1.45},
 sports:{L:4.3,W:1.98,H:1.15,m:1150,acc:10.2,vmax:62,mu:1.28,steer:.55,wr:.31,wb:1.35},
 van:{L:5.2,W:2.05,H:2.25,m:2000,acc:6.8,vmax:41,mu:1.0,steer:.55,wr:.38,wb:1.7},
 pickup:{L:5.1,W:2.0,H:1.75,m:1850,acc:7.9,vmax:47,mu:1.05,steer:.55,wr:.4,wb:1.65},
 truck:{L:7.6,W:2.4,H:3.4,m:4800,acc:5.7,vmax:36,mu:.95,steer:.5,wr:.5,wb:2.6},
 bus:{L:11,W:2.55,H:3.2,m:9000,acc:4.85,vmax:32,mu:.92,steer:.5,wr:.5,wb:3.9},
 police:{L:4.7,W:1.95,H:1.5,m:1350,acc:10.6,vmax:60,mu:1.38,steer:.62,wr:.35,wb:1.45},
 super:{L:4.5,W:2.02,H:1.1,m:1120,acc:13.6,vmax:82,mu:1.55,steer:.55,wr:.33,wb:1.45},
 conv:{L:4.4,W:1.92,H:1.15,m:1250,acc:8.6,vmax:56,mu:1.2,steer:.58,wr:.33,wb:1.38},
 hatch:{L:3.9,W:1.76,H:1.48,m:1050,acc:7.6,vmax:44,mu:1.12,steer:.64,wr:.31,wb:1.22},
 suv:{L:4.8,W:2.0,H:1.85,m:1900,acc:8.4,vmax:49,mu:1.08,steer:.56,wr:.4,wb:1.5},
 moto:{L:2.2,W:.9,H:1.45,m:260,acc:8,vmax:54,mu:1.6,steer:.61,wr:.34,wb:.74,vtw:0},
 /* v1 r188: motos novas (José: "uma de entregador de pizza, uma de guidão longo e uma de corrida, handling parecido com o GTA SA, usando a moto atual como norte").
    Números do handling.cfg do SA (MOPED/PIZZABOY, FREEWAY, NRG500) escalados pela moto atual (= PCJ-600): massa ×0,52, tração = fTractionMultiplier, esterço 35°. Ver MOTO_SA. */
 scooter:{L:1.8,W:.72,H:1.3,m:182,acc:6,vmax:30,mu:1.8,steer:.61,wr:.24,wb:.6,vtw:0},
 chopper:{L:2.5,W:.95,H:1.35,m:416,acc:7,vmax:40,mu:1.2,steer:.61,wr:.36,wb:.95,vtw:0},
 racer:{L:2.05,W:.76,H:1.22,m:208,acc:9,vmax:60,mu:1.8,steer:.61,wr:.32,wb:.7,vtw:0},
 boat:{L:6.2,W:2.4,H:1.6,m:1100,acc:8,vmax:30,mu:.5,steer:.55,wr:.2,wb:2,boat:true},
 wagon:{L:4.7,W:1.88,H:1.48,m:1350,acc:7.2,vmax:45,mu:1.1,steer:.58,wr:.34,wb:1.5},
 crossover:{L:4.4,W:1.92,H:1.68,m:1600,acc:8.6,vmax:50,mu:1.1,steer:.58,wr:.38,wb:1.4},
 mini:{L:3.3,W:1.62,H:1.5,m:850,acc:7.4,vmax:42,mu:1.12,steer:.7,wr:.29,wb:1.0},
 roadster:{L:3.9,W:1.82,H:1.05,m:1050,acc:10.4,vmax:60,mu:1.3,steer:.6,wr:.32,wb:1.22},
 jetski:{L:3.0,W:1.2,H:1.15,m:380,acc:12,vmax:40,mu:.5,steer:.66,wr:.15,wb:.9,boat:true},
 canoe:{L:3.5,W:1.2,H:.7,m:160,acc:2.6,vmax:4.6,mu:.5,steer:.5,wr:.15,wb:.9,boat:true}, /* v1 r131: barquinho a remo da lagoa (js/83) — "jet ski silencioso e lento" */
 vortex:{L:4.6,W:2.3,H:2.0,m:900,acc:9.5,vmax:38,mu:.55,steer:.55,wr:.3,wb:1.5,hover:true},
 /* v4 r80: 2 novos por categoria (esportivo, sedã, SUV/utilitário, compacto) */
 longnose:{L:4.6,W:2.0,H:1.12,m:1350,acc:10.4,vmax:62,mu:1.36,steer:.55,wr:.34,wb:1.42},
 muscle:{L:5.0,W:1.98,H:1.32,m:1700,acc:9.6,vmax:60,mu:1.22,steer:.55,wr:.36,wb:1.5},
 coupe:{L:4.5,W:1.88,H:1.32,m:1300,acc:8,vmax:50,mu:1.16,steer:.6,wr:.34,wb:1.38},
 regent:{L:5.1,W:1.95,H:1.46,m:1800,acc:7.6,vmax:48,mu:1.1,steer:.55,wr:.36,wb:1.62},
 suv7:{L:4.95,W:1.95,H:1.88,m:2100,acc:8,vmax:48,mu:1.06,steer:.55,wr:.4,wb:1.48},
 offroad:{L:4.1,W:1.9,H:1.95,m:1800,acc:7.6,vmax:44,mu:1.1,steer:.6,wr:.42,wb:1.2},
 bubble:{L:3.0,W:1.6,H:1.5,m:780,acc:7,vmax:40,mu:1.12,steer:.72,wr:.28,wb:.95},
 hothatch:{L:4.0,W:1.82,H:1.42,m:1180,acc:8.8,vmax:52,mu:1.2,steer:.64,wr:.32,wb:1.25}
};
/* v4 r80: tipo "pai" dos carros novos (tabelas antigas por tipo — câmera de capô, grade etc. — caem no pai) */
const VBASE={longnose:'sports',muscle:'sports',coupe:'sedan',regent:'sedan',suv7:'suv',offroad:'suv',bubble:'mini',hothatch:'hatch'};
function vbase(k){return VBASE[k]||k}
/* r138: arranjo de cada carro de rua (lista aprovada pelo José). layout = rótulo da ficha; drive = eixos com tração (F, R ou 4);
   frontLoad = fração estática do peso no eixo dianteiro. Tipo fora da lista cai em FR. */
const VLAYOUT={FF:['sedan','taxi','hatch','hothatch','mini','wagon','crossover','coupe'],'4x4':['suv','suv7','offroad','pickup'],
 MR:['super','sports','roadster'],RR:['bubble','bus','van'],FR:['police','conv','longnose','muscle','regent','truck']};
const VLAYOUT_DEF={FF:['F',.61],FR:['R',.53],MR:['R',.43],RR:['R',.4],'4x4':['4',.55]};
/* r140 (José: voltar a sensação da r137): a física usa o peso da r137 (motor traseiro .44, resto .53) e tração traseira; layout/drive ficam só na ficha */
const REAR_ENGINE_TYPES=new Set(['super','sports','bubble','mini','bus','van','roadster']);
/* v1 r188: tipos de moto (física, piloto, câmera, LOD e tudo que era type==='moto' passam por isMoto) */
const MOTO_T=new Set(['moto','scooter','chopper','racer']);
/* v1 r188: roupa do entregador de pizza (vermelho com boné/faixa amarelos; pele e cabelo variam) */
function PIZZA_PAL(){const sk=['#f1c27d','#c68642','#8d5524','#e0ac69'],hr=['#1a1010','#3b2214','#6b4423','#111'];return{cap:'#f2c21a',capDark:'#b38a0c',skin:sk[Math.floor(Math.random()*4)],hair:hr[Math.floor(Math.random()*4)],shirt:'#d8282a',pants:'#2a2a33',shoes:'#111',belt:'#111',stripe:'#f2c21a'}}
function isMoto(c){return !!c&&MOTO_T.has(c.type)}
for(const k in VT){const t=VT[k];
 if(!MOTO_T.has(k)&&!t.boat&&!t.hover){let lay='FR';for(const L in VLAYOUT)if(VLAYOUT[L].includes(k))lay=L;t.layout=lay;t.drive=VLAYOUT_DEF[lay][0];t.frontLoad=REAR_ENGINE_TYPES.has(k)?.44:.53}
 t.eng=t.m*t.acc;t.ks=t.m*12;t.kr=t.m*.1;t.cd=t.eng/(t.vmax*t.vmax);t.R=Math.hypot(t.L/2,t.W/2);t.tw=t.W/2-.2;
 const n=Math.max(2,Math.round(t.L/t.W));t.circ=[];for(let i=0;i<n;i++)t.circ.push(-(t.L/2-t.W/2)+i*(t.L-t.W)/(n-1));t.I=t.m*(t.L*t.L+t.W*t.W)/12}
/* v1 r187: moto com a referência da PCJ-600 do GTA SA (handling.cfg "BIKE" + bike data; valores do mtasa-blue, CHandlingManager): fSteeringLock 35° (steer .61, era .5 ≈ 29°),
   fTractionMultiplier 1,6 (já era o mu), inércia de giro pela razão fTurnMass/fMass do SA (161,7/500 = 0,323 × massa; era m·(L²+W²)/12 ≈ 0,47 × massa → entra na curva mais rápido),
   inclinação: fMaxLean 45°, fDesLean 0,93 (inclina 93% do ângulo físico atan(lateral/g)) — aplicada no syncCar (js/20). Massa (SA 500 com piloto), velocidade e aceleração ficaram como estavam. */
const PCJ_SA={mass:500,turnMass:161.7,steerLock:35,traction:1.6,maxLean:45,desLean:.93};
/* v1 r188: bike data do SA por tipo (handling.cfg; mtasa-blue CHandlingManager/CHandlingManagerSA): mass/turnMass → inércia de giro (razão × massa do jogo),
   maxLean/desLean → inclinação na curva (js/20 syncCar), speedSteer → quanto o esterço fecha com a velocidade (relativo à PCJ 0,7: lock = steer/(1+v/24·sst/0,7)),
   seat = altura do piloto sobre o chão (js/22 plRidePlace), eye = olho na 1ª pessoa (js/24), rp = postura do piloto (inclina p/ frente +, p/ trás −), dx = piloto à frente(+)/atrás(−) do centro, pose = [tronco, braço, cotovelo, coxa, joelho] do boneco 3D (js/49; v1 r206: medidos pelo banco, guidão e pedaleira de cada modelo), plate/sig = placa e piscas. */
const MOTO_SA={
 moto:{mass:500,turnMass:161.7,maxLean:45,desLean:.93,sst:.7,seat:.42,eye:[-.06,1.62,0],rp:0,plate:[-1.293,.596],sig:[[.9,.98,.12],[-1.015,.78,.085]]},
 scooter:{mass:350,turnMass:119.6,maxLean:35,desLean:.9,sst:.75,seat:.27,dx:-.22,pose:[.06,1.18,-.02,.86,.8],eye:[-.28,1.5,0],rp:0,plate:[-.93,.44],sig:[[.6,1.08,.16],[-.84,.66,.09]]},
 chopper:{mass:800,turnMass:403.3,maxLean:30,desLean:.945,sst:1.2,seat:.17,dx:-.2,pose:[-.04,1.6,-.6,1.08,.16],eye:[-.34,1.4,0],rp:0,plate:[-1.3,.5],sig:[[.7,1.0,.15],[-1.24,.66,.1]]},
 racer:{mass:400,turnMass:200,maxLean:55,desLean:.95,sst:.6,seat:.41,dx:-.2,pose:[.62,.5,-1.08,1.08,1.74],eye:[.02,1.5,0],rp:0,plate:[-1.05,.6],sig:[[.86,.86,.18],[-.98,.9,.06]]}};
for(const k in MOTO_SA){const t=VT[k],b=MOTO_SA[k];t.I=t.m*b.turnMass/b.mass;t.bike=b}
/* r40 · DESEMPENHO REAL: velocidade final e 0–100 por tipo (o teto antigo era a resistência de rolamento: ~60–105 km/h).
   [final km/h, 0–100 s, marchas, curva das marchas]. Escala: o mais rápido do jogo ficou ~1,5× o anterior (106 → 160).
   A física continua a mesma (força = motor − rolamento − arrasto); só kr/cd/acc são recalculados para bater esses números. */
const VPERF={super:[160,4.6,6,1.35],sports:[150,5.6,6,1.25],roadster:[148,5.9,6,1.25],police:[150,6.2,6,1.2],conv:[140,6.9,5,1.2],moto:[140,4.9,6,1.3],scooter:[95,8.2,3,1],chopper:[125,6.8,4,.95],racer:[153,4.1,6,1.35],
 crossover:[132,9,5,1.05],longnose:[155,5.3,6,1.3],muscle:[146,5.9,5,1.15],coupe:[136,7.8,6,1.15],regent:[140,7.9,6,1.1],suv7:[128,10.2,5,1],offroad:[118,11.6,5,.95],bubble:[105,13.2,4,1],hothatch:[138,7.2,6,1.2],suv:[130,9.6,5,1],sedan:[128,9.6,5,1.1],wagon:[125,10.2,5,1.1],taxi:[125,10.2,5,1.1],pickup:[125,10.6,5,.95],hatch:[122,10.6,5,1.05],mini:[115,11.4,4,1],van:[110,13.5,5,.95],truck:[95,19,8,.9],bus:[85,23,6,.85]};
/* r138: fração do peso sobre os eixos com tração (limite da largada) */
function vDriveShare(t){return 1-(t.frontLoad??.5)} /* r140: tração traseira na física (como na r137) */
for(const k in VPERF){const t=VT[k],[top,t100,ng,gp]=VPERF[k],vt=top/3.6,capA=vDriveShare(t)*1.25*t.mu*9.81;
 const sim=acc=>{const thr=Math.min(acc,capA),kk=.6*thr/(4*vt),cd=.4*thr/(vt*vt);let v=0,tt=0;const goal=Math.min(27.78,vt*.92);while(v<goal&&tt<60){const a=Math.min(acc,capA)-4*kk*v-cd*v*v;v+=a*.02;tt+=.02}return tt*(27.78/goal)};
 let lo=1,hi=40;for(let i=0;i<28;i++){const mid=(lo+hi)/2;if(sim(mid)>t100)lo=mid;else hi=mid}const acc=(lo+hi)/2,thr=Math.min(acc,capA);
 t.acc=acc;t.eng=t.m*acc;t.kr=t.m*.6*thr/(4*vt);t.cd=t.m*.4*thr/(vt*vt);t.top=vt;t.gears=ng;t.gp=gp}
/* marcha atual pelo desempenho do tipo: trocas mais curtas no começo e mais longas no fim (curva gp); barcos e hover ficam com o esquema antigo */
/* v3 r39: marcha ré = 1 marcha só, até 30 km/h (REV_MAX em m/s). revK = fração da força de ré conforme a velocidade de ré (rv>0):
   cheia até ~0,45 m/s antes do limite, zero logo acima dele e negativa acima (segura o carro em descida/empurrão). Física (carStep/boatStep), som e HUD usam. */
const REV_MAX=30/3.6;function revK(rv){return rv<=0?1:clamp((REV_MAX+.15-rv)/.6,-1,1)}
/* v1 r9→r10: 3º valor = giro PROPORCIONAL à velocidade na marcha (velocidade ÷ velocidade de corte da marcha), como num câmbio de verdade:
   ao subir de marcha o giro cai só até b(g)/b(g+1) (≈45% na 1ª→2ª, ≈75% nas últimas), não até zero. O 2º valor (0..1 dentro da faixa) continua igual. */
function engGear(c,sp){const t=c.t;if(!t.gears){const G=ENG_GEARS,gs=Math.max(2.5,t.vmax*.14);const g=Math.min(G-1,Math.floor(sp/gs));let r=(sp-g*gs)/gs;if(g===G-1)r=Math.min(1.6,r);return[g,r,Math.min(1.6,sp/((g+1)*gs))]}
 const n=t.gears,top=t.top*.97,f=Math.min(1,sp/top);let g=0;while(g<n-1&&f>Math.pow((g+1)/n,t.gp))g++;if(c._eg>g&&c._eg<n&&f>.5*Math.pow((c._eg+1)/n,t.gp))g=c._eg;c._eg=g; /* v1 r10: redução só quando o giro cairia abaixo de ~50% (antes reduzia no limite e o giro pulava para o corte) */
 const a=Math.pow(g/n,t.gp),b=Math.pow((g+1)/n,t.gp);let r=Math.max(0,(f-a)/Math.max(.001,b-a)),p=f/Math.max(.001,b);if(sp>top){r=1+(sp-top)/top*2;p=r}return[g,Math.min(1.6,r),Math.min(1.6,p)]}
function randomType(st,x,z){const b=randomType0(st,x,z),r=R2();
 if(b==='moto')return r<.38?'scooter':r<.52?'chopper':r<.66?'racer':'moto'; /* v1 r188: motos novas na fatia da moto (scooter de entrega é a mais comum) */
 /* v4 r80: variantes novas saem da mesma fatia do tipo pai (o total de cada categoria na rua não muda) */
 return b==='sedan'?(r<.3?'wagon':r<.4?'coupe':r<.48?'regent':b):b==='suv'?(r<.38?'crossover':r<.6?'suv7':r<.72?'offroad':b):b==='hatch'?(r<.32?'mini':r<.42?'bubble':r<.54?'hothatch':b):b==='conv'&&r<.45?'roadster':b==='sports'?(r<.2?'longnose':r<.42?'muscle':b):b==='pickup'&&x!==undefined&&city.ext&&isRural(x,z)&&r<.2?'offroad':b}
function randomType0(st,x,z){const r=R2();
 if(x!==undefined&&city.ext){if(isRural(x,z))return r<.45?'pickup':r<.70?'suv':r<.9?'truck':'van';
  if(outDist(x,z)>-95&&onBeach(x,z))return r<.28?'conv':r<.4?'sports':r<.5?'moto':r<.6?'hatch':r<.72?'sedan':r<.8?'suv':r<.9?'taxi':'van';
  const dc=Math.hypot(x-city.ext/2,z-city.ext/2)/(city.ext*.7);if(dc>.55&&!st.synth&&r<.3)return r<.12?'suv':r<.22?'hatch':'pickup'}
 if(st.synth){return r<.3?'sedan':r<.42?'sports':r<.48?'conv':r<.56?'taxi':r<.64?'hatch':r<.71?'moto':r<.78?'van':r<.85?'pickup':r<.93?'truck':'bus'}
 if(r>.93)return'moto';return r<.28?'sedan':r<.45?'taxi':r<.52?'sports':r<.6?'hatch':r<.67?'suv':r<.75?'van':r<.83?'pickup':r<.89?'truck':r<.91?'conv':'bus'}
/* v78: luz dos postes SO na pintura dos veiculos (postes sem PointLight na cena). 4 postes virtuais (nearLampLights) em
   coordenadas de mundo; mesma atenuacao do PointLight (decay 2, alcance 14) e mesmo difuso Lambert. So os pixels de carro pagam. */
const CAR_LAMP={p:{value:[0,1,2,3].map(()=>new THREE.Vector3())},c:{value:[0,1,2,3].map(()=>new THREE.Color(0,0,0))}};
function carLampSync(){for(let i=0;i<4;i++){const s=nearLampLights[i],l=s&&s.light;if(l&&l.intensity>0){CAR_LAMP.p.value[i].copy(l.position);CAR_LAMP.c.value[i].copy(l.color).multiplyScalar(l.intensity)}else CAR_LAMP.c.value[i].setRGB(0,0,0)}}
function carLampInject(sh){gzOffSh(sh); /* v1 r14: lataria já tem o chapisco próprio (sem o GRÃO) */sh.uniforms.cLP=CAR_LAMP.p;sh.uniforms.cLC=CAR_LAMP.c;{const K=skyMat.uniforms;sh.uniforms.fxK=SHFX.U.fxK;sh.uniforms.cBurnt={value:0};sh.uniforms.top=K.top;sh.uniforms.hor=K.hor;sh.uniforms.sunDir=K.sunDir;sh.uniforms.night=K.night;sh.uniforms.sunDim=K.sunDim;sh.uniforms.csSun=K.csSun;sh.uniforms.synth=K.synth;sh.uniforms.wK=WTR.U.wK}
 sh.vertexShader='varying float vCarGlass;varying vec3 vCWp;varying vec3 vCLp;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vCarGlass=float(uv.x==-8.);vCLp=transformed;vec4 carPos=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n carPos=instanceMatrix*carPos;\n#endif\n vCWp=(modelMatrix*carPos).xyz;');
 sh.fragmentShader='varying vec3 vCLp;varying float vCarGlass;uniform vec4 wK;uniform float synth;uniform vec3 cLP[4];uniform vec3 cLC[4];varying vec3 vCWp;uniform vec4 fxK;uniform float cBurnt,night,sunDim,csSun;uniform vec3 top,hor,sunDir;\n'+sh.fragmentShader.replace('#include <tonemapping_fragment>',CAR_SKY_GLSL+CAR_GLASS_GLSL+'\n#include <tonemapping_fragment>').replace('#include <color_fragment>','#include <color_fragment>\n /* v5 r15 (José): chapisco milimétrico na pintura (pontos de ~4 mm em coordenada LOCAL do carro, ±3,5%; some de 3 a 9 m da câmera para não cintilar) */\n if(vCarGlass<.5){float cpD=distance(vCWp,cameraPosition);if(cpD<9.){vec3 cpC=floor(vCLp*260.);float cpH=fract(sin(dot(cpC,vec3(12.9898,78.233,37.719)))*43758.5453);diffuseColor.rgb*=1.+(cpH-.5)*.07*(1.-smoothstep(3.,9.,cpD));}}').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n {vec3 cN=inverseTransformDirection(geometry.normal,viewMatrix);for(int i=0;i<4;i++){if(cLC[i].r+cLC[i].g+cLC[i].b<=0.0)continue;vec3 lv=cLP[i]-vCWp;float d=length(lv);float at=pow(saturate(1.0-d/14.0),2.0);float nl=saturate(dot(cN,lv/max(d,.001)));reflectedLight.directDiffuse+=cLC[i]*(at*nl)*material.diffuseColor;}}')}
/* v3 r25: reflexo do céu na lataria (SHFX fxK.w): Fresnel com as cores do skyMat (top/hor, compartilhadas: acompanha
   dia, pôr do sol, noite e outros mundos sem CPU), abaixo do horizonte reflete "chão" escuro (a linha do horizonte na porta),
   e um brilho pequeno do sol. Carcaça queimada (cBurnt) fica sem. */
const CAR_SKY_GLSL=`if(fxK.w>.5&&cBurnt<.5){vec3 cV=normalize(vCWp-cameraPosition);vec3 cNw=normalize(inverseTransformDirection(normal,viewMatrix));if(dot(cNw,cV)>0.)cNw=-cNw;
 vec3 cR=reflect(cV,cNw);float cT=clamp(dot(-cV,cNw),0.,1.);float cF=.05+.55*pow(1.-cT,3.);float cU=cR.y;
 vec3 cSk=cU>0.?mix(hor,top,pow(cU,.6)):mix(hor*.5,hor*.16+vec3(.03),smoothstep(0.,.18,-cU));
 cSk+=hor*.22*(1.-smoothstep(0.,.07,abs(cU-.015)))*(1.-night);
 vec3 cSd=normalize(sunDir);float cS=pow(max(dot(cR,cSd),0.),260.)*2.*smoothstep(-.03,.08,cSd.y)*sunDim*(1.-.85*csSun)*(1.-night);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,cSk*mix(1.,.65,night),cF*mix(.6,.35,night))+vec3(1.,.93,.8)*cS;}`;
const CAR_GLASS_GLSL=`if(vCarGlass>.5 && fxK.z>.5 && cBurnt<.5){
 vec3 wrW=vCWp,wrV=normalize(wrW-cameraPosition),wrN=normalize(inverseTransformDirection(normal,viewMatrix));
 if(dot(wrN,wrV)>0.)wrN=-wrN;
 vec3 vWrW=wrW;float wrDist=length(wrW-cameraPosition),wrG=1.;
 ${WINDOW_REFLECTION_GLSL}
}
/* v1 r61 (José): vidro nunca clareia a ponto de sumir na lataria (de manhã/tarde o reflexo do céu deixava o vidro quase branco
   e a viatura branca parecia sem janela). Teto de luminância no vidro; o brilho pontual do sol (> 1,2) passa. */
if(vCarGlass>.5&&cBurnt<.5){float gL=dot(gl_FragColor.rgb,vec3(.299,.587,.114));if(gL<1.2)gl_FragColor.rgb*=min(1.,mix(.34,.22,night)/max(gL,1e-3));}`;
const carBodyMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.18});
carBodyMat.onBeforeCompile=carLampInject;carBodyMat.customProgramCacheKey=()=>'carLamp';
const carLightMat=new THREE.MeshBasicMaterial({vertexColors:true});
// v226: luzes dos estacionados apagadas sem novos materiais, shaders, luzes ou buffers.
function carLampOn(c){
 if(!c||!c.alive||c.exploded)return false;
 /* r38: luz ligada = carro com alguém dirigindo (jogador, trânsito, perseguição, jogador online), mesmo parado no sinal.
    Desligado só quando ninguém está ao volante (estacionado, abandonado, motorista arrancado). O farol de verdade do jogador (spot) continua no HEAD/headOn. */
 if(c===PL.car)return true;
 return !!(c.ai||c.mode==='rail'||c.mode==='net'||c.chase||c.rider&&c.hasRider!==false&&isMoto(c)&&c.ai)||Math.abs(c.fwd||0)>.65;
}
// v101: carroceria dos carros de perto com a abertura das caixas de roda recortada no shader (espaço local do chassi).
// A roda aparece inteira dentro do arco (inclusive esterçada) e substitui o antigo truque de esconder a metade de cima da roda.
const HOLE_MATS=new Map();
function carHoleMat(c,burnt){const t=c.t,k=c.type+(burnt?'#b':'');let m=HOLE_MATS.get(k);if(m)return m;
 m=(burnt?burntMat:carBodyMat).clone();const A=t.arch||{r0:t.wr+.042,zi:t.tw-.18,capF:9,capR:9},U={hWb:{value:t.wb},hWr:{value:t.wr},hR0:{value:A.r0},hZi:{value:A.zi},hRear:{value:c.type==='truck'?0:1},hCapF:{value:A.capF},hCapR:{value:A.capR},cBurnt:{value:burnt?1:0},hCab:{value:t.cabCut?new THREE.Vector4(t.cabCut[0],t.cabCut[1],t.cabCut[2],1):new THREE.Vector4(1,0,0,0)}};
 m.onBeforeCompile=sh=>{carLampInject(sh);Object.assign(sh.uniforms,U);sh.vertexShader='varying vec3 vLp;varying float vArch;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLp=position;vArch=float(uv.x==-9.);');
  sh.fragmentShader='uniform float hWb,hWr,hR0,hZi,hRear,hCapF,hCapR;uniform vec4 hCab;varying vec3 vLp;varying float vArch;\n'+sh.fragmentShader.replace('void main() {','void main() {\n if(vArch>.5){if(!gl_FrontFacing)discard;}else{\n if(hCab.w>.5&&vLp.x>hCab.x&&vLp.x<hCab.y&&abs(vLp.z)<hCab.z&&vLp.y>.6&&vLp.y<.92)discard;\n if(abs(vLp.z)>hZi){float dy=vLp.y-hWr,r2=hR0*hR0*.998,df=vLp.x-hWb,dr=vLp.x+hWb;if((df*df+dy*dy<r2&&vLp.y<hCapF-.001)||(hRear>.5&&dr*dr+dy*dy<r2&&vLp.y<hCapR-.001))discard;}}').replace('vec3 totalEmissiveRadiance = emissive;','vec3 totalEmissiveRadiance = emissive;\n if(!gl_FrontFacing&&vArch<.5)diffuseColor.rgb*=.28;')};m.side=THREE.DoubleSide; /* v5 r26b (José): lado de dentro da lataria desenhado escuro (forro): pelo vidro não se vê o mundo através da carcaça nem das colunas */
 m.customProgramCacheKey=()=>'carHoleL';m.userData.carBody=true;HOLE_MATS.set(k,m);return m}
const wheelMat=new THREE.MeshStandardMaterial({color:0x151515,roughness:.8});
const hubMat=new THREE.MeshStandardMaterial({color:0x9a9a9a,roughness:.4,metalness:.5});
const wheelGeo=new THREE.CylinderGeometry(1,1,.32,16);wheelGeo.rotateX(Math.PI/2);
// v101: roda de liga com aro, 5 raios e cubo (antes era só um disco minúsculo no centro do pneu)
const hubGeo=(()=>{const m=new MB(),c=new THREE.Color(1,1,1),ring=new THREE.RingGeometry(.5,.64,12).toNonIndexed(),sp=new THREE.BoxGeometry(.16,.44,.035).toNonIndexed();
 for(const s of [1,-1]){m.geo(ring,mtx(0,0,s*.171,1,1,1,0,s>0?0:Math.PI,0),c);for(let k=0;k<5;k++){const a=k*Math.PI*2/5;m.geo(sp,mtx(-Math.sin(a)*.29,Math.cos(a)*.29,s*.163,1,1,1,0,0,a),c)}}
 m.geo(new THREE.CylinderGeometry(.13,.13,.37,8).toNonIndexed(),mtx(0,0,0,1,1,1,Math.PI/2,0,0),c);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(m.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(m.n,3));if(m.idx)g.setIndex(m.idx);return g})();
const CAR_WHEEL_CAP=512,CAR_WHEEL_IM=new THREE.InstancedMesh(wheelGeo,wheelMat,CAR_WHEEL_CAP),CAR_HUB_IM=new THREE.InstancedMesh(hubGeo,hubMat,CAR_WHEEL_CAP);
CAR_WHEEL_IM.castShadow=true;CAR_WHEEL_IM.receiveShadow=false;CAR_WHEEL_IM.frustumCulled=false;CAR_WHEEL_IM.count=0;CAR_WHEEL_IM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
CAR_HUB_IM.castShadow=false;CAR_HUB_IM.receiveShadow=false;CAR_HUB_IM.frustumCulled=false;CAR_HUB_IM.count=0;CAR_HUB_IM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(CAR_WHEEL_IM,CAR_HUB_IM);
function attachCarWheelMeshes(c){if(!c||!c.wheels||c.hasWheelMeshes)return;c.hasWheelMeshes=true;const r=c.t.wr;for(const wh of c.wheels){const wm=new THREE.Mesh(wheelGeo,wheelMat);wm.scale.copy(wh.w.scale);wm.rotation.copy(wh.w.rotation);wm.castShadow=true;wm.add(new THREE.Mesh(hubGeo,hubMat));wh.piv.remove(wh.w);wh.piv.add(wm);wh.w=wm}if(c.mudWheelMat&&(c.grime||0)>=.25&&typeof mudWheels==='function')mudWheels(c,true,Math.min(.5,(c.grime-.25)*.8))}
function syncCarWheelInstances(){let n=0;for(const c of vehicles){if(!c.g||!c.g.visible||!c.wheels||c.hasWheelMeshes)continue;c.g.updateMatrixWorld();for(const wh of c.wheels){if(!wh.piv.visible||n>=CAR_WHEEL_CAP)continue;CAR_WHEEL_IM.setMatrixAt(n,wh.w.matrixWorld);CAR_HUB_IM.setMatrixAt(n,wh.w.matrixWorld);n++}}CAR_WHEEL_IM.count=n;CAR_HUB_IM.count=n;if(n){CAR_WHEEL_IM.instanceMatrix.needsUpdate=true;CAR_HUB_IM.instanceMatrix.needsUpdate=true}}
const WHEEL_FULL=new THREE.CylinderGeometry(1,1,.32,16).toNonIndexed();WHEEL_FULL.rotateX(Math.PI/2);
const WHEEL_NI=new THREE.CylinderGeometry(1,1,.32,16,1,false,-Math.PI/2,Math.PI).toNonIndexed();WHEEL_NI.rotateX(Math.PI/2); // carros distantes: só a metade de baixo da roda
const vehicles=[];let vid=0;
const LANES=[1.9,5.6];
function rearGlassSurface(cabin,x){
 for(let i=0;i<cabin.length-1;i++){const a=cabin[i],b=cabin[i+1];if(x<a.x||x>b.x)continue;const t=(x-a.x)/(b.x-a.x||1);return{y:a.p[2][1]+(b.p[2][1]-a.p[2][1])*t,half:a.p[2][0]+(b.p[2][0]-a.p[2][0])*t}}
 throw new Error('Rear glass sample outside cabin');
}
function addRearGlassSlats(body,cabin,xRear,xRoof,color){
 const span=xRoof-xRear,thick=.016,skin=.006;
 for(let j=0;j<5;j++){
  const x=xRear+span*(.15+j*.16),w=.055;
  // Split at the actual cabin sections: both low and high detail stay flush to their glass.
  const xs=[x-w/2,...cabin.map(c=>c.x).filter(v=>v>x-w/2&&v<x+w/2),x+w/2];
  for(let k=0;k<xs.length-1;k++){
   const a=xs[k],b=xs[k+1],u=rearGlassSurface(cabin,a),v=rearGlassSurface(cabin,b),half=Math.min(u.half,v.half)*.94;
   const mb=new MB();mb.box(a,0,-half,b,thick,half,color,{bottom:true});
   for(let i=0;i<mb.p.length;i+=3){const t=(mb.p[i]-a)/(b-a);mb.p[i+1]+=u.y+(v.y-u.y)*t+skin}
   // Transform normals with the same shear as the inclined strip geometry.
   const slope=(v.y-u.y)/(b-a);for(let i=0;i<mb.n.length;i+=3){let nx=mb.n[i]-slope*mb.n[i+1],ny=mb.n[i+1],nz=mb.n[i+2];const l=Math.hypot(nx,ny,nz)||1;mb.n[i]=nx/l;mb.n[i+1]=ny/l;mb.n[i+2]=nz/l}
   const b0=body.p.length/3;body.p.push(...mb.p);body.n.push(...mb.n);body.u.push(...mb.u);body.c.push(...mb.c);if(body.idx){if(mb.idx)for(const x of mb.idx)body.idx.push(b0+x);else for(let q=0,qn=mb.p.length/3;q<qn;q++)body.idx.push(b0+q)}
  }
 }
}
// ===== v105: ferramentas de modelagem compartilhadas (a mesma receita dos carros: seções + loft + normais suavizadas) =====
// superelipse (e=2 elipse; maior = mais "quadrada" com cantos redondos). Pontos [z,y] começando embaixo, sentido anti-horário.
function supSec(rz,ry,cy,n,e){const p=[],q=2/(e||2);for(let k=0;k<n;k++){const t=-Math.PI/2+k/n*Math.PI*2,c=Math.cos(t),s=Math.sin(t);p.push([rz*Math.sign(c)*Math.pow(Math.abs(c),q),cy+ry*Math.sign(s)*Math.pow(Math.abs(s),q)])}return p}
// suaviza as normais (média por vértice de mesma posição+cor): superfícies redondas sem perder as divisas de cor
function mbSoft(mb,start,keep){keep=keep===undefined?.3:keep;const N=new Map(),key=i=>Math.round(mb.p[i]*1e4)+','+Math.round(mb.p[i+1]*1e4)+','+Math.round(mb.p[i+2]*1e4)+':'+mb.c[i].toFixed(3)+mb.c[i+1].toFixed(3)+mb.c[i+2].toFixed(3);
 for(let i=start;i<mb.p.length;i+=3){const k=key(i),v=N.get(k)||[0,0,0];v[0]+=mb.n[i];v[1]+=mb.n[i+1];v[2]+=mb.n[i+2];N.set(k,v)}
 for(let i=start;i<mb.p.length;i+=3){const v=N.get(key(i)),l=Math.hypot(...v)||1;let x=mb.n[i]*keep+v[0]/l*(1-keep),y=mb.n[i+1]*keep+v[1]/l*(1-keep),z=mb.n[i+2]*keep+v[2]/l*(1-keep);const m=Math.hypot(x,y,z)||1;mb.n[i]=x/m;mb.n[i+1]=y/m;mb.n[i+2]=z/m}}
// loft de estações {x,rz,ry,cy,e} com cor por quad (x,y,z do meio do quad)
function mbLoftSt(mb,ST,n,colF,soft){const BS=ST.map(o=>({x:o.x,cy:o.cy,p:supSec(o.rz,o.ry,o.cy,n,o.e)})),start=mb.p.length;
 mb.loft(BS,(a,i)=>{if(a<0||a>=BS.length-1)return colF((a<0?BS[0]:BS[BS.length-1]).x,BS[0].cy,0,true);const A=BS[a],B=BS[a+1],j=(i+1)%n;return colF((A.x+B.x)/2,(A.p[i][1]+A.p[j][1]+B.p[i][1]+B.p[j][1])/4,(A.p[i][0]+A.p[j][0])/2,false)});
 if(soft!==false)mbSoft(mb,start);return BS}
// superfície aerodinâmica (asa, estabilizador, deriva, pá): perfil entre duas pontas {le,te,s,v,t}; vert=true → envergadura em y
function mbFoil(mb,A,B,col,vert){const sec=o=>{const c=o.le-o.te,T=o.t;return[[o.le,0],[o.le-c*.05,T*.42],[o.le-c*.3,T*.5],[o.le-c*.7,T*.26],[o.te,T*.04],[o.te,-T*.04],[o.le-c*.7,-T*.14],[o.le-c*.3,-T*.28],[o.le-c*.05,-T*.24]]};
 const P=(o,q)=>vert?[q[0],o.s,o.v+q[1]]:[q[0],o.v+q[1],o.s],C=o=>vert?[(o.le*.6+o.te*.4),o.s,o.v]:[(o.le*.6+o.te*.4),o.v,o.s],a=sec(A),b=sec(B),n=a.length,ca=C(A),cb=C(B),mid=[(ca[0]+cb[0])/2,(ca[1]+cb[1])/2,(ca[2]+cb[2])/2],start=mb.p.length;
 for(let i=0;i<n;i++){const j=(i+1)%n;mb.qa(P(A,a[i]),P(A,a[j]),P(B,b[j]),P(B,b[i]),col,mid)}
 for(const[E,e,o] of [[A,a,cb],[B,b,ca]]){const c0=C(E);for(let i=0;i<n;i++){const j=(i+1)%n;mb.qa(c0,P(E,e[i]),P(E,e[j]),P(E,e[j]),col,o)}}
 mbSoft(mb,start,.55)}
// copia um MB aplicando uma matriz (girar/posicionar peças repetidas, ex.: pás do rotor)
function mbAddXf(dst,src,m){const v=new THREE.Vector3(),nm=new THREE.Matrix3().getNormalMatrix(m),b0=dst.p.length/3;for(let i=0;i<src.p.length;i+=3){v.set(src.p[i],src.p[i+1],src.p[i+2]).applyMatrix4(m);dst.p.push(v.x,v.y,v.z);v.set(src.n[i],src.n[i+1],src.n[i+2]).applyMatrix3(nm).normalize();dst.n.push(v.x,v.y,v.z);dst.c.push(src.c[i],src.c[i+1],src.c[i+2])}for(const u of src.u)dst.u.push(u);if(dst.idx){if(src.idx)for(const x of src.idx)dst.idx.push(b0+x);else for(let k=0,n=src.p.length/3;k<n;k++)dst.idx.push(b0+k)}}
// tubo entre dois pontos (corrimão, trem de pouso, estrutura)
function mbTube(mb,a,b,r,col,seg){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz)||1e-3,q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx/L,dy/L,dz/L)),m=new THREE.Matrix4().compose(new THREE.Vector3((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),q,new THREE.Vector3(r,L,r));mb.geo(seg||GEO.cyl,m,col)}
// z da lateral da carroceria numa seção (pontos [z,y] do lado direito, de baixo pra cima)
function carZAt(P,y){if(y<=P[0][1])return P[0][0];let best=P[0][0];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];if(a[0]<=0||b[0]<=0||b[1]<a[1])break;if(y<=b[1]){const k=(y-a[1])/((b[1]-a[1])||1);return a[0]+(b[0]-a[0])*k}best=b[0]}return best}
const CAR_PLATE_BASE={}; // alturas reais das placas originais, determinadas pelo para-choque
/* v3 r43 · CARG: esferas/cilindros PRÓPRIOS dos veículos, com menos lados que o GEO geral (GEO.sph = 18×12 = 396 triângulos;
   eram ~70% dos triângulos de cada carro: 2 faróis + 2 lanternas + 2 espelhos + 4 setas). Normais continuam lisas: a luz fica redonda,
   só o contorno fica poligonal (visual PS2). Por tamanho: sph (peças grandes: motor de popa, tanque da moto) 12×8 = 168,
   mid (frisos/saias) 10×6 = 100, lamp (faróis/lanternas) 8×6 = 80, mirror (retrovisor) 8×5 = 64, tiny (setas/neblina) 6×4 = 36, cyl 10 lados, rod (varetas finas: guidão, corrimão, antena) 6 lados.
   O LOD instanciado (buildInstancing) troca estes campos por versões ainda menores durante a montagem e devolve no fim. */
const CARG={sph:new THREE.SphereGeometry(1,12,8).toNonIndexed(),mid:new THREE.SphereGeometry(1,10,6).toNonIndexed(),lamp:new THREE.SphereGeometry(1,8,6).toNonIndexed(),
 mirror:new THREE.SphereGeometry(1,8,5).toNonIndexed(),tiny:new THREE.SphereGeometry(1,6,4).toNonIndexed(),cyl:new THREE.CylinderGeometry(1,1,1,10).toNonIndexed(),rod:new THREE.CylinderGeometry(1,1,1,6).toNonIndexed()};
/* v1 r188: modelos das motos novas (mesmo sistema da moto: x = frente, y = cima, z = lado; rodas pelo t.wb/t.wr).
   scooter = scooter de entrega (piso plano, escudo, carenagem traseira; baú amarelo de entrega quando cargo ≠ branco),
   chopper = guidão alto e garfo longo inclinado, banco baixo, motor V, escapes cromados compridos,
   racer = moto de pista carenada (bolha, rabeta alta, semi-guidão). Placa no mesmo padrão da moto (MOTO_SA.plate). */
function motoNewParts(type,col,st,body,li,cargoHex,hl,tl,glass){
 const blk=COL('#18181c'),chr=COL('#b8bcc4'),eng=COL('#3a3a40'),dk=COL('#55555c'),grip=COL('#222'),b=VT[type].bike;
 const plate=(px,py)=>{for(const side of [-1,1])body.box(px+.04,py+.07,side*.12-.015,px+.3,py+.1,side*.12+.015,blk);body.box(px+.026,py-.02,-.184,px+.058,py+.126,.184,blk);
  li.box(px+.015,py-.009,-.173,px+.025,py+.116,.173,COL('#f2f2ef'));li.box(px+.011,py+.1,-.173,px+.015,py+.118,.173,COL('#1f4fb4'))};
 if(type==='scooter'){
  body.cbox(-.32,.2,-.16,.36,.27,.16,blk,.03);                                   /* piso */
  body.cbox(-.8,.28,-.2,-.08,.72,.2,col,.13);                                     /* carenagem traseira (cobre o motor) */
  body.geo(CARG.sph,mtx(-.5,.66,0,.36,.12,.2),col);
  body.cbox(-.66,.72,-.15,-.06,.82,.15,blk,.05);                                  /* banco */
  body.cbox(.3,.24,-.21,.44,.98,.21,col,.07);                                     /* escudo de pernas */
  body.geo(CARG.sph,mtx(.6,.46,0,.2,.06,.11),col);                                /* para-lama dianteiro */
  body.geo(CARG.rod,mtx(.52,.72,0,.032,.86,.032,0,0,.16),chr);                    /* coluna */
  body.cbox(.44,1.02,-.11,.6,1.17,.11,col,.05);                                   /* farol/guidão carenado */
  body.geo(CARG.rod,mtx(.5,1.12,0,.02,.6,.02,Math.PI/2,0,0),blk);for(const zs of [-1,1])body.geo(CARG.rod,mtx(.5,1.12,zs*.27,.03,.1,.03,Math.PI/2,0,0),grip);
  for(const zs of [-1,1])body.geo(CARG.rod,mtx(.47,1.24,zs*.2,.008,.16,.008),blk),body.geo(CARG.sph,mtx(.47,1.32,zs*.21,.035,.025,.05),chr); /* retrovisores */
  body.geo(CARG.cyl,mtx(-.5,.24,.17,.04,.45,.04,0,0,Math.PI/2-.12),chr);          /* escape */
  body.cbox(-.86,.8,-.13,-.5,.84,.13,blk,.01);                                    /* bagageiro */
  if(cargoHex&&cargoHex!=='#ffffff'){body.cbox(-.9,.84,-.21,-.46,1.2,.21,COL(cargoHex),.03);body.box(-.912,1.0,-.214,-.448,1.06,.214,COL('#d8282a'))} /* baú de entrega */
  li.geo(CARG.lamp,mtx(.61,1.1,0,.03,.05,.07),hl);li.geo(CARG.lamp,mtx(-.82,.62,0,.025,.04,.08),tl);
  plate(b.plate[0],b.plate[1]);
 }else if(type==='chopper'){
  body.geo(CARG.rod,mtx(-.05,.42,0,.035,1.3,.035,0,0,Math.PI/2),chr);            /* quadro baixo */
  body.cbox(-.28,.3,-.13,.2,.6,.13,eng,.06);                                      /* motor */
  for(const [x,rz] of [[-.12,.45],[.1,-.45]])body.geo(CARG.cyl,mtx(x,.72,0,.1,.32,.1,0,0,rz),chr); /* cilindros em V */
  body.geo(CARG.sph,mtx(.32,.86,0,.32,.12,.17),col);                              /* tanque gota */
  body.cbox(-.6,.62,-.19,-.02,.72,.19,blk,.06);                                   /* banco baixo */
  body.cbox(-.7,.7,-.1,-.62,1.12,.1,blk,.03);                                     /* encosto */
  body.geo(CARG.sph,mtx(-.98,.55,0,.42,.1,.17),col);                              /* para-lama traseiro */
  for(const zs of [-.11,.11])body.geo(CARG.rod,mtx(.74,.72,zs,.028,.92,.028,0,0,.55),chr); /* garfo longo inclinado */
  body.cbox(.48,1.0,-.14,.62,1.08,.14,chr,.02);                                   /* mesa do garfo */
  for(const zs of [-1,1])body.geo(CARG.rod,mtx(.5,1.27,zs*.3,.02,.46,.02,0,0,.1),chr); /* guidão alto (subidas) */
  body.geo(CARG.rod,mtx(.47,1.5,0,.02,.66,.02,Math.PI/2,0,0),chr);for(const zs of [-1,1])body.geo(CARG.rod,mtx(.4,1.5,zs*.36,.032,.16,.032,0,Math.PI/2,Math.PI/2),grip);
  body.geo(CARG.sph,mtx(.76,.98,0,.11,.11,.11),chr);
  for(const [y,zs] of [[.32,.2],[.44,.22]])body.geo(CARG.cyl,mtx(-.55,y,zs,.04,1.1,.04,0,0,Math.PI/2-.04),chr); /* escapes */
  li.geo(CARG.lamp,mtx(.86,.98,0,.03,.08,.08),hl);li.geo(CARG.lamp,mtx(-1.24,.62,0,.025,.035,.07),tl);
  plate(b.plate[0],b.plate[1]);
 }else{
  body.cbox(-.25,.34,-.14,.3,.7,.14,eng,.06);                                     /* motor */
  body.cbox(-.15,.3,-.14,.48,.5,.14,col,.08);                                    /* carenagem de baixo */
  body.cbox(.34,.5,-.15,.9,.92,.15,col,.12);body.geo(CARG.sph,mtx(.62,.74,0,.34,.2,.16),col);                                       /* carenagem frontal */
  body.cbox(.56,.9,-.1,.76,1.04,.1,glass,.04);                                   /* bolha */
  body.geo(CARG.sph,mtx(.15,.94,0,.3,.12,.16),col);                               /* tanque */
  body.cbox(-.45,.88,-.13,-.05,.96,.13,blk,.04);                                  /* banco */
  body.cbox(-.98,.84,-.11,-.4,1.02,.11,col,.06);                                  /* rabeta alta */
  body.geo(CARG.sph,mtx(.72,.5,0,.18,.05,.1),col);                                /* para-lama */
  for(const zs of [-.08,.08])body.geo(CARG.rod,mtx(.66,.66,zs,.028,.62,.028,0,0,.42),chr);
  for(const zs of [-1,1])body.geo(CARG.rod,mtx(.44,1.0,zs*.17,.025,.2,.025,Math.PI/2,0,0),grip); /* semi-guidão */
  body.geo(CARG.cyl,mtx(-.62,.78,.13,.06,.4,.06,0,0,Math.PI/2-.35),chr);         /* escape sob a rabeta */
  for(const zs of [-1,1])li.geo(CARG.lamp,mtx(.93,.8,zs*.08,.03,.04,.05),hl);li.geo(CARG.lamp,mtx(-.99,.94,0,.025,.03,.07),tl);
  plate(b.plate[0],b.plate[1]);
 }
}
function carParts(type,colHex,st,body,li,cargoHex,riderMB,detail=false){
 const t=VT[type],L=t.L,W=t.W,hw=W/2;
 const col=COL(colHex),dark=COL('#1c1c20'),glass=COL(st.synth?'#151a2a':'#1e2836'),hl=COL('#fff4cc'),tl=COL('#ff1a2a');
 if(!t.boat&&!t.hover)body.carGlassColor=glass;
 const lights=(fy0,fy1,inset,w)=>{li.box(L/2-.04,fy0,-hw+inset,L/2+.03,fy1,-hw+inset+w,hl);li.box(L/2-.04,fy0,hw-inset-w,L/2+.03,fy1,hw-inset,hl);
  li.box(-L/2-.03,fy0,-hw+inset,-L/2+.04,fy1,-hw+inset+w,tl);li.box(-L/2-.03,fy0,hw-inset-w,-L/2+.04,fy1,hw-inset,tl)};
 if(type==='boat'){const wh=COL('#f2f2ee'),blk=COL('#1c1c22'),gl=COL(st.synth?'#151a2a':'#2a3a4a'),deck=COL('#c8a878'),bot=COL('#26303c'),chr=COL('#c4c8ce'),cush=COL('#e8e2d4');
  // v105: casco em V com quina (chine), proa alta e alargada, borda com faixa na cor do barco e fundo antiincrustante
  const FS=detail?[0,.03,.1,.2,.3,.4,.5,.58,.66,.73,.8,.86,.91,.95,.98,1]:[0,.08,.3,.5,.66,.8,.9,.97,1],HS=[];
  const hull=f=>{const b=Math.max(0,(f-.48)/.52),h=Math.max(.035,hw*(1-Math.pow(b,1.9)*.97))*(f<.015?.96:1),ysh=.95+.16*Math.pow(b,1.6),yk=.1+.5*Math.pow(b,2.3),yc=.4+.16*b;return{b,h,ysh,yk,yc}};
  for(const f of FS){const x=-L/2+f*L,{h,ysh,yk,yc}=hull(f),yv=yk+(yc-yk)*.45;
   HS.push({x,cy:(ysh+yk)/2,p:[[h,ysh],[h,ysh-.2],[h*.97,yc+.07],[h*.92,yc],[h*.8,yc-.025],[h*.42,yv],[0,yk],[-h*.42,yv],[-h*.8,yc-.025],[-h*.92,yc],[-h*.97,yc+.07],[-h,ysh-.2],[-h,ysh]]})}
  {const start=body.p.length;body.loft(HS,(a,i)=>a<0?wh:a>=HS.length?wh:i===12?deck:(i===0||i===10)?col:(i>=3&&i<=8)?bot:wh);if(detail)mbSoft(body,start,.35)}
  if(detail){// friso de borracha na borda (acompanha a curva da borda)
   for(let k=0;k<HS.length-1;k++){const A=hull(FS[k]),B=hull(FS[k+1]),xa=HS[k].x,xb=HS[k+1].x;for(const zs of [-1,1]){
    body.qa([xa,A.ysh-.07,zs*(A.h+.025)],[xb,B.ysh-.07,zs*(B.h+.025)],[xb,B.ysh+.01,zs*(B.h+.025)],[xa,A.ysh+.01,zs*(A.h+.025)],blk,[(xa+xb)/2,.6,0]);
    body.qa([xa,A.ysh+.01,zs*(A.h+.025)],[xb,B.ysh+.01,zs*(B.h+.025)],[xb,B.ysh+.012,zs*B.h],[xa,A.ysh+.012,zs*A.h],blk,[(xa+xb)/2,0,0])}}}
  // console com para-brisa envolvente
  body.cbox(.05,.95,-.5,.62,1.38,.5,wh,.12);body.cbox(.12,1.36,-.42,.5,1.42,.42,blk,.03);
  {const P=(x,y,z)=>[x,y,z],ref=[0,1.1,0],q=(a,b,c,d)=>{body.qa(a,b,c,d,gl,ref);body.qb(a,b,c,d,gl,ref)};
   q(P(.66,1.0,-.5),P(.66,1.0,.5),P(.46,1.55,.46),P(.46,1.55,-.46));for(const zs of [-1,1])q(P(.66,1.0,zs*.5),P(.25,1.0,zs*.92),P(.12,1.5,zs*.82),P(.46,1.55,zs*.46));
   for(const zs of [-1,1]){mbTube(body,[.46,1.56,zs*.46],[.46,1.56,0],.022,chr);mbTube(body,[.46,1.56,zs*.46],[.12,1.51,zs*.82],.022,chr);mbTube(body,[.12,1.51,zs*.82],[.25,1.0,zs*.92],.02,chr)}}
  // bancos do piloto e do passageiro, banco traseiro em U
  for(const zs of [-1,1]){body.cbox(-.4,.95,zs*.48-.24,0,1.3,zs*.48+.24,wh,.08);body.cbox(-.36,1.3,zs*.48-.2,-.02,1.36,zs*.48+.2,cush,.04);body.cbox(-.45,1.3,zs*.48-.22,-.33,1.72,zs*.48+.22,cush,.06)}
  body.cbox(-L/2+.35,.95,-hw+.3,-L/2+1.05,1.25,hw-.3,wh,.1);body.cbox(-L/2+.4,1.25,-hw+.34,-L/2+1.0,1.32,hw-.34,cush,.04);body.cbox(-L/2+.3,1.25,-hw+.32,-L/2+.45,1.6,hw-.32,cush,.06);
  if(detail){body.geo(new THREE.TorusGeometry(.16,.022,6,18).toNonIndexed(),mtx(.02,1.47,-.42,1,1,1,0,Math.PI/2,-.5),blk);body.cbox(.04,1.36,-.46,.12,1.44,-.38,blk,.02);
   for(const[x,z] of [[L/2-.55,0],[-L/2+.25,-hw+.2],[-L/2+.25,hw-.2]])body.cbox(x-.08,.99,z-.03,x+.08,1.04,z+.03,chr,.015)}
  // motor de popa: carenagem arredondada, perna, placa anticavitação e hélice
  {const ex=-L/2-.28;body.geo(CARG.sph,mtx(ex,1.32,0,.36,.42,.3),blk);body.geo(CARG.sph,mtx(ex+.02,1.42,0,.3,.22,.26),col);body.cbox(ex-.12,.3,-.09,ex+.1,1.05,.09,blk,.05);body.cbox(ex-.22,.36,-.2,ex+.14,.4,.2,blk,.02);
   body.geo(CARG.sph,mtx(ex-.02,.26,0,.2,.07,.07),blk);if(detail)for(let k=0;k<3;k++){const a=k*2.094;body.cbox(ex-.21,.24+Math.sin(a)*.1-.02,Math.cos(a)*.1-.04,ex-.17,.24+Math.sin(a)*.1+.02,Math.cos(a)*.1+.04,COL('#8a8f96'),.01)}
   body.cbox(ex+.08,.85,-.12,-L/2+.06,1.05,.12,blk,.03);for(const zs of [-1,1])body.cbox(-L/2-.32,.55,zs*(hw-.55)-.32,-L/2+.02,.6,zs*(hw-.55)+.32,deck,.02)}
  if(detail){const chr=COL('#c4c8ce'),pt=[];for(let f=.6;f<=.975;f+=.075){const x=-L/2+f*L,b=Math.max(0,(f-.48)/.52),h=Math.max(.05,hw*(1-Math.pow(b,1.9)*.97))-.08,y=.95+.16*Math.pow(b,1.6);pt.push([x,y,h])}
   for(const zs of [-1,1]){for(const[x,y,h] of pt)body.geo(CARG.rod,mtx(x,y+.16,zs*h,.018,.32,.018),chr);for(let i=0;i<pt.length-1;i++){const[a,ya,ha]=pt[i],[b,yb,hb2]=pt[i+1],dx=b-a,dz=zs*(hb2-ha);body.geo(CARG.rod,mtx((a+b)/2,(ya+yb)/2+.32,zs*(ha+hb2)/2,.02,Math.hypot(dx,dz,yb-ya),.02,0,Math.atan2(dz,-dx),Math.PI/2),chr)}}
   const e=pt[pt.length-1];body.geo(CARG.rod,mtx(e[0],e[1]+.32,0,.02,e[2]*2,.02,Math.PI/2,0,0),chr)}
  li.box(L/2-1.5,1.0,-.1,L/2-1.35,1.12,.1,hl);li.box(-L/2+.05,1.0,-hw+.1,-L/2+.2,1.1,-hw+.25,COL('#ff2a2a'));li.box(-L/2+.05,1.0,hw-.25,-L/2+.2,1.1,hw-.1,COL('#2aff5a'));
 }else if(type==='vortex'){const blk=COL('#1c1c22'),wh=COL('#f2f2ee'),blk2=COL('#26262c'),chr=COL('#b8bcc4');
  // v105: saia inflada em gomos (superelipse), casco com borda arredondada, cabine em bolha e duto do ventilador em toro com grade e lemes
  const PS=detail?14:8,pl=(u,e)=>Math.pow(Math.max(0,1-Math.pow(Math.abs(u),e)),1/e);
  {const ST=[];for(let k=0;k<=PS;k++){const u=-1+2*k/PS,w=pl(u,3.2);ST.push({x:u*L/2*.995,rz:Math.max(.05,hw*w),ry:.26*(.55+.45*w),cy:.28,e:2.3})}
   const st0=body.p.length;mbLoftSt(body,ST,detail?16:10,(x,y,z,cap)=>cap?blk:(Math.floor((x+L/2)/.4)%2?blk:blk2),detail)}
  {const ST=[];for(let k=0;k<=PS;k++){const u=-1+2*k/PS,w=pl(u,4);ST.push({x:u*(L/2-.12),rz:Math.max(.05,(hw-.14)*w),ry:.15,cy:.64,e:4})}mbLoftSt(body,ST,detail?16:10,(x,y)=>y<.58?wh:col,detail)}
  // cabine em bolha (vidro na frente e nas laterais, teto branco)
  {const ST=[[1.28,.35,.79,1.0],[1.15,.62,.78,1.22],[.9,.76,.78,1.38],[.5,.82,.78,1.46],[0,.84,.78,1.48],[-.4,.82,.78,1.46],[-.62,.66,.78,1.34],[-.72,.35,.78,1.12]].map(([x,rz,y0,y1])=>({x,rz,ry:(y1-y0)/2,cy:(y0+y1)/2,e:3}));
   mbLoftSt(body,ST,detail?18:10,(x,y,z,cap)=>cap?wh:y>1.36?wh:(x>.55&&y>.9)||(y>.98&&y<1.3&&x>-.45&&x<.55)?glass:wh,detail)}
  // O Vortex não tinha placa na lataria; inclui a base integrada, sem outra chapa flutuante.
  if(detail){body.box(-L/2-.06,.45,-.2,-L/2-.045,.58,.2,wh);body.box(-L/2-.065,.548,-.195,-L/2-.060,.578,.195,COL('#1f4fb4'));body.box(L/2+.045,.45,-.2,L/2+.06,.58,.2,wh);body.box(L/2+.060,.548,-.195,L/2+.065,.578,.195,COL('#1f4fb4'));}
  // duto do ventilador traseiro (toro), cubo, pás e grade
  {const fx=-L/2+.55,fy=1.35;body.geo(new THREE.TorusGeometry(.8,.13,detail?10:6,detail?32:16).toNonIndexed(),mtx(fx,fy,0,1,1,1,0,Math.PI/2,0),blk);
   body.geo(CARG.cyl,mtx(fx+.05,fy,0,.8,.18,.8,0,0,Math.PI/2),COL('#3a3a40'));body.geo(CARG.sph,mtx(fx-.05,fy,0,.2,.16,.16),col);
   for(let k=0;k<5;k++){const a=k*Math.PI*2/5,m=new THREE.Matrix4().makeRotationX(a).premultiply(new THREE.Matrix4().makeTranslation(fx,fy,0));const bl=new MB();bl.cbox(-.04,.12,-.09,.04,.72,.09,COL('#55555c'),.02);mbAddXf(body,bl,m)}
   if(detail){for(const d of [-.5,-.25,0,.25,.5]){const hh=Math.sqrt(.8*.8-d*d);mbTube(body,[fx-.17,fy-hh,d],[fx-.17,fy+hh,d],.012,chr);mbTube(body,[fx-.17,fy+d,-hh],[fx-.17,fy+d,hh],.012,chr)}}
   for(const zs of [-1,1])mbTube(body,[fx+.15,.72,zs*.55],[fx+.05,fy-.55,zs*.55],.06,col);
   for(const zs of [-.35,.35])mbFoil(body,{le:-L/2+.18,te:-L/2-.22,s:.72,v:zs,t:.07},{le:-L/2+.12,te:-L/2-.2,s:1.95,v:zs,t:.05},col,true)}
  // corrimão, faróis e lanternas
  if(detail)for(const zs of [-1,1]){mbTube(body,[-1.2,.98,zs*(hw-.32)],[1.0,.98,zs*(hw-.32)],.022,chr);for(const x of [-1.2,-.1,1.0])mbTube(body,[x,.78,zs*(hw-.32)],[x,.98,zs*(hw-.32)],.02,chr)}
  li.geo(CARG.lamp,mtx(L/2-.2,.66,-hw+.55,.06,.07,.16),hl);li.geo(CARG.lamp,mtx(L/2-.2,.66,hw-.55,.06,.07,.16),hl);li.geo(CARG.lamp,mtx(-L/2+.55,.55,-.9,.04,.06,.1),tl);li.geo(CARG.lamp,mtx(-L/2+.55,.55,.9,.04,.06,.1),tl);
 }else if(type==='jetski'){const wh=COL('#f2f2ee'),blk=COL('#18181c');
  body.cbox(-L/2,.12,-hw,L/2-.6,.5,hw,wh,.14);body.geo(CARG.sph,mtx(L/2-.62,.32,0,.62,.19,hw*.96),wh);
  body.cbox(-L/2+.08,.5,-hw+.06,L/2-.7,.64,hw-.06,col,.08);body.geo(CARG.sph,mtx(L/2-.75,.6,0,.5,.14,hw*.8),col);
  body.cbox(-L/2+.3,.64,-.24,.2,.86,.24,blk,.09);body.cbox(.3,.62,-.14,.62,1.0,.14,col,.06);body.geo(CARG.rod,mtx(.52,1.04,0,.03,.78,.03,Math.PI/2,0,0),blk);
  for(const zs of [-1,1])body.cbox(-L/2+.4,.5,zs*(hw-.02)-.06,.4,.56,zs*(hw-.02)+.06,blk,.02);li.geo(CARG.lamp,mtx(L/2-.3,.5,0,.05,.05,.12),hl);
 }else if(type==='canoe'){const wd=COL(st.synth?'#4a3a5a':'#9a6a3e'),wd2=COL(st.synth?'#2e2440':'#5e3c22'),pl=COL(st.synth?'#6a5a7a':'#c49a62'),bot=COL(st.synth?'#1e1a2a':'#2e3a40'),wh=COL(st.synth?'#cfc8e0':'#eeeae0');
  /* v1 r176 (José: "parece um cachorro-quente"): bote a remo no desenho da lancha, mais simples — casco em V com popa reta e proa fina
     e alta (mesmo perfil hull() da lancha, em escala), ABERTO por dentro (piso de tábua, costado interno, borda de madeira), faixa na cor
     do barco e fundo escuro; 2 bancos, remos nas forquetas, lampião na proa. Normais: casco para fora, interior para dentro (qa com ref). */
  const FS=[0,.08,.2,.35,.5,.62,.72,.8,.87,.93,.97,1],tk=.045,yfl=.2;
  const hu=f=>{const b=Math.max(0,(f-.42)/.58),h=Math.max(.02,hw*(1-Math.pow(b,1.8)*.97)),ysh=.56+.2*Math.pow(b,1.7),yk=.04+.4*Math.pow(b,2.2),yc=.2+.12*b;return{b,h,ysh,yk,yc}};
  const OUT=f=>{const{h,ysh,yk,yc}=hu(f),yv=yk+(yc-yk)*.45;return[[h,ysh],[h*.97,yc+.06],[h*.88,yc],[h*.42,yv],[0,yk],[-h*.42,yv],[-h*.88,yc],[-h*.97,yc+.06],[-h,ysh]]};
  const X=f=>-L/2+f*L,cb=(i,n)=>i===0||i===n-2?col:(i>=2&&i<=5)?bot:wh; /* faixa colorida em cima, fundo escuro */
  for(let k=0;k<FS.length-1;k++){const A=OUT(FS[k]),B=OUT(FS[k+1]),xa=X(FS[k]),xb=X(FS[k+1]),xm=(xa+xb)/2,ref=[xm,(hu(FS[k]).ysh+hu(FS[k]).yk)/2,0];
   for(let i=0;i<A.length-1;i++)body.qa([xa,A[i][1],A[i][0]],[xa,A[i+1][1],A[i+1][0]],[xb,B[i+1][1],B[i+1][0]],[xb,B[i][1],B[i][0]],cb(i,A.length),ref)}
  /* popa reta (espelho) */
  {const A=OUT(0),x=X(0),c=[x,(hu(0).ysh+hu(0).yk)/2,0];for(let i=0;i<A.length-1;i++)body.qa(c,[x,A[i][1],A[i][0]],[x,A[i+1][1],A[i+1][0]],[x,A[i+1][1],A[i+1][0]],i===0||i===A.length-2?col:wh,[x+1,c[1],0]);
   body.qa([x,hu(0).ysh,-hu(0).h],[x,hu(0).ysh,hu(0).h],[x,hu(0).ysh+.001,hu(0).h],[x,hu(0).ysh+.001,-hu(0).h],wh,[x+1,0,0])}
  /* interior: costado interno, piso e borda (até onde a proa ainda tem largura) */
  const FI=FS.filter(f=>f<=.87);
  for(let k=0;k<FI.length-1;k++){const A=hu(FI[k]),B=hu(FI[k+1]),xa=X(FI[k])+(k===0?tk:0),xb=X(FI[k+1]),ia=A.h-tk,ib=B.h-tk,fa=Math.max(yfl,A.yk+.08),fb=Math.max(yfl,B.yk+.08),xm=(xa+xb)/2;
   for(const zs of [-1,1]){body.qa([xa,A.ysh,zs*ia],[xb,B.ysh,zs*ib],[xb,fb,zs*ib*.86],[xa,fa,zs*ia*.86],wd,[xm,(A.ysh+fa)/2,zs*5]);
    body.qa([xa,A.ysh+.03,zs*(A.h+.012)],[xb,B.ysh+.03,zs*(B.h+.012)],[xb,B.ysh+.03,zs*(ib-.01)],[xa,A.ysh+.03,zs*(ia-.01)],wd2,[xm,-5,0]);
    body.qa([xa,A.ysh-.03,zs*(A.h+.014)],[xb,B.ysh-.03,zs*(B.h+.014)],[xb,B.ysh+.03,zs*(B.h+.014)],[xa,A.ysh+.03,zs*(A.h+.014)],wd2,[xm,A.ysh,0])}
   body.qa([xa,fa,-ia*.86],[xb,fb,-ib*.86],[xb,fb,ib*.86],[xa,fa,ia*.86],pl,[xm,-5,0])}
  {const A=hu(0),x=X(0)+tk,ia=A.h-tk,fa=Math.max(yfl,A.yk+.08);body.qa([x,fa,-ia*.86],[x,fa,ia*.86],[x,A.ysh,ia],[x,A.ysh,-ia],wd,[x-5,.4,0]);body.cbox(X(0)-.02,A.ysh-.02,-A.h-.02,X(0)+tk+.02,A.ysh+.04,A.h+.02,wd2,.01)}
  /* proa coberta (tampa triangular de madeira entre .87 e a ponta) */
  {const f0=.87,A=hu(f0),x0=X(f0),ia=A.h-tk,fa=Math.max(yfl,A.yk+.08);body.qa([x0,fa,-ia*.86],[x0,fa,ia*.86],[x0,A.ysh,ia],[x0,A.ysh,-ia],wd,[x0+5,.4,0]);
   for(let k=FS.indexOf(f0);k<FS.length-1;k++){const P=hu(FS[k]),Q=hu(FS[k+1]),xa=X(FS[k]),xb=X(FS[k+1]);body.qa([xa,P.ysh+.02,-P.h],[xb,Q.ysh+.02,-Q.h],[xb,Q.ysh+.02,Q.h],[xa,P.ysh+.02,P.h],wd2,[(xa+xb)/2,-5,0])}}
  /* 2 bancos e forquetas com remos recolhidos */
  for(const f of [.22,.6]){const P=hu(f),x=X(f),w=P.h-tk-.01;body.cbox(x-.14,.38,-w,x+.14,.44,w,pl,.015);body.cbox(x-.05,yfl,-.05,x+.05,.38,.05,wd2,.01)}
  for(const zs of [-1,1]){const P=hu(.45),x=X(.45),z=zs*(P.h+.02);body.cbox(x-.03,P.ysh,z-.03,x+.03,P.ysh+.1,z+.03,wd2,.01);
   body.geo(CARG.rod,mtx(x-.25,P.ysh+.1,zs*(P.h-.08),.028,1.9,.028,0,0,Math.PI/2-.06),wd2);body.cbox(x-1.25,P.ysh+.05,zs*(P.h-.08)-.08,x-.95,P.ysh+.09,zs*(P.h-.08)+.08,wd,.02)}
  {const P=hu(.9);body.geo(CARG.rod,mtx(X(.9),P.ysh+.2,0,.02,.36,.02),wd2);li.geo(CARG.lamp,mtx(X(.9),P.ysh+.42,0,.05,.06,.05),hl)} /* lampião na proa (o lote de luzes não pode ficar vazio) */
 }else if(type==='scooter'||type==='chopper'||type==='racer'){motoNewParts(type,col,st,body,li,cargoHex,hl,tl,glass)
 }else if(type==='moto'){const blk=COL('#18181c'),chr=COL('#b8bcc4'),skin=COL('#e0b08a'),jak=COL(st.synth?'#3a2a5a':'#2a2a30'),pnt=COL('#22283a');
  body.cbox(-.22,.38,-.15,.42,.78,.15,COL('#3a3a40'),.08);body.geo(CARG.cyl,mtx(.1,.55,0,.13,.32,.13,Math.PI/2,0,0),COL('#55555c'));body.geo(CARG.sph,mtx(.32,.9,0,.33,.15,.21),col);body.cbox(-.58,.84,-.17,.14,.97,.17,blk,.06);body.geo(CARG.sph,mtx(-.66,.78,0,.36,.12,.12),col);body.geo(CARG.sph,mtx(.95,.62,0,.22,.05,.12),col);
  for(const zs of [-.08,.08])body.geo(CARG.rod,mtx(.82,.72,zs,.03,.62,.03,0,0,.42),chr);body.geo(CARG.sph,mtx(.73,1.0,0,.13,.12,.16),col);body.geo(CARG.rod,mtx(.68,1.13,0,.025,.74,.025,Math.PI/2,0,0),blk);for(const zs of [-1,1])body.geo(CARG.rod,mtx(.68,1.13,zs*.36,.035,.12,.035,Math.PI/2,0,0),COL('#222'));body.geo(CARG.cyl,mtx(-.22,.4,.17,.05,.75,.05,0,0,Math.PI/2-.08),chr);
  li.geo(CARG.lamp,mtx(.84,.99,0,.05,.08,.09),hl);li.geo(CARG.lamp,mtx(-1.0,.78,0,.03,.04,.07),tl);
  // v201: suporte de placa traseira fixado à rabeta, atrás da roda. A base branca
  // também aparece no LOD instanciado; o texto real entra no modelo detalhado.
  for(const side of [-1,1])body.box(-1.255,.66,side*.135-.015,-.93,.70,side*.135+.015,blk);
  body.box(-1.267,.577,-.184,-1.235,.722,.184,blk);
  li.box(-1.278,.587,-.173,-1.268,.712,.173,COL('#f2f2ef'));
  li.box(-1.282,.696,-.173,-1.278,.714,.173,COL('#1f4fb4'));
  const rb=new MB(); // piloto 3D antigo desativado: agora o piloto é um personagem 2D (motoRiderTick)rb.box(-.38,.96,-.16,-.02,1.08,.16,pnt);rb.box(-.08,.5,-.2,.12,.98,-.1,pnt);rb.box(-.08,.5,.1,.12,.98,.2,pnt);
  rb.box(-.36,1.06,-.2,.02,1.62,.2,jak);rb.box(-.12,1.32,-.28,.5,1.44,-.18,jak);rb.box(-.12,1.32,.18,.5,1.44,.28,jak);rb.box(.45,1.1,-.3,.6,1.2,-.18,skin);rb.box(.45,1.1,.18,.6,1.2,.3,skin);
  rb.cbox(-.3,1.62,-.17,.05,1.98,.17,col,.08);rb.box(.0,1.7,-.14,.07,1.86,.14,COL('#101418'));
 }else{
  // ===== modelagem arredondada comum a todos os carros (referência: sedã) =====
  const ss=(x)=>x<0?0:x>1?1:x*x*(3-2*x),sec=(h,y0,y1,rt,rb)=>{const p=[],arc=(cz,cy,r,a0,a1,n)=>{for(let k=0;k<=n;k++){const tt=a0+(a1-a0)*k/n;p.push([cz+Math.cos(tt)*r,cy+Math.sin(tt)*r])}};
    rt=Math.min(rt,(y1-y0)*.5,h*.5);rb=Math.min(rb,(y1-y0)*.3,h*.3);arc(h-rb,y0+rb,rb,-Math.PI/2,0,2);arc(h-rt,y1-rt,rt,0,Math.PI/2,detail&&type!=='police'&&type!=='van'?6:4);arc(-h+rt,y1-rt,rt,Math.PI/2,Math.PI,detail&&type!=='police'&&type!=='van'?6:4);arc(-h+rb,y0+rb,rb,Math.PI,1.5*Math.PI,2);return p};
  const SV=detail?[-1,-.992,-.98,-.96,-.93,-.88,-.81,-.72,-.62,-.51,-.4,-.28,-.14,0,.14,.28,.4,.51,.62,.72,.81,.88,.93,.96,.98,.992,1]:[-1,-.985,-.95,-.88,-.75,-.55,-.3,0,.3,.55,.75,.88,.95,.985,1];
  const softShell=(start)=>{if(!detail)return;const normals=new Map(),key=i=>Math.round(body.p[i]*10000)+','+Math.round(body.p[i+1]*10000)+','+Math.round(body.p[i+2]*10000)+':'+body.c[i].toFixed(3)+','+body.c[i+1].toFixed(3)+','+body.c[i+2].toFixed(3);
   for(let i=start;i<body.p.length;i+=3){const k=key(i),v=normals.get(k)||[0,0,0];v[0]+=body.n[i];v[1]+=body.n[i+1];v[2]+=body.n[i+2];normals.set(k,v)}
   for(let i=start;i<body.p.length;i+=3){const v=normals.get(key(i)),l=Math.hypot(...v)||1;let x=body.n[i]*.35+v[0]/l*.65,y=body.n[i+1]*.35+v[1]/l*.65,z=body.n[i+2]*.35+v[2]/l*.65;const n=Math.hypot(x,y,z)||1;body.n[i]=x/n;body.n[i+1]=y/n;body.n[i+2]=z/n}
  };
  // carroceria baixa: o = {y0,yF,dF,yR,dR,lift,pinch,rnd,rt,rb,x0,x1,col(a,i,y)}
  const low=(o)=>{const x0=o.x0===undefined?-L/2:o.x0,x1=o.x1===undefined?L/2:o.x1,cx=(x0+x1)/2,hl2=(x1-x0)/2,BS=[];
   for(const sv of SV){const a=Math.abs(sv),e=Math.max(0,(a-(o.rnd||.72))/(1-(o.rnd||.72))),h=(hw*(1-(o.pinch===undefined?.16:o.pinch)*e*e)-(a>.99?.06:0))*(1-(o.waist||0)*Math.exp(-sv*sv/.13));
    const y1=sv>0?o.yF-(o.dF||0)*ss((sv-.25)/.75):o.yR-(o.dR||0)*ss((-sv-.6)/.4),y0=o.y0+(o.lift===undefined?.07:o.lift)*ss((a-.82)/.18)+(a>.99?.06:0);const shoulder=((o.haunch||0)+(sv>0?(o.haunchF||0):0))*Math.exp(-Math.pow((Math.abs(cx+sv*hl2)-t.wb)/.43,2));const rt0=o.rt||.2,gw=Math.exp(-Math.pow((Math.abs(cx+sv*hl2)-t.wb)/.5,2)),need=(y1+shoulder)-(2*t.wr+.12),rtE=rt0-(rt0-Math.max(.05,Math.min(rt0,need)))*gw;BS.push({x:cx+sv*hl2,cy:(y0+y1+shoulder)/2,p:sec(h,y0,y1+shoulder-(a>.99?.05:0),rtE,o.rb||.07)})}
   const start=body.p.length;body.loft(BS,o.col?(a,i)=>o.col(a,i,BS):()=>col);softShell(start);LB=BS;LO=o;return BS};
  // cabine: vidros inclinados + teto curvo; B = coluna central (x0,x1) ou null
  const cab=(o)=>{CO=o;{const xf0=o.xf0,xf1=o.xf1,yb=o.yb,yR=o.yR,cy=x=>yb+.01+(yR-yb-.01)*Math.cos(Math.PI/2*(x-xf1)/Math.max(.01,xf0-xf1)),xb=xf0-.07,xm=xf0-(xf0-xf1)*.4;t.ws={bx:xb,by:cy(xb)+.012,dx:xm-xb,dy:cy(xm)-cy(xb),off:.03,w0:hw-(o.inB||.1)-.12}} /* v5 r15: para-brisa (limpador animado) */const{xr0,xr1,xf1,xf0,yb,yR}=o,inB=o.inB||.1,inT=o.inT||.3,rc=o.roofCol||col,CS=[],xs=[xr0,xr0+(xr1-xr0)*.35,xr0+(xr1-xr0)*.7,xr1];let bi=-1;
   if(o.B){bi=xs.length;xs.push(o.B[0],o.B[1])}xs.push(xf1,xf1+(xf0-xf1)*.3,xf1+(xf0-xf1)*.65,xf0);
   if(detail){const extra=[];for(let j=0;j<xs.length-1;j++)if(xs[j+1]>xs[j]+.06)extra.push((xs[j]+xs[j+1])/2);xs.push(...extra);xs.sort((a,b)=>a-b);if(o.B)bi=xs.indexOf(o.B[0]);}
   for(const x of xs){const yt=x<xr1?yb+.03+(yR-yb-.03)*Math.sin(Math.PI/2*(x-xr0)/Math.max(.01,xr1-xr0)):x>xf1?yb+.01+(yR-yb-.01)*Math.cos(Math.PI/2*(x-xf1)/Math.max(.01,xf0-xf1)):yR;const hb=hw-inB,ht=hw-inT;
    CS.push({x,cy:(yb+yt)/2,p:[[hb,yb],[ht+.02,Math.max(yb+.01,yt-.12)],[ht-.1,yt],[-ht+.1,yt],[-ht-.02,Math.max(yb+.01,yt-.12)],[-hb,yb]]})}
   const start=body.p.length;body.loft(CS,(a,i)=>{if(a<0||a>=CS.length)return o.capCol||glass;const A=CS[Math.max(0,a)],Bq=CS[Math.min(CS.length-1,a+1)],dy=Math.abs(Bq.p[2][1]-A.p[2][1])/Math.max(.01,Bq.x-A.x);
    if(i===2)return dy>.35?glass:rc;if(i===5)return col;if(i===1||i===3)return rc;if(i===0||i===4)return((o.B&&A.x>=o.B[0]&&A.x<o.B[1])||a===0||a===CS.length-2||(o.solidSide&&o.solidSide(A.x)))?col:glass;return glass});softShell(start);o.CS=CS;return CS};
  let LB=null,LO=null,CO=null,BU=null,OV=null;
  const bump=(yf,yr,h)=>{BU={yf,yr,h};body.cbox(L/2-.16,yf,-hw+.12,L/2+.05,yf+h,hw-.12,dark,.06);body.cbox(-L/2-.05,yr,-hw+.12,-L/2+.16,yr+h,hw-.12,dark,.06)};
  const ovals=(yh,yt,ins,sz)=>{sz=sz||1;const TL=tailAt(yt,ins,sz);OV={yh,yt,ins,sz,T:TL};for(const zs of [-1,1]){li.geo(CARG.lamp,mtx(L/2-.04,yh,zs*(hw-ins),.06,.075*sz,.2*sz),hl);li.geo(CARG.lamp,mtx(TL.x,yt,zs*TL.z,.05,.07*TL.s,.22*TL.s),tl)}};
  /* v5 r15 (José): lanterna traseira encaixada: tamanho máx. das antigas (sz<=1) e proporcional à largura da traseira (meia-largura/.85) e afastada da borda REAL da traseira naquela altura; x = onde a lataria (loft LB) alcança a lanterna, metade dela dentro da lataria (não flutua em traseira arredondada) */
  const tailAt=(yt,ins,sz)=>{let s=Math.min(sz,1),w=.11*s,z=hw-ins+.06;if(LB&&LB.length>1){const zr=sideAt(-L/2+.05,yt);s=Math.max(.6,Math.min(s,zr/.85));w=.11*s;z=Math.max(.2,Math.min(z,zr-w-.04));let x=-L/2+.03;for(let q=-L/2;q<-L/2+.6;q+=.01){if(sideAt(q,yt)>=z+w*.7){x=q-.004;break}}return {x:Math.max(-L/2+.01,x),z,s}}return {x:-L/2+.03,z,s}};
  /* v5 r15 (José): retrovisor rente à lataria: centro a 7 cm por fora da lateral REAL naquela altura (loft LB, carZAt), não mais em hw-.04 (onde a lateral entra, ele ficava solto) */
  const sideAt=(x,y)=>{if(!LB||LB.length<2)return hw;let i=0;while(i<LB.length-2&&LB[i+1].x<x)i++;const A=LB[i],B=LB[i+1],k=Math.max(0,Math.min(1,(x-A.x)/((B.x-A.x)||1)));const z=carZAt(A.p,y)*(1-k)+carZAt(B.p,y)*k;return z>.2&&z<=hw+.05?z:hw};
  const mirrors=(x,y)=>{const zm=Math.min(hw+.03,sideAt(x,y-.03)+.07);for(const zs of [-1,1])body.geo(CARG.mirror,mtx(x,y,zs*zm,.1,.065,.12),col)};
  const handles=(xs,y)=>{for(const zs of [-1,1])for(const hx of xs)body.box(hx,y,zs*(hw-.02)-.01,hx+.18,y+.03,zs*(hw-.02)+.01,COL('#c8ccd2'))};
  if(type==='police'){const wb=COL(st.synth?'#1c1c30':'#f4f4f4'),bk=COL(st.synth?'#33e6e6':'#141414'),cc=col;
   low({y0:.3,yF:.8,dF:.1,yR:.83,dR:.05,col:(a,i,BS)=>{if(a<0||a>=BS.length-1)return wb;const x=(BS[a].x+BS[Math.min(BS.length-1,a+1)].x)/2;const side=i===1||i===2||i===12||i===13;return side&&x>-L*.3&&x<L*.22?bk:wb}});
   const ca=Object.assign;cab({xr0:-L*.34,xr1:-L*.2,xf1:L*.02,xf0:L*.19,yb:.8,yR:1.4,B:[-L*.1,-L*.06],roofCol:wb});
   /* v5 r7 (José): giroflex na metade do tamanho (base, lâmpadas e as caixas que piscam c.lb) */body.cbox(-.175,1.4,-.375,.075,1.435,.375,COL('#222'),.02);li.geo(CARG.lamp,mtx(-.05,1.465,-.19,.1,.04,.15),COL('#ff2a2a'));li.geo(CARG.lamp,mtx(-.05,1.465,.19,.1,.04,.15),COL('#2a5aff'));
   bump(.3,.3,.18);body.box(L/2-.02,.5,-.42,L/2+.03,.64,.42,COL('#111114'));ovals(.62,.66,.42);handles([-.2,.55],.7);
   for(const zs of [-1,1])body.geo(CARG.mirror,mtx(L*.19-.12,.9,zs*(hw-.04),.1,.065,.12),wb);
  }else if(type==='sedan'||type==='taxi'){
   low({y0:.3,yF:.82,dF:.115,yR:.86,dR:.04,pinch:.13,rnd:.76,rt:.23,waist:.025,haunch:.035});cab({xr0:-L*.33,xr1:-L*.19,xf1:L*.045,xf0:L*.235,yb:.82,yR:1.4,inT:.28,B:[-L*.1,-L*.06]});
   bump(.3,.3,.18);body.box(L/2-.02,.5,-.42,L/2+.03,.64,.42,COL('#111114'));mirrors(L*.19-.12,.9);handles([-.2,.55],.7);ovals(.62,.66,.42);
   if(type==='taxi'&&!detail){body.box(-L/2+.4,.6,-hw+.02,L/2-.4,.66,hw-.02,COL('#111'))}
  }else if(type==='sports'||type==='super'){const sup=type==='super';
   low({y0:.26,yF:sup?.7:.76,dF:sup?.16:.19,yR:sup?.74:.79,dR:.04,pinch:sup?.2:.17,rnd:.66,rt:.24,rb:.07,waist:sup?0:.065,haunch:sup?0:.1,haunchF:sup?.14:0});
   const rearCab=cab({xr0:-L*(sup?.42:.37),xr1:-L*(sup?.12:.22),xf1:-L*(sup?0:.045),xf0:L*(sup?.2:.13),yb:sup?.7:.76,yR:sup?1.08:1.15,inB:.14,inT:.34});
   bump(.26,.26,.14);mirrors(L*.2-.12,.8);ovals(.56,.6,.4,.85);
   if(!sup)body.box(L*.25,.68,-.25,L/2-.25,.7,.25,COL('#ffffff').lerp(col,.3));
   if(sup){
    // Silhueta inspirada no DeLorean: aço escovado, capô plano, vigas e venezianas traseiras.
    const steelD=COL('#636b74');
    body.cbox(-L/2-.05,1.0,-hw+.08,-L/2+.45,1.08,hw-.08,steelD,.03);
    for(const zs of [-1,1]){body.box(-L/2+.2,.72,zs*.45-.05,-L/2+.3,1.0,zs*.45+.05,dark);body.geo(CARG.mid,mtx(-L*.02,.5,zs*(hw-.01),.5,.12,.06),steelD);
    }
    addRearGlassSlats(body,rearCab,-L*.42,-L*.12,steelD);
    li.box(-L/2-.03,.5,-hw+.3,-L/2+.03,.56,hw-.3,COL('#ff1a2a'));
   }
   else{
    /* v4 r76: a placa preta da tampa (aerofólio) e as entradas laterais pretas viraram peças da oficina (js/57, TK) */
    // Sculpted hood rails and discreet side vents; no brand badges or copied body panels.
    for(const zs of [-1,1]){
     if(detail)body.geo(CARG.mid,mtx(L*.27,.70,zs*.48,L*.21,.045,.11),col.clone().multiplyScalar(1.06));
     if(detail)body.cbox(-L*.13,.28,zs>0?hw*.88:-hw*.96,L*.18,.36,zs>0?hw*.96:-hw*.88,col,.03)
    }
    body.cbox(L/2-.03,.32,-.48,L/2+.04,.47,.48,dark,.045);
   }
  }else if(type==='conv'){
   low({y0:.3,yF:.8,dF:.1,yR:.82,dR:.04});const it=COL('#3a2a24');
   /* v5 r33 (José): cabine funda. O topo do casco no vão da cabine é recortado no shader (carHoleMat, t.cabCut) e o interior vai para body.arch
      (carBodyMat, fora do recorte): assoalho baixo, laterais/forro escuros (avesso da lataria), bancos em L rebaixados, painel até o assoalho e friso na borda. */
   {const IN=body.arch=body.arch||new MB(),xa=-L*.32+.03,xf=L*.12-.1,zc=hw-.2;t.cabCut=[xa,xf,zc];const it2=it.clone().multiplyScalar(1.18),flo=COL('#2a201c');
    IN.cbox(xa-.02,.08,-zc,xf+.02,.42,zc,flo,.03); /* assoalho até embaixo: esconde as pernas do sprite abaixo do casco */
    IN.cbox(xf-.3,.4,-zc+.02,xf+.08,.97,zc-.02,it,.06);
    IN.cbox(xa-.04,.4,-zc,xa+.08,.86,zc,it,.04);
    for(const zs of [-1,1]){IN.cbox(xa,.76,zs>0?zc-.03:-zc-.06,xf+.06,.84,zs>0?zc+.06:-zc+.03,col,.03);
     const z0=zs>0?.12:-hw+.26,z1=zs>0?hw-.26:-.12,xb=-L*.22,cz=(z0+z1)/2,wz=z1-z0;
     IN.cbox(xb+.12,.42,z0,xb+.68,.6,z1,it,.07);IN.cbox(xb+.16,.58,z0+.03,xb+.66,.62,z1-.03,it2,.04);
     IN.geo(GEO.box,mtx(xb+.04,.86,cz,.2,.66,wz,0,0,.16),it);IN.geo(GEO.box,mtx(xb-.02,1.27,cz,.14,.18,wz*.62,0,0,.16),it)}
    IN.cbox(xa-.02,.76,-zc-.06,xa+.06,.84,zc+.06,col,.03)}
   {const W0=[L*.12,.8],W1=[L*.06,1.2];t.ws={bx:W0[0]-.03,by:W0[1]+.03,dx:W1[0]-W0[0],dy:W1[1]-W0[1],off:.012,w0:hw-.24};const g=glass;body.qa([W0[0],W0[1],-hw+.12],[W0[0],W0[1],hw-.12],[W1[0],W1[1],hw-.14],[W1[0],W1[1],-hw+.14],g,[L,1,0]);body.qa([W0[0],W0[1],-hw+.12],[W0[0],W0[1],hw-.12],[W1[0],W1[1],hw-.14],[W1[0],W1[1],-hw+.14],g,[-L,1,0]);
    body.cbox(W1[0]-.04,1.18,-hw+.12,W1[0]+.06,1.24,hw-.12,dark,.02)}
   body.cbox(-L/2+.12,.8,-hw+.12,-L*.34,.86,hw-.12,col.clone().multiplyScalar(.85),.03);bump(.3,.3,.18);mirrors(L*.12-.05,.88);ovals(.6,.64,.42);
  }else if(type==='hatch'){
   low({y0:.3,yF:.84,dF:.1,yR:.86,dR:.02,rnd:.68});cab({xr0:-L/2+.12,xr1:-L/2+.42,xf1:L*.02,xf0:L*.22,yb:.84,yR:1.46,B:[-L*.08,-L*.03]});
   bump(.3,.3,.18);mirrors(L*.22-.1,.94);handles([-.35,.3],.74);ovals(.66,.72,.38,.9);
  }else if(type==='wagon'){
   low({y0:.3,yF:.82,dF:.115,yR:.88,dR:.03,pinch:.12,rnd:.74,rt:.22,waist:.025});cab({xr0:-L/2+.12,xr1:-L/2+.3,xf1:L*.05,xf0:L*.24,yb:.84,yR:1.44,inT:.26,B:[-L*.12,-L*.08]});
   if(!detail)for(const zs of [-1,1])body.cbox(-L*.4,1.44,zs*(hw-.3)-.03,L*.0,1.49,zs*(hw-.3)+.03,dark,.02);bump(.3,.3,.18);mirrors(L*.2-.12,.9);handles([-.25,.55],.72);ovals(.62,.7,.42);
  }else if(type==='crossover'){
   low({y0:.38,yF:1.0,dF:.12,yR:1.02,dR:.03,lift:.04,rt:.24});cab({xr0:-L*.37,xr1:-L*.16,xf1:L*.04,xf0:L*.22,yb:1.0,yR:1.66,B:[-L*.09,-L*.05],inT:.3});
   if(!detail)for(const zs of [-1,1])body.cbox(-L/2+.12,.34,zs>0?hw-.06:-hw-.03,L/2-.12,.46,zs>0?hw+.03:-hw+.06,dark,.03);bump(.38,.38,.22);mirrors(L*.22-.12,1.1);handles([-.35,.4],.9);ovals(.8,.86,.42);
  }else if(type==='mini'){
   low({y0:.3,yF:.86,dF:.1,yR:.9,dR:.02,rnd:.8,rt:.26});cab({xr0:-L/2+.06,xr1:-L/2+.24,xf1:L*.1,xf0:L*.3,yb:.86,yR:1.48,inT:.24,B:[-L*.06,-L*.01]});
   bump(.3,.3,.16);mirrors(L*.3-.1,.96);handles([-.1,.3],.76);ovals(.68,.74,.34,.85);
  }else if(type==='roadster'){
   low({y0:.28,yF:.74,dF:.1,yR:.78,dR:.04,rnd:.7});const it=COL('#2a2224');
   // Assento acima do topo da carroceria (~.78), sem faces coplanares com a lataria.
   body.cbox(-L*.2,.795,-hw+.18,L*.1,.835,hw-.18,it,.025);for(const zs of [-1,1])body.cbox(-L*.18,.82,zs>0?.12:-hw+.3,-L*.18+.2,1.12,zs>0?hw-.3:-.12,it,.065);
   for(const zs of [-1,1])body.geo(CARG.cyl,mtx(-L*.26,.98,zs*.42,.05,.4,.05),dark);
   {const W0=[L*.1,.76],W1=[L*.04,1.08];t.ws={bx:W0[0]-.03,by:W0[1]+.03,dx:W1[0]-W0[0],dy:W1[1]-W0[1],off:.012,w0:hw-.26};body.qa([W0[0],W0[1],-hw+.14],[W0[0],W0[1],hw-.14],[W1[0],W1[1],hw-.16],[W1[0],W1[1],-hw+.16],glass,[L,1,0]);body.qa([W0[0],W0[1],-hw+.14],[W0[0],W0[1],hw-.14],[W1[0],W1[1],hw-.16],[W1[0],W1[1],-hw+.16],glass,[-L,1,0])}
   body.cbox(-L/2+.1,.76,-hw+.14,-L*.24,.82,hw-.14,col.clone().multiplyScalar(.85),.03);bump(.28,.28,.16);mirrors(L*.1-.05,.82);ovals(.56,.6,.4);
  }else if(type==='longnose'){
   /* v4 r80: GT de capô comprido: cabine bem para trás, para-lamas largos, escapes laterais */
   low({y0:.26,yF:.74,dF:.15,yR:.8,dR:.05,pinch:.2,rnd:.62,rt:.24,rb:.07,waist:.08,haunch:.12,haunchF:.1});
   cab({xr0:-L*.41,xr1:-L*.29,xf1:-L*.11,xf0:L*.05,yb:.78,yR:1.12,inB:.16,inT:.36});
   bump(.26,.26,.14);mirrors(L*.05-.1,.82);ovals(.58,.62,.36,.8);
   body.geo(CARG.mid,mtx(L*.2,.705,0,L*.2,.06,.28),col.clone().multiplyScalar(1.04));
   for(const zs of [-1,1]){body.cbox(L*.08,.42,zs>0?hw*.9:-hw*.98,L*.2,.58,zs>0?hw*.98:-hw*.9,dark,.03);
    body.geo(CARG.cyl,mtx(-L*.02,.27,zs*(hw-.02),.045,L*.34,.045,0,0,Math.PI/2),COL('#9aa0a8'))}
  }else if(type==='muscle'){
   /* v4 r80: muscle car: linhas retas, capô com tomada de ar, traseira em degrau com rabeta */
   low({y0:.3,yF:.86,dF:.06,yR:.88,dR:.03,pinch:.08,rnd:.86,rt:.14,rb:.06,waist:0,haunch:.05});
   cab({xr0:-L*.32,xr1:-L*.16,xf1:L*0,xf0:L*.17,yb:.86,yR:1.32,inB:.12,inT:.3});
   bump(.3,.3,.2);mirrors(L*.17-.12,.94);handles([.15],.74);ovals(.66,.7,.36);
   body.cbox(L*.14,.83,-.24,L*.33,.95,.24,col.clone().multiplyScalar(.9),.04);body.box(L*.33-.02,.86,-.18,L*.33+.005,.92,.18,dark);
   body.cbox(-L/2+.04,.87,-hw+.16,-L/2+.24,.94,hw-.16,col,.02);
  }else if(type==='coupe'){
   /* v4 r80: cupê de 2 portas, teto caindo até a tampa, sem coluna central */
   low({y0:.29,yF:.8,dF:.12,yR:.84,dR:.04,pinch:.15,rnd:.72,rt:.24,waist:.04,haunch:.06});
   cab({xr0:-L*.38,xr1:-L*.16,xf1:L*0,xf0:L*.2,yb:.8,yR:1.3,inB:.13,inT:.32});
   bump(.29,.29,.17);mirrors(L*.2-.12,.88);handles([.2],.7);ovals(.6,.64,.42,.9);
  }else if(type==='regent'){
   /* v4 r80: sedã grande de luxo: entre-eixos longo, grade alta cromada, enfeite no capô */
   low({y0:.32,yF:.86,dF:.08,yR:.9,dR:.03,pinch:.1,rnd:.8,rt:.2,waist:.02});
   cab({xr0:-L*.33,xr1:-L*.2,xf1:L*.03,xf0:L*.2,yb:.86,yR:1.46,inT:.28,B:[-L*.1,-L*.06]});
   bump(.32,.32,.18);mirrors(L*.2-.12,.94);handles([-.35,.45],.74);ovals(.66,.7,.44);
   body.geo(CARG.tiny,mtx(L/2-.12,.875,0,.03,.05,.02),COL('#d8dce2'));
  }else if(type==='suv7'){
   /* v4 r80: SUV grande de 7 lugares: alto e reto, grade grande, rack no teto */
   low({y0:.44,yF:1.12,dF:.1,yR:1.12,dR:.02,lift:.05,rt:.2,pinch:.1,rnd:.8});
   cab({xr0:-L/2+.12,xr1:-L/2+.3,xf1:L*.06,xf0:L*.24,yb:1.1,yR:1.86,B:[-L*.1,-L*.06],inT:.24});
   for(const zs of [-1,1]){if(!detail)body.cbox(-L*.36,1.86,zs*(hw-.27)-.04,L*.06,1.92,zs*(hw-.27)+.04,dark,.02);if(!detail)body.cbox(-L/2+.1,.38,zs>0?hw-.06:-hw-.03,L/2-.1,.52,zs>0?hw+.03:-hw+.06,dark,.03)}
   bump(.44,.44,.26);mirrors(L*.24-.12,1.22);handles([-.6,-.05,.5],1.0);ovals(.9,.94,.4);
  }else if(type==='offroad'){
   /* v4 r80: jipe quadrado: para-brisa em pé, faróis redondos, estepe na tampa */
   low({y0:.46,yF:1.12,dF:.04,yR:1.14,dR:0,lift:.03,rt:.1,rb:.06,pinch:.04,rnd:.92});
   cab({xr0:-L/2+.1,xr1:-L/2+.16,xf1:L*.1,xf0:L*.16,yb:1.12,yR:1.92,inB:.08,inT:.16,B:[-L*.08,-L*.04]});
   bump(.46,.46,.26);mirrors(L*.16-.08,1.26);handles([-.25,.35],1.02);ovals(.92,.96,.38,1.1);
   body.geo(CARG.cyl,mtx(-L/2-.14,1.08,0,.36,.2,.36,0,0,Math.PI/2),COL('#141416'));body.geo(CARG.cyl,mtx(-L/2-.245,1.08,0,.27,.02,.27,0,0,Math.PI/2),col);
   if(!detail)for(const zs of [-1,1])body.cbox(-L/2+.1,.4,zs>0?hw-.06:-hw-.03,L/2-.1,.54,zs>0?hw+.03:-hw+.06,dark,.03);
  }else if(type==='bubble'){
   /* v4 r80: microcarro redondinho de 2 portas, faróis grandes */
   low({y0:.28,yF:.82,dF:.14,yR:.84,dR:.12,pinch:.3,rnd:.55,rt:.3,rb:.1});
   cab({xr0:-L/2+.22,xr1:-L*.2,xf1:L*.06,xf0:L*.3,yb:.82,yR:1.48,inT:.22,inB:.12});
   bump(.28,.28,.14);mirrors(L*.3-.1,.92);handles([.05],.74);ovals(.66,.7,.36,1.15);
  }else if(type==='hothatch'){
   /* v4 r80: hatch esportivo: mais baixo e largo, para-lamas saltados, saia dianteira */
   low({y0:.27,yF:.8,dF:.1,yR:.84,dR:.02,rnd:.66,haunch:.08,haunchF:.05});
   cab({xr0:-L/2+.12,xr1:-L/2+.42,xf1:L*.02,xf0:L*.22,yb:.8,yR:1.4,B:[-L*.08,-L*.03]});
   bump(.27,.27,.17);mirrors(L*.22-.1,.9);handles([-.35,.3],.72);ovals(.62,.66,.38,.85);
   body.cbox(L/2-.24,.2,-hw+.16,L/2+.08,.25,hw-.16,dark,.02);
  }else if(type==='suv'){
   low({y0:.42,yF:1.1,dF:.12,yR:1.1,dR:.02,lift:.05,rt:.22});cab({xr0:-L/2+.14,xr1:-L/2+.4,xf1:L*.04,xf0:L*.22,yb:1.08,yR:1.8,B:[-L*.1,-L*.05],inT:.26});
   for(const zs of [-1,1]){if(!detail)body.cbox(-L*.3,1.8,zs*(hw-.29)-.04,L*.05,1.86,zs*(hw-.29)+.04,dark,.02);if(!detail)body.cbox(-L/2+.1,.36,zs>0?hw-.06:-hw-.03,L/2-.1,.5,zs>0?hw+.03:-hw+.06,dark,.03)}
   bump(.42,.42,.24);body.box(L/2-.02,.7,-.5,L/2+.03,.92,.5,COL('#111114'));mirrors(L*.22-.12,1.18);handles([-.4,.45],.98);ovals(.86,.9,.42);
  }else if(type==='van'){
   // monovolume: frente curta inclinada, corpo alto arredondado
   const BS=[],xs=SV;for(const sv of xs){const x=sv*L/2,a=Math.abs(sv),e=Math.max(0,(a-.8)/.2),h=hw*(1-.1*e*e)-(a>.99?.05:0);
    const f=Math.max(0,(x-(L/2-1.25))/1.25),yt=x<L/2-1.25?t.H:t.H-(t.H-1.15)*ss(f*1.25)-(a>.99?.04:0),y0=.3+.05*ss((a-.85)/.15);BS.push({x,cy:(y0+yt)/2,p:sec(h,y0,yt,.32,.08),f})}LB=BS;
   body.loft(BS,(a,i)=>{if(a<0||a>=BS.length)return col;const A=BS[Math.max(0,a)];if(i>=4&&i<=10&&A.f>.05&&A.f<.7)return glass;return col});
   for(const zs of [-1,1])body.cbox(L/2-2.35,1.3,zs>0?hw-.06:-hw-.02,L/2-1.15,1.85,zs>0?hw+.02:-hw+.06,glass,.05);
   bump(.3,.3,.22);mirrors(L/2-.95,1.55);ovals(.8,.9,.4);body.box(L/2-.02,.55,-.45,L/2+.03,.72,.45,COL('#111114'));
   body.cbox(-L/2+.4,t.H,-hw+.3,-L/2+1.6,t.H+.08,hw-.3,col.clone().multiplyScalar(.85),.03);
  }else if(type==='pickup'){
   low({y0:.36,yF:1.02,dF:.12,yR:1.02,dR:0,rnd:.75,rt:.18});cab({xr0:-.38,xr1:-.3,xf1:.5,xf0:1.15,yb:1.0,yR:1.68,inT:.26});
   const bc=col.clone().multiplyScalar(.95);for(const zs of [-1,1])body.cbox(-L/2+.02,1.0,zs>0?hw-.13:-hw+.01,-.42,1.3,zs>0?hw-.01:-hw+.13,bc,.04);body.cbox(-L/2+.02,1.0,-hw+.05,-L/2+.14,1.28,hw-.05,bc,.04);
   body.box(-L/2+.14,1.0,-hw+.13,-.42,1.04,hw-.13,COL('#202022'));bump(.36,.36,.22);mirrors(1.05,1.22);handles([.0],.96);ovals(.8,.86,.42);
  }else if(type==='bus'){
   const BS=[];for(const sv of SV){const a=Math.abs(sv),e=Math.max(0,(a-.9)/.1),h=hw*(1-.08*e*e)-(a>.99?.05:0),y0=.42+(a>.99?.05:0),yt=t.H-(a>.99?.06:0);BS.push({x:sv*L/2,cy:(y0+yt)/2,p:sec(h,y0,yt,.35,.1)})}LB=BS;
   body.loft(BS,()=>col);body.box(-L/2+.1,.32,-hw+.15,L/2-.1,.45,hw-.15,dark);
   for(const zs of [-1,1])body.cbox(-L/2+.5,1.55,zs>0?hw-.04:-hw-.03,L/2-.6,2.55,zs>0?hw+.03:-hw+.04,glass,.08);body.cbox(L/2-.06,1.0,-hw+.18,L/2+.03,2.75,hw-.18,glass,.1);
   body.box(-L/2+.2,2.95,-hw-.01,L/2-.2,3.05,hw+.01,COL('#f2f2f2').lerp(col,.4));body.cbox(-L*.15,t.H-.02,-.8,L*.15,t.H+.3,.8,COL('#bdbdbd'),.12);body.cbox(-L/2+.6,1.2,hw-.02,-L/2+1.6,2.5,hw+.04,dark,.04);
   li.box(L/2-.04,2.8,-.9,L/2+.04,3.05,.9,COL('#ffcc33'));ovals(.7,.75,.35,1.3);bump(.35,.35,.25);mirrors(L/2-.2,2.3);
  }else{ // truck
   body.box(-L/2,.42,-hw+.3,L/2,.62,hw-.3,dark);
   {const x0=L/2-2.1,BS=[];for(const sv of SV){const x=x0+(sv+1)/2*2.1,f=(sv+1)/2,e=Math.max(0,(f-.82)/.18),h=hw*(1-.1*e*e)-(f>.995?.05:0),y0=.5,yt=2.6-(f>.995?.06:0)-.25*ss((f-.75)/.25);BS.push({x,cy:(y0+yt)/2,p:sec(h,y0,yt,.28,.08)})}
    body.loft(BS,()=>col);LB=BS}
   body.cbox(L/2-.06,1.45,-hw+.18,L/2+.03,2.3,hw-.18,glass,.08);for(const zs of [-1,1])body.cbox(L/2-1.3,1.55,zs>0?hw-.04:-hw-.03,L/2-.35,2.3,zs>0?hw+.03:-hw+.04,glass,.06);
   const cargo=COL(cargoHex);body.cbox(-L/2,.62,-hw,L/2-2.2,t.H,hw,cargo,.12);body.box(-L/2-.04,.7,-hw+.08,-L/2+.02,t.H-.08,hw-.08,cargo.clone().multiplyScalar(.85));
   bump(.42,.5,.25);mirrors(L/2-.3,2.0);ovals(.95,1.0,.4,1.2);
  }
  // ===== v101: detalhes de perto (só na malha detalhada): caixas de roda, vincos de porta, soleira, grade com frisos,
  // placas Mercosul, escapamento, palhetas, setas/ré, faróis de neblina e itens próprios de cada tipo. Nada copiado de modelo real.
  if(detail){
   const S=(x,y)=>{if(!LB)return hw;let i=0;while(i<LB.length-2&&LB[i+1].x<x)i++;const A=LB[i],B=LB[i+1],k=Math.max(0,Math.min(1,(x-A.x)/((B.x-A.x)||1)));return carZAt(A.p,y)*(1-k)+carZAt(B.p,y)*k};
   t.sideZ=S;t.roofY=x=>{if(!LB)return t.H;let i=0;while(i<LB.length-2&&LB[i+1].x<x)i++;const A=LB[i],B=LB[i+1],k=Math.max(0,Math.min(1,(x-A.x)/((B.x-A.x)||1))),ta=A.p.reduce((m,q)=>Math.max(m,q[1]),0),tb=B.p.reduce((m,q)=>Math.max(m,q[1]),0);return ta+(tb-ta)*k};
   const blk=COL('#0d0d10'),trim=COL('#26262a'),chrome=COL('#b9bec6'),slat=COL('#7c8188'),amber=COL('#ffae1a'),rev=COL('#f4f6ff'),gap=col.clone().multiplyScalar(.38),wip=COL('#141416');
   const plastic=type==='suv'||type==='crossover'||type==='pickup'||type==='truck'||type==='suv7'||type==='offroad',R0=t.wr+.05,R1=R0+(plastic?.05:.022),paint=type==='police'?COL(st.synth?'#1c1c30':'#f4f4f4'):col,lipC=plastic?trim:paint.clone().multiplyScalar(.9);
   const yBase=LO?LO.y0:type==='bus'?.42:type==='truck'?.5:.3;
   const strip=(x0,x1,y0,y1,c,o)=>{o=o||.008;const n=Math.max(2,Math.ceil((x1-x0)/.1)),ym=(y0+y1)/2;for(const zs of [-1,1]){const P=(x,y,e)=>[x,y,zs*(S(x,y)+e)];
     for(let k=0;k<n;k++){const xa=x0+(x1-x0)*k/n,xb=x0+(x1-x0)*(k+1)/n,ref=[(xa+xb)/2,ym,0];
      body.qa(P(xa,y0,o),P(xb,y0,o),P(xb,y1,o),P(xa,y1,o),c,ref);body.qa(P(xa,y1,o),P(xb,y1,o),P(xb,y1,0),P(xa,y1,0),c,[(xa+xb)/2,ym-1,0]);body.qa(P(xa,y0,0),P(xb,y0,0),P(xb,y0,o),P(xa,y0,o),c,[(xa+xb)/2,ym+1,0])}
     for(const[xe,dir] of [[x0,1],[x1,-1]])body.qa(P(xe,y0,0),P(xe,y1,0),P(xe,y1,o),P(xe,y0,o),c,[xe+dir,ym,0])}};
   const seam=(x,y0,y1)=>{const n=Math.max(2,Math.ceil((y1-y0)/.04));for(const zs of [-1,1]){const P=(xx,y)=>[xx,y,zs*(S(xx,y)+.004)];for(let k=0;k<n;k++){const ya=y0+(y1-y0)*k/n,yb=y0+(y1-y0)*(k+1)/n;body.qa(P(x-.007,ya),P(x+.007,ya),P(x+.007,yb),P(x-.007,yb),gap,[x,(ya+yb)/2,0])}}}; // vinco contínuo colado na lateral
   // caixa de roda de verdade: a lateral é recortada no shader (carHoleMat) e aqui entra o forro escuro (túnel + parede interna) e o friso
   const ZI=t.tw-.18,AM=body.arch=body.arch||new MB();
   // topo do trecho reto da lateral (acima disso a lataria já curva pro capô/teto): o arco nunca invade essa curva
   const flatTop=x=>{if(!LB)return 9;let i=0;while(i<LB.length-2&&LB[i+1].x<x)i++;const P=LB[i].p,zm=P.reduce((m,q)=>Math.max(m,q[0]),0);let y=P[0][1];for(const q of P){if(q[0]<=0)break;if(q[0]>=zm-.012)y=Math.max(y,q[1])}return y};
   const bodyTop=x=>{if(!LB)return 9;let i=0;while(i<LB.length-2&&LB[i+1].x<x)i++;return LB[i].p.reduce((m,q)=>Math.max(m,q[1]),0)};
   const archCap=cx=>{let y=9,bt=9;for(let k=-2;k<=2;k++)y=Math.min(y,flatTop(cx+k*R0/2));for(let k=-1;k<=1;k++)bt=Math.min(bt,bodyTop(cx+k*R0/3));return Math.max(2*t.wr+.035,Math.min(bt-.015,archCap0(cx,y)))};
   const archCap0=(cx,y)=>{return 2*t.wr+.05}; // meio-termo: nunca abaixo do topo do pneu + folga
   const capF=archCap(t.wb),capR=type==='truck'?9:archCap(-t.wb);t.arch={r0:R0,zi:ZI,capF,capR,ftF:flatTop(t.wb),ftR:flatTop(-t.wb)};
   const arch=(cx)=>{const yb=yBase-.005,cap=cx>0?capF:capR,a0=Math.asin(Math.max(-1,Math.min(1,(yb-t.wr)/R0))),b0=Math.asin(Math.max(-1,Math.min(1,(yb-t.wr)/R1))),n=16,RL=R0+.002,
     flange=paint.clone().multiplyScalar(.8);
    for(const zs of [-1,1]){const Y=(r,a,c2)=>Math.min(c2,t.wr+Math.sin(a)*r),P=(r,a,o,c2)=>{const x=cx+Math.cos(a)*r,y=Y(r,a,c2);return[x,y,zs*(S(x,y)+o)]},Q=(a,z,c2)=>[cx+Math.cos(a)*RL,Y(RL,a,c2),z],wz=zs*(ZI-.002);
     for(let k=0;k<n;k++){const u0=k/n,u1=(k+1)/n,A0=a0+(Math.PI-2*a0)*u0,A1=a0+(Math.PI-2*a0)*u1,B0=b0+(Math.PI-2*b0)*u0,B1=b0+(Math.PI-2*b0)*u1,am=(A0+A1)/2,ref=[cx+Math.cos(am)*RL*3,t.wr+Math.sin(am)*RL*3,zs*ZI];
      // dobra da lataria pra dentro do arco (acabamento) e depois o forro preto até a parede interna
      const o0=P(RL,A0,.004,cap),o1=P(RL,A1,.004,cap),f0=[o0[0],o0[1],o0[2]-zs*.03],f1=[o1[0],o1[1],o1[2]-zs*.03];
      AM.qa(f0,f1,o1,o0,flange,ref);AM.qa(Q(A0,wz,cap),Q(A1,wz,cap),f1,f0,blk,ref);
      AM.qa([cx,yb,wz],Q(A0,wz,cap),Q(A1,wz,cap),Q(A1,wz,cap),blk,[cx,t.wr,0]);
      // friso: discreto e rente na pintura; alargador de plástico em SUV/picape/viatura/caminhão
      const lo=plastic?.018:.005,c2=cap+(R1-R0);body.qa(P(R0,A0,lo,cap),P(R1,B0,lo,c2),P(R1,B1,lo,c2),P(R0,A1,lo,cap),lipC,[cx,t.wr,0])}}};
   // caixas de roda com fundo escuro e friso (plástico preto em SUV/picape)
   if(type==='truck')arch(t.wb);else{arch(t.wb);arch(-t.wb)}
   // soleira entre as rodas
   if(type!=='truck'&&type!=='bus')strip(-t.wb+R1+.03,t.wb-R1-.03,yBase+.005,yBase+(plastic?.13:.07),trim,.01,.012);
   // vincos das portas
   if(LO){const fa=Math.min((CO?CO.xf0:L*.1)-.06,t.wb-R1-.05),rb=Math.max(-t.wb+R1+.05,(CO?CO.xr1:-L*.25)-.05),yt=(CO?CO.yb:LO.yF-.1)-.03,y0=yBase+.09;
    if(fa-rb>.6){seam(fa,y0,yt);seam(rb,y0,yt);if(CO&&CO.B)seam((CO.B[0]+CO.B[1])/2,y0,yt)}}
   // friso cromado da linha de cintura
   if(CO&&(type==='sedan'||type==='taxi'||type==='wagon'||type==='regent'||type==='coupe'))strip(CO.xr0+.12,CO.xf0-.1,CO.yb-.05,CO.yb-.03,chrome,.014,.01);
   // grade com frisos horizontais
   {const GR={muscle:[.5,.8,.5],regent:[.48,.82,.34],suv7:[.74,1.0,.52],offroad:[.76,1.02,.42],sedan:[.5,.64,.42],taxi:[.5,.64,.42],police:[.5,.64,.42],suv:[.7,.92,.5],van:[.55,.72,.45],sports:[.32,.47,.44],truck:[.72,1.38,.55]};let g=GR[type];
    if(!g&&BU&&OV&&type!=='super'&&type!=='bus'){const top=LO?LO.yF-(LO.dF||0)-.07:9;g=[BU.yf+BU.h+.025,Math.min(OV.yh+.04,top),Math.max(.2,hw-OV.ins-.2*OV.sz-.05)];if(g[1]-g[0]>.08)body.box(L/2-.02,g[0],-g[2],L/2+.03,g[1],g[2],COL('#111114'));else g=null}
    if(type==='truck')body.box(L/2-.02,g[0],-g[2],L/2+.03,g[1],g[2],COL('#111114'));
    if(g){const n=type==='truck'?6:type==='regent'?5:g[1]-g[0]>.17?3:2;for(let j=0;j<n;j++){const y=g[0]+(g[1]-g[0])*(j+1)/(n+1);body.box(L/2+.03,y-.009,-g[2]+.03,L/2+.044,y+.009,g[2]-.03,type==='truck'||type==='regent'?chrome:slat)}}}
   // placas Mercosul (branca com faixa azul), dianteira e traseira no para-choque
   if(BU){const plate=(x0,x1,y0)=>{const o=x1>0?1:-1,xo=o>0?x1:x0;body.box(x0,y0,-.2,x1,y0+.13,.2,COL('#efefea'));body.box(Math.min(xo,xo+o*.004),y0+.098,-.195,Math.max(xo,xo+o*.004),y0+.126,.195,COL('#1f4fb4'));};
    const fy=BU.yf+(BU.h-.13)/2,ry=BU.yr+(BU.h-.13)/2;CAR_PLATE_BASE[type]={front:fy,rear:ry};plate(L/2+.045,L/2+.062,fy);plate(-L/2-.062,-L/2-.045,ry)}
   // escapamento (duplo nos esportivos) — caminhão usa chaminés
   if(BU&&type!=='truck'&&type!=='bus'){const two=type==='sports'||type==='super'||type==='roadster'||type==='conv'||type==='police'||type==='muscle'||type==='hothatch'||type==='coupe',y=BU.yr-.03,r=two?.04:.035;
    for(const z of two?[-hw*.45,hw*.45]:[-hw*.5]){body.geo(CARG.cyl,mtx(-L/2+.06,y,z,r,.26,r,0,0,Math.PI/2),COL('#5d6066'));body.geo(CARG.cyl,mtx(-L/2-.071,y,z,r*.7,.012,r*.7,0,0,Math.PI/2),COL('#050505'))}}
   // palhetas do para-brisa (e traseira nos hatch/peruas/SUVs)
   if(CO){const x=CO.xf0-.07,y=CO.yb+.01+(CO.yR-CO.yb-.01)*Math.cos(Math.PI/2*(x-CO.xf1)/Math.max(.01,CO.xf0-CO.xf1)),zz=hw-(CO.inB||.1)-.12;
    /* v5 r15: palhetas da frente agora são as animadas (wiperTick, instanciadas); a traseira continua aqui */
    if(type==='hatch'||type==='wagon'||type==='suv'||type==='mini'||type==='crossover'||type==='suv7'||type==='offroad'||type==='hothatch'||type==='bubble'){const xr=CO.xr0+(CO.xr1-CO.xr0)*.3,yr=CO.yb+.03+(CO.yR-CO.yb-.03)*Math.sin(Math.PI/2*.3);body.box(xr-.012,yr,-.03,xr+.012,yr+.02,.3,wip)}}
   // setas âmbar na frente e luz de ré branca atrás
   if(OV){t.sigF={x:L/2-.02,y:OV.yh,z:hw-OV.ins-.27*OV.sz};t.sigR={y:OV.yt,z:OV.T.z-.15*OV.T.s,x:OV.T.x,zc:OV.T.z}}if(OV)for(const zs of [-1,1]){body.geo(CARG.tiny,mtx(L/2-.035,OV.yh,zs*(hw-OV.ins-.27*OV.sz),.03,.045*OV.sz,.05*OV.sz),COL('#9a6414'));li.geo(CARG.tiny,mtx(OV.T.x-.005,OV.yt,zs*(OV.T.z-.28*OV.T.s),.03,.04*OV.T.s,.05*OV.T.s),rev)}
   // faróis de neblina no para-choque
   if(BU&&(type==='suv'||type==='crossover'||type==='pickup'||type==='police'||type==='sports'||type==='suv7'||type==='offroad'||type==='hothatch'))for(const zs of [-1,1])li.geo(CARG.tiny,mtx(L/2+.045,BU.yf+BU.h*.5,zs*(hw-.32),.02,.035,.06),COL('#fff6d8'));
   // antena no teto
   if(CO&&(type==='sedan'||type==='taxi'||type==='wagon'||type==='police'||type==='regent'))body.geo(CARG.rod,mtx(CO.xr1+.1-Math.sin(.3)*.2,CO.yR+Math.cos(.3)*.2,-.25,.008,.4,.008,0,0,.3),wip);
   if(type==='taxi')strip(-L/2+.4,L/2-.4,.6,.66,COL('#111'),.006,.01); // faixa do táxi colada na lateral
   if(type==='police'){// quebra-mato
    for(const zs of [-1,1]){body.box(L/2+.15,.3,zs*.34-.03,L/2+.2,.78,zs*.34+.03,dark);body.box(L/2+.05,.42,zs*.34-.025,L/2+.15,.47,zs*.34+.025,dark)}
    for(const y of [.44,.7])body.box(L/2+.12,y,-.42,L/2+.18,y+.05,.42,dark)}
   if(type==='suv'){// estepe na tampa traseira
    body.geo(CARG.cyl,mtx(-L/2-.13,.98,0,.33,.2,.33,0,0,Math.PI/2),COL('#141416'));body.geo(CARG.cyl,mtx(-L/2-.235,.98,0,.25,.02,.25,0,0,Math.PI/2),col);body.geo(CARG.cyl,mtx(-L/2-.25,.98,0,.06,.02,.06,0,0,Math.PI/2),chrome)}
   // rack de teto: acompanha a curva do teto (antes era uma barra reta que flutuava sobre o vidro traseiro)
   const roofY=x=>x<CO.xr1?CO.yb+.03+(CO.yR-CO.yb-.03)*Math.sin(Math.PI/2*Math.max(0,x-CO.xr0)/Math.max(.01,CO.xr1-CO.xr0)):x>CO.xf1?CO.yb+.01+(CO.yR-CO.yb-.01)*Math.cos(Math.PI/2*Math.min(1,(x-CO.xf1)/Math.max(.01,CO.xf0-CO.xf1))):CO.yR;
   const rails=(x0,x1)=>{const zr=hw-(CO.inT||.3)-.1,n=Math.max(2,Math.ceil((x1-x0)/.2));for(const zs of [-1,1]){for(let k=0;k<n;k++){const xa=x0+(x1-x0)*k/n,xb=x0+(x1-x0)*(k+1)/n,y=Math.min(roofY(xa),roofY(xb));body.box(xa,y-.01,zs*zr-.025,xb,y+.035,zs*zr+.025,dark)}
     for(const xf of [x0+.04,x1-.04]){const y=roofY(xf);body.box(xf-.05,y-.02,zs*zr-.035,xf+.05,y+.045,zs*zr+.035,dark)}}};
   if(CO&&(type==='crossover'||type==='wagon'||type==='suv'||type==='suv7'||type==='offroad'))rails(Math.max(CO.xr0+.1,CO.xr1-.25),CO.xf1+.02);
   /* v4 r76: aerofólio de teto do hatch e santantônio da picape agora são peças da oficina (js/57) */
   if(type==='pickup'){// frisos da caçamba e maçaneta da tampa
    for(const z of [-.5,-.17,.17,.5])body.box(-L/2+.2,1.04,z-.025,-.5,1.055,z+.025,COL('#2c2c30'));body.box(-L/2+.004,1.19,-.15,-L/2+.022,1.23,.15,trim)}
   if(type==='van'){// porta corrediça, trilho, porta dianteira e portas traseiras com vidro
    seam(L/2-1.05,yBase+.09,1.95);seam(L/2-2.3,yBase+.09,1.95);seam(L/2-3.5,yBase+.09,1.95);strip(-L/2+.35,L/2-3.5,1.2,1.24,trim,.01,.01);
    body.box(-L/2-.008,.45,-.007,-L/2+.002,t.H-.15,.007,gap);for(const zs of [-1,1])body.box(-L/2-.006,1.35,zs>0?.08:-hw+.35,-L/2+.002,1.95,zs>0?hw-.35:-.08,glass)}
   if(type==='bus'){// porta dianteira de vidro, colunas das janelas e grade do motor traseiro
    body.box(L/2-.9,.55,hw-.02,L/2-.15,2.65,hw+.045,dark);body.box(L/2-.87,.65,hw+.045,L/2-.54,2.55,hw+.055,glass);body.box(L/2-.51,.65,hw+.045,L/2-.18,2.55,hw+.055,glass);
    for(let x=-L/2+1.1;x<L/2-1.2;x+=1.25)for(const zs of [-1,1])body.box(x-.04,1.55,zs>0?hw+.03:-hw-.045,x+.04,2.55,zs>0?hw+.045:-hw-.03,dark);
    for(let j=0;j<5;j++){const y=.8+j*.11;body.box(-L/2-.012,y,-.8,-L/2+.002,y+.05,.8,dark)}}
   if(type==='truck'){// chaminés cromadas, tanque, para-barros e luzes laterais
    for(const zs of [-1,1]){body.geo(CARG.cyl,mtx(1.85,2.0,zs*(hw+.07),.055,2.6,.055),chrome);body.geo(CARG.cyl,mtx(1.85,3.31,zs*(hw+.07),.06,.04,.06),COL('#222'));
     body.geo(CARG.cyl,mtx(.9,.48,zs*.92,.22,1.1,.22,0,0,Math.PI/2),COL('#a7abb2'));body.box(-t.wb-t.wr-.11,.12,zs>0?.75:-1.15,-t.wb-t.wr-.08,.62,zs>0?1.15:-.75,trim);
     for(let x=-L/2+.4;x<1.4;x+=1.1)li.box(x,.68,zs>0?hw:-hw-.012,x+.1,.73,zs>0?hw+.012:-hw,COL('#ffa21a'))}}
   /* v4 r76: peças e pinturas da oficina (aerofólio, faixas, estribos, santantônio, capô, fogo, listras) — js/57 */
   if(CAR_KIT_CUR&&typeof carKitParts==='function')carKitParts(CAR_KIT_CUR,{type,t,L,W,hw,body,li,LB,LO,CO,S,strip,yBase,col,dark,R0,R1});
  }
 }
 if(type!=='boat'&&!MOTO_T.has(type)){const yb=({bus:.45,suv:.42,pickup:.36,truck:.42,sports:.26,super:.26,van:.3})[type]||.28,e=.12;body.quad([-L/2+e,yb,-hw+e],[L/2-e,yb,-hw+e],[L/2-e,yb,hw-e],[-L/2+e,yb,hw-e],0,-1,0,[0,0,1,1],dark)}
}
/* detailed mesh: only for the player's car, wrecks and nearby special cases */
function timeContourPoints(shell,L,W,lane){
 // v77: faixa contínua estilo DeLorean do filme — nasce no ombro atrás da cabine (lado A), desce pela coluna traseira,
 // corre na horizontal até o canto, atravessa a traseira e volta pelo lado B até o ombro. ciano por baixo, magenta por cima.
 const base=new THREE.CatmullRomCurve3([[-.14,.94],[-.18,.925],[-.225,.895],[-.27,.855],[-.30,.81],[-.315,.765],[-.33,.72],[-.36,.695],[-.40,.68],[-.44,.67],[-.465,.665]].map(([x,y])=>new THREE.Vector3(x*L,y,0)),false,'centripetal');
 const off=.03*lane,ray=new THREE.Raycaster(),hit=(o,d)=>{ray.set(o,d);const h=ray.intersectObject(shell,false);return h.length?h[0].point:null};shell.updateMatrixWorld(true);
 const sidePts=side=>{const out=[];for(let i=0;i<=40;i++){const t=i/40,p=base.getPoint(t),d=base.getTangent(t),x=p.x+(-d.y)*off*side*side,y=p.y+d.x*off;let h=null;
   for(const dy of [0,-.015,.015,-.03,.03,-.06,.06]){h=hit(new THREE.Vector3(x,y+dy,side*(W/2+.8)),new THREE.Vector3(0,0,-side));if(h)break}
   if(h)out.push(new THREE.Vector3(h.x,h.y,h.z+side*.014))}return out};
 const A=sidePts(1),B=sidePts(-1).reverse(),yR=.665-off,rear=[];
 for(let i=0;i<=24;i++){const z=W/2*.94*(1-2*i/24);const h=hit(new THREE.Vector3(-L/2-1,yR,z),new THREE.Vector3(1,0,0));if(h)rear.push(new THREE.Vector3(h.x-.014,h.y,h.z))}
 let pts=[...A,...rear,...B];if(pts.length<8)throw new Error('Time contour misses body');
 // remove saltos (raio que pegou outra peça, ex.: venezianas) e suaviza a curva
 pts=pts.filter((p,i)=>{if(i===0||i===pts.length-1)return true;const a=pts[i-1],b=pts[i+1],m=a.clone().add(b).multiplyScalar(.5);return p.distanceTo(m)<.09});
 for(let k=0;k<3;k++)pts=pts.map((p,i)=>i===0||i===pts.length-1?p:pts[i-1].clone().add(p.clone().multiplyScalar(2)).add(pts[i+1]).multiplyScalar(.25));
 return pts;
}
function buildTimeContours(c,shell,ch){
 c.timeGlow=[];
 for(const [color,lane] of [[0x39eaff,1],[0xff4cce,-1]]){
  const points=timeContourPoints(shell,c.t.L,c.t.W,lane);
  const path=new THREE.CurvePath();for(let i=1;i<points.length;i++)if(points[i].distanceTo(points[i-1])>1e-4)path.add(new THREE.LineCurve3(points[i-1],points[i]));
  for(const [radius,gain] of [[.012,.98],[.026,.19]]){
   const mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
   const line=new THREE.Mesh(new THREE.TubeGeometry(path,140,radius*1.25,6,false),mat);line.visible=false;line.userData.energyGain=gain;line.userData.timeContour={lane};ch.add(line);c.timeGlow.push(line);
  }
 }
}
/* Letreiro frontal dos onibus: tres destinos, textura compartilhada e leve. */
const BUS_DESTINATIONS=['CENTRO','PRAIA','INDUSTRIA'];
const BUS_SIGN_TEXTURES={};
function busDestinationTexture(destination){
 if(BUS_SIGN_TEXTURES[destination])return BUS_SIGN_TEXTURES[destination];
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#ffcc33';ctx.fillRect(0,0,256,64);
 ctx.fillStyle='#2c2106';ctx.textAlign='center';ctx.textBaseline='middle';
 let fontSize=destination==='INDUSTRIA'?34:43;
 ctx.font='bold '+fontSize+'px monospace';
 ctx.fillText(destination,128,34);
 const texture=new THREE.CanvasTexture(canvas);
 texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
 BUS_SIGN_TEXTURES[destination]=texture;return texture;
}
const CAR_PLATE_CHARS='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
let CAR_PLATE_ATLAS=null;
function carPlateAtlas(){if(CAR_PLATE_ATLAS)return CAR_PLATE_ATLAS;const cvs=document.createElement('canvas'),cells=6,sz=96;cvs.width=cvs.height=cells*sz;const ctx=cvs.getContext('2d');ctx.clearRect(0,0,cvs.width,cvs.height);ctx.fillStyle='#131316';ctx.font='900 76px "Arial Narrow",Arial,monospace';ctx.textAlign='center';ctx.textBaseline='middle';for(let i=0;i<CAR_PLATE_CHARS.length;i++)ctx.fillText(CAR_PLATE_CHARS[i],(i%cells+.5)*sz,(Math.floor(i/cells)+.54)*sz,sz*.87);const tex=new THREE.CanvasTexture(cvs);tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;CAR_PLATE_ATLAS=tex;return tex}
function randomPlate(){const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ',N='0123456789',pick=(src,n)=>{let out='';for(let i=0;i<n;i++)out+=src[Math.floor(R2()*src.length)];return out};return pick(A,3)+pick(N,1)+pick(A,1)+pick(N,2)}
function normPlate(v){return String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7)}
function addCarPlates(c,ch){if(c.t.boat||c.type==='jetski')return;c.plate=normPlate(c.plate)||randomPlate();
 // Um atlas unico + um mesh de letras por carro: o fundo branco/azul ja faz parte da geometria existente.
 const L=c.t.L,base=CAR_PLATE_BASE[c.type],isMo=isMoto(c),isVortex=c.type==='vortex',cfg=isMo?{rear:c.t.bike.plate[1]}:isVortex?{rear:.465,front:.465}:base;
 if(!cfg)return;const pos=[],uv=[],idx=[];
 for(const face of (isMo?['rear']:['front','rear'])){const front=face==='front',y0=cfg[face];if(y0===undefined)continue;
  const x=isMo?c.t.bike.plate[0]:(front?L/2+.082:-L/2-.082),z0=0,n=c.plate.length,chW=Math.min(.045,.318/Math.max(n,1)),lineW=chW*n,h=isMo?.078:.073,cy=y0+(isMo?.038:.050),sgn=front?-1:1;
  for(let k=0;k<n;k++){const g=CAR_PLATE_CHARS.indexOf(c.plate[k]);if(g<0)continue;const zL=z0+sgn*(-lineW/2+chW*k),zR=z0+sgn*(-lineW/2+chW*(k+1)),ii=pos.length/3;
   pos.push(x,cy-h/2,zL,x,cy-h/2,zR,x,cy+h/2,zR,x,cy+h/2,zL);
   const u0=(g%6+.07)/6,u1=(g%6+.93)/6,v1=1-(Math.floor(g/6)+.08)/6,v0=1-(Math.floor(g/6)+.92)/6;
   uv.push(u0,v0,u1,v0,u1,v1,u0,v1);idx.push(ii,ii+1,ii+2,ii,ii+2,ii+3);
  }
 }
 if(!idx.length)return;const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geom.setIndex(idx);geom.computeVertexNormals();
 const mat=new THREE.MeshBasicMaterial({map:carPlateAtlas(),transparent:true,alphaTest:.18,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});const mesh=new THREE.Mesh(geom,mat);mesh.renderOrder=2;mesh.userData.plateText=true;ch.add(mesh);c.plateMeshes=[mesh];
}
function setCarPlate(c,text){if(!c)return false;const v=normPlate(text);if(!v)return false;c.plate=v;if(c.g){dropCarMesh(c);buildCarMesh(c)}return true}
// Luminoso de teto do táxi: trapézio (mais largo embaixo) com "TAXI" na frente e atrás. Materiais compartilhados.
const TAXISIGN={};
// A capelinha existente serve de indicador de TAXI LIVRE (sem geometria ou luz extra).
// Materiais/textura compartilhados; todos os meshes do letreiro ficam fora do descarte por LOD.
function taxiSignLit(c){if(S.style==='inverted')return false;return !!(c&&c.alive&&c.taxiFreeLit&&!c.taxiAI&&c!==PL.car&&c!==PL.taxi)||!!(c&&c.alive&&c.taxiFreeLit&&c.taxiAI&&c!==PL.taxi)}
function taxiSignVisual(c){if(!c.taxiSign)return;const lit=taxiSignLit(c);if(c.taxiSign.lit===lit)return;c.taxiSign.lit=lit;
 c.taxiSign.body.material=lit?TAXISIGN.mat:TAXISIGN.matDim;
 for(const f of c.taxiSign.faces)f.material=lit?TAXISIGN.face:TAXISIGN.faceDim}
function taxiSign(c){if(!TAXISIGN.geo){const g=new THREE.CylinderGeometry(.5,.62,.24,4,1);g.rotateY(Math.PI/4);g.scale(.48,1,1.05);TAXISIGN.geo=g;
  TAXISIGN.mat=new THREE.MeshBasicMaterial({color:0xffd23a});TAXISIGN.matDim=new THREE.MeshBasicMaterial({color:0x37332a});
  const canvas=cv(128,40),q=canvas.getContext('2d');q.fillStyle='#ffe066';q.fillRect(0,0,128,40);q.fillStyle='#141414';q.font='900 30px Arial Black,Arial,sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText('TAXI',64,22);
  const t=new THREE.CanvasTexture(canvas);t.anisotropy=4;
  TAXISIGN.face=new THREE.MeshBasicMaterial({map:t});TAXISIGN.faceDim=new THREE.MeshBasicMaterial({map:t,color:0x35312d});TAXISIGN.pg=new THREE.PlaneGeometry(.66,.19)}
 const sign=new THREE.Group(),body=new THREE.Mesh(TAXISIGN.geo,TAXISIGN.mat),faces=[];sign.add(body);
 for(const d of [1,-1]){const face=new THREE.Mesh(TAXISIGN.pg,TAXISIGN.face);
  // A face lateral da capelinha e inclinada: x = +/-(.190 - .170*y).
  // A placa segue essa inclinacao, apenas 0.008 unidades fora da superficie (sem z-fighting).
  face.position.set(d*.198,0,0);face.rotation.y=d*Math.PI/2;
  face.rotateX(-Math.atan(((.62-.5)*Math.SQRT1_2*.48)/.24));
  sign.add(face);faces.push(face)}
 sign.position.set(-.15,1.54,0);sign.traverse(o=>{o.userData.taxiSign=true});c.taxiSign={body,faces,lit:null};taxiSignVisual(c);return sign}
const CAR_GEO=new Map();
/* v3 r5: geometria do carro detalhado montada ANTES de ele chegar perto (tempo ocioso do navegador).
   Antes ela era montada no quadro em que o carro cruzava os ~118 m — no perfil, ~68 KB/quadro de lixo e o maior pico
   do lado do jogo. Mesma chave, mesmo cache (limite de 400), mesma malha: só muda QUANDO é montada. */
let CAR_KIT_CUR=null; /* v4 r76: peças da oficina do carro em montagem (carGeoBuild → carParts → carKitParts, js/57) */
function carGeoKey(c){const tk=c.tkSig||'';if(c._gkC!==c.color||c._gkT!==c.type||c._gkG!==c.cargo||c._gkS!==S.style||c._gkK!==tk){c._gkC=c.color;c._gkT=c.type;c._gkG=c.cargo;c._gkS=S.style;c._gkK=tk;c._gk=c.type+'|'+c.color+'|'+(c.cargo||'')+'|'+S.style+(tk?'|'+tk:'')}return c._gk}
function carGeoBuild(c,gk){const st=STYLES[S.style];const body=new MB(),li=new MB(),rid=new MB();CAR_KIT_CUR=c.tk||null;try{carParts(c.type,c.color,st,body,li,c.cargo,rid,true)}finally{CAR_KIT_CUR=null}const keep=CAR_GEO.size<400,geo=mb=>{if(!mb||!mb.p.length)return null;const gg=mb.mesh(carBodyMat).geometry;gg.userData.cached=keep;return gg};
 const G={b:geo(body),a:geo(body.arch),l:geo(li)};if(G.b&&G.a){G.b=carArchMerge(G.b,G.a);G.b.userData.cached=keep;G.a=null} /* v1 r68: arco das rodas + interior da cabine na MESMA malha da lataria (1 draw a menos por carro) */
 if(G.b){const sp=carGlassSplit(G.b);if(sp){G.b=sp[0];G.g=sp[1];G.b.userData.cached=G.g.userData.cached=keep}}if(keep)CAR_GEO.set(gk,G);return G}
/* v5 r26 (José): VIDRO 50% TRANSPARENTE em todos os veículos. Os triângulos de vidro (u=-8) saem da lataria para uma malha própria com
   carGlassMat (mesmo shader da lataria = mesmo reflexo; transparente, 2 faces, sem escrever profundidade) → dá para ver quem está dentro. */
/* v1 r68 (José, "carro com um material só"): o arco das rodas e o interior da cabine (body.arch) eram uma malha à parte com
   carBodyMat (só a face da frente). Agora vão para dentro da geometria da lataria, com u=-9 no UV como marca: o carHoleMat
   não recorta (nem o arco nem o vão da cabine) e não desenha a face de trás nesses vértices, e o carBodyMat ignora a marca.
   Mesmo desenho, 1 draw a menos por veículo (lataria + arco viram 1). */
function carArchMerge(b,a){const ua=a.attributes.uv;if(ua)for(let i=0;i<ua.count;i++)ua.setX(i,-9);
 const nb=b.attributes.position.count,na=a.attributes.position.count,o=new THREE.BufferGeometry();
 for(const k in b.attributes){const A=b.attributes[k],B=a.attributes[k];if(!B)return b;const arr=new A.array.constructor(A.array.length+B.array.length);arr.set(A.array,0);arr.set(B.array,A.array.length);o.setAttribute(k,new THREE.BufferAttribute(arr,A.itemSize,A.normalized))}
 const ib=b.index?b.index.array:null,ia=a.index?a.index.array:null,lb=ib?ib.length:nb,la=ia?ia.length:na,n=nb+na,ix=new (n>65535?Uint32Array:Uint16Array)(lb+la);
 for(let i=0;i<lb;i++)ix[i]=ib?ib[i]:i;for(let i=0;i<la;i++)ix[lb+i]=(ia?ia[i]:i)+nb;o.setIndex(new THREE.BufferAttribute(ix,1));o.computeBoundingSphere();return o}
function carGlassSplit(g){const U=g.attributes.uv.array,I=g.index?g.index.array:null,nv=g.attributes.position.count,nt=I?I.length/3|0:nv/3|0,isG=new Uint8Array(nt);let ng=0;
 const vi=(t,k)=>I?I[t*3+k]:t*3+k;for(let t=0;t<nt;t++){if(U[vi(t,0)*2]===-8&&U[vi(t,1)*2]===-8&&U[vi(t,2)*2]===-8){isG[t]=1;ng++}}if(!ng||ng===nt)return null;
 /* os dois pedaços dividem os mesmos atributos (só o índice muda) */
 const mk=(want,cnt)=>{const o=new THREE.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);const ix=new (nv>65535?Uint32Array:Uint16Array)(cnt*3);let w=0;for(let t=0;t<nt;t++){if(isG[t]!==want)continue;ix[w++]=vi(t,0);ix[w++]=vi(t,1);ix[w++]=vi(t,2)}o.setIndex(new THREE.BufferAttribute(ix,1));o.computeBoundingSphere();return o};
 return[mk(0,nt-ng),mk(1,ng)]}
const carGlassMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.18,transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide});carGlassMat.userData.cached=true;carGlassMat.onBeforeCompile=carLampInject;carGlassMat.customProgramCacheKey=()=>'carLampGlass';
/* v4 r89 · vidros dos carros com reflexo único: os vidros são feitos de placas (faces planas do loft/cbox) e cada placa refletia
   o céu/sol num ângulo diferente ("quebras"). Aqui só os vértices de vidro (u=-8) ganham a normal média dos vidros vizinhos na mesma
   posição (vinco de ~32°: chanfro de 45° dos vidros em caixa, para-brisa × janela lateral e frente × verso continuam separados). Mesmo material e shader; lataria intacta. */
function carGlassSmooth(mb){if(!mb||!mb.p||!mb.u||!mb.carGlassColor)return 0;const P=mb.p,N=mb.n,U=mb.u,nv=P.length/3,G=new Map(),ids=[];
 const key=i=>Math.round(P[i*3]*2000)+','+Math.round(P[i*3+1]*2000)+','+Math.round(P[i*3+2]*2000);
 for(let i=0;i<nv;i++){if(U[i*2]!==-8)continue;ids.push(i);const k=key(i);let a=G.get(k);if(!a)G.set(k,a=[]);a.push(i)}
 if(!ids.length)return 0;const out=new Float32Array(ids.length*3);
 for(let q=0;q<ids.length;q++){const i=ids[q],a=G.get(key(i)),nx=N[i*3],ny=N[i*3+1],nz=N[i*3+2];let x=0,y=0,z=0;
  for(const j of a){const mx=N[j*3],my=N[j*3+1],mz=N[j*3+2];if(nx*mx+ny*my+nz*mz<.85)continue;x+=mx;y+=my;z+=mz}
  const l=Math.hypot(x,y,z);if(l<1e-6){out[q*3]=nx;out[q*3+1]=ny;out[q*3+2]=nz}else{out[q*3]=x/l;out[q*3+1]=y/l;out[q*3+2]=z/l}}
 for(let q=0;q<ids.length;q++){const i=ids[q];N[i*3]=out[q*3];N[i*3+1]=out[q*3+1];N[i*3+2]=out[q*3+2]}return ids.length}
{const f0=carParts;carParts=function(type,colHex,st,body){const r=f0.apply(this,arguments);try{carGlassSmooth(body)}catch(e){console.warn('[carGlassSmooth]',e)}return r}}
const CARPW={t:0,busy:false,n:0};
function carGeoPrewarmTick(dt){if((CARPW.t-=dt)>0||CARPW.busy||CAR_GEO.size>=400||!played)return;CARPW.t=.25;CARPW.busy=true;
 const run=dl=>{CARPW.busy=false;try{const foc=TVM.on?TVM.foc:(PL.car||PL);let best=null,bd=230*230;
  for(let i=0;i<vehicles.length;i++){const c=vehicles[i];if(c.g||!c.alive||c.t.boat||c.t.hover)continue;const d2=(c.x-foc.x)**2+(c.z-foc.z)**2;if(d2>=bd||d2<20*20)continue;if(CAR_GEO.has(carGeoKey(c)))continue;bd=d2;best=c}
  if(best&&(!dl||dl.didTimeout||dl.timeRemaining()>6)){carGeoBuild(best,carGeoKey(best));CARPW.n++}}catch(e){console.warn('[carGeoPrewarm]',e)}};
 if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:1500});else setTimeout(run,0)}
/* r38 · DANO POR ZONA (estilo GTA SA): a batida não deforma a malha na hora — ela TROCA a malha por uma variante pronta.
   Zonas: f (frente), r (traseira), l (lado esquerdo), d (lado direito); nível 0–2 cada. Batida ≥7 m/s sobe 1 nível na zona atingida, ≥15 m/s vai direto pro 2.
   Variantes por tipo+cor+estilo+combinação em CAR_DMG (cached, compartilhadas entre carros iguais). As 8 de zona única (4 zonas × 2 níveis)
   são pré-calculadas em segundo plano quando a malha base do carro é criada; combinações de 2+ zonas na primeira vez que aparecem.
   Nível 2 de frente/traseira: para-choque pendurado (peça separada). Oficina (repairCar) volta a malha original. Não vai pro save nem pro online. */
const CAR_DMG=new Map(),CAR_DMG_Q=[];
function carDmgKey(d){return ''+(d.f|0)+(d.r|0)+(d.l|0)+(d.d|0)}
/* r42: amassado mais fundo (profundidade ×CAR_DMG_K, raio ×CAR_DMG_R) + vincos (ondulação da lata) no nível 2 */
const CAR_DMG_K=1.9,CAR_DMG_R=1.18;
function carDmgDents(t,d){const hl=t.L/2,hw=t.W/2,H=t.H||1.4,out=[];
 const end=(sg,lv)=>{if(!lv)return;const k=lv===1;out.push({x:sg*hl,y:H*.42,z:0,vx:-sg,vy:0,vz:0,r:hw*(k?1.15:1.45),d:k?.2:.42});out.push({x:sg*(hl-.25),y:H*.62,z:hw*.45,vx:-sg*.4,vy:-1,vz:0,r:k?.55:.8,d:k?.07:.16});if(!k)out.push({x:sg*hl,y:H*.35,z:-hw*.7,vx:-sg,vy:0,vz:.3,r:.6,d:.18})};
 const side=(sg,lv)=>{if(!lv)return;const k=lv===1;out.push({x:.15,y:H*.42,z:sg*hw,vx:0,vy:0,vz:-sg,r:k?1.05:1.35,d:k?.13:.27});if(!k){out.push({x:-hl*.55,y:H*.4,z:sg*hw,vx:0,vy:0,vz:-sg,r:.8,d:.17});out.push({x:hl*.55,y:H*.5,z:sg*hw,vx:0,vy:-.4,vz:-sg,r:.7,d:.12})}};
 end(1,d.f|0);end(-1,d.r|0);side(-1,d.l|0);side(1,d.d|0);for(const q of out){q.d*=CAR_DMG_K;q.r*=CAR_DMG_R;q.w=q.d>.35?1:0}return out}
function carDmgDeform(base,D){const g=base.clone();const src=base.attributes.position.array,dst=g.attributes.position.array;
 for(let i=0;i<src.length;i+=3){let x=src[i],y=src[i+1],z=src[i+2];for(const q of D){const ex=x-q.x,ey=(y-q.y)*.8,ez=z-q.z,dd=Math.sqrt(ex*ex+ey*ey+ez*ez);if(dd>=q.r)continue;const f=1-dd/q.r,k=f*f*q.d,wr=q.w?Math.sin(src[i]*9.1+src[i+2]*7.3)*Math.sin(src[i+1]*11.7+src[i]*3.1)*k*.32:0;x+=q.vx*(k+wr);y+=q.vy*k-k*.15+wr*.5;z+=q.vz*(k+wr)}dst[i]=x;dst[i+1]=y;dst[i+2]=z}
 g.attributes.position.needsUpdate=true;if(!g.index)g.computeVertexNormals();g.computeBoundingSphere();return g}
function carDmgVariant(gk,t,G,d){const key=gk+'#'+carDmgKey(d);let V=CAR_DMG.get(key);if(V)return V;const D=carDmgDents(t,d);
 V={b:G.b?carDmgDeform(G.b,D):null,l:G.l?carDmgDeform(G.l,D):null,g:G.g?carDmgDeform(G.g,D):null};const keep=CAR_DMG.size<900;for(const k in V)if(V[k])V[k].userData.cached=keep;if(keep)CAR_DMG.set(key,V);return V}
function carDmgPrecalc(gk,t,G){for(const z of ['f','r','l','d'])for(const lv of [1,2])CAR_DMG_Q.push({gk,t,G,d:{[z]:lv}});if(!carDmgPrecalc.run){carDmgPrecalc.run=true;const step=()=>{const t0=performance.now();while(CAR_DMG_Q.length&&performance.now()-t0<3){const q=CAR_DMG_Q.shift();try{carDmgVariant(q.gk,q.t,q.G,q.d)}catch(e){}}if(CAR_DMG_Q.length)(window.requestIdleCallback||setTimeout)(step,{timeout:400});else carDmgPrecalc.run=false};(window.requestIdleCallback||setTimeout)(step,{timeout:400})}}
function carDent(c,v,px,pz){if(!c||!c.t||c.t.boat||c.t.hover||isMoto(c)||c.type==='jetski'||v<7)return;
 const t=c.t,hl=t.L/2,hw=t.W/2,ca=Math.cos(c.a),sa=Math.sin(c.a),dx=px-c.x,dz=pz-c.z,lx=dx*ca+dz*sa,lz=-dx*sa+dz*ca;
 const z=Math.abs(lx)/hl>Math.abs(lz)/hw?(lx>0?'f':'r'):(lz>0?'d':'l');c.dmg=c.dmg||{};const was=c.dmg[z]|0,now=Math.min(2,v>=15?2:was+1);
 if(now!==was){c.dmg[z]=now;c.dmgDirty=true;if(now===2&&(z==='f'||z==='r')&&(c===PL.car||Math.hypot(c.x-PL.x,c.z-PL.z)<40))try{crashSound(8,'crunch')}catch(e){}}}
const BUMPER_GEO=new THREE.BoxGeometry(1,1,1);BUMPER_GEO.userData.cached=true;const BUMPER_MAT=new THREE.MeshStandardMaterial({color:0x2a2a2e,roughness:.7});BUMPER_MAT.userData.cached=true;
function carDmgApply(c){c.dmgDirty=false;const P=c.dentParts;if(!P)return;const d=c.dmg||{},any=(d.f|0)+(d.r|0)+(d.l|0)+(d.d|0)>0;
 const V=any?carDmgVariant(c.dmgGk,c.t,c.dmgG,d):null;P.shell.geometry=V&&V.b?V.b:c.dmgG.b;if(P.lamp)P.lamp.geometry=V&&V.l?V.l:c.dmgG.l;if(P.glass&&c.dmgG.g)P.glass.geometry=V&&V.g?V.g:c.dmgG.g;
 if(P.plate){const g=P.plate.geometry,src=P.plateBase.attributes.position.array,dst=g.attributes.position.array;const D=any?carDmgDents(c.t,d):[];
  for(let i=0;i<src.length;i+=3){let x=src[i],y=src[i+1],z=src[i+2];for(const q of D){const ex=x-q.x,ey=(y-q.y)*.8,ez=z-q.z,dd=Math.sqrt(ex*ex+ey*ey+ez*ez);if(dd>=q.r)continue;const f=1-dd/q.r,k=f*f*q.d,wr=q.w?Math.sin(src[i]*9.1+src[i+2]*7.3)*Math.sin(src[i+1]*11.7+src[i]*3.1)*k*.32:0;x+=q.vx*(k+wr);y+=q.vy*k-k*.15+wr*.5;z+=q.vz*(k+wr)}dst[i]=x;dst[i+1]=y;dst[i+2]=z}g.attributes.position.needsUpdate=true}
 for(const k of ['f','r']){const want=(d[k]|0)>=2&&!(c.partLost&&c.partLost['bump'+k]);let m=P['bump'+k];if(want&&!m){const t=c.t,hl=t.L/2,sg=k==='f'?1:-1;m=new THREE.Mesh(BUMPER_GEO,BUMPER_MAT);m.scale.set(.14,.16,t.W*.78);m.position.set(sg*(hl-.04),.34,t.W*.1);m.rotation.set(-.32*sg,0,.06*sg);m.castShadow=true;c.ch.add(m);P['bump'+k]=m}else if(!want&&m){c.ch.remove(m);P['bump'+k]=null}}}
/* v5 r12 · SEMI-RAGDOLL (José): com mais de 50% de vida o carro só amassa (r38); abaixo de 50% começam os problemas:
   - para-choque pendurado (nível 2 de frente/traseira) cai na batida seguinte e vira peça solta no chão;
   - batida de lado nível 2 pode soltar a calota (cubo/aro da roda daquele lado);
   - batida forte de quina (≥12 m/s) entorta a roda daquela quina: ela fica torta (convergência + cambagem) e a direção puxa
     para o lado dela (c.pull, somado ao esterço no carStep); roda da frente puxa mais que a de trás;
   - na explosão, 60% de chance de uma das 4 rodas sair voando.
   Peças soltas = VEH_DEB: malhas com a geometria e o material que o carro já usa (BUMPER_GEO/BUMPER_MAT, wheelGeo/wheelMat,
   hubGeo/hubMat → nenhum programa novo), física simples (gravidade, quique no chão, giro), no máximo 14, somem encolhendo depois
   de 20 s ou na troca de cidade. Oficina (repairCar) desfaz tudo. Não vai para o save nem para o online. */
const VEH_DEB={list:[],max:14};
function vehDebAdd(m,vx,vy,vz,hh){if(!scene)return;if(VEH_DEB.list.length>=VEH_DEB.max){const o=VEH_DEB.list.shift();scene.remove(o.m)}
 m.castShadow=true;m.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(m);VEH_DEB.list.push({m,vx,vy,vz,hh:hh||.15,sx:(Math.random()-.5)*10,sy:(Math.random()-.5)*8,sz:(Math.random()-.5)*10,t:0,s0:m.scale.clone(),cg:city.group,rest:false})}
function vehDebClear(){for(const d of VEH_DEB.list)scene.remove(d.m);VEH_DEB.list.length=0}
function vehDebTick(dt){const L=VEH_DEB.list;if(!L.length)return;dt=Math.min(dt||0,.05);
 for(let i=L.length-1;i>=0;i--){const d=L[i],m=d.m;d.t+=dt;if(d.cg!==city.group||d.t>21.5){scene.remove(m);L.splice(i,1);continue}
  if(d.t>20){const k=Math.max(.01,(21.5-d.t)/1.5);m.scale.set(d.s0.x*k,d.s0.y*k,d.s0.z*k)}
  if(d.rest)continue;d.vy-=19.6*dt;m.position.x+=d.vx*dt;m.position.y+=d.vy*dt;m.position.z+=d.vz*dt;m.rotation.x+=d.sx*dt;m.rotation.y+=d.sy*dt;m.rotation.z+=d.sz*dt;
  {const p={x:m.position.x,z:m.position.z};const q={x:p.x,z:p.z};try{circleVsWorld(q,.25)}catch(e){}if(q.x!==p.x||q.z!==p.z){m.position.x=q.x;m.position.z=q.z;d.vx*=-.35;d.vz*=-.35}}
  const gy=groundY(m.position.x,m.position.z)+d.hh;if(m.position.y<gy){m.position.y=gy;if(d.vy<-1.5){d.vy=-d.vy*.32;d.vx*=.55;d.vz*=.55;d.sx*=.5;d.sy*=.5;d.sz*=.5;if(Math.hypot(m.position.x-PL.x,m.position.z-PL.z)<30)try{clang(Math.min(.25,.05+Math.abs(d.vy)*.02))}catch(e){}}
   else{d.vy=0;d.vx*=.8;d.vz*=.8;d.sx*=.7;d.sy*=.7;d.sz*=.7;if(Math.hypot(d.vx,d.vz)<.15){d.rest=true;/* deitada no chão */const e=m.rotation;if(d.flat==='wheel'){e.x=Math.PI/2;e.z=0}else{e.x=Math.round(e.x/(Math.PI/2))*(Math.PI/2);e.z=Math.round(e.z/(Math.PI/2))*(Math.PI/2)}}}}}}
/* peça presa ao carro → solta no mundo com a mesma posição/rotação/escala de agora */
function vehDebDetach(c,obj,geo,mat,kids,vx,vy,vz,hh,flat){obj.updateMatrixWorld(true);const m=new THREE.Mesh(geo,mat);obj.matrixWorld.decompose(m.position,m.quaternion,m.scale);m.rotation.setFromQuaternion(m.quaternion);
 if(kids)for(const k of kids){const n=new THREE.Mesh(k.geometry,k.material);n.position.copy(k.position);n.rotation.copy(k.rotation);n.scale.copy(k.scale);m.add(n)}
 vehDebAdd(m,(c.vx||0)+vx,vy,(c.vz||0)+vz,hh);VEH_DEB.list[VEH_DEB.list.length-1].flat=flat;return m}
function vehPartsHit(c,v,px,pz){if(!c||!c.t||!c.g||!c.ch||c.t.boat||c.t.hover||isMoto(c)||c.type==='jetski'||c.hp>=50||c.net)return;const P=c.dentParts;c.partLost=c.partLost||{};
 const t=c.t,hl=t.L/2,hw=t.W/2,ca=Math.cos(c.a),sa=Math.sin(c.a),dx=px-c.x,dz=pz-c.z,lx=dx*ca+dz*sa,lz=-dx*sa+dz*ca,near=c===PL.car||Math.hypot(c.x-PL.x,c.z-PL.z)<120;
 /* para-choque pendurado cai */
 if(P&&near)for(const k of ['f','r']){const m=P['bump'+k];if(!m||c.partLost['bump'+k])continue;if((k==='f')!==(lx>0)&&v<12)continue;const sg=k==='f'?1:-1;
  vehDebDetach(c,m,BUMPER_GEO,BUMPER_MAT,null,ca*sg*2,2.5,sa*sg*2,.08,'box');c.ch.remove(m);P['bump'+k]=null;c.partLost['bump'+k]=true}
 /* calota sai na batida de lado */
 const zone=Math.abs(lx)/hl>Math.abs(lz)/hw?null:(lz>0?'d':'l');
 if(zone&&near&&c.wheels&&c.wheels.length===4&&(c.dmg&&(c.dmg[zone]|0)>=2)&&Math.random()<.55){attachCarWheelMeshes(c);/* sai do instanciado: este carro passa a ter rodas próprias */const odd=zone==='d';const cand=c.wheels.filter((w,i)=>(i%2===1)===odd&&w.w.children.length&&!w.gone);
  if(cand.length){const w=cand[Math.random()*cand.length|0],hub=w.w.children[0];if(hub&&hub.geometry===hubGeo){const ns=odd?1:-1;vehDebDetach(c,hub,hubGeo,hubMat,null,-sa*ns*3.5,3,ca*ns*3.5,.04,'wheel');w.w.remove(hub);(c.hubGone=c.hubGone||[]).push(c.wheels.indexOf(w))}}}
 /* quina forte entorta a roda */
 if(v>=12&&Math.abs(lx)>hl*.45&&Math.abs(lz)>hw*.3&&c.wheels&&c.wheels.length===4){const k=(lx>0?0:2)+(lz>0?1:0),s=lz>0?1:-1;
  if(!c.bent||c.bent.k!==k){c.bent={k,a:-s*(.1+Math.random()*.06),cam:s*(.1+Math.random()*.06)};c.pull=s*(k<2?.04:.022)*(.85+Math.random()*.3);if(c===PL.car)try{crashSound(7,'crunch')}catch(e){}}}}
/* v5 r15 (José) · LIMPADOR DE PARA-BRISA: liga sozinho em todo carro andando na chuva (jogador incluso) e para quando sai dela
   (termina a varrida e deita). 2 braços finos pretos na base do para-brisa (t.ws, gravado no carParts/cab), no plano do vidro.
   Malhas com BUMPER_GEO/BUMPER_MAT (já usados no jogo → nenhum programa novo), criadas na 1ª vez que o carro precisa, só perto
   da câmera (≤ 70 m); refeitas se a malha do carro for refeita. Varredura: ~1,2 ciclo/s, ângulo 0 → ~1,35 rad. */
const WIPER_GEO=(()=>{const a=new THREE.BoxGeometry(.012,.014,1).translate(0,0,.5).toNonIndexed(),b=new THREE.BoxGeometry(.024,.011,.9).translate(-.007,-.002,.53).toNonIndexed(),m=new MB(),w=new THREE.Color(1,1,1);m.geo(a,new THREE.Matrix4(),w);m.geo(b,new THREE.Matrix4(),w);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(m.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(m.n,3));g.computeBoundingSphere();g.userData.cached=true;return g})();
const WIPER_CAP=256,WIPER_IM=new THREE.InstancedMesh(WIPER_GEO,wheelMat,WIPER_CAP); /* wheelMat instanciado = mesmo programa das rodas (CAR_WHEEL_IM) */
WIPER_IM.castShadow=false;WIPER_IM.receiveShadow=false;WIPER_IM.frustumCulled=false;WIPER_IM.count=0;WIPER_IM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(WIPER_IM);
const WIPM={a:new THREE.Matrix4(),b:new THREE.Matrix4(),q:new THREE.Quaternion(),e:new THREE.Euler(),p:new THREE.Vector3(),s:new THREE.Vector3()};
function wiperTick(dt){let n=0;const cam=camera.position,M=WIPM;
 if(dt>0)for(const c of vehicles){if(!c.g||!c.ch||!c.g.visible||!c.alive||!c.t.ws||c.t.boat||c.t.hover||isMoto(c)||c.type==='jetski'||c.dentParts==null)continue;
  if((c.x-cam.x)**2+(c.z-cam.z)**2>3600||n>=WIPER_CAP-1)continue;const ws=c.t.ws;
  let W=c.wip;if(!W)W=c.wip={ph:0,on:false,a:0,rt:0};
  if((W.rt-=dt)<=0){W.rt=.25;W.rain=!PL.inside&&rainAt(c.x,c.z)>.12}
  const want=W.rain&&Math.abs(c.fwd||0)>.6;
  if(want&&!W.on){W.on=true}
  if(W.on||W.a>0){const p0=W.ph;W.ph+=Math.min(dt,.1)*1.2;if(!want&&Math.floor(W.ph)>Math.floor(p0)){W.on=false;W.a=0;W.ph=0}else W.a=.5-.5*Math.cos(W.ph*6.2832)} /* saiu da chuva/parou: termina a varrida e deita */
  const phi=Math.atan2(-ws.dx,ws.dy),len=Math.min(.62,ws.w0*.92);c.ch.updateMatrixWorld();
  for(const [zp,amp] of [[-ws.w0,1.38],[-.02,1.25]]){
   M.e.set(0,0,phi);M.q.setFromEuler(M.e);M.a.compose(M.p.set(ws.bx,ws.by,zp),M.q,M.s.set(1,1,1));
   M.e.set(-W.a*amp,0,0);M.q.setFromEuler(M.e);M.b.compose(M.p.set(ws.off,0,0),M.q,M.s.set(1,1,len));M.a.multiply(M.b);M.a.premultiply(c.ch.matrixWorld);WIPER_IM.setMatrixAt(n++,M.a)}}
 WIPER_IM.count=n;if(n)WIPER_IM.instanceMatrix.needsUpdate=true}
/* malha refeita (LOD/streaming): peças perdidas continuam perdidas */
{const f0=buildCarMesh;buildCarMesh=function(c){const r=f0.apply(this,arguments);try{if(c.wheels){if(c.wheelGone!=null&&c.wheels[c.wheelGone]){c.wheels[c.wheelGone].w.visible=false;c.wheels[c.wheelGone].piv.visible=false;c.wheels[c.wheelGone].gone=true}if((c.hubGone||[]).length)attachCarWheelMeshes(c);for(const i of c.hubGone||[]){const w=c.wheels[i];if(w&&w.w.children[0]&&w.w.children[0].geometry===hubGeo)w.w.remove(w.w.children[0])}}}catch(e){}return r}}
{const f0=carDent;carDent=function(c,v,px,pz){const r=f0.apply(this,arguments);try{vehPartsHit(c,v,px,pz)}catch(e){console.warn('[vehParts]',e)}return r}}
{const f0=explode;explode=function(c){const r=f0.apply(this,arguments);try{if(c&&c.g&&c.wheels&&c.wheels.length===4&&!c.net&&!c.t.boat&&!c.t.hover&&!isMoto(c)&&Math.random()<.6&&Math.hypot(c.x-PL.x,c.z-PL.z)<160){attachCarWheelMeshes(c);
  const live=c.wheels.filter(w=>!w.gone&&w.w.visible);if(live.length){const w=live[Math.random()*live.length|0],i=c.wheels.indexOf(w),ca=Math.cos(c.a),sa=Math.sin(c.a),ns=i%2?1:-1,out=5+Math.random()*4;
   vehDebDetach(c,w.w,wheelGeo,wheelMat,w.w.children.filter(k=>k.geometry===hubGeo),-sa*ns*out+ca*(Math.random()-.5)*4,10+Math.random()*5,ca*ns*out+sa*(Math.random()-.5)*4,.17,'wheel');w.w.visible=false;w.piv.visible=false;w.gone=true;c.wheelGone=i}}}catch(e){console.warn('[vehParts]',e)}return r}}
function buildCarMesh(c){
 const t=c.t,L=t.L,W=t.W,st=STYLES[S.style];c.dentParts=null;
 const g=new THREE.Group(),ch=new THREE.Group();g.add(ch);
 // v104: a malha detalhada é guardada por tipo+cor+carga+estilo, então trocar de LOD perto do jogador não refaz a geometria
 const gk=carGeoKey(c);let G=CAR_GEO.get(gk);
 if(!G)G=carGeoBuild(c,gk);
 const holed=!t.boat&&!t.hover&&!isMoto(c)&&c.type!=='jetski';const shell=new THREE.Mesh(G.b,holed?carHoleMat(c,!!c.exploded):carBodyMat);shell.castShadow=shell.receiveShadow=true;ch.add(shell);c.dirtShell=(t.boat||t.hover||c.type==='jetski')?null:shell;
 if(G.a)ch.add(new THREE.Mesh(G.a,carBodyMat));let glassM=null;if(G.g){glassM=new THREE.Mesh(G.g,carGlassMat);glassM.renderOrder=1;glassM.receiveShadow=true;ch.add(glassM)}c.glassMesh=glassM;c.lampMesh=G.l?new THREE.Mesh(G.l,carLightMat):null;if(holed){c.dentParts={shell,lamp:c.lampMesh,glass:glassM};c.dmgGk=gk;c.dmgG=G;if(!G.pre){G.pre=true;carDmgPrecalc(gk,t,G)}if(c.dmg)c.dmgDirty=true}if(c.lampMesh)ch.add(c.lampMesh);c.rider=null;
 if(c.type==='taxi')ch.add(taxiSign(c));
 const nCh0=ch.children.length;addCarPlates(c,ch);
 if(c.dentParts&&ch.children.length>nCh0){const pm=ch.children[ch.children.length-1];if(pm&&pm.isMesh&&pm.geometry&&!pm.geometry.userData.cached){c.dentParts.plate=pm;c.dentParts.plateBase=pm.geometry.clone()}}
 if(c.polBoat){const r=new THREE.Mesh(new THREE.BoxGeometry(.3,.2,.5),S.style==='inverted'?new THREE.MeshStandardMaterial({color:0x4a1418,roughness:.6}):new THREE.MeshBasicMaterial({color:0xff2020})),b=new THREE.Mesh(new THREE.BoxGeometry(.3,.2,.5),S.style==='inverted'?new THREE.MeshStandardMaterial({color:0x14224a,roughness:.6}):new THREE.MeshBasicMaterial({color:0x2060ff}));r.position.set(-.2,(t.H||1.2)+.55,-.3);b.position.set(-.2,(t.H||1.2)+.55,.3);ch.add(r,b);c.ambL=[r,b]}
 if(c.ambulance){// ambulância: faixa e corações vermelhos (v1 r47; antes cruzes) colados na lataria (fita que segue a curva) e giroflex sobre o teto reto
  const m=new MB(),red=COL('#d81e2a'),H=t.H,S=t.sideZ||(()=>W/2),RY=t.roofY||(()=>H);
  const rib=(x0,x1,y0,y1,o)=>{const n=Math.max(2,Math.ceil((x1-x0)/.1));for(const zs of [-1,1]){const P=(x,y)=>[x,y,zs*(S(x,y)+o)];for(let k=0;k<n;k++){const xa=x0+(x1-x0)*k/n,xb=x0+(x1-x0)*(k+1)/n;m.qa(P(xa,y0),P(xb,y0),P(xb,y1),P(xa,y1),red,[(xa+xb)/2,(y0+y1)/2,0])}}};
  const cx=-L/2+.85,cy=H*.73,hw=H*.34;rib(-L/2+.15,L/2-.35,H*.445,H*.475,.008);for(const q of heartRuns(9))rib(cx+q[0]*hw,cx+q[1]*hw,cy+q[2]*hw,cy+q[3]*hw,.01); /* v1 r47 (José): coração no lugar da cruz vermelha */
  const rx=-L*.15,ry=RY(rx)+.005;for(const q of heartRuns(9))m.box(rx+q[2]*1.05,ry,q[0]*1.05,rx+q[3]*1.05,ry+.02,q[1]*1.05,red);ch.add(m.mesh(carBodyMat,false,false));
  const lx=L/2-1.55,ly=RY(lx)+.1,base=new MB();base.cbox(lx-.2,ly-.1,-W*.36,lx+.2,ly-.06,W*.36,COL('#222'),.02);ch.add(base.mesh(carBodyMat,false,false));
  const lr=new THREE.Mesh(new THREE.BoxGeometry(.3,.14,W*.3),S.style==='inverted'?new THREE.MeshStandardMaterial({color:0x4a1418,roughness:.6}):new THREE.MeshBasicMaterial({color:0xff2020})),lb=new THREE.Mesh(new THREE.BoxGeometry(.3,.14,W*.3),S.style==='inverted'?new THREE.MeshStandardMaterial({color:0x14224a,roughness:.6}):new THREE.MeshBasicMaterial({color:0x2060ff}));lr.position.set(lx,ly,-W*.19);lb.position.set(lx,ly,W*.19);ch.add(lr,lb);c.ambL=[lr,lb]}
 if(c.type==='bus'){
  // +X e a frente do veiculo; plano voltado para fora do para-brisa.
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.66,.225),
   S.style==='inverted'?new THREE.MeshLambertMaterial({map:busDestinationTexture(c.busDestination||'CENTRO'),color:0x9a9aa2,side:THREE.DoubleSide,depthTest:true,polygonOffset:true,polygonOffsetFactor:-2}):new THREE.MeshBasicMaterial({map:busDestinationTexture(c.busDestination||'CENTRO'),side:THREE.DoubleSide,depthTest:true,polygonOffset:true,polygonOffsetFactor:-2}));
  sign.rotation.y=Math.PI/2;
  sign.position.set(L/2+.057,2.925,0);
  ch.add(sign);
 }

 if(c.type==='super'&&c.special){
  // Apenas o DeLorean secreto tem contornos ciano/rosa e esfera temporal.
  buildTimeContours(c,shell,ch);
  // Esfera branca à frente do capô, visível a partir de 112 km/h.
  const orb=new THREE.Group();orb.position.set(L/2+1.1,1.06,0);
  const core=new THREE.Mesh(new THREE.SphereGeometry(.38,14,10),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.99,depthWrite:false}));
  orb.add(core);
  const aura=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xf1faff,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));
  aura.scale.set(3.2,3.2,1);orb.add(aura);orb.visible=false;ch.add(orb);c.timeBall=orb;
  c.timeWheels=true;
 }
 c.wheels=[];c.hasWheelMeshes=!!c.timeWheels;const r=t.wr;
 for(let k=0;k<(t.boat||t.hover?0:4);k++){const front=k<2,x=front?t.wb:-t.wb,z=(k%2?1:-1)*(t.vtw!==undefined?t.vtw:t.tw);const piv=new THREE.Group();piv.position.set(x,r,z);
  const w=c.hasWheelMeshes?new THREE.Mesh(wheelGeo,wheelMat):new THREE.Object3D();w.scale.set(r,r,1);if(c.hasWheelMeshes){w.castShadow=true;w.add(new THREE.Mesh(hubGeo,hubMat))}piv.add(w);g.add(piv);c.wheels.push({piv,w,front})}
 if(c.timeWheels&&c.timeGlow){// v77: rodas acesas em amarelo (como no filme) junto com as faixas
  const rg=new THREE.RingGeometry(.5,.9,28),dg=new THREE.CircleGeometry(.5,20);
  for(const wh of c.wheels)for(const sd of [1,-1]){for(const [geo,col,gain] of [[rg,0xffe066,.95],[dg,0xfff2b0,.32]]){const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));m.position.z=sd*.176;m.visible=false;m.userData.energyGain=gain;wh.w.add(m);c.timeGlow.push(m)}}
 }
 if(c.neon)carNeonMesh(c,g);
 if(st.synth&&c.hasGlow&&!c.neon){const ug=new THREE.Mesh(new THREE.PlaneGeometry(L+2.4,W+2.4),new THREE.MeshBasicMaterial({map:glowTex,color:c.glow,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.6}));
  ug.rotation.x=-Math.PI/2;ug.position.y=.06;ug.renderOrder=3;g.add(ug)}
 if(st.night&&!st.noLamps){const beam=new THREE.Mesh(new THREE.PlaneGeometry(10,5),new THREE.MeshBasicMaterial({map:glowTex,color:0xfff0c0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.2}));
  beam.rotation.x=-Math.PI/2;beam.position.set(L/2+4.6,.07,0);beam.renderOrder=3;beam.visible=false;g.add(beam);c.headBeam=beam}
 if(c.police){const mk=(z0,z1,col)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.18,.07,z1-z0),S.style==='inverted'?new THREE.MeshStandardMaterial({color:col,roughness:.6}):new THREE.MeshBasicMaterial({color:col}));m.position.set(-.05,1.47,(z0+z1)/2);ch.add(m);return m};
  c.lb=[mk(-.36,-.02,0x5a1010),mk(.02,.36,0x10205a)];const gl=new THREE.Mesh(new THREE.PlaneGeometry(10,10),new THREE.MeshBasicMaterial({map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.45}));
  gl.rotation.x=-Math.PI/2;gl.position.y=.08;gl.renderOrder=3;gl.visible=false;g.add(gl);c.lbGlow=gl}
 if(c.exploded)g.traverse(o=>{if(!o.isMesh)return;if(o.material===carGlassMat){o.visible=false;return} /* v5 r26: vidro estoura na explosão */if(o.material===carBodyMat)o.material=burntMat;else if(o.material&&o.material.userData.carBody)return;else if(o.material===carLightMat||(o.material&&o.material.blending===THREE.AdditiveBlending))o.visible=false});
 c.g=g;c.ch=ch;scene.add(g);syncCar(c,0);if(!c.exploded&&(c.grime||0)>=.04&&typeof dirtApply==='function')dirtApply(c)} /* v4 r28: malha remontada (LOD/tuning) volta suja */
function dropCarMesh(c){if(!c.g)return;c.timeGlow=null;c.timeBall=null;c.lb=null;c.lbGlow=null;c.hasWheelMeshes=false;scene.remove(c.g);c.g.traverse(o=>{if(o.userData.taxiSign)return;if(o.geometry&&!o.isSprite&&o.geometry!==wheelGeo&&o.geometry!==hubGeo&&!o.geometry.userData.cached)o.geometry.dispose();if(o.material&&o.material!==carBodyMat&&o.material!==carLightMat&&o.material!==wheelMat&&o.material!==hubMat&&o.material!==burntMat&&!o.material.userData.carBody&&!o.material.userData.cached)o.material.dispose()});c.g=null;c.ch=null;c.taxiSign=null;c.wheels=null;c.lampMesh=null;c.headBeam=null;c.wreckFade=null}
const CLOSE_CAR_DETAILS=new Set();let closeCarDetailT=0;
function updateCloseCarDetails(dt){
 closeCarDetailT-=dt;if(closeCarDetailT>0)return;closeCarDetailT=.25;
 const p=PL.car||PL,limit=MOB_LITE?7:14,candidates=[];
 const previousMotos=new Set([...CLOSE_CAR_DETAILS].filter(c=>isMoto(c)));
 for(const c of vehicles){if(c===PL.car||!c.alive||c.t.boat||isMoto(c))continue;const d2=(c.x-p.x)**2+(c.z-p.z)**2;if(d2<(CLOSE_CAR_DETAILS.has(c)?74*74:62*62))candidates.push({c,d2})}
 candidates.sort((a,b)=>a.d2-b.d2);CLOSE_CAR_DETAILS.clear();for(const e of candidates.slice(0,limit))CLOSE_CAR_DETAILS.add(e.c);
 // Motos antes eram excluídas do LOD detalhado e a placa com texto nunca aparecia
 // no tráfego. Selecionar poucas motos próximas, mantendo o orçamento dos carros.
 const bikes=[];for(const c of vehicles){if(!c.alive||!isMoto(c)||c===PL.car)continue;const d2=(c.x-p.x)**2+(c.z-p.z)**2;
  if(d2<(previousMotos.has(c)?64*64:54*54))bikes.push({c,d2})}
 bikes.sort((a,b)=>a.d2-b.d2);
 for(const e of bikes.slice(0,MOB_LITE?2:4))CLOSE_CAR_DETAILS.add(e.c);
}
function ensureDetail(c){const foc=BENCH.running&&BENCH.focus?BENCH.focus:(TVM.on?TVM.foc:(PL.car||PL)),d2=(c.x-foc.x)**2+(c.z-foc.z)**2,actNear=d2<(c.g?135*135:118*118);const want=(c.net&&d2<140*140)||c.bench||c.display||c.tempPark||c.parkFade||c.wreckFade||c.clubVisit||(TVM.on&&(EVT.cars.includes(c)||d2<140*140))||CLOSE_CAR_DETAILS.has(c)||(c.ambulance&&d2<160*160)||c.t.boat||c===PL.car||((!c.alive||c.chase||c.police||c.crim)&&(actNear||(c.burn||0)>0||c.onFire))||(c===PL.lastCar&&d2<80*80);if(want&&!c.g)buildCarMesh(c);else if(!want&&c.g)dropCarMesh(c)}
/* v4 r50 · no máximo 2 carros ganham malha detalhada por quadro no laço do update (antes vários carros entrando no raio
   de detalhe no mesmo quadro somavam 40–60 ms: carGeoBuild 2–19 ms cada na 1ª vez de tipo+cor); o resto espera o quadro
   seguinte no LOD. Carro do jogador, polícia/perseguição, rede, vitrine/bench, estacionando e o último carro: sempre na hora. */
const CARB={n:0,max:2};
function ensureDetailB(c){if(!c.g&&CARB.n>=CARB.max&&!(c===PL.car||c===PL.lastCar||c.bench||c.display||c.net||c.parkFade||c.tempPark||c.police||c.chase||c.crim||c.clubVisit))return;
 const had=!!c.g;ensureDetail(c);if(!had&&c.g)CARB.n++}
const PARKVIS={t:8};
/* v1 r44 (José): materiais do sumiço do carro (estacionando = parkFade, carcaça = wreckFade). Material compartilhado é CLONADO antes de
   mexer na opacidade. Antes só lataria/luz/roda/queimado eram clonados: o vidro (carGlassMat, userData.cached) e outros compartilhados
   (trincas, para-choque solto) eram usados direto, a opacidade ia a 0 e TODOS os carros ficavam sem vidro até recarregar
   (aparecia na troca de personagem, quando o carro do outro estaciona e some). Opacidade final = base do material × alpha. */
function carFadeMats(c,F){attachCarWheelMeshes(c);const clones=new Map();c.g.traverse(o=>{if(!o.material)return;const clone=m=>{if(!clones.has(m)){const shared=[carBodyMat,carLightMat,wheelMat,hubMat,burntMat,carGlassMat].includes(m)||!!m.userData.carBody||!!m.userData.cached,n=shared?m.clone():m;if(shared){n.userData.fadeTemp=true;n.userData.cached=false}n.onBeforeCompile=m.onBeforeCompile;if(m.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey)n.customProgramCacheKey=m.customProgramCacheKey;n.userData.fadeOp=m.transparent?m.opacity:1;n.transparent=true;n.depthWrite=false;clones.set(m,n);F.mats.push(n)}return clones.get(m)};o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material)})}
function carFadeSet(F,alpha){for(const m of F.mats)m.opacity=alpha*(m.userData.fadeOp??1)}
function carFadeDispose(F){for(const m of F.mats)if(m.userData.fadeTemp)m.dispose()}
function parkFadeStep(c,dt){if(!c.g)buildCarMesh(c);if(!c.g)return;if(!c.parkFade){c.parkFade={t:0,mats:[]};carFadeMats(c,c.parkFade)}
 c.parkFade.t+=dt;const alpha=Math.max(0,1-c.parkFade.t/1.1);carFadeSet(c.parkFade,alpha);if(!alpha){removeVehicle(c);carFadeDispose(c.parkFade)}
}
function clubDriveTick(dt){
 const drive=city.casino?.clubDrive;if(!drive||!running||PL.inside||S.style==='inverted')return;
 let c=vehicles.find(v=>v.clubVisit);
 if(c){const t=c.clubVisit;
  if(c===PL.car||!c.alive){c.clubVisit=null;c.keep=false;if(c.mode==='clubVisit'){c.mode='phys';c.ai=null;c.sleep=false;}drive.next=simT+90;return;}
  if(t.wait>0){t.wait-=dt;c.vx=c.vz=c.fwd=0;return;}
  const q=t.points[t.i],dx=q[0]-c.x,dz=q[1]-c.z,dist=Math.hypot(dx,dz);
  if(dist<.35){t.i++;if(t.i===2&&!t.stopped){t.stopped=true;t.wait=10;}
   if(t.i>=t.points.length){c.mode='rail';c.rail=t.exit;c.ai=null;c.keep=false;c.clubVisit=null;railPose(c);drive.next=simT+80+R2()*80;}return;}
  const ux=dx/dist,uz=dz/dist,sp=Math.min(4,dist*2),step=Math.min(dist,sp*dt);
  const blocked=vehicles.some(v=>v!==c&&v.alive&&Math.hypot(v.x-(c.x+ux*3),v.z-(c.z+uz*3))<3)||(!PL.car&&Math.hypot(PL.x-(c.x+ux*3),PL.z-(c.z+uz*3))<1.5);
  if(blocked){c.vx=c.vz=c.fwd=0;return;}
  c.x+=ux*step;c.z+=uz*step;c.a+=clamp(Math.atan2(Math.sin(Math.atan2(uz,ux)-c.a),Math.cos(Math.atan2(uz,ux)-c.a)),-dt*2,dt*2);c.gy=0;c.sleep=false;c.vx=ux*sp;c.vz=uz*sp;c.fwd=sp;return;
 }
 if(simT<drive.next)return;drive.next=simT+5;
 const entry=drive.entry,exit=drive.exit;
 // Find a real lane beside the exit, so departure resumes on the traffic network.
 let best=null,bd=12;for(let d=0;d<4;d++){const kx=Math.round(exit[0]/P)-(d===2?0:d===0?1:0),kz=Math.round(exit[1]/P)-(d===3?0:d===1?1:0);
  if(!segExists(d===2?kx-1:kx,d===3?kz-1:kz,d%2))continue;
  for(let li=0;li<2;li++){const off=laneOff(kx,kz,d,li),[vx,vz]=D[d],u=clamp((exit[0]-kx*P)*vx+(exit[1]-kz*P)*vz,RW/2+2,SEG_END-2),x=kx*P+vx*u-vz*off,z=kz*P+vz*u+vx*off,dd=Math.hypot(x-exit[0],z-exit[1]);if(dd<bd){bd=dd;best={x,z,r:{kx,kz,d,li,s:u,nd:chooseNext(kx+vx,kz+vz,d),turn:null,v:3}};}}
 }
 if(!best)return;
 c=vehicles.find(v=>v.alive&&v.mode==='rail'&&!v.rail.turn&&!v.police&&!v.crim&&!v.t.boat&&v!==PL.car&&v.t.L<5.5&&Math.hypot(v.x-entry[0],v.z-entry[1])<5);
 if(!c)return;c.mode='clubVisit';c.rail=null;c.keep=true;c.sleep=false;c.ai=null;c.clubVisit={i:0,wait:0,points:[entry,drive.stop,exit,[best.x,best.z]],exit:best.r};drive.next=Infinity;
}
function parkingVisitorTick(dt){
 for(const c of listSnap(PARKV_SNAP,vehicles))if(c.tempPark&&c.alive&&c!==PL.car){const tp=c.tempPark;
  if(tp.phase==='arrive'){const dx=tp.slot.x-c.x,dz=tp.slot.z-c.z,dist=Math.hypot(dx,dz);if(dist<.28){c.x=tp.slot.x;c.z=tp.slot.z;c.a=tp.slot.a;c.vx=c.vz=c.fwd=c.w=0;c.sleep=true;tp.phase='parked';tp.leaveAt=simT+60}else{const sp=Math.min(7,Math.max(2.6,dist*2.4)),ux=dx/(dist||1),uz=dz/(dist||1);const step=Math.min(dist,sp*dt);c.x+=ux*step;c.z+=uz*step;c.a=Math.atan2(uz,ux);c.vx=ux*sp;c.vz=uz*sp;c.fwd=sp}}
  else if(tp.phase==='parked'){c.sleep=true;c.a=tp.slot.a;if(simT>=tp.leaveAt){tp.phase='fade';c.sleep=false}}
  else if(tp.phase==='fade'){parkFadeStep(c,dt);if(!vehicles.includes(c))tp.lot.nextVisit=simT+60+R2()*60}
 }
 if(!running||PL.inside||TIMEJUMP.busy||S.style==='inverted'||city.haze)return;
 PARKVIS.t-=dt;if(PARKVIS.t>0)return;PARKVIS.t=5+R2()*5;
 const active=vehicles.filter(v=>v.tempPark&&v.alive).length,cap=MOB_LITE?1:3;if(active>=cap)return;const p=PL.car||PL;
 const lots=(city.parkingLots||[]).filter(l=>l&&l.access&&l.slots&&l.slots.length&&Math.hypot((l.x0+l.x1)/2-p.x,(l.z0+l.z1)/2-p.z)<220);
 if(!lots.length)return;
 // Cada estacionamento tem seu relógio. Primeiro visitante só após >= 60s;
 // fica 60s na vaga e depois aguarda >=60s (até 120s) pelo seguinte.
 for(const l of lots)if(!Number.isFinite(l.nextVisit)){
  if(l.nextVisit===Infinity)continue; l.nextVisit=simT+60+R2()*60
 }
 const ready=lots.filter(l=>l.nextVisit<=simT&&!vehicles.some(v=>v.tempPark?.lot===l&&v.alive));
 if(!ready.length)return;
 const lot=ready[Math.floor(R2()*ready.length)];
 const slots=lot.slots.filter(q=>!vehicles.some(v=>v.alive&&((v.tempPark?.slot===q)||((v.sleep||v.spotId)&&Math.hypot(v.x-q.x,v.z-q.z)<1.1))));
 if(!slots.length){lot.nextVisit=simT+30+R2()*30;return}
 const slot=slots[Math.floor(R2()*slots.length)],type=pick(['sedan','hatch','wagon','suv','mini','pickup','roadster','coupe','suv7','hothatch']);
 const v=makeVehicle(type,lot.access.x,lot.access.z,lot.access.a);v.mode='parking';v.rail=null;v.keep=true;v.hand=true;v.sleep=false;v.lightsOff=true;
 v.tempPark={lot,slot,phase:'arrive'};lot.nextVisit=Infinity;ensureDetail(v);if(v.g)syncCar(v,0)
}
function makeVehicle(type,x,z,a,color){const t=VT[type];const st=STYLES[S.style];
 if(type==='super')color='#92969d';
 /* v1 r188 (José): scooter de entregador de pizza é comum — vermelha com baú amarelo e piloto de vermelho/amarelo */
 const pizza=type==='scooter'&&!color&&R2()<.6;if(pizza)color='#d8282a';
 if(!color)color=type==='taxi'?(st.synth?'#ffd21f':'#f2c21a'):type==='bus'?pick2(st.synth?['#ff4fa3','#33e6e6','#b388ff','#e8e8f0']:['#d9472b','#2a6ad6','#f2c21a','#e8e6e0']):pick2(st.carCols);
 const c={id:++vid,type,t,x,z,a,vx:0,vz:0,w:0,m:t.m,I:t.I,steer:0,steerT:0,thr:0,hand:false,fwd:0,hp:100,alive:true,ai:null,rail:null,mode:'phys',sleep:false,sleepT:0,
  ws:[0,0,0,0],wp:[[0,0],[0,0],[0,0],[0,0]],skid:[null,null,null,null],ax:0,az:0,roll:0,pitch:0,gy:0,spin:0,delta:0,g:null,
  color,icol:COL(color),cargo:pizza?'#f2c21a':type==='truck'?pick2(['#e8e6e0','#d0d4d8','#c9b48a','#8a9aa6']):'#ffffff',glow:COL(st.neon?pick2(st.neon):'#ffffff'),vmax:(type==='bus'?7:9)+R2()*5,hasGlow:R2()<.1,boom:R2()<.07,plate:randomPlate()};
 if(pizza){c.pizza=true;c.rpal=PIZZA_PAL()}
 if(type==='bus')c.busDestination=BUS_DESTINATIONS[Math.floor(R2()*BUS_DESTINATIONS.length)];
 if(type==='taxi')c.taxiFreeLit=R2()<.60; // letreiros acesos/apagados sorteados no trânsito
 if(type==='truck')c.icol=COL(color).lerp(COL(c.cargo),.5);
 if(type==='police'){c.police=true;c.icol=COL('#ffffff');c.hasGlow=false;c.boom=false;c.vmax=11+R2()*3}
 /* v4 r35: carro que nasce na roça já vem com barro (20–100%); Math.random = seed intacta; garagem/save/conversível sobrescrevem c.grime depois */
 if(!t.boat&&!t.hover&&type!=='jetski'&&type!=='heli'&&isRural(x,z)){c.grime=.2+.8*Math.random();try{dirtApply(c)}catch(e){}}
 c.gy=groundY(x,z);vehicles.push(c);return c}
