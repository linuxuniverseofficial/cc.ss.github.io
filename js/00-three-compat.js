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
 /* r159+: a struct GeometricContext `geometry` virou variáveis soltas (geometryNormal, geometryPosition, geometryViewDir) */
 if(CC3.rev>=159&&/\bgeometry\.(normal|position|viewDir)\b/.test(sh.fragmentShader))sh.fragmentShader=sh.fragmentShader.replace(/\bgeometry\.normal\b/g,'geometryNormal').replace(/\bgeometry\.position\b/g,'geometryPosition').replace(/\bgeometry\.viewDir\b/g,'geometryViewDir');
 if(sh.fragmentShader.includes('mapTexelToLinear('))sh.fragmentShader=sh.fragmentShader.split('mapTexelToLinear(').join('(')}
if(CC3.rev>=151){const P=THREE.Material.prototype,KEY=Symbol('ccOBC');
 Object.defineProperty(P,'onBeforeCompile',{configurable:true,
  get(){return this[KEY]||ccNoop},
  set(fn){if(typeof fn!=='function'||fn.__cc){this[KEY]=fn;return}const w=function(sh,r){const out=fn.call(this,sh,r);ccShaderFix(sh);return out};w.__cc=true;w.__orig=fn;this[KEY]=w}})}
function ccNoop(){}

/* 3) COR TRAVADA (degrau C, r152): o r128 não convertia cores (hex/CSS = valor cru) e a saída era linear (outputEncoding padrão
   LinearEncoding). Mantém igual: gerenciamento de cor desligado ANTES de qualquer THREE.Color ser criado, e o renderer
   (js/02) ajusta outputColorSpace=Linear. Destravar só com o "ok" do José (MIGRATE.md §6). */
if(CC3.rev>=152&&THREE.ColorManagement){try{THREE.ColorManagement.enabled=false}catch(e){}}
/* 4) LUZ LEGADA (degrau D, r155–r164): renderer.useLegacyLights=true (js/02). Na r165 some: aí entra a conversão (degrau F). */
function ccRendererCompat(r){try{if(CC3.rev>=152&&'outputColorSpace' in r)r.outputColorSpace=THREE.LinearSRGBColorSpace;if(CC3.rev>=155&&CC3.rev<165&&'useLegacyLights' in r)r.useLegacyLights=true}catch(e){console.warn('[cc3] renderer',e)}}
/* 5) texture.encoding (removido na r162): lê/escreve como colorSpace (sRGBEncoding 3001 → 'srgb'; Linear 3000 → ''). */
if(CC3.rev>=152&&!('encoding' in THREE.Texture.prototype)){Object.defineProperty(THREE.Texture.prototype,'encoding',{configurable:true,get(){return this.colorSpace==='srgb'?3001:3000},set(v){this.colorSpace=v===3001?'srgb':''}})}
if(CC3.rev>=152&&THREE.WebGLRenderer&&!('outputEncoding' in THREE.WebGLRenderer.prototype)){Object.defineProperty(THREE.WebGLRenderer.prototype,'outputEncoding',{configurable:true,get(){return this.outputColorSpace==='srgb'?3001:3000},set(v){this.outputColorSpace=v===3001?'srgb':THREE.LinearSRGBColorSpace}})}
