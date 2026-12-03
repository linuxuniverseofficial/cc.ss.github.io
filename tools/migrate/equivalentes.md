# Remendos e sistemas do jogo × recursos prontos do three r187

Pedido do José (2026-12-03): onde o three já tem algo que faça o mesmo papel, usar o dele, desde que a aparência geral continue parecida e as mecânicas/travas não mudem. Esta tabela é a varredura: cada efeito da §2b (`contexto/03-render-shaders.md`) e cada sistema de desempenho, com o equivalente no three e a decisão.

Medições: SwiftShader, seed 716540, vista inicial (2 núcleos; desktop real ≈ 2–3× mais rápido na CPU).

## Decisões

| Nosso | Equivalente no three r187 | Decisão | Por quê |
|---|---|---|---|
| LOD dos chunks (`chunkLod`, faixas 50/70/100 m com **dither** e fade de 0,3 s) | `THREE.LOD` (troca seca por distância, com `hysteresis`) | **Fica o nosso** | O `THREE.LOD` não faz dither nem fade: a troca ia "estalar" na tela. Mesmo custo de CPU. |
| HLOD (`js/66`, 2×2 chunks viram uma malha por material) | não existe | Fica o nosso | — |
| Oclusão por consulta na GPU (`js/67`, `OCC`) e cânion de rua (`OCR`) | não existe no core (`occlusionTest` não existe no WebGL do three) | Fica o nosso | — |
| Lotes por chunk (`MB`) | `BufferGeometryUtils.mergeGeometries` | Fica o nosso | O `MB` monta a geometria na geração (anti z-fight, faixas de vértice por árvore/semáforo/lixeira); o do three só junta geometria pronta. |
| **Vértices repetidos** (`MB(false)` em plantas, floresta, semáforos e lixeiras) | **`BufferGeometryUtils.mergeVertices`** (já no bundle desde a r87) | **FEITO (v1 r88)** | Medido: chunks com 4,34 mi de vértices → 2,50 mi soldando (−42%). Quase tudo vem de 4 malhas: plantas 1,08 mi → 0,28 mi, floresta 0,41 → 0,09, semáforos 0,17 → 0,06, lixeiras 0,15 → 0,07. Economia estimada ~55 MB de buffer (importa na BC-250 com 256 MB de VRAM). **Trava:** árvore que cai, semáforo que quebra e lixeira derrubada (`js/13`: `treeRescale`, `knockBin`, `debrisRestore`, quebra do semáforo) recortam o objeto pela faixa de vértices `v0..v1` da malha sem índice. Soldar exige reescrever esses recortes para usar o índice (faixa de índices por objeto) e soldar objeto por objeto (para a faixa continuar contínua). O `mergeVertices` do three custa ~1,5 µs/vértice aqui (~2,7 s no loading para as 4 malhas): soldar o **protótipo** de cada árvore/semáforo/lixeira uma vez e montar com índice sai de graça. |
| Personagens 3D (`C3_VS`: pose por peça no vertex shader, ragdoll por uniforme) | `SkinnedMesh` + `Skeleton` | Fica o nosso | O efeito é o mesmo (osso por peça), mas `SkinnedMesh` muda programa, pré-carga, sombra e o visual PS1; área protegida. Sem ganho medido. |
| Sprites 2D/2.5D dos personagens | `Sprite`/`SpriteMaterial` (já é do three) | Já é do three | — |
| Sombras de ped, coletáveis, guarda-sóis | `InstancedMesh` (já é do three) | Já é do three | — |
| Cache de sombra estática (`SHADOW_CACHE`) | `shadowMap.autoUpdate=false` + `needsUpdate` | Já usa o do three por baixo | O cache por cima (estáticos guardados, móveis por cima) não existe no three. |
| Bloom | `UnrealBloomPass` | Já é do three | — |
| Lente de velocidade (`lensPass`) | `ShaderPass` (do three) com shader nosso | Fica | Não há efeito pronto igual (barril + borrão radial + aberração). |
| Antisserrilhado com bloom ligado | `WebGLRenderTarget({samples:4})` (MSAA no composer, WebGL2) | **Não agora** | Muda o visual (bordas lisas) e custa VRAM/GPU. Pode virar opção nova de Gráficos (fora do AUTO por padrão). |
| Água (`waterPatch`: ondas, céu, sol, cáusticas) | addon `Water` (espelho com render target) | Fica o nosso | O `Water` do three desenha a cena de novo num espelho (mais caro) e tem outro visual. |
| Céu e nuvens (`skyMat`) | addon `Sky` (Preetham) | Fica o nosso | `Sky` não tem nuvens; trocar mudaria o céu. |
| Reflexo do céu na lataria (`CAR_SKY_GLSL`) | `envMap` com `PMREMGenerator.fromScene(céu)` | **Candidato (opção)** | Nativo do material, mas muda o visual da lataria e precisa refazer o PMREM quando a hora muda. Só se o José quiser testar lado a lado. |
| Reflexo nas janelas + cômodo atrás do vidro (`winReflPatch`/`wrRoom`) | não há interior mapping/paralaxe oclusivo no WebGL do three | Fica o nosso | — |
| Vidro das fachadas (`fwTex`/`fwCrisp`) | — | Fica | Leitura nítida de atlas, não existe pronta. |
| PBR das superfícies e dos atlas (`PB_GLSL`, `js/64` `mapPbrPatch`) | `normalMap` sem tangente (`perturbNormal2Arb`, mesmo método por derivadas) | Fica o nosso | Nossa leitura é em coordenada do mundo/atlas por tipo de superfície; o `normalMap` do three só lê pela UV do material. |
| Texturas procedurais SURF (areia, asfalto, tijolo), bueiros, faixas, grama, grão (`GZ_GLSL`) | — | Fica | Procedural pela posição no mundo; não há equivalente. |
| Sombra das nuvens no chão (`CLDSH`) | (light cookie não existe no WebGL do three) | Fica | — |
| Brilho do asfalto molhado, brilho de janelas, neon (`SHFX`) | — | Fica | — |
| Barro no carro (`mudInject`), chapisco da pintura | — | Fica | — |
| Poço do metrô, cães/gatos 3D, vista dos portais | `ShaderMaterial` (do three) | Fica | Shaders pequenos, próprios. |
| Pré-carga (`renderer.compile` em cenas temporárias, `js/56`) | `renderer.compileAsync` (espera o `KHR_parallel_shader_compile`) | **FEITO (v1 r89)**: `ccProgramsReady` (js/00) no fim da pré-carga | Na r187 o `compile` só dispara a compilação; a espera fica no 1º uso. `compileAsync` no fim da pré-carga garante que nada espera no jogo (regra da pré-carga). O `js/27` já usa no aquecimento da cena. |
| Luz legada (`lights_pars_begin` reescrito no compat) | luz física do three (intensidades × π) | Fica no compat | Mudar as 13 leituras de intensidade e todas as luzes muda o visual; o compat mantém igual ao r128 sem custo. |

