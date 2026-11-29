'use strict';
/* Coastal Chaos: Sunset Shores — servidor ONLINE próprio (v5 r31), para o app de PC (EXE/AppImage) e para rodar com Node.
   É uma cópia do online/api.php em JavaScript: mesma API (?a=info|login|join|tick|leave|acct_delete|admin), mesmas tabelas SQLite,
   mesmos limites. Mudou algo no api.php? Repetir aqui (e vice-versa).
   Diferenças: banco em ~/.ccss/online.sqlite (CCSS_DATA muda), senha das contas em scrypt (o PHP usa bcrypt; os bancos não se misturam)
   e o mesmo processo também serve os arquivos do jogo (quem está na LAN abre http://IP:PORTA/ no navegador e já joga).
   Uso sozinho: node server.cjs [--port 8080] [--data ~/.ccss] [--root pasta-do-jogo]   (precisa Node 22.13+ ou o Node do Electron) */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const zlib = require('node:zlib');

const MAX_PLAYERS = 24, CITY_SIZE = 14, TIMEOUT = 45.0, PK_RESPAWN = 300.0, DROP_TTL = 180.0, WORLD_GONE = 900.0;
const START_MONEY = 500, ACCOUNT_TTL = 30 * 86400.0, PASS_MIN = 6, ADMIN_NAME = 'admin', HOUSES = 24, EV_KEEP = 90.0;
const SIG_PRICE = 5000, HACK_MIN_T = 6.0, HACK_MAX_T = 40.0, HACK_RANGE = 34.0, HACK_PCT = 0.20, HACK_CAP = 5000, HACK_MIN_BAL = 100;
const HACK_CD = 90.0, HACK_SHIELD = 300.0, SPAWN_PROT = 15.0, TZ = 'America/Sao_Paulo';
const NPC_PER_PLAYER = 2, NPC_POL_MAX = 6, NPC_POL_PER = 3, NPC_POL_GAP = 25, NPC_STALE = 12.0, NPC_VIEW = 320.0;
const RANK_TOP = 10, GAME_MIN_S = 3.0;
const RANK_TIT = { k: 'kills', j: 'jacks', d: 'deaths', w: 'wanted', c: 'crashes', h: 'hacks', s: 'best' };
const RANK_TIT_N = { k: 2, j: 2, d: 2, w: 1, c: 1, m: 1, h: 1, s: 1 };

/* ---------- equivalentes do PHP ---------- */
class Out extends Error { constructor(o, code) { super('out'); this.o = o; this.code = code; } }
const out = (o, code = 200) => { throw new Out(o, code); };
const fail = (msg, code = 400) => out({ ok: false, err: msg }, code);
const now = () => Date.now() / 1000;
const isNum = v => typeof v === 'number' ? Number.isFinite(v) : (typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v));
const flt = v => { if (typeof v === 'number') return Number.isFinite(v) ? v : 0; if (typeof v === 'boolean') return +v; if (typeof v === 'string') { const f = parseFloat(v); return Number.isNaN(f) ? 0 : f; } return 0; };
const int = v => Math.trunc(flt(v));
const str = v => v == null ? '' : typeof v === 'boolean' ? (v ? '1' : '') : typeof v === 'object' ? '' : String(v);
const empty = v => v == null || v === false || v === 0 || v === '' || v === '0' || (Array.isArray(v) && !v.length);
const isArr = v => v !== null && typeof v === 'object';
const mbLen = s => [...s].length;
const mbSub = (s, a, n) => [...s].slice(a, n === undefined ? undefined : a + n).join('');
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, isNum(v) ? +v : 0));
const rnd = (v, d) => { const k = 10 ** d; return Math.sign(v) * Math.round(Math.abs(v) * k) / k; };
const jd = s => { if (s == null || s === '') return null; try { return JSON.parse(String(s)); } catch (e) { return null; } };
const jdo = s => { const v = jd(s); return isArr(v) && !Array.isArray(v) ? v : (Array.isArray(v) && v.length ? v : {}); };
const je = v => JSON.stringify(v);
const cleanJson = (v, max) => { if (v === undefined || v === null) return null; const s = JSON.stringify(v); return (s !== undefined && Buffer.byteLength(s) <= max) ? s : null; };
const crc32 = s => zlib.crc32(Buffer.from(s, 'utf8')) >>> 0;
const lc = s => s.toLowerCase();
function daySeed() {
  let day;
  try { day = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  catch (e) { day = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); }
  return [day, (crc32('ccss-online|' + day) & 0x7fffffff) >>> 0];
}
const gameTod = () => (now() / GAME_MIN_S) % 1440.0;
function passHash(p) { const salt = crypto.randomBytes(16); return 'scrypt$' + salt.toString('hex') + '$' + crypto.scryptSync(p, salt, 32).toString('hex'); }
function passVerify(p, h) {
  const m = /^scrypt\$([0-9a-f]+)\$([0-9a-f]+)$/.exec(String(h || '')); if (!m) return false;
  const want = Buffer.from(m[2], 'hex'), got = crypto.scryptSync(p, Buffer.from(m[1], 'hex'), want.length);
  return crypto.timingSafeEqual(want, got);
}
function strEq(a, b) { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); }

