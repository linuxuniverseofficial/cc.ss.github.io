'use strict';
/* Coastal Chaos · js/63-motor-som.js — SOM DO MOTOR POR CAMADAS DE GIRO (v1 r8).
   Antes (r41–v1 r7): 3 osciladores contínuos (onda periódica) → um "ZUOOOM" liso que só mudava de tom.
   Agora: cada tipo de motor é SIMULADO explosão por explosão (cilindros, ordem de ignição, bancadas em V, tempo 2/4),
   com variação de explosão para explosão (o "lope"), estouro de gás (ruído), tubo de escape (filtro pente),
   câmara/silencioso (passa-baixas), ronco de admissão, batida de diesel e tuchos. O resultado é gravado em
   laços curtos (5 giros × com carga/sem carga) — o mesmo método de jogo de corrida com amostras gravadas —
   e no jogo as camadas tocam juntas, afinadas pelo giro real (playbackRate) e misturadas por giro e acelerador.
   Extras em tempo real: corte de giro (limitador), turbo (assobio + sopro + alívio ao tirar o pé),
   estalos no escape ao desacelerar (esportivos/moto) e um EQ de "escapamento" diferente por carro (id).
   Nada aqui depende de arquivo de áudio externo: 100% procedural, sem licença a registrar.
   Funções: motorKind(c), motorPrep(kind), motorVoice(ctx,dest), motorSetKind(V,kind,t), motorApply(V,s,t,dt). */
const MOTOR={SR:22050,data:{},bufs:new Map(),order:[],busy:false};
/* Perfis. cyl/st = cilindros e tempos; ang = ângulo de cada ignição no ciclo (graus; vazio = igual);
   bank/bd = bancada de cada cilindro e atraso do tubo da bancada 1 (ms: em V8 plano cruzado é o que dá o "burble");
   idle/red = marcha lenta e corte (rpm); pw = duração do pulso em graus de virabrequim; jit = irregularidade na lenta;
   nOn/nOff = estouro de gás com/sem carga; pipe/fb/damp = tubo do escape (ms, realimentação, brilho);
   cham/chG = ressonância da câmara (Hz, dB); lpOn/lpOff = silencioso (Hz); ind/indF = ronco da admissão;
   clat/clatF = batida (diesel)/tuchos; offA = força das explosões sem acelerar; pops = estalos ao aliviar;
   turbo = assobio; gur = borbulho (água); g = volume. */
