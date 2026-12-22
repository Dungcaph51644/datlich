import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';

test('Shared schedule announcements enforce admin roles, expiry and edit versions', async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const admin = randomUUID(),
    accountUser = randomUUID(),
    unlinked = randomUUID();
  await db.exec(`create role anon; create role authenticated;
    create schema auth; create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;`);
  for (const id of [admin, accountUser, unlinked])
    await db.query('insert into auth.users values($1,$2,now())', [
      id,
      `${id}@test.invalid`,
    ]);
  for (const name of [
    '202611090001_initial.sql',
    '202611100001_quick_registration.sql',
    '202611100002_booking_responsibility.sql',
    '202611100003_finance_travel.sql',
    '202611100004_auto_fees_and_covers.sql',
    '202611110003_practical_updates.sql',
    '202611180001_name_selected_creation.sql',
    '202612220001_club_announcements.sql',
    '202612220001_club_announcements.sql',
  ]) {
    const sql = await readFile(
      new URL(`../supabase/migrations/${name}`, import.meta.url),
      'utf8',
    );
    await db.exec(sql.split('-- REALTIME:')[0].split('-- STORAGE:')[0]);
    if (
      name.includes('quick_registration') ||
      name.includes('booking_responsibility') ||
      name.includes('auto_fees')
    )
      await db.exec('commit');
  }
  const members = (
    await db.query<{ id: string; display_name: string }>(
      'select id,display_name from public.members',
    )
  ).rows;
  const ids = Object.fromEntries(members.map((m) => [m.display_name, m.id]));
  await db.query(
    "insert into public.account_links values($1,$2,'admin'),($3,$4,'member')",
    [admin, ids.Dũng, accountUser, ids.Khôi],
  );
  async function asUser(uid: string | null) {
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      uid ?? '',
    ]);
    await db.exec(`set role ${uid ? 'authenticated' : 'anon'}`);
  }
  async function call(name: string, args: unknown[] = []): Promise<any> {
    return (
      await db.query<{ r: any }>(
        `select public.${name}(${args.map((_, i) => `$${i + 1}`).join(',')}) r`,
        args,
      )
    ).rows[0].r;
  }
  const view = () => call('get_app_snapshot', [null]);
  const expires = new Date(Date.now() + 86400000).toISOString();
  const post = (text: string, priority = 'normal', date = expires) =>
    call('save_club_announcement', [null, text, priority, date, 0]);
  await asUser(null);
  const empty = await view();
  assert.deepEqual(empty.club.announcements, []);
  assert.ok(empty.booking && empty.activities && empty.club.roster);
  for (const id of [null, accountUser, unlinked]) {
    await asUser(id);
    await assert.rejects(post('Không được đăng'), { code: '42501' });
    await assert.rejects(call('withdraw_club_announcement', [admin, 1]), {
      code: '42501',
    });
    await assert.rejects(db.query('select * from private.club_announcements'), {
      code: '42501',
    });
  }
  await asUser(admin);
  await assert.rejects(post('  '), /280/);
  await assert.rejects(post('x'.repeat(281)), /280/);
  await assert.rejects(
    post('quá hạn', 'normal', '2020-01-01T00:00:00Z'),
    /tương lai/,
  );
  await assert.rejects(post('thử', 'bad'), /không hợp lệ/);
  const urgent = await post('  Đổi giờ  ', 'urgent');
  const normal = await post('Nhớ mang cầu');
  await asUser(null);
  const data = await view();
  assert.deepEqual(
    data.club.announcements.map((a: any) => a.message),
    ['Đổi giờ', 'Nhớ mang cầu'],
  );
  assert.equal(data.club.announcements[0].updated_by, undefined);
  assert.ok(data.booking.revision > empty.booking.revision);
  await asUser(admin);
  const edit = () =>
    call('save_club_announcement', [urgent, 'Sân 08', 'urgent', expires, 1]);
  assert.equal(await edit(), urgent);
  await assert.rejects(edit(), { code: 'PT409' });
  await assert.rejects(call('withdraw_club_announcement', [urgent, 1]), {
    code: 'PT409',
  });
  await asUser(accountUser);
  assert.equal((await view()).club.announcements[0].message, 'Sân 08');
  await asUser(admin);
  await call('withdraw_club_announcement', [urgent, 2]);
  await db.exec('reset role');
  await db.query(
    "update private.club_announcements set expires_at=now() - interval '1 second' where id=$1",
    [normal],
  );
  await asUser(null);
  assert.deepEqual((await view()).club.announcements, []);
});