/* ---------- banco ---------- */
function openDb(dir) {
  const { DatabaseSync } = require('node:sqlite');
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const d = new DatabaseSync(path.join(dir, 'online.sqlite'));
  d.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=3000;');
  d.exec(`CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, name_lc TEXT NOT NULL UNIQUE, token TEXT NOT NULL UNIQUE,
              look TEXT, lookv INTEGER DEFAULT 1, state TEXT, seen REAL, joined REAL, kills INTEGER DEFAULT 0, deaths INTEGER DEFAULT 0, chatT REAL DEFAULT 0)`);
  d.exec('CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT, t REAL, src INTEGER, dst INTEGER, kind TEXT, data TEXT)');
  d.exec('CREATE TABLE IF NOT EXISTS world(k TEXT PRIMARY KEY, kind TEXT, data TEXT, owner INTEGER DEFAULT 0, v INTEGER, t REAL, gone INTEGER DEFAULT 0, day TEXT)');
  d.exec('CREATE INDEX IF NOT EXISTS world_v ON world(v)');
  d.exec('CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v INTEGER)');
  d.exec('CREATE TABLE IF NOT EXISTS accounts(name_lc TEXT PRIMARY KEY, name TEXT, pass TEXT, data TEXT, created REAL, seen REAL)');
  const cols = t => d.prepare(`PRAGMA table_info(${t})`).all().map(r => r.name);
  const add = (t, list) => { const c = cols(t); for (const s of list) if (!c.includes(s.split(' ')[0])) d.exec(`ALTER TABLE ${t} ADD COLUMN ${s}`); };
  add('accounts', ['house INTEGER DEFAULT -1', 'sigblock INTEGER DEFAULT 0', 'kills INTEGER DEFAULT 0', 'deaths INTEGER DEFAULT 0', 'jacks INTEGER DEFAULT 0',
    'wanted REAL DEFAULT 0', 'crashes INTEGER DEFAULT 0', 'hacks INTEGER DEFAULT 0', 'best INTEGER DEFAULT 0']);
  add('players', ['kick INTEGER DEFAULT 0', 'hack_to INTEGER DEFAULT 0', 'hack_t REAL DEFAULT 0', 'hack_cd REAL DEFAULT 0', 'hacked_t REAL DEFAULT 0',
    'prot REAL DEFAULT 0', 'streak INTEGER DEFAULT 0']);
  d.exec('CREATE TABLE IF NOT EXISTS npc(id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, host INTEGER, t TEXT, col TEXT, x REAL, z REAL, a REAL, v REAL, f INTEGER DEFAULT 0, seen REAL)');
  d.exec('CREATE INDEX IF NOT EXISTS npc_host ON npc(host)');
  return d;
}

