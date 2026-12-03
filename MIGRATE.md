# MIGRATE.md: Coastal Chaos de three r128 → three r187 (WebGL2)

> **Contexto dividido (2026-12-03):** o antigo `CONTEXT.md` virou `CONTEXT-MAP.md` (mapa) + `contexto/*.md` (um arquivo por parte; registro em `contexto/09-registro-v1.md`). Onde este texto citar `CONTEXT.md` §N, procure a seção pelo mapa.

Documento para uma IA executar a migração do jogo inteiro do **three.js r128 (março de 2021)** para a **última estável** (na escrita: **r187**, `three@0.187.0`) e, em seguida, aplicar as otimizações de desenho do [Palermo Drive](https://github.com/EBonura/palermo-drive) que fizerem sentido para um mundo procedural.

Escrito na v1 r86, com o código daquele momento. Antes de começar, confirme no npm se saiu versão mais nova (`npm view three version`). Se saiu, leia as notas das versões novas e ajuste este roteiro.

---

## 0. Antes de tudo: ler e combinar

1. Leia `CLAUDE.md` (regras do projeto: entrega, zip, commit, pré-carga, DEBUG, AUTO, mundos-reflexo, determinismo, LANG_EN, armadilhas). **Tudo continua valendo durante a migração.**
2. Leia o topo do `CONTEXT.md` e o mapa de arquivos (§0b). Leia as seções do sistema antes de mexer nele (§2–§8) e a tabela de shaders (§2b).
3. Leia este arquivo inteiro antes da primeira linha de código.
4. Responder ao José em português (pt-BR).

### Decisões já tomadas pelo José (não rediscutir)
- **Só WebGL2.** Nada de WebGPU (`WebGPURenderer`, TSL, `three/webgpu`) e **nada de fallback para WebGL1**. O celular mais fraco do José tem WebGL2.
  - Motivo, confirmado também pelo Palermo Drive: o `WebGPURenderer` ignora `onBeforeCompile` e não roda `ShaderMaterial` em GLSL, nem no backend WebGL2. Além disso, o WebGPU no Chrome do Linux ainda é instável.
- **Visual:** "parecido já está bom". Texturas, luz e sombra **vão** mudar; a meta é ficar o mais perto possível. Toda mudança visual relevante vai para o José como **print lado a lado (antes | depois)**, e ele aprova antes de continuar.
- **Mecânicas:** todas preservadas, sem exceção (Apêndice A, canais da TV no A2, controles/HUD/física/história/clima no 7e e garantia de cobertura no 7f).
- **Controles (DualSense, toque, teclado), HUD e UX, direção dos veículos, saltos, história, cutscenes, diálogos e clima:** comportamento idêntico (7e). O HUD só muda de leve se o three obrigar.
- **Efeitos:** todos preservados, mesmo que o resultado fique diferente.
- **Objetivo final:** jogo mais leve e otimizado do que hoje, com as técnicas do Palermo Drive adaptadas (Fase 9).

### Regras de ouro da migração
1. **Em degraus, nunca de uma vez.** Cada degrau termina com o jogo rodando nos 5 mundos, sem erro no console, com build + zip + commit + push + §9.
2. **O visual fica travado primeiro** (cor e luz iguais às da r128), e só depois, com aprovação, vem o visual "novo".
3. **Determinismo da seed é sagrado.** A migração não pode mudar a cidade gerada: nenhum `R()` a mais ou a menos, mesma geometria. Isso tem teste (Fase 0).
4. **Zero shader compilado no meio do jogo** (regra da pré-carga). Ao fim de cada degrau, conferir com o embrulho de `renderBufferDirect`.
5. **Arquivo de trabalho:** branch `migrate-r187`. O `main` só recebe o merge de cada degrau aprovado.
6. Ao fim de cada degrau, registrar em `CONTEXT.md` um bloco **"MIGRAÇÃO — degrau X"** no §9 (causa, o que mudou, o que foi testado e o que NÃO foi).

---

## 1. Retrato do jogo hoje (números para orientar o trabalho)

| Item | Valor |
|---|---|
| three | r128, `lib/three/three.min.js` (UMD global `THREE`) |
| Addons | `lib/three/postprocessing/{EffectComposer,RenderPass,ShaderPass,UnrealBloomPass}.js`, `lib/three/shaders/{CopyShader,LuminosityHighPassShader}.js`, `GLTFExporter` baixado sob demanda (`js/26`) |
| Código | 79 arquivos `js/NN-*.js` clássicos (escopo global único), ~4,1 MB, ~32 mil linhas (linhas longas); `css/*.css` 188 KB; `index.html` 120 KB |
| `new THREE.*` | ~2.280 |
| Materiais | 220 MeshBasic, 83 MeshStandard, 63 MeshLambert, 14 Sprite, 10 Shader, 10 LineBasic, 2 Points, 1 Matcap |
| Luzes | 6 Directional, 8 Point, 2 Hemisphere, 1 Ambient, 1 Spot |
| `onBeforeCompile` | **84** em 18 arquivos (mais pesados: `07-agua` 24, `10-cidade-geracao` 13, `08-shopping` 6, `17-veiculos` 4) |
| Chunks substituídos | `begin_vertex` 30, `project_vertex` 24, `color_fragment` 23, `common` 14, `normal_fragment_maps` 11, `emissivemap_fragment` 9, `lights_fragment_end` 8, `aomap_fragment` 8, `tonemapping_fragment` 6, `fog_fragment` 6, `dithering_fragment` 6, `alphatest_fragment` 6, `roughnessmap_fragment` 4, `map_fragment` 4, `fog_*` 3+3+3, `beginnormal_vertex` 2 |
| GLSL legado | `vUv` 41×, `texture2D` 44×, `gl_FragColor` 28× |
| Internos do renderer | `setRenderTarget` 26, `info` 20, `shadowMap.needsUpdate` 17, `compile` 17, `shadowMap.autoUpdate` 13, `getRenderTarget` 10, `state` 9, `capabilities` 8, `getContext` 6, `renderBufferDirect` 4 (embrulhado), `properties` 4 (lê `__webglFramebuffer`), `readRenderTargetPixels` 3, `shadowMap.render` 2 (embrulhado), `setOpaqueSort` 1, `outputEncoding` 1, `copyFramebufferToTexture` 1 |
| Outros usos sensíveis | `BufferAttribute.updateRange` 13×, `.encoding` 3×, `PCFSoftShadowMap` 1×, `isWebGL2` 4×, `CanvasTexture` 118×, `DataTexture` 14×, `InstancedMesh` 47×, `alphaTest` 64× |
| Já otimizado à mão | cache de sombra estática (`SHADOW_CACHE`, js/02), oclusão por consulta na GPU (js/67), culling de rua na CPU (`OCR`, js/71), matrizes sujas (`MXF`, js/71), ordem recortados-depois (`OSORT`, js/71), pular desenho vazio (`LEVE`, js/75), HLOD (js/66), coletáveis instanciados (`PKI`, js/69), HUD barato (js/73), gráfico AUTO (js/72), DEBUG por sistema (js/68), benchmark seletivo (js/70) |

Medido na BC-250 (v1 r73–r75): `Render (envio p/ GPU)` 7–8,8 ms × `Mundo` 3,5 ms, 253 desenhos, ~35 µs por desenho, VRAM de 256 MB estourada (≈ 539 MB estimados). No SwiftShader: 325 desenhos, 99 trocas de shader, 609 uniforms, 1.797 chamadas de estado, 1,7 ms dentro do GL e 6,2 ms de JS. **O gargalo é CPU por desenho e memória de vídeo, não a lógica do jogo.**

---

## 2. O que muda no three entre r128 e r187 (só o que toca este jogo)

| Versão | Mudança | Impacto aqui |
|---|---|---|
| r133 | `alphaTest` vira uniform (`alphatest_fragment`); `Texture.userData` passa a existir | Remendos que mexem em `alphatest_fragment` (6). Armadilha 12 do CLAUDE.md deixa de existir (dá para limpar depois) |
| r144 | Apelidos `*BufferGeometry` removidos | Não usamos (0) |
| r146 | Lambert calculado por pixel | 63 MeshLambert mudam de cara (mais suaves/escuros); remendos em Lambert reavaliados |
| r148 | `examples/js` (addons UMD) removidos | EffectComposer/RenderPass/ShaderPass/UnrealBloomPass/CopyShader/LuminosityHighPass/GLTFExporter precisam vir do pacote (ver §3) |
| r151 | UVs por mapa: `vUv` → `vMapUv`, `vAlphaMapUv`, `vNormalMapUv`… (atributos `uv1`/`uv2` renomeados); chunks `uv_*` reescritos | **O ponto mais trabalhoso:** todo remendo que lê `vUv` dentro de shader embutido quebra (41 ocorrências; separar as de `ShaderMaterial` próprio, que continuam valendo) |
| r152 | Gerenciamento de cor ligado (`ColorManagement.enabled=true`); `outputEncoding` → `outputColorSpace`; `texture.encoding` → `texture.colorSpace` | Todas as cores hex e texturas de canvas mudam de aparência. Travar primeiro (§5, degrau C) |
| r154 | `encodings_fragment` → `colorspace_fragment`; `output_fragment` → `opaque_fragment` | Remendos que procuram esses nomes |
| r155 | Luz física por padrão (`useLegacyLights=false`), removida de vez na r165 | 18 luzes e interiores (`roomLitMat`) precisam de intensidade nova (Directional/Ambient/Hemi: ×π; Point/Spot: distância/decaimento) |
| r158 | `renderer.compileAsync` (usa `KHR_parallel_shader_compile`) | Pré-carga mais rápida e sem travar (§9) |
| r159 | `BatchedMesh`; `BufferAttribute.updateRange` → `addUpdateRange`/`updateRanges` | 13 usos de `updateRange`; BatchedMesh entra na Fase 9 |
| r160 | `build/three.js` e `three.min.js` (UMD) removidos: só módulo ES | Bundle global próprio (§3) |
| r163 | WebGL1 removido | Sem impacto (decisão: só WebGL2); `isWebGL2` (4) vira sempre verdadeiro, pode limpar |
| r165 | `useLegacyLights` removido | Intensidades já precisam estar convertidas |
| r169–r175 | Ajustes em sprites, instâncias (`InstancedMesh` com morph, contagem) e PMREM | Reconferir sprites (área protegida) |
| r178 | Fórmulas de blending corrigidas | Aditivos (glow, neon, esteira) podem mudar de força |
| r182 | Mapeamento de sombra do WebGLRenderer reescrito; `renderer.info` passa a contar o passe de sombra | `SHADOW_CACHE` (lê `__webglFramebuffer`, copia profundidade), `ensureChunkShadowCasters`, embrulho de `shadowMap.render` (DEBUG), números do AUTO/benchmark |
| r183 | `ReversedDepthFuncs`, `biasNode` (WebGPU), IBL em Lambert/Phong, `decompose`/`invert` mais rápidos | Profundidade invertida é opcional (§9) |
| r184 | `compileAsync` não bloqueante; fallback do `WEBGL_multi_draw`; render target no espaço de cor de trabalho | BatchedMesh seguro em celular sem a extensão |
| r185 | Tamanho de mapa de sombra dinâmico; menos lixo nos UBOs; frustum mais rápido | Troca de qualidade de sombra pelo AUTO fica mais simples |
| r186 | `PCFSoftShadowMap` removido; blending MIN/MAX; `resetState()` | 1 uso de PCFSoft → `PCFShadowMap` (com `shadow.radius`) ou VSM; testar a cara |

Coisas que **não** mudam (a migração continua dependendo delas): `onBeforeCompile`/`customProgramCacheKey`, `renderBufferDirect(camera,scene,geometry,material,object,group)`, `setOpaqueSort`, `renderer.properties`, `Sprite`/`SpriteMaterial`, `InstancedMesh.instanceColor`, `Layers`, `Fog`. Confira mesmo assim a cada degrau, porque são partes internas.

---

## 3. Arquitetura alvo: o three NOVO carregado como global

**Não existe fallback nem convivência com o three velho.** O jogo passa a rodar só no three novo, e todo código que depender do r128 é reescrito (remendos de shader, luzes, cor, sombras, partes internas). O que se mantém é só a *forma de carregar*: o three novo empacotado num arquivo que o publica no `window` como `THREE`, porque o jogo é feito de scripts clássicos com um escopo global único (armadilha 0). Converter os 79 arquivos em módulos ES não faz parte da migração: seria uma reescrita de estrutura sem ganho de desempenho, e pode ser feita depois, se o José pedir. Arquivo do bundle (só o three r187 e os addons novos):

```js
// tools/three-bundle/entry.js
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';
import { LuminosityHighPassShader } from 'three/addons/shaders/LuminosityHighPassShader.js';
const THREE = Object.assign({}, T, { EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, OutputPass, CopyShader, LuminosityHighPassShader });
window.THREE = THREE;
```

```sh
# tools/three-bundle/build.sh  (npm e esbuild passam pelo proxy da sessão)
npm i three@0.187.0 esbuild --no-save
npx esbuild tools/three-bundle/entry.js --bundle --minify --format=iife --target=es2019 --outfile=lib/three/three.r187.js
```

- `index.html`: trocar as 7 tags de `lib/three/*` por `lib/three/three.r187.js` (com `?v=`), **antes** de `js/00-carga.js`.
- `GLTFExporter`: um segundo bundle `lib/three/gltf-exporter.r187.js` (`window.THREE.GLTFExporter = …`), baixado sob demanda como hoje (`glbLoadExporter` em `js/26`).
- `Object.assign({}, T, …)` deixa o `THREE` mutável. O jogo já pendura coisas no `THREE` em alguns lugares; conferir com `grep -n "THREE\.[A-Za-z]*=" js/*.js`.
- Guardar `tools/three-bundle/` no git. O `lib/three/three.min.js` e os addons r128 **saem do jogo** no degrau em que o bundle novo entra (cópia só em `backup/three-r128/` para consulta; nunca carregados).
- **Builds desktop/APK:** o EXE/AppImage (Electron) e o APK carregam a pasta inteira, então o arquivo novo vai junto. Mesmo assim, conferir `sw.js`/`pwa.js` (lista de cache) e os scripts de `tools/desktop/` e `APK.md`. O `?v=` resolve o cache do navegador.
- O mesmo caminho de bundle serve para **qualquer** versão intermediária (r136, r150, r151…). Use-o desde o degrau A, mudando só o número.

### 3b. Tudo local, sem internet (pedido do José)
- O three novo e **todos** os addons ficam dentro do jogo, em `lib/three/`. Nenhuma dependência de CDN ou de rede para rodar (web local, PWA offline, APK, EXE, AppImage).
- Gerar com `sh tools/migrate/three-bundle.sh <versão npm>` (ferramenta da migração, guardada no repositório). Ela produz `lib/three/three.rNNN.js` (three + EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, CopyShader, LuminosityHighPassShader, OutputPass) e `lib/three/gltf-exporter.rNNN.js`.
- O `npm i` acontece só na hora de gerar o bundle (máquina de quem migra). O jogo entregue não baixa nada.

### 3c. Exportador GLB (fundamental, não pode faltar)
- **Onde:** `js/26-pocas-monitor-bench.js` (`glbLoadExporter`, `THREE.GLTFExporter().parse(root,…,{binary:true,onlyVisible…})`), botões **.GLB CIDADE / ÁREA / INTERIOR** no MONITOR. Ajustes próprios (r78: `emissiveFactor` limitado a 0..1; instâncias dos coletáveis `PKI` puladas).
- **Na migração:** o exportador vem do bundle `lib/three/gltf-exporter.rNNN.js`, carregado sob demanda no 1º clique (como hoje), **local**. Ele usa as mesmas classes do `window.THREE` (o bundle troca `import 'three'` por `window.THREE`), senão o `instanceof` falha e o exportador ignora malhas.
- **Teste em cada degrau:** exportar CIDADE, ÁREA e INTERIOR e abrir o `.glb` (Blender ou `npx gltf-validator`): geometria, cores, materiais emissivos e sem erro. O exportador novo grava `KHR_materials_*` e espaço de cor: conferir se o arquivo continua abrindo onde o José usa.

---

## 4. Fase 0: gabarito (antes de trocar qualquer coisa)

Sem gabarito não há como dizer "ficou parecido". Esta fase **não muda o jogo**.

### 4.1 Prints de referência (`tools/migrate-snap.js`, novo, Node + Playwright)
- Chromium headless `--use-gl=swiftshader --enable-webgl --ignore-gpu-blocklist`, viewport 960×540 (e uma rodada em 1280×720).
- Antes de cada captura, travar: `DN.tod` (hora), `updateDayNight(0,true)`, clima sem chuva (ou chuva fixa nas vistas de chuva), `callOK=()=>false` (celular não toca), `CHEAT.hp=true`, trânsito e pedestres **congelados** (chamar `updatePeds`/`update` com `dt` fixo um número fixo de vezes, ou usar as chaves do DEBUG `DBGK` para congelar), câmera fixada por embrulho de `updateCamera` (ver os testes da sessão em `CONTEXT.md` §9 r74–r86).
- **Vistas** (cada uma com posição/alvo de câmera fixos e salvos em `tools/migrate-views.json`):
  - Seeds de referência: 716540 (padrão), 473195072, 2812765640, 4242, 99, 635537, 2976794230, 653267, 509166.
  - Por seed: centro, rua com prédios (paralaxe de janela), praia + foz + farol, rio com lanchas e esteira, ponte levadiça, pedágio, roça/milharal, parque com trevo, posto, cassino por fora.
  - Horas: 08:00, 13:00, 18:30 (pôr do sol), 23:00.
  - Mundos: Sunset Shores, Synthwave, Mundo Invertido, Point Haze, Backrooms.
  - Interiores com palco: danceteria, cassino, banco, shopping (loja), motel, prisão, casa segura, assalto.
  - Personagens: 2D, 2.5D e 3D (`S.char3d`, `S.sprite8`), de perto (jogador, pedestre, moto, jet ski, paraquedista).
  - Carros: sedã, viatura (vidro), conversível, moto, lancha, jet ski, Vortex; carcaça queimando.
  - Presets: LOW, MEDIUM, HIGH e AUTO.
- Salvar em `migrate/gabarito/<vista>.png`, fora do zip (`.gitignore`), mas guardar um `.tar` em `/mnt/project-files/entregas/` para não perder.

### 4.2 Diferença de imagem (`tools/migrate-diff.py`, novo, Python + Pillow)
- Para cada vista: % de pixels que diferem > 8/255 e > 32/255, e uma imagem de diferença.
- Montar **lado a lado** (antes | depois | diferença) em `migrate/lado-a-lado/*.jpg`. É isso que vai para o José.
- Referência do Palermo Drive: com mudança só de ordem de desenho, até ~7% > 8/255 e 0,08% > 32/255 já é "invisível a olho". Para a migração, aceitar diferença maior e decidir pelo olho do José.

### 4.3 Determinismo da seed (`tools/migrate-seed.js`, novo)
Para as 9 seeds, gerar a cidade e gravar um hash de:
- `city.rects`, `city.info` (tipos de lote), `colliders` (caixas arredondadas a 1 cm), `city.bridges`, `city.dbs`, pedágios (`tollChoose()`), `city.riv`, posições de árvores e postes, `JET.spots`, `LUCK.clov`;
- uma soma das posições de vértice de cada `ch.group`, arredondada.

Rodar de novo a cada degrau: **o hash não pode mudar.** Se mudar, alguém consumiu `R()` diferente: achar e corrigir antes de seguir.

### 4.4 Métricas
- **Benchmark seletivo** (`js/70`, BSEL) completo, nas seeds 716540 e 2812765640 (benchmark mobile), exportado em `.txt`.
- **DEBUG:** "CPU POR SISTEMA", "RENDER POR DENTRO" e "CHAMADAS GL" (`js/68`), num ponto fixo de cada vista principal.
- **Shaders compilados no jogo:** embrulho de `renderer.renderBufferDirect` contando programas novos depois do loading, andando 2 minutos por um trajeto fixo (centro → praia → rio → roça) em 2D/2.5D/3D, nos 3 mundos. Meta: 0.
- **Memória:** `renderer.info.memory` e o VRAM estimado do MONITOR.
- **z-fight:** `tools/zfight-detector.js`, com meta 0 conflitos.

Entrega da Fase 0: só ferramentas e gabarito. Commit "migração: fase 0 (gabarito)", sem mudar o `BUILD_TAG`.

---

## 5. Degraus da troca (cada um jogável e entregue)

Em todo degrau, o processo é sempre o mesmo:
1. Gerar o bundle da versão do degrau (§3) e trocar a tag no `index.html`.
2. Abrir o jogo e ler o console. Os erros de shader do three dizem a linha do shader montado: procurar no remendo correspondente.
3. Corrigir até não haver erro e o jogo rodar nos 5 mundos.
4. Rodar o gabarito (4.1), a diferença (4.2), o determinismo (4.3) e as métricas (4.4).
5. Teste de fumaça das mecânicas (Apêndice A).
6. Fazer `sh tools/nova-build.sh rN`, refazer `backup/anterior/`, registrar no §9, commit + push, zip `ccss.zip` e mandar para o José com a lista de arquivos.
7. Nos degraus com **PARADA** abaixo, mandar o lado a lado e esperar o "ok" do José.

### Degrau A: r128 → r136 (aquecimento)
- Só a troca do bundle. Ajustar `alphaTest` (uniform na r133) nos remendos que mexem em `alphatest_fragment`.
- **Teste:** praticamente nenhuma diferença visual. Aqui se valida o caminho do bundle, do zip e das builds desktop.

### Degrau B: r136 → r151 (UVs e chunks)
1. Listar todo `onBeforeCompile` (`grep -n "onBeforeCompile" js/*.js`) e montar em `migrate/remendos.md` uma tabela: arquivo, função ou material, chunk que substitui e variáveis que lê (`vUv`, `vNormal`, `vViewPosition`, `transformed`, `diffuseColor`, `totalEmissiveRadiance`, `reflectedLight`, `outgoingLight`, `geometryNormal`…).
2. Para cada `vUv` dentro de shader embutido, trocar pelo nome novo conforme o mapa usado (`vMapUv` para `map`, `vNormalMapUv`, `vAoMapUv`, `vEmissiveMapUv`…). Se o material não tem mapa e o remendo precisa de UV, declarar um varying próprio (`vCcUv`) e preencher em `begin_vertex` com `uv`. **Não depender de `vUv` existir.**
3. Conferir cada chunk substituído: o texto de busca do `.replace()` precisa existir na versão nova. Escrever um verificador (`tools/migrate-chunks.js`) que, para cada material com remendo, compila e confere que **todo** `.replace` encontrou o alvo (contar ocorrências antes e depois). Remendo que não acha o alvo falha calado e o efeito some: é o erro mais traiçoeiro da migração.
4. `BufferAttribute.updateRange` (13 usos): trocar por `attr.clearUpdateRanges(); attr.addUpdateRange(start,count)` (existe desde a r159; aqui ainda vale o antigo, mas já deixar um adaptador `ccUpdRange(attr,start,count)` para os dois).
5. Prioridade de conferência, do mais usado ao menos: água (`js/07`: rios, mar, ondas, cáusticas, foz, `WTR_GLSL`), fachadas/janelas/paralaxe e surf (`js/10`, `js/07` `surfPatch`), asfalto e calçadas (`js/04`, `js/11`), vidros e lataria dos carros (`js/17`: `CAR_GLASS_GLSL`, `carArchMerge`), LOD com dither (`js/12`, `lodDitherPreload` em `js/72`), shopping (`js/08`), postes e luz (`js/13`), sprites (`js/16`: área protegida), PBR (`js/64`), HLOD (`js/66`), coletáveis (`js/69`), marcas de pneu (`js/62`), backrooms (`js/44`), cheats/visuais (`js/38`).
- **PARADA:** lado a lado das vistas principais. Esperado: quase igual.

### Degrau C: r152 (cor) com o visual TRAVADO
- Logo após criar o renderer (`js/02-render.js`):
  ```js
  THREE.ColorManagement.enabled = false;           // cores hex como na r128
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // saída como a r128 sem outputEncoding sRGB (conferir o que a r128 usava: hoje há 1 `outputEncoding`)
  ```
  e `texture.colorSpace = THREE.NoColorSpace` onde hoje não há `encoding`. Os 3 usos de `.encoding` viram `.colorSpace` com o equivalente.
- Remendos que procuram `encodings_fragment`/`output_fragment` passam a procurar `colorspace_fragment`/`opaque_fragment` (o nome mudou na r154: fazer o verificador aceitar os dois enquanto o degrau não chega lá).
- **Teste:** diferença mínima contra o gabarito. Se divergir, a cor não está travada direito: achar antes de seguir.

### Degrau D: r155 (luz física) com o visual TRAVADO
- Na r155–r164 existe `renderer.useLegacyLights = true`: usar só para atravessar o degrau e conferir o gabarito.
- Converter de vez (antes da r165):
  - Directional, Ambient e Hemisphere: `intensity *= Math.PI`.
  - Point e Spot: definir `decay` e `distance` de forma explícita. O padrão novo é `decay=2`, inverso do quadrado; o antigo era `decay=1`. Calibrar contra o gabarito, interior por interior (`roomLitMat`, luz com penumbra).
  - Luz dos postes (`updateNearbyLampLights`, `lampLighting`, `lampCount`), faróis (`updateHeadlights`, `HEAD.spot`), luz de explosão (`boomLight`), raios e o sol/lua do ciclo dia/noite (`updateDayNight`): todos calibrados.
- **PARADA:** lado a lado de dia, no pôr do sol e à noite, nos interiores com palco e nos 3 mundos-reflexo. É o degrau com maior chance de ficar diferente.

### Degrau E: r160 → r163 (sem UMD e sem WebGL1)
- O bundle já resolve a falta de UMD (§3).
- Limpar os caminhos `isWebGL2` (4) e qualquer `if(!gl2)`, porque agora é sempre WebGL2. Manter a mensagem de "aparelho sem WebGL2" (o three já recusa).
- A oclusão da `js/67` usa `gl` direto (consultas de oclusão do WebGL2): conferir.

### Degrau F: r164 → r181
- r165: tirar `useLegacyLights`, que a essa altura precisa estar convertido.
- r169–r175: conferir sprites (atlas 2D, `atlas8Tex`/`atlas8Shared`/`atlas8Proxy`, `PICK8`, `onBeforeRender` do proxy). **Área protegida (armadilha 8):** se um sprite sumir, diagnosticar antes de trocar material.
- r178: aditivos (glow dos coletáveis, neon, esteira `js/76`, faróis, `M.wave`): reconferir a força.

### Degrau G: r182 (sombras reescritas)
É o degrau mais arriscado no código, porque o jogo mexe nas partes internas da sombra.
- `SHADOW_CACHE` (`js/02`): lê `renderer.properties.get(rt).__webglFramebuffer` e copia cor+profundidade. Conferir se os nomes internos e o formato do mapa (profundidade/cor, `DepthTexture`) continuam iguais. Se não continuarem, refazer com a API pública. Na r185 existe tamanho de mapa dinâmico. O Palermo Drive faz exatamente esse cache (ver §9 e o `engine-lean.js` dele) já na r187: usar como referência.
- `ensureChunkShadowCasters` e `SHADOW_SIZE_CUT` (`js/12`), sombras de poste (`optPoleShadows`), sombras detalhadas (`optDetailedShadows`), qualidade (`shadowQuality`) e distância (`shadowDistance`, AUTO).
- `renderer.shadowMap.render` embrulhado no DEBUG (`js/68`, `dkrInstall`): conferir.
- `renderer.info` passa a contar o passe de sombra. Ajustar o MONITOR, o DEBUG ("desenhos") e o AUTO, senão o AUTO acha que piorou e corta qualidade sem motivo.
- `PCFSoftShadowMap` (1 uso; removido na r186): trocar por `PCFShadowMap` com `shadow.radius` ou `VSMShadowMap`, o que ficar mais parecido.
- Camada 2 (OCR) ainda projeta sombra (`sun.shadow.camera.layers.enable(2)`): conferir.
- **PARADA:** lado a lado de sombras (meio-dia, fim de tarde, poste à noite, interior).

### Degrau H: r183 → r187
- Limpezas finais. Conferir `resetState()` caso algum código desenhe fora do three: oclusão e LEVE.
- `MXF` (`js/71`) embrulha `Object3D.prototype.updateMatrixWorld`. Na versão nova o método tem outra forma (`matrixWorldAutoUpdate`, `updateWorldMatrix`). Reescrever o MXF em cima da versão nova ou trocar por `matrixAutoUpdate=false` + `matrixWorldAutoUpdate` onde fizer sentido. Medir antes e depois com o DEBUG.
- `OSORT` (`setOpaqueSort`): a função de comparação padrão do three mudou de nome/campos? Copiar a da r187 e acrescentar a chave "recortado depois", como o `cutoutsLast` do Palermo Drive.
- `LEVE` (`renderBufferDirect`): conferir as condições de "desenho vazio" com a assinatura nova.
- **PARADA:** gabarito completo, todas as vistas, com o visual ainda travado.

---

## 6. Destravar o visual (opcional; só com o "ok" do José)

Depois do degrau H, oferecer ao José, **uma coisa de cada vez e com lado a lado**:
1. Gerenciamento de cor ligado (`ColorManagement.enabled=true`, saída sRGB, texturas de canvas em `SRGBColorSpace`) e paletas recalibradas (neon, Synthwave, Invertido, pele).
2. Tone mapping AgX ou Neutral no lugar do atual.
3. IBL de `scene.environment` (céu) em Lambert e Standard: reflexo do céu nos carros e na água sem custo por luz.
4. Lataria dos carros em `MeshPhysicalMaterial` com clearcoat (só HIGH, se o AUTO permitir).
5. Material retrorrefletivo nas placas de trânsito (r186).

Cada item recompila shader, então só pode ser trocado em transição (regra do AUTO) e precisa entrar na pré-carga.

---

## 7. O que não pode quebrar (checagens por sistema)

Para cada item: onde mora, o que conferir e como.

| Sistema | Onde | Conferir |
|---|---|---|
| Pré-carga | `js/56-precarga.js` (`preKeep`, `renderer.compile`), `charPreload3D`, `warmCityGPU`, `lodDitherPreload` | 0 programas compilados no jogo (4.4). Na Fase 9, passar para `compileAsync` |
| DEBUG | `js/68` (`DBGK_DEF`, `DBGK_PROF`, `dkWrap`, render por dentro, chamadas GL) | Toda chave some/congela e volta igual; números batem |
| AUTO | `js/72` (`AUTO_RUNGS`, `AUTO.resQ`, memória por aparelho `ccss_auto`) | Escada aplicada; nada que redimensione o canvas depois do desenho; sombras só em transição |
| Benchmark | `js/26`, `js/70` (BSEL) | Roda completo, exporta `.txt`, perfis = Gráficos |
| Sprites/personagens | `js/16`, `js/49` (`C3_VS`/`C3_FS`, ragdoll, `uRide`), `js/50` (pets) | 2D, 2.5D e 3D, pedestres, jogador, pilotos (`RIDERS`, `CONVR`, `BEDR`, `RBR`), paraquedista |
| Água | `js/07` (`WTR`, `waterPatch`, `aqWaveMask`, cáusticas, foz), `js/76` (esteira) | Mar, rios, canais, piscinas, poças (`js/26`), esteira, Point Haze |
| Carros | `js/17` (`carParts`, `CAR_GLASS_GLSL`, `carArchMerge`, LOD instanciado), `js/20` (`writeInstances`, rodas instanciadas) | Vidro por mundo e hora, paralaxe, carcaça, neon embaixo, faróis |
| Cidade | `js/10`, `js/11` (`buildChunk`, `MB`, `neonDN`), `js/12` (LOD, culling), `js/66` (HLOD), `js/67` (oclusão), `js/71` (OCR) | Fachadas, janelas, paralaxe, luz noturna, LOD dither, z-fight |
| Pós-processamento | `js/02` (EffectComposer + UnrealBloom + lente), `js/45` `render()`, `SLOWFX`, modo foto (`canvas.style.filter`, armadilha 11) | Bloom à noite/Synthwave/shopping/backrooms, lente |
| Interiores | `roomStageLocalTick`, `roomLitMat`, `casinoBuild` (cassino e boate, armadilha 14) | Luz, palco, armas dentro (armadilha 2) |
| Online | `online/api.php`, `ONLINE`, `netTick` | Não depende do three, mas os carros/peds de rede (`c.net`, `p.net`) aparecem |
| Ferramentas | `tools/tvcat-capture.js`, `tools/zfight-detector.js`, `tools/nova-build.sh`, exportar GLB | Rodam com o bundle novo |

### 7b. Luz e sombra dos personagens (mecânica obrigatória, sprites e boneco 3D)
Os sprites são área protegida (armadilha 8) e o jeito de desenhar vai mudar, mas **a mecânica tem que continuar**: o personagem acende e escurece conforme o ambiente.
- **Onde:** `actorLighting`/`actorLighting0` (`js/16-sprites-peds.js`), chamado no `onBeforeRender` dos sprites feitos por `makeActorLitSprite`. A cor do `SpriteMaterial` é multiplicada pela luz calculada na CPU.
- **O que ela soma hoje:**
  - céu (`hemi.color × hemi.intensity × .65`);
  - sol (`sun.color × sun.intensity`) atenuado por **sombra real**: `actorCovered` lança raio contra os colisores/prédios do pé e da cabeça até o sol, com meia sombra na borda e transição de ~0,25 s;
  - sombra das nuvens (`csShadeAt`);
  - postes próximos (`nearLampLights`, queda quadrática);
  - luz própria dos interiores: Backrooms (`brLightAt` + piscar `BR.flick`) e shopping (`mallLightAt`);
  - mínimo de 0,025 e suavização exponencial.
- **Boneco 3D** (`js/49`, `C3_VS`/`C3_FS`, `c3Perturb`): conferir que continua recebendo o mesmo tipo de luz (sol, sombra, poste, interior, noite) e a sombra no chão (`pedShadowTick` instanciado e sombra do sol).
- **Na migração:**
  - Degrau D (luz física): as leituras de `sun.intensity`/`hemi.intensity` (13 no código) passam a valer ×π. Dividir por `Math.PI` nessas contas (ou guardar uma "intensidade de jogo" à parte), senão personagem e efeitos estouram de claro.
  - Degrau C (cor): a cor do `SpriteMaterial` também passa pelo gerenciamento de cor quando ele for ligado.
  - Teste com print: o mesmo personagem ao sol, na sombra de um prédio, sob nuvem, sob poste à noite, no shopping e nas Backrooms, antes e depois, nos modos 2D, 2.5D e 3D.

### 7c. Efeitos visuais que precisam continuar existindo (mesmo diferentes)
Fonte: tabela §2b do `CONTEXT.md`. Cada efeito precisa existir no fim, com a mesma chave para desligar. Conferir por print:
- **Vidro e reflexo:**
  - vidro dos carros (`CAR_GLASS_GLSL`: reflexo do céu, teto de luminância de manhã, paralaxe de interior, por mundo e hora);
  - reflexo do céu na lataria e "chapisco" da pintura;
  - vidro nítido das fachadas (`fwCrisp`);
  - **reflexo de dia nas janelas** (céu + silhueta de prédios + brilho do sol) e **cômodo por trás do vidro (interior mapping/paralaxe, v4 r8)**, que liga no HIGH e tem limites de ângulo e distância;
  - reflexo nas poças e no asfalto molhado (`renderReflection`, `WET`, brilho do sol/lua e da cidade no reflexo).
- **Água:**
  - ondas direcionais, reflexo do céu, brilho do sol, cáusticas;
  - foz, foam e linhas do BAIXO (`aqWaveMask`);
  - esteira das embarcações (`js/76`);
  - Point Haze.
- **Cidade:**
  - atlas de janelas (8 faixas) e luzes das janelas por prédio;
  - brilho pintado de janelas e placas;
  - neon com núcleo quente, zumbido e falha;
  - PBR (asfalto, calçada, areia, tijolo, reboco, concreto e atlas de canvas);
  - grão em superfícies sem textura;
  - bueiros e faixas gastas;
  - manchas e trilhas na grama;
  - texturas de areia, asfalto e prédios;
  - LOD com dither, HLOD;
  - sombras das nuvens no chão e nuvens com volume (1×/2×/4×, nuvem de chuva).
- **Personagens e bichos:**
  - boneco PS1 com contorno e pés escuros;
  - ragdoll;
  - cães e gatos 3D/2.5D;
  - barro no carro;
  - poço do metrô.
- **Câmera e pós:**
  - lente de velocidade acima de 80 km/h (FOV, barril, borrão radial, aberração, vinheta);
  - bloom;
  - modo foto e especiais (`SLOWFX`, `canvas.style.filter`);
  - vista do outro lado da arma de portais.
- **Mundos-reflexo:** cada efeito acima no Synthwave e no Mundo Invertido com o clima de cada um (regra dos mundos-reflexo). Point Haze e Backrooms onde fizer sentido.

### 7d. Travas e regras de jogo (não são gráficas, mas não podem mudar)
- **História:** `storyOK`/`storyLocked`, checkpoints `MCP_STAGES`, delimitações da missão 1 (`CONTEXT.md`).
- **Bloqueios:** `eventLock()` (morte, paraquedas, eventos); `CHEAT.used` bloqueia o save.
- **Interiores com palco** (`roomStageLocalTick`, armadilha 2): armas, luz e rádio de cena lá dentro.
- **Determinismo da seed** (4.3).
- **Online:** `p.net`/`c.net` respeitados no dano.

Como a migração não deveria tocar em nada disso, basta o teste de fumaça (Apêndice A). Mas qualquer código reescrito que chame essas funções precisa continuar chamando.

### 7e. Jogo, controles, interface e plataforma (comportamento idêntico)
A migração troca o motor gráfico. **Nada disto pode mudar de comportamento.** Mudança visual sutil no HUD só se o three obrigar, e com print para o José.

| Área | Onde | Regra |
|---|---|---|
| **Controle DualSense/Xbox** | `js/25-controle.js` (`padPoll`, `PAD`, layout ✕0 ○1 □2 △3…, armadilha 9), `padNavFocus` nos menus, vibração | Mesmos botões, mesmo "segurar" (`B[i]`), menus navegáveis, roda de armas no controle |
| **Toque (celular)** | `js/30-toque-missoes.js`, `css/03-hud-toque.css`, roda fixa no toque, `#rotatePhone` | Mesmos botões, posições e gestos; nada de tela preta ao girar |
| **Teclado e mouse** | `js/24-camera-input.js` | Mesmas teclas (F3, mira, câmeras) |
| **HUD e UX** | `index.html`, `css/*.css`, `js/27-ui.js`, `js/45-atualizacao-hud.js`, `js/73-hud-barato.js` (`HUDW`), minimapa e mapa (`js/15`), celular (`js/19`), menus, TV, MONITOR, DEBUG | O HTML/CSS não depende do three: **não reescrever**. Só os pontos que leem o renderer (MONITOR, DEBUG, minimapa que lê a cena) |
| **Otimizações de celular** | `MOB_LITE`, gráfico AUTO (`js/72`), `setPixelRatio`/`AUTO.resQ` (redimensionar só antes do desenho, nunca depois: "tela preta piscando", r73), minimapa a 10 Hz, perfis LOW/MED/HIGH, `audioHostPause` (APK) | Manter todas. Medir de novo no celular e na BC-250 (VRAM 256 MB) |
| **Direção dos veículos** | física em `js/20-tv-fisica-carros.js` (`carVsCar`, passo dos veículos), `js/45` (laço de física), tipos e números em `js/17` (`VT`), moto, barco, hover (Vortex), helicóptero, avião, skate, jetpack | **Não mexer nos números.** O three só entra como `Vector3`/`Quaternion`/`MathUtils`, que continuam iguais. Teste: mesma reta, mesma curva, mesma frenagem (tempo e distância) antes e depois |
| **Saltos e rampas** | `rampTick` (`js/30`), `airY`/`airV`, rampas da ponte levadiça, paraquedas (`js/22`), ragdoll | Mesma altura e distância de salto na mesma rampa (medir com `airY` máximo) |
| **História, cutscenes e diálogos** | `js/29` (`prologueSwitch`/`prologueCutTick`/`prologueStage`), `js/35`/`js/46` (missões, `MCP_STAGES`), caixa de diálogo com `charPortrait`, `actorShowNow` (armadilha 3), `recordsAdd`, câmera de cutscene | Jogar a história do começo ao fim (ou pelos checkpoints) e conferir cada cutscene e diálogo |
| **Clima dinâmico** | `js/14-clima-policia.js` (`updateWeather`), chuva (partículas), tempestade, raios (luz), névoa, nuvens (shader + sombra), poças (`js/26`), dia e noite (`updateDayNight`) | Mesmo ciclo e as mesmas transições; luzes recalibradas no degrau D |
| **Áudio** | `js/23`, `js/63` (motor), rádio de cena, sirene por distância | Não depende do three: não mexer (só conferir que posição/distância continuam certas) |
| **Save e compatibilidade** | `js/28`, `js/37` (`buildSave`/`applySave`, `saveVersionCompatible`) | Saves de antes da migração abrem depois |
| **Online** | `js/39`, `online/api.php`, `tools/desktop/server.cjs` | Mesmo protocolo; carros e peds de rede aparecem |
| **Idiomas** | `js/41`, `js/42` (`LANG_EN`, `translatePlain`) | Texto novo só se houver, com entrada EN |
| **Plataformas** | PWA (`sw.js`, `pwa.js`), APK (`APK.md`), EXE/AppImage com Chromium (`RELEASES.md`) | Testar a carga do bundle novo nas 3 plataformas |

### 7f. Garantia de que nada ficou de fora (para a IA executora)
O código será relido arquivo por arquivo. Para não depender só de memória:

1. **Inventário antes e depois** (`tools/migrate-inventory.js`, novo): na carga do jogo, listar todas as funções e variáveis globais (`Object.keys(window)` filtrado + `grep -ohE "^(async )?function [A-Za-z_$][A-Za-z0-9_$]*" js/*.js`), as chaves de `DBGK_DEF`, os canais de `TVCAT`, as entradas de `LANG_EN`, as opções de `S` e os degraus de `AUTO_RUNGS`. Gravar em `migrate/inventario-r128.json` na Fase 0 e comparar a cada degrau. **Sumiu algo = parar e explicar.**
2. **Planilha de arquivos** (`migrate/arquivos.md`): os 79 `js/*.js`, o `index.html` e os `css/*.css`, cada um com status (não toca no three / revisado sem mudança / alterado no degrau X) e o que mudou. Arquivo que não usa `THREE`, `renderer`, `scene` nem shader é **lido** para confirmar e **não é reescrito**.
3. **Regra de ouro da reescrita:** reescrever só o que o three novo exige ou o que a Fase 9 otimiza. Lógica de jogo (física, IA, missões, economia, controles, HUD, áudio, rede, save) **não se reescreve "aproveitando"**: qualquer mudança nela é um bug até prova em contrário.
4. **Teste automático de comportamento** (`tools/migrate-behavior.js`, novo, rodando direto as funções como manda o `CLAUDE.md`):
   - carro acelerando 5 s numa reta fixa (posição e velocidade finais);
   - frenagem;
   - curva com volante fixo;
   - salto na rampa (`airY` máximo, distância);
   - moto, barco e Vortex;
   - pedestre andando 10 s;
   - trânsito 30 s.

   Resultado em números. **Antes e depois têm que bater** (tolerância de ponto flutuante).
5. Cada PARADA inclui: inventário sem perdas, planilha de arquivos em dia, teste de comportamento igual e o lado a lado visual.

### 7g. Varredura do projeto inteiro (todas as pastas)
Pedido do José: **todos os arquivos do projeto** revisados e adequados ao three novo, sem exceção. A planilha `migrate/arquivos.md` (7f) cobre:
- `index.html`, `css/*.css`, `js/*.js` (todos os 79), `lib/three/*` (sai o r128, entra o bundle), `sw.js`/`pwa.js`/`manifest.webmanifest` (cache e offline);
- `tools/` (todas as ferramentas que rodam o jogo: `tvcat-capture.js`, `zfight-detector.js`, `nova-build.sh`, `desktop/` (Electron: `main.cjs`, `preload.cjs`, `server.cjs`), benchmark e as próprias `tools/migrate/*`);
- `online/` (`api.php`: não usa three, só conferir), `hospedagem/` (`index.php`), wrapper do APK (`APK.md`, `RELEASES.md`);
- documentos que citam "three r128" (`CLAUDE.md`, armadilha 12, `CONTEXT.md`, `README.md`, `ITCHIO.txt`), atualizados no fim;
- `locale_en_catalog.json`, `peds.json`, `tex/`, `radios/`, `appicons/`, `tvcat/`: sem código three, conferir só o que é carregado como textura/imagem (espaço de cor).

Comando para não esquecer nada: `grep -rIl --exclude-dir=.git --exclude-dir=backup --exclude-dir=migrate -i "three\|THREE\.\|renderer\.\|onBeforeCompile\|ShaderMaterial" .`

### 7h. Ferramentas da migração (guardadas no repositório)
Tudo em `tools/migrate/`, para retomar se a sessão acabar ou algo quebrar no meio:
- `three-bundle.sh`: gera o three local de qualquer versão;
- `snap.cjs`: gabarito de prints + inventário + hash da seed + teste de comportamento (`node tools/migrate/snap.cjs <rótulo> views,worlds,inv,seed,beh`);
- `diff.py`: lado a lado + % de diferença (`python3 tools/migrate/diff.py r128 r136`);
- `remendos.cjs` → `remendos.md`: inventário dos 84 remendos de shader;
- `PROGRESSO.md`: diário da migração (degrau atual, o que falta, decisões), **atualizado a cada etapa**.

A cada etapa com algum arquivo pronto vai um zip para o José, **mesmo que o jogo ainda não abra**, como marco daquele ponto. O estável de referência é o **v1 r86** (`ccss-v1-r86-stable.zip`, commit `26b9761` no `main`).

---

## 8. Riscos conhecidos e como lidar

| Risco | Sinal | O que fazer |
|---|---|---|
| Remendo que não achou o chunk | Efeito some sem erro | Verificador de `.replace` (degrau B, item 3) a cada degrau |
| Cor/luz diferente | Diferença alta em todas as vistas | Travar (degraus C/D) e só destravar com aprovação |
| Sombra quebrada | Sombra piscando, dupla ou sumindo | Degrau G; desligar o `SHADOW_CACHE` (`enabled=false`) para isolar |
| Sprite sumindo | Personagem invisível | Área protegida: diagnosticar (layers, `alphaTest`, proxy) antes de trocar material |
| Shader compilando no jogo | Engasgo ao ver algo pela 1ª vez | Embrulho de `renderBufferDirect`; acrescentar na pré-carga |
| Seed mudou | Hash diferente (4.3) | Achar quem consome `R()` (provável: geometria nova que usa `Math.random`/`R` na construção) |
| AUTO cortando à toa | Qualidade cai sem motivo | `renderer.info` com sombra (r182): ajustar a leitura |
| VRAM | Placas com pouca memória (BC-250: 256 MB) travando | Fase 9 (memória) e uma opção "VRAM baixa" se preciso |
| Builds desktop/APK | Tela preta no EXE/AppImage/APK | Conferir caminho do bundle e o `?v=`; Electron usa Chromium (sempre WebGL2) |

Voltar atrás: cada degrau é um commit no `main`. Se um degrau der problema depois de entregue, fazer `git revert` dele e entregar a versão anterior (zip) enquanto corrige.

---

## 9. Fase de otimização (depois da paridade): técnicas do Palermo Drive

O Palermo Drive (three r187, WebGL2, cidade fixa) documenta em `docs/PERF-ENGINE.md` e `docs/PERF.md` o que mediu. Resultado dele: −20 a −24% de tempo de quadro e −46 a −60% de triângulos nos pontos cheios. Abaixo, cada técnica, se já existe aqui, como adaptar a uma cidade procedural e como medir.

**Recurso pronto do three no lugar de shader/sistema nosso (José, 2026-12-03).** Onde o three r187 já tem algo que faça o mesmo papel (LOD nativo `THREE.LOD`, `BatchedMesh`, `InstancedMesh` com cor/visibilidade, `compileAsync`, `Sky`/`Water`/`Reflector` dos addons, `MeshPhysicalMaterial` em vez de remendo de vidro, `SSAO`/`GTAO`, `SMAA`/`FXAA`, `OutputPass`), trocar o nosso pelo dele **se a aparência geral continuar parecida** (lado a lado) e as mecânicas/travas continuarem iguais. Começar pelos ~58 remendos de shader do `remendos.md`: para cada um, anotar "tem equivalente no three? qual? ganho?" antes de reescrever. LOD de chunks/HLOD é o primeiro candidato. Paralaxe oclusivo: o core do three não tem (só exemplos/TSL de WebGPU); o `wrRoom` (cômodo por raio, js/07) continua nosso, a não ser que apareça equivalente em WebGL2. Não recriar do zero o que o motor já dá.

Regras para cada item: chave própria no DEBUG (`DBGK_DEF`) e no BSEL (`BSEL_FN` em `js/70`/`js/71`), medição antes e depois no benchmark seletivo e na BC-250/celular do José, lado a lado quando mexer no visual (meta Palermo: < 0,1% de pixels > 32/255), entrada no §9.

| # | Técnica (Palermo) | Já temos? | Adaptação para cidade procedural | Ganho esperado |
|---|---|---|---|---|
| 1 | **Oclusão de cânion de rua** na CPU (pegada dos prédios rasterizada numa grade de altura, raios por coluna de tela) | Sim: `OCR` (js/71), 256 raios até 420 m, chunks e atores | Ligar à grade da geração (`colliders` `bld` com `.top`). Acrescentar **subcaixas por parte** de objeto grande (até ~25 caixas por chunk/HLOD, "escondido só se todas estiverem") | −270 a −400 mil triângulos, ~−1 ms (Palermo) |
| 2 | **Cache de sombra estática** (casters parados num mapa guardado, refeito aos poucos: 1/6 por quadro, troca os mapas juntos; móveis desenhados por cima) | Sim: `SHADOW_CACHE` (js/02) | Refazer em cima do shadow map da r182; refazer **em fatias** (1/6 por quadro) quando o sol mexe, como o Palermo, em vez do quadro inteiro | Passe de sombra de ~387 mil para ~12 mil triângulos na maioria dos quadros |
| 3 | **Passeio de cena enxuto** (`scene.children` trocado por lista plana do que sobreviveu ao culling durante `projectObject`; restaurado antes da sombra; matriz só do que se move) | Parcial: `MXF` (matriz) | Na geração, montar a lista plana de folhas estáticas por chunk (com caixa); no quadro, trocar `scene.children` pela lista do que passou no culling (chunk + OCR + oclusão) e restaurar para a sombra | Faz parte do −20%; `projectObject` era ~1,8 ms |
| 4 | **Recortados depois dos sólidos** (`cutoutsLast`) | Sim: `OSORT` | Atualizar a comparação para a da r187 | Pouco CPU, ajuda GPU (overdraw) |
| 5 | **Indexar geometria plana** (vértices repetidos viram índice: 794 mil → 337 mil vértices) | Parcial: `MB` aceita índice (`new MB(true)`), mas várias malhas são `toNonIndexed`/`indexed=false` | Soldar vértices iguais (posição+normal+uv+cor) ao fechar cada `MB` do chunk, na geração (sem `R()`) | ~2,3× menos vértices processados |
| 6 | **Formato de vértice menor** (normal e cor em 4 bytes cada: 44 → 28 bytes) | Não | `Int8BufferAttribute` normalizado para normal e `Uint8BufferAttribute` normalizado para cor nos `MB` estáticos. Os shaders que leem `color` como float continuam funcionando (o three normaliza); conferir os remendos | ~35% menos memória/banda de vértice (ajuda a VRAM da BC-250) |
| 7 | **Soltar a cópia JS da geometria** depois do envio à GPU (136 MB de arrays no Palermo) | Não | Depois do 1º desenho do chunk, `attr.array` vira `null` com `onUploadCallback`. Para a perda de contexto: guardar a **seed + chave do chunk** e refazer o chunk (a geração é determinística) | Muita RAM (celular) |
| 8 | **BatchedMesh** (geometrias diferentes, mesmo material, num desenho) + `WEBGL_multi_draw` com fallback (r184) | Não (temos `MB` por chunk e `InstancedMesh` por tipo) | Props variados por chunk (placas, bancos, lixeiras, mobília de interior, carros parados de modelos diferentes): um `BatchedMesh` por material no chunk, com visibilidade por item (culling por item). **Cuidado:** objeto grande demais esconde menos no culling; medir | Menos desenhos: o custo aqui é ~35 µs por desenho |
| 9 | **Culling por instância** nos pools (trânsito, mercado) | Parcial: `writeInstances` recorta carros por frustum e o OCR esconde atores | Estender para todo `InstancedMesh` grande (guarda-sóis, postes, árvores instanciadas, coletáveis): compactar só as instâncias visíveis + `updateRanges` | Palermo: 91 de 93 mil triângulos desses desenhos estavam escondidos |
| 10 | **Sub-chunk com drawRange** (blocos dentro do chunk, depois multi-draw) | Não | Ordenar a geometria do chunk por quadra/lote na geração e guardar um `drawRange` por quadra; culling por quadra → vários `drawRange` (`multiDrawElements` via BatchedMesh) | Palermo estimou: o maior item que sobrou (237 mil triângulos desenhados, 111 mil visíveis) |
| 11 | **`compileAsync`** + `KHR_parallel_shader_compile` | Não | Na pré-carga (`js/56`) e na troca de mundo/porta: `await renderer.compileAsync(scene,camera)` com a barra de loading andando | Loading mais rápido, sem congelar |
| 12 | **Perda de contexto testada** (`WEBGL_lose_context`) | Não | O celular perde o contexto em segundo plano. Refazer chunks (item 7), atlas dos personagens, sombra e composer. Testar com `loseContext()/restoreContext()` | Robustez no APK |
| 13 | **LOD/impostor de prédio longe** | Sim: HLOD (js/66) | Manter; avaliar impostor (foto) só se a medição pedir | — |
| 14 | **Ordem frente-para-trás** (`sort`) | Não | Só se o celular for limitado por preenchimento: no Palermo, custou +0,9–2 ms de CPU para cortar overdraw de 3,6 para 2,1 | Só testar no celular |

Itens que o Palermo **rejeitou** e que também não valem aqui:
- sombra "assada" ou em bolha (não acompanha o horário);
- sombra a cada 2 quadros (atrasa as sombras do que se move);
- loop de render próprio (quebra a cada upgrade do three);
- WebGPU.

Ordem sugerida: 11 → 5 → 6 → 7 → 3 → 2 → 9 → 8 → 10 → 1 (subcaixas) → 12, medindo cada um. Parar quando o celular do José ficar a 60 FPS cravados no AUTO e a BC-250 parar de estourar a VRAM.

**Nota da gente, não do Palermo:** antes de cada item, conferir no DEBUG "CHAMADAS GL" se o custo está em JS do three ou dentro do GL (esperas > 1 ms = memória/driver). Item de CPU não resolve espera de driver, e vice-versa.

---

## 10. Entregas e mensagens ao José (padrão de cada degrau)

- Mensagem curta em pt-BR: o degrau, o que mudou, o que foi testado e o que não foi, arquivos que mudaram e, quando houver PARADA, a pergunta objetiva ("aprova seguir?").
- Anexos: `ccss.zip` (pasta `v1/`, ver CLAUDE.md) e, nas paradas, as imagens lado a lado (no máximo ~8 por parada, as mais diferentes primeiro).
- Se `online/api.php` mudar (não deveria), seguir a regra do api.php avulso e repetir no `tools/desktop/server.cjs`.
- Builds desktop/APK: ver `RELEASES.md`/`APK.md`. O Chromium vai embutido (Electron), então o WebGL2 está garantido.

---

## Apêndice A: teste de fumaça das mecânicas (a cada degrau)

Com a seed 716540 no modo livre, e depois carregando o save do fim da história (seed 509166):

- **Andar e câmeras:** a pé, correr, pular, câmeras (chase, top, fps, órbita), modo foto.
- **Veículos:** entrar e sair de sedã, moto (pose de pilotagem), conversível (passageiros), picape (caçamba com NPCs), ônibus, viatura, ambulância, táxi, lancha, jet ski, Vortex (água e terra), helicóptero/avião (se houver), DeLorean/Top Secret (viagem no tempo a 140 km/h), skate e jetpack.
- **Combate:** armas e roda de armas, bazuca, lança-chamas, granada, socos, colete, morte, hospital, prisão e fuga.
- **Polícia:** estrelas, blitz, helicóptero, pedágio, ponte levadiça abrindo.
- **Roubo:** roubo de carro e moto e o dono retomando (piloto visível pelo vidro, r77/r78).
- **Interiores:** danceteria (rádio de cena), cassino (blackjack, pôquer, roleta, sinuca, dados, caça-níquel), banco, assalto, shopping e lojas, motel, casa segura e garagem, AMMU, laboratório Point Haze (arma de portais, jetpack).
- **Mundos:** Synthwave (viagem no tempo), Mundo Invertido (fenda, r76), Point Haze, Backrooms.
- **Clima:** chuva, tempestade, raio, poças com reflexo, nuvens, dia e noite completo.
- **Praia:** paraquedas e paraquedistas NPC, skatistas da orla, fogueiras à noite, trevo/sorte, coletáveis no chão (metade do tamanho, deitados).
- **Água:** afogamento, rastro das lanchas, jet ski do rio com piloto.
- **Interface:** celular (ligações, mensagens, mapa, PIXel), mapa grande, minimapa, TV de recursos (canais com quadro), DEBUG (F3, SISTEMAS), MONITOR, benchmark (perfis e seletivo), gráfico AUTO (RECALIBRAR, cadeados), idiomas PT/EN, controle (DualSense/Xbox) e toque.
- **História:** checkpoints (`MCP_STAGES`), cutscenes, diálogos, registro (`recordsAdd`).
- **Online:** duas abas com `php -S 127.0.0.1:8778 -t .`, carros e peds de rede, dano.
- **Save:** salvar, carregar, cheat bloqueia save.

## Apêndice A2: os canais da TV de recursos ("Recursos do Jogo!"), todos verificados

Cada canal é uma mecânica que o jogador vê. **No fim da migração (e por amostragem em cada PARADA), abrir cada canal no jogo, conferir que a mecânica funciona igual e regerar os quadros** com `tools/tvcat-capture.js`, porque o visual mudou. Quadro que não puder ser regerado fica com o antigo e é anotado no §9. Lista tirada de `TVCAT` (`js/48-tvcat.js`) na v1 r86. Se surgirem canais novos até a migração, eles entram também.

| Chave | Canal |
|---|---|
| `police` | POLÍCIA · PROCURADO |
| `levels` | NÍVEIS DE PROCURADO |
| `x9` | TESTEMUNHA · X9 |
| `blitz` | BLITZ |
| `jail` | PRISÃO E FUGA |
| `hosp` | HOSPITAL E PARAMÉDICO |
| `weapons` | ARMAS |
| `gang` | GANGUES |
| `emp` | IMPÉRIOS |
| `jammer` | ctOS · JAMMER |
| `prof` | ctOS · PERFIL E PIX |
| `phone` | CELULAR |
| `scenes` | CENAS DE RUA |
| `carrx` | PEDESTRES E SEU CARRO |
| `pedev` | EVENTOS DE PEDESTRES |
| `cars` | CARROS: DANO E DIREÇÃO |
| `gas` | POSTO E CONVENIÊNCIA |
| `mask` | A MASKARA |
| `inv` | UPSIDE DOWN |
| `haze` | POINT HAZE |
| `synth` | SYNTHWAVE · DeLOREAN |
| `neon` | LETREIROS NEON |
| `backrooms` | BACKROOMS |
| `stamina` | FÔLEGO |
| `beach` | PRAIA E MAR |
| `luck` | SORTE |
| `bus` | ÔNIBUS E CARONA |
| `emerg` | SIRENES E PROFISSÕES |
| `planes` | AVIÕES |
| `weather` | CLIMA |
| `obra` | OBRAS NA RUA |
| `bridge` | PONTES LEVADIÇAS |
| `para` | PARAQUEDAS |
| `casino` | CASSINO |
| `loot` | ESPÓLIO E CONTA CORRENTE |
| `atm` | CAIXAS ELETRÔNICOS |
| `metro` | METRÔ |
| `loan` | AGIOTA |
| `club` | DANCETERIA |
| `bank` | ASSALTO AO BANCO |
| `vinyl` | DISCOS RAROS |
| `houses` | ASSALTO A RESIDÊNCIAS |
| `safe` | CASA SEGURA |
| `owncar` | CARRO DO NATHAN E DA CLAIRE |
| `tune` | OFICINA |
| `deal` | CONCESSIONÁRIA |
| `newcars` | CARROS NOVOS |
| `race` | CORRIDA E ARRANCADA |
| `rampage` | RAMPAGE |
| `forest` | FLORESTA E CEMITÉRIO |
| `isle` | MICRO-ILHA · PEDÁGIOS |
| `skate` | SKATE |
| `jetpack` | JETPACK |
| `portalgun` | ARMA DE PORTAIS |
| `emoji` | EMOJIS NA CAMISETA E NO SKATE |
| `vehicles` | HELICÓPTERO, VORTEX E JET SKI |
| `ramp` | RAMPAS E SALTOS |
| `taxi` | TÁXI E MISSÕES DE VEÍCULO |
| `mall` | SHOPPING |
| `duo` | NATHAN E CLAIRE |
| `online` | ONLINE |
| `pixnet` | ONLINE · HACK DE PIX |
| `netrank` | ONLINE · RANKING |
| `radio` | RÁDIO E HEADPHONE |
| `news` | NOTÍCIAS |
| `controls` | CONTROLES |
| `photo` | MODO FOTO |
| `char3d` | PERSONAGENS 3D |
| `corn` | MILHARAL |
| `cheats` | CHEATS |

Mecânicas sem canal (efeito só visual, automático ou estatística) estão no 7c e no Apêndice A.

## Apêndice B: comandos úteis
```sh
python3 -m http.server 8777 --bind 127.0.0.1            # servir o jogo
for f in js/*.js; do node --check "$f" || echo FALHOU $f; done
grep -n "onBeforeCompile" js/*.js                        # inventário de remendos
grep -oh "#include <[a-z_]*>" js/*.js | sort | uniq -c   # chunks usados
sh tools/nova-build.sh rN                                # sobe BUILD_TAG, version.txt e ?v=
NODE_PATH=/opt/node-tools/node_modules node tools/migrate-snap.js   # gabarito (Fase 0)
python3 tools/migrate-diff.py migrate/gabarito migrate/agora        # lado a lado
```

## Apêndice C: leitura de referência
- Notas de versão do three (r129 → r187): https://github.com/mrdoob/three.js/releases e o guia de migração no wiki do three ("Migration Guide").
- Palermo Drive: `docs/PERF-ENGINE.md` (o que mediu, o que adotou e o que rejeitou), `docs/PERF.md` (memória, geometria, atlas), `src/engine-lean.js` (oclusão, cache de sombra, passeio de cena, `cutoutsLast`) e `src/warm.js` (pré-aquecimento de programas). Ele avisa: essas técnicas usam partes internas do three, então **fixar a versão do three e testar de novo a cada upgrade.**
- Este projeto: `CONTEXT.md` §9 r56–r86 (DEBUG, AUTO, BSEL, OCR, MXF, OSORT, LEVE, HLOD, PKI, esteira, render por dentro).
