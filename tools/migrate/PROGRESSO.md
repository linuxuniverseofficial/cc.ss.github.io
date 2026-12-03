# Diário da migração three r128 → r187

Roteiro: `MIGRATE.md`. Estável de volta: **v1 r86** (`ccss-v1-r86-stable.zip`, commit `26b9761` no `main`). Trabalho no branch `migrate-r187`.

## Estado
- [x] Fase 0: ferramentas (`tools/migrate/`) e gabarito r128 (`migrate/r128/`, fora do git; cópia em `entregas/`)
- [x] Degrau A: r136 (bundle local; lado a lado r128×r136: diferenças só de atores andando, sombra e nuvens; inventário igual)
- [x] Degrau B: r151 (jogo abre sem erro de shader; `js/00-three-compat.js` liga vUv→vMapUv e tira mapTexelToLinear; `js/07` fachadas normalizam vMapUv)
- [x] Degrau C: r152 (cor travada: ColorManagement off, saída linear, `encoding`↔`colorSpace` no compat)
- [x] Degrau D: r155 (luz legada; na r165+ reproduzida no chunk, ver F)
- [x] Degrau E: r162 (bundle já resolve a falta de UMD; `geometry.normal` → `geometryNormal` no compat)
- [x] Degrau F: r165–r181 (luz legada recriada em `lights_pars_begin` pelo compat; `vColor` vec4 → `.rgb`; `updateRange` → `addUpdateRange`)
- [x] Degrau G: r182 (sombras: SHADOW_CACHE verificado e com acertos; PCFSoft → PCF)
- [x] Degrau H: r187 (jogo abre, 0 erro de shader, OCC/OCR/LEVE/MXF/OSORT ativos, 0 programa novo andando, GLB ok, lado a lado `r128×r187c` parecido) — PARADA: aguardando o José
- [~] Fase 9: otimizações (Palermo Drive) — varredura de equivalentes no three em `tools/migrate/equivalentes.md`; solda de vértices feita (r88)

## Registro
- **Fase 0 (2026-12-03):**
  - Tag `v1-r86-stable`: o push foi recusado (403 nesta sessão); o ponto estável é o commit `26b9761`.
  - Branch `migrate-r187` criado.
  - Ferramentas: `three-bundle.sh`, `snap.cjs`, `diff.py`, `remendos.cjs` (→ `remendos.md`: 84 remendos; só 2 leem `vUv` perto do remendo, os outros `vUv` são de `ShaderMaterial` próprio).
  - Gabarito r128 capturado (vistas da cidade, personagem 2D/3D sol/noite, viatura 9 h/17 h, Invertido e Synthwave). Inventário e números de comportamento em `migrate/r128/dados.json`.
  - Teste de carro do `snap.cjs` fraco: o carro quase não anda no passo manual. Melhorar no degrau A.
- **Degrau A (r136):** `index.html` troca as 7 tags do r128 pelo bundle; `THREE_GLTF` aponta o exportador local (`js/26`). Snap r136 + diff ok.
- **Degrau B (r151):** `tools/migrate/shadercheck.cjs` (acha `.replace` que não achou o alvo + erros de compilação) numa cópia em :8778. Erros: `vUv` não declarado (remendos em shader embutido) e `mapTexelToLinear` removido. Correção central: `js/00-three-compat.js` (acessor em `Material.prototype.onBeforeCompile` que pós-processa o shader; idempotente para remendo encadeado). `js/07-agua.js`: fachada expande `map_fragment`/`emissivemap_fragment` e trocava `texture2D( map, vUv )` por `fwTex` (com r151 vira `vMapUv` → split falhava calado e as janelas saíam erradas); normaliza `vMapUv`/`vEmissiveMapUv` → `vUv`. Smoke r151: 0 erro de shader.
- **Degraus C/D/E (r152→r162), testados numa cópia em :8778 antes de ir para a pasta principal:** compat ganhou cor travada (`ColorManagement.enabled=false`, `outputColorSpace=Linear` via `ccRendererCompat` em `js/02`), `useLegacyLights=true` (r155–r164), acessores `texture.encoding`/`renderer.outputEncoding` → colorSpace, e `geometry.normal|position|viewDir` → `geometryNormal…` (r159+; usado no remendo das luzes de carro `js/17`). `shadercheck` ganhou detecção de `.split` que não acha o alvo; as 5 faltas que aparecem já existiam no r128 (variações de grafia em `js/07`/`js/64`), não são regressão. Diff r128×r151: diferenças de atores/câmera (lancha aleatória), sombra e janelas um pouco diferentes; "parecido".
- **Achado do agente que dividiu o CONTEXT:** o `three.min.js` r128 tinha 2 remendos locais da v3 r5 (cache de uniforms `$ucache` em Float64Array e funções do `bindingStates.setup` fora do laço `$vaoA..D`) contra lixo por quadro. O bundle novo não tem: medir GC no degrau H/Fase 9 e refazer se preciso.
- **Degraus F/G/H (r187), testados na cópia :8778 e depois na pasta principal:**
  - Luz: `useLegacyLights` sumiu na r165. O modo legado era cor×π + atenuação antiga; o compat reescreve o chunk `lights_pars_begin` (ambiente, direcional, ponto, spot, hemisfério × π; `getDistanceAttenuation` antiga). Intensidades e as 13 leituras do jogo ficam iguais.
  - `vColor` virou vec4 sempre: nos remendos sem componente vira `vColor.rgb` (erros em `js/07` surf/`bc=vColor`).
  - `BufferAttribute.updateRange` removido: acessor que chama `clearUpdateRanges/addUpdateRange`.
  - PCFSoftShadowMap removido: `js/02` usa PCF na r182+.
  - **GLB:** no exportador novo `parse(input, onDone, onError, options)`; o jogo passava as opções em 3º e saía JSON em vez de .glb (arquivo de 15 bytes). `js/26` escolhe pela aridade. Teste: ÁREA → 43 MB, 175 malhas, 46 materiais, 64 texturas.
  - `tools/migrate/systems.cjs`: cache de sombra (verificado, 23 acertos), oclusão GPU ok, OCR pronto, LEVE pulando, 0 programa novo andando 25 s.
