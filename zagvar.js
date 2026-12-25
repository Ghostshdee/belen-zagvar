// Бэлэн загвар — хөдөлгүүр. Агуулга бүгд сайт бүрийн index.html доторх CONFIG-д; энд бизнесийн үг бичихгүй.
// Хөдөлгөөний дүрэм: товч ДАРМАГЦ хариулна; пүрш савлахгүй (damping 1), хуруугаар шидсэн үед л бага зэрэг (0.8);
// чирэлт хуруунаас салахгүй, тавихад хурдыг нь өвлөнө; «Хөдөлгөөн багасгах» асаалттай бол шууд солигдоно.
(() => {
  const C = window.CONFIG, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => n == null ? C.ui.ask : String(n).replace(/\B(?=(\d{3})+$)/g, ' ') + '₮';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const IC = {
    call: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', map: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/>',
    find: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>', play: '<path d="M8 5.5v13l10.5-6.5z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  };
  const ic = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

  // ── пүрш ── response — секунд, damping 1 = савлахгүй
  const live = new Set(); let raf = 0, last = 0;
  function loop(t) { const dt = Math.min(.04, (t - last) / 1000 || .016); last = t; for (const s of live) s.step(dt); raf = live.size ? requestAnimationFrame(loop) : 0; }
  class Spring {
    constructor(v, draw, { damping = 1, response = .4 } = {}) { Object.assign(this, { v, to: v, vel: 0, draw, damping, response }); }
    set(to, o = {}) { Object.assign(this, o); this.to = to; if (still || o.now) { this.v = to; this.vel = 0; this.draw(to); if (this.done) { const d = this.done; this.done = null; d(); } return; } live.add(this); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    step(dt) {
      const w = 2 * Math.PI / this.response, k = w * w, c = 2 * this.damping * w; for (let i = 0; i < 4; i++) { const h = dt / 4; this.vel += (k * (this.to - this.v) - c * this.vel) * h; this.v += this.vel * h; }
      if (Math.abs(this.to - this.v) < .0015 * (this.unit || 1) && Math.abs(this.vel) < .02 * (this.unit || 1)) { this.v = this.to; this.vel = 0; live.delete(this); this.draw(this.v); if (this.done) { const d = this.done; this.done = null; d(); } } else this.draw(this.v);
    }
    stop() { live.delete(this); this.done = null; }
  }

  // ── хэсгүүд ──
  const btn = (b, cls = '') => `<a class="btn ${b.tint ? 'tint' : 'glass lit'} ${cls}" href="${esc(b.href || '#')}"${b.act ? ` data-act="${b.act}"` : ''}>${b.icon ? ic(b.icon) : ''}${esc(b.t)}</a>`;
  const head = s => `<div class="head"><h2>${esc(s.title)}</h2>${s.lead ? `<p class="lead">${esc(s.lead)}</p>` : ''}</div>`;
  const SEC = {
    explode: s => `<section class="explode" id="top"><div class="pin"><div class="wrap txt"><h1>${esc(s.title)}</h1><p class="lead">${esc(s.lead)}</p><div class="cta">${s.cta.map(b => btn(b)).join('')}</div></div><div class="wrap txt2" aria-hidden="true"><h2>${esc(s.title2)}</h2><p class="lead">${esc(s.lead2)}</p></div>
      <div class="stage" role="img" aria-label="${esc(s.alt)}"><i class="shadow"></i>${s.parts.map(p => `<img data-k="${p.k}" data-src="img/hero-${p.k}.webp" alt="" style="opacity:0">`).join('')}<img data-k="all" src="img/hero-all.webp" alt="" fetchpriority="high"></div>
      ${s.parts.filter(p => p.t).map(p => `<button class="tagp glass" data-k="${p.k}" data-find="${esc(p.find)}" style="opacity:0;visibility:hidden">${esc(p.t)}</button>`).join('')}<p class="scrollhint">${esc(s.hint)}</p></div></section>`,
    photo: s => `<section class="photo" id="top"><picture><source media="(min-width:900px)" srcset="img/hero.webp"><img src="img/hero-s.webp" alt="${esc(s.alt)}" fetchpriority="high"></picture><div class="wrap in"><div class="txt"><h1>${esc(s.title)}</h1><p class="lead">${esc(s.lead)}</p><div class="cta">${s.cta.map(b => btn(b)).join('')}</div></div>
      <div class="soon glass lit"><p>${esc(s.soon)}</p><div class="row" id="soon"></div></div></div></section>`,
    catalog: s => `<section id="${s.id}"><div class="wrap">${head(s)}<div class="tools"><label class="find">${ic('find')}<input type="search" id="q" placeholder="${esc(s.find)}" aria-label="${esc(s.find)}" autocomplete="off"></label>
      <div class="scroller"><div class="seg" id="fit" role="group" aria-label="${esc(s.fitLabel)}"></div></div><div class="scroller"><div class="seg" id="cat" role="group" aria-label="${esc(s.catLabel)}"></div></div></div><ul class="grid" id="grid"></ul></div></section>`,
    services: s => `<section id="${s.id}"><div class="wrap">${head(s)}<div class="svc" id="svc">${C.services.map((v, i) => `<button type="button" data-i="${i}" aria-pressed="false"><img src="img/${v.img}.webp" alt="" loading="lazy" width="480" height="480"><h3>${esc(v.t)}</h3><small>${esc(v.min)} мин</small><b>${money(v.price)}${v.from ? '-өөс' : ''}</b></button>`).join('')}</div></div></section>`,
    booking: s => `<section id="${s.id}"><div class="wrap">${head(s)}<div class="book"><fieldset><legend>${esc(s.who)}</legend><div class="scroller"><div class="days" id="who"></div></div></fieldset><fieldset><legend>${esc(s.day)}</legend><div class="scroller"><div class="days" id="days"></div></div></fieldset><fieldset><legend>${esc(s.time)}</legend><div class="times" id="times"></div></fieldset></div></div></section>`,
    why: s => `<section id="${s.id}"><div class="wrap">${head(s)}<ul class="bento">${s.items.map(b => `<li class="${b.size || ''}">${b.img ? `<img src="img/${b.img}.webp" alt="" loading="lazy">` : ''}<h3>${esc(b.t)}</h3><p>${esc(b.d)}</p></li>`).join('')}</ul></div></section>`,
    steps: s => `<section id="${s.id}"><div class="wrap">${head(s)}<ol class="steps">${s.items.map(b => `<li><div><h3>${esc(b.t)}</h3><p>${esc(b.d)}</p></div></li>`).join('')}</ol></div></section>`,
    // бичлэг: дарж байж татагдана (сул сүлжээнд хуудас хүндрэхгүй)
    film: s => `<section id="${s.id}"><div class="wrap"><div class="film">${head(s)}<button type="button" class="play" data-src="img/${s.src}.mp4" data-err="${esc(s.err)}" aria-label="${esc(s.play)}: ${esc(s.title)}"><img src="img/${s.src}.webp" alt="" width="360" height="640" loading="lazy"><span class="btn glass">${ic('play')}${esc(s.play)}</span></button></div></div></section>`,
    contact: s => `<section id="${s.id}"><div class="wrap"><div class="end"><div class="meet"><div><h2>${esc(s.title)}</h2><div class="cta">${s.cta.map(b => btn(b)).join('')}</div></div><dl>${s.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></div></div></section>`,
  };
  Object.assign(SEC, C.custom);                                                // сайт өөрийн хэсэг нэмж болно (жишээ: shud/am.js)
  let choose = null;
  document.body.insertAdjacentHTML('afterbegin', `${C.demo ? `<p class="demo">${esc(C.demo)}</p>` : ''}<header class="nav"><div class="glass lit" id="bar"><a class="brand" href="#top">${C.logo || ''}${esc(C.name)}</a>${C.nav.map(([t, h]) => `<a class="l" href="${h}">${esc(t)}</a>`).join('')}${btn(C.navCta)}</div></header>
    <main>${C.sections.map(s => SEC[s.type](s)).join('')}</main><footer class="wrap">${esc(C.footer)}</footer>
    <nav class="dock glass" aria-label="Цэс"><div class="seg" id="dock">${C.dock.map(([t, h, i]) => `<a href="${h}">${ic(i)}${esc(t)}</a>`).join('')}</div></nav>
    ${C.services ? `<div class="sum glass" id="sum" inert><div><b></b><small></small></div><button class="btn tint" type="button">${esc(C.ui.book)}</button></div>` : ''}
    <dialog id="dlg" aria-labelledby="dlgT"><div class="scrim"></div><div class="sheet"><div class="grab"></div><button class="x" type="button" aria-label="Хаах">${ic('x')}</button><div class="body"></div></div></dialog><div class="toast glass" id="toast" role="status"></div>`);

  // ── бичлэг ──
  $$('.film .play').forEach(b => b.addEventListener('click', () => {
    const v = document.createElement('video'); Object.assign(v, { controls: true, playsInline: true, poster: $('img', b).src }); v.setAttribute('aria-label', $('h2', b.closest('.film')).textContent);
    v.addEventListener('error', () => { v.replaceWith(b); b.focus({ preventScroll: true }); toast(b.dataset.err); }); v.src = b.dataset.src; b.replaceWith(v); v.focus({ preventScroll: true }); v.play().catch(() => {});
  }));

  // ── мэдэгдэл, товчны үйлдэл ──
  let toastT; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3600); };
  function act(k, text) {
    if (C.demo) { toast(C.ui.demo[k]); return; }                               // жишээ сайт хэн рүү ч залгахгүй
    if (k === 'call') location.href = 'tel:' + C.phone.replace(/\D/g, '');
    if (k === 'map') open(C.map, '_blank', 'noopener');
    if (k === 'chat') { if (text && navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast(C.ui.copied), () => {}); open(C.messenger, '_blank', 'noopener'); }
  }
  addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a) { e.preventDefault(); act(a.dataset.act, a.dataset.text); } });

  // ── шил дээрх гэрэл хуруу, хулганыг дагана ──
  addEventListener('pointermove', e => { const g = e.target.closest && e.target.closest('.lit'); if (!g) return; const r = g.getBoundingClientRect(); g.style.setProperty('--mx', e.clientX - r.left + 'px'); g.style.setProperty('--my', e.clientY - r.top + 'px'); g.style.setProperty('--lit', 1); if (!g._l) { g._l = 1; g.addEventListener('pointerleave', () => g.style.setProperty('--lit', 0)); } }, { passive: true });
  // Гэрэл хугардаг жинхэнэ линз — зөвхөн Chrome/Edge, хулганатай төхөөрөмжид (утсанд энгийн шил хэвээр, хурдан)
  function lens(el, bezel = 18, power = 46) {
    if (!fine || still || !CSS.supports('backdrop-filter', 'url(#a)') || !/Chrome\//.test(navigator.userAgent) || matchMedia('(prefers-reduced-transparency: reduce)').matches) return;
    const r = el.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height), R = Math.min(h / 2, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0); if (!w || !h) return;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const px = Math.abs(x + .5 - w / 2) - (w / 2 - R), py = Math.abs(y + .5 - h / 2) - (h / 2 - R), qx = Math.max(px, 0), qy = Math.max(py, 0), L = Math.hypot(qx, qy), d = R - L - Math.min(Math.max(px, py), 0), t = clamp(1 - d / bezel) ** 2; let nx = L ? qx / L : px > py ? 1 : 0, ny = L ? qy / L : px > py ? 0 : 1; nx *= Math.sign(x + .5 - w / 2); ny *= Math.sign(y + .5 - h / 2); const i = (y * w + x) * 4; im.data[i] = 128 - nx * t * 127; im.data[i + 1] = 128 - ny * t * 127; im.data[i + 2] = 128; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); const id = 'lens' + (lens.n = (lens.n || 0) + 1);
    let svg = $('#lenses'); if (!svg) { document.body.insertAdjacentHTML('beforeend', '<svg id="lenses" width="0" height="0" style="position:absolute" aria-hidden="true"></svg>'); svg = $('#lenses'); }
    svg.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m"/><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feDisplacementMap in="b" in2="m" scale="${power}" xChannelSelector="R" yChannelSelector="G"/></filter>`);
    el.style.backdropFilter = `url(#${id}) saturate(170%)`;
  }

  // ── гүйдэг заагч ──
  function thumb(seg) {
    const t = document.createElement('i'); t.className = 'thumb'; seg.prepend(t); let first = true; const p = { x: new Spring(0, v => { t.style.transform = `translateX(${v}px)`; }, { response: .36 }), w: new Spring(0, v => { t.style.width = v + 'px'; }, { response: .36 }) }; p.x.unit = p.w.unit = 100;
    return el => { if (!el) { t.style.opacity = 0; return; } t.style.opacity = 1; p.x.set(el.offsetLeft, { now: first }); p.w.set(el.offsetWidth, { now: first }); first = false; };
  }

  // ── цонх (чирж хаана) ──
  const dlg = $('#dlg'), sheet = $('.sheet', dlg), scrim = $('.scrim', dlg), body = $('.body', dlg); let H = 1, back = null;
  const wide = () => innerWidth >= 760, ys = new Spring(1, v => { const y = v * H; sheet.style.transform = wide() ? `translateY(${y * .12}px) scale(${1 - .05 * clamp(v)})` : `translateY(${y}px)`; if (wide()) sheet.style.opacity = 1 - clamp(v); scrim.style.opacity = 1 - clamp(v); });
  function openSheet(html) {
    back = document.activeElement; body.innerHTML = html; sheet.style.opacity = ''; if (!dlg.open) { dlg.showModal(); document.documentElement.style.overflow = 'hidden'; } body.scrollTop = 0; H = sheet.offsetHeight + 40; ys.v = 1; ys.draw(1); ys.set(0, { damping: 1, response: .38, done: null });
  }
  function closeSheet(vel = 0) { if (!dlg.open) return; ys.vel = Math.max(vel, 0); ys.set(1, { damping: 1, response: .3, done: () => { dlg.close(); document.documentElement.style.overflow = ''; if (back) back.focus({ preventScroll: true }); } }); }
  dlg.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); }); scrim.addEventListener('click', () => closeSheet()); $('.x', dlg).addEventListener('click', () => closeSheet());
  let dr = null;
  sheet.addEventListener('pointerdown', e => { if (wide() || e.target.closest('input,button,a')) return; dr = { y: e.clientY, v0: ys.v, on: false, h: [[e.timeStamp, e.clientY]], inBody: !!e.target.closest('.body') }; });
  sheet.addEventListener('pointermove', e => {
    if (!dr) return; const d = e.clientY - dr.y;
    if (!dr.on) { if (Math.abs(d) < 10) return; if (dr.inBody && (body.scrollTop > 0 || d < 0)) { dr = null; return; } dr.on = true; dr.y = e.clientY; dr.v0 = ys.v; ys.stop(); sheet.setPointerCapture(e.pointerId); return; }
    const o = dr.v0 * H + d, y = o < 0 ? -(-o * H * .55) / (H + .55 * -o) : o; ys.v = y / H; ys.draw(ys.v); dr.h.push([e.timeStamp, e.clientY]); if (dr.h.length > 6) dr.h.shift();          // дээшээ чирвэл резин шиг эсэргүүцнэ
  });
  const drop = () => { if (!dr) return; const a = dr; dr = null; if (!a.on) return; const [t0, y0] = a.h[0], [t1, y1] = a.h[a.h.length - 1], v = t1 > t0 ? (y1 - y0) / (t1 - t0) * 1000 : 0, land = ys.v * H + v / 1000 * .99 / (1 - .99); if (land > H * .5) closeSheet(v / H); else { ys.vel = v / H; ys.set(0, { damping: Math.abs(v) > 200 ? .8 : 1, response: .34 }); } };   // хурдаар нь хаана буухыг тооцно
  sheet.addEventListener('pointerup', drop); sheet.addEventListener('pointercancel', drop); body.addEventListener('touchmove', e => { if (dr && dr.on) e.preventDefault(); }, { passive: false });

  // ── каталог ──
  if (C.items) {
    const S = C.sections.find(s => s.type === 'catalog'), st = { fit: 0, cat: 0, q: '' }, grid = $('#grid'), KB = { a: 'а', b: 'б', v: 'в', g: 'г', d: 'д', e: 'э', j: 'ж', z: 'з', i: 'и', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', t: 'т', u: 'у', f: 'ф', h: 'х', c: 'ц', w: 'в', y: 'ы' };
    const norm = s => { s = s.toLowerCase().replace(/ch/g, 'ч').replace(/sh/g, 'ш').replace(/ts/g, 'ц').replace(/ya/g, 'я').replace(/yu/g, 'ю'); s = s.replace(/[a-z]/g, c => KB[c] || c); return s.replace(/ө/g, 'о').replace(/ү/g, 'у').replace(/[эе]/g, 'э').replace(/[ыйи]+/g, 'и'); };
    const hay = C.items.map(p => [p.t, p.cat, ...(p.alt || []), ...p.fits].map(x => norm(x) + ' ' + x.toLowerCase()).join(' '));
    const seg = (id, list, key) => { const el = $(id); el.innerHTML = list.map((t, i) => `<button type="button" data-i="${i}" aria-pressed="${!i}">${esc(t)}</button>`).join(''); const mv = thumb(el), show = () => { $$('button', el).forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === st[key])); mv($(`[data-i="${st[key]}"]`, el)); }; el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st[key] = +b.dataset.i; show(); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: still ? 'auto' : 'smooth' }); draw(true); }); requestAnimationFrame(show); addEventListener('resize', show); return show; };
    const ST = { in: ['', C.ui.in], order: ['o', C.ui.order], out: ['x', C.ui.out] }, stat = s => `<span class="st ${ST[s][0]}">${esc(ST[s][1])}</span>`;
    function draw(anim) {
      const words = norm(st.q).split(/\s+/).filter(Boolean), hit = C.items.map((p, i) => i).filter(i => { const p = C.items[i]; return (!st.fit || p.fits.includes(C.fits[st.fit]) || p.fits.includes('*')) && (!st.cat || p.cat === C.cats[st.cat]) && words.every(w => hay[i].includes(w)); });
      const put = () => { grid.innerHTML = hit.map(i => { const p = C.items[i]; return `<li style="view-transition-name:p${i}"><button class="item" type="button" data-i="${i}"><img src="img/${p.img}.webp" alt="" loading="lazy" width="520" height="464"><b>${esc(p.t)}</b><span class="pr">${money(p.price)}</span>${stat(p.stock)}</button></li>`; }).join('') || `<li class="none"><h3>${esc(S.none)}</h3><p class="lead">${esc(S.noneText)}</p>${btn({ t: C.ui.chat, act: 'chat', icon: 'chat', tint: 1 })}</li>`; };
      if (anim && !still && document.startViewTransition) document.startViewTransition(put); else put();
    }
    const showFit = seg('#fit', C.fits, 'fit'), showCat = seg('#cat', C.cats, 'cat'); let qt; $('#q').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => { st.q = e.target.value; draw(false); }, 120); });
    grid.addEventListener('click', e => { const b = e.target.closest('.item'); if (!b) return; const p = C.items[b.dataset.i], car = st.fit ? C.fits[st.fit] : '', text = C.ui.msg.replace('{t}', p.t).replace('{car}', car ? ` (${car})` : ''); openSheet(`<img src="img/${p.img}.webp" alt=""><h2 id="dlgT">${esc(p.t)}</h2><div><p class="big">${money(p.price)}</p>${stat(p.stock)}</div><dl class="specs">${p.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}<div><dt>${esc(S.fitLabel)}</dt><dd>${esc(p.fits.includes('*') ? S.anyFit : p.fits.join(', '))}</dd></div></dl><div class="acts"><button class="btn glass lit" type="button" data-act="chat" data-text="${esc(text)}">${ic('chat')}${esc(C.ui.chat)}</button><button class="btn tint" type="button" data-act="call">${ic('call')}${esc(C.ui.call)}</button></div>`); });
    $$('.tagp').forEach(b => b.addEventListener('click', () => { $('#q').value = st.q = b.dataset.find; st.fit = st.cat = 0; showFit(); showCat(); draw(false); $('#' + S.id).scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); })); draw(false);
  }

  // ── задардаг угсралт ── хэсэг бүр тэнхлэгийн дагуу шулуун явна (ортограф зураг тул яг таарна)
  const ex = $('.explode');
  if (ex) {
    const S = C.sections.find(s => s.type === 'explode'), stage = $('.stage', ex), pin = $('.pin', ex), txt = $('.txt', ex), txt2 = $('.txt2', ex), hint = $('.scrollhint', ex), im = Object.fromEntries($$('img', stage).map(i => [i.dataset.k, i])), tags = $$('.tagp', ex), sh = $('.shadow', ex), P = Object.fromEntries(S.parts.map(p => [p.k, p])); let ready = false;
    const load = () => Promise.all(S.parts.map(p => { im[p.k].src = im[p.k].dataset.src; return im[p.k].decode().catch(() => {}); })).then(() => { ready = true; place(sp.v); });
    if (!still) addEventListener('load', () => (window.requestIdleCallback || setTimeout)(load));
    let W, box, pb; const size = () => { stage.style.transform = ''; W = stage.offsetWidth; box = stage.getBoundingClientRect(); pb = pin.getBoundingClientRect(); };
    function place(p) {
      const q = ready ? p : 0, e = clamp((q - .06) / .74), k = e * e * (3 - 2 * e), big = innerWidth >= 900, sc = mix(1, big ? .9 : .76, k), cx = box.left - pb.left + W / 2, cy = box.top - pb.top + W / 2, gx = mix(cx, pb.width * (big ? .52 : .5), k), gy = mix(cy, pb.height * (big ? .46 : .56), k);
      stage.style.transform = `translate(${gx - cx}px,${gy - cy}px) scale(${sc})`; const f = clamp((q - .05) / .05); im.all.style.opacity = 1 - f; sh.style.opacity = 1 - k * .85;
      for (const s of S.parts) { im[s.k].style.opacity = f; im[s.k].style.transform = `translate(${s.z * S.axis[0] * W * k}px,${s.z * S.axis[1] * W * k}px)`; }
      txt.style.opacity = hint.style.opacity = 1 - clamp((q - .08) / .16); txt.style.transform = `translateY(${-60 * clamp((q - .06) / .3)}px)`; txt.style.pointerEvents = q > .2 ? 'none' : ''; txt.inert = q > .24; const o2 = clamp((q - .5) / .16); txt2.style.opacity = o2; txt2.style.transform = `translateY(${24 * (1 - o2)}px)`;
      tags.forEach((t, i) => { const s = P[t.dataset.k], o = clamp((q - .6 - i * .03) / .1), x = gx + (s.z * S.axis[0] * k + (s.lx || 0)) * W * sc, y = gy + (s.z * S.axis[1] * k + s.ly) * W * sc; t.style.opacity = o; t.style.visibility = o > .02 ? '' : 'hidden'; const hw = t.offsetWidth / 2; t.style.transform = `translate(${clamp(x - hw, 12, pb.width - hw * 2 - 12)}px,${y - 20}px) scale(${.86 + .14 * o})`; });
    }
    const sp = new Spring(0, place, { response: .28 }), scroll = () => { const r = ex.getBoundingClientRect(); if (r.bottom < 0) return; sp.set(clamp(-r.top / (r.height - innerHeight || 1))); };
    size(); place(0); if (!still) { addEventListener('scroll', scroll, { passive: true }); scroll(); } addEventListener('resize', () => { size(); place(sp.v); });
  }
  const ph = $('.photo picture img'); if (ph && !still) { const s = new Spring(0, v => { ph.style.transform = `translateY(${v * 9}%) scale(${1.04 + v * .06})`; }, { response: .3 }), f = () => { const r = $('.photo').getBoundingClientRect(); if (r.bottom > 0) s.set(clamp(-r.top / r.height)); }; addEventListener('scroll', f, { passive: true }); s.draw(0); f(); }

  // ── цаг захиалга ──
  if (C.services) {
    const B = { s: -1, w: 0, d: -1, t: '', note: null }, WD = ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя'], now = new Date(), days = []; for (let i = 0; days.length < 12; i++) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i); if (!C.closed.includes(d.getDay())) days.push(d); }
    const times = []; for (let m = C.open[0] * 60; m < C.open[1] * 60; m += 60) times.push(`${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
    const busy = (d, t, w) => { const k = days[d].getDate() * 31 + parseInt(t) * 17 + w * 7; if (days[d].toDateString() === now.toDateString() && parseInt(t) <= now.getHours()) return true; return (k * 2654435761 >>> 0) % 100 < 36; };      // жишээ завгүй цагууд; бодит сайтад сангаас уншина
    const dayT = d => `${days[d].getMonth() + 1}-р сарын ${days[d].getDate()}`, sum = $('#sum'), ss = new Spring(1, v => { sum.style.transform = `translate(-50%, ${v * 160}%)`; }, { response: .42 });
    const paint = () => {
      $$('#svc button').forEach((b, i) => b.setAttribute('aria-pressed', i === B.s)); $('#who').innerHTML = C.people.map((p, i) => `<button type="button" class="pick" data-w="${i}" aria-pressed="${i === B.w}"><span class="av">${esc(p[0])}</span>${esc(p)}</button>`).join('');
      $('#days').innerHTML = days.map((d, i) => `<button type="button" class="pick day" data-d="${i}" aria-pressed="${i === B.d}" aria-label="${dayT(i)}"><small>${WD[d.getDay()]}</small><b>${d.getDate()}</b></button>`).join('');
      const d = Math.max(0, B.d); $('#times').innerHTML = times.map(t => `<button type="button" class="pick" data-t="${t}" ${busy(d, t, B.w) ? 'disabled' : ''} aria-pressed="${t === B.t}">${t}</button>`).join('');
      const v = C.services[B.s], ok = v && B.d >= 0 && B.t; sum.inert = !(v || B.t); $('b', sum).textContent = v ? v.t : C.ui.pickSvc; $('small', sum).textContent = ok ? `${dayT(B.d)}, ${B.t}, ${money(v.price)}` : B.d >= 0 && B.t ? `${dayT(B.d)}, ${B.t}` : C.ui.pickTime; ss.set(v || B.t ? 0 : 1); $('.dock').style.visibility = v || B.t ? 'hidden' : ''; $('button', sum).textContent = ok ? C.ui.book : C.ui.next;
    };
    const go = id => $(id).scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
    $('#svc').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; B.s = B.s === +b.dataset.i ? -1 : +b.dataset.i; paint(); });
    $('.book').addEventListener('click', e => { const b = e.target.closest('.pick'); if (!b) return; const y = $$('.book .scroller').map(s => s.scrollLeft); if (b.dataset.w) { B.w = +b.dataset.w; B.t = ''; } if (b.dataset.d) { B.d = +b.dataset.d; B.t = ''; } if (b.dataset.t) { B.t = b.dataset.t; if (B.d < 0) B.d = 0; } const k = Object.entries(b.dataset)[0]; paint(); $$('.book .scroller').forEach((s, i) => { s.scrollLeft = y[i]; }); const n = $(`.book [data-${k[0]}="${k[1]}"]`); if (n) n.focus({ preventScroll: true }); });
    const near = []; for (let d = 0; d < days.length && near.length < 4; d++) for (const t of times) if (near.length < 4 && !busy(d, t, 0)) near.push([d, t]); $('#soon').innerHTML = near.map(([d, t]) => `<button class="chip" type="button" data-d="${d}" data-t="${t}">${d === 0 && days[0].toDateString() === now.toDateString() ? 'Өнөөдөр' : WD[days[d].getDay()] + ' ' + days[d].getDate()}, ${t}</button>`).join('');
    $('#soon').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Object.assign(B, { w: 0, d: +b.dataset.d, t: b.dataset.t }); paint(); go('#' + C.sections.find(s => s.type === 'services').id); });
    $('button', sum).addEventListener('click', () => { const v = C.services[B.s]; if (!v) return go('#' + C.sections.find(s => s.type === 'services').id); if (!B.t) return go('#' + C.sections.find(s => s.type === 'booking').id);
      openSheet(`<h2 id="dlgT">${esc(C.ui.confirm)}</h2><dl class="specs"><div><dt>Үйлчилгээ</dt><dd>${esc(v.t)}</dd></div>${B.note ? `<div><dt>${esc(B.note.label)}</dt><dd>${esc(B.note.value)}</dd></div>` : ''}<div><dt>${esc(C.ui.who || 'Мастер')}</dt><dd>${esc(C.people[B.w])}</dd></div><div><dt>Цаг</dt><dd>${dayT(B.d)}, ${B.t}</dd></div><div><dt>Үнэ</dt><dd>${money(v.price)}${v.from ? '-өөс' : ''}</dd></div></dl><form class="body" style="padding:0;overflow:visible"><label class="field">Нэр<input name="n" autocomplete="name" required></label><label class="field">Утас<input name="p" inputmode="tel" autocomplete="tel" required pattern="[0-9 ]{8,}"></label><button class="btn tint" type="submit">${esc(C.ui.book)}</button></form>`); });
    body.addEventListener('submit', e => { e.preventDefault(); if (!C.demo && C.onBook) C.onBook({ ...B, name: e.target.n.value, phone: e.target.p.value }); body.innerHTML = `<svg class="okm" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="24" cy="24" r="20" pathLength="1"/><path d="M15 25l6 6 12-13" pathLength="1"/></svg><h2 id="dlgT" style="text-align:center">${esc(C.ui.done)}</h2><p class="lead" style="text-align:center">${esc(C.demo ? C.ui.doneDemo : C.ui.doneText)}</p><button class="btn glass lit" type="button" data-close>Хаах</button>`; Object.assign(B, { s: -1, d: -1, t: '', note: null }); paint(); dispatchEvent(new Event('booked')); });
    choose = (i, note, stay) => { B.s = i; B.note = note || null; paint(); if (!stay) go('#' + C.sections.find(s => s.type === 'booking').id); };
    body.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); }); paint();
  }

  if (C.ready) C.ready({ $, $$, Spring, esc, money, clamp, still, act, choose });

  // ── доод цэс: аль хэсэгт байгааг дагана ──
  const dk = $('#dock'), mv = thumb(dk), links = $$('a', dk), secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean); let cur = -1;
  const spy = () => { let k = 0; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .45) k = i; }); if (k === cur) return; cur = k; links.forEach((a, i) => a.setAttribute('aria-current', i === k)); mv(links[k]); }; addEventListener('scroll', spy, { passive: true }); requestAnimationFrame(spy); addEventListener('resize', () => { cur = -1; spy(); });
  requestAnimationFrame(() => { lens($('#bar'), 16, 40); $$('.explode .cta .glass, .photo .cta .glass').forEach(b => lens(b, 14, 34)); const s = $('.soon'); if (s) lens(s, 22, 60); });
})();