## Ordem sugerida
1. ~~Soldar vértices~~ — feito na v1 r88: `mbWeldMap`/`mbGeoWeld` (js/03, mesmo critério do `mergeVertices` do three, calculado uma vez por protótipo GEO), plantas/floresta/semáforos/lixeiras viraram lote com índice, `mbRangeIndex` nos recortes do `js/13`. Cidade inteira: −25 a −27% de vértices nas 4 seeds de referência (716540: 17,6 mi → 12,8 mi), seeds iguais, lado a lado igual.
2. `compileAsync` no fim da pré-carga (conferir com o embrulho do `renderBufferDirect`: 0 programa compilado no jogo).
3. Opções novas só se o José pedir: MSAA com bloom, `envMap` na lataria.

## Itens 3, 4 e 5 da Fase 9 (medidos na v1 r93)

- **5 · Uniforms compartilhados (UBO / `UniformsGroup`): não se aplica.** No three, `uniformsGroups` só funciona em `ShaderMaterial`; luz, neblina e sombra dos materiais embutidos (Standard/Lambert/Basic, onde estão quase todos os remendos) continuam como uniform comum. Medido num quadro (seed 716540, `tools/migrate/uniformcount.cjs`): 468 envios, dos quais `modelViewMatrix` 101, `modelMatrix` 85, `normalMatrix` 21 (por objeto, não vão para bloco nenhum) e `directionalShadowMatrix` 79 (reenviado a cada troca de programa). O que reduz isso é ter menos programas/desenhos (itens 3 e 4), não UBO.
- **3 · BatchedMesh:** desenhos num quadro (`tools/migrate/drawcount.cjs`): ~167 dos chunks, ~115 do HLOD, resto atores/efeitos. Juntar os lotes de mesmo material de todos os chunks num `BatchedMesh` (multi-draw, corte por item) cortaria ~150 desenhos (~0,02 ms de CPU cada aqui → ~3 ms). **Trava:** o LOD com dither (`lodSoftBind`) clona o material por chunk para o fade; no `BatchedMesh` todos os itens dividem o material, então o fade teria de ir para um dado por item (textura de cor/alfa do `BatchedMesh` + remendo no shader). Também mexe no cache de sombra, oclusão e HLOD por chunk. Reescrita grande do LOD.
- **4 · Trecho do chunk por quadra:** reordenar os triângulos do índice por quadra é seguro (as faixas `v0..v1` dos objetos são de vértice, não de triângulo), mas sem multi-draw só dá para desenhar um trecho contínuo por malha. Ganha triângulos (GPU), não desenhos (CPU, que é o gargalo aqui). Só vale junto com o item 3 (multi-draw do `BatchedMesh`).