- **Degrau H, lado a lado (build r87):**
  - Riscos horizontais de luz nas janelas (vista `rua_19`, entardecer): não era bloom (some igual com bloom/lente desligados). O compat renomeava `vUv`→`vCcUv` no 1º remendo da cadeia; a fachada (`facadeAtlasPatch`, js/07, último da cadeia) procura `texture2D(map,vUv)` etc. e os splits falhavam calados → 5 leituras do atlas sem `fwTex` (sem `fwUV`/derivadas) = janela borrada. Correção: `vUv` vira **macro** (`#define vUv vCcUv`), o texto não é renomeado. `shadercheck` agora mostra exatamente as mesmas 5 faltas do r128.
  - Cortinas/persianas e cômodos das janelas sumidos (e relevo PBR desligado): na r151+ o `USE_UV` só é definido quando o material pede UV crua; no r128 qualquer map/normalMap/bump ligava. O bloco `#ifdef USE_UV` do js/64 (relevo → `pmN0`) não rodava, `pmN0` ficava (0,0,1) e `wrN`/sorteio dos cômodos saíam errados. Correção: compat troca `#ifdef USE_UV` dos remendos por `#if defined( USE_UV ) || defined( CC_UV )`, com `CC_UV` ligado nos mesmos mapas do r128. Conferido com prints de depuração (normal `wrN` igual ao r128).
  - Prioridade do `uvTransform` do vUv igual ao r128 (map > specular > displacement > normal > bump > roughness > metalness > alpha > emissive).
  - Synthwave: `fogDepth` → `vFogDepth` (r136+) no compat.
  - O aviso de PCFSoft no console do José vinha do js/02 antigo no cache do navegador (`?v=` não tinha subido): build subiu para r87.
  - Diferenças que sobram no lado a lado: clima sorteado diferente (chuva/nuvem numa e não na outra), atores e sirene em outra fase, sombra levemente diferente. Ferramentas novas: `tools/migrate/wrdbg.cjs` (pinta fatores do shader das janelas) e `tools/migrate/bloomcheck.cjs` (vista com/sem bloom/lente).
- **Fase 9, começo (build r88):**
  - `tools/migrate/equivalentes.md`: cada efeito da §2b e cada sistema de desempenho × recurso pronto do three r187, com decisão. Quase tudo é efeito próprio sem equivalente; LOD fica o nosso (o `THREE.LOD` não tem dither/fade).
  - Bundle ganhou `THREE.BufferGeometryUtils`.
  - Solda de vértices nos lotes com índice (`js/03` `mbWeldMap`/`mbGeoWeld`; chave `MBW.on`): o protótipo GEO sem índice é soldado uma vez (posição+normal, critério do `mergeVertices`); o `zfGeo` roda no triângulo solto como antes e, se separou um vértice repetido, aquela chamada fica sem solda (tela idêntica). Plantas, floresta, semáforos e lixeiras (`js/11`) passaram para lote com índice; quebra de árvore/semáforo/lixeira (`js/13`) leva os índices da faixa (`mbRangeIndex`). Medido: vértices da cidade −25 a −27% (4 seeds), plantas −74%; hashes de seed iguais; lado a lado igual (só clima/atores); árvore, semáforo e lixeira quebrando com fragmento certo. Ferramenta: `tools/migrate/weldcheck.cjs`.
- **Build r89:** `ccProgramsReady` (`js/00-three-compat.js`, chamado no fim do `warmCityGPU` do `js/56`): espera todos os programas compilados terminarem (`KHR_parallel_shader_compile`, limite 5 s / 8 s no celular) e roda o 1º uso (`getUniforms`/`getAttributes`) ainda no loading. SwiftShader (sem a extensão): 420 programas, 0,8 s de 1º uso passaram para o loading; 0 programa novo andando. Prévia de MSAA com bloom e `envMap` na lataria: `tools/migrate/previa-msaa-envmap.cjs` (não liga nada no jogo).
- **Build r90:** opção MSAA (bordas lisas com bloom), ALTO manual/benchmark, fora do AUTO.
- **Build r91:** vértice menor (normal Int8, cor Uint8) nos lotes dos chunks: 47 MB → 12 MB na seed 716540.
- **Build r92:** perda de contexto restaurada no lugar (`glRestoreInPlace`, js/02); linha AUTO no fim do bloco CENA do MONITOR, com quebra de linha.
- **Build r93:** celular solta a cópia JS de detalhes perto/meio, mobília, telhado e HLOD depois do upload (−113 MB de heap na seed 716540).
