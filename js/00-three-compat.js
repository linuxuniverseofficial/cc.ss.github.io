'use strict';
/* MIGRAÇÃO three r128 → r187 (MIGRATE.md): camada de compatibilidade CENTRAL dos remendos de shader.
   Carrega logo depois do bundle do three e antes de todo o jogo. Tudo aqui é para o código antigo continuar valendo sem
   espalhar 84 correções: quando um degrau terminar e os remendos forem reescritos no lugar, o trecho correspondente sai.

   1) UV dos remendos (r151): o three passou a ter um varying por mapa (vMapUv, vEmissiveMapUv…) e o `vUv` dos shaders
      embutidos sumiu. Os remendos (onBeforeCompile) do jogo leem `vUv` (fachadas/janelas `fwTex`, atlas de superfície,
      água/reflexo de janela, surf). Aqui, todo onBeforeCompile ganha um pós-passo: se o shader embutido usa `vUv` sem
      declarar, vira `vCcUv` (varying nosso) = `vMapUv` quando há map (mesma transformação de UV da r128) ou `uv` cru.
   2) `mapTexelToLinear(x)` (removido): vira `(x)` (as texturas do jogo não têm encoding; a cor fica igual à r128).
   O embrulho é feito por um acessor em Material.prototype.onBeforeCompile: quem atribui `m.onBeforeCompile=fn`
   recebe fn+pós-passo, sem mudar nenhuma linha dos arquivos do jogo. */
const CC3={rev:+THREE.REVISION,uvFix:0};
function ccShaderFix(sh){if(!sh)return;
 const needUv=s=>s&&/\bvUv\b/.test(s)&&!/varying\s+(highp\s+|mediump\s+)?vec2\s+vUv\b/.test(s);
 const fUv=needUv(sh.fragmentShader),vUv=needUv(sh.vertexShader);
 const has=/varying vec2 vCcUv;/.test(sh.fragmentShader);
 if(has){sh.fragmentShader=sh.fragmentShader.replace(/\bvUv\b/g,'vCcUv');sh.vertexShader=sh.vertexShader.replace(/\bvUv\b/g,'vCcUv')} /* remendo encadeado: já tem o varying, só renomeia */
 else if(fUv||vUv){CC3.uvFix++;
  sh.fragmentShader='varying vec2 vCcUv;\n'+sh.fragmentShader.replace(/\bvUv\b/g,'vCcUv');
  let V=sh.vertexShader.replace(/\bvUv\b/g,'vCcUv');
  const set='\n#ifdef USE_MAP\n vCcUv = vMapUv;\n#else\n vCcUv = uv;\n#endif\n';
  V=V.includes('#include <uv_vertex>')?V.replace('#include <uv_vertex>','#include <uv_vertex>'+set):V.replace(/void\s+main\s*\(\s*\)\s*\{/,m=>m+set);
  sh.vertexShader='varying vec2 vCcUv;\n'+V}
 if(sh.fragmentShader.includes('mapTexelToLinear('))sh.fragmentShader=sh.fragmentShader.split('mapTexelToLinear(').join('(')}
if(CC3.rev>=151){const P=THREE.Material.prototype,KEY=Symbol('ccOBC');
 Object.defineProperty(P,'onBeforeCompile',{configurable:true,
  get(){return this[KEY]||ccNoop},
  set(fn){if(typeof fn!=='function'||fn.__cc){this[KEY]=fn;return}const w=function(sh,r){const out=fn.call(this,sh,r);ccShaderFix(sh);return out};w.__cc=true;w.__orig=fn;this[KEY]=w}})}
function ccNoop(){}
