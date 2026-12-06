<!-- Parte do contexto do Coastal Chaos (dividido do antigo CONTEXT.md, linhas 51–166). Mapa: CONTEXT-MAP.md -->
## 0c. Onde o jogo é distribuído (José, v5 r35)

| Lugar | O que roda | Como atualiza |
| --- | --- | --- |
| **git (main)** + GitHub Pages | Código-fonte; o Pages serve só o **cliente** (sem PHP, sem servidor) | Commit + push no main a cada entrega |
| **Releases do GitHub** | EXE Windows e AppImage Linux (Electron + Chromium, com o **servidor próprio** `tools/desktop/server.cjs`, banco em `~/.ccss`), APK (só cliente, só servidor https) e o zip | Scripts `tools/build-release.sh` e `tools/build-appimage.sh` (ver `RELEASES.md`) |
| **itch.io** | O zip, como **cliente** (sem PHP). Automático = gta.linuxuniverse | O José sobe o zip |
| **gta.linuxuniverse.com.br** | Jogo + **servidor de verdade**, num container `php:apache` com `php-zip` e rewrite. Na raiz: `index.php` + `.htaccess` (de `hospedagem/`), o `ccss.zip` da entrega sem descompactar e `online/api.php`; o banco fica fora do site (`CCSS_DATA`) | O José substitui o `ccss.zip` (sem ele, o `index.php` pega o `coastal-chaos-vN-rNN.zip` de número mais alto) e, quando mudar, o `api.php` |

- **Regra (José):** SEMPRE que o `online/api.php` mudar, entregar o zip completo **e** o `api.php` avulso em `/mnt/project-files/entregas/` (ex.: `api-v5-rN.php`) e avisar no chat que ele precisa subir o api.php. Mudou o `api.php`? Repetir a mudança no `tools/desktop/server.cjs` (e vice-versa).
- `hospedagem/index.php` e `.htaccess` não mudam a cada entrega: só se o formato do zip mudar (desde a v1 r1: nome `ccss.zip`, pasta `v1/`; mudou na v1 r1 e foi entregue avulso). Se mudarem, entregar avulsos também.

## 0b. Mapa dos arquivos (desde a v3 r37)

O antigo `index.html` de 3,5 MB virou: `index.html` (só HTML, 116 KB) + `css/` + `js/`. **Editar só o arquivo afetado**; cada entrega continua sendo o zip completo, dizendo quais arquivos mudaram.

