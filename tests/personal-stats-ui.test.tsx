import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { JSDOM } from 'jsdom';
import { EMPTY, type Member, type CourtSession } from '../src/types';
import type { useClub } from '../src/useClub';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'https://club.test/#tasks?view=stats',
});
for (const [key, value] of Object.entries({
  window: dom.window,
  document: dom.window.document,
  navigator: dom.window.navigator,
  HTMLElement: dom.window.HTMLElement,
  Node: dom.window.Node,
  MutationObserver: dom.window.MutationObserver,
  IS_REACT_ACT_ENVIRONMENT: true,
}))
  Object.defineProperty(globalThis, key, {
    value,
    configurable: true,
    writable: true,
  });
const { render, fireEvent, screen, cleanup } =
  await import('@testing-library/react');
const { default: PersonalStats } = await import('../src/PersonalStats');
const { navigateRoute, useAppRoute } = await import('../src/navigation');
const { vietnamDateKey } = await import('../src/lib');
const { offsetMonth } = await import('../src/personalStatsData');
afterEach(() => {
  cleanup();
  dom.window.history.replaceState(null, '', '#tasks?view=stats');
});
const month = offsetMonth(vietnamDateKey(new Date()).slice(0, 7), -1);
const session = {
  id: '1',
  session_date: month + '-05',
  start_time: '19:00:00',
  end_time: '20:30:00',
  venue: 'Sân Tân Bình',
  court: 'Sân 8',
  booking_status: 'booked',
} as CourtSession;
function fixture(verified: string | null, selected = 'a') {
  const member = { id: selected, display_name: 'Lan' } as Member;
  const club = {
    ...EMPTY,
    online: true,
    me: member,
    memberId: selected,
    booking: { verified_member_id: verified },
    sessions: [session],
    roster: [{ session_id: '1', member_id: 'a' }],
    attendance: [{ session_id: '1', member_id: 'a', status: 'going' }],
    activities: {
      activities: [
        {
          id: 'fee',
          kind: 'badminton',
          title: 'Sân thứ bảy',
          ledger: [
            {
              id: 'l1',
              person_id: 'a',
              kind: 'collection',
              amount: 65000,
              created_at: month + '-04T00:00:00Z',
            },
          ],
        },
      ],
    },
  } as unknown as ReturnType<typeof useClub>;
  return { club, member };
}
function Harness({
  verified,
  selected = 'a',
  verify = () => {},
}: {
  verified: string | null;
  selected?: string;
  verify?: () => void;
}) {
  const [route] = useAppRoute();
  return (
    <PersonalStats
      {...fixture(verified, selected)}
      month={route.month}
      onVerify={verify}
      onOpenSession={(s) => navigateRoute({ page: 'schedule', session: s.id })}
    />
  );
}
test('month controls, chart and detail links use the same data and restore the selected month', () => {
  render(<Harness verified="a" />);
  assert.ok(screen.getByText('—'));
  fireEvent.click(screen.getByRole('button', { name: 'Tháng trước' }));
  assert.equal(
    (screen.getByLabelText('Tháng thống kê') as HTMLSelectElement).value,
    month,
  );
  assert.ok(screen.getByText('100%'));
  assert.ok(screen.getByText('1 giờ 30 phút'));
  assert.match(window.location.hash, new RegExp('month=' + month));
  fireEvent.click(screen.getByRole('button', { name: 'Tháng này' }));
  assert.equal(window.location.hash, '#tasks?view=stats');
  fireEvent.click(screen.getByRole('button', { name: /, 1 ngày/ }));
  fireEvent.click(screen.getByRole('button', { name: /Sân Tân Bình/ }));
  assert.equal(window.location.hash, '#schedule?session=1');
});
test('receipts are removed on member switch or verification loss and a code can be requested in place', () => {
  let checks = 0;
  navigateRoute({ page: 'tasks', view: 'stats', month });
  const { rerender } = render(<Harness verified="a" />);
  fireEvent.click(screen.getByRole('button', { name: /Giao dịch/ }));
  assert.ok(screen.getByText('Sân thứ bảy'));
  rerender(<Harness verified="a" selected="b" />);
  assert.equal(screen.queryByText('Sân thứ bảy'), null);
  assert.equal(screen.queryByText(/65\.000/), null);
  assert.ok(screen.getByText('Dùng tên đã xác minh'));
  rerender(
    <Harness
      verified={null}
      verify={() => {
        checks++;
      }}
    />,
  );
  assert.equal(screen.queryByText(/65\.000/), null);
  fireEvent.click(screen.getByRole('button', { name: 'Nhập mã cá nhân' }));
  assert.equal(checks, 1);
  rerender(<Harness verified="a" />);
  fireEvent.click(screen.getByRole('button', { name: /Giao dịch/ }));
  fireEvent.click(screen.getByRole('button', { name: /Sân thứ bảy/ }));
  assert.equal(window.location.hash, '#finance?activity=fee');
});
