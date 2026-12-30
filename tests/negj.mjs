// Хөтөчгүй шалгалт: node tests/negj.mjs — дугаар, нэр, цаг багтах эсэх, захиалга батлах
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const Z = createRequire(import.meta.url)('../zagvar.js'); let n = 0; const T = (v, w, m) => { assert.deepEqual(v, w, m); n++; };

for (const v of ['99112233', '9911 2233', '9911-2233', '9911.2233', '+97699112233', '+976 9911-2233', '976 99112233', '(00976) 9911 2233']) T(Z.phone(v), '99112233', v);
T(Z.phone('97612345'), '97612345', '976-аар эхэлсэн дотоодын дугаар');
for (const v of ['', null, '9911223', '991122334', '+97699112', '+97799112233', '99a12233', '        ']) T(Z.phone(v), '', String(v));

T(Z.ner('  Инээмсэглэл   шүдний эмнэлэг '), 'Инээмсэглэл шүдний эмнэлэг');
for (const v of ['Өгөөмөр', 'Dr. Bat & Co', 'Ө-Ү «Гоо» №2', 'А1']) T(Z.ner(v), v);
for (const v of ['', ' ', 'А', '<b>x</b>', '"onload=1', 'x`y', 'нэр\\u0000', '😀 нэр', '%D0%98', 'а'.repeat(37), '-нэр', 'https://a.b/c']) T(Z.ner(v), '', v);

T(Z.url('/shud/', 'Инээмсэглэл шүд'), '/shud/?ner=Инээмсэглэл_шүд'); for (const v of ['Инээмсэглэл шүд', 'А & Б +1', '«Гоо» №2', "O'Neil, 2"]) T(Z.ner(new URLSearchParams(new URL(Z.url('http://x/', v)).search).get('ner')), v, 'холбоосоор буцаж ирэхэд ижил');

T([Z.dur(45), Z.dur(60), Z.dur(90), Z.dur(180)], ['45 минут', '1 цаг', '1 цаг 30 минут', '3 цаг']); T([Z.hm(540), Z.hm(1110)], ['09:00', '18:30']); T(Z.iso(new Date(2027, 0, 2, 23, 59)), '2027-01-02');

const F = o => Z.fits({ start: 600, minutes: 60, open: 540, close: 1080, now: -1, taken: () => false, ...o });
T(F({}), true); T(F({ start: 1020, minutes: 60 }), true, 'хаахад яг дуусна'); T(F({ start: 1020, minutes: 90 }), false, 'хаахаас 30 минут хэтэрнэ'); T(F({ start: 1140, minutes: 180, close: 1200 }), false, '3 цагийн багц хаахаас 1 цагийн өмнө');
T(F({ start: 480 }), false, 'нээхээс өмнө'); T(F({ now: 600 }), false, 'яг одоо'); T(F({ now: 599 }), true); T(F({ now: 1440 }), false, 'өнгөрсөн өдөр');
T(F({ minutes: 90, taken: m => m === 660 }), false, 'дараагийн цаг завгүй'); T(F({ minutes: 60, taken: m => m === 660 }), true); T(F({ minutes: 150, taken: m => m === 720 }), false); T(F({ taken: m => m === 600 }), false);

T(await Z.send(async () => true, {}), true); T(await Z.send(() => ({ ok: true }), {}), true);
for (const f of [() => false, async () => ({ ok: false }), () => undefined, () => 'ok', () => { throw Error('x'); }, () => Promise.reject(Error('x')), undefined]) T(await Z.send(f, {}), false, String(f));
T(await Z.send(() => new Promise(() => {}), {}, 20), 'late', 'хариу ирэхгүй бол гацахгүй');
let got; await Z.send(r => { got = r; return true; }, { a: 1 }); T(got, { a: 1 });
console.log(`negj: ${n} шалгалт тэнцэв`);
