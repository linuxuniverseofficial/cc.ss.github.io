<!-- Parte do contexto do Coastal Chaos (dividido do antigo CONTEXT.md, linhas 322–338). Mapa: CONTEXT-MAP.md -->
## 5. Polícia e procurado
- X9 (testemunha) só no modo livre do mundo moderno; nunca no online, missões ou mundos especiais (r56).

- **Área de busca recortada (v4 r77/r78)**: a área deixou de ser círculo. `wzCells(x,z)` = quarteirões (células da grade, sem as de rio) cujo canto está a até 1,3×`wzSearchRadius()` pela malha de ruas (Dijkstra nos cruzamentos, mesmo grafo do GPS, sem mão única) a partir do crime; `z.cells` vai no save (`wantedZones[].cells`; save antigo recalcula). Dentro = `wzIn(z,x,z)` (célula do ponto ou a rua da borda, ±RW/2) — usar SEMPRE `wzIn`, nunca `hypot<z.r` (o `z.r` fica só como raio de referência para patrulha). Mapa: `wzCellsDraw` (vermelho = busca, azul = encerrando). Viatura de busca nasce dentro (`wzIn`) e some fora de 35 m da área (`wzNear`).
- Busca encerrada (disfarce completo, disfarce durante a perseguição, casa segura, Maskara): a área não some na hora — vai para `WZ.fade` (AZUL-MARINHO, esmaece em `WZ_FADE_MS`=20 s reais; não reconhece nem chama patrulha) guardando o nível de estrelas (`lvl`, salvo no save das zonas). Qualquer crime (`startWanted`) com o jogador dentro de uma área azul ainda viva devolve aquele nível (`wzFadeHit` → `wantedUp(lvl)`) e a área some. Legenda: "BUSCA ENCERRANDO" (ícone `wzOff`). Chuva no mapa = ciano/azul-piscina (`rgba(40,205,200)`, ícone `#4fd6cc`) — não confundir as duas. Troca de cidade/mundo limpa direto.

- Crimes vistos, ataque a viaturas/policiais e violência contra pedestres. Fuga por distância ou disfarce (roupa nova, pintura na oficina). Zona vermelha fica no mapa; roupa + carro reconhecidos reiniciam a perseguição (só um → 1 min de suspeita); 1 h de jogo longe expira.
- Shopping: policiais entram a pé e tentam prender sem atirar; provador aberto não prende.
- Policial novo a pé: `pal:copPal()` (sorteia um dos 5 tons de pele de `COP_PALS`, v4 r7), não `COP_PAL` fixo; roupa de NPC comum: `pick2(PED_PALS)` (tons já espalhados por `skinTone`).
- Sirene (v1 r27): quem toca é decidido só pelo `sirenCar(c)` (js/14); veículo de emergência novo entra por lá e pelo `c.emg` (trânsito: fura sinal, corta e o trânsito encosta via `EMGL`). Viatura perseguindo outro carro (`c.target`) TEM sirene.
- Maskara (item do Nathan, cheat THEMASK): disfarce, arsenal infinito, corre sobre a água.

- Policial morto larga pistola (12–24 balas) além do dinheiro (v4 r19, `pedDeathDrop`).
- Explodir caixa eletrônico de rua dá 2 estrelas (só se foi o jogador; nada no online) (v4 r25).
---
- Dano no jogador passa por `armorHit(d)` (tapa, queda, atropelo: pisca a borda vermelha) ou `armorShot(d)` (tiro: acumula a borda); dano novo não deve tirar `PL.hp` direto (v4 r88).

