# Coastal Chaos: como o jogo fica leve

Este arquivo explica, em linguagem de gente, cada truque que o jogo usa para rodar bem em PC fraco, celular e na BC-250. Ele é **mantido junto com o jogo**: toda otimização nova entra aqui (o que é, por que ajuda, onde mora no código e como desligar para testar). O registro técnico detalhado fica em `contexto/09-registro-v1.md`.

Versão de referência: **v1 r97**, three.js r187 (só WebGL2).

---

## Antes: onde o jogo gasta

Um quadro do jogo tem três custos principais:

- **CPU (JavaScript):** decidir o que aparece, mover carros e pedestres e preparar cada "desenho" para a placa de vídeo. Cada objeto desenhado separado (*draw call*) custa um pouco de CPU. Neste jogo, **a CPU é o gargalo mais comum**, principalmente no celular e na BC-250.
- **GPU (placa de vídeo):** pintar os pixels na tela. Pesa com resolução alta, sombras, efeitos e muitos pixels desenhados um por cima do outro.
- **Memória:** RAM (as cópias em JavaScript) e VRAM (memória da placa de vídeo). Quando a VRAM estoura, a placa passa a usar a RAM do sistema, tudo fica lento e, na BC-250, a GPU chegava a reiniciar.

Cada técnica abaixo ataca um ou mais desses custos.

---

## 1. Desenhar menos coisas (alivia a CPU)

### Cidade em pedaços (chunks) com corte pela câmera
A cidade é gerada em blocos quadrados (*chunks*). A cada quadro, o jogo confere quais chunks estão dentro do campo de visão da câmera; os de trás e dos lados nem são enviados para desenhar. A "caixa" de cada chunk é calculada nas coordenadas reais do mundo, para o corte ser preciso.
- **Por que ajuda:** num quadro típico, mais da metade da cidade fica fora da tela.
- **Onde:** `cullChunks` em `js/12-chunks-lod.js`.

### Níveis de detalhe (LOD) com troca em pontilhado
Os detalhes de um chunk somem conforme a distância. Desktop: miudezas de perto aos 50 m, objetos do meio aos 70 m, postes aos 100 m. Celular: 16 / 40 / 80 m. A troca não é seca: o objeto some em **pontilhado** (cada pixel aparece ou não, e a proporção muda aos poucos). Parece um esmaecer, mas sem transparência de verdade, que seria cara e deixaria ver através do prédio.
- **Por que ajuda:** coisa pequena e longe ocupa poucos pixels mas custaria um desenho inteiro.
- **Onde:** `chunkLod`, `lodSoftBind` e `lodSoftStep` em `js/12-chunks-lod.js`. A distância acompanha o slider "Distância de objetos".

### Material mais simples de longe
Acima de ~100 m, paredes, telhados e mobília trocam o material completo (luz física, relevo) por um mais simples (Lambert). A diferença quase não se vê de longe e o custo por pixel cai.
- **Onde:** `farMaterial` em `js/12-chunks-lod.js`.

### Cidade distante simplificada (HLOD)
Bem longe, grupos de 2×2 chunks são trocados por **poucas malhas prontas, uma por material**, com todas as placas e texturas pequenas juntas numa imagem só (*atlas*). Quatro chunks com dezenas de desenhos cada viram um punhado de desenhos.
- **Onde:** `js/66-hlod.js`. Montado no loading; não liga se a distância de visão for curta (preset BAIXO).

### Oclusão: não desenhar o que está atrás de prédio
Duas técnicas trabalham juntas:
- **Consulta na GPU (OCC):** o jogo pergunta à placa de vídeo, com caixas invisíveis, se algum pixel de um chunk distante apareceu no quadro anterior. Se não apareceu por alguns quadros seguidos, o chunk é escondido. A resposta é assíncrona (chega 1–2 quadros depois), então nada espera a GPU. Fica em `js/67-oclusao.js`.
- **Cânion de rua na CPU (OCR):** a partir da planta dos prédios, o jogo lança uns 256 "raios" do jogador pela tela e marca o que cada um alcança antes de bater num prédio. Chunks, carros e pedestres fora desse alcance não são desenhados. Fica em `js/71-desempenho.js`.
- **Por que ajuda:** numa rua cercada de prédios, a maior parte da cidade "na frente" da câmera está escondida.

### Geometria fundida por chunk (lotes)
Na geração, todas as caixas, molduras, calçadas e detalhes de um chunk que usam o mesmo material são **fundidos numa malha só**. Mil objetos viram poucos desenhos por chunk.
- **Onde:** a classe `MB` em `js/03-texturas-malhas.js`, usada pelo `buildChunk` (`js/11`).

