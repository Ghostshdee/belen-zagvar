// delguur/supabase/delguur.sql-ийг PGlite (жинхэнэ PostgreSQL, WASM) дээр Supabase-ийг дуурайсан орчинд шалгана.
// node tests/delguur-sql.mjs — PGlite суулгаагүй бол: PGLITE_MODULE=<…/@electric-sql/pglite/dist/index.js> (npm i @electric-sql/pglite)
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const at = process.env.PGLITE_MODULE, { PGlite } = await import(at ? pathToFileURL(at).href : '@electric-sql/pglite').catch(() => { console.error('PGlite олдсонгүй — PGLITE_MODULE-д замыг нь өгнө үү.'); process.exit(2); });

const sql = fs.readFileSync(path.resolve(import.meta.dirname, '../delguur/supabase/delguur.sql'), 'utf8');
const db = new PGlite();
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗', msg); } };
const one = async (q, p) => (await db.query(q, p)).rows;
async function expectErr(q, re, msg) {
  try { await db.exec(q); ok(false, msg + ' (алдаа гарах ёстой байсан)'); }
  catch (e) { ok(re.test(e.message), msg + ' → ' + e.message.split('\n')[0]); }
}
async function denied(q, msg) {
  try { const r = await db.query(q); ok(r.affectedRows === 0, msg + ' (0 мөр)'); }
  catch (e) { ok(/permission denied|row-level security/.test(e.message), msg + ' → ' + e.message.split('\n')[0]); }
}
// Supabase-ийн орчин: эрхүүд, auth.jwt(), storage хүснэгтүүд, public-ийн анхдагч эрх (бүх шинэ хүснэгтэд ALL)
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  create schema auth; grant usage on schema auth to anon, authenticated;
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claim', true), ''), nullif(current_setting('request.jwt.claims', true), ''))::jsonb $$;
  grant execute on function auth.jwt() to anon, authenticated;
  create function auth.uid() returns uuid language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;
  grant execute on function auth.uid() to anon, authenticated;
  create table auth.users (id uuid primary key, email text unique, email_confirmed_at timestamptz);
  insert into auth.users values ('11111111-1111-1111-1111-111111111111', 'Owner@Jishee.MN', now()),
                                ('22222222-2222-2222-2222-222222222222', 'stranger@example.com', now());
  create schema storage; grant usage on schema storage to anon, authenticated;
  create table storage.buckets (id text primary key, name text not null, owner uuid, public boolean default false,
    file_size_limit bigint, allowed_mime_types text[], created_at timestamptz default now(), updated_at timestamptz default now());
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id),
    name text, owner uuid, metadata jsonb, created_at timestamptz default now(), updated_at timestamptz default now());
  alter table storage.objects enable row level security; alter table storage.buckets enable row level security;
  grant all on storage.objects, storage.buckets to anon, authenticated;
