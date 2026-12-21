import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createRefreshQueue } from '../src/refreshQueue';
import { needsReply, sessionAttendance } from '../src/attendanceIndex';
import type { Attendance } from '../src/types';
import type { SupabaseClient } from '@supabase/supabase-js';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost/',
  pretendToBeVisual: true,
});
for (const [key, value] of Object.entries({
  window: dom.window,
  document: dom.window.document,
  navigator: dom.window.navigator,
  localStorage: dom.window.localStorage,
  HTMLElement: dom.window.HTMLElement,
  IS_REACT_ACT_ENVIRONMENT: true,
})) {
  Object.defineProperty(globalThis, key, {
    value,
    writable: true,
    configurable: true,
  });
}
const { renderHook, act, cleanup, waitFor } =
  await import('@testing-library/react');
const { useClub } = await import('../src/useClub');
afterEach(cleanup);

test('schedule does not wait for profiles, repeat its initial read or double load on return', async () => {
  let reads = 0;
  let badges = 0;
  let offline = false;
  const profiles = Promise.withResolvers<{ data: unknown; error: null }>();
  const client = {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe() {} } },
      }),
    },
    channel: () => ({ on() {}, subscribe() {} }),
    removeChannel() {},
    rpc: (name: string) => ({
      async abortSignal() {
        if (name === 'get_member_hub') {
          badges++;
          return profiles.promise;
        }
        assert.equal(name, 'get_app_snapshot');
        reads++;
        if (offline)
          return { error: { message: 'Không có kết nối' }, data: null };
        return {
          error: null,
          data: {
            version: 1,
            practical_updates: true,
            club: {
              version: 3,
              sessions: [],
              attendance: [],
              members: [],
              roster: [],
            },
            booking: {
              revision: 1,
              initialized: true,
              realtime_enabled: true,
              identity_expired: false,
              verified_member_id: null,
              identity_source: null,
              setup_issues: [],
              assignments: [],
              rotation: [],
              requests: [],
              notifications: [],
              history: [],
              credential_status: [],
            },
            activities: { version: 1, revision: 1, activities: [] },
          },
        };
      },
    }),
  } as unknown as SupabaseClient;
  const { result, unmount } = renderHook(() => useClub(client));
  await waitFor(() => assert.equal(result.current.quickReady, true));
  assert.equal(result.current.loading, false);
  assert.equal(result.current.memberHub, null);
  assert.deepEqual([reads, badges], [1, 1]);
  await act(async () => {
    window.dispatchEvent(new dom.window.Event('focus'));
    document.dispatchEvent(new dom.window.Event('visibilitychange'));
    await new Promise((resolve) => setTimeout(resolve, 180));
  });
  assert.deepEqual([reads, badges], [2, 2]);
  await act(async () => {
    profiles.resolve({
      error: null,
      data: {
        version: 1,
        month: '2026-12',
        as_of: new Date().toISOString(),
        viewer_member_id: null,
        profiles: [],
        votes: [],
        mine: [],
      },
    });
  });
  assert.equal(result.current.memberHub?.month, '2026-12');
  offline = true;
  await act(async () => {
    assert.equal(await result.current.run(async () => true), true);
  });
  assert.equal(result.current.saveState, 'saved');
  assert.match(result.current.notice, /Đã lưu trên máy chủ.*Chưa tải lại/);
  assert.equal(result.current.quickReady, true);
  unmount();
});

test('multiple invalidations during a read share a trailing read and teardown cancels queued work', async () => {
  let count = 0;
  const gate = Promise.withResolvers<void>();
  const queue = createRefreshQueue(async () => {
    if (++count === 1) await gate.promise;
  });
  const initial = queue.reload();
  const a = queue.reload(),
    b = queue.reload();
  assert.equal(a, b);
  assert.equal(count, 1);
  gate.resolve();
  await Promise.all([initial, a, b]);
  assert.equal(count, 2);
  queue.schedule();
  queue.stop();
  await queue.reload();
  assert.equal(count, 2);
});

test('attendance index counts historical responses without granting roster access and refreshes on replacement', () => {
  const roster = ['a', 'b'].map((member_id) => ({
    member_id,
    session_id: 's',
  }));
  const attendance = [
    { session_id: 's', member_id: 'a', status: 'going' },
    { session_id: 's', member_id: 'former', status: 'not_going' },
    { session_id: 'different', member_id: 'b', status: 'going' },
  ] as Attendance[];
  const snapshot = { roster, attendance };
  const group = sessionAttendance(snapshot, 's');
  assert.deepEqual(group.counts, { total: 3, going: 1, no: 1, unanswered: 1 });
  assert.equal(group.eligible.has('former'), false);
  assert.equal(needsReply(snapshot, 's', 'b'), true);
  assert.equal(sessionAttendance({ ...snapshot }, 's'), group);
  assert.equal(needsReply({ ...snapshot, attendance: [] }, 's', 'a'), true);
});