const MOTOR_K={
 car:   {n:'4 cil. em linha',cyl:4,st:4,idle:800,red:6300,pw:34,jit:.08,nOn:.3,nOff:.12,pipe:5.5,fb:.32,damp:.5,cham:170,chG:3,lpOn:1800,lpOff:760,ind:.3,indF:750,clat:.06,clatF:3400,offA:.35,pops:0,g:1.2},
 small: {n:'3 cil. em linha',cyl:3,st:4,idle:900,red:6600,pw:32,jit:.12,nOn:.3,nOff:.12,pipe:4.8,fb:.3,damp:.55,cham:200,chG:3,lpOn:2100,lpOff:860,ind:.32,indF:850,clat:.07,clatF:3600,offA:.35,pops:0,g:1.42},
 hot:   {n:'4 cil. turbo',cyl:4,st:4,idle:900,red:7200,pw:28,jit:.14,nOn:.5,nOff:.18,pipe:6.5,fb:.55,damp:.55,cham:140,chG:7,lpOn:2800,lpOff:950,ind:.35,indF:900,clat:.04,clatF:3600,offA:.3,pops:.35,turbo:1,g:1.17},
 six:   {n:'6 cil. boxer',cyl:6,st:4,bank:[0,1,0,1,0,1],bd:.6,idle:900,red:7800,pw:26,jit:.1,nOn:.45,nOff:.16,pipe:5.5,fb:.5,damp:.55,cham:180,chG:6,lpOn:3200,lpOff:1100,ind:.4,indF:1100,clat:.03,clatF:3800,offA:.3,pops:.3,g:1.27},
 muscle:{n:'V8',cyl:8,st:4,bank:[0,1,0,0,1,0,1,1],bd:1.6,idle:700,red:5800,pw:38,jit:.3,nOn:.5,nOff:.24,pipe:10,fb:.5,damp:.45,cham:85,chG:8,lpOn:1500,lpOff:600,ind:.3,indF:500,clat:.03,clatF:3200,offA:.42,pops:.45,g:1.11},
 super: {n:'V12',cyl:12,st:4,bank:[0,1,0,1,0,1,0,1,0,1,0,1],bd:.3,idle:1000,red:8800,pw:22,jit:.06,nOn:.4,nOff:.15,pipe:4.5,fb:.5,damp:.6,cham:260,chG:6,lpOn:4500,lpOff:1500,ind:.5,indF:1500,clat:.02,clatF:4200,offA:.28,pops:.3,g:0.93},
 v6:    {n:'V6',cyl:6,st:4,bank:[0,1,0,1,0,1],bd:.25,idle:700,red:5800,pw:34,jit:.07,nOn:.28,nOff:.12,pipe:6.5,fb:.34,damp:.5,cham:140,chG:3,lpOn:1500,lpOff:680,ind:.25,indF:650,clat:.05,clatF:3200,offA:.35,pops:0,g:.94},
 van4:  {n:'4 cil. de utilitário',cyl:4,st:4,idle:800,red:5200,pw:36,jit:.07,nOn:.22,nOff:.1,pipe:6,fb:.28,damp:.5,cham:180,chG:2,lpOn:1450,lpOff:700,ind:.32,indF:760,clat:.08,clatF:3300,offA:.35,pops:0,g:1.1},
 tdiesel:{n:'4 cil. turbodiesel',cyl:4,st:4,idle:750,red:4200,pw:38,jit:.06,nOn:.38,nOff:.14,pipe:6.5,fb:.3,damp:.45,cham:150,chG:3,lpOn:1350,lpOff:660,ind:.42,indF:820,clat:.42,clatF:2800,offA:.3,pops:0,turbo:.5,g:1.25},
 truck: {n:'diesel 6 cil.',cyl:6,st:4,idle:600,red:2500,pw:40,jit:.08,nOn:.55,nOff:.2,pipe:14,fb:.4,damp:.4,cham:70,chG:6,lpOn:1200,lpOff:650,ind:.45,indF:700,clat:.55,clatF:2600,offA:.3,pops:0,turbo:.6,g:1.23},
 moto:  {n:'2 cil. paralelo 270°',cyl:2,st:4,ang:[0,270],idle:1200,red:10500,pw:34,jit:.2,nOn:.55,nOff:.26,pipe:3.8,fb:.45,damp:.65,cham:260,chG:6,lpOn:3800,lpOff:1500,ind:.45,indF:1400,clat:.07,clatF:4200,offA:.45,pops:.5,br:1.6,g:1.6},
 boat:  {n:'V8 de popa',cyl:8,st:4,bank:[0,1,0,0,1,0,1,1],bd:1.4,idle:650,red:5000,pw:40,jit:.22,nOn:.5,nOff:.22,pipe:12,fb:.55,damp:.4,cham:70,chG:9,lpOn:900,lpOff:450,ind:.2,indF:400,clat:.02,clatF:3000,offA:.5,pops:0,gur:.5,g:1.14},
 jet:   {n:'2 tempos',cyl:2,st:2,idle:1600,red:7800,pw:50,jit:.2,nOn:.7,nOff:.3,pipe:9,fb:.55,damp:.5,cham:220,chG:6,lpOn:2400,lpOff:900,ind:.3,indF:1200,clat:0,clatF:3000,offA:.5,pops:0,gur:.3,g:1.2},
 hover: {n:'turbina',cyl:9,st:2,idle:1500,red:4200,pw:90,jit:.05,nOn:1.2,nOff:.9,pipe:3,fb:.3,damp:.6,cham:600,chG:4,lpOn:3500,lpOff:2000,ind:.6,indF:2200,clat:0,clatF:3000,offA:.7,pops:0,turbo:.8,g:0.85}};