function makeApi(dataDir) {
  const db = openDb(dataDir);
  const cache = new Map();
  const st = sql => { let s = cache.get(sql); if (!s) { s = db.prepare(sql); cache.set(sql, s); } return s; };
  const one = (sql, ...a) => st(sql).get(...a);
  const all = (sql, ...a) => st(sql).all(...a);
  const run = (sql, ...a) => st(sql).run(...a);
  const txBegin = () => db.exec('BEGIN IMMEDIATE');
  const txCommit = () => db.exec('COMMIT');
  const txRollback = () => { try { db.exec('ROLLBACK'); } catch (e) { } };

  function adminPass() {
    const e = process.env.CCSS_ADMIN_PASS; if (typeof e === 'string' && e.length >= PASS_MIN) return e;
    const f = path.join(dataDir, 'admin-pass.txt');
    try { const v = fs.readFileSync(f, 'utf8').trim(); if (v.length >= PASS_MIN) return v; } catch (e2) { }
    const v = crypto.randomBytes(12).toString('base64').replace(/[+/=]/g, c => ({ '+': 'x', '/': 'y', '=': 'z' })[c]).slice(0, 12);
    try { fs.writeFileSync(f, v + '\n', { mode: 0o600 }); } catch (e3) { }
    return v;
  }
  function rankTop() {
    return all(`SELECT a.name, a.kills, a.deaths, (SELECT COUNT(*) FROM players p WHERE p.name_lc=a.name_lc) on_ FROM accounts a WHERE a.kills>0 OR a.deaths>0 ORDER BY a.kills DESC, a.deaths ASC, a.name_lc ASC LIMIT ${RANK_TOP}`)
      .map(r => ({ n: r.name, k: int(r.kills), d: int(r.deaths), on: int(r.on_) > 0 ? 1 : 0 }));
  }
  function rankTitles() {
    const lead = {};
    for (const [k, col] of Object.entries(RANK_TIT)) { const r = one(`SELECT name, name_lc, ${col} v FROM accounts WHERE ${col}>0 ORDER BY ${col} DESC, name_lc ASC LIMIT 1`); if (r) lead[k] = r; }
    let bm = null;
    for (const r of all('SELECT name, name_lc, data FROM accounts')) {
      const m = int(jdo(r.data).m ?? 0);
      if (m > 0 && (!bm || m > bm.v || (m === bm.v && r.name_lc < bm.name_lc))) bm = { name: r.name, name_lc: r.name_lc, v: m };
    }
    if (bm) lead.m = bm;
    const o = [];
    for (const k of ['k', 'j', 'd', 'w', 'c', 'm', 'h', 's']) {
      const r = lead[k]; if (!r) continue;
      o.push({ n: r.name, t: k + (crc32(r.name_lc + '|' + k) % RANK_TIT_N[k]), v: k === 'w' ? Math.round(flt(r.v)) : int(r.v) });
    }
    return o;
  }
  function acctAuth(b) {
    let name = str(b.name).replace(/\s+/gu, ' ').trim();
    if (mbLen(name) < 3 || mbLen(name) > 16 || !/^[\p{L}\p{N} _.\-]+$/u.test(name)) { txRollback(); fail('NOME INVÁLIDO · 3 A 16 LETRAS/NÚMEROS'); }
    const pass = str(b.pass); if (mbLen(pass) < PASS_MIN || mbLen(pass) > 64) { txRollback(); fail('SENHA · MÍNIMO 6 CARACTERES'); }
    const l = lc(name);
    if (l === ADMIN_NAME) {
      if (!strEq(adminPass(), pass)) { txRollback(); fail('SENHA ERRADA · ESSE NOME JÁ TEM DONO', 403); }
      if (one('SELECT 1 x FROM accounts WHERE name_lc = ?', l)) run('UPDATE accounts SET pass=? WHERE name_lc=?', passHash(pass), l);
    }
    let acc = one('SELECT * FROM accounts WHERE name_lc = ?', l), isNew;
    if (acc) { if (!passVerify(pass, acc.pass)) { txRollback(); fail('SENHA ERRADA · ESSE NOME JÁ TEM DONO', 403); } isNew = false; name = str(acc.name); }
    else { acc = { data: je({ m: START_MONEY }) }; run('INSERT INTO accounts(name_lc,name,pass,data,created,seen,house) VALUES(?,?,?,?,?,?,-1)', l, name, passHash(pass), acc.data, now(), now()); isNew = true; }
    run('UPDATE accounts SET seen=?, name=? WHERE name_lc=?', now(), name, l);
    return [name, l, acc, isNew];
  }
  function nextV() {
    if (run("UPDATE meta SET v=v+1 WHERE k='wv'").changes === 0) db.exec("INSERT INTO meta(k,v) VALUES('wv',1)");
    return int(one("SELECT v FROM meta WHERE k='wv'").v);
  }
  const wget = k => one('SELECT * FROM world WHERE k=?', k) || null;
  function wput(k, kind, data, owner, gone) {
    const v = nextV(), [day] = daySeed();
    run('INSERT INTO world(k,kind,data,owner,v,t,gone,day) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(k) DO UPDATE SET kind=excluded.kind, data=excluded.data, owner=excluded.owner, v=excluded.v, t=excluded.t, gone=excluded.gone, day=excluded.day',
      k, kind, data === null ? null : je(data), owner, v, now(), gone, day);
  }
  const wkey = v => { v = str(v); return /^[\w:.,\-]{1,64}$/.test(v) ? v : null; };
  function carData(e, old) {
    const d = old ? { ...old } : {};
    if (e.t !== undefined && e.t !== null) d.t = mbSub(str(e.t).replace(/[^a-z0-9_]/g, ''), 0, 16);
    if (e.col !== undefined && e.col !== null) d.col = /^#[0-9a-fA-F]{6}$/.test(str(e.col)) ? str(e.col) : null;
    if (e.ne !== undefined && e.ne !== null) d.ne = /^#[0-9a-fA-F]{6}$/.test(str(e.ne)) ? str(e.ne) : '';
    if (e.tk !== undefined && e.tk !== null) d.tk = /^(?:(?:sp|sd|hd|st|rb|flame|stripes)[0-9a-fA-F]{6}\.?){0,7}$/.test(str(e.tk)) ? str(e.tk).slice(0, 120) : '';
    if (e.pl !== undefined && e.pl !== null) d.pl = mbSub(str(e.pl).toUpperCase().replace(/[^A-Z0-9 \-]/g, ''), 0, 8);
    for (const c of ['x', 'z']) if (e[c] !== undefined && e[c] !== null) d[c] = rnd(num(e[c], -2000, 4000), 2);
    if (e.a !== undefined && e.a !== null) d.a = rnd(num(e.a, -7, 7), 3);
    if (e.x !== undefined && e.x !== null) {
      delete d.hp; delete d.dm;
      if (e.hp !== undefined && e.hp !== null) d.hp = Math.trunc(num(e.hp, 0, 100));
      if (e.dm !== undefined && e.dm !== null && /^[0-2]{4}$/.test(str(e.dm))) d.dm = str(e.dm);
    }
    return d;
  }
  function addEv(src, dst, kind, data) { run('INSERT INTO events(t,src,dst,kind,data) VALUES(?,?,?,?,?)', now(), src, dst, kind, je(data)); }
  const lastEv = () => int(one('SELECT IFNULL(MAX(id),0) m FROM events').m);
  function releaseCars(id, state) {
    const s = jd(state), c = isArr(s) && isArr(s.c) ? s.c : null;
    for (const r of all("SELECT k, data FROM world WHERE kind='car' AND owner=? AND gone=0", id)) {
      let d = jdo(r.data);
      if (c && c.sid !== undefined && c.sid !== null && 'car:' + str(c.sid) === r.k) d = carData(c, d);
      wput(r.k, 'car', d, 0, 0);
    }
  }
  function cleanup() {
    const t = now(), cut = t - TIMEOUT;
    for (const g of all('SELECT id, name, state FROM players WHERE seen < ?', cut)) { addEv(0, 0, 'sys', { m: g.name + ' saiu', en: g.name + ' left', left: int(g.id) }); releaseCars(int(g.id), g.state); }
    run('DELETE FROM players WHERE seen < ?', cut);
    run('DELETE FROM events WHERE t < ?', t - EV_KEEP);
    const [day] = daySeed();
    run('DELETE FROM world WHERE day <> ?', day);
    for (const r of all("SELECT k, kind, data FROM world WHERE gone=0 AND ((kind='pk' AND t<?) OR (kind='drop' AND t<?))", t - PK_RESPAWN, t - DROP_TTL)) wput(r.k, r.kind, null, 0, 1);
    run('DELETE FROM world WHERE gone=1 AND t<?', t - WORLD_GONE);
    run('DELETE FROM accounts WHERE seen<?', t - ACCOUNT_TTL);
    run('DELETE FROM npc WHERE seen<? OR host NOT IN (SELECT id FROM players)', t - NPC_STALE);
  }
  function npcTick(id, b, state, t) {
    if (empty(b.nh)) { run('DELETE FROM npc WHERE host=?', id); return; }
    for (const r of Array.isArray(b.np) ? b.np.slice(0, 12) : []) {
      if (!Array.isArray(r) || r.length < 6) continue;
      const ty = mbSub(str(r[6] ?? '').replace(/[^a-z0-9_]/g, ''), 0, 16), co = /^#[0-9a-fA-F]{6}$/.test(str(r[7] ?? '')) ? str(r[7]) : null;
      run('UPDATE npc SET x=?,z=?,a=?,v=?,f=?,t=?,col=?,seen=? WHERE id=? AND host=?',
        rnd(num(r[1], -2000, 4000), 2), rnd(num(r[2], -2000, 4000), 2), rnd(num(r[3], -7, 7), 3), rnd(num(r[4], -80, 80), 2), empty(r[5]) ? 0 : 1, ty || 'sedan', co, t, int(r[0]), id);
    }
    for (const x of Array.isArray(b.nx) ? b.nx.slice(0, 12) : []) run('DELETE FROM npc WHERE id=? AND host=?', int(x), id);
    const s = jd(state);
    if (!isArr(s) || (s.st ?? '') === 'dead' || !empty(s.w) || !empty(s.tj) || (s.wk ?? 'modern') !== 'modern') return;
    const mine = { t: [0, 0], p: [0, 0] };
    for (const r of all('SELECT kind, COUNT(*) n, SUM(x IS NULL) p FROM npc WHERE host=? GROUP BY kind', id)) mine[r.kind] = [int(r.n), int(r.p)];
    if (mine.t[0] < NPC_PER_PLAYER && mine.t[1] === 0) run('INSERT INTO npc(kind,host,seen) VALUES(?,?,?)', 't', id, t);
    if (mine.p[0] === 0) {
      const n = int(one('SELECT COUNT(*) n FROM players').n), pol = int(one("SELECT COUNT(*) n FROM npc WHERE kind='p'").n);
      const gap = int((one("SELECT v FROM meta WHERE k='npcPolT'") || {}).v ?? 0);
      if (pol < Math.min(NPC_POL_MAX, Math.max(1, Math.ceil(n / NPC_POL_PER))) && t >= gap) {
        run('INSERT INTO npc(kind,host,seen) VALUES(?,?,?)', 'p', id, t);
        run("INSERT INTO meta(k,v) VALUES('npcPolT',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", Math.trunc(t) + NPC_POL_GAP);
      }
    }
  }
  function npcList(id, state) {
    const s = jd(state), x = isArr(s) && isNum(s.x) ? +s.x : null, z = x !== null && isNum(s.z) ? +s.z : null;
    const rows = (x === null || z === null) ? all('SELECT * FROM npc WHERE host=?', id)
      : all('SELECT * FROM npc WHERE host=? OR (x IS NOT NULL AND ABS(x-?)<? AND ABS(z-?)<?)', id, x, NPC_VIEW, z, NPC_VIEW);
    return rows.map(r => [int(r.id), r.kind, int(r.host), str(r.t), r.col, r.x === null ? null : flt(r.x), r.z === null ? null : flt(r.z), flt(r.a), flt(r.v), int(r.f)]);
  }
  function me(token) {
    if (typeof token !== 'string' || !/^[a-f0-9]{32}$/.test(token)) fail('sessão inválida', 401);
    const p = one('SELECT * FROM players WHERE token = ?', token);
    if (!p) fail('sessão expirada', 401);
    if (!empty(p.kick)) { run('DELETE FROM players WHERE id=?', p.id); fail(int(p.kick) === 2 ? 'CONTA APAGADA' : 'VOCÊ FOI REMOVIDO DO SERVIDOR', 410); }
    return p;
  }
  const isAdmin = p => lc(str(p.name)) === ADMIN_NAME;
  function acctWipe(l, kick) {
    run('DELETE FROM accounts WHERE name_lc=?', l);
    for (const r of all('SELECT id, state FROM players WHERE name_lc=?', l)) { releaseCars(int(r.id), r.state); run('UPDATE players SET kick=? WHERE id=?', kick, r.id); }
  }
  const acctMoney = l => { const r = one('SELECT data FROM accounts WHERE name_lc=?', l); return int((r ? jdo(r.data) : {}).m ?? 0); };
  function acctMoneyAdd(l, delta) { const r = one('SELECT data FROM accounts WHERE name_lc=?', l); if (!r) return; const d = jdo(r.data); d.m = int(d.m ?? 0) + delta; run('UPDATE accounts SET data=? WHERE name_lc=?', je(d), l); }
  const acctSig = l => int((one('SELECT sigblock FROM accounts WHERE name_lc=?', l) || {}).sigblock ?? 0) === 1;
  function hackNear(sa, sb) {
    const a = jd(sa), b = jd(sb); if (!isArr(a) || !isArr(b)) return false;
    for (const s of [a, b]) if ((s.st ?? '') === 'dead' || !empty(s.w) || !empty(s.tj) || !isNum(s.x) || !isNum(s.z)) return false;
    if ((a.wk ?? '') !== (b.wk ?? '')) return false;
    return Math.hypot(+a.x - +b.x, +a.z - +b.z) <= HACK_RANGE;
  }
  const sysLeft = p => addEv(0, 0, 'sys', { m: p.name + ' saiu', en: p.name + ' left', left: int(p.id) });

  /* uma requisição: a = ação, b = corpo JSON já lido, q = query string. Devolve [código, objeto]. */
  function handle(a, b, q) {
    try {
      if (a === 'acct_delete') {
        txBegin(); const p = me(b.token ?? null);
        if (isAdmin(p)) { txRollback(); fail('A CONTA ADMIN NÃO PODE SER APAGADA', 403); }
        acctWipe(str(p.name_lc), 2); run('DELETE FROM players WHERE id=?', p.id); sysLeft(p);
        txCommit(); out({ ok: true });
      }
      if (a === 'admin') {
        txBegin(); const p = me(b.token ?? null);
        if (!isAdmin(p)) { txRollback(); fail('SÓ O ADMIN', 403); }
        const cmd = str(b.cmd);
        if (cmd === 'list') { const r = all('SELECT name, seen, data, house FROM accounts ORDER BY name_lc').map(x => ({ n: x.name, seen: flt(x.seen), m: int(jdo(x.data).m ?? 0), h: int(x.house) })); txCommit(); out({ ok: true, accounts: r }); }
        if (cmd === 'del') {
          const l = lc(str(b.name).trim());
          if (l === '' || l === ADMIN_NAME) { txRollback(); fail('NOME INVÁLIDO'); }
          const had = !!one('SELECT 1 x FROM accounts WHERE name_lc=?', l);
          acctWipe(l, 1); txCommit(); out({ ok: true, deleted: had });
        }
        if (cmd === 'wipe') {
          const n = int(one('SELECT COUNT(*) n FROM accounts WHERE name_lc<>?', ADMIN_NAME).n);
          run('UPDATE players SET kick=1 WHERE name_lc<>?', ADMIN_NAME);
          run('DELETE FROM accounts WHERE name_lc<>?', ADMIN_NAME);
          db.exec('DELETE FROM world'); db.exec('DELETE FROM events'); db.exec('DELETE FROM npc');
          addEv(0, 0, 'sys', { m: 'O servidor foi zerado pelo admin', en: 'The server was reset by the admin' });
          txCommit(); out({ ok: true, accounts: n });
        }
        txRollback(); fail('comando desconhecido');
      }
      if (a === 'info') {
        txBegin(); cleanup(); txCommit();
        const [day, seed] = daySeed(), n = int(one('SELECT COUNT(*) n FROM players').n);
        out({ ok: true, players: n, max: MAX_PLAYERS, day, seed, size: CITY_SIZE, rank: rankTop(), tit: rankTitles(), srv: 'app' });
      }
      if (a === 'login') {
        txBegin(); const [name, l, acc, isNew] = acctAuth(b); txCommit();
        out({ ok: true, name, acct: jdo(acc.data), new: isNew, admin: l === ADMIN_NAME, bl: acctSig(l) ? 1 : 0 });
      }
      if (a === 'join') {
        const look = cleanJson(b.look ?? null, 4000); if (look === null) fail('aparência inválida');
        txBegin(); cleanup();
        const [name, l, acc, isNew] = acctAuth(b);
        if (isArr(b.preset) && !Array.isArray(b.preset)) {
          const d = jdo(acc.data); for (const k of ['look', 'car']) if (isArr(b.preset[k])) d[k] = b.preset[k];
          const j = je(d); if (Buffer.byteLength(j) <= 8000) { acc.data = j; run('UPDATE accounts SET data=? WHERE name_lc=?', j, l); }
        }
        let house = int((one('SELECT house FROM accounts WHERE name_lc=?', l) || {}).house ?? -1);
        if (house < 0) {
          const used = new Set(all('SELECT house FROM accounts WHERE house>=0').map(r => int(r.house)));
          for (let h = 0; h < HOUSES; h++) if (!used.has(h)) { house = h; break; }
          if (house >= 0) run('UPDATE accounts SET house=? WHERE name_lc=?', house, l);
        }
        const old = one('SELECT id, name, state FROM players WHERE name_lc = ?', l);
        if (old) { releaseCars(int(old.id), old.state); run('DELETE FROM players WHERE id=?', old.id); sysLeft(old); }
        if (int(one('SELECT COUNT(*) n FROM players').n) >= MAX_PLAYERS) { txRollback(); fail('SERVIDOR CHEIO · ' + MAX_PLAYERS + ' JOGADORES', 503); }
        const token = crypto.randomBytes(16).toString('hex'), t = now();
        const id = Number(run('INSERT INTO players(name,name_lc,token,look,lookv,state,seen,joined) VALUES(?,?,?,?,1,NULL,?,?)', name, lc(name), token, look, t, t).lastInsertRowid);
        const last = lastEv();
        addEv(0, 0, 'sys', { m: name + ' entrou', en: name + ' joined' });
        txCommit();
        const [day, seed] = daySeed();
        out({ ok: true, id, name, token, seed, size: CITY_SIZE, day, tod: gameTod(), last, max: MAX_PLAYERS, acct: jdo(acc.data), new: isNew, house, admin: l === ADMIN_NAME, bl: acctSig(l) ? 1 : 0 });
      }
      if (a === 'tick') {
        const p = me(b.token ?? null), id = int(p.id), t = now();
        const state = cleanJson(b.s ?? null, 2000), sj = jd(state), plc = str(p.name_lc) || lc(str(p.name));
        txBegin();
        if ('look' in b) { const lk = cleanJson(b.look, 4000); if (lk !== null) run('UPDATE players SET look=?, lookv=lookv+1 WHERE id=?', lk, id); }
        run('UPDATE players SET state=?, seen=? WHERE id=?', state, t, id);
        const stOld = p.state ? ((jd(p.state) || {}).st ?? '') : '', stNew = state ? ((sj || {}).st ?? '') : '';
        if (stOld === 'dead' && stNew !== 'dead') { run('UPDATE players SET prot=? WHERE id=?', t + SPAWN_PROT, id); p.prot = t + SPAWN_PROT; }
        else if (flt(p.prot ?? 0) > t && stNew !== 'dead' && empty((sj || {}).g)) { run('UPDATE players SET prot=0 WHERE id=?', id); p.prot = 0; }
        if (b.save !== undefined && b.save !== null) { const sv = cleanJson(b.save, 8000); if (sv !== null) run('UPDATE accounts SET data=?, seen=? WHERE name_lc=?', sv, t, plc); }
        for (const e of Array.isArray(b.ev) ? b.ev.slice(0, 24) : []) {
          if (!isArr(e)) continue; const k = str(e.k);
          if (k === 'chat') {
            const m = mbSub(str(e.m).replace(/[\x00-\x1F\x7F]/gu, ''), 0, 120).trim();
            if (m === '' || t - flt(p.chatT) < 0.6) continue;
            run('UPDATE players SET chatT=? WHERE id=?', t, id); p.chatT = t;
            addEv(id, 0, 'chat', { n: p.name, m });
          } else if (k === 'hit') {
            const to = int(e.to ?? 0), d = Math.max(0, Math.min(250, flt(e.d ?? 0)));
            if (to > 0 && to !== id && d > 0) addEv(id, to, 'hit', { d, car: !empty(e.car), w: mbSub(str(e.w), 0, 12) });
          } else if (k === 'dead') {
            const by = int(e.by ?? 0), cnt = t >= flt(p.prot ?? 0);
            run('UPDATE players SET streak=0 WHERE id=?', id);
            if (cnt) { run('UPDATE players SET deaths=deaths+1 WHERE id=?', id); run('UPDATE accounts SET deaths=deaths+1 WHERE name_lc=?', plc); }
            let killer = null;
            if (by > 0 && by !== id) {
              if (cnt) run('UPDATE players SET kills=kills+1 WHERE id=?', by);
              const kr = one('SELECT name, name_lc FROM players WHERE id=?', by); killer = kr ? kr.name : null;
              if (kr && cnt) {
                run('UPDATE accounts SET kills=kills+1 WHERE name_lc=?', kr.name_lc);
                run('UPDATE players SET streak=streak+1 WHERE id=?', by);
                run('UPDATE accounts SET best=MAX(best,(SELECT streak FROM players WHERE id=?)) WHERE name_lc=?', by, kr.name_lc);
              }
            }
            const dd = { n: p.name, by: killer, byId: by };
            if (isNum(e.x) && isNum(e.z)) { dd.x = Math.trunc(num(e.x, -2000, 4000)); dd.z = Math.trunc(num(e.z, -2000, 4000)); }
            if (e.c !== undefined && e.c !== null) dd.c = mbSub(str(e.c).replace(/[^\p{L}\p{N} ]/gu, ''), 0, 24);
            addEv(id, 0, 'dead', dd);
          } else if (k === 'st') {
            const j = Math.trunc(num(e.j ?? 0, 0, 3)), w = num(e.w ?? 0, 0, 6), c = Math.trunc(num(e.c ?? 0, 0, 3));
            if (j || w > 0 || c) run('UPDATE accounts SET jacks=jacks+?, wanted=wanted+?, crashes=crashes+? WHERE name_lc=?', j, w, c, plc);
          } else if (k === 'boom') {
            addEv(id, 0, 'boom', { x: flt(e.x ?? 0), z: flt(e.z ?? 0) });
          } else if (k === 'car') {
            let wk = wkey(e.id ?? ''); if (!wk) continue; wk = 'car:' + wk; const r = wget(wk);
            const old = r && r.data ? jdo(r.data) : {};
            if (!empty(old.dead)) continue;
            if (!empty(e.dead)) { old.dead = 1; wput(wk, 'car', old, 0, 0); continue; }
            const own = r ? int(r.owner) : 0;
            if (!empty(e.drv)) {
              if (own && own !== id && one('SELECT 1 x FROM players WHERE id=?', own)) continue;
              wput(wk, 'car', carData(e, old), id, 0);
            } else { if (own && own !== id && empty(e.jk)) continue; wput(wk, 'car', carData(e, old), 0, 0); }
          } else if (k === 'pk') {
            let wk = wkey(e.id ?? ''); if (!wk) continue; wk = 'pk:' + wk; const r = wget(wk);
            if (!r || int(r.gone) === 1) wput(wk, 'pk', { by: id }, id, 0);
          } else if (k === 'drop') {
            const w = str(e.w).replace(/[^a-z]/g, ''), am = Math.trunc(num(e.am ?? 0, 0, 9999)), m = Math.trunc(num(e.m ?? 0, 0, 100000000));
            if ((w === '' || am <= 0) && m <= 0) continue;
            wput('drop:' + id + ':' + (1000 + Math.floor(Math.random() * 999000)), 'drop', { x: rnd(num(e.x ?? 0, -2000, 4000), 2), z: rnd(num(e.z ?? 0, -2000, 4000), 2), w, am, m, n: p.name }, id, 0);
          } else if (k === 'loot') {
            const wk = wkey(e.id ?? ''); if (!wk || !wk.startsWith('drop:')) continue; const r = wget(wk);
            if (r && int(r.gone) === 0) { wput(wk, 'drop', null, 0, 1); addEv(int(r.owner), id, 'loot', jdo(r.data)); }
          } else if (k === 'wx') {
            const d = e.d; if (!isArr(d)) continue; const j = je(d); if (Buffer.byteLength(j) > 6000) continue;
            wput('wx:now', 'wx', d, id, 0);
          } else if (k === 'pay') {
            const to = int(e.to ?? 0), m = Math.trunc(num(e.m ?? 0, 0, 2000)); if (to > 0 && to !== id && m > 0) addEv(id, to, 'pay', { n: p.name, m });
          } else if (k === 'sigbuy') {
            const mlc = str(p.name_lc);
            if (acctSig(mlc)) { addEv(0, id, 'sig', { ok: 1, paid: 0 }); continue; }
            if (acctMoney(mlc) < SIG_PRICE) { addEv(0, id, 'sig', { ok: 0, r: 'money' }); continue; }
            acctMoneyAdd(mlc, -SIG_PRICE); run('UPDATE accounts SET sigblock=1 WHERE name_lc=?', mlc);
            addEv(0, id, 'sig', { ok: 1, paid: SIG_PRICE });
          } else if (k === 'hk0' || k === 'hk1' || k === 'hkx') {
            const to = int(e.to ?? 0);
            const v = (to > 0 && to !== id) ? one('SELECT id,name,name_lc,state,seen,hacked_t FROM players WHERE id=?', to) : null;
            if (k === 'hkx') { if (int(p.hack_to) === to) { run('UPDATE players SET hack_to=0, hack_t=0 WHERE id=?', id); p.hack_to = 0; if (v) addEv(id, to, 'hkx', { n: p.name }); } continue; }
            const no = r => { run('UPDATE players SET hack_to=0, hack_t=0 WHERE id=?', id); p.hack_to = 0; addEv(0, id, 'hk', { st: 'no', r, to }); };
            if (!v || t - flt(v.seen) > TIMEOUT) { no('gone'); continue; }
            if (acctSig(str(v.name_lc))) { no('blk'); continue; }
            if (!hackNear(state, v.state)) { no('far'); continue; }
            if (k === 'hk0') {
              if (flt(p.hack_cd) > t) { addEv(0, id, 'hk', { st: 'no', r: 'cd', s: Math.ceil(flt(p.hack_cd) - t), to }); continue; }
              if (flt(v.hacked_t) + HACK_SHIELD > t) { no('shield'); continue; }
              run('UPDATE players SET hack_to=?, hack_t=? WHERE id=?', to, t, id); p.hack_to = to; p.hack_t = t;
              addEv(id, to, 'hkw', { n: p.name }); addEv(0, id, 'hk', { st: 'go', to }); continue;
            }
            const dt = t - flt(p.hack_t);
            if (int(p.hack_to) !== to || dt < HACK_MIN_T || dt > HACK_MAX_T) { no('time'); continue; }
            if (flt(v.hacked_t) + HACK_SHIELD > t) { no('shield'); continue; }
            const bal = acctMoney(str(v.name_lc)), m = Math.trunc(Math.min(HACK_CAP, Math.floor(Math.max(0, bal) * HACK_PCT)));
            if (bal < HACK_MIN_BAL || m <= 0) { no('poor'); continue; }
            acctMoneyAdd(str(v.name_lc), -m); acctMoneyAdd(str(p.name_lc), m);
            run('UPDATE accounts SET hacks=hacks+1 WHERE name_lc=?', str(p.name_lc));
            run('UPDATE players SET hack_to=0, hack_t=0, hack_cd=? WHERE id=?', t + HACK_CD, id); p.hack_to = 0; p.hack_cd = t + HACK_CD;
            run('UPDATE players SET hacked_t=? WHERE id=?', t, to);
            addEv(id, to, 'pixed', { n: p.name, m }); addEv(0, id, 'hk', { st: 'ok', m, n: v.name, to });
            addEv(0, 0, 'sys', { m: p.name + ' hackeou o PIX de ' + v.name, en: p.name + ' hacked ' + v.name + "'s PIX", pix: { a: p.name, b: v.name, m } });
          } else if (k === 'nph') {
            const to = int(e.to ?? 0);
            if (to > 0 && to !== id) addEv(id, to, 'nph', { id: int(e.id ?? 0), jx: rnd(num(e.jx ?? 0, -40, 40), 2), jz: rnd(num(e.jz ?? 0, -40, 40), 2), d: rnd(num(e.d ?? 0, 0, 250), 1) });
          } else if (['jack', 'ride', 'unride', 'call', 'callok', 'callno'].includes(k)) {
            const to = int(e.to ?? 0); if (to > 0 && to !== id) addEv(id, to, k, { n: p.name });
          }
        }
        npcTick(id, b, state, t);
        txCommit();
        if (Math.random() < 0.05) { txBegin(); cleanup(); txCommit(); }
        const known = new Map();
        for (const pair of str(b.kv).split(',')) { const kv = pair.split(':'); if (kv.length === 2) known.set(int(kv[0]), int(kv[1])); }
        const players = [];
        for (const r of all('SELECT p.id,p.name,p.look,p.lookv,p.state,p.seen,p.kills,p.deaths,IFNULL(a.sigblock,0) bl FROM players p LEFT JOIN accounts a ON a.name_lc=p.name_lc WHERE p.id<>? AND p.seen>=?', id, t - TIMEOUT)) {
          const o = { id: int(r.id), n: r.name, lv: int(r.lookv), s: r.state ? jd(r.state) : null, age: rnd(t - flt(r.seen), 3), k: int(r.kills), d: int(r.deaths), bl: int(r.bl) };
          if ((known.has(int(r.id)) ? known.get(int(r.id)) : -1) !== int(r.lookv)) o.look = jd(r.look);
          players.push(o);
        }
        const since = Math.max(0, int(b.since ?? 0)); const ev = []; let last = since;
        for (const e of all('SELECT id,t,src,dst,kind,data FROM events WHERE id>? AND (dst=0 OR dst=?) ORDER BY id LIMIT 60', since, id)) {
          last = int(e.id); if (int(e.src) === id && e.kind !== 'dead' && e.kind !== 'chat') continue;
          ev.push({ id: int(e.id), k: e.kind, src: int(e.src), d: jd(e.data) });
        }
        const ws = Math.max(0, int(b.ws ?? 0)); const w = []; let wv = ws, rows;
        if (ws === 0) { wv = int((one("SELECT IFNULL(v,0) v FROM meta WHERE k='wv'") || {}).v ?? 0); rows = all('SELECT k,kind,data,owner,gone FROM world WHERE gone=0'); }
        else rows = all('SELECT k,kind,data,owner,gone,v FROM world WHERE v>? ORDER BY v LIMIT 300', ws);
        for (const r of rows) { if (ws) wv = Math.max(wv, int(r.v)); w.push({ k: r.k, o: int(r.owner), g: int(r.gone), d: r.data ? jd(r.data) : null }); }
        out({ ok: true, now: t, tod: gameTod(), players, ev, last, w, wv, npc: npcList(id, state), me: { k: int(p.kills), d: int(p.deaths), bl: acctSig(str(p.name_lc)) ? 1 : 0 } });
      }
      if (a === 'leave') {
        const token = b.token ?? (q.get('token') ?? null);
        if (typeof token === 'string' && /^[a-f0-9]{32}$/.test(token)) {
          const p = one('SELECT id,name,name_lc,state FROM players WHERE token=?', token);
          if (p) {
            if (b.save !== undefined && b.save !== null) { const sv = cleanJson(b.save, 8000); if (sv !== null) run('UPDATE accounts SET data=?, seen=? WHERE name_lc=?', sv, now(), p.name_lc); }
            releaseCars(int(p.id), p.state); run('DELETE FROM players WHERE id=?', p.id); sysLeft(p);
          }
        }
        out({ ok: true });
      }
      fail('ação desconhecida', 404);
    } catch (e) {
      if (e instanceof Out) return [e.code, e.o];
      txRollback();
      console.error('[ccss online]', e);
      return [500, { ok: false, err: 'erro no servidor' }];
    }
  }
  return { handle, close: () => { try { db.close(); } catch (e) { } }, adminPass };
}

