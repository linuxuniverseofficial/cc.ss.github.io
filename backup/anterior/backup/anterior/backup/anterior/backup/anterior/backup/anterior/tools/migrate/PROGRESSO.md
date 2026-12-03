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
- [~] Degrau H: r187 (jogo abre, 0 erro de shader, OCC/OCR/LEVE/MXF/OSORT ativos, 0 programa novo andando, GLB ok) — falta lado a lado completo e PARADA
- [ ] Fase 9: otimizações (Palermo Drive)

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