const MOTOR_OF={sedan:'car',taxi:'car',wagon:'car',coupe:'car',hatch:'small',mini:'small',bubble:'small',hothatch:'hot',roadster:'hot',
 sports:'six',conv:'six',longnose:'six',muscle:'muscle',police:'muscle',super:'super',regent:'v6',suv:'v6',suv7:'v6',crossover:'car',van:'van4',
 pickup:'tdiesel',offroad:'tdiesel',truck:'truck',bus:'truck',moto:'moto',scooter:'moto',chopper:'moto',racer:'moto',boat:'boat',jetski:'jet',vortex:'hover'};
const MOTOR_LAYERS=5;
function motorKind(c){return MOTOR_OF[c&&c.type]||'car'}
function motorLayerRpm(K,i){return K.idle*Math.pow(K.red/K.idle,i/(MOTOR_LAYERS-1))}
function motorRng(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* biquad (RBJ) num Float32Array, in place */
function motorBQ(x,type,f,Q,SR,dB){const w=2*Math.PI*Math.min(f,SR*.45)/SR,cs=Math.cos(w),sn=Math.sin(w),al=sn/(2*Q);let b0,b1,b2,a0,a1,a2;
 if(type==='lp'){b0=(1-cs)/2;b1=1-cs;b2=b0;a0=1+al;a1=-2*cs;a2=1-al}
 else if(type==='hp'){b0=(1+cs)/2;b1=-(1+cs);b2=b0;a0=1+al;a1=-2*cs;a2=1-al}
 else if(type==='bp'){b0=al;b1=0;b2=-al;a0=1+al;a1=-2*cs;a2=1-al}
 else{const A=Math.pow(10,dB/40);b0=1+al*A;b1=-2*cs;b2=1-al*A;a0=1+al/A;a1=-2*cs;a2=1-al/A}
 b0/=a0;b1/=a0;b2/=a0;a1/=a0;a2/=a0;return{b0,b1,b2,a1,a2,x1:0,x2:0,y1:0,y2:0}}
function motorBQrun(F,x){let{b0,b1,b2,a1,a2,x1,x2,y1,y2}=F;for(let i=0;i<x.length;i++){const v=x[i],y=b0*v+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=v;y2=y1;y1=y;x[i]=y}F.x1=x1;F.x2=x2;F.y1=y1;F.y2=y2}
/* Grava UMA camada: giro rpm, com carga (on) ou sem. Laço de nº inteiro de ciclos (emenda sem clique).
   O sinal de entrada é periódico; os filtros rodam 2 voltas e só a 2ª é guardada (estado estável = laço perfeito). */
function motorRender(kind,rpm,on,seed){const K=MOTOR_K[kind],SR=MOTOR.SR,rnd=motorRng(seed),gs=()=>{let s=0;for(let i=0;i<4;i++)s+=rnd();return(s-2)*1.73};
 const cyc=K.st===2?360:720,cycSec=cyc/(rpm*6),rn=Math.max(0,Math.min(1,(rpm-K.idle)/(K.red-K.idle))),len=rpm<K.idle*1.3?1.5:1.05;
 const N=Math.max(2,Math.round(len/cycSec)),L=Math.round(N*cycSec*SR),cs=L/N,degS=cs/cyc;
 const x=new Float32Array(L),m=new Float32Array(L),q=new Float32Array(L);
 const d1=Math.max(3,Math.min(SR*.008,K.pw*degS/3)),d2=d1*3,pl=Math.min(L,Math.ceil(d2*7)),dn=d1*2;
 const camp=[];{const r2=motorRng(kind.length*977+K.cyl*31);for(let i=0;i<K.cyl;i++)camp.push(1+(r2()*2-1)*.12)}
 const J=(K.jit*(1-rn)+K.jit*.35*rn)*(on?1:1.3),nA=(on?K.nOn:K.nOff)*.65,amp0=on?1:K.offA;
 for(let k=0;k<N;k++){const cycF=1+.05*gs();
  for(let c=0;c<K.cyl;c++){const ang=K.ang?K.ang[c]:c*cyc/K.cyl,bd=K.bank&&K.bank[c]?K.bd*SR/1000:0;
   const t0=Math.floor(k*cs+ang*degS+bd+(rnd()*2-1)*cs*.004)+L;const a=amp0*camp[c]*cycF*Math.max(.15,1+J*gs()),na=nA*a;
   {const k1=Math.exp(-1/d1),k2=Math.exp(-1/d2),kn=Math.exp(-1/dn),r12=d1/d2,ar=1/(d1*.6+1);let e1=1,e2=1,en=1;
    for(let j=0;j<pl;j++){const ix=(t0+j)%L;x[ix]+=a*Math.min(1,j*ar)*(e1-r12*e2)+na*(rnd()*2-1)*en;if(on)q[ix]+=a*e2;e1*=k1;e2*=k2;en*=kn}}
   /* batida do bloco (diesel) e tucho/válvula: sai pelo motor, não pelo escape */
   const ck=Math.min(L,Math.round(SR*.009)),cl=K.clat*a*(on?1:.6);if(cl>0){const kc=Math.exp(-1/(SR*.0012));let e=cl;for(let j=0;j<ck;j++){m[(t0+j)%L]+=e*(rnd()*2-1);e*=kc}}
   {const tk=Math.round(t0+cs*.37)%L,kt=Math.exp(-1/(SR*.0004));let e=.035;for(let j=0;j<Math.round(SR*.003);j++){m[(tk+j)%L]+=e*(rnd()*2-1);e*=kt}}}}
 for(let i=0;i<L;i++)q[i]*=(rnd()*2-1);
 /* cadeia: tubo (pente com passa-baixa na volta) → câmara (pico) → silencioso (2× passa-baixa) ; + admissão (passa-banda) + bloco */
 const D=Math.max(2,Math.round(K.pipe*SR/1000)),ring=new Float32Array(D);let rp=0,lpS=0;
 const fc=on?K.lpOn*(.8+.45*rn):K.lpOff*(.9+.3*rn),F1=motorBQ(0,'pk',K.cham*(1+.25*rn),1.4,SR,K.chG),F2=motorBQ(0,'lp',fc,.707,SR),F3=motorBQ(0,'lp',fc*1.15,.6,SR);
 /* v1 r10: corte final em ~4,5 kHz (antes ia até 11 kHz: no playbackRate do jogo virava chiado/serrilhado = som estridente) */
 const FA=motorBQ(0,'lp',Math.min(7000,(4200+800*rn)*(K.br||1)),.6,SR),FB=motorBQ(0,'lp',Math.min(8000,5200*(K.br||1)),.7,SR),FI=motorBQ(0,'bp',K.indF*(.8+.6*rn),1.5,SR),FM=motorBQ(0,'bp',K.clatF,1.2,SR),FH=motorBQ(0,'hp',22,.7,SR);
 const out=new Float32Array(L),tmp=new Float32Array(L),ti=new Float32Array(L),tm=new Float32Array(L);
 for(let pass=0;pass<2;pass++){
  for(let i=0;i<L;i++){const yd=ring[rp];lpS+=K.damp*(yd-lpS);const y=x[i]+K.fb*lpS;ring[rp]=y;rp=(rp+1)%D;tmp[i]=y}
  motorBQrun(F1,tmp);motorBQrun(F2,tmp);motorBQrun(F3,tmp);ti.set(q);motorBQrun(FI,ti);tm.set(m);motorBQrun(FM,tm);
  for(let i=0;i<L;i++)out[i]=tmp[i]+ti[i]*K.ind*(on?1.3:.35)+tm[i]*.7;motorBQrun(FH,out);motorBQrun(FA,out);motorBQrun(FB,out)}
 if(K.gur){const ph=[rnd()*6.28,rnd()*6.28,rnd()*6.28];for(let i=0;i<L;i++){const u=i/L*6.2832;out[i]*=1+K.gur*.45*(Math.sin(u*3+ph[0])*.5+Math.sin(u*7+ph[1])*.3+Math.sin(u*13+ph[2])*.2)}}
 let s=0,pk=0;for(let i=0;i<L;i++){s+=out[i]*out[i];pk=Math.max(pk,Math.abs(out[i]))}const g=Math.min(.2/Math.sqrt(s/L+1e-12),.95/(pk+1e-9));for(let i=0;i<L;i++)out[i]*=g;
 return out}
/* estalo no escape (desaceleração): 2–4 tiros curtos pelo tubo, pouco abafados */
function motorRenderPop(kind,seed){const K=MOTOR_K[kind],SR=MOTOR.SR,rnd=motorRng(seed),L=Math.round(SR*.32),x=new Float32Array(L);const n=2+Math.floor(rnd()*3);let t=0;
 for(let k=0;k<n;k++){const a=(.6+rnd()*.6)*(k?.7:1),d=SR*(.0006+rnd()*.0008);for(let j=0;j<SR*.03&&t+j<L;j++)x[t+j]+=a*((j<2?j/2:1)*Math.exp(-j/d)+.55*(rnd()*2-1)*Math.exp(-j/(d*3)));t+=Math.round(SR*(.025+rnd()*.06))}
 const D=Math.max(2,Math.round(K.pipe*SR/1000)),ring=new Float32Array(D);let rp=0,lp=0;for(let i=0;i<L;i++){const yd=ring[rp];lp+=.5*(yd-lp);const y=x[i]+.4*lp;ring[rp]=y;rp=(rp+1)%D;x[i]=y}
 motorBQrun(motorBQ(0,'lp',Math.min(3800,K.lpOn*1.4),.7,SR),x);motorBQrun(motorBQ(0,'hp',60,.7,SR),x);let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));for(let i=0;i<L;i++)x[i]*=.8/(pk+1e-9);return x}
