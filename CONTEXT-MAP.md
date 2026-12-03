# Coastal Chaos: Sunset Shores — MAPA DO CONTEXTO

O antigo `CONTEXT.md` (≈700 KB) foi dividido por assunto em `contexto/`. **Leia este mapa primeiro e abra só o arquivo do sistema em que vai mexer.**

- **Toda mudança executável vai no registro** (`contexto/09-registro-v1.md`, no topo, a mais nova primeiro): causa, o que mudou, o que foi testado e o que NÃO foi, e os arquivos.
- **Regra nova que nasce de uma correção vai no arquivo do sistema** (tabela abaixo).
- Regras do projeto e de entrega: `CLAUDE.md`.
- Migração do three.js r128 → r187 (só WebGL2): roteiro em `MIGRATE.md`, diário em `tools/migrate/PROGRESSO.md`.
- Histórico antigo arquivado (≈690 KB): `backup/CONTEXT.historico.md`. Só `grep`, nunca ler inteiro.
- Achar uma função: `grep -n "function nome(" js/*.js`. Achar um assunto no contexto: `grep -rn "palavra" contexto/`.

| Arquivo | O que cobre | Palavras-chave (para achar) | Quando ler |
|---|---|---|---|
| `contexto/00-regras-gerais.md` | Regras obrigatórias do topo: builds e releases, Chromium nas builds desktop, DEBUG sempre atualizado, validação de GLB, pré-carga, direção em alta; como registrar mudanças (§0) | `RELEASES.md`, `DBGK_DEF`, GLB, `preKeep`, pré-carga | **Sempre**, antes de qualquer mudança |
| `contexto/01-mapa-arquivos.md` | Onde o jogo é distribuído (§0c: web, gta.linuxuniverse, APK, EXE, AppImage, online) e o mapa dos arquivos `js/NN-*.js` (§0b) | §0b, §0c, `api.php`, `server.cjs`, nome de cada `js/` | Para achar em que arquivo mora um sistema; ao criar arquivo novo (pôr no mapa) |
| `contexto/02-base-tecnica.md` | Base técnica (§1): three, escopo global, culling, oclusão, HLOD, laço sem lixo, mundos-reflexo, **remendos no `three.min.js`** | `three.min.js`, `$ucache`, `$vaoA`, `js/67`, `js/66`, Synthwave, Mundo Invertido | Mexer em render/desempenho, mundos, ou na migração do three |
| `contexto/03-render-shaders.md` | Render, luz e pixel art (§2, áreas sensíveis) e a **tabela de efeitos de shader** (§2b: onde fica, chave para desligar, como remover) | §2b, `onBeforeCompile`, sprites, sombras, água, janelas, PBR, lente, nuvens | Antes de qualquer mudança visual/shader; todo efeito novo entra na §2b |
| `contexto/04-travas-save.md` | Travas, bloqueios e save (§3): cheat, trava da história, conta no banco | `CHEAT.used`, `storyOK`, `eventLock`, `buildSave`, `BANKACC` | Mexer em save, cheats, travas ou economia |
| `contexto/05-historia-missoes.md` | Missão 1 "Um novo começo" (delimitações, §4) e campanha, missões 2–5 (§4b) | `PROLOGUE`, `MCP_STAGES`, `CAMP`, cutscenes | Mexer em história, missões, cutscenes, diálogos |
| `contexto/06-policia.md` | Polícia e procurado (§5) | estrelas, blitz, área de busca, helicóptero | Mexer em polícia/procurado |
| `contexto/07-veiculos-garagem-skate.md` | Veículos, garagem e skate (§6) | `makeVehicle`, `safeGarage`, conversível, moto, barco, `SKATE` | Mexer em veículo, garagem, skate |
| `contexto/08-interiores-lugares.md` | Interiores e lugares com regra (§7) | `roomStageLocalTick`, cassino, danceteria, banco, shopping, motel, prisão | Mexer em interiores e lugares |
| `contexto/08b-bugs-que-existiram.md` | Bugs que já existiram (§8): não reintroduzir | — | Antes de mexer num sistema, conferir se o bug já aconteceu |
| `contexto/09-registro-v1.md` | Registro recente (§9), série atual **v1 r1 em diante**, mais nova primeiro (as notas de numeração v3/v1 ficam em `00-regras-gerais.md`, §0) | `v1 rN` | Para saber o que mudou recentemente; **toda entrega nova entra aqui no topo** |
| `contexto/09-registro-v5-v4.md` | Registro (continuação): séries v5 e v4 | `v5 rN`, `v4 rN` | Histórico desses períodos (`grep`) |
| `contexto/09-registro-v3-antigo.md` | Registro (continuação): série v3, v2 e anteriores (v1 dev, v79) | `v3 rN`, `v2 rN`, `rN` | Histórico antigo (`grep`) |

Os arquivos foram separados sem mudar nenhuma palavra: juntos, na ordem da tabela e sem a linha de cabeçalho `<!-- … -->` de cada um, reproduzem o `CONTEXT.md` de 2026-12-03.
