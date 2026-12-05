<!-- Parte do contexto do Coastal Chaos (dividido do antigo CONTEXT.md, linhas 1–50). Mapa: CONTEXT-MAP.md -->
# Coastal Chaos: Sunset Shores — CONTEXTO

**Builds e GitHub Releases** — siga o [guia de publicação](RELEASES.md) para gerar, validar e publicar o APK, o EXE Windows, o AppImage Linux e o ZIP da revisão.

**Chromium obrigatório nas builds desktop.** Todo EXE Windows e todo AppImage Linux deve incluir o Chromium via Electron e usá-lo ao abrir o jogo por padrão.

**DEBUG de sistemas sempre atualizado (José, v1 r58).** Toda mecânica, objeto ou sistema novo (ou mexido) precisa ser checado no painel DEBUG (`js/68-debug-sistemas.js`, F3 → SISTEMAS ▸): tem que sumir/congelar pela chave certa (`DBGK_DEF` + `dkSweep`/`dkWrap`), aparecer no medidor de CPU (`DBGK_PROF`) se tiver tique próprio e voltar igual ao religar. Não deixar cair no "Resto do cenário": se pesa, ganha chave própria (ex.: coletáveis na r58). Registrar no §9 o que foi checado.

**Validação de GLB obrigatória.** Após qualquer alteração gráfica, de modelagem, iluminação, materiais, texturas, shaders, efeitos ou LOD, exportar pelos botões **Cidade, Área e Interior** do monitor e importar os arquivos no Blender. Comparar com o jogo na mesma seed, horário e local. Conferir UVs, instâncias, cores, emissão, normais, rugosidade, AO, transparência e sobreposição de LODs. Para efeitos dependentes do tempo ou da câmera, verificar a representação estática e registrar o que o arquivo reproduz.

**r135 — direção em alta.** O esterço dos carros considera velocidade, entre-eixos e aderência. O contraesterço recupera autoridade durante o deslizamento.

**r138 — pneus e arranjo (DESLIGADO na r140: o José preferiu a sensação da r137; não religar sem ele pedir e sem comparar com a r137).** Carro de rua: carga por roda = estática + transferência (`CARPH.transfer`); atrito cai com a carga (`loadSens`); aderência lateral cai um pouco depois do pico (`fall`). O arranjo (FF/FR/MR/RR/4x4) vem de `VLAYOUT` e decide peso estático e rodas com tração. Não voltar a escalar rigidez e atrito juntos só pela carga estática: isso deixa todo carro neutro.

Documento de trabalho: mecânicas atuais, travas, delimitações das missões, regras de render e bugs que já existiram (para não voltarem).
O histórico completo antigo (PixelCity v1–v301, v26–v78 e v79 r1–r24, ~690 KB) foi arquivado em `backup/CONTEXT.historico.md`: consultar por `grep` só quando precisar da origem de uma decisão.
Regras de edição e funções comuns: `CLAUDE.md`. Em conflito vale: pedido atual do usuário > código > este documento.

> ## ⚠️ REGRA OBRIGATÓRIA — NADA DE TEXTURA LISA (José, v1 r16)
> **Nenhuma superfície do jogo pode ter cor lisa.** Tudo precisa de algum ruído, desgaste ou variação (vivacidade), no mesmo espírito do que já existe na grama, na pele dos personagens, na lataria, na areia, no asfalto e nas paredes (SURF).
> - Já resolvido de forma global pelo **GRÃO** (`GRAO`/`GZ_GLSL`, `js/02-render.js`): todo material lambert/phong/standard SEM `map` ganha sozinho manchas largas, manchas médias, desgaste e grão fino em coordenada de mundo, sem programa novo. Objeto novo com esses materiais já nasce com grão.
> - **MeshBasic com luz própria** (interiores: `roomLitMat`, `mallMat`, móveis de cor) NÃO ganha sozinho: material novo desse tipo passa por `gzOn(mat)` (e o guardião `gzKeepMeshes` no `js/56` cobre `MeshBasic` de cor simples). Luz, lâmpada, neon, LED, tela, halo e vidro ficam lisos de propósito.
> - Material **com `map`** precisa ter o ruído na própria textura (canvas) ou no seu shader. Quem já tem ruído próprio (lataria `carLampInject`, água `waterPatch`, `surfPatch`, boneco `charModel3D`) usa `gzOff(mat)`/`gzOffSh(sh)` para não somar dois.
> - Mesma regra nos 3 mundos (Sunset Shores, Synthwave, Invertido) e na Point Haze. Detalhes em §2 e §2b.

