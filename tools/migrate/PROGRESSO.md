# Diário da migração three r128 → r187

Roteiro: `MIGRATE.md`. Estável de volta: **v1 r86** (`ccss-v1-r86-stable.zip`, commit `26b9761` no `main`). Trabalho no branch `migrate-r187`.

## Estado
- [x] Fase 0: ferramentas (`tools/migrate/`) e gabarito r128 (`migrate/r128/`, fora do git; cópia em `entregas/`)
- [x] Degrau A: r136 (bundle local; lado a lado r128×r136: diferenças só de atores andando, sombra e nuvens; inventário igual)
- [~] Degrau B: r151 (jogo abre sem erro de shader; `js/00-three-compat.js` liga vUv→vMapUv e tira mapTexelToLinear; `js/07` fachadas normalizam vMapUv)
- [ ] Degrau C: r152 (cor travada)
- [ ] Degrau D: r155 (luz física)
- [ ] Degrau E: r160–r163
- [ ] Degrau F: r164–r181
- [ ] Degrau G: r182 (sombras)
- [ ] Degrau H: r183–r187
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
