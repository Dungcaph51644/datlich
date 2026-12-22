import assert from 'node:assert/strict';
import { test } from 'node:test';
import { personalStats, offsetMonth } from '../src/personalStatsData';
import {
  EMPTY,
  type Attendance,
  type CourtSession,
  type Snapshot,
} from '../src/types';
import type { ClubActivity, LedgerEntry } from '../src/activityTypes';

const now = new Date('2026-01-03T14:00:00Z'); // 21:00 VN
const court = (id: string, day: number, patch: Partial<CourtSession> = {}) =>
  ({
    id,
    session_date: '2026-01-0' + day,
    start_time: '18:00:00',
    end_time: '20:00:00',
    booking_status: 'booked',
    ...patch,
  }) as CourtSession;

test('completed booked days determine the rate; simultaneous and overlapping courts only add their distinct minutes', () => {
  const sessions = [
    court('overlap', 1, { start_time: '19:30:00', end_time: '21:00:00' }),
    court('main', 1),
    court('same', 1),
    court('other', 2),
    court('no', 2),
    court('cancelled', 2, { booking_status: 'cancelled' }),
    court('pending', 2, { booking_status: 'pending' }),
    court('last', 3, { end_time: '21:00:00' }),
    court('active', 3, { end_time: '21:00:01' }),
    court('upcoming', 4),
    court('ineligible', 2),
  ];
  const roster = sessions
    .filter((s) => s.id !== 'ineligible')
    .map((s) => ({ session_id: s.id, member_id: 'me' }));
  const attendance = sessions
    .filter((s) => !['ineligible', 'other'].includes(s.id))
    .map((s) => ({
      session_id: s.id,
      member_id: 'me',
      status: s.id === 'no' ? 'not_going' : 'going',
    })) as Attendance[];
  attendance.push({
    session_id: 'other',
    member_id: 'someone',
    status: 'going',
  } as Attendance);
  const model = personalStats(
    { ...EMPTY, sessions, roster, attendance },
    'me',
    now,
  );
  const month = model.months.get('2026-01')!;
  assert.deepEqual(
    [month.goingDays, month.days, month.rate, month.goingCount, month.minutes],
    [2, 3, 67, 4, 360],
  );
  assert.deepEqual(month.sessions.map((r) => r.session.id).sort(), [
    'last',
    'main',
    'no',
    'other',
    'overlap',
    'same',
  ]);
  assert.equal(
    month.sessions.find((r) => r.session.id === 'other')!.status,
    'unanswered',
  );
  assert.equal(model.months.get('2025-12')!.rate, null);
  assert.equal(model.months.has('2026-02'), false);
});

test('no registration is a real 0% on scheduled days and empty months have no rate', () => {
  const model = personalStats(
    {
      ...EMPTY,
      sessions: [
        court('one', 1),
        court('old', 1, { session_date: '2024-02-29' }),
      ],
      roster: [
        { session_id: 'one', member_id: 'me' },
        { session_id: 'old', member_id: 'me' },
      ],
    },
    'me',
    now,
  );
  assert.equal(model.months.get('2026-01')!.rate, 0);
  assert.equal(model.options.at(-1), '2024-02');
  assert.equal(model.months.get('2024-03')!.rate, null);
  assert.equal(offsetMonth('2026-01', -1), '2025-12');
  assert.equal(
    personalStats(EMPTY, 'me', new Date('2025-12-31T17:00:00Z')).current,
    '2026-01',
  );
});

const ledger = (id: string, amount: number, patch: Partial<LedgerEntry> = {}) =>
  ({
    id,
    amount,
    created_at: '2025-12-31T17:00:00Z',
    person_id: 'person',
    kind: 'collection',
    voided_at: null,
    ...patch,
  }) as LedgerEntry;
const fee = (patch: Partial<ClubActivity> = {}) =>
  ({
    id: 'court',
    kind: 'badminton',
    title: 'Đánh cầu',
    fee_status: 'finalized',
    status: 'closed',
    calculation: {
      people: [
        { member_id: 'me', id: 'person', organizer_paid: true, due: 999999 },
      ],
    },
    ledger: [ledger('one', 80000)],
    ...patch,
  }) as ClubActivity;
function finance(
  activities: ClubActivity[],
  verified: string | null = 'me',
): Snapshot {
  return {
    ...EMPTY,
    booking: { verified_member_id: verified } as Snapshot['booking'],
    activities: { version: 1, revision: 1, activities },
  };
}

test('only valid cash entries count in their Vietnam posting month, even when a refund belongs to a previous session', () => {
  const model = personalStats(
    finance([
      fee({
        ledger: [
          ledger('december', 120000, { created_at: '2025-12-31T16:59:59Z' }),
          ledger('january', 40000),
          ledger('extra', 5000, { kind: 'supplement' }),
          ledger('return', 75000, {
            kind: 'refund',
            created_at: '2026-01-02T17:00:00Z',
          }),
          ledger('void', 10000, { voided_at: '2026-01-02' }),
          ledger('advance', 6000, { kind: 'reimbursement' }),
          ledger('another', 50000, { person_id: 'someone' }),
          ledger('later', 60000, { created_at: '2026-02-01T10:00:00Z' }),
        ],
      }),
      fee({ kind: 'trip' }),
      fee({ status: 'cancelled' }),
      fee({ merged_into_id: 'x' }),
      fee({ ledger: [] }),
      fee({
        id: 'draft',
        fee_status: 'draft',
        ledger: [ledger('deposit', 10000)],
      }),
    ]),
    'me',
    now,
  );
  const jan = model.months.get('2026-01')!;
  assert.equal(model.access, 'ready');
  assert.deepEqual(
    [jan.collected, jan.refunded, jan.collected - jan.refunded],
    [55000, 75000, -20000],
  );
  assert.equal(jan.payments.length, 4);
  assert.equal(jan.payments[0].date, '2026-01-03');
  assert.equal(model.months.get('2025-12')!.collected, 120000);
  assert.equal(jan.rate, null);
});

test('unverified, expired, mismatched or incomplete snapshots cannot supply personal payments', () => {
  const expired = finance([fee()]);
  expired.booking!.identity_expired = true;
  for (const [data, expected] of [
    [finance([fee()], null), 'verify'],
    [expired, 'verify'],
    [finance([fee()], 'other'), 'mismatch'],
    [finance([fee(), fee({ ledger: undefined })]), 'unavailable'],
    [EMPTY, 'unavailable'],
  ] as const) {
    const model = personalStats(data, 'me', now);
    assert.equal(model.access, expected);
    assert.equal(model.months.get('2026-01')!.payments.length, 0);
  }
  const free = personalStats(finance([fee({ ledger: [] })]), 'me', now);
  assert.equal(free.access, 'ready');
  assert.equal(free.months.get('2026-01')!.collected, 0);
});
