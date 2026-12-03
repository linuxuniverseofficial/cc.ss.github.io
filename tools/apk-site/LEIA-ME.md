# apk-site: transforma qualquer site estático num APK Android

Serve para qualquer pasta com `index.html` (HTML, CSS, JS, imagens, áudio, WebGL, WASM). O site vai **dentro** do APK e funciona sem internet. É gerado só com o Android SDK e o JDK, **sem Gradle** e sem bibliotecas baixadas.

> Diferença para o build do Coastal Chaos (`tools/build-release.sh`): aquele reaproveita o código nativo de um APK antigo (v4 r67) e remenda o save do jogo. Só serve para o Coastal. Este aqui é compilado do zero a partir do `SiteActivity.java`, então serve para qualquer site e acompanha o Android novo trocando a plataforma do SDK.

## O que precisa
- **JDK** 17 ou mais novo (`javac`).
- **Android SDK** com `build-tools` e `platforms` (33 ou mais nova). Pelo `sdkmanager`:
  ```sh
  sdkmanager "build-tools;36.0.0" "platforms;android-36" "platform-tools"
  export ANDROID_SDK_ROOT=$HOME/Android/Sdk
  ```
- Python 3 (só para pôr o código no APK).

## Gerar
```sh
tools/apk-site/build-apk.sh ~/meu-site --nome "Meu Site" --pacote com.eu.meusite \
  --icone ~/meu-site/icone.png --orientacao retrato --versao 1.0 --codigo 1
```
O APK sai ao lado da pasta (`~/meu-site.apk`), ou onde `--saida` mandar. Todas as opções estão no cabeçalho do `build-apk.sh`.

| Opção | Para que serve |
|---|---|
| `--nome` | Nome no celular |
| `--pacote` | Identificador único (não mude depois de publicar, senão vira outro app) |
| `--icone`, `--cor-icone` | PNG quadrado; o Android 8+ recorta em círculo ou quadrado com a cor de fundo |
| `--orientacao paisagem\|retrato\|livre` | Trava a tela |
| `--tela-cheia sim` | Esconde as barras do sistema (jogos) |
| `--ponte NOME` | Nome do objeto JS da ponte nativa (padrão `AndroidApp`; o Coastal usa `CoastalAndroid`) |
| `--codigo` | Tem que subir a cada versão para instalar por cima |
| `--min-sdk` | Android mínimo (24 = Android 7.0) |
| `--target-sdk` | Padrão: a maior plataforma instalada |

**Chave de assinatura:** sem `ANDROID_KEYSTORE`/`ANDROID_KEY_ALIAS`/`ANDROID_KS_PASS`, o script cria uma chave de teste em `~/.apk-site/debug.keystore`. **Guarde essa chave:** APK assinado com outra chave não atualiza o que já está instalado (tem que desinstalar antes).

## O que o site ganha dentro do APK
- Endereço `https://appassets.androidplatform.net/` (seguro). Funcionam WebGL/WebGL2, `localStorage`, IndexedDB, `fetch` de arquivos locais, Web Audio e WASM. Parâmetros como `?v=` nos links são ignorados.
- Link para outro site abre no navegador do celular.
- O botão Voltar volta no histórico do site; sem histórico, fecha o app.
- Ponte JavaScript (`window.AndroidApp`, ou o nome de `--ponte`):
  - `isApp()` → `true` (para o site saber que está no app);
  - `androidVersion()` → número da API (ex.: 36);
  - `save(nome, texto)` / `saveFile(nome, texto)` → grava o arquivo em Downloads;
  - `exit()` / `exitGame()` → fecha o app.
- A tela fica acesa enquanto o app está aberto.

Limitação: áudio e vídeo grandes tocam, mas pular para o meio (seek) pode não funcionar, porque o servidor interno entrega o arquivo inteiro.

## Como saber se continua compatível quando o Android muda

O Android é feito para rodar apps antigos: um APK com `targetSdk 36` continua abrindo no Android 17, 18…, que mantém o comportamento antigo para ele. O que muda com o tempo são três coisas:

1. **A régua do Google Play.** Para publicar na loja, o `targetSdk` precisa ser recente. Desde 31/08/2026, app novo e atualização precisam do Android 16 (API 36). A regra geral é ficar a até um ano da versão mais nova do Android. Fora da loja (APK direto, como o Coastal no GitHub), o limite é bem mais baixo: o Android 15+ só recusa APK com `targetSdk` abaixo de 24.
2. **Mudanças de comportamento quando você sobe o `targetSdk`.** Exemplos: o Android 15 passou a desenhar o app por baixo das barras (o `SiteActivity` já trata) e o Android 16 ligou o "voltar preditivo" (também já tratado). A cada versão nova o Google publica a lista *Behavior changes: apps targeting Android N*.
3. **O SDK instalado.** O construtor sempre usa a plataforma mais nova instalada, então atualizar o SDK já gera APK no alvo novo.

**Rotina quando sair Android novo (uma vez por ano):**
1. Atualize o SDK: `sdkmanager "platforms;android-N" "build-tools;N.0.0"`.
2. Rode `tools/apk-site/checar-android.sh`. Ele confere SDK, JDK e se a plataforma atende o Play. Ajuste `PLAY_TARGET` no topo do script quando o Google subir a régua.
3. Gere o **autoteste**: `tools/apk-site/build-apk.sh tools/apk-site/autoteste --nome Autoteste --pacote io.github.apksite.autoteste`.
4. Instale no celular ou num emulador com o Android novo e abra. Pode ser direto: `tools/apk-site/checar-android.sh tools/apk-site/autoteste.apk --aparelho`. A tela lista ponte, origem, WebGL2, armazenamento, fetch, 404, áudio, toque e WASM; tudo verde = compatível. Teste também os botões (salvar, som, página 2 + Voltar, link externo, sair).
5. Se algo ficar vermelho, a lista de *behavior changes* daquele Android diz o que mudou. O ajuste quase sempre é no `SiteActivity.java`.

Para conferir um APK pronto: `tools/apk-site/checar-android.sh meu-app.apk` mostra pacote, versão, `minSdk`/`targetSdk`, alinhamento e assinatura, e avisa se o Play recusaria.

## Arquivos
- `build-apk.sh`: o construtor.
- `SiteActivity.java`: a parte nativa (WebView, servidor interno, ponte, voltar, tela cheia).
- `checar-android.sh`: conferência de SDK, APK e aparelho.
- `autoteste/`: site de teste do próprio construtor.
- `icone-padrao.png`: ícone usado quando não se passa `--icone`.