> ## ⚠️ REGRA OBRIGATÓRIA — IMPOSTOR SEMPRE COM PBR (José, v1 r109)
> **Todo impostor novo (árvore, arbusto, alga, milho, pedra, galho, junco, lixo…) usa o material PBR dos impostores** (`MeshStandardMaterial` com o `timpPatch` do `js/78-arvores-impostor.js`): rugosidade por pixel (folha × tronco/sólido), oclusão pela profundidade gravada no alfa do atlas de normal e contraluz nas folhas. Nada de Lambert/Basic em impostor. O modelo sai do gerador `tools/arvores` (atlas cor + normal/profundidade, 10×10 fotos) e entra pelos caminhos que já existem: `timpAdd`/`timpAddProp` (por instância, giro em Y) ou a variante por `instanceMatrix` (`timpPosI`, rotação completa — milharal). Pré-compilar no `timpPreMeshes`.

> ## ⚠️ REGRA OBRIGATÓRIA — TRANSPARENTE DE DOIS LADOS EM UMA PASSADA (José, v1 r142)
> **Nada pode ser desenhado duas vezes por ser transparente de dois lados.** O three desenha todo material `transparent:true` + `side:DoubleSide` em DUAS passadas (verso e frente) e marca `needsUpdate` nas duas a cada quadro: +1 desenho por objeto e o shader rechecado 2× por quadro (lixo e CPU). No centro da seed 73292 eram 16 objetos = +16 desenhos e 32 rechecagens/quadro.
> - Já resolvido de forma global pelo **FSP** (fim do `js/00-three-compat.js`): todo material transparente com `depthWrite:false` ou `blending:AdditiveBlending` vai em uma passada sozinho. Material novo assim não precisa de nada.
> - Transparente de dois lados **com `depthWrite` ligado** ainda vai em 2 passadas: material novo desse tipo deve, nesta ordem, (a) usar `alphaTest` sem `transparent`, (b) usar `side:FrontSide` se o verso não aparece, (c) usar `depthWrite:false`, ou (d) pôr `forceSinglePass:true` no material. Duas passadas só com motivo escrito no comentário (objeto fechado em que o verso aparece através da frente).
> - Conferir: nenhum material com `material.version` subindo a cada quadro (teste do registro da r142) e o número de desenhos no F3. Mudar o lado/depthWrite em tempo de jogo troca a variante de shader: só no loading ou numa transição (regra da pré-carga).