/* ---------- HTTP: API + arquivos do jogo ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream' };

function lanIps() {
  const o = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) for (const i of list || []) if (i.family === 'IPv4' && !i.internal) o.push({ ip: i.address, nic: name });
  return o;
}

function startServer(opts = {}) {
  const port = Math.max(1, Math.min(65535, int(opts.port || 8080)));
  const dataDir = opts.data || process.env.CCSS_DATA || path.join(os.homedir(), '.ccss');
  const root = opts.root ? path.resolve(opts.root) : null;
  const api = makeApi(dataDir);
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const p = decodeURIComponent(u.pathname);
    if (/^\/(online\/)?api\.php$/i.test(p)) {
      const head = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Private-Network': 'true' };
      if (req.method === 'OPTIONS') { res.writeHead(204, head); res.end(); return; }
      const chunks = []; let size = 0, big = false;
      req.on('data', c => { size += c.length; if (size > 24000) big = true; else chunks.push(c); });
      req.on('end', () => {
        let code, o;
        if (big) { code = 413; o = { ok: false, err: 'pacote grande demais' }; }
        else { let b = jd(Buffer.concat(chunks).toString('utf8')); if (!isArr(b) || Array.isArray(b)) b = {}; [code, o] = api.handle(u.searchParams.get('a') || '', b, u.searchParams); }
        res.writeHead(code, head); res.end(JSON.stringify(o));
      });
      return;
    }
    if (!root || (req.method !== 'GET' && req.method !== 'HEAD')) { res.writeHead(404); res.end(); return; }
    let rel = p.replace(/^\/+/, '') || 'index.html';
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.resolve(root, rel);
    if (!file.startsWith(root + path.sep) || /(^|[\\/])(\.|online[\\/]data|backup|tools)/.test(path.relative(root, file))) { res.writeHead(404); res.end(); return; }
    fs.stat(file, (err, s) => {
      if (err || !s.isFile()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': s.size, 'Cache-Control': 'no-cache' });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(file).pipe(res);
    });
  });
  return new Promise((resolve, reject) => {
    srv.once('error', e => { api.close(); reject(e); });
    srv.listen(port, opts.host || '0.0.0.0', () => resolve({
      port, dataDir, ips: lanIps(), adminPass: api.adminPass(),
      stop: () => new Promise(r => { srv.close(() => { api.close(); r(); }); srv.closeAllConnections && srv.closeAllConnections(); })
    }));
  });
}

module.exports = { startServer, makeApi, lanIps };

if (require.main === module) {
  const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
  const def = path.resolve(__dirname, 'game');
  startServer({ port: arg('--port') || process.env.PORTA || 8080, data: arg('--data'), root: arg('--root') || (fs.existsSync(def) ? def : path.resolve(__dirname, '../..')) })
    .then(s => {
      console.log('Coastal Chaos · servidor online na porta ' + s.port);
      console.log('Banco: ' + path.join(s.dataDir, 'online.sqlite') + ' · senha do admin em ' + path.join(s.dataDir, 'admin-pass.txt'));
      for (const i of s.ips) console.log('  LAN: http://' + i.ip + ':' + s.port + '/   (' + i.nic + ')');
      console.log('  Neste PC: http://127.0.0.1:' + s.port + '/');
    })
    .catch(e => { console.error('Não deu para abrir a porta: ' + e.message); process.exit(1); });
}