### Instâncias: mil cópias num desenho só
**Grupos vazios não vão para o desenho (r97):** cada modelo de carro e cada tipo de coletável tem seu grupo de instâncias, e a maioria fica com zero cópias na tela. O three ainda preparava e mandava esses desenhos vazios (programa, uniforms, buffers). Agora grupo vazio fica invisível: **−112 desenhos** num quadro da seed 208817 (821 → 709).

Objetos repetidos e móveis usam `InstancedMesh`: a mesma forma desenhada várias vezes de uma vez só, cada cópia com sua posição e cor. Exemplos: postes, semáforos, fios, rodas dos carros, partículas, sombras dos pedestres, coletáveis no chão (`PKI`, `js/69`), guarda-sóis da praia.

### Nada de desenho à toa (v1 r168)
- **Brilho dos postes de dia:** cada chunk tinha um desenho para o brilho das lâmpadas mesmo com tudo apagado. Agora some quando nenhum poste do chunk está aceso (`lampGlowSync`, `js/13`).
- **Fios longe:** os cabos somem junto com os postes na faixa de longe do LOD (`CABLOD.on=false` desliga, `js/12`).
- **Skate:** 11 peças viraram 4 malhas, uma por material (`SKMERGE.on=false` desliga, `js/33`). De 14 para 4 desenhos por skate, na tela e na sombra.
- **Marcas de pneu:** cada marca nova envia só o pedaço novo para a placa, não o buffer inteiro de 384 KB (`skRange`, `js/22`).
- **Ganho medido:** ~22 desenhos a menos de dia na vista pesada da seed 724200 (586 → 564), mais 10 por skate visível.

### Lotes por material: vários chunks num desenho só (v1 r173, etapa 1)
- **O que é:** antes cada chunk visível mandava um desenho por material (paredes, telhados, calçadas, detalhes...). Agora, no loading, as peças fixas de todos os chunks que usam o mesmo material viram uma malha grande só (`BatchedMesh`). A cada quadro o jogo monta a lista dos pedaços dos chunks visíveis e a placa recebe **um desenho por material** com todos eles (multi-draw).
- **Por que ajuda:** o custo de CPU é por desenho, não por triângulo. Paredes de 20 chunks custavam 20 desenhos; agora custam 1.
- **Onde mora:** `js/86-lotes-material.js` (`CBAT`, `cbatBuild`, `cbatSync`). O material do lote é uma "vista ao vivo" do original (`cbatLiveMat`): cor, textura, dia/noite e efeitos mudam junto, sem cópia. As malhas originais continuam lá para colisão, sombra e HLOD, só saem da câmera principal pela camada; as que não fazem sombra nem sobem para a placa.
- **Como desligar:** `CBAT.on=false` no console (volta na hora) ou DEBUG › "Lotes por material".
- **Ganho medido:** vista pesada da cidade na seed 724200: 488 → 413 desenhos; Synthwave 304 → 273 (teste por software). As etapas 2 e 3 levam para os lotes o que tem transição de LOD (postes, placas, plantas, janelas de longe) e o que é instanciado.
- **Etapa 2 (v1 r174):** o que some com o pontilhado do LOD (postes de rua não instanciados, placas, plantas, lixeiras, janelas de longe...) também entrou nos lotes. O pontilhado agora lê a transparência de cada pedaço dentro do lote, sem uma cópia de material por chunk. A sombra também sai do lote: as malhas originais não sobem mais para a placa. Vista pesada da seed 724200: 502 → 350 desenhos.
- **Etapa 3 (v1 r175):** postes, luminárias, lentes dos semáforos e fios (antes um grupo de cópias por chunk) também entraram: cada cópia vira um pedaço do lote com a posição e a cor dela. Vista pesada da seed 724200: de dia 499 → 287 desenhos, à noite 628 → 377.
- **Memória:** a cópia do lote na RAM é solta depois de subir para a placa (os lotes com coisa que cai, como lixeira e árvore, guardam só a posição). Desde a etapa 2 a placa guarda só o lote, não as originais.

### Só recalcular o que se mexeu
- **MXF:** o three recalcula a posição de cada objeto todo quadro; o jogo só faz isso quando o objeto realmente mexeu (`js/71`).
- **MXH (v1 r165):** o que está escondido (`visible=false`: interiores fechados, peças trocadas pelo LOD, objetos guardados) não entra na conta das posições a cada quadro. A conta é refeita quando ele volta a aparecer ou ganha uma peça nova. Ganho medido no SwiftShader: 1,05 → 0,53 ms por quadro. Desligar: `MXH.on=false` no console (`js/71`).
- **Sem lixo por quadro:** os valores só são gravados quando mudam e os objetos temporários são reaproveitados. Isso evita que o coletor de lixo do navegador trave o jogo de tempos em tempos.

