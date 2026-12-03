#!/usr/bin/env bash
# Construtor genérico de APK para qualquer site estático (pasta com index.html).
# Sem Gradle: usa só o Android SDK (build-tools + platforms) e o JDK. Leia tools/apk-site/LEIA-ME.md.
#
# Uso:
#   tools/apk-site/build-apk.sh PASTA_DO_SITE [opções]
# Opções:
#   --nome "Meu App"          nome que aparece no celular (padrão: nome da pasta)
#   --pacote com.eu.meuapp    identificador único (padrão: io.github.site.<pasta>)
#   --icone icone.png         PNG quadrado (512×512 recomendado); padrão: ícone genérico
#   --cor-icone "#101018"     cor de fundo do ícone adaptativo
#   --orientacao paisagem|retrato|livre   (padrão: livre)
#   --tela-cheia sim|nao      esconde barras do sistema (padrão: nao)
#   --inicio index.html       página inicial dentro da pasta
#   --ponte AndroidApp        nome do objeto JavaScript da ponte nativa (ex.: CoastalAndroid)
#   --versao 1.0              versão mostrada (versionName)
#   --codigo 1                versionCode (precisa subir a cada atualização instalada por cima)
#   --min-sdk 24              Android mínimo (24 = Android 7.0)
#   --target-sdk N            padrão: a maior plataforma instalada no SDK
#   --saida meu-app.apk       arquivo final (padrão: <pasta>.apk ao lado da pasta)
#   --excluir "padrão"        padrões extras a não copiar (repetível); já exclui .git, node_modules, *.apk
# Ambiente:
#   ANDROID_SDK_ROOT (ou ANDROID_HOME)   obrigatório
#   ANDROID_KEYSTORE, ANDROID_KEY_ALIAS, ANDROID_KS_PASS   chave de assinatura; sem elas, usa/gera uma chave de teste em
#     ~/.apk-site/debug.keystore (guarde-a: APK assinado com outra chave não atualiza o instalado)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
die(){ echo "ERRO: $*" >&2; exit 1; }

[[ $# -ge 1 ]] || die "informe a pasta do site (veja o cabeçalho deste script)"
site="$(cd "$1" && pwd)"; shift
[[ -d $site ]] || die "pasta não encontrada: $site"
base="$(basename "$site")"
nome="$base"; pacote=""; icone=""; cor="#101018"; ori="livre"; cheia="nao"; inicio="index.html"; ponte="AndroidApp"
versao="1.0"; codigo="1"; minsdk="24"; target=""; saida=""; excl=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --nome) nome="$2"; shift 2;; --pacote) pacote="$2"; shift 2;; --icone) icone="$2"; shift 2;;
    --cor-icone) cor="$2"; shift 2;; --orientacao) ori="$2"; shift 2;; --tela-cheia) cheia="$2"; shift 2;;
    --inicio) inicio="$2"; shift 2;; --ponte) ponte="$2"; shift 2;; --versao) versao="$2"; shift 2;;
    --codigo) codigo="$2"; shift 2;; --min-sdk) minsdk="$2"; shift 2;; --target-sdk) target="$2"; shift 2;;
    --saida) saida="$2"; shift 2;; --excluir) excl+=("$2"); shift 2;;
    *) die "opção desconhecida: $1";;
  esac
done
[[ -f $site/$inicio ]] || die "não achei $inicio em $site"
if [[ -z $pacote ]]; then pacote="io.github.site.$(echo "$base" | tr 'A-Z' 'a-z' | tr -c 'a-z0-9\n' '_' | sed 's/^\([0-9]\)/a\1/')"; fi
[[ $pacote =~ ^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$ ]] || die "pacote inválido: $pacote (ex.: com.eu.meuapp)"
[[ $ponte =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || die "nome da ponte inválido: $ponte"
[[ $codigo =~ ^[0-9]+$ ]] || die "--codigo precisa ser número inteiro"
case "$ori" in paisagem) oriv="sensorLandscape";; retrato) oriv="sensorPortrait";; livre) oriv="unspecified";; *) die "--orientacao: paisagem, retrato ou livre";; esac
case "$cheia" in sim) full=true;; nao|não) full=false;; *) die "--tela-cheia: sim ou nao";; esac
[[ -z $saida ]] && saida="$(dirname "$site")/$base.apk"

