# Diário da migração three r128 → r187

Roteiro: `MIGRATE.md`. Estável de volta: **v1 r86** (`ccss-v1-r86-stable.zip`, commit `26b9761` no `main`). Trabalho no branch `migrate-r187`.

## Estado
- [x] Fase 0: ferramentas (`tools/migrate/`) e gabarito r128 (`migrate/r128/`, fora do git; cópia em `entregas/`)
- [ ] Degrau A: r136
- [ ] Degrau B: r151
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