### Ordem de desenho esperta
Objetos sólidos são desenhados antes dos recortados (folhas, grades, placas vazadas). Assim a placa de vídeo descarta mais pixels escondidos cedo (`OSORT`).

### Materiais compartilhados
O mesmo material serve a cidade inteira. Isso significa um shader compilado uma vez só e menos trocas de estado na placa de vídeo entre um desenho e outro.

### Árvores-impostor (r100)
Cada árvore e coqueiro virou um "impostor": um quadrado de 2 triângulos sempre virado para a câmera, pintado com fotos do modelo detalhado tiradas de 144 direções (atlas octaédrico feito fora do jogo por `tools/arvores`; desde a r101: 10×10 fotos de ~410 px num atlas 4096²). O shader escolhe as 3 fotos mais próximas do ângulo de onde se olha e mistura. **Ganho medido (seed 716540):** as árvores antigas tinham ~481 mil triângulos (29% da cidade); agora são ~3,3 mil árvores × 2 = ~6,5 mil triângulos, em 6 desenhos (um por tipo, mata separada porque não faz sombra). Os modelos detalhados (1–5 mil triângulos cada) nunca são desenhados. **Custo:** memória de vídeo das fotos (r101, mais nítidas): ~360 MB no PC (cor 4096² + normal 1024² × 4 tipos, com mipmaps); com o perfil leve (`MOB_LITE`) a cor cai para 2048² (~105 MB); no celular 1024²/512² (~27 MB). **PBR (r108):** o mesmo atlas também dá rugosidade (folha × tronco pela cor) e oclusão do miolo (profundidade já gravada): mais qualidade sem textura nova; custo só no cálculo de luz por pixel. **Onde:** `js/78-arvores-impostor.js`; atlas em `tex/arvores/`. **Como desligar:** `TIMP.on=false` antes de gerar a cidade.

### Árvores fora da tela não fazem conta (v1 r161)
- **O que é:** as ~38 mil cópias de impostor (árvores, mato, pedras, algas, milho) vão para a placa num punhado de desenhos e, antes, todas faziam a conta cara do impostor (escolher 3 fotos, virar o quadrado) mesmo atrás da câmera. Agora o próprio shader testa a bolha de cada cópia contra a câmera (ou contra a câmera da sombra) e, se está fora, encolhe o quadrado a um ponto e pula a conta.
- **Por que ajuda:** corta trabalho de vértice na GPU sem gastar nada de CPU (nenhum laço por árvore no JavaScript, nenhum desenho a mais).
- **Onde mora:** `timpOut` no `TIMP_VS` (`js/78-arvores-impostor.js`).
- **Como desligar:** `TIMP_CULL.value=0` no console (vale na hora, sem recompilar).
- **Ganho medido:** no SwiftShader não aparece (fica dentro do ruído); o ganho é de GPU e falta medir na BC-250 e no celular.

### Ocupantes de conversível prontos no loading (v1 r161)
- **O que é:** a figura 2D "sem mochila" de cada roupa de pedestre, usada por quem anda de conversível, é desenhada no loading.
- **Por que ajuda:** antes era desenhada no canvas na 1ª vez que cada roupa passava num conversível (~3 ms de trava por roupa).
- **Onde mora:** `riderAtlasPreload` (`js/56-precarga.js`).
- **Como desligar:** não precisa; sem ela o jogo volta a desenhar na hora.

### Mato denso barato (r104)
O mato extra (+7,5 mil árvores, +14 mil arbustos, ~2,4 mil algas na seed 716540) entra nas MESMAS malhas de impostor das árvores: cada um é só mais uma instância de 2 triângulos, sem desenho novo (9 desenhos para toda a vegetação). As folhas no chão são uma única malha instanciada (~11 mil manchas). Arbusto não tem colisor (não pesa na física) e, no celular/perfil leve, entra pela metade. Custo que fica: pixels recortados sobrepostos dentro da mata (GPU). **Onde:** `js/79-mato.js`. **Como desligar:** `MATO.on=false`, `MATO.leaf=false`, `MATO.alga=false` antes de gerar a cidade.

### Cenário-impostor (r110)
Pedras, rochas, troncos, tocos, galhos, juncos, aguapés, capim, flores, sebes, vasos, lixo e árvores secas são instâncias de 2 triângulos nas mesmas malhas de impostor (um desenho por tipo, para o mapa todo). As bolinhas verdes e as pedras lisas que viraram impostor saíram dos lotes da cidade. **Custo:** ~120 MB a mais de VRAM no PC (13 atlas 1024² + a árvore seca 2048²; no celular 4× menos) e pixels recortados. **Onde:** `js/80-enfeites.js`, `js/11-buildChunk.js`. **Como desligar:** `ENF.on=false`.

