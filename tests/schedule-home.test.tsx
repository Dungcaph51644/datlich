import { test, afterEach, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'https://club.test/',
  pretendToBeVisual: true,
});
for (const [key, value] of Object.entries({
  window: dom.window,
  document: dom.window.document,
  navigator: dom.window.navigator,
  localStorage: dom.window.localStorage,
  HTMLElement: dom.window.HTMLElement,
  FormData: dom.window.FormData,
  Node: dom.window.Node,
  MutationObserver: dom.window.MutationObserver,
  IS_REACT_ACT_ENVIRONMENT: true,
}))
  Object.defineProperty(globalThis, key, {
    value,
    configurable: true,
    writable: true,
  });
dom.window.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
dom.window.HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
const { render, screen, fireEvent, cleanup, act } =
  await import('@testing-library/react');
import type { ClubAnnouncement, CourtSession, Member } from '../src/types';
import type { useClub } from '../src/useClub';
const { useScheduleTime, scheduleState } = await import('../src/scheduleTime');
const { FixtureCountdown, clockLabel } =
  await import('../src/FixtureCountdown');
const { MonthlyRecap } = await import('../src/MonthlyRecap');
const { ClubAnnouncements } = await import('../src/ClubAnnouncements');
const { personalStats } = await import('../src/personalStatsData');
const { readRoute } = await import('../src/navigation');

const now = Date.parse('2026-12-22T10:59:55Z');
const later = (seconds: number) => new Date(now + seconds * 1000).toISOString();
const fixture = {
  id: 'first',
  session_date: '2026-12-22',
  start_time: '18:00',
  end_time: '19:30',
  booking_status: 'booked',
  deadline: later(3),
} as CourtSession;
const next = {
  ...fixture,
  id: 'second',
  start_time: '20:00',
  end_time: '21:00',
  deadline: null,
};
const sessions = [next, fixture];
const announcements: ClubAnnouncement[] = [
  {
    id: 'urgent',
    message: 'Đổi sân',
    priority: 'urgent',
    expires_at: later(4),
    updated_at: later(-200),
    version: 1,
  },
];
const guest = {
  announcements,
  online: true,
  saveState: 'idle',
} as unknown as ReturnType<typeof useClub>;
const admin = {
  ...guest,
  account: { role: 'admin', user_id: 'u', member_id: 'm' },
} as ReturnType<typeof useClub>;
const tick = async (ms: number) => act(async () => mock.timers.tick(ms));

beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'], now }));
afterEach(() => {
  cleanup();
  mock.timers.reset();
  Object.defineProperty(document, 'hidden', {
    value: false,
    configurable: true,
  });
});

test('Vietnam time skips cancellations, chooses a booked court in a tie and wakes at midnight', () => {
  const items: CourtSession[] = [
    next,
    {
      ...fixture,
      id: 'gone',
      start_time: '17:00',
      booking_status: 'cancelled',
    },
    { ...fixture, id: 'waiting', booking_status: 'pending' },
    fixture,
  ];
  assert.equal(scheduleState(items, [], now).fixture?.session.id, 'first');
  assert.equal(
    scheduleState(items, undefined, now + 5000).fixture?.started,
    true,
  );
  assert.equal(
    scheduleState(items, [], Date.parse('2026-12-22T14:00Z')).fixture,
    undefined,
  );
  assert.equal(
    scheduleState([], [], now).wakeAt,
    Date.parse('2026-12-22T17:00Z'),
  );
  assert.equal(clockLabel(2 * 86400000 + 100), '2 ngày 00:00:01');
  assert.equal(clockLabel(-1), '00:00:00');
});

test('only the countdown ticks, schedule wakes at deadline, notice expiry, start and end', async () => {
  let renders = 0;
  function Schedule() {
    renders++;
    const info = useScheduleTime(true, sessions, announcements)!;
    return (
      <>
        <ClubAnnouncements club={guest} active={info.active} busy={false} />
        {info.fixture && (
          <FixtureCountdown
            key={info.fixture.session.id}
            fixture={info.fixture}
          />
        )}
      </>
    );
  }
  render(<Schedule />);
  const timer = () => screen.getByRole('timer').textContent;
  assert.equal(timer(), 'Bắt đầu sau 00:00:05');
  assert.ok(screen.getByText(/Còn 1 phút đăng ký/));
  await tick(1000);
  assert.equal(timer(), 'Bắt đầu sau 00:00:04');
  assert.equal(renders, 1);
  await tick(2000);
  assert.equal(screen.queryByText(/phút đăng ký/), null);
  assert.ok(screen.getByText('Đổi sân'));
  await tick(1000);
  assert.equal(screen.queryByText('Đổi sân'), null);
  await tick(1000);
  assert.equal(timer(), 'Còn lại 01:30:00');
  await tick(5400000);
  assert.equal(timer(), 'Bắt đầu sau 00:30:00');
  await tick(5400000);
  assert.equal(screen.queryByRole('timer'), null);
});

