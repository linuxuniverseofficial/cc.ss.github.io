#!/usr/bin/env bash
# Confere se o construtor (tools/apk-site) e um APK gerado estão em dia com o Android.
# Uso:
#   tools/apk-site/checar-android.sh                 # só o SDK/JDK instalados
#   tools/apk-site/checar-android.sh meu-app.apk     # + o APK (target, assinatura, alinhamento)
#   tools/apk-site/checar-android.sh meu-app.apk --aparelho   # + instala no celular/emulador ligado via adb e abre
#
# PLAY_TARGET = target mínimo exigido pelo Google Play para app novo/atualização.
# Em 2026-12: Android 16 (API 36), valendo desde 31/08/2026. ATUALIZE este número quando o Google subir a régua
# (página "Target API level requirements" do Play Console; ver LEIA-ME.md).
set -uo pipefail
PLAY_TARGET=${PLAY_TARGET:-36}
SIDELOAD_MIN=24   # Android 15+ recusa instalar APK com targetSdk < 24, mesmo fora da loja
ok(){ echo "  [ok]  $*"; }; av(){ echo "  [!!]  $*"; warn=1; }; warn=0
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
echo "== SDK e JDK"
if [[ -z $sdk || ! -d $sdk ]]; then av "ANDROID_SDK_ROOT não definido"; else
  bt="$(ls -d "$sdk"/build-tools/*/ 2>/dev/null | sort -V | tail -1)"; bt="${bt%/}"
  plat="$(ls -d "$sdk"/platforms/android-*/ 2>/dev/null | sed 's#.*/android-\([0-9]*\)/#\1#' | grep -E '^[0-9]+$' | sort -n | tail -1)"
  [[ -n $bt ]] && ok "build-tools $(basename "$bt")" || av "sem build-tools"
  if [[ -n $plat ]]; then
    if (( plat >= PLAY_TARGET )); then ok "plataforma mais nova: android-$plat (Play pede $PLAY_TARGET)"
    else av "plataforma mais nova é android-$plat; o Play pede $PLAY_TARGET → sdkmanager \"platforms;android-$PLAY_TARGET\" \"build-tools;$PLAY_TARGET.0.0\""; fi
  else av "sem plataforma instalada"; fi
fi
if command -v javac >/dev/null; then ok "JDK: $(javac -version 2>&1 | tail -1)"; else av "sem JDK (javac)"; fi

if [[ ${1:-} == *.apk && -f ${1:-} ]]; then
  apk="$1"; echo "== APK: $apk"
  if [[ -n ${bt:-} ]]; then
    bad="$("$bt/aapt2" dump badging "$apk" 2>/dev/null)"
    tgt="$(printf '%s\n' "$bad" | sed -n "s/^targetSdkVersion:'\([0-9]*\)'.*/\1/p")"; min="$(printf '%s\n' "$bad" | sed -n "s/^sdkVersion:'\([0-9]*\)'.*/\1/p")"
    pkg="$(printf '%s\n' "$bad" | sed -n "s/^package: name='\([^']*\)'.*versionCode='\([^']*\)'.*versionName='\([^']*\)'.*/\1 · código \2 · versão \3/p")"
    ok "pacote: $pkg"; ok "minSdk $min · targetSdk $tgt"
    if [[ -n $tgt ]]; then
      (( tgt >= SIDELOAD_MIN )) || av "targetSdk $tgt < $SIDELOAD_MIN: Android 15+ não instala"
      (( tgt >= PLAY_TARGET )) && ok "atende o Google Play ($PLAY_TARGET)" || av "targetSdk $tgt abaixo do Play ($PLAY_TARGET): instala por fora (sideload), mas o Play recusa"
    fi
    "$bt/zipalign" -c 4 "$apk" >/dev/null 2>&1 && ok "alinhado (zipalign)" || av "não alinhado"
    "$bt/apksigner" verify "$apk" >/dev/null 2>&1 && ok "assinatura válida: $("$bt/apksigner" verify --print-certs "$apk" 2>/dev/null | sed -n 's/.*certificate SHA-256 digest: //p' | head -1 | cut -c1-16)…" || av "assinatura inválida"
  fi
  if [[ ${2:-} == --aparelho ]]; then
    adb="${sdk:+$sdk/platform-tools/}adb"; command -v "$adb" >/dev/null || adb=adb
    if "$adb" get-state >/dev/null 2>&1; then
      dev="$("$adb" shell getprop ro.build.version.sdk | tr -d '\r')"; rel="$("$adb" shell getprop ro.build.version.release | tr -d '\r')"
      echo "== Aparelho: Android $rel (API $dev)"
      [[ -n ${tgt:-} && $dev -gt $tgt ]] && echo "  [i]   o aparelho é mais novo que o target ($tgt): roda no modo de compatibilidade do target; teste mesmo assim"
      "$adb" install -r "$apk" && ok "instalado"
      p="$(printf '%s\n' "$bad" | sed -n "s/^package: name='\([^']*\)'.*/\1/p")"
      "$adb" shell monkey -p "$p" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1 && ok "aberto no aparelho: confira a tela (o autoteste mostra tudo verde)"
      echo "  log de erros do app: $adb logcat -s chromium:E AndroidRuntime:E"
    else av "nenhum aparelho/emulador no adb"; fi
  fi
fi
echo; [[ $warn == 0 ]] && echo "Tudo em dia." || echo "Há avisos acima."