### Milharal impostor (r109)
Cada pé de milho era um modelo de 24 triângulos; agora é um quadrado com as fotos de um pé detalhado, que segue a inclinação de cada pé (balança, amassa). Com o dobro de pés (pedido do José), o milharal foi de ~770 mil para ~128 mil triângulos na seed 716540. **Onde:** `js/59-milharal.js` + `timpPosI` no `js/78`. **Custo:** recorte sobreposto dentro do milharal (GPU).

### Grama sorteada só perto da câmera (r99)
Os gramados ganharam tufos de capim, mas o jogo não guarda tufo nenhum: no loading ele anota só os triângulos verdes do chão (~2 mil na cidade, ~215 KB) e os retângulos que barram tufo (prédio, lixeira, objeto pequeno). Quando a câmera anda 4 m, sorteia de novo os tufos num raio de 30–45 m, com sorteio fixo por triângulo (o tufo volta sempre no mesmo lugar). Tudo vai numa malha só: um desenho para até 24 mil tufos, 6 triângulos cada, sem sombra projetada. Giro, tamanho, vento e o encolher na borda ficam no shader. **Onde:** `js/77-grama.js`. **Como desligar:** Gráficos › GRAMA = DESLIGADO (o AUTO baixa para MÉDIO no degrau 4 e desliga no 12). **Custo medido:** guardar os pontos prontos seriam ~35 MB (1,2 milhão de tufos); o resorteio leva ~4–7 ms a cada 4 m andados no SwiftShader (CPU lenta de teste).

### Modelos com o número certo de polígonos (r98)
Peça pequena não precisa de cilindro de 16 lados nem de tampa que nunca aparece. O jetpack caiu de 1.864 para 1.040 triângulos (cilindros de 10 lados onde não se nota, sem tampa quando a ponta fica dentro de outra peça ou sob uma cúpula). Os tanques ficaram com 14 lados porque o anel achatado em volta deles é justo: com menos lados o tanque atravessa o anel. **Onde:** `wpnParts('jetpack')` em `js/65-gadgets.js`. **Ganho:** pequeno (é um objeto só), mas vale a regra para modelos novos.

---


### Transparente de dois lados em uma passada (v1 r142)
O three desenha todo objeto transparente de dois lados duas vezes (primeiro o verso, depois a frente) e, a cada vez, manda refazer a checagem do shader. Para quem não grava profundidade (`depthWrite:false`) ou soma luz (aditivo), a ordem não muda nada na tela, então agora vai uma vez só.
- **Por que ajuda:** menos desenhos e nada de recalcular o shader a cada quadro (era o maior gerador de lixo dentro do three).
- **Onde:** `FSP` no fim de `js/00-three-compat.js`.
- **Como desligar:** `FSP.on=false` antes do loading.
- **Ganho medido:** centro da seed 73292: −10 a −16 desenhos por quadro, 32 → 0 rechecagens de shader por quadro, ~140 KB a menos de lixo por quadro.

### Impostores mais leves na memória (v1 r142)
Os 20 tipos de impostor usavam 40 texturas: 412 MB de pixels guardados na RAM e 549 MB na placa de vídeo. Agora nenhum atlas passa de 2048 no PC, e a cópia da imagem na RAM é solta depois de enviada à placa (se o WebGL perder o contexto, as imagens são recarregadas).
- **Por que ajuda:** menos RAM e menos VRAM, sem mudar o desenho (só as árvores muito de perto ficam um pouco menos nítidas).
- **Onde:** `TIMP.MAX`, `TIMP.freeCpu`, `timpFreeCpu`, `timpReloadAll` em `js/78-arvores-impostor.js`.
- **Como desligar:** `TIMP.MAX=0` (volta o 4096) e/ou `TIMP.freeCpu=false`, antes do loading.
- **Ganho medido:** pixels 412 → 220 MB, VRAM 549 → 293 MB (−269 MB no processo da GPU no teste por software).

## 2. Gastar menos por pixel (alivia a GPU)

### Sombra dos prédios guardada (cache de sombra)
Sombra é cara: a cena é desenhada de novo do ponto de vista do sol. Como prédio não se mexe, o jogo desenha a sombra da cidade **uma vez**, guarda e, a cada quadro, copia o resultado e só desenha por cima o que se move (carros, pessoas). A sombra da cidade só é refeita quando o sol anda ou algo quebra (árvore caindo, por exemplo).
- **Onde:** `SHADOW_CACHE` em `js/02-render.js`.

### Sombra estável e ajustável
A posição do "sol" é arredondada ao tamanho de um pixel do mapa de sombra. Sem isso, a sombra tremeria (*shimmer*) ao andar. Distância de sombra, qualidade, sombras detalhadas e sombra de postes são configuráveis em Gráficos.

