/* Coastal Chaos · tools/motor-demo.js — grava amostras do som do motor (v1 r8).
   Roda o MESMO js/63-motor-som.js num OfflineAudioContext do Chromium (Playwright) com uma volta roteirizada:
   lenta → acelerada em ponto morto → arrancada trocando 4 marchas → alívio (estalos) → freia → lenta.
   Batidas: BATIDAS=1 node tools/motor-demo.js pasta x  (só as batidas, novo × antigo).
   Uso: node tools/motor-demo.js [pasta-saida] [tipo1,tipo2,...]   (padrão: /tmp/motor, todos os tipos)
   Com MOTOR_OLD=arquivo-js-antigo grava também o motor antigo (osciladores) no mesmo roteiro, para comparar.
   Saída: <tipo>.wav (44,1 kHz mono). Converter: ffmpeg -i x.wav -b:a 128k x.mp3 */
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const OUT=process.argv[2]||'/tmp/motor',ONLY=(process.argv[3]||'').split(',').filter(Boolean);
const SRC=fs.readFileSync(path.join(__dirname,'..','js','63-motor-som.js'),'utf8');
let OLD='';if(process.env.MOTOR_OLD){const s=fs.readFileSync(process.env.MOTOR_OLD,'utf8');
 const a=s.indexOf(' engO1=AC.createOscillator()'),b=s.indexOf(' const buf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate)');
 const c=s.indexOf('const ENG2={'),d=s.indexOf('// v270: áudio espacial');
 OLD=`var engO1,engO2,engG,engF,engMix2,engO3,engAMd,engRumG,engRes,engMain,engSh,engLP2,AC,master,ENGINE_WAVES=new Map();
 ${s.slice(c,d)}
 function oldInit(ctx,dest){AC=ctx;master=dest;${s.slice(a,b)}}`;}
fs.mkdirSync(OUT,{recursive:true});
function wav(f32,sr){const n=f32.length,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);
 b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(f32[i]*32767))),44+i*2);return b}
