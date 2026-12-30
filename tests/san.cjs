// Supabase-ийн дуураймал — ЗӨВХӨН ТЕСТЭД. Статик сайт (PORT) + REST/Auth/Storage API (PORT+1, өөр origin → CORS шалгагдана).
// RLS-ийг delguur/supabase/delguur.sql-тэй ижил дуурайна: зочин уншина (нуусныг үгүй), админ бүгдийг засна, админ бишийн PATCH/DELETE 0 мөр.
// config.js-ийг дундаас нь өөрчилнө: сангийн хаяг дуураймал API руу заана (файл өөрөө хэвээр).
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };
const ALLOW_HEADERS = ['authorization', 'apikey', 'content-type', 'prefer', 'x-upsert', 'cache-control', 'x-client-info'];
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': ALLOW_HEADERS.join(', ') };
const now = () => new Date().toISOString();

async function start(root) {
  root = path.resolve(root); let API = '';
  const KEY = 'sb_publishable_TEST_ONLY';
  let db, seq, files, users, tokens, refresh, down, log, legacy, slow;
  const C = () => { const b = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, 'config.js'), 'utf8'), b); return JSON.parse(JSON.stringify(b.window.CONFIG)); };
  function reset() {
    const c = C();
    db = {
      dg_settings: [{ id: 1, theme: 'shono', phone: '99112233', address: '', hours: '', map_url: '', email: '', messenger: '', texts: {}, updated_at: now() }],
      dg_brands: c.brands.map((b, i) => ({ id: i + 1, name: b.name, note: b.note || '', warranty: b.warranty || '', sort: (i + 1) * 10, visible: true, updated_at: now() })),
      dg_products: c.products.map((p, i) => ({ id: i + 1, brand: p.brand, name: p.name, category: p.category, specs: p.specs || [], price: p.price || '', stock: p.stock || '',
        image: p.image || '', warranty: p.warranty || '', details: p.details || [], sort: (i + 1) * 10, visible: true, updated_at: now() }))
    };
    seq = { dg_brands: db.dg_brands.length, dg_products: db.dg_products.length };
    files = new Map(); tokens = new Map(); refresh = new Map(); down = false; legacy = false; slow = 0; log = [];
    users = { 'owner@test.mn': { password: 'nuuts-ug-123', admin: true }, 'guest@test.mn': { password: 'guest-pass-1', admin: false } };
  }
  reset();
  const DEF = {
    dg_settings: { theme: 'shono', phone: '', address: '', hours: '', map_url: '', email: '', messenger: '', texts: {} },
    dg_brands: { note: '', warranty: '', sort: 0, visible: true },
    dg_products: { brand: '', category: '', specs: [], price: '', stock: '', image: '', warranty: '', details: [], sort: 0, visible: true }
  };
  function check(t, r) {
    if (t === 'dg_settings' && (typeof r.texts !== 'object' || !r.texts || Array.isArray(r.texts) || JSON.stringify(r.texts).length > 60000)) return { code: '23514', message: 'dg_settings_texts_check' };
    if (t === 'dg_settings' && (r.id !== 1 || !['shono', 'odor', 'heer'].includes(r.theme))) return { code: '23514', message: 'violates check constraint' };
    if (t !== 'dg_settings' && !String(r.name || '').trim()) return { code: '23514', message: 'violates check constraint "' + t + '_name_check"' };
    if (t === 'dg_products' && (!Array.isArray(r.specs) || !Array.isArray(r.details))) return { code: '22P02', message: 'bad array' };
    return null;
  }
  function send(res, status, body, extra = {}) {
    const h = { ...cors, ...extra };
    if (body !== undefined && !Buffer.isBuffer(body)) h['Content-Type'] = 'application/json';
    res.writeHead(status, h); res.end(body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body));
  }
  const readBody = req => new Promise(ok => { const ch = []; req.on('data', c => ch.push(c)); req.on('end', () => ok(Buffer.concat(ch))); });
  function issue(email) {
    const at = 'at-' + Math.random().toString(36).slice(2), rt = 'rt-' + Math.random().toString(36).slice(2), exp = Math.floor(Date.now() / 1000) + 3600;
    tokens.set(at, { email, exp }); refresh.set(rt, email);
    return { access_token: at, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: rt, user: { id: 'u-' + email, email } };
  }
  function whoami(req) {
    const h = req.headers.authorization || ''; if (!h) return null;
    const t = tokens.get(h.replace(/^Bearer /, ''));
    if (!t || t.exp * 1000 < Date.now()) return 'expired';
    return { email: t.email, admin: users[t.email].admin };
  }
  function table(t, method, q, body, who, prefer, res) {
    const admin = !!(who && who.admin), ret = prefer.includes('return=representation');
    const filters = [];
    for (const [k, v] of q) {
      if (k === 'select' || k === 'order') continue;
      const m = v.match(/^(eq|is)\.(.*)$/); if (!m) return send(res, 400, { code: 'PGRST100', message: 'bad filter ' + k });
      filters.push(r => String(r[k]) === m[2]);
    }
    const seen = r => t === 'dg_settings' || r.visible || admin; // RLS-ийн унших бодлого
    const match = r => filters.every(f => f(r));
    if (method === 'GET') {
      let out = db[t].filter(r => seen(r) && match(r));
      if (legacy && t === 'dg_settings') out = out.map(({ texts, ...r }) => r); // шинэ багана нэмэгдээгүй үе
      const ord = q.get('order');
      if (ord) { const keys = ord.split(',').map(s => s.split('.')); out = out.slice().sort((a, b) => { for (const [k, d] of keys) if (a[k] !== b[k]) return (a[k] < b[k] ? -1 : 1) * (d === 'desc' ? -1 : 1); return 0; }); }
      const sel = q.get('select');
      if (sel && sel !== '*') { const cols = sel.split(','); out = out.map(r => Object.fromEntries(cols.map(c => [c, r[c]]))); }
      return send(res, 200, JSON.parse(JSON.stringify(out)));
    }
    if (!who) return send(res, 401, { code: '42501', message: 'permission denied for table ' + t });
    const j = body.length ? JSON.parse(body) : {};
    if (method === 'POST') {
      if (!admin) return send(res, 403, { code: '42501', message: 'new row violates row-level security policy for table "' + t + '"' });
      const out = [];
      for (const r of Array.isArray(j) ? j : [j]) {
        if (prefer.includes('resolution=merge-duplicates')) {
          const ex = db[t].find(x => x.id === r.id), next = { ...DEF[t], ...(ex || {}), ...r };
          const err = check(t, next); if (err) return send(res, 400, err);
          if (ex) Object.assign(ex, r, { updated_at: now() }); else db[t].push({ ...next, updated_at: now() });
          out.push(db[t].find(x => x.id === r.id)); continue;
        }
        const row = { ...DEF[t], ...r, id: ++seq[t], updated_at: now() };
        const err = check(t, row); if (err) return send(res, 400, err);
        db[t].push(row); out.push(row);
      }
      return ret ? send(res, 201, JSON.parse(JSON.stringify(out))) : send(res, 201);
    }
    const target = admin ? db[t].filter(match) : []; // RLS: админ бишид мөр «харагдахгүй» → 0 мөр, алдаагүй
    if (method === 'PATCH') {
      for (const r of target) { const err = check(t, { ...r, ...j }); if (err) return send(res, 400, err); }
      for (const r of target) Object.assign(r, j, { updated_at: now() });
    } else if (method === 'DELETE') db[t] = db[t].filter(r => !target.includes(r));
    else return send(res, 405, { message: 'method' });
    return ret ? send(res, 200, JSON.parse(JSON.stringify(target))) : send(res, 204);
  }
  const api = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x'), p = u.pathname;
    if (req.method === 'OPTIONS') {
      const want = String(req.headers['access-control-request-headers'] || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
      const bad = want.filter(h => !ALLOW_HEADERS.includes(h)); if (bad.length) log.push({ m: 'PREFLIGHT_BAD', p, bad });
      return send(res, 204);
    }
    const body = await readBody(req);
    log.push({ m: req.method, p: p + u.search, auth: !!req.headers.authorization, apikey: req.headers.apikey === KEY, ct: req.headers['content-type'] || '', cache: req.headers['cache-control'] || '' });
    if (slow && p.startsWith('/rest/')) await new Promise(r => setTimeout(r, slow));
    if (down) return send(res, 503, { message: 'down' });
    if (p.startsWith('/storage/v1/object/public/dg-images/')) { // нийтийн зураг — түлхүүргүй
      const f = files.get(decodeURIComponent(p.slice('/storage/v1/object/public/dg-images/'.length)));
      if (!f) return send(res, 400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
      return send(res, 200, f.data, { 'Content-Type': f.type });
    }
    if (req.headers.apikey !== KEY) return send(res, 401, { message: 'No API key found in request' });
    if (p === '/auth/v1/token') {
      const j = JSON.parse(body || '{}'), g = u.searchParams.get('grant_type');
      if (g === 'password') {
        const email = String(j.email || '').toLowerCase(), usr = users[email];
        if (!usr || usr.password !== j.password) return send(res, 400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
        return send(res, 200, issue(email));
      }
      if (g === 'refresh_token') {
        const email = refresh.get(j.refresh_token);
        if (!email) return send(res, 400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
        refresh.delete(j.refresh_token); log.push({ m: 'REFRESH' });
        return send(res, 200, issue(email));
      }
      return send(res, 400, { msg: 'grant' });
    }
    const who = whoami(req);
    if (who === 'expired') return send(res, 401, { code: 'PGRST303', message: 'JWT expired' });
    if (p === '/auth/v1/logout') { tokens.delete(String(req.headers.authorization).replace(/^Bearer /, '')); return send(res, 204); }
    if (p === '/auth/v1/user' && req.method === 'PUT') {
      if (!who) return send(res, 401, { msg: 'no' });
      const j = JSON.parse(body || '{}');
      if (j.password === users[who.email].password) return send(res, 422, { code: 422, error_code: 'same_password', msg: 'same' });
      users[who.email].password = j.password; return send(res, 200, { id: 'u-' + who.email, email: who.email });
    }
    if (p === '/rest/v1/rpc/dg_is_admin' && req.method === 'POST') return send(res, 200, !!(who && who.admin));
    const tm = p.match(/^\/rest\/v1\/(dg_settings|dg_brands|dg_products)$/);
    if (tm) return table(tm[1], req.method, u.searchParams, body, who, String(req.headers.prefer || ''), res);
    const sm = p.match(/^\/storage\/v1\/object\/dg-images\/(.+)$/);
    if (sm) {
      const key = decodeURIComponent(sm[1]);
      if (!who || !who.admin) return send(res, 400, { statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' });
      if (req.method === 'POST') {
        if (files.has(key)) return send(res, 400, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' });
        const type = String(req.headers['content-type'] || '');
        if (!['image/webp', 'image/jpeg', 'image/png'].includes(type)) return send(res, 400, { statusCode: '415', error: 'invalid_mime_type', message: 'mime type ' + type + ' is not supported' });
        if (body.length > 1048576) return send(res, 400, { statusCode: '413', error: 'Payload too large', message: 'The object exceeded the maximum allowed size' });
        files.set(key, { data: body, type, cache: req.headers['cache-control'] || '' });
        return send(res, 200, { Key: 'dg-images/' + key, Id: 'id-' + key });
      }
      if (req.method === 'DELETE') {
        if (!files.delete(key)) return send(res, 400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
        return send(res, 200, { message: 'Successfully deleted' });
      }
    }
    return send(res, 404, { message: 'no route ' + p });
  });
  const site = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); let p = decodeURIComponent(u.pathname);
    const f0 = path.join(root, p);
    if (!f0.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(f0) && fs.statSync(f0).isDirectory() && !p.endsWith('/')) { res.writeHead(301, { Location: p + '/' + u.search }); return res.end(); }
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p);
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end('404'); }
    let data = fs.readFileSync(f);
    try {
      // Файлд жинхэнэ Supabase бичигдсэн ч тест ҮРГЭЛЖ дуураймал API руу явна; ?raw — хоосон утга (холбогдоогүй дэлгэц)
      // Тест ҮРГЭЛЖ дуураймал API руу явна; ?raw-тай хуудсанд хоосон утга (сан холбоогүй дэлгэц)
      if (p === '/config.js') {
        const raw = /[?&]raw/.test(req.headers.referer || ''), s = data.toString('utf8'), out = raw ? s.replace(/^  demo: '[^']+',/m, "  demo: '',") : s.replace("  supabase: { url: '', key: '' },", `  supabase: { url: '${API}', key: '${KEY}' },`);
        if (out === s) throw Error('config.js: demo эсвэл supabase мөр олдсонгүй'); data = Buffer.from(out);
      }
    } catch (e) { res.writeHead(500); return res.end(String(e)); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
  const up = srv => new Promise(ok => srv.listen(0, '127.0.0.1', () => ok('http://127.0.0.1:' + srv.address().port)));
  API = await up(api); const base = await up(site);
  return { base, API, KEY, db: () => db, files: () => [...files].map(([key, f]) => ({ key, type: f.type, size: f.data.length, cache: f.cache, data: f.data })), users: () => users, log: () => log, clearLog: () => { log = []; }, config: C,
    setLegacy: v => { legacy = v; }, setSlow: ms => { slow = ms; }, setDown: v => { down = v; }, expireAll: () => { for (const t of tokens.values()) t.exp = 0; }, stop: () => new Promise(r => { site.closeAllConnections(); api.closeAllConnections(); site.close(() => api.close(r)); }) };
}
module.exports = { start };