test('countdown sleeps in a hidden tab, then recomputes from wall time', async () => {
  render(
    <FixtureCountdown fixture={scheduleState(sessions, [], now).fixture!} />,
  );
  const toggle = (value: boolean) => {
    Object.defineProperty(document, 'hidden', { value, configurable: true });
    fireEvent(document, new window.Event('visibilitychange'));
  };
  toggle(true);
  await tick(3000);
  assert.match(screen.getByRole('timer').textContent!, /05$/);
  toggle(false);
  assert.match(screen.getByRole('timer').textContent!, /02$/);
});

test('monthly shortcut matches full stats after the session ends and opens the same month', () => {
  const member = { id: 'me', display_name: 'Minh Anh' } as Member;
  const data = {
    sessions,
    roster: [],
    attendance: [
      {
        session_id: 'first',
        member_id: 'me',
        status: 'going' as const,
        note: '',
        id: '1',
        note_version: 0,
        updated_at: later(-20),
      },
    ],
  };
  const ui = render(<MonthlyRecap member={member} data={data} now={now} />);
  assert.ok(screen.getByText('—'));
  const end = Date.parse('2026-12-22T19:30:00+07:00');
  ui.rerender(<MonthlyRecap member={member} data={data} now={end} />);
  const month = personalStats(
    { ...data, booking: null, activities: null },
    member.id,
    new Date(end),
  ).months.get('2026-12')!;
  assert.ok(screen.getByText(month.goingCount + ' ca'));
  assert.ok(screen.getByText('1 giờ 30 phút'));
  assert.ok(screen.getByText(month.rate + '%'));
  fireEvent.click(screen.getByRole('button'));
  assert.deepEqual(readRoute(), { page: 'tasks', view: 'stats' });
});

test('guests can read but only admins can compose, invalid input and stale drafts stay unsaved', () => {
  const ui = render(
    <ClubAnnouncements club={guest} active={[]} busy={false} />,
  );
  assert.equal(ui.container.textContent, '');
  ui.rerender(
    <ClubAnnouncements club={guest} active={announcements} busy={false} />,
  );
  fireEvent.click(screen.getByText('Đổi sân'));
  assert.ok(screen.getByRole('dialog'));
  assert.equal(screen.queryByText('Sửa'), null);
  assert.equal(screen.queryByText('Đăng thông báo'), null);
  ui.rerender(
    <ClubAnnouncements club={admin} active={announcements} busy={false} />,
  );
  fireEvent.click(screen.getByText('Sửa'));
  const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
  assert.equal(textarea.value, 'Đổi sân');
  fireEvent.change(textarea, { target: { value: '   ' } });
  fireEvent.submit(textarea.form!);
  assert.ok(screen.getByText('Nhập nội dung thông báo.'));
  fireEvent.change(textarea, { target: { value: 'Bản nháp' } });
  fireEvent.submit(textarea.form!);
  assert.ok(screen.getByText(/Chọn thời điểm/));
  ui.rerender(<ClubAnnouncements club={admin} active={[]} busy={false} />);
  assert.equal(textarea.value, 'Bản nháp');
  assert.equal(
    (screen.getByText('Lưu thay đổi') as HTMLButtonElement).disabled,
    true,
  );
});

test('quick directions keep a trusted shared pin and encode a safe fallback for Vietnamese venues', async () => {
  const { courtDirections, CourtDirections } = await import('../src/CourtDirections');
  const place = {
    venue: 'Sân cầu lông TN Coma5',
    address: 'Đường 70, Xuân Phương & Hà Nội',
    maps_url: 'https://maps.app.goo.gl/club',
  };
  const { container } = render(<CourtDirections session={place} />);
  const link = screen.getByRole('link', { name: /Chỉ đường đến Sân/ }) as HTMLAnchorElement;
  assert.equal(link.href, place.maps_url);
  assert.equal(link.target, '_blank');
  assert.ok(link.rel.includes('noreferrer'));
  for (const maps_url of ['', 'javascript:bad()', 'https://maps.app.goo.gl.invalid/club', 'https://google.com@invalid.test/maps']) {
    const url = new URL(courtDirections({ ...place, maps_url }));
    assert.equal(url.origin + url.pathname, 'https://www.google.com/maps/dir/');
    assert.equal(url.searchParams.get('destination'), [place.venue,place.address].join(', '));
  }
  assert.equal(courtDirections({ venue: '', address: '', maps_url: '' }), '');
  assert.equal(container.querySelectorAll('a').length, 1);
  assert.equal(new URL(courtDirections({ ...place, maps_url: '', address: '' })).searchParams.get('destination'), place.venue);
});
