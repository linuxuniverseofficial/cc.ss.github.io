'use strict';
/* ================= v1 r68: HUD BARATO PARA O NAVEGADOR =================
   Ideia do Palermo Drive (docs/PERF.md, "The page's layers over the canvas"): toda escrita no DOM, mesmo com o MESMO valor,
   invalida estilo/layout e o navegador recompõe a página por cima do jogo. Medido no Coastal Chaos (seed 716540, modo livre):
   ~18 mutações de DOM por quadro, quase todas `el.hidden=x` repetindo o valor (setAttribute sempre gera mutação).
   1) Escritas iguais viram nada, para TODO o jogo (sem caçar linha por linha):
      - `el.hidden = v`: só escreve se mudou.
      - `el.textContent = v`: só escreve se mudou E o elemento tem no máximo 1 filho de texto (com filhos elemento, a escrita
        achataria os filhos; aí escreve sempre, como antes).
      - `el.className = v`: só escreve se mudou.
      Mesmo resultado na tela e no DOM; só some o trabalho repetido. Desligar: HUDW.on=false (console).
   2) Minimapa (drawMinimap): com o jogador parado (mesma posição/ângulo, giro já acomodado, mesmas piscadas, relógio e SMS)
      redesenha a 10 Hz em vez de todo quadro. Os ícones que andam sozinhos (polícia, missão, clima, online) continuam
      atualizando a 10 Hz nesse caso; com o jogador andando, todo quadro como antes.
   3) CSS: zonas fixas do HUD em camada própria (will-change) — ver css/03-hud-toque.css. */
const HUDW={on:true,skip:{hidden:0,text:0,cls:0},mini:{drawn:0,skipped:0,sig:'',t:0}};
{const P=HTMLElement.prototype,d=Object.getOwnPropertyDescriptor(P,'hidden');
 if(d&&d.set&&d.get)Object.defineProperty(P,'hidden',{configurable:true,enumerable:d.enumerable,get:d.get,
  set(v){if(HUDW.on&&d.get.call(this)===!!v&&typeof v!=='string'){HUDW.skip.hidden++;return}d.set.call(this,v)}})}
{const P=Node.prototype,d=Object.getOwnPropertyDescriptor(P,'textContent');
 if(d&&d.set&&d.get)Object.defineProperty(P,'textContent',{configurable:true,enumerable:d.enumerable,get:d.get,
  set(v){if(HUDW.on&&this.nodeType===1){const f=this.firstChild;if(f===null||(f===this.lastChild&&f.nodeType===3)){const sv=String(v==null?'':v),cur=f?f.data:'';
   /* em inglês a página troca o texto depois da escrita (PT → EN): se o mesmo PT volta e o DOM ainda tem o que ficou da última
      vez, não escreve (senão escreveria e traduziria todo quadro) */
   if(sv===cur){HUDW.skip.text++;return}if(S.lang==='en'){if(this.__hwSet===sv&&this.__hwSeen===cur){HUDW.skip.text++;return}this.__hwSet=sv;this.__hwSeen=cur}}}
  d.set.call(this,v)}})}
{const P=Element.prototype,d=Object.getOwnPropertyDescriptor(P,'className');
 if(d&&d.set&&d.get)Object.defineProperty(P,'className',{configurable:true,enumerable:d.enumerable,get:d.get,
  set(v){if(HUDW.on&&d.get.call(this)===String(v)){HUDW.skip.cls++;return}d.set.call(this,v)}})}
/* minimapa: assinatura do que ele mostra */
function hudMiniSig(){const p=PL.car?PL.car:(typeof HELI!=='undefined'&&HELI.cur)?HELI.cur:PL,R=Math.round;
 let a;if(PL.car)a=PL.car.a;else if(typeof HELI!=='undefined'&&HELI.cur)a=HELI.cur.yaw;else if(camMode==='fps')a=Math.atan2(-Math.cos(PL.yaw),-Math.sin(PL.yaw));else a=Math.atan2(PL.face[1],PL.face[0]);
 const tg=-Math.PI/2-a;let dr=0;if(MINI.rot!==undefined){dr=tg-MINI.rot;dr=Math.atan2(Math.sin(dr),Math.cos(dr))}
 if(Math.abs(dr)>.002)return null; /* giro ainda acomodando: desenha */
 let un=0;try{un=phoneUnread()?1+(phoneMissionUnread()?1:0):0}catch(e){}
 return R(p.x*8)+','+R(p.z*8)+','+R(tg*500)+','+(PL.inside?1:0)+','+Math.floor(simT*6)+','+un+','+Math.floor((typeof DN!=='undefined'?DN.tod:0))+','+(played?1:0)+','+(S.style||'')+','+MINI_K}
{const f0=drawMinimap;drawMinimap=function(){if(!HUDW.on)return f0.apply(this,arguments);let sig=null;try{sig=hudMiniSig()}catch(e){sig=null}
  const now=performance.now(),M=HUDW.mini;
  if(sig!==null&&sig===M.sig&&now-M.t<100){M.skipped++;return}
  M.sig=sig;M.t=now;M.drawn++;return f0.apply(this,arguments)}}