- **Como carrega:** `<script src>` clássicos (não são módulos ES), na ordem do número, todos no mesmo escopo global (funciona em `file://`, no GitHub Pages e no `php -S`). Cada `js/NN-*.js` começa com `'use strict';` (o script antigo inteiro era strict). O `?v=rN` em cada `<script>`/`<link>` é a build (`sh tools/nova-build.sh rN` troca tudo de uma vez).
- **Regra da carga (armadilha 0 do CLAUDE.md):** `function`/`var` de um arquivo só existem depois que ele carregou. Código que roda na carga (fora de função) só usa o que está no mesmo arquivo ou antes. Por isso: `28-save-carga.js` tem `storyOn`, `saveVersionCompatible` (**a lista de versões do save fica aqui**), `readSave`, `alignSaveToLoad` e `syncSave` (o `syncSave()` roda no fim do `29-campanha-abertura.js`); e o anti z-fight dos interiores (`ibox=…`, `buildSafehouse=zfWrap(…)`, … `gasVisual=zfWrap(…)`) fica no `99-pos-carga.js`. No lugar antigo ficou um comentário apontando.
- **`00-carga.js` / `99-pos-carga.js`:** entre um arquivo e outro o navegador pode rodar timers; o 00 segura `setTimeout`/`setInterval`/`requestAnimationFrame` que dispararem antes do fim e o 99 devolve as funções originais e solta a fila na mesma ordem (no index antigo nada rodava no meio do script). Não pôr nada depois do 99.
- **Como foi conferido na r37:** juntando os arquivos e devolvendo os trechos movidos, o código fica **idêntico byte a byte** ao script da r36; o estado global depois da carga (3.501 nomes: funções pelo texto, objetos pelas chaves) é igual ao da r36; seed 716540 gera a mesma cidade.
- **Achar algo:** `grep -n "function nome(" js/*.js` (ou `grep -ln "NOME" js/*.js`). Funções do CLAUDE.md: `generateCity` 10 · `buildChunk` 11 · `chunkLod`/`cullChunks` 12 · `groundY` 04 · `MB`/`ZF`/`zfWrap` 03 · `makeVehicle` 17 · `syncCar` 20 · `spawnPed`/`updatePeds`/`circleVsWorld`/`trafficCalm` 21 · `updatePlayer` 22 · `updateAudio`/`sceneRadioStart`/`boomUpdate`/`actorShowNow`/`weaponTick`/`audioCutKeepScene` 23 · `updateCamera` 24 · `padPoll`/`padNavFocus` 25 · `toast` 27 · `startGame`/`prologue*` 29 · `money` 30 · `casinoBuild`/`clubInteriorTick`/`tableGameOpen` 32 · `POOL`/`DICE`/`SKATE`/`MG` 33 · `dbTick` 34 · `storyOK`/`blitzMake` 35 · `recordsAdd`/`jailEscapeTick` 36 · `buildSave`/`applySave`/`safeGarage`/`GAME_VER` 37 · `cheatWarp`/`CHEAT`/`ITS` 38 · `netTick`/`netFrame` 39 · `CHC` 40 · `LANG_EN` 41 · `translatePlain`/`applyLanguage` 42 · `roomStageEnter`/`roomStageLocalTick` 43 · `BR` 44 · `update` (mundo por quadro)/`updateHUD` 45 · `CAMP` 46 · `loop`/`cfgUI`/`applyCfgObj` 47 · `TVCAT` 48 · `charModel3D`/`atlas8Build` 16 · `charSwitch`/`specTick`/`beachTick` 18.