/* grava todas as camadas de um tipo (≈20–60 ms) */
/* motorPrepStep grava UMA camada (com e sem carga) por chamada; motorPrep termina tudo de uma vez se o tipo for pedido antes */
function motorPrepStep(kind){const K=MOTOR_K[kind]||MOTOR_K.car,P=MOTOR.part||(MOTOR.part={}),D=P[kind]||(P[kind]={rpm:[],on:[],off:[],pops:[]}),i=D.rpm.length;
 if(i<MOTOR_LAYERS){const r=motorLayerRpm(K,i);D.on.push(motorRender(kind,r,true,1000+i*17+kind.length));D.off.push(motorRender(kind,r,false,2000+i*23+kind.length));D.rpm.push(r);return false}
 if(K.pops)for(let j=0;j<3;j++)D.pops.push(motorRenderPop(kind,3000+j*7));MOTOR.data[kind]=D;delete P[kind];return true}
function motorPrep(kind){if(!MOTOR_K[kind])kind='car';while(!MOTOR.data[kind])motorPrepStep(kind);return MOTOR.data[kind]}
/* pré-carga: grava todos os tipos aos poucos depois da carga (um tipo por vez, sem travar o quadro) */
function motorPrepAll(){if(MOTOR.busy)return;MOTOR.busy=true;const ks=['car','small','v6','van4','tdiesel','muscle','six','hot','truck','super','moto','boat','jet','hover'];
 const step=()=>{const k=ks.find(k=>!MOTOR.data[k]);if(!k){MOTOR.busy=false;return}motorPrepStep(k);setTimeout(step,25)};setTimeout(step,400)}