(async()=>{const br=await chromium.launch();const pg=await br.newPage();await pg.setContent('<html><body></body></html>');
 await pg.addScriptTag({content:SRC+'\n'+OLD+'\nwindow.__M={MOTOR_K};'});
 /* BATIDAS=1: grava as batidas (metalCrash) — carro fraco/médio/forte, poste, lataria cedendo, árvore — e o som antigo (ruído abafado + "blipe") */
 if(process.env.BATIDAS){for(const mode of ['novo','antigo']){const res=await pg.evaluate(async mode=>{const SR=44100,seq=[[5,null],[10,null],[18,null],[12,'pole'],[8,'crunch'],[9,'wood']],ctx=new OfflineAudioContext(1,SR*seq.length*1.6,SR);
   const lim=ctx.createDynamicsCompressor();lim.threshold.value=-12;lim.knee.value=10;lim.ratio.value=4;lim.attack.value=.003;lim.release.value=.16;lim.connect(ctx.destination);
   const nb=ctx.createBuffer(1,SR,SR),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
   seq.forEach(([v,kind],i)=>{const t=.2+i*1.6;if(mode==='novo')metalCrash(ctx,lim,nb,v,kind,t);else if(kind==='crunch'||kind==='pole'){if(kind==='crunch'){const g=ctx.createGain();g.gain.setValueAtTime(.12*.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.5);g.connect(lim);for(const f of [820,1210,1630]){const o=ctx.createOscillator();o.type='square';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.8,t+.4);o.connect(g);o.start(t);o.stop(t+.5)}}}
    else{const s=ctx.createBufferSource();s.buffer=nb;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=900;const g=ctx.createGain();g.gain.setValueAtTime(Math.min(.6,v*.03),t);g.gain.exponentialRampToValueAtTime(.001,t+.35);s.connect(f);f.connect(g);g.connect(lim);s.start(t);s.stop(t+.4)}});
   const b=await ctx.startRendering();return Array.from(b.getChannelData(0))},mode);
  const f=path.join(OUT,'batidas'+(mode==='antigo'?'-antigo':'')+'.wav');fs.writeFileSync(f,wav(Float32Array.from(res),44100));console.log(f)}
  if(!ONLY.length){await br.close();return}}
 const kinds=ONLY.length?ONLY:await pg.evaluate(()=>Object.keys(MOTOR_K));
 for(const kind of kinds)for(const mode of OLD?['new','old']:['new']){
  const res=await pg.evaluate(async([kind,mode])=>{const SR=44100,DUR=12.5,ctx=new OfflineAudioContext(1,SR*DUR,SR);
   const lim=ctx.createDynamicsCompressor();lim.threshold.value=-12;lim.knee.value=10;lim.ratio.value=4;lim.attack.value=.003;lim.release.value=.16;lim.connect(ctx.destination);
   const K=MOTOR_K[kind];let V;
   if(mode==='new'){const eg=ctx.createGain();eg.gain.value=.65;eg.connect(lim);V=motorVoice(ctx,eg);motorSetKind(V,kind,0)}
   else{oldInit(ctx,lim);engG.gain.value=0}
   const oldKind={car:'car',small:'small',hot:'small',six:'sport',muscle:'sport',super:'super',v6:'heavy',heavy:'heavy',truck:'truck',moto:'moto',boat:'boat',jet:'jet',hover:'hover'}[kind];
   if(mode==='old')engO1.setPeriodicWave(engineWave(oldKind,0));
   /* mesmo câmbio do jogo (engGear, js/17): 6 marchas, curva gp 1.2, giro = velocidade ÷ corte da marcha, redução com histerese */
   const dt=1/60,NG=6,GP=1.2,bnd=g=>Math.pow((g+1)/NG,GP);let rf=0,load=0,gear=0,eg=0,ramp=0,f=0;
   for(let t=0;t<DUR-.05;t+=dt){let lt=0,want=0,moving=false;
    if(t<1.5){lt=0}else if(t<2){lt=1}else if(t<3){lt=0}
    else if(t<9){lt=1;moving=true}else if(t<11.2){lt=0;moving=true}else{lt=0}
    load+=(lt-load)*(1-Math.exp(-dt*9));ramp=Math.max(0,ramp-dt);
    if(moving)f=Math.max(0,f+dt*(lt>.5?.42*Math.pow(1-f,1.6)*(gear<2?1:.8):-(t<10.6?.05:.6)));else f=0;
    let g=0;while(g<NG-1&&f>bnd(g))g++;if(eg>g&&f>.5*bnd(eg))g=eg;if(g>gear)ramp=.22;gear=g;eg=g;const p=f/bnd(g);
    if(!moving||f<.01)want=load*.55;else want=Math.max((p*K.red-K.idle)/(K.red-K.idle),gear===0?load*.38*Math.max(0,1-p*1.6):0,0);
    const k=!moving||f<.01?(want>rf?4:2.2):(ramp>0?6:10);rf+=(want-rf)*(1-Math.exp(-dt*k));
    const shift=ramp>0?Math.sin(Math.PI*ramp/.22):0;
    if(mode==='new'){const rpm=K.idle+(K.red-K.idle)*Math.min(1.02,rf);motorApply(V,{rpm,load:load*(1-shift),lim:rf>1.01&&load>.5,vary:1,gain:1},t,dt)}
    else{const P=ENG2[oldKind]||ENG2.car,ff=(P.idle+(P.red-P.idle)*rf)/60*P.cyl/2,crank=(P.idle+(P.red-P.idle)*rf)/60;
     engO1.frequency.setTargetAtTime(ff,t,.045);engO2.frequency.setTargetAtTime(ff*.5,t,.05);engO3.frequency.setTargetAtTime(Math.max(4,crank*(P.cyl>=8?.5:1)),t,.06);
     engAMd.gain.setTargetAtTime(.25+P.lope*.7,t,.1);engMix2.gain.setTargetAtTime(P.sub*(1-.25*rf),t,.1);engMain.gain.setTargetAtTime(.32+P.drive*(.35+load*.65),t,.06);engRumG.gain.setTargetAtTime(P.rum*(.45+load*.55),t,.08);
     engRes.frequency.setTargetAtTime(P.res*(1+rf*.35),t,.12);engRes.gain.setTargetAtTime(P.resG,t,.2);engF.frequency.setTargetAtTime(P.lp0+load*P.lpL+rf*P.lpR,t,.07);engF.Q.setTargetAtTime(P.q,t,.1);
     engG.gain.setTargetAtTime((P.g0+load*P.g1)*(1-.45*shift),t,.06)}}
   if(mode==='new')V.out.gain.setTargetAtTime(0,DUR-.4,.08);else engG.gain.setTargetAtTime(0,DUR-.4,.08);
   const b=await ctx.startRendering(),d=b.getChannelData(0);let s=0,pk=0;for(const v of d){s+=v*v;pk=Math.max(pk,Math.abs(v))}
   return{d:Array.from(d),rms:Math.sqrt(s/d.length),pk}},[kind,mode]);
  const f=path.join(OUT,(mode==='old'?'antigo-':'')+kind+'.wav');fs.writeFileSync(f,wav(Float32Array.from(res.d),44100));
  console.log(f,'rms',res.rms.toFixed(3),'pico',res.pk.toFixed(2))}
 await br.close()})().catch(e=>{console.error(e);process.exit(1)});