### Efeitos ligados por um número, sem recompilar
Brilho do sol no asfalto molhado, brilho de janelas e neons, reflexo nas janelas, texturas de superfície: as chaves de Gráficos só mudam um número dentro do shader (`SHFX`, `js/07`). Ligar ou desligar não recompila nada nem dá engasgo.

### Detalhe fino que some sozinho
As texturas procedurais (areia, asfalto, tijolo, grama, bueiros) são calculadas no próprio shader pela posição no mundo, sem imagem. O detalhe fino se apaga com a distância medindo o tamanho do pixel na tela: sem chiado (*moiré*), sem custo de LOD, e tudo corta aos 170 m.

### Fachadas nítidas numa leitura só
As janelas vêm de um atlas de 256×2048. O shader lê o atlas nítido de perto e suavizado de longe numa única leitura, sem costura a cada 8 andares (`fwTex`, `js/07`).

### Bloom, resolução e FPS ajustáveis
O brilho (*bloom*) roda numa resolução adequada à tela (`bloomResFit`). A resolução interna do jogo e o limite de FPS são configuráveis. O AUTO mexe na resolução sozinho (seção 5).

### Reflexo das poças com lista própria
A câmera do reflexo ignora o que não precisa aparecer refletido (objetos na camada 1), desenhando menos.

### Bordas lisas só quando pedido (MSAA, r90)
Com bloom ligado, o jogo perderia o antisserrilhado. A opção "Bordas lisas com bloom (MSAA)" devolve as bordas lisas, mas custa GPU e VRAM. Por isso só liga no ALTO manual e no benchmark ALTO; o AUTO nunca liga.

### Efeitos baratos de propósito
A esteira dos barcos é uma malha só, desenhada de uma vez, sem shader próprio (`js/76`).

---

### AMD FSR 1 (ampliar resolução menor com bordas nítidas)
Com a RESOLUÇÃO INTERNA abaixo de 100%, o jogo desenha menos pixels e o navegador esticava a imagem (borrada, ou em blocos abaixo de 45%). Com o botão **AMD FSR 1** (logo abaixo da barra) a imagem pequena é ampliada pelo FSR 1 da AMD: EASU (amplia seguindo as bordas, 12 amostras por pixel) e RCAS (nitidez adaptativa, 5 amostras). O resultado fica bem mais perto da resolução nativa do que o esticado.
- **Por que ajuda:** deixa usar resolução interna menor (menos trabalho de GPU por pixel) sem a imagem ficar mole. **Não acelera a CPU**, que é o gargalo do jogo hoje (≈12,9 ms de CPU contra 7,6 ms de GPU na RX 6600): o ganho de FPS só aparece quando a GPU é quem segura.
- **Onde:** `js/54-fsr.js` (shaders, redireciono do alvo "tela" para o alvo pequeno `FSR.rt` durante o `render()`); `applyRenderScale` em `js/02-render.js` (canvas na resolução da tela, composer/bloom na resolução interna).
- **Custo:** 2 desenhos de tela cheia na resolução da tela + o alvo pequeno com MSAA 4×. CPU medida: ≈0,1 ms por quadro (média, teste por software). GPU não deu para medir no teste por software; estimativa para RX 6600 em 1080p: ≈0,2–0,4 ms.
- **Como desligar:** desmarcar a opção (`S.fsr=false`). Sem a opção, ou a 100%, o caminho de desenho é exatamente o de antes.

## 3. Gastar menos memória (RAM e VRAM)

### Vértices repetidos soldados (r88)
Árvores, semáforos e lixeiras eram montados com cada triângulo repetindo os próprios cantos. Agora cada forma é "soldada" uma vez (cantos iguais viram um só) e reaproveitada. A tela fica idêntica.
- **Ganho:** a cidade ficou com 25–27% menos vértices nas seeds de teste; plantas −74%.
- **Onde:** `mbWeldMap`/`mbGeoWeld` em `js/03` (chave `MBW.on`).

### Vértice menor (r91)
Cada vértice guarda posição, direção da face (*normal*), cor e coordenada de textura. Normal e cor ocupavam 12 bytes cada; agora usam 3 bytes cada (1 byte por eixo ou canal), com perda invisível. Lotes com cor "acima do branco" (brilhos) continuam no formato cheio.
- **Ganho:** buffers de normal e cor dos chunks de 47 MB para 12 MB (seed 716540). Importa muito para a VRAM da BC-250.
- **Onde:** `mbCompact` em `js/03` (chave `MBC.on`).