function motorBuf(ctx,arr){let b=MOTOR.bufs.get(arr);if(b&&b.ctx===ctx)return b.b;b={ctx,b:ctx.createBuffer(1,arr.length,MOTOR.SR)};b.b.getChannelData(0).set(arr);if(typeof AC!=="undefined"&&ctx===AC)MOTOR.bufs.set(arr,b);return b.b}
/* voz do motor: camadas → EQ do escapamento (por carro) → passa-baixa do acelerador → saturação leve → saída (limitador) → dest */
function motorVoice(ctx,dest){const V={ctx,dest,kind:null,L:[],boost:0,lastLoad:0,popT:0,limPh:0,old:[]};
 V.sum=ctx.createGain();V.eq=ctx.createBiquadFilter();V.eq.type='peaking';V.eq.frequency.value=140;V.eq.Q.value=1.2;V.eq.gain.value=0;
 V.lp=ctx.createBiquadFilter();V.lp.type='lowpass';V.lp.frequency.value=7000;V.lp.Q.value=.5;
 V.sh=ctx.createWaveShaper();{const n=1024,cu=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;cu[i]=Math.tanh(x*1.2)/Math.tanh(1.2)}V.sh.curve=cu;V.sh.oversample='2x'}
 V.hp=ctx.createBiquadFilter();V.hp.type='highpass';V.hp.frequency.value=28;V.out=ctx.createGain();V.out.gain.value=0;
 V.body=ctx.createBiquadFilter();V.body.type='lowshelf';V.body.frequency.value=160;V.body.gain.value=4;V.hs=ctx.createBiquadFilter();V.hs.type='highshelf';V.hs.frequency.value=2500;V.hs.gain.value=-5;
 V.sum.connect(V.body);V.body.connect(V.eq);V.eq.connect(V.hs);V.hs.connect(V.lp);V.lp.connect(V.sh);V.sh.connect(V.hp);V.hp.connect(V.out);V.out.connect(dest);
 /* turbo: assobio (seno) + sopro (ruído passa-banda); alívio = rajada de ruído agudo */
 const nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;V.noise=nb;
 V.tb=ctx.createOscillator();V.tb.type='sine';V.tb.frequency.value=2000;V.tbG=ctx.createGain();V.tbG.gain.value=0;V.tb.connect(V.tbG);V.tbG.connect(V.out);V.tb.start();
 V.wh=ctx.createBufferSource();V.wh.buffer=nb;V.wh.loop=true;V.whF=ctx.createBiquadFilter();V.whF.type='bandpass';V.whF.Q.value=1.3;V.whF.frequency.value=1800;V.whG=ctx.createGain();V.whG.gain.value=0;
 V.wh.connect(V.whF);V.whF.connect(V.whG);V.whG.connect(V.out);V.wh.start();return V}
