/* Gera os atlas das árvores (impostores octaédricos) e grava em tex/arvores/.
   Uso (na raiz do repositório, com um servidor na pasta):  python3 -m http.server 8777 --bind 127.0.0.1
     URL=http://127.0.0.1:8777/ node tools/arvores/bake.cjs [tipo ...]
   Precisa de Node + Playwright (Chromium). Sem GPU funciona com --use-gl=swiftshader (mais lento). Saídas por tipo:
     tex/arvores/<tipo>_cor.webp (cor + transparência), <tipo>_normal.webp (normal do objeto + profundidade no alfa)
     tex/arvores/arvores.json (raio, centro, grade, altura, triângulos do modelo) e tools/arvores/previa/<tipo>.png */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'tex/arvores');
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(path.join(__dirname, 'previa'), { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.error('erro na página:', e.message));
  const base = (process.env.URL || 'http://127.0.0.1:8777/').replace(/\/?$/, '/');
  await p.goto(base + 'tools/arvores/index.html');
  await p.waitForFunction(() => window.ARV && window.THREE);
  const tipos = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => ARV.tipos);
  const jsonPath = path.join(OUT, 'arvores.json');
  const meta = fs.existsSync(jsonPath) ? JSON.parse(fs.readFileSync(jsonPath, 'utf8')) : {};
  const save = async (dataUrl, file, webp, q = 1) => {
    const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
    if (!webp) { fs.writeFileSync(file, buf); return; }
    /* PNG → WebP sem perda no navegador (alfa preservado) */
    const w = await p.evaluate(async ([src, q]) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/webp', q); }, [dataUrl, q]);
    fs.writeFileSync(file, Buffer.from(w.split(',')[1], 'base64'));
  };
  for (const t of tipos) {
    const t0 = Date.now();
    const r = await p.evaluate(t => ARV.gerar(t, 1), t);
    await save(r.albedo, path.join(OUT, t + '_cor.webp'), true, 0.9); /* cor: com perda leve (q 0,9) */
    await save(r.normalDepth, path.join(OUT, t + '_normal.webp'), true); /* normal+profundidade: sem perda */
    await save(await p.evaluate(t => ARV.previa(t, 1), t), path.join(__dirname, 'previa', t + '.png'), false);
    meta[t] = { R: +r.R.toFixed(4), center: r.center.map(v => +v.toFixed(4)), N: r.N, height: +r.height.toFixed(3), tris: r.tris };
    console.log(t, 'ok', r.tris, 'triângulos no modelo', ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  }
  fs.writeFileSync(jsonPath, JSON.stringify(meta, null, 1));
  await b.close();
})();