### Celular descarta a cópia da RAM (r93)
Depois que uma malha grande sobe para a placa de vídeo, a cópia dela em JavaScript não serve mais para nada. No celular, o jogo descarta essa cópia em detalhes de perto e do meio, mobília, detalhes de telhado e HLOD.
- **Ganho:** −113 MB de memória do jogo (seed 716540).
- **O que se perde (só no celular):**
  - o .GLB exportado sai sem esses detalhes;
  - se a placa de vídeo cair, a página recarrega com o jogo salvo;
  - a medição de altura de telhado ignora enfeites.
- **Onde:** `GEODROP` em `js/03`.

### Uma textura por roupa
Pedestres 3D com a mesma roupa dividem a mesma textura; cada um só tem um "proxy" leve que escolhe o quadro da animação (`atlas8Shared`, `js/16`).

---

## 4. Sem engasgo no meio do jogo

### Tudo pronto no loading (regra do projeto)
Todo shader, efeito, textura, personagem, veículo e interior é preparado na tela de loading. A primeira vez que algo aparece no jogo não pode compilar nem montar nada. Meta conferida nos testes: **0 shaders compilados andando**.
- **Onde:** `js/56-precarga.js`. Como conferir: embrulho do `renderer.renderBufferDirect` (`tools/migrate/systems.cjs`).

### Compilação termina no loading (r89)
O navegador pode compilar shaders em paralelo, mas o resultado só seria conferido no primeiro uso. O jogo espera a compilação terminar e faz esse primeiro uso ainda no loading (`ccProgramsReady`, `js/00`).

### Regiões enviadas para a placa no loading
Toda a cidade é enviada à GPU antes de liberar o jogador (`warmCityGPU`).

### Resolução muda antes do quadro
Quando o AUTO troca a resolução, a troca entra numa fila e é aplicada logo antes do próximo desenho. Antes, isso causava um quadro preto piscando no celular.

### Placa de vídeo caiu? Volta no lugar (r92)
No desktop, se a placa de vídeo reinicia, o jogo espera ela voltar, refaz os personagens, as sombras e os shaders e continua de onde estava, sem recarregar a página. No celular (por causa da r93), recarrega com o jogo salvo.

---

## 5. Adaptação automática e medição

### Gráfico AUTO (padrão)
O AUTO mede o FPS enquanto você joga, descobre se o gargalo é CPU ou GPU e desce uma **escada de 18 degraus (r97)**, do que menos aparece para o que mais aparece: nuvens e água mais simples, distância de visão e de objetos em passos pequenos, sombra de postes, reflexo das poças, qualidade e alcance da sombra, trânsito e pedestres aos poucos, bloom e, por último, desliga as sombras. A resolução pode cair para 90% cedo (quando o gargalo é GPU), para 80% só a partir do degrau 9 e para 70% a partir do 13, e nunca abaixo disso, para não embaçar. Ele lembra o nível de cada aparelho. Controle que o jogador mexer fica travado (🔒) e o AUTO não mexe mais nele.
**Sem efeito sanfona (r96):** descer é rápido (alivia na hora), mas subir é desconfiado. O AUTO só volta a pesar o gráfico depois de **5 minutos sem nenhuma mudança**, com 90% desse tempo na meta de FPS e com **folga de verdade**: o trabalho de cada quadro cabendo em até 70% do tempo dele (bater 60 FPS no limite não conta). Se mesmo assim ele subir e precisar descer em até 5 minutos, aquele nível vira o **teto** do aparelho: ele nunca mais sobe acima dele (fica guardado; RECALIBRAR apaga). Vale também para voltar de 30 para 60 FPS.
- **Onde:** `js/72-grafico-auto.js`. A linha AUTO no F3 (bloco CENA) mostra o degrau, o gargalo o que foi mudado em relação ao ALTO e o teto aprendido.

### Perfil leve no celular
No celular (`MOB_LITE`) as faixas de LOD são menores, há menos luz de poste e o reflexo começa desligado.

### Ferramentas para medir
- **MONITOR (F3):** FPS, CPU, GPU, RAM, VRAM, desenhos, triângulos e tempo de cada sistema.
- **DEBUG de sistemas:** cada sistema tem uma chave para desligar e medir a diferença. Mostra o render por dentro (sombra, cena, outros passes) e as chamadas à placa de vídeo (`js/68`).
- **Benchmark:** percurso fixo com perfis BAIXO/MÉDIO/ALTO, para comparar aparelhos e versões.
- **Ferramentas da migração** em `tools/migrate/`: prints lado a lado, contagem de desenhos e de uniforms, solda, memória, perda de contexto.

---

## Avaliado e deixado de fora (por enquanto)

