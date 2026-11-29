<?php
/* Coastal Chaos: Sunset Shores — roda o jogo direto de dentro do zip de entrega (v5 r31), sem descompactar.
   Pasta do site (ex.: gta.linuxuniverse.com.br):
     index.php  .htaccess              ← estes dois arquivos (pasta hospedagem/ do repositório)
     ccss.zip                          ← o zip da entrega, do jeito que sai (pasta v1/ dentro). Trocar de versão = substituir o ccss.zip.
     online/api.php  online/data/      ← o servidor online continua FORA do zip
   v1 r1: o nome passou a ser sempre ccss.zip; sem ele, vale o coastal-chaos-vN-rNN.zip de número mais alto (entregas antigas).
   O jogo aberto percebe a build nova e recarrega sozinho.
   CCSS_ZIP (variável de ambiente) fixa um zip específico. Precisa da extensão zip do PHP (php-zip). */
declare(strict_types=1);

function ccss_zip_path(): ?string {
  $e = getenv('CCSS_ZIP'); if (is_string($e) && $e !== '' && is_file($e)) return $e;
  if (is_file(__DIR__ . '/ccss.zip')) return __DIR__ . '/ccss.zip';
  $best = null; $bv = [-1, -1];
  foreach (glob(__DIR__ . '/*.zip') ?: [] as $f) {
    if (!preg_match('/v(\d+)-r(\d+)\.zip$/i', basename($f), $m)) { if ($best === null) $best = $f; continue; }
    $v = [(int)$m[1], (int)$m[2]];
    if ($v[0] > $bv[0] || ($v[0] === $bv[0] && $v[1] > $bv[1])) { $bv = $v; $best = $f; }
  }
  return $best;
}
function ccss_fail(int $code, string $msg): void { http_response_code($code); header('Content-Type: text/plain; charset=utf-8'); echo $msg; exit; }

$self = $_SERVER['SCRIPT_NAME'] ?? '/index.php';
$pi = $_SERVER['PATH_INFO'] ?? null;
if ($pi === null) {
  /* sem PATH_INFO: veio pelo FallbackResource do .htaccess (URL limpa) ou é a raiz */
  $uri = rawurldecode((string)parse_url((string)($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH));
  $dr = realpath((string)($_SERVER['DOCUMENT_ROOT'] ?? '')); $here = str_replace('\\', '/', __DIR__);
  $dir = ($dr && strpos($here, str_replace('\\', '/', $dr)) === 0) ? rtrim(substr($here, strlen(str_replace('\\', '/', $dr))), '/') : rtrim(str_replace('\\', '/', dirname($self)), '/');
  $self = $dir . '/index.php';
  $rel = ltrim(substr($uri, strlen($dir)), '/');
  if ($rel === basename($self)) $rel = '';
  $clean = getenv('CCSS_REWRITE') || getenv('REDIRECT_CCSS_REWRITE');
  if ($rel === '' && !$clean) { header('Location: ' . $self . '/' . (isset($_SERVER['QUERY_STRING']) && $_SERVER['QUERY_STRING'] !== '' ? '?' . $_SERVER['QUERY_STRING'] : ''), true, 302); exit; }
} else $rel = ltrim($pi, '/');
if ($rel === '' || substr($rel, -1) === '/') $rel .= 'index.html';
$rel = preg_replace('#/+#', '/', $rel);
if (preg_match('#(^|/)\.\.?(/|$)#', $rel) || strpos($rel, "\0") !== false) ccss_fail(404, 'não encontrado');

/* o online fica fora do zip */
if (preg_match('#^online/#', $rel)) {
  if ($rel === 'online/api.php' && is_file(__DIR__ . '/online/api.php')) { chdir(__DIR__ . '/online'); require __DIR__ . '/online/api.php'; exit; }
  ccss_fail(404, 'não encontrado');
}
if (preg_match('#^(backup|tools|hospedagem|online)/#', $rel)) ccss_fail(404, 'não encontrado');

if (!class_exists('ZipArchive')) ccss_fail(500, 'PHP sem a extensão zip (instale php-zip e reinicie o Apache).');
$zf = ccss_zip_path(); if (!$zf) ccss_fail(503, 'Nenhum zip do jogo nesta pasta. Suba o ccss.zip ao lado do index.php.');
$zip = new ZipArchive(); if ($zip->open($zf, ZipArchive::RDONLY) !== true) ccss_fail(500, 'Não deu para abrir ' . basename($zf));
/* pasta de dentro do zip (v1/ desde a v1 r1, v77/ antes; acha sozinha a pasta que tem o index.html; aceita zip sem pasta também) */
$pre = '';
if ($zip->locateName('index.html') === false) {
  for ($i = 0, $n = $zip->numFiles; $i < $n; $i++) { $nm = (string)$zip->getNameIndex($i); if (preg_match('#^([^/]+/)index\.html$#', $nm, $m)) { $pre = $m[1]; break; } }
}
$name = $pre . $rel;
$st = $zip->statName($name);
if ($st === false) ccss_fail(404, 'não encontrado');

$mime = ['html' => 'text/html; charset=utf-8', 'js' => 'text/javascript; charset=utf-8', 'css' => 'text/css; charset=utf-8', 'json' => 'application/json',
  'webmanifest' => 'application/manifest+json', 'png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'gif' => 'image/gif', 'svg' => 'image/svg+xml',
  'webp' => 'image/webp', 'ico' => 'image/x-icon', 'mp3' => 'audio/mpeg', 'ogg' => 'audio/ogg', 'wav' => 'audio/wav', 'm4a' => 'audio/mp4', 'txt' => 'text/plain; charset=utf-8',
  'woff2' => 'font/woff2', 'woff' => 'font/woff', 'ttf' => 'font/ttf', 'glb' => 'model/gltf-binary'];
$ext = strtolower(pathinfo($rel, PATHINFO_EXTENSION));
header('Content-Type: ' . ($mime[$ext] ?? 'application/octet-stream'));
header('X-Content-Type-Options: nosniff');
$etag = '"' . dechex((int)$st['crc'] & 0xffffffff) . '-' . dechex((int)$st['size']) . '"';
header('ETag: ' . $etag);
/* index.html, version.txt e sw.js sempre conferem; o resto usa ?v=rN no próprio index.html */
header('Cache-Control: ' . (in_array($rel, ['index.html', 'version.txt', 'sw.js'], true) ? 'no-cache' : 'public, max-age=3600'));
if (trim((string)($_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $etag) { http_response_code(304); exit; }
header('Content-Length: ' . $st['size']);
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'HEAD') exit;
$fp = $zip->getStream($name); if (!$fp) ccss_fail(500, 'erro ao ler o zip');
while (!feof($fp)) { echo fread($fp, 65536); }
fclose($fp); $zip->close();
