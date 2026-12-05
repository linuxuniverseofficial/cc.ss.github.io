<!-- Parte do contexto do Coastal Chaos (dividido do antigo CONTEXT.md, linhas 458–494). Mapa: CONTEXT-MAP.md -->
## 8. Bugs que já existiram (não reintroduzir)
- **Cruz vermelha (v1 r47):** emblema protegido; vida/hospital/ambulância/kit usam coração (`heartRuns`/`heartShape` em `js/01-base.js`).
- **Sumiço com opacidade nunca no material compartilhado (v1 r44)**: fade de carro/objeto clona o material antes de mexer em `opacity`/`transparent` (`carFadeMats`). Usar `carGlassMat`/`carBodyMat`/material `cached` direto apaga aquela peça em todos os veículos até recarregar (vidros sumindo na troca de personagem).
- **Câmera que aponta pela mira não pode ter a posição atrasada (v1 r40)**: se a direção vem do `PL.yaw`/`PL.pitch` direto (sobre o ombro com arma), a posição tem que sair da mesma mira no mesmo quadro (`TPSC`); lerp só na posição = "engasgo" ao girar. Lerp de posição só serve quando a câmera olha para o boneco (punhos).
- **`PL.down` nunca negativo (v1 r26)**: testar sempre `PL.down>0` (nunca `!PL.down`); um resto negativo escondia a arma na mão até morrer.
- **Prédio escalonado = um colisor por recuo com `c.top` (v1 r26, Sunset Tower)**: um colisor só na base faz o `roofTop` achar um recuo do meio. `bldAt` devolve o recuo mais alto (`skyTier`).

- Gangues de território: ativação individual só com linha de visão e jogador junto do beco. O movimento usa o retângulo do beco e a grade de colisão. Tiros usam a primeira interseção para limitar o traçante e bloquear dano.
- **Letreiro de prédio piscando (v4 r17, hospital):** o lote `neon` zumbe/falha por células de 12 m (SHFX) e some com dither no LOD "mid"; letreiro fixo (cruz, faixa) vai no `neonSt`. Caixa colada noutra não pode ter topo/ponta no mesmo plano (passar 4–6 cm) e cruz é haste + 2 braços, sem caixas sobrepostas.
- Inimigos controlados por tick próprio (gangues `empGangTick`, agiota, campanha, guardas do banco, demogorgons da Rampage, inimigo da floresta): retomar o controle SÓ por `hostileHold(q)` (`js/32`). Ele ignora morto/hp≤0, deixa o `down` (derrubado) no chão até levantar e zera `rot` ao voltar para `clerk`. Forçar `clerk` direto num `down` deixava o corpo deitado deslizando atrás do jogador (v4 r14).

- Pasta pública chamada `icons/` não funciona no Apache do Debian (`Alias /icons/` padrão) — ícones do jogo ficam em `appicons/`.

- Ruído por vértice em geometria **não indexada** (ex.: `IcosahedronGeometry` do three r128) racha as faces e deixa tudo facetado (o monte de terra da obra até a r26). Para deformar, usar `icoIndexed(det)` (vértices compartilhados) e `computeVertexNormals` depois.

- `prologueFade(action)` cuja `action` encerra o prólogo (`PROLOGUE.cut=null`) deixava `#storyBlack` preto pra sempre (o clarear roda no tick do fade). Hoje o fade trata isso (r43). Testar fim de cena SEM o skip: o skip avança o fade num tick só e esconde o bug.

- Sprites invisíveis/errados ao trocar mundo ou sombras (v184, v254): ver §2.
- Objetos piscando no (0,0) por 1 quadro ao nascer: §2 (r22).
- Peds da história com roupa errada no modo 3D: §2 (r16).
- Carro do jogador com motorista NPC no conversível (r16).
- Batida no nascimento da blitz (r16); afogamento em loop na fuga (r11).
- Carro duplicado na garagem ao carregar (r23).
- Rádio tocando em carro estacionado/na garagem (r17).
- Tradução: `LANG_RE` substitui chaves de `LANG_EN` **dentro de qualquer texto** (com borda de palavra). Chave curta e genérica ("SKATE", "RAIO", "SAIR") troca palavras em outros textos → usar frases inteiras; rótulos curtos traduzir localmente (ex.: `SK_EN`).
- `//` no meio de linha comenta o resto do script ("Unexpected end of input").
- Diálogo/cutscene pausam `updatePlayer`/peds: ator que chega antes do diálogo → `actorShowNow`.
- Dados do Liar's Dice presos em "roll" (dado dormindo acordado por colisão) — r13.
- Ped deitado no cais "que não levanta" = corpo do canal arrancado da água por `pedRiverWall` (r33): corpo (`p.corpse`) é isento.
- Grama da praça (`park`) acima do chão de colisão cobrindo rastros e base central sem colisor (r55): pisos de quarteirão ≤ ~0,25 (ver §9 r55).
- Câmera da sinuca "pulando pra Nárnia" após a tacada → follow cam do mesmo lado (r9).
- Piso do shopping com faixas azuis/vermelhas (dev r1 → corrigido na dev r2.3): com o `MB` indexado, um quad vira 4 vértices (ou 3, se `c===d`), não 6. Código que grava em `mb.p/n/c/u` por **deslocamento fixo** depois de um `quad` (`base+j*3` com `j=3`, `for(i<6)`) escreve além do fim do array e desalinha cor/UV de TUDO que vem depois no mesmo lote. Regra: depois de emitir geometria, alterar só por laço de vértice (`for(k=start;k<mb.p.length;k+=3)`), escolhendo o vértice pela posição, nunca pelo número dele no quad. `mbCheck` (em `MB.mesh`) avisa no console (`MB desalinhado`) se as contagens divergirem.

---

- **Janela nova com botões precisa funcionar no controle (v3 r28).** Ou entra no `padDialog` (navegação espacial `padNavFocus`, ○ fecha, ✕ clica; campo de texto → `padTextKey`/MINIKEY; cor → `padColorStep`), ou ganha um handler próprio no `padPoll` como `skUiPad`. Se o clique redesenha os botões (`innerHTML=''`), devolver o foco ao mesmo lugar. Antes da r28 a tela do online e a skate shop não navegavam no controle.

- **Colisor pequeno precisa de altura para o tiro (v1 r145).** O `rayHit` usa `shotColTop(b)`: prédio = telhado, `bin` = `bin.top` (ou `height+.2`, 0,9 m), resto = `low` ou **2,4 m**. Objeto baixo novo sem `low`/`bin.top` segura bala no ar e deixa marca flutuando (aconteceu com os sacos de lixo do beco da gangue).