function motorSetKind(V,kind,t){if(V.kind===kind)return;const D=motorPrep(kind),ctx=V.ctx;
 for(const l of V.L)for(const s of [l.on,l.off]){try{s.g.gain.cancelScheduledValues(t);s.g.gain.setTargetAtTime(0,t,.03);s.src.stop(t+.25)}catch(e){}}
 V.L=[];V.kind=kind;V.K=MOTOR_K[kind];V.D=D;V.hs.gain.setTargetAtTime(V.K.br?-1.5:-5,t,.05);
 for(let i=0;i<D.rpm.length;i++){const mk=arr=>{const src=ctx.createBufferSource();src.buffer=motorBuf(ctx,arr);src.loop=true;const g=ctx.createGain();g.gain.value=0;src.connect(g);g.connect(V.sum);src.start(t,Math.random()*arr.length/MOTOR.SR);return{src,g}};
  V.L.push({rpm:D.rpm[i],on:mk(D.on[i]),off:mk(D.off[i])})}}
function motorPop(V,t,v){const D=V.D;if(!D||!D.pops.length)return;const s=V.ctx.createBufferSource();s.buffer=motorBuf(V.ctx,D.pops[Math.floor(Math.random()*D.pops.length)]);s.playbackRate.value=.85+Math.random()*.35;
 const g=V.ctx.createGain();g.gain.value=v;s.connect(g);g.connect(V.hp);s.start(t);s.stop(t+.4)}