# ---------- SDK ----------
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"; [[ -n $sdk && -d $sdk ]] || die "defina ANDROID_SDK_ROOT (raiz do Android SDK)"
bt="$(ls -d "$sdk"/build-tools/*/ 2>/dev/null | sort -V | tail -1)"; [[ -n $bt ]] || die "sem build-tools no SDK (sdkmanager \"build-tools;36.0.0\")"
bt="${bt%/}"
for t in aapt2 d8 zipalign apksigner; do [[ -x $bt/$t ]] || die "falta $bt/$t"; done
if [[ -z $target ]]; then
  target="$(ls -d "$sdk"/platforms/android-*/ 2>/dev/null | sed 's#.*/android-\([0-9]*\)/#\1#' | grep -E '^[0-9]+$' | sort -n | tail -1)"
fi
[[ -n $target ]] || die "sem plataforma no SDK (sdkmanager \"platforms;android-36\")"
jar="$sdk/platforms/android-$target/android.jar"; [[ -f $jar ]] || die "falta $jar (instale platforms;android-$target)"
(( target >= 33 )) || die "target-sdk $target: o construtor precisa de plataforma 33 ou mais nova para compilar (voltar preditivo)"
command -v javac >/dev/null || die "falta o JDK (javac)"

# ---------- chave ----------
ks="${ANDROID_KEYSTORE:-}"; alias="${ANDROID_KEY_ALIAS:-}"; pass="${ANDROID_KS_PASS:-}"
if [[ -z $ks ]]; then
  ks="$HOME/.apk-site/debug.keystore"; alias="apksite"; pass="android"
  if [[ ! -f $ks ]]; then
    mkdir -p "$(dirname "$ks")"
    keytool -genkeypair -keystore "$ks" -alias "$alias" -storepass "$pass" -keypass "$pass" -keyalg RSA -keysize 2048 \
      -validity 10000 -dname "CN=apk-site debug" >/dev/null 2>&1 || die "keytool falhou"
    echo "chave de teste criada em $ks (guarde-a para poder atualizar os APKs instalados)"
  fi
fi

# ---------- montagem ----------
w="$(mktemp -d)"; trap 'rm -rf "$w"' EXIT
mkdir -p "$w/assets/site" "$w/res/values" "$w/res/mipmap-nodpi" "$w/res/mipmap-anydpi-v26" "$w/res/drawable-nodpi" "$w/res/drawable-anydpi-v26" "$w/src" "$w/cls" "$w/dex"
ex=(--exclude .git --exclude node_modules --exclude '*.apk' --exclude .DS_Store)
for e in "${excl[@]}"; do ex+=(--exclude "$e"); done
if command -v rsync >/dev/null; then rsync -a "${ex[@]}" "$site/" "$w/assets/site/"; else
  (cd "$site" && tar cf - --exclude=.git --exclude=node_modules --exclude='*.apk' .) | (cd "$w/assets/site" && tar xf -); fi