- **BatchedMesh (juntar desenhos de chunks diferentes):** só ~65 dos ~160 desenhos dos chunks dá para juntar, e ~40 deles trocam de material com a distância. O ganho estimado é ~1 ms de CPU, contra muito risco (LOD, sombra, oclusão, HLOD). Aguardando os testes no celular e na BC-250.
- **Uniforms compartilhados (UBO):** o three só permite isso em material de shader próprio; quase todo o jogo usa os materiais padrão com remendos.
- **Reflexo do céu "real" na lataria (envMap):** testado; o José achou irreal.
- **Caixa d'água como impostor:** cada uma tem ~70 triângulos e já vai junto no lote do telhado (desenho zero a mais). O impostor custaria mais (textura extra, recorte por pixel) do que economiza. Impostor só compensa em modelo de milhares de triângulos, como as árvores novas.

---

## Como acrescentar uma otimização aqui

Ao entregar uma otimização nova:
1. Coloque-a na seção certa, com o mesmo formato:
   - o que é, em uma ou duas frases;
   - por que ajuda;
   - onde mora no código;
   - como desligar para testar;
   - ganho medido (aparelho e seed).
2. Atualize a "versão de referência" no topo.
3. Se uma técnica foi retirada ou trocada, mova-a para "Avaliado e deixado de fora" com o motivo.

### Milharal deitado: quadrado recortado e metade dos pés
Cada pé de milho é uma foto num quadrado bem maior que o pé (quase tudo transparente). Deitados, esses quadrados se empilhavam no chão e a placa de vídeo pintava dezenas deles no mesmo pixel. Agora o quadrado é cortado no tamanho do pé quando visto de lado, e, quando o milho está deitado, 1 pé em cada 2 encolhe até sumir (o tapete continua cheio).
- **Por que ajuda:** menos área transparente para pintar e metade das camadas.
- **Onde:** `timpPosI`/`tCrop` em `js/78-arvores-impostor.js`; `cornMatrix` em `js/59-milharal.js`.
- **Ganho medido:** milharal todo deitado em volta da câmera 11,6 → 6,6 s por quadro no teste por software (≈ −43%); fica mais leve que o milharal em pé.

### Milharal: reenviar só os pés mexidos
Quando um carro passa pelo milharal, só uns 300 pés mudam por quadro, mas o jogo reenviava à placa de vídeo uma faixa contínua do menor ao maior pé mexido. Como as fileiras vizinhas ficam em pontos diferentes da lista, essa faixa virava quase o lote inteiro. Agora vão só os trechos mexidos.
- **Por que ajuda:** muito menos dados por quadro indo para a placa de vídeo, que era o que pesava ao andar e derrapar no milho.
- **Onde:** `cornFlush` em `js/59-milharal.js`.
- **Ganho medido:** carro fazendo curva dentro do milharal: ~713 KB → ~1,7 KB por quadro.

### Milharal com metade dos pés e LOD mais cedo
Olhando o milharal de lado, cada pixel ficava atrás de dezenas de quadrados quase todo transparentes (a foto de um pé fino). A densidade voltou à de antes do impostor (metade), o quadrado de cada pé ficou mais justo e o milharal começa a rarear mais perto (todos os pés até 50 m, metade até 120 m).
- **Onde:** `step` e `L.mesh.count` em `js/59-milharal.js`; `tCrop` em `js/78-arvores-impostor.js`.
- **Ganho medido:** ao lado do milharal −37% no tempo do quadro; de cima −27% (teste por software).
- **Testado e descartado:** trocar o milharal distante por um "tapete" (caixa com a foto). Ganha de cima, mas fica feio.

### Milho em 3D, não impostor
O impostor (foto do objeto num quadrado) é ótimo para copa de árvore, que é cheia e tapa o que está atrás. O pé de milho é fino e o milharal é vazado, então cada pixel atravessava dezenas de quadrados quase transparentes. Voltou o modelo 3D (folhas opacas: a placa de vídeo desenha a folha da frente e descarta o resto), maior e com mais folhas.
- **Onde:** `CORN_IMP` e `cornGeo` em `js/59-milharal.js`.
- **Como voltar:** `CORN_IMP=true`.
- **Ganho medido:** mesmo número de pés, o 3D com o dobro da altura custou 154 contra 686 ms do impostor (teste por software, só o milharal).

### LOD de bonecos 3D, postes de luz e torres
Coisas que aparecem muito e quase sempre de longe agora têm uma versão de longe com menos triângulos, trocada pela distância (mesmo material: não compila nada).
- **Bonecos 3D:** 1.446 → 582 triângulos além de 28 m (`c3GeoLo`, `js/49`). Na rua, quase todos os pedestres estão longe.
- **Postes de luz:** versão simples por chunk além de 90 m (`M.poleGeoLo`, `lampLodTick`, `js/13`).
- **Torres de alta tensão:** 1.048 → 568 triângulos além de 70 m (`pylonGeom(...,true)`, `pylonLodTick`, `js/13`).
- **Esferas pequenas** (lâmpadas, bolinhas) com menos lados.
- **Como desligar:** trocar as distâncias das funções `c3Place`/`lampLodTick`/`pylonLodTick` por um valor enorme.