| Arquivo | Tamanho | O que tem |
|---|---|---|
| `js/inicio-pwa.js` | — | Botão de instalar + registro do service worker (no `<head>`) |
| `js/inicio-versao.js` | — | `BUILD_TAG` + recarga quando `version.txt` do servidor é outra build (no `<head>`) |
| `js/inicio-orientacao.js` | — | Aviso "gire o celular" e `MOB_LITE` (no meio do `<body>`, logo depois do `#rotatePhone`) |
| `css/01-base.css` | 49 KB | Layout, HUD, mesas do cassino |
| `css/02-menus.css` | 52 KB | Menu inicial, pausa, modo missão, benchmark, tarja de missão |
| `css/03-hud-toque.css` | 30 KB | Interface automática, velocímetro, botões de toque, troca de personagem |
| `css/04-menus-ux.css` | 34 KB | Menu inicial em duas colunas, menu de pausa em lista, painel CENÁRIO e o resto |
| `css/05-fenda.css` | 3 KB | Travessia da Fenda (riftFx) |
| `js/00-carga.js` | 2 KB | Segura timers/rAF disparados no meio da carga dos arquivos (ver 99-pos-carga.js) |
| `js/01-base.js` | 8 KB | Utilitários, constantes, configurações, volume |
| `js/02-render.js` | 31 KB | Renderer, sombras, pós-processamento, shaders comuns |
| `js/03-texturas-malhas.js` | 33 KB | Texturas, construtor de malhas (MB), grade de colisão, anti z-fight (ZF) |
| `js/04-cidade-costa.js` | 44 KB | Cidade em chunks, costa/praia/fundo do mar |
| `js/05-mundo-placas.js` | 8 KB | Placas de neon, areia, espuma, decisões de geração |
| `js/06-posto-rodas.js` | 70 KB | Soco, rodas de arma/rádio, zerinho, combustível, posto, conveniência, setas, perseguição |
| `js/07-agua.js` | 39 KB | Água viva (fundo, ondas, cardumes) |
| `js/08-shopping.js` | 170 KB | Shopping center (fachada, interior, lojas) |
| `js/09-cemiterio-pointhaze.js` | 100 KB | Fantasma do cemitério, travessia da Point Haze, quintal, cemitério, delegacia, farol |
| `js/10-cidade-geracao.js` | 106 KB | Móveis da casa segura, vento/folhas, aeroporto (zoneamento), generateCity, placas de rua, iso-fade, guarda-sóis |
| `js/11-buildChunk.js` | 295 KB | Outdoors/grafites + buildChunk (monta cada pedaço da cidade) |
| `js/12-chunks-lod.js` | 12 KB | Mapa de carregamento, distância, LOD e culling dos chunks |
| `js/13-postes-armas.js` | 111 KB | Postes, cabos, árvores, jammer, armas, colecionáveis, projéteis, granada, bomba, sangue, policiais a pé |
| `js/14-clima-policia.js` | 52 KB | Clima, raios, polícia, dia/noite, fogo e explosões |
| `js/15-mapa.js` | 63 KB | Minimapa, mapa grande, marcador e GPS |
| `js/16-sprites-peds.js` | 62 KB | Faróis do jogador, sprites de pixel, personagens 3D (atlas8) |
| `js/17-veiculos.js` | 83 KB | Veículos e ferramentas de modelagem |
| `js/18-barcos-ceu-personagens.js` | 80 KB | Tráfego fluvial, praia, céu, helicóptero, Nathan e Claire, táxi, cães e gatos |
| `js/19-celular-eventos.js` | 122 KB | Celular, aves, eventos aleatórios, obras, cenas de rua, reação ao carro, gangues |
| `js/20-tv-fisica-carros.js` | 45 KB | TV da casa segura, instancing de carros, física dos carros |
| `js/21-transito-peds.js` | 58 KB | Trânsito (faixas, semáforos) e pedestres |
| `js/22-jogador.js` | 38 KB | Jogador, partículas e marcas de pneu |
| `js/23-audio.js` | 63 KB | Áudio, rádio, OST de cena, sons curtos + funções comuns (actorShowNow, audioCutKeepScene…) |
| `js/24-camera-input.js` | 24 KB | Câmera, teclado e mouse |
| `js/25-controle.js` | 35 KB | Controle (gamepad, DualSense WebHID) |
| `js/26-pocas-monitor-bench.js` | 77 KB | Asfalto molhado, MONITOR, debug de colisões, benchmark |
| `js/27-ui.js` | 77 KB | UI (menus), modo foto, Top Secret (viagem entre dimensões) |
| `js/28-save-carga.js` | 3 KB | Funções do save que já rodam na carga (syncSave() no fim de 29-campanha-abertura.js): versão compatível, ler save, alinhar botão. O resto do save fica em 37-save-garagem.js |
| `js/29-campanha-abertura.js` | 74 KB | Campanha: abertura, tutorial, startGame |
| `js/30-toque-missoes.js` | 59 KB | Controles de toque, píeres/rampas, missões paralelas, tuning |
| `js/31-casa-segura-assalto.js` | 54 KB | Casa segura (setas amarelas), assalto a residências, casa de penhores, polícia (níveis, blitz), jet ski |
| `js/32-imperio-banco-cassino.js` | 107 KB | Império, banco, cassino |
| `js/33-sinuca-skate-dados.js` | 96 KB | Sinuca, skate, minigames, agiota, dado mentiroso |
| `js/34-aeroporto-pontes.js` | 74 KB | Aeroporto, navios, pontes levadiças, vortex, banca, eventos do mapa |
| `js/35-historia-missoes.js` | 62 KB | Modo história, missões (blocos/cutscene), concessionária, blitz |
| `js/36-municao-cadeia.js` | 83 KB | Micro-ilha/DeLorean, loja de munição, balões de fala, diálogo, câmera pro céu, delegacia e cadeia |
| `js/37-save-garagem.js` | 29 KB | Garagem, casa segura, save (.psave), versão do save, menu inicial |
| `js/38-cheats.js` | 21 KB | Laço principal (variáveis), cheats, Themask, ImpossibleToSee |
| `js/39-online.js` | 86 KB | Modo online |
| `js/40-console-cheats.js` | 12 KB | Console de cheats, teclado na tela, entrada de texto |
| `js/41-lang-en.js` | 216 KB | Traduções LANG_EN |
| `js/42-idioma-config.js` | 11 KB | Tradução em tempo real, menu de configurações |
| `js/43-interiores-lab.js` | 83 KB | Crime, palco de interiores (motel, laboratório, danceteria, roomStage) |
| `js/44-backrooms.js` | 36 KB | Backrooms |
| `js/45-atualizacao-hud.js` | 16 KB | update() do mundo por quadro, HUD e render |
| `js/46-campanha-missoes.js` | 65 KB | Campanha: missões 2 a 5 |
| `js/47-laco-principal.js` | 12 KB | Laço principal (loop), configurações salvas e início (modo mobile) |
| `js/48-tvcat.js` | 48 KB | TV de recursos (Recursos do Jogo!) |
| `js/49-personagens-3d.js` | 22 KB | Personagens 3D (experimental, v3 r40; carona/skate/limpeza r41): boneco low-poly PS1 "compacto" filho do sprite, atlas de roupas, pose no shader (`C3`, `c3Place`, `c3Paint`) |
| `js/50-pets-3d.js` | 30 KB | Cães e gatos 2.5D/3D (v4 r20): malha low-poly com pose no shader (`P3_VS`), atlas 2.5D fotografado da malha (`p3Atlas`), ganchos `pet3`/`pet3Drop` chamados pelo js/18 |
| `js/51-caixas-rua.js` | 16 KB | Caixas eletrônicos de rua (v4 r25): posição por gerador próprio após o generateCity, InstancedMesh, uso pela janela da conta corrente (bankAtmNear), explosão (blastAt) com 24 h de jogo, NPC no caixa (atmUse), ícones atm/atmx no mapa, save |
| `js/52-onibus.js` | 21 KB | Ônibus de linha (v4 r38): paradas dos abrigos (city.busStops), rota circular diária sem contramão/obra (busRoute), ônibus busLine, modo passageiro ônibus/carona (RIDE/PL.taxi, luckAdd), rota com setas no mapa |
| `js/53-metro.js` | 23 KB | Metrô (v4 r39): 3–5 estações em esquinas por gerador próprio após o generateCity, InstancedMesh + shader do poço (escada), menu de destino #metroDlg com fade, ícone M no mapa |
| `js/54-fsr.js` | 7 KB | AMD FSR 1 (v1 r154): EASU + RCAS como passe final quando RESOLUÇÃO INTERNA < 100% e a opção está ligada; redireciona o alvo "tela" para `FSR.rt` durante o `render()`; `fsrPreload` (loading), `fsrUI`, `fsrInH` |
| `js/55-sorte.js` | 14 KB | Sorte (v4 r37): LUCK 0–100, luckAdd/luckMod/luckBias, trevo de 4 folhas (gerador próprio, renasce por dia, ícone no mapa), viés leve nos jogos de azar, barra no HUD e no painel do mapa, save/checkpoint |
| `js/56-precarga.js` | 9 KB | Pré-carga (v4 r46): guardiões de programas de shader (bichos, bake dos peds, barro, sprite morrendo, folhas, paraquedas, estampa), atlas e texturas de todos os bichos no loading, carros de amostra para o barro, fila de atlas de roupa esvaziada no loading |
| `js/57-tuning-pecas.js` | 15 KB | Peças e pinturas da oficina (v4 r76): `TK` (itens, preços, tipos), `c.tk`/`c.tkSig`, `tkSet`, `tkRandom` (carro noturno com neon), geometria `carKitParts` (chamada de dentro do `carParts`) e a seção PEÇAS E PINTURAS do `#tune` |
| `js/58-carros-proprios.js` | 10 KB | Carro do Nathan e da Claire + apreensão no pátio da delegacia (v4 r79): `OWN`, `ownTick`, `ownBuy`, `ownImpound`, `ownBringNear`, ícones N/C do mapa |
| `js/59-milharal.js` | 7 KB | Milharal nos lotes rurais (v4 r84): `CORN`, `cornBuildAll` (depois do `generateCity`), `cornTick` (corte, LOD por fileiras, balanço), `cornPush` |
| `js/60-lente.js` | 2 KB | Lente de velocidade (v5 r15/r16): `LENS`, `lensTarget`, `lensTick` (chamado no embrulho do `updateCamera` no `js/99`); o pass `lensPass` fica no `js/02-render.js` e entra no `render()` do `js/45` |
| `js/61-trincado.js` | 5 KB | Vidro trincado (v5 r28): `CRACK` (texturas de canvas trinca/furo, 2 materiais), `crackTick` (vida ≤55/≤30 → trincas; chamado no embrulho do `convRiderTick` no `js/99`), `crackShot` (furo do `carOccShot`), `crackClear` (no embrulho do `repairCar`) |
| `js/62-marcas.js` | 4 KB | Marcas de bala (v5 r29): `MARKS` (InstancedMesh de 180, textura de canvas), `bulletMark(h)` (chamado no `playerShoot` com o resultado do `rayHit`), `markTick` (no embrulho do `weaponTick` no `js/99`), `markClear` |
| `js/63-motor-som.js` | 20 KB | Som do motor (v1 r8) e batida de metal `metalCrash` (v1 r18, usada por `crashSound`): perfis `MOTOR_K`/`MOTOR_OF`, gravação das camadas (`motorRender`, `motorPrepStep`), voz `ENGV` (`motorVoice`, `motorSetKind`, `motorApply`, `motorStop`) |
| `tools/desktop/server.cjs` | 30 KB | Servidor online próprio (v5 r31): cópia em JavaScript do `online/api.php` (mesma API e tabelas; node:sqlite; senha scrypt) + servidor dos arquivos do jogo. Ligado pela aba SERVIDOR do app de PC (`main.cjs`, IPC `ccss-server`), pelo `AppImage --server` ou `node server.cjs`. **Mudou o api.php? Repetir aqui.** |
| `hospedagem/index.php` + `.htaccess` | 5 KB | Site (gta.linuxuniverse.com.br) servindo o jogo de dentro do zip de entrega (v5 r31); `online/` fica fora do zip |
| `js/64-pbr.js` | 9 KB | **PBR dos atlas de canvas (v1 r21; relevo genérico tirado na v1 r163)**: `pbrFromCanvas` (altura por tom → normal/oclusão/aspereza, no loading), `pbrCityAtlases` (atlas de fachadas, de superfícies e janelas abandonadas, chamado no `generateCity`), `mapPbrPatch(mat,tex,uv)` (lê no shader do material, base pelas derivadas da UV), `pbrGenericChunks` (todo MeshStandard sem `map` e sem `NO_GZ`, via ShaderChunk) |
| `tex/pbr/*.png` + `tools/pbr-gen.js` | 6×~170 KB | **PBR (v1 r19)**: texturas prontas de relevo/oclusão/aspereza (256×256 RGBA: R,G = normal x,y · B = AO×cavity · A = aspereza, .5 = a do material) de asfalto, calçada, areia, tijolo, reboco e concreto. Feitas pelo `tools/pbr-gen.js` (Node puro, sem dependência) a partir de height maps procedurais (`PRESETS`) ou de um PNG qualquer (`--in`); `--maps DIR` grava height/normal/ao/curvature/cavity/roughness + `previa.html`. Lidas no SURF (`js/07`). A pasta `tex` está na lista `web` do `tools/build-release.sh` (APK). |
| `js/65-gadgets.js` | 26 KB | **Jetpack e arma de portais (v1 r28)**: `JP` (`jpMove` chamado pelo `updatePlayer`, `jpTick`, `jpMount`/`jpDismount`/`jpDrop`, `jpSave`/`jpLoad`, `jpCheat`), `PGUN` (`riftFire` chamado pelo `playerShoot`, `riftTick`, `riftCross` + `rayHit` embrulhado, `riftCheat`), modelos no `wpnParts` ('jetpack', 'portal'), itens escondidos do laboratório (`gadLabTick`), `gadPreMeshes` (js/56). Embrulha `enterExit`, `updatePlayer`, `weaponTick`, `plJump`, `generateCity`, `buildSave`, `applySave` |
| `js/66-hlod.js` | 12 KB | **HLOD dos chunks distantes (v1 r49)**: `hlodBuild` (fim do `generateCity`: grupos 2×2 de chunks, uma malha por material; peças lisas → `HLOD.bakeMat`; placas → atlas `hlodAtlasBuild`), `hlodTick` (chamado pelo `cullChunks`), `hlodShadowShow/Restore` (do `shadowChunksForce`), `hlodStats()`; desligar: `HLOD.on=false` |
| `js/67-oclusao.js` | 7 KB | **Occlusion culling dos chunks (v1 r50)**: consulta de oclusão da GPU (WebGL2) com a caixa de cada chunk/grupo de HLOD, desenhada pelo gancho `OCC.hook` (malha na cena, `onAfterRender`) logo depois dos opacos do passe principal; `occBegin`/`occVisible`/`occOut` chamados pelo `cullChunks` e pelo `hlodTick`; `occStats()`; desligar: `OCC.on=false` |
| `js/68-debug-sistemas.js` | 40 KB | **DEBUG de sistemas (v1 r56)**: painel `#dbgk` aberto pelo botão SISTEMAS ▸ do MONITOR (F3; também no celular). Abrir = cheat. Chaves `DBGK_DEF` (céu, nuvens, clima, água, prédios, detalhes, vegetação, chão, HLOD, peds, veículos, bichos, interiores, resto, partículas, minimapa): escondem por camada 31 (`dkHide`/`dkRestore`, máscara original em `userData._dkL`) e congelam o tique (embrulhos `dkWrap`; nada é apagado, religar volta igual). Só o jogador nunca some. Pula etapas do loading (peds/veículos/bichos/interiores) se marcadas antes de começar (`localStorage ccss_dbgk`). Lista de ms de CPU por sistema, chunks (só o meu/ao redor/só o meu ligado/todos/medir — ações pontuais, não segue o jogador), espelho do menu Gráficos (`DK_GFX`) e RECARREGAR CIDADE (`dkReload`, mesma seed). Flutuante/arrastável (r57, `ccss_dbgk_pos`); fechar o MONITOR com ele aberto só esconde o MONITOR (`DBGK.monKeep`) |
| `js/69-coletaveis-inst.js` | 6 KB | **Coletáveis instanciados (v1 r59)** `PKI`: as malhas dos coletáveis no chão (e os aros) saem do desenho pela camada 30 e um `InstancedMesh` por peça igual (geometria + material sem cor; cor por instância) desenha todas. `pkiTick` no `render`: só reescreve quando algo muda (itens parados). Pré-carga `pkiPreload` no `warmInitialViews`. Desligar: `PKI.on=false` |
| `js/70-medicao.js` | 12 KB | **Medição (v1 r60)**: `LOADP` (tempo de cada passo do último loading + maior travada; seção CARREGAMENTO do DEBUG; passos vêm do `GENP`/`genYield` do `generateCity`) e `BSEL` (teste seletivo no fim do benchmark: câmera fixa, 20:30, chuva congelada; cada chave do DEBUG e cada opção gráfica desligada sozinha entre duas bases; tabela "o que mais pesa neste aparelho" nos resultados e no .txt). Liga/desliga no menu do benchmark (`#benchSelOn`) |
| `js/71-desempenho.js` | 9 KB | **Desempenho (v1 r66)**: `MXF` (o `updateMatrixWorld` do three só recompõe a matriz local quando posição/rotação/escala mudaram e só multiplica quando ela ou o pai mudaram; `MXF.on=false` volta ao original) e `OCR` (culling de rua na CPU: mapa de alturas 4 m dos colisores `bld` com `.top`, leque de 256 raios na visão horizontal, caixa some se em todos os raios dela uma parede anterior passa por cima do topo; chunks no `cullChunks` antes do occlusion da GPU; carros e pedestres vão para a camada 2, que a câmera principal não desenha e a do sol desenha). Ambos entram no teste seletivo do benchmark |
| `js/72-grafico-auto.js` | 16 KB | **Gráfico AUTO (v1 r67)** `AUTO`: perfil padrão para todos, meta 60 (ou o limite de FPS se < 60). Janelas de 3 s do intervalo entre quadros desenhados (só jogando). Desce resolução (até 70%) e testa se melhorou 7%; se não, gargalo = CPU e vai direto pela escada `AUTO_RUNGS` (draw/object distance, sombras de postes, qualidade de sombra, densidades; o último degrau, sombras off, só em transição: loading/porta). Fundo + lento 18 s → trava em 30 (`AUTO.cap` no laço js/47). Sobe após 15 s folgado (falha = volta e bane 20 min). Nível por aparelho em `ccss_auto`; controle mexido pelo jogador fica travado (🔒); RECALIBRAR; BAIXO/MÉDIO/ALTO desligam. Também pré-compila no loading os clones de LOD com dither (`lodDitherPreload`) |
| `js/73-hud-barato.js` | 4 KB | **HUD barato (v1 r71)** `HUDW`: `hidden`/`className`/`textContent` (este só com no máx. 1 filho de texto) não escrevem se o valor é o mesmo — para o jogo todo, via protótipo; em EN não reescreve o PT que já foi traduzido. Minimapa parado redesenha a 10 Hz. `HUDW.on=false` desliga |
| `js/75-leve.js` | 3 KB | **Leve (v1 r70)** `LEVE`: embrulho do `renderer.renderBufferDirect` que devolve na hora desenho vazio (InstancedMesh count 0, geometria/drawRange/grupo com 0) — só com programa já compilado; `LEVE.n` = pulados no último quadro; `LEVE.far` = barcos longe espaçados (js/18 `riverBoatStep`) |
| `js/76-esteira.js` | 5 KB | **Esteira (v1 r82)** `WAKE`/`wakeTick` (chamado no `myTick`): lancha/jet ski/Vortex na água soltam pontos pelo caminho; cada ponto vira faixas de espuma (2 braços de cada lado que se afastam com a idade + turbulência no meio), esmaecem e somem (2,5–5,5 s). 1 Mesh aditivo com geometria dinâmica, criado na carga. DEBUG: chave Água / linha "Esteira das lanchas". |
| `js/81-lagoa.js` | 12 KB | **Lagoa da roça (v1 r129)** `LAKE`/`lakeChoose` (no `generateCity`, depois do milharal; gerador próprio `seed^0x1a6e0a`; 1 ou 2 quarteirões rurais livres, nunca marco fixo), `lakeH`/`lakeGY`/`lakeWet` (chão, rampa de grama→terra que escorrega para a água, `LAKE_Y`), `lakeRecut` (furo no chão), `lakeBlock` (montagem no `buildChunk`), `lakeMap`; píer com jet ski (`JET.spots` `lake:true`); suja (`dirty`, lixo boiando) se `vegAut>.3`. Desligar: `LAKE.on=false` |
| `js/82-ilha-mar.js` | 8 KB | **Ilha no mar (v1 r129)** `SISLE`/`sisleChoose` (embrulho do `buildPiers`; gerador `seed^0x15e5ea`; tamanho = o da lagoa; logo além da rota dos navios, fora do mapa), `sisleH`/`sisleLand`/`sisleGY` (chão/água/barco), `sisleTick` (bicho com arma, cópia do `forestTick`, chamado no embrulho dele), `sisleMap`. Montagem no `buildChunk` (bloco "ILHA NO MAR"). Desligar: `SISLE.on=false`. Não confundir com a micro-ilha do rio (`city.isle`/`ISLE`/`isleTick` do js/36) |
| `js/83-pesca.js` | 30 KB | **Pesca (v1 r131; toda água v1 r176)** `FISH` (canoa só na lagoa de 2 quarteirões; E/□/BUZINA alterna navegar/pescar, v1 r160; v1 r176: píeres da praia e do rio (`fishSpot`, `pierY`), lancha com vara a bordo (`fishInBoat`), água genérica `fishWet`/`fishZoneAt`/`FISH.wy`, espécies por água (colunas de `FISH_SP`), cardumes `FISH.hot`/`fishHotTick`/`fishHotAt` com gaivotas, pescador da marina `fishDoors`/`city.fishMarina` vende vara $40): vara (suporte do píer), arremesso, boia (puxar/recolher), peixes (`FISH_SP`, silhuetas instanciadas), briga (tensão/arrancada/lado da vara), sacola, compradores nas portas da roça (`buyersTick`, `city.fishDoors`), canoa (tipo `canoe` do js/17). `fishTick` (embrulho do `myTick`), `fishHint` (js/06), `fishAct` (embrulho do `ctxAct`). Desligar: `FISH.on=false` |
| `js/84-nado.js` | 5 KB | **Nado (v1 r153)** `SWIM`: `swimEnter` (no lugar do `drown` ao cair na água funda: mar, rio, lagoa), `swimTick` (sai no raso), `swimStam` (fôlego: normal estável, Shift gasta, parado recupera; zerou afoga), atlas do nado 2D/2.5D (`swimPrepare`, `swimSprite`); pose 3D = `uSwim` no `js/49`. DEBUG: chave `nado` |
| `js/85-agua-unica.js` | 6 KB | **Água única + lixo que boia (v1 r159)**. A regra da água (mar, foz, rio, lagoa, vão da levadiça) mora no `js/04` (`waterLevel`/`waterBed`/`waterKind`/`waterCalm`/`wadeDepth`/`drownAt`); aqui ficam `FLOAT` (`floatAdd` na montagem do rio sujo e da lagoa suja, `floatBuild` no `preloadCityRegions`, `floatTick` no `aqTick`: barris e lixo numa malha só com `M.solid` que balança com o `waterBob`) e `synthInlandGrid` (grade neon do mar também no rio e na lagoa do Synthwave, mesmo material do `synthGrid`). DEBUG: chave Água. Desligar: `FLOAT.on=false` |
| `js/86-lotes-material.js` | 9 KB | **Lotes por material (v1 r173)**: `CBAT`, `cbatBuild` (fim do `generateCity`), `cbatSync` (fim do `cullChunks` e antes de render com outra câmera), `cbatLiveMat`. Malhas fixas dos chunks com o mesmo material viram 1 `BatchedMesh` (multi-draw); originais vão para as camadas 2/3/4 (sombra/raio/nada). Desliga: `CBAT.on=false`, DEBUG › Lotes. |
| `js/87-lanchonete.js` | 30 KB | **Lanchonete BURGÃO + iF0de (v1 r193)**: `burgLot` (metade do lote do supermercado: prédio de franquia, drive-thru com faixas registradas como estacionamento, placa em poste, quiosque iF0de com a scooter `c.food`), `burgBuild`/`burgEnsure` (salão em `SAFE.IN−220`, piso espelhado = cena duplicada em `scale.y=-1` sob piso transparente), `burgEnter`/`burgExit`/`burgRoomTick` (palco `'burger'`), `burgTick` (porta + drive-thru: `CTX.burg='drive'`), `burgBuy` ($15, +60 vida), `burgAct`, `burgHide`; missão `food` (`foodStart`/`foodNext`/`foodUpdate`/`foodHud`). |
| `js/88-cassino-castelo.js` | 12 KB | **Cassino-castelo (v1 r198)**: `casCastleBuild` (exterior do Sunset Royale = castelo da Point Haze repintado: menagem, torres com telhado cônico, muralha, portão, vagas no pátio, carro VIP; geometria no MB `hazeCastle` do chunk) e `casGuardTick`/`CASG` (seguranças na porta e no portão). |
| `js/99-pos-carga.js` | 1 KB | Anti z-fight dos interiores (zfWrap) + fim da proteção de carga |

Os CSS entram na ordem do número (a cascata depende disso); `05-fenda.css` fica no meio do `<body>` como no index antigo. `online/api.php`, `sw.js`, `lib/`, `radios/` etc. não mudaram.

---