> ## ⚠️ REGRA OBRIGATÓRIA — TUDO NOVO DA CIDADE VAI PARA OS LOTES POR MATERIAL (José, v1 r175)
> **Nenhuma peça nova da cidade pode desenhar sozinha por chunk.** Desde a r173–r175 as malhas dos chunks com o mesmo material são desenhadas juntas, um desenho por material para a cidade toda (`CBAT`, `js/86-lotes-material.js`: `BatchedMesh` com multi-draw, montado no fim do `generateCity` pelo `cbatBuild`). Objeto, enfeite, prédio, rua ou detalhe novo tem que cair num lote.
> - **Entra sozinho** quem é filho direto de `ch.group`, montado até o fim do `generateCity`, com matriz identidade (coordenadas de mundo, como o `MB` faz) e material único opaco que não seja `ShaderMaterial`: malha comum (`mb.mesh(...)`) e `InstancedMesh` sem atributo por instância. Material novo cria um lote novo sozinho; prefira reaproveitar um material da cidade (`city.M`), porque cada material é um desenho.
> - **Fade de LOD:** malha nova com pontilhado entra na lista do `chunkLod` (`ch._lodFade`, `js/12`) **e** no `cbatFadeSet` (`js/86`); o lote lê o alfa do `lodSoftBind`.
> - **Mexe no jogo?** Posição de malha comum que muda (cai, quebra, cresce): pôr no `cbatEditSet` e sempre `position.needsUpdate=true`. Instanciado: sempre `instanceMatrix.needsUpdate`/`instanceColor.needsUpdate=true` depois de `setMatrixAt`/`setColorAt`. Trocar `geometry` no lugar só com a geometria já incluída no lote (como `M.poleGeo`/`M.poleGeoLo` no `cbatMakeIM`); trocar `material` de malha de chunk no jogo NÃO aparece (o lote usa o do loading).
> - **Patch de shader** com posição no mundo: além de `#ifdef USE_INSTANCING … instanceMatrix`, fazer o mesmo com `batchingMatrix` em `#ifdef USE_BATCHING`.
> - **Render com outra câmera** que liga chunks extras (`ch.group.visible=true`): chamar `cbatSync()` antes do `renderer.render`.
> - **Fica fora de propósito** (desenha sozinho): transparente, aditivo, atributo por instância (`aCurb` do brilho dos postes), coisa que nasce depois do loading ou fora do chunk (carros, peds, efeitos). Se precisar excluir: `o.userData.noBatch=true`.
> - **Conferir:** console `[cbat] lotes N pedaços M` no loading; `CBAT.on=false` × `true` com a mesma imagem e menos desenhos no F3. Detalhes em §2 (`contexto/03-render-shaders.md`, "Lotes por material e camadas").

> ## ⚠️ REGRA OBRIGATÓRIA — UM MILHARAL POR MAPA (José, v1 r146)
> **Toda seed gera exatamente UM milharal, de 1 ou 2 quadras** (lote rural de 1 quarteirão ou lote fundido de 2; sorteio 50/50 pelo gerador próprio `0x6c0a7e11` em `generateCity`, `js/10`). Antes eram até 6 lotes espalhados e, com 2–3 na tela, o quadro desandava. Não aumentar o número nem o tamanho sem o José pedir.

> ## ⚠️ REGRA OBRIGATÓRIA — PRÉ-CARGA (José, v4 r49)
> **Toda novidade no jogo (objeto, efeito, material, shader, textura, personagem, veículo, interior, HUD com canvas) precisa estar pronta desde o loading.** Nada pode ser montado ou compilado na primeira vez que aparece em jogo — isso gera travadas (picos de 70–500 ms; a r46 achou atlas 2.5D dos cães/gatos montados na hora e shaders do barro, ped morrendo, folhas e paraquedas compilando no meio do jogo).
> - **Shader/programa novo** (material novo, `onBeforeCompile`, `ShaderMaterial`, variação de `alphaTest`/`transparent`/`side`/`map`/instancing/cor por instância/`receiveShadow`): criar **guardião** no `js/56-precarga.js` (`preKeep`, compilado com `renderer.compile` no mesmo contexto/cena de quem usa) — o three r128 apaga o programa quando o último material que o usa leva `dispose`, então clone por objeto também precisa de guardião.
> - **Atlas/textura de canvas** montados em jogo (sprites, roupas, bichos, placas, telas): gerar no `charPreload3D`/`warmCityGPU` (loading e troca de modo/mundo), nunca no 1º quadro em que aparecem.
> - **Clone de material por objeto** (sujeira, queimado, cor): reaproveitar material/programa (`customProgramCacheKey` compartilhado) e pré-compilar uma amostra no loading.
> - **Geometria/material por spawn**: cache/pool (nada de `new …Geometry` a cada spawn ou a cada dia sem `dispose`).
> - **Conferir antes de entregar**: medir com o embrulho de `renderer.renderBufferDirect` (registra programa novo em `renderer.properties.get(mat).currentProgram`) andando pela área nova em 2.5D e 3D, Modern/Synthwave/Invertido — meta: **0 programas compilados no meio do jogo**. Scripts de referência da r46: `meas3.js`/`meas6.js` (picos e programas novos). Detalhes e regras em §2 (r46) e §8.