`);

await db.exec(sql); ok(true, 'эхний удаа алдаагүй');
await db.exec(sql); ok(true, 'хоёр дахь удаа алдаагүй');
ok((await one('select count(*)::int n from public.dg_products'))[0].n === 0, 'шинэ сан хоосон: жишээ бараа жинхэнэ дэлгүүрт орохгүй');
await db.exec(`insert into public.dg_brands (name) values ('Нэг'), ('Хоёр');
  insert into public.dg_products (brand, name, category, specs, details) select 'Нэг', 'Бараа ' || g, 'Ангилал', array['а', 'б', 'в'], '[["Жин","1 кг"]]' from generate_series(1, 6) g; update public.dg_settings set phone = '99112233'`);
ok((await one('select count(*)::int n from public.dg_settings'))[0].n === 1, 'тохиргоо 1 мөр');
const b = (await one("select public, file_size_limit, allowed_mime_types from storage.buckets where id='dg-images'"))[0];
ok(b && b.public === true && Number(b.file_size_limit) === 1048576, 'dg-images сан нийтэд, 1 МБ');
const adminSql = sql.split('\n').filter(l => /^-- (insert into public\.dg_admins|select id, email from auth\.users|on conflict \(user_id\))/.test(l)).map(l => l.slice(3)).join('\n').replace('таны-имэйл@gmail.com', 'owner@jishee.mn');
ok(adminSql.split('\n').length === 3, 'админ нэмэх 3 мөр файлд байна');
let r1 = await one(adminSql), r2 = await one(adminSql);
ok(r1.length === 1 && r1[0].email === 'Owner@Jishee.MN' && r2.length === 1, 'админ мөр: имэйл (том/жижиг үсэг ялгахгүй) буцааж харуулна, 2 дахь удаа ч');
ok((await one('select count(*)::int n from public.dg_admins'))[0].n === 1, 'dg_admins-д 1 мөр (давхардаагүй)');
ok((await one("select has_sequence_privilege('authenticated', pg_get_serial_sequence('public.dg_products', 'id'), 'USAGE') u"))[0].u === false, 'дарааллын илүүдэл эрх хураагдсан');
await db.exec("update public.dg_products set visible = false where name = 'Бараа 5'");

const OWNER = '11111111-1111-1111-1111-111111111111', STRANGER = '22222222-2222-2222-2222-222222222222';
const as = async (role, sub, email) => {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify(sub ? { role, sub, email } : { role })]);
  await db.exec('set role ' + role);
};

await as('anon');
ok((await one('select count(*)::int n from public.dg_products'))[0].n === 5, 'харагдах 5 бараа (нуусан нь далд)');
ok((await one('select count(*)::int n from public.dg_brands'))[0].n === 2, 'брэнд уншина');
ok((await one('select phone from public.dg_settings'))[0].phone === '99112233', 'дэлгүүрийн мэдээлэл уншина');
ok(JSON.stringify((await one('select texts from public.dg_settings'))[0].texts) === '{}', 'бичвэр (texts) уншина — анхандаа хоосон');
await denied("update public.dg_settings set texts = '{}'", 'зочин бичвэр засаж чадахгүй');
ok((await one('select public.dg_is_admin() a'))[0].a === false, 'dg_is_admin() = false');
await expectErr("insert into public.dg_products (name) values ('x')", /row-level security|permission denied/, 'бараа нэмж чадахгүй');
await denied("update public.dg_products set price = '1'", 'бараа засаж чадахгүй (0 мөр)');
await denied('delete from public.dg_products', 'бараа устгаж чадахгүй (0 мөр)');
await denied("update public.dg_settings set theme = 'odor'", 'өнгө сольж чадахгүй');
await expectErr('select * from public.dg_admins', /permission denied/, 'админ имэйлүүдийг харахгүй');
await expectErr("insert into storage.objects (bucket_id, name) values ('dg-images', 'products/x.webp')", /row-level security/, 'зураг оруулж чадахгүй');
await expectErr('truncate public.dg_products', /permission denied/, 'хүснэгт хоослож (truncate) чадахгүй');

await as('authenticated', STRANGER, 'stranger@example.com');
ok((await one('select public.dg_is_admin() a'))[0].a === false, 'dg_is_admin() = false');
ok((await one('select count(*)::int n from public.dg_products'))[0].n === 5, 'нуусан барааг харахгүй');
await expectErr("insert into public.dg_products (name) values ('x')", /row-level security/, 'бараа нэмж чадахгүй');
await denied("update public.dg_products set price = '1'", 'засаж чадахгүй');
await denied('delete from public.dg_brands', 'брэнд устгаж чадахгүй');
await expectErr("insert into storage.objects (bucket_id, name) values ('dg-images', 'products/x.webp')", /row-level security/, 'зураг оруулж чадахгүй');
await expectErr("insert into public.dg_admins (email) values ('stranger@example.com')", /permission denied/, 'өөрийгөө админ болгож чадахгүй');
await expectErr('truncate public.dg_brands', /permission denied/, 'хүснэгт хоослож (truncate) чадахгүй');
await expectErr('select public.dg_touch()', /permission denied|trigger functions/, 'dg_touch()-ийг шууд дуудаж чадахгүй');
await as('authenticated', STRANGER, 'owner@jishee.mn');
ok((await one('select public.dg_is_admin() a'))[0].a === false, 'токены имэйл эзнийх байсан ч өөр ID → админ биш');
await db.exec('reset role');
await db.exec("insert into storage.buckets (id, name) values ('other', 'other'); create policy broad_insert on storage.objects for insert to authenticated with check (true)");
await as('authenticated', STRANGER, 'stranger@example.com');
await expectErr("insert into storage.objects (bucket_id, name) values ('dg-images', 'products/y.webp')", /row-level security/, 'өргөн бодлого нэмэгдсэн ч dg-images-д оруулж чадахгүй (guard)');
ok((await db.query("insert into storage.objects (bucket_id, name) values ('other', 'a.txt')")).affectedRows === 1, 'guard бусад санд нөлөөгүй'); // RETURNING-гүй: тэр санд унших бодлого алга
await db.exec('reset role'); await db.exec('drop policy broad_insert on storage.objects');

await as('authenticated', OWNER, 'Owner@Jishee.MN');
ok((await one('select public.dg_is_admin() a'))[0].a === true, 'dg_is_admin() = true');
ok((await one('select count(*)::int n from public.dg_products'))[0].n === 6, 'нуусан барааг ч харна (6)');
const ins = await one("insert into public.dg_products (brand, name, category, specs, stock) values ('Нэг', 'Шинэ бараа', 'Ангилал', array['а'], '2') returning id, sort, visible");
ok(ins.length === 1 && ins[0].visible === true, 'бараа нэмнэ (id ' + ins[0].id + ')');
const t0 = (await one('select updated_at from public.dg_products where id = $1', [ins[0].id]))[0].updated_at;
await new Promise(r => setTimeout(r, 20));
ok((await db.query("update public.dg_products set stock = '3' where id = $1", [ins[0].id])).affectedRows === 1, 'үлдэгдэл засна');
const t1 = (await one('select updated_at from public.dg_products where id = $1', [ins[0].id]))[0].updated_at;
ok(t1 > t0, 'updated_at автоматаар шинэчлэгдэнэ');
ok((await db.query('delete from public.dg_products where id = $1', [ins[0].id])).affectedRows === 1, 'бараа устгана');
ok((await one("insert into public.dg_brands (name, note, warranty) values ('Гурав', 'Шинэ', '2 жил') returning id")).length === 1, 'брэнд нэмнэ');
ok((await db.query("update public.dg_settings set theme = 'odor', messenger = 'https://m.me/x', address = 'Улаанбаатар' where id = 1")).affectedRows === 1, 'өнгө, хаяг засна');
ok((await db.query(`update public.dg_settings set texts = '{"hero.title": "Туршилт", "why": [{"title": "а", "text": "б"}]}' where id = 1`)).affectedRows === 1, 'бичвэр засна');
await expectErr("update public.dg_settings set texts = '[]' where id = 1", /check constraint/, 'бичвэр объект биш бол хүлээж авахгүй');
await expectErr("update public.dg_settings set texts = jsonb_build_object('a', repeat('x', 70000)) where id = 1", /check constraint/, 'хэт урт бичвэр хүлээж авахгүй');
ok((await one('select theme, address from public.dg_settings'))[0].theme === 'odor', 'бичвэр засахад өнгө, хаяг хөндөгдөөгүй');
await expectErr("update public.dg_settings set theme = 'x' where id = 1", /check constraint/, 'буруу өнгө (x) хүлээж авахгүй');
await expectErr("insert into public.dg_settings (id) values (2)", /check constraint|row-level|duplicate/, '2 дахь тохиргооны мөр болохгүй');
await expectErr("insert into public.dg_products (name) values ('   ')", /check constraint/, 'хоосон нэртэй бараа болохгүй');
ok((await one("insert into storage.objects (bucket_id, name) values ('dg-images', 'products/a.webp') returning id")).length === 1, 'зураг оруулна');
ok((await one("select count(*)::int n from storage.objects where bucket_id = 'dg-images'"))[0].n === 1, 'зураг харна (устгахад хэрэгтэй)');
ok((await db.query("delete from storage.objects where bucket_id = 'dg-images' and name = 'products/a.webp'")).affectedRows === 1, 'зураг устгана');
await expectErr("insert into storage.objects (bucket_id, name) values ('other', 'x')", /row-level security|foreign key/, 'өөр санд оруулж чадахгүй');
await expectErr('select * from public.dg_admins', /permission denied/, 'админ ч dg_admins-ийг API-аар уншихгүй');

await db.exec('reset role');
await db.exec(`delete from auth.users where id = '${OWNER}'`);
ok((await one('select count(*)::int n from public.dg_admins'))[0].n === 0, 'админ мөр дагаж устсан (cascade)');
await db.exec("insert into auth.users values ('33333333-3333-3333-3333-333333333333', 'Owner@Jishee.MN', now())");
await as('authenticated', '33333333-3333-3333-3333-333333333333', 'Owner@Jishee.MN');
ok((await one('select public.dg_is_admin() a'))[0].a === false, 'шинэ ID → админ биш');
await denied("update public.dg_products set price = '1'", 'засаж чадахгүй');
await db.exec('reset role');
console.log(`delguur-sql: ${pass} тэнцсэн, ${fail} унасан`);
await db.close(); process.exitCode = fail ? 1 : 0; // process.exit() нь Windows-д PGlite-тэй libuv-ийн алдаа өгдөг