function motorBlowOff(V,t,v){const s=V.ctx.createBufferSource();s.buffer=V.noise;const f=V.ctx.createBiquadFilter();f.type='bandpass';f.Q.value=.8;f.frequency.value=1800;const g=V.ctx.createGain();
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0005,t+.45);s.connect(f);f.connect(g);g.connect(V.out);s.start(t,Math.random()*.5);s.stop(t+.5)}
/* por quadro. s = {rpm (real), load 0..1, lim (no corte), turbo 0..1, nitro, vary (0,94..1,06 por carro), gain} */
function motorApply(V,s,t,dt){if(!V||!V.kind)return;V.idleT=0;const K=V.K,L=V.L,n=L.length;dt=Math.min(.1,dt||0);
 const r=Math.max(K.idle*.8,Math.min(K.red*1.04,s.rpm)),rn=Math.max(0,Math.min(1,(r-K.idle)/(K.red-K.idle)));
 let i=0,w=0;if(r>=L[n-1].rpm){i=n-2;w=1}else if(r>L[0].rpm){while(i<n-2&&r>L[i+1].rpm)i++;w=Math.log(r/L[i].rpm)/Math.log(L[i+1].rpm/L[i].rpm)}
 const ld=Math.max(0,Math.min(1,s.load)),on=Math.sqrt(ld),off=Math.sqrt(1-ld)*.62;
 for(let j=0;j<n;j++){const wj=j===i?Math.cos(w*Math.PI/2):j===i+1?Math.sin(w*Math.PI/2):0,rate=Math.max(.4,Math.min(2.2,r/L[j].rpm));const l=L[j];
  if(wj>0||l.on.g.gain.value>1e-4||l.off.g.gain.value>1e-4){l.on.src.playbackRate.setTargetAtTime(rate,t,.025);l.off.src.playbackRate.setTargetAtTime(rate,t,.025)}
  l.on.g.gain.setTargetAtTime(wj*on,t,.035);l.off.g.gain.setTargetAtTime(wj*off,t,.05)}
 /* corte de giro: liga/desliga a ~18 Hz */
 let lim=1;if(s.lim){V.limPh+=dt*18;lim=(V.limPh%1)<.5?1:.35}
 const lvl=(s.gain==null?1:s.gain)*K.g*(.55+.45*rn)*(.72+.28*ld)*lim;V.out.gain.setTargetAtTime(lvl,t,s.lim?.006:.04);
 V.lp.frequency.setTargetAtTime((1700+2300*ld)*(s.nitro?1.25:1)*(K.br||1),t,.06);
 const vr=s.vary||1;V.eq.frequency.setTargetAtTime(K.cham*1.4*vr*vr,t,.2);V.eq.gain.setTargetAtTime((vr-1)*60,t,.2);
 /* turbo: pressão sobe com carga × giro; tirar o pé com pressão alta = alívio */
 const tb=Math.max(s.turbo||0,K.turbo||0);if(tb){const want=ld>.25?ld*Math.min(1,rn*1.4):0;V.boost+=(want-V.boost)*(1-Math.exp(-dt*(want>V.boost?2.2:7)));
  if(V.lastLoad>.55&&ld<.15&&V.boost>.3){motorBlowOff(V,t,.05*tb*V.boost);V.boost*=.3}
  V.tb.frequency.setTargetAtTime(1100+V.boost*2600*(K.st===2?.8:1),t,.05);V.tbG.gain.setTargetAtTime(.012*tb*V.boost*V.boost,t,.05);V.whF.frequency.setTargetAtTime(900+V.boost*1800,t,.05);V.whG.gain.setTargetAtTime(.035*tb*V.boost,t,.05)}
 else{V.tbG.gain.setTargetAtTime(0,t,.05);V.whG.gain.setTargetAtTime(0,t,.05)}
 /* estalos ao aliviar em giro alto */
 if(K.pops&&ld<.12&&rn>.3){V.popT-=dt;if(V.popT<=0){V.popT=.08+Math.random()*.5/(K.pops*(.5+rn));if(Math.random()<K.pops*.6)motorPop(V,t,.18*K.pops*(.5+rn)*(s.gain==null?1:s.gain))}}else V.popT=Math.max(V.popT,.25);
 V.lastLoad=ld}