> ## ⚠️ REGRA OBRIGATÓRIA — CHEAT NOVO CONFERIDO EM TODAS AS ENTRADAS (José, v1 r28)
> **Todo cheat novo tem que ser conferido no controle, no teclado, no toque (celular), no card clicável e no menu Comandos → Cheats.**
> - Teclado: o código digitado durante o jogo (`cheatKey`) e a caixa de cheat. Controle: a sequência `p:` no `CHC.list` (sem ser sufixo nem trecho de outra sequência — conferir com script). Toque/card: tocar no card em Comandos → Cheats roda o cheat (`cheatTap`). Menu Comandos: o card aparece com descrição em `CHEAT_DESC` + `LANG_EN`.
> - O que o cheat entrega também precisa funcionar nas 3 entradas (ex.: jetpack: Espaço / ✕ segurado / botão de pulo do toque; F / △ / botão de contexto).

> ## ⚠️ REGRA OBRIGATÓRIA — OBJETO NOVO COM TEXTURA PBR (José, v1 r28)
> **Todo objeto novo precisa de PBR** (relevo/oclusão/aspereza, §0b `js/64-pbr.js` e `tex/pbr/`): relevo/aspereza vêm do **próprio desenho** (José, v1 r163): material com `map` de canvas → `pbrFromCanvas(canvas)` + `mapPbrPatch` no loading. Material só com cor (`MeshStandardMaterial` sem `map`) fica com a aspereza/metal dele + o GRÃO de cor — o relevo genérico projetado no mundo (`pbrGenericChunks`) SAIU. Objeto que se move (arma, gadget, item na mão) leva `gzOff` (grão/relevo em coordenada de mundo escorre por cima = "mofo"), como `wpnPbr` (js/13). Só luz, neon, brilho, tela e vidro ficam de fora.

---

## 0. Como registrar mudanças

- **v1 r1 (29/11/2026, José): depois da v5 r36 a numeração volta para v1 r1** (`GAME_VER=1`; 1–79 seguem em `saveVersionCompatible`, saves da v5 abrem). Zip de entrega = sempre `ccss.zip` (substitui o anterior em `/mnt/project-files/entregas/`), pasta interna `v1/` (era `v77/`). A versão fica só na mensagem. Release: tag `ccss-v1-rN`, arquivos `ccss-v1-rN-…`.
- **v3 r1 (21/11/2026): depois da v2 r70 a numeração passou para v3 r1** (`GAME_VER=3`, zip `coastal-chaos-v3-rN.zip`; saves v1/v2 continuam abrindo).
- **v3 r37: o jogo foi dividido em arquivos (§0b).** Daqui pra frente: editar só o arquivo afetado, subir a build com `sh tools/nova-build.sh rN` e dizer na entrega quais arquivos mudaram.
- Cada entrega = `rN` novo. **Numeração reorganizada: depois da v79 r49 vem v1 r1** (`GAME_VER=1`). Subir `BUILD_TAG` (topo do `index.html`) e `version.txt` juntos. Zip `coastal-chaos-v1-rN.zip` com a pasta `v77/`. `backup/index.anterior.html` = build entregue anterior.
- Registrar no **§9 Registro recente** (topo da lista): causa, o que mudou, o que foi testado e o que NÃO foi. Quando uma regra nova nascer de uma correção, levar a regra para a seção do sistema (§2–§8) e enxugar o registro.
- Saves: `GAME_VER=1` (era 79; a lista de compatíveis aceita 1–79, então saves antigos abrem), schema `v:1`, série `pixelcity-restart-1`. `saveVersionCompatible` lista as versões aceitas; não confundir com `BUILD_TAG`.

