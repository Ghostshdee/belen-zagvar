// Амны зураг: шүдээ дарж, хуруугаа хажуу тийш гулсуулж, эсвэл сумаар сонгоно. Үг, зовуурийн жагсаалт CONFIG.mouth-д.
// T[0] дээд, T[1] доод эгнээний баруун тал (1–8): төв x, y, хүрээний цэгүүд. Зүүн талыг толиор гаргана (x → 1100 − x).
// Цэгүүд .design/render.cjs-ийн outlines.json-оос: 3D загвараа өөрчилбөл дахин гаргана.
(() => {
  const T = [[[614, 103, '557,85 560,67 576,60 614,68 631,72 668,86 678,99 673,115 642,160 620,174 602,175 581,168 568,157 557,93'], [713, 157, '660,180 675,131 683,116 701,113 726,129 757,156 763,172 752,185 717,208 701,215 679,211 662,192'], [788, 232, '725,241 752,193 763,181 780,178 794,186 807,197 819,208 828,223 835,238 838,256 829,270 775,289 757,291 737,281 727,265'], [836, 328, '769,337 774,318 783,304 795,293 809,284 826,276 843,272 861,273 878,281 888,293 897,312 897,330 889,347 877,361 862,371 844,380 826,385 805,384 790,377 779,365 771,350'], [876, 418, '809,424 814,406 824,392 837,382 859,372 876,366 894,365 911,369 925,378 934,392 939,415 934,433 924,446 909,457 894,464 878,469 862,472 844,470 829,463 817,451 810,430'], [912, 534, '831,522 834,501 844,486 857,476 872,469 889,464 906,459 924,456 941,457 958,462 974,475 984,491 990,513 995,535 995,553 989,572 979,585 965,594 950,600 930,606 910,610 892,612 874,609 860,601 849,588 841,572 835,550 832,533'], [940, 671, '859,665 860,647 869,629 881,618 899,610 919,605 936,603 960,602 977,604 995,611 1007,623 1016,644 1019,662 1020,682 1017,702 1008,716 995,726 977,734 960,738 936,741 914,742 897,739 882,731 871,719 862,695 860,676'], [950, 800, '877,790 882,767 893,753 910,743 927,739 945,738 962,738 979,739 996,744 1010,754 1019,769 1022,793 1023,810 1020,828 1012,843 999,853 980,860 959,862 942,863 924,862 906,858 892,848 882,833 878,810']], [[590, 884, '553,889 557,848 568,828 586,824 602,833 624,872 630,889 624,905 601,913 569,917 556,908'], [668, 854, '620,826 625,809 640,796 663,798 699,829 711,843 712,860 691,877 658,894 642,892 633,878 620,829'], [739, 792, '682,770 689,748 707,737 728,737 771,754 784,764 788,781 781,796 773,811 758,826 743,836 725,842 711,834 687,791'], [791, 704, '733,700 737,683 745,668 759,655 775,649 792,650 812,657 826,666 840,681 846,697 846,714 836,735 824,749 806,757 789,757 772,751 758,743 744,731 735,716'], [837, 613, '774,611 779,589 787,574 800,563 819,557 839,559 862,567 879,577 889,590 896,608 894,629 886,646 875,659 859,666 842,668 824,664 807,657 792,647 781,635 775,620'], [879, 489, '800,510 801,493 806,474 810,458 818,437 827,423 843,410 863,404 885,406 903,410 921,416 937,424 948,436 957,453 959,472 956,496 951,515 945,532 936,549 925,561 906,571 888,573 871,570 848,564 832,558 816,548 805,533 800,513'], [909, 336, '835,347 837,326 840,307 846,289 855,273 872,261 888,257 906,257 926,260 943,263 959,270 972,280 980,294 984,312 984,332 981,355 977,374 968,392 957,404 941,411 923,413 906,412 884,409 868,405 853,396 841,380 836,361'], [922, 190, '853,203 853,178 857,156 865,137 881,124 901,119 928,119 944,120 960,124 974,134 984,149 989,171 990,188 988,212 985,228 975,244 962,254 946,260 925,261 907,260 888,257 871,248 859,232 854,212']]];
  const C = window.CONFIG, M = C.mouth, DY = [-50, 803], W = 1100, H = 1740, teeth = [];
  // дараалал: дээд зүүн агт араанаас баруун тийш, доод баруунаас зүүн тийш — амыг тойрно
  const add = (jaw, n, side) => { const [x, y, o] = T[jaw][n - 1], fx = v => side ? v : W - v; teeth.push({ x: fx(x), y: y + DY[jaw], no: `${jaw ? (side ? 4 : 3) : (side ? 1 : 2)}${n}`, text: `${side ? M.right : M.left} ${jaw ? M.lower : M.upper}`, name: M.names[n - 1], d: 'M' + o.split(' ').map(p => p.split(',').map(Number)).map(([a, b]) => `${fx(a)} ${b + DY[jaw]}`).join('L') + 'Z' }); };
  for (let n = 8; n; n--) add(0, n, 0); for (let n = 1; n < 9; n++) add(0, n, 1); for (let n = 8; n; n--) add(1, n, 1); for (let n = 1; n < 9; n++) add(1, n, 0);

  C.custom = { mouth: s => `<section id="${s.id}"><div class="wrap"><div class="head"><h2>${s.title}</h2><p class="lead">${s.lead}</p></div><div class="mouth">
    <div class="map" id="map" role="slider" tabindex="0" aria-label="${s.title}" aria-valuemin="1" aria-valuemax="32" aria-valuenow="1" aria-valuetext="${M.empty}"><img class="up" src="img/upper.webp" alt="" width="880" height="800"><img class="lo" src="img/lower.webp" alt="" width="880" height="800"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="hov"/><path class="sel"/></svg><i class="side l" aria-hidden="true">${M.left}</i><i class="side r" aria-hidden="true">${M.right}</i><output>${M.empty}</output></div>
    <div><h3>${M.ask}</h3><div class="chips" id="issue">${M.issues.map((v, i) => `<button type="button" class="pick" data-i="${i}" aria-pressed="false">${v.t}</button>`).join('')}</div><div id="adv" aria-live="polite"></div></div></div></div></section>` };

  C.ready = ({ $, $$, Spring, esc, money, clamp, still, act, choose }) => {
    const map = $('#map'), hov = $('.hov', map), sel = $('.sel', map), out = $('output', map), adv = $('#adv'); let cur = -1, iss = -1, pre = -1, any = false;
    const pop = new Spring(0, v => { sel.style.opacity = clamp(v) * .82; sel.style.transform = `scale(${.72 + .28 * v})`; }, { damping: .55, response: .34 });
    const near = e => { const r = map.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; let b = -1, d = 150; teeth.forEach((t, i) => { const q = Math.hypot(t.x - x, t.y - y); if (q < d) { d = q; b = i; } }); return b; };
    const say = i => { const t = teeth[i]; out.innerHTML = t ? `${esc(t.text)}<b>${t.no}</b><span>${esc(t.name)}</span>` : esc(M.empty); };
    const peek = i => { if (i === pre) return; pre = i; hov.style.opacity = i < 0 || i === cur ? 0 : .5; if (i >= 0) hov.setAttribute('d', teeth[i].d); say(i < 0 ? cur : i); };
    const full = () => { const t = teeth[cur]; return t ? `${t.no}, ${t.text.toLowerCase()} ${t.name}` : ''; };
    function show() {
      const v = M.issues[iss]; $$('#issue button').forEach((b, i) => b.setAttribute('aria-pressed', i === iss)); if (!v) { adv.innerHTML = ''; return; }
      const s = C.services[v.svc], wait = v.tooth && cur < 0 && !any;
      adv.innerHTML = `<div class="adv"><img src="img/${s.img}.webp" alt="" width="480" height="480"><h3>${esc(s.t)}</h3><span class="pr">${s.min} мин, ${money(s.price)}${s.from ? '-өөс' : ''}</span><p class="d">${esc(wait ? M.need : v.d)}</p><div class="cta">${wait ? `<button class="btn tint" type="button" data-point>${esc(M.point)}</button><button class="btn glass" type="button" data-any>${esc(M.any)}</button>` : `<button class="btn tint" type="button" data-go>${esc(M.pick)}</button>`}${v.urgent ? `<button class="btn glass" type="button" data-act="call">${esc(M.call)}</button>` : ''}</div></div>`;
      if (wait) choose(-1, null, true); else note(true);                         // шүдээ заах (эсвэл «мэдэхгүй» гэх) хүртэл захиалгад орохгүй
    }
    const note = stay => { const v = M.issues[iss]; if (v) choose(v.svc, { label: M.label, value: [v.tooth ? full() || M.unknown : '', v.t].filter(Boolean).join('. ') }, stay); };
    function pick(i) { if (i < 0) return; cur = i; pre = -1; any = false; hov.style.opacity = 0; sel.setAttribute('d', teeth[i].d); pop.v = 0; pop.set(1); say(i); map.setAttribute('aria-valuenow', i + 1); map.setAttribute('aria-valuetext', full()); show(); }

    // хуруу: дарж тавихад сонгоно, хажуу тийш гулсуулахад дагана; дээш доош гүйлгэвэл хуудас гүйнэ (pointercancel)
    let down = false;
    map.addEventListener('pointerdown', e => { down = true; peek(near(e)); });
    map.addEventListener('pointermove', e => { if (down || e.pointerType === 'mouse') peek(near(e)); });
    map.addEventListener('pointerup', e => { if (down) pick(near(e)); down = false; if (e.pointerType !== 'mouse') peek(-1); });
    for (const k of ['pointercancel', 'pointerleave']) map.addEventListener(k, () => { down = false; peek(-1); });
    map.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!k) return; e.preventDefault(); pick(cur < 0 ? 0 : (cur + k + 32) % 32); });
    $('#issue').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; iss = iss === +b.dataset.i ? -1 : +b.dataset.i; show(); if (iss < 0) choose(-1, null, true); });
    adv.addEventListener('click', e => {
      if (e.target.closest('[data-go]')) note(false);
      if (e.target.closest('[data-any]')) { any = true; show(); $('[data-go]', adv).focus({ preventScroll: true }); }
      if (e.target.closest('[data-point]')) { map.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); map.focus({ preventScroll: true }); }
    });
    // захиалга дуусахад, эсвэл үйлчилгээгээ жагсаалтаас өөрөө сонгоход өмнөх шүд, зовуурь үлдэхгүй
    const reset = () => { cur = iss = -1; any = false; pop.set(0); say(-1); show(); map.setAttribute('aria-valuetext', M.empty); };
    addEventListener('booked', reset); addEventListener('svc', reset);
  };
})();
