// Жишээ горим: зөвхөн config.js-ийн `demo` бичигдсэн үед ажиллана. Жинхэнэ дэлгүүрт demo: '' болгоход энэ файл юу ч хийхгүй.
// Supabase-ийн оронд энэ хөтчийн санах ойд (localStorage) жижиг сан ажиллуулна: зочин админд юу ч өөрчилж болно,
// зөвхөн түүний өөрийнх нь утсанд харагдана. Хаашаа ч илгээхгүй. Сайт, админы код хоёр горимд яг ижил.
(() => {
  'use strict';
  const C = window.CONFIG;
  // Холбоосоор ирсэн дэлгүүрийн нэр (?ner=Миний_дэлгүүр) — ../zagvar.js-ийн ZAGVAR.ner, ZAGVAR.url-тай ижил дүрэм (тест тулгана)
  const ner = v => { const s = String(v || '').replace(/[\s_]+/g, ' ').trim(); return /^[\p{L}\p{N}«][\p{L}\p{N} .,&'«»№+-]{1,35}$/u.test(s) ? s : ''; };
  const url = (base, n) => base + '?ner=' + n.replace(/ /g, '_').replace(/[^\p{L}\p{N}_.-]/gu, c => encodeURIComponent(c));
  if (!C || !C.demo) return;

  const BASE = 'https://jishee.invalid', KEY = 'dg-jishee-v1', admin = document.documentElement.dataset.page === 'admin';
  const own = ner(new URLSearchParams(location.search).get('ner'));
  const NAME = C.shop.name; if (own) C.shop.name = own;
  C.supabase = { url: BASE, key: 'jishee' };

  // ── сан ──
  const T = ['dg_settings', 'dg_brands', 'dg_products'], now = () => new Date().toISOString(), copy = x => JSON.parse(JSON.stringify(x));
  const seed = () => ({ v: 1, rev: 0, next: 1000,
    dg_settings: [{ id: 1, theme: 'shono', phone: C.shop.phone, address: C.shop.address, hours: C.shop.hours, map_url: C.shop.mapUrl, email: C.shop.email, messenger: C.shop.messenger, texts: {}, updated_at: now() }],
    dg_brands: C.brands.map((b, i) => ({ id: i + 1, name: b.name, note: b.note || '', warranty: b.warranty || '', sort: (i + 1) * 10, visible: true, updated_at: now() })),
    dg_products: C.products.map((p, i) => ({ id: i + 1, brand: p.brand, name: p.name, category: p.category, specs: p.specs || [], price: p.price || '', stock: p.stock || '', image: p.image || '', warranty: p.warranty || '', details: p.details || [], sort: (i + 1) * 10, visible: true, updated_at: now() })) });
  const DEF = { dg_settings: {}, dg_brands: { note: '', warranty: '', sort: 0, visible: true }, dg_products: { brand: '', category: '', specs: [], price: '', stock: '', image: '', warranty: '', details: [], sort: 0, visible: true } };
  let mem = null;                                                              // хөтөч санах ойгоо хаасан бол зөвхөн энэ хуудсанд санана
  const saved = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.v === 1 && T.every(t => Array.isArray(d[t])) ? d : null; } catch (e) { return null; } };
  const read = () => saved() || (mem ? copy(mem) : seed());
  function write(d) {
    d.rev++;
    try { localStorage.setItem(KEY, JSON.stringify(d)); }
    catch (e) { if (e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')) return false; }
    mem = d; return true;
  }
  const reply = (status, body) => Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
  const FULL = { code: 'DEMO_FULL', message: 'demo storage full' };

  function table(t, method, q, body, prefer) {
    const d = read(), tests = [];
    for (const [k, v] of q) { if (k === 'select' || k === 'order') continue; const m = /^(?:eq|is)\.(.*)$/.exec(v); if (!m) return reply(400, { code: 'PGRST100', message: 'filter' }); tests.push(r => String(r[k]) === m[1]); }
    const hit = r => tests.every(f => f(r));
    if (method === 'GET') {
      const ord = (q.get('order') || '').split(',').filter(Boolean).map(s => s.split('.')[0]), sel = q.get('select');
      let out = d[t].filter(hit).sort((a, b) => { for (const k of ord) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1; return 0; });
      if (sel && sel !== '*') out = out.map(r => Object.fromEntries(sel.split(',').map(c => [c, r[c]])));
      return reply(200, out);
    }
    if (t !== 'dg_settings' && method !== 'DELETE' && 'name' in body && !String(body.name).trim()) return reply(400, { code: '23514', message: 'name' });
    let out;
    if (method === 'POST' && Array.isArray(body)) { out = body.map(r => ({ ...copy(DEF[t]), ...r, id: ++d.next, updated_at: now() })); d[t].push(...out); }
    else if (method === 'POST') {
      const old = /merge-duplicates/.test(prefer) && d[t].find(r => r.id === body.id);
      if (old) out = [Object.assign(old, body, { updated_at: now() })];
      else { const row = { ...copy(DEF[t]), ...body, id: body.id || ++d.next, updated_at: now() }; d[t].push(row); out = [row]; }
    } else if (method === 'PATCH') { out = d[t].filter(hit); out.forEach(r => Object.assign(r, body, { updated_at: now() })); }
    else if (method === 'DELETE') { out = d[t].filter(hit); d[t] = d[t].filter(r => !out.includes(r)); }
    else return reply(405, { message: 'method' });
    return write(d) ? reply(method === 'POST' ? 201 : 200, out) : reply(507, FULL);
  }
  function answer(path, o) {
    const u = new URL(BASE + path), p = u.pathname, m = o.method || 'GET', h = new Headers(o.headers || {});
    const t = /^\/rest\/v1\/(\w+)$/.exec(p);
    if (t && T.includes(t[1])) return table(t[1], m, u.searchParams, typeof o.body === 'string' && o.body ? JSON.parse(o.body) : {}, h.get('Prefer') || '');
    if (p === '/rest/v1/rpc/dg_is_admin') return reply(200, true);
    if (p.startsWith('/auth/v1/logout')) return reply(204);
    return reply(404, { message: 'no route' });
  }
  const real = window.fetch ? window.fetch.bind(window) : () => Promise.reject(new TypeError('fetch'));
  window.fetch = (u, o) => { const s = typeof u === 'string' ? u : u && (u.url || u.href) || ''; return s.startsWith(BASE + '/') ? answer(s.slice(BASE.length), o || {}) : real(u, o); };

  const rev = () => { const d = saved(); return d ? d.rev : 0; };
  const J = window.JISHEE = { KEY, NAME, own, ner, url, rev, changed: () => !!saved(),
    session: { access_token: 'jishee', refresh_token: 'jishee', expires_at: 4102444800, email: '' },
    reset() { mem = null; try { localStorage.removeItem(KEY); localStorage.removeItem('dg-data-v1'); localStorage.removeItem('dg-theme'); } catch (e) {} },
    // Админд өөрчилмөгц дэлгүүр нь дагаж шинэчлэгдэнэ: өөр цонхонд нээлттэй байсан ч, «буцах» товчоор ирсэн ч
    watch(fn) { let last = rev(); const look = () => { const r = rev(); if (r !== last) { last = r; fn(); } }; addEventListener('storage', e => { if (e.key === KEY || e.key === null) look(); }); addEventListener('pageshow', look); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); }); },
  };
  if (admin) return;

  // ── дэлгүүрийн хуудасны жишээ зурвас, «танай нэрээр», доод талын санал ── (админы зурвас admin/index.html-д)
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), M = C.maker, $ = s => document.querySelector(s);
  let own2 = own; const T0 = document.title, adminHref = () => own2 ? url('admin/', own2) : 'admin/';
  function strip() {
    $('#demoT').textContent = J.changed() ? 'Та энэ жишээг өөрчилсөн байна. Зөвхөн танд харагдана.' : own2 ? M.own : C.demo;
    $('#nerB').textContent = own2 ? 'Өөр нэр' : 'Нэрээ бичиж үзэх'; $('#freshB').hidden = !J.changed();
    document.querySelectorAll('.toadmin').forEach(a => { a.href = adminHref(); });
    document.title = own2 ? own2 : T0;
  }
  document.addEventListener('DOMContentLoaded', () => {
    const DG = window.DG; if (!DG) return;
    document.body.insertAdjacentHTML('afterbegin', `<div class="demo"><span id="demoT"></span><span class="do"><button type="button" id="freshB">Эхнээс нь</button><button type="button" id="nerB"></button><a class="toadmin only-wide" href="admin/">Админ</a><a href="${esc(M.h)}">${esc(M.t)}</a></span></div>`);
    $('main').insertAdjacentHTML('afterend', `<aside class="maker" aria-labelledby="makerT"><div class="wrap"><div class="mtxt"><h2 id="makerT">Дэлгүүрээ утаснаасаа удирдана</h2><p class="lead">${esc(M.d)}</p><div class="cta"><a class="btn tint toadmin" href="admin/">${esc(M.admin)}</a><a class="btn line" href="${esc(M.h)}">${esc(M.t)}</a></div></div><a class="mphone toadmin" href="admin/" tabindex="-1" aria-hidden="true"><img src="img/admin.webp" alt="" width="390" height="780" loading="lazy" decoding="async"></a></div></aside>`);
    strip(); J.watch(() => { strip(); DG.reload(); });
    $('#freshB').addEventListener('click', () => { J.reset(); location.reload(); });
    $('#nerB').addEventListener('click', () => {
      DG.sheet(`<form class="ner" id="nerF" novalidate><h2 id="sheetT">Өөрийн нэрээр үзэх</h2><p class="lead">Дэлгүүрийнхээ нэрийг бичээд энэ сайт дээр хэрхэн харагдахыг үзээрэй. Бичсэн нэр хаашаа ч илгээгдэхгүй.</p><label class="field">Дэлгүүрийн нэр<input name="ner" maxlength="60" autocomplete="organization" enterkeyhint="go" value="${esc(own2)}"></label><p class="err" role="alert"></p><button class="btn tint" type="submit">Харах</button><button class="btn line" type="button" id="nerC">Холбоос хуулах</button></form>`, 'small');
      const f = $('#nerF'), inp = f.elements.ner, err = f.querySelector('.err'); setTimeout(() => inp.focus({ preventScroll: true }), 60);
      const take = () => { const v = ner(inp.value); err.textContent = v ? '' : 'Нэрээ 2–36 тэмдэгтээр, үсэг, тоогоор бичнэ үү.'; if (!v) { inp.focus(); return ''; } own2 = v; DG.rename(v); history.replaceState(null, '', url('', v) + location.hash); strip(); return v; };
      f.addEventListener('submit', e => { e.preventDefault(); if (take()) { DG.close(); scrollTo({ top: 0, behavior: DG.calm ? 'auto' : 'smooth' }); } });
      $('#nerC').addEventListener('click', () => { const v = take(); if (!v) return; const link = url(location.origin + location.pathname, v); const show = () => { err.textContent = link; }; if (navigator.clipboard) navigator.clipboard.writeText(link).then(() => { err.textContent = 'Холбоос хуулагдлаа.'; }, show); else show(); });
    });
  });
})();