xml(){ python3 -c 'import sys,html;t=html.escape(sys.argv[1],quote=False);print(t.replace("\\","\\\\").replace("\x27","\\\x27").replace("\x22","\\\x22"),end="")' "$1"; }
cat > "$w/res/values/strings.xml" <<EOF
<?xml version="1.0" encoding="utf-8"?>
<resources><string name="app_name">$(xml "$nome")</string><color name="icon_bg">$cor</color></resources>
EOF
ic="${icone:-$here/icone-padrao.png}"; [[ -f $ic ]] || die "ícone não encontrado: $ic"
cp "$ic" "$w/res/mipmap-nodpi/ic_launcher.png"; cp "$ic" "$w/res/drawable-nodpi/app_icon.png"
cat > "$w/res/drawable-anydpi-v26/ic_fg.xml" <<'EOF'
<?xml version="1.0" encoding="utf-8"?>
<inset xmlns:android="http://schemas.android.com/apk/res/android" android:drawable="@drawable/app_icon" android:inset="18%"/>
EOF
cat > "$w/res/mipmap-anydpi-v26/ic_launcher.xml" <<'EOF'
<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@color/icon_bg"/><foreground android:drawable="@drawable/ic_fg"/>
</adaptive-icon>
EOF
theme='@android:style/Theme.Material.NoActionBar'; [[ $full == true ]] && theme='@android:style/Theme.Material.NoActionBar.Fullscreen'
cat > "$w/AndroidManifest.xml" <<EOF
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="$pacote">
  <uses-permission android:name="android.permission.INTERNET"/>
  <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28"/>
  <application android:label="@string/app_name" android:icon="@mipmap/ic_launcher" android:roundIcon="@mipmap/ic_launcher"
      android:hardwareAccelerated="true" android:usesCleartextTraffic="false" android:allowBackup="true"
      android:enableOnBackInvokedCallback="true" android:theme="$theme">
    <activity android:name=".SiteActivity" android:exported="true" android:screenOrientation="$oriv"
        android:configChanges="orientation|screenSize|screenLayout|smallestScreenSize|keyboard|keyboardHidden|navigation|uiMode|density"
        android:launchMode="singleTask">
      <intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter>
    </activity>
  </application>
</manifest>
EOF
pkgdir="$w/src/$(echo "$pacote" | tr . /)"; mkdir -p "$pkgdir"
sed -e "s/__PACOTE__/$pacote/" -e "s/__TELA_CHEIA__/$full/" -e "s#__INICIO__#$inicio#" -e "s/__PONTE__/$ponte/" \
  "$here/SiteActivity.java" > "$pkgdir/SiteActivity.java"

echo "SDK: build-tools $(basename "$bt"), plataforma android-$target, min-sdk $minsdk"
"$bt/aapt2" compile --dir "$w/res" -o "$w/res.zip"
"$bt/aapt2" link -o "$w/base.apk" -I "$jar" --manifest "$w/AndroidManifest.xml" \
  --min-sdk-version "$minsdk" --target-sdk-version "$target" --version-code "$codigo" --version-name "$versao" \
  -A "$w/assets" "$w/res.zip" --auto-add-overlay
javac -nowarn -source 8 -target 8 -bootclasspath "$jar" -classpath "$jar" -d "$w/cls" "$pkgdir/SiteActivity.java" 2>&1 | grep -v -i "warning\|^Note:" || true
[[ -n $(find "$w/cls" -name '*.class') ]] || die "javac não gerou classes"
"$bt/d8" --release --min-api "$minsdk" --lib "$jar" --output "$w/dex" $(find "$w/cls" -name '*.class')
python3 - "$w" <<'PY'
import sys; from zipfile import ZipFile, ZIP_DEFLATED
w=sys.argv[1]
with ZipFile(w+'/base.apk','a',ZIP_DEFLATED) as z: z.write(w+'/dex/classes.dex','classes.dex')
PY
"$bt/zipalign" -p -f 4 "$w/base.apk" "$w/aligned.apk"
APK_SITE_PASS="$pass" "$bt/apksigner" sign --ks "$ks" --ks-key-alias "$alias" --ks-pass env:APK_SITE_PASS --key-pass env:APK_SITE_PASS --out "$saida" "$w/aligned.apk"
"$bt/apksigner" verify "$saida" && echo "OK: $saida ($pacote, versão $versao/$codigo, target $target)"
