<!-- Parte do contexto do Coastal Chaos (dividido do antigo CONTEXT.md, linhas 267–279). Mapa: CONTEXT-MAP.md -->
## 3. Travas, bloqueios e save

- **Cheat** (`CHEAT.used=true` + `syncSave()`): bloqueia salvar e as recompensas (táxi, vigilante, alvo de paraquedas, coletáveis pagos) até um jogo novo; desligar o efeito não limpa. O **TP por coordenada do MONITOR** (`monTeleport`) conta como cheat. Os pulos de checkpoint da missão (`mcpTick`) NÃO marcam cheat.
- **Cheat novo (José, v5 r11): sempre conferir em Config → Comandos → Cheats** que ele tem card (com descrição em `CHEAT_DESC` + `LANG_EN`), sequência do DualSense (`p:` no `CHC.list`, sem ser sufixo de outra sequência nem ter outra como sufixo) e que tocar/clicar no card ativa (`cheatTap`: fecha Comandos/Config/menu e roda o cheat — é o jeito do celular, sem teclado).
- `eventLock()` bloqueia teleporte (mapa, MONITOR) em morte, paraquedas e eventos.
- **Trava da história** (`storyOK(feature)` / `storyLocked(msg)`): `STORY_LOCKED=['motel','pawn','safe','casino','bankrob','empire','mall','tune','deal','haze','rift','synth','rampage','race','drag','duo']` liberam por progresso ou ao terminar (`STORY.cleared`). Skate usa `safe`; oficina de skate usa `tune`; loja de skate fica no shopping (`mall`).
- `prologueLocked` (missão 1): sem troca livre de personagem, sem `charOpen/charSwitch/duoSwap`; seletor e botão de troca ocultos.
- Salvar é **manual** (menu). Bloqueado: no prólogo (usa checkpoint), na cadeia, com cheat.
- No save: dinheiro, roupas, armas, garagem (`garage`, 2 vagas), **conversível permanente** (`conv`), **veículo atual com placa/documento** (`car`: `plate`, `legal`, `owned`, `slot`, `conv`), skates da garagem (`skates`), zonas de procurado, história (`story`), registros etc. `applySave` reaplica após reconstruir o mundo.

- **Conta no banco (v4 r19, `BANKACC.bal`)**: vai no save (`bank`) e em toda foto de checkpoint; snapshot novo de dinheiro precisa levar o saldo junto (senão depósito + restauração duplica dinheiro). Online: campo `bk` do save da conta; PIX e drop de morte não tocam nele. Hospital paga da mão e depois da conta (`bankPay`).
---

