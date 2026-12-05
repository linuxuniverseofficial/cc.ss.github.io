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
CC3.vColor4=!!(THREE.ShaderChunk&&/varying vec4 vColor;\s*#endif\s*$/.test(THREE.ShaderChunk.color_pars_fragment||'')&&!/USE_COLOR_ALPHA\s*\)\s*\n\s*varying vec4/.test('')&&!/#else\s*\n?\s*varying vec3 vColor/.test(THREE.ShaderChunk.color_pars_fragment||''));
function ccShaderFix(sh){if(!sh)return;
 const needUv=s=>s&&/\bvUv\b/.test(s)&&!/varying\s+(highp\s+|mediump\s+)?vec2\s+vUv\b/.test(s);
 const fUv=needUv(sh.fragmentShader),vUv=needUv(sh.vertexShader);
 /* vUv vira MACRO (#define vUv vCcUv), sem renomear o texto: remendos encadeados depois deste (ex.: fachadas js/07)
    continuam achando 'texture2D( map, vUv )' etc. nos seus split/replace. */
 const DEF='varying vec2 vCcUv;\n#define vUv vCcUv\n#if defined( USE_MAP ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( USE_SPECULARMAP ) || defined( USE_ALPHAMAP ) || defined( USE_EMISSIVEMAP ) || defined( USE_ROUGHNESSMAP ) || defined( USE_METALNESSMAP ) || defined( USE_DISPLACEMENTMAP ) || defined( USE_TRANSMISSIONMAP ) || defined( USE_CLEARCOATMAP )\n#define CC_UV\n#endif\n';
 const has=sh.fragmentShader.indexOf(DEF)>=0;
 /* r151+: USE_UV só é definido quando o material pede UV crua; no r128 qualquer map/normalMap/bump… ligava USE_UV.
    Blocos '#ifdef USE_UV' dos remendos (ex.: relevo PBR js/64 → pmN0 → cômodos/cortinas das janelas) passam a usar CC_UV,
    que liga nos mesmos casos do r128. */
 const UVIF=/#ifdef\s+USE_UV\b/;
 for(const k of ['vertexShader','fragmentShader'])if(UVIF.test(sh[k]))sh[k]=sh[k].replace(/#ifdef\s+USE_UV\b/g,'#if defined( USE_UV ) || defined( CC_UV )');
 const uvBlk=/defined\( CC_UV \)/.test(sh.fragmentShader)||/defined\( CC_UV \)/.test(sh.vertexShader);
 if(!has&&(fUv||vUv||uvBlk)){CC3.uvFix++;
  sh.fragmentShader=DEF+sh.fragmentShader;
  let V=sh.vertexShader;
  /* mesma prioridade do r128 para o uvTransform do vUv: map > specular > displacement > normal > bump > roughness > metalness > alpha > emissive */
  const set='\n#if defined( USE_MAP )\n vCcUv = vMapUv;\n#elif defined( USE_SPECULARMAP )\n vCcUv = vSpecularMapUv;\n#elif defined( USE_DISPLACEMENTMAP )\n vCcUv = vDisplacementMapUv;\n#elif defined( USE_NORMALMAP )\n vCcUv = vNormalMapUv;\n#elif defined( USE_BUMPMAP )\n vCcUv = vBumpMapUv;\n#elif defined( USE_ROUGHNESSMAP )\n vCcUv = vRoughnessMapUv;\n#elif defined( USE_METALNESSMAP )\n vCcUv = vMetalnessMapUv;\n#elif defined( USE_ALPHAMAP )\n vCcUv = vAlphaMapUv;\n#elif defined( USE_EMISSIVEMAP )\n vCcUv = vEmissiveMapUv;\n#else\n vCcUv = uv;\n#endif\n';
  V=V.includes('#include <uv_vertex>')?V.replace('#include <uv_vertex>','#include <uv_vertex>'+set):V.replace(/void\s+main\s*\(\s*\)\s*\{/,m=>m+set);
  sh.vertexShader=(V.indexOf(DEF)>=0?'':DEF)+V}
 /* r159+: a struct GeometricContext `geometry` virou variáveis soltas (geometryNormal, geometryPosition, geometryViewDir) */
 if(CC3.rev>=159&&/\bgeometry\.(normal|position|viewDir)\b/.test(sh.fragmentShader))sh.fragmentShader=sh.fragmentShader.replace(/\bgeometry\.normal\b/g,'geometryNormal').replace(/\bgeometry\.position\b/g,'geometryPosition').replace(/\bgeometry\.viewDir\b/g,'geometryViewDir');
 /* vColor virou vec4 em todos os casos (r16x): nos remendos, `vColor` sem componente vira `vColor.rgb` (o r128 era vec3) */
 if(CC3.vColor4){for(const k of ['vertexShader','fragmentShader']){const t=sh[k];if(t&&/\bvColor\b/.test(t)&&!/varying\s+vec[34]\s+vColor\b/.test(t))sh[k]=t.replace(/\bvColor\b(?!\s*\.)/g,'vColor.rgb')}}
 /* r13x: o varying da névoa `fogDepth` virou `vFogDepth` (remendo da água no Synthwave, js/07) */
 if(CC3.rev>=136&&/\bfogDepth\b/.test(sh.fragmentShader)&&!/varying\s+float\s+fogDepth\b/.test(sh.fragmentShader))sh.fragmentShader=sh.fragmentShader.replace(/\bfogDepth\b/g,'vFogDepth');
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
/* 6) LUZ LEGADA na r165+ (degrau F): o three tirou `useLegacyLights`. O modo legado era exatamente: cor de toda luz × π
   (ambiente, direcional, ponto, spot, hemisfério) + atenuação por distância antiga `pow(saturate(1 - d/cutoff), decay)`.
   Reproduzido no próprio chunk `lights_pars_begin` (antes de qualquer shader compilar), então luz, sombra, interiores
   (roomLitMat), postes, faróis e o dia/noite ficam como no r128 SEM mexer nas intensidades nem nas 13 leituras de
   sun/hemi.intensity do jogo (luz dos personagens, js/16). Destravar a luz física = tirar este bloco e recalibrar (MIGRATE §6). */
CC3.legacyLights=0;
if(CC3.rev>=165&&THREE.ShaderChunk&&THREE.ShaderChunk.lights_pars_begin){let L=THREE.ShaderChunk.lights_pars_begin;const before=L;const T=(a,b)=>{if(L.includes(a)){L=L.split(a).join(b);CC3.legacyLights++}else console.warn('[cc3] luz legada: não achei',a)};
 T('vec3 irradiance = ambientLightColor;','vec3 irradiance = ambientLightColor * PI;');
 T('light.color = directionalLight.color;','light.color = directionalLight.color * PI;');
 T('light.color = pointLight.color;','light.color = pointLight.color * PI;');
 T('light.color = spotLight.color * spotAttenuation;','light.color = spotLight.color * spotAttenuation * PI;');
 T('vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );','vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight ) * PI;');
 const i=L.indexOf('float getDistanceAttenuation(');if(i>=0){const j=L.indexOf('\n}',i);if(j>0){L=L.slice(0,i)+'float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {\n\tif ( cutoffDistance > 0.0 && decayExponent > 0.0 ) return pow( saturate( - lightDistance / cutoffDistance + 1.0 ), decayExponent );\n\treturn 1.0;'+L.slice(j);CC3.legacyLights++}}
 else console.warn('[cc3] luz legada: getDistanceAttenuation não encontrada');
 if(L!==before)THREE.ShaderChunk.lights_pars_begin=L}
/* 7) BufferAttribute.updateRange (removido ~r169 → addUpdateRange/updateRanges): `attr.updateRange.offset=…; .count=…`
   continua valendo (carros instanciados js/20, milharal js/59, wireframe do DEBUG js/26). Ao definir `count`, troca a faixa. */
if(THREE.BufferAttribute&&!('updateRange' in THREE.BufferAttribute.prototype)&&THREE.BufferAttribute.prototype.addUpdateRange){const K=Symbol('ccUR');
 Object.defineProperty(THREE.BufferAttribute.prototype,'updateRange',{configurable:true,get(){let o=this[K];if(!o){const a=this;let off=0,cnt=-1;
   o=this[K]={get offset(){return off},set offset(v){off=v},get count(){return cnt},set count(v){cnt=v;a.clearUpdateRanges();if(v>0)a.addUpdateRange(off,v)}}}return o}})}
/* Fase 9 (v1 r89) · espera TODOS os programas compilados terminarem ainda no loading (o mesmo que o renderer.compileAsync faz,
   mas para tudo que a pré-carga compilou, inclusive nas cenas temporárias do js/56). Com KHR_parallel_shader_compile o driver
   compila em paralelo e o three só confere o resultado no 1º uso: sem esta espera, um shader ainda compilando travaria o
   1º quadro em que aparece no jogo. Depois roda o "1º uso" (getUniforms/getAttributes: leitura de status e uniforms) aqui. */
async function ccProgramsReady(maxMs){const r=renderer,gl=r.getContext(),t0=performance.now(),progs=(r.info&&r.info.programs)||[],ext=r.extensions.get('KHR_parallel_shader_compile');
 let pend=0;if(ext){for(;;){pend=0;for(const p of progs)if(p.program&&!gl.getProgramParameter(p.program,ext.COMPLETION_STATUS_KHR))pend++;if(!pend||performance.now()-t0>maxMs)break;await new Promise(res=>setTimeout(res,8))}}
 const tw=performance.now();for(const p of progs){try{p.getUniforms();p.getAttributes()}catch(e){}}
 return{n:progs.length,ext:!!ext,pend,wait:Math.round(tw-t0),first:Math.round(performance.now()-tw)}}
/* v1 r118: toNonIndexed() em geometria que já não tem índice só avisava no console (r187) e devolvia ela mesma: agora devolve sem aviso. */
if(THREE.BufferGeometry&&THREE.BufferGeometry.prototype.toNonIndexed){const f0=THREE.BufferGeometry.prototype.toNonIndexed;THREE.BufferGeometry.prototype.toNonIndexed=function(){return this.index===null?this:f0.apply(this,arguments)}}
/* v1 r127: copyFramebufferToTexture mudou de (posição, textura) no r128 para (textura, posição, nível) no r187. No r187 o método é criado
   por instância (this.x=function), então o conserto é por instância: ccFixCopyFB(renderer) logo depois de criar o renderer (js/02).
   Sem isso o modo 2.5D (preset MÉDIO) dava "reading 'width'" a cada quadro e o jogo parecia congelado. */
function ccFixCopyFB(r){const f0=r&&r.copyFramebufferToTexture;if(!f0||f0._cc)return r;const f=function(a,b,c){if(a&&a.isVector2&&b&&b.isTexture)return f0.call(this,b,a,c);return f0.call(this,a,b,c)};f._cc=true;r.copyFramebufferToTexture=f;return r}

/* v1 r142 · TRANSPARENTE DE DOIS LADOS EM UMA PASSADA (FSP). O three (r128 e r187) desenha todo material transparent+DoubleSide
   DUAS vezes (verso e frente) e marca material.needsUpdate=true nas duas: a cada quadro refaz getParameters + chave do programa
   (lixo de ~140 KB/quadro, +1 desenho por objeto). No centro (seed 73292) eram 16 objetos: +16 desenhos e 32 rechecagens de shader.
   Aqui, quem tem depthWrite:false ou blending aditivo (ordem não importa: o resultado é o mesmo) vai em uma passada só.
   Transparente com depthWrite ligado continua em duas (verso antes da frente). Feito por acessor em Material.prototype: o
   construtor do three escreve forceSinglePass=false e cai no setter (guarda em _fspOwn); ShaderMaterial (true) continua true.
   Desligar: FSP.on=false ANTES do loading (muda a variante de shader: depois disso só recompila na próxima transição). */
const FSP={on:true};
Object.defineProperty(THREE.Material.prototype,'forceSinglePass',{configurable:true,
 get(){return this._fspOwn===true||(FSP.on&&(this.depthWrite===false||this.blending===THREE.AdditiveBlending))},
 set(v){this._fspOwn=!!v}});
/* v1 r172: lotes por material (js/86) — as malhas originais dos chunks saem da câmera principal pela camada e ganham a
   camada 3; todo Raycaster do jogo enxerga a 3, então colisão de raio, mira e chão continuam acertando nelas. */
{const RC0=THREE.Raycaster;THREE.Raycaster=class extends RC0{constructor(...a){super(...a);this.layers.enable(3)}}}