### Relevo só do próprio desenho (v1 r163)
- **O que é:** saiu o "relevo genérico" que era projetado em todo objeto sem textura (postes, bancos, armas...). Relevo e aspereza agora só vêm do desenho do próprio objeto, calculados no loading; objeto só com cor usa a aspereza do material.
- **Por que ajuda:** uma leitura de textura e umas contas a menos em cada pixel desses objetos, e uma textura a menos na memória. Também tirou o efeito de "mofo" nas armas.
- **Onde mora:** `js/64-pbr.js` (comentário da v1 r163) e `wpnPbr` em `js/13-postes-armas.js`.
- **Ganho medido:** não medido no celular; no teste (headless) não muda o número de desenhos.

### Pesca em toda água sem custo novo de shader (v1 r176)
- **O que é:** a pesca no píer, na lancha e os cardumes reaproveitam só materiais que já existiam na pesca da lagoa (vara, linha, anéis e peixes instanciados); os peixes pulando são uma única malha instanciada (até 32 cópias, 1 desenho) e as gaivotas em cima do cardume usam as malhas instanciadas das gaivotas que já voavam. A direção de pesca no píer (procura de água em 16 direções) fica guardada por 0,3 s enquanto o jogador não se mexe.
- **Por que ajuda:** nada novo é compilado no meio do jogo (a pré-carga da pesca agora compila também os peixes pulando e as gaivotas, que antes compilavam na 1ª revoada), e a busca de água não roda a cada quadro.
- **Onde mora:** `js/83-pesca.js` (`fishPreload`, `fishHotTick`, `FISH.spC` em `fishSpot`).
- **Como desligar:** `FISH.on=false` (pesca inteira) ou a chave `pesca` do painel DEBUG.
- **Ganho medido:** 0 programas compilados durante o teste (píer, lancha, cardume e gaivotas, seed 716540); a busca do píer leva ~0,01 ms.

### Fumaça dos pneus sem encher a tela (v1 r177)
- **O que é:** no drift, a fumaça dos pneus do carro do jogador sai em menos nuvens e menores (6 por segundo por roda em vez de 14, até 2,5 m em vez de 3,4, um pouco mais opacas para ficar com a mesma cara), e qualquer nuvem grande de fumaça colada na câmera vai sumindo e deixa de ser desenhada.
- **Por que ajuda:** cada nuvem é um quadrado transparente; perto da câmera, uma só cobre a tela inteira. No drift com a câmera atrás do carro elas se empilhavam até ~30 telas inteiras de transparência por quadro, o que põe a placa no talo — e aí o "CPU" do monitor também sobe, porque o envio do quadro fica esperando a placa.
- **Onde mora:** `js/45-atualizacao-hud.js` (taxa e tamanho da fumaça do pneu, no laço dos carros do `update`) e `js/22-jogador.js` `syncPartInstances` (sumiço perto da lente).
- **Como desligar:** voltar os números da linha da fumaça do pneu (`14:5`, `.8,3.4`, `.35`) e tirar a linha `if(!p.add&&p.sc>.9)` do `syncPartInstances`.
- **Ganho medido:** no mesmo drift (SwiftShader, seed 724200), pico de 31 → 10 telas de transparência por quadro, média ~12 → ~3,4. A física do carro já custava menos de 0,2 ms por quadro e não mudou.

### Grama assada por chunk (v1 r178)
- **O que é:** os tufos de grama de cada chunk são sorteados uma vez só e guardados; quando a câmera anda 4 m, o jogo só escolhe os tufos que estão no raio e copia, em vez de sortear tudo de novo. Os chunks que estão chegando são preparados aos pouquinhos (até ~1 ms por quadro) e os que ficaram bem para trás soltam a memória.
- **Por que ajuda:** dirigindo, a troca dos tufos acontecia a cada ~6 quadros e levava 4–6 ms cada vez (engasgo de CPU). Os tufos são exatamente os mesmos de antes.
- **Onde mora:** `js/77-grama.js` (`grassTick`, `grassBake`, `grassPreBake`; números em `GRASS.PRE`, `GRASS.KEEP`, `GRASS.SLICE`).
- **Como desligar:** `GRASS.BAKE=false` no console (volta a sortear tudo a cada troca).
- **Ganho medido:** troca de 4 m de 5,5 ms → 0,12 ms (SwiftShader, seed 724200, dirigindo); memória extra ~0,7 MB.