/* fora do carro por alguns segundos: para as camadas (voltam na hora ao entrar; os buffers ficam guardados) */
function motorStop(V,t){if(!V||!V.kind)return;for(const l of V.L)for(const s of [l.on,l.off]){try{s.g.gain.setTargetAtTime(0,t,.03);s.src.stop(t+.2)}catch(e){}}V.L=[];V.kind=null;V.D=null}
function motorIdleTick(V,t,dt){if(!V||!V.kind)return;V.idleT=(V.idleT||0)+(dt||0);if(V.idleT>3)motorStop(V,t)}
function motorSilence(V,t){if(!V)return;V.out.gain.cancelScheduledValues(t);V.out.gain.setTargetAtTime(0,t,.04);V.tbG.gain.setTargetAtTime(0,t,.05);V.whG.gain.setTargetAtTime(0,t,.05)}
/* v1 r18 · BATIDA DE METAL (pedido do José: o "blipe" virou lata amassando/metal batendo).
   Camadas: baque grave (seno 92→38 Hz) + amassado (grãos curtos de ruído em passa-banda 0,7–3,3 kHz espalhados em 0,1–0,4 s)
   + ressonância da chapa (parciais inarmônicos com decaimento exponencial; poste = tubo oco, mais grave e longo)
   + caquinhos de vidro em batida forte. kind: undefined (carro/parede), 'pole' (poste/semáforo), 'wood' (árvore), 'crunch' (lataria cedendo, fraco).
   Autônomo (ctx, destino, buffer de ruído) para o tools/motor-demo.js gravar igual ao jogo. */
function metalCrash(ctx,dest,noise,v,kind,t){t=t==null?ctx.currentTime:t;const k=Math.max(0,Math.min(1,(v-2)/18)),wood=kind==='wood',pole=kind==='pole',crunch=kind==='crunch';
 const out=ctx.createGain();out.gain.value=(crunch?.7:.38)*(.3+.7*k);out.connect(dest);
 const tone=(type,f,f2,a,d,at)=>{const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,at);if(f2)o.frequency.exponentialRampToValueAtTime(f2,at+d);const g=ctx.createGain();g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(a,at+.003);g.gain.exponentialRampToValueAtTime(.0005,at+d);o.connect(g);g.connect(out);o.start(at);o.stop(at+d+.02)};
 if(!crunch)tone('sine',wood?120:92,38,wood?.8:.55,.22,t);
 const n=wood?5:crunch?5:6+Math.round(k*9),spread=crunch?.22:.1+k*.3;
 for(let i=0;i<n;i++){const tg=t+(i?Math.pow(Math.random(),1.7)*spread:0),s=ctx.createBufferSource();s.buffer=noise;s.playbackRate.value=.7+Math.random()*.6;
  const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=wood?350+Math.random()*900:700+Math.random()*2600;f.Q.value=wood?1.4:2.5+Math.random()*3;
  const g=ctx.createGain(),a=(i?.3+Math.random()*.5:1)*(wood?1.2:1),d=.012+Math.random()*(wood?.05:.035);g.gain.setValueAtTime(a,tg);g.gain.exponentialRampToValueAtTime(.0005,tg+d+.02);
  s.connect(f);f.connect(g);g.connect(out);s.start(tg,Math.random()*.8);s.stop(tg+d+.05)}
 if(!wood){const f0=pole?110+Math.random()*50:crunch?260+Math.random()*160:170+Math.random()*140,R=pole?[1,2.76,5.40,8.93,13.3]:[1,1.59,2.14,2.65,3.9,5.2,7.1],dec=pole?1.5:crunch?.18:.22+k*.35;
  for(let i=0;i<R.length;i++)tone(i%2?'triangle':'sine',f0*R[i]*(1+(Math.random()-.5)*.03),f0*R[i]*(pole?.99:.96),(pole?.2:.15)/Math.pow(i+1,.6),dec/(1+i*.35),t+Math.random()*.006)}
 if(!wood&&!crunch&&k>.55)for(let i=0;i<3+Math.round(k*3);i++)tone('sine',2600+Math.random()*3800,0,.03+Math.random()*.03,.04+Math.random()*.06,t+.03+Math.random()*.25);
 if(typeof setTimeout==='function'&&!(ctx instanceof OfflineAudioContext))setTimeout(()=>{try{out.disconnect()}catch(e){}},2500)}
var ENGV=null;
if(typeof window!=='undefined'&&typeof document!=='undefined')motorPrepAll();
