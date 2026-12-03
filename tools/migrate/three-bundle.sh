#!/bin/sh
# MIGRAÇÃO three (MIGRATE.md §3): empacota o three de uma versão + addons usados pelo jogo num arquivo que publica window.THREE.
# Uso: sh tools/migrate/three-bundle.sh 0.187.0     → lib/three/three.r187.js  (e lib/three/gltf-exporter.r187.js)
set -e
V="${1:?versão npm, ex.: 0.187.0}"; R="r$(echo "$V" | cut -d. -f2)"; ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; W="${TMPDIR:-/tmp}/three-bundle-$V"
mkdir -p "$W" && cd "$W"
[ -d node_modules/three ] || npm i -q --no-audit --no-fund "three@$V" esbuild >/dev/null
J=examples/jsm; [ -d node_modules/three/examples/jsm ] || J=examples/jsm
OUTP=""; [ -f node_modules/three/$J/postprocessing/OutputPass.js ] && OUTP="import { OutputPass } from 'three/$J/postprocessing/OutputPass.js'; X.OutputPass=OutputPass;"
cat > entry.js <<JS
import * as T from 'three';
import { EffectComposer } from 'three/$J/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/$J/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/$J/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/$J/postprocessing/UnrealBloomPass.js';
import { CopyShader } from 'three/$J/shaders/CopyShader.js';
import { LuminosityHighPassShader } from 'three/$J/shaders/LuminosityHighPassShader.js';
import * as BufferGeometryUtils from 'three/$J/utils/BufferGeometryUtils.js';
const X = Object.assign({}, T, { EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, CopyShader, LuminosityHighPassShader, BufferGeometryUtils });
$OUTP
window.THREE = X;
JS
cat > gltf.js <<JS
import { GLTFExporter } from './node_modules/three/$J/exporters/GLTFExporter.js';
window.THREE.GLTFExporter = GLTFExporter;
JS
npx esbuild entry.js --bundle --minify --format=iife --target=es2019 --legal-comments=none --log-level=warning --outfile="$ROOT/lib/three/three.$R.js"
echo "module.exports = window.THREE;" > three-shim.cjs
# o exportador usa as MESMAS classes do bundle principal (window.THREE): instanceof funciona e não duplica o three
npx esbuild gltf.js --bundle --minify --format=iife --target=es2019 --legal-comments=none --log-level=warning --alias:three=./three-shim.cjs --outfile="$ROOT/lib/three/gltf-exporter.$R.js"
ls -la "$ROOT/lib/three/three.$R.js" "$ROOT/lib/three/gltf-exporter.$R.js"
