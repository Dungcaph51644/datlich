import { vietnamDateKey } from './lib';
import {
  collectSessions,
  emptyParticipation,
  summarizeSessions,
  type Participation,
} from './participation';
import type { Snapshot } from './types';

type StatsData = Pick<
  Snapshot,
  'sessions' | 'roster' | 'attendance' | 'booking' | 'activities'
>;
type PaymentRow = {
  id: string;
  activityId: string;
  title: string;
  date: string;
  postedAt: number;
  kind: 'collection' | 'supplement' | 'refund';
  amount: number;
};

export type MonthStats = Participation & {
  payments: PaymentRow[];
  collected: number;
  refunded: number;
};

function newMonth(): MonthStats {
  return {
    ...emptyParticipation(),
    payments: [],
    collected: 0,
    refunded: 0,
  };
}

export function offsetMonth(month: string, offset: number) {
  const date = new Date(month + '-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}

function memberPayments(
  { booking, activities }: StatsData,
  memberId: string,
  now: Date,
) {
  const payments: PaymentRow[] = [];
  if (!booking || !activities) return { access: 'unavailable', payments };
  if (!booking.verified_member_id || booking.identity_expired)
    return { access: 'verify', payments };
  if (booking.verified_member_id !== memberId)
    return { access: 'mismatch', payments };

  for (const fee of activities.activities) {
    if (
      fee.kind !== 'badminton' ||
      fee.status === 'cancelled' ||
      fee.merged_into_id
    )
      continue;
    // A redacted snapshot is different from a genuinely empty ledger.
    if (!Array.isArray(fee.ledger))
      return { access: 'unavailable', payments: [] };
    // For badminton the ledger references the member UUID if no breakdown is supplied.
    // Only recorded transfers count, so an organizer's automatic credit is excluded.
    const personId = fee.calculation
      ? fee.calculation.people.find((person) => person.member_id === memberId)
          ?.id
      : memberId;
    if (!personId) continue;
    for (const entry of fee.ledger) {
      if (
        entry.voided_at ||
        entry.person_id !== personId ||
        entry.kind === 'reimbursement'
      )
        continue;
      const created = new Date(entry.created_at);
      if (!Number.isFinite(created.getTime()) || created > now) continue;
      payments.push({
        id: entry.id,
        activityId: fee.id,
        title: fee.title,
        date: vietnamDateKey(created),
        postedAt: created.getTime(),
        kind: entry.kind,
        amount: entry.amount,
      });
    }
  }
  return { access: 'ready', payments };
}

export function personalStats(
  data: StatsData,
  memberId: string,
  now = new Date(),
) {
  const current = vietnamDateKey(now).slice(0, 7);
  const months = new Map<string, MonthStats>();
  function monthFor(date: string) {
    const key = date.slice(0, 7);
    let month = months.get(key);
    if (!month) {
      month = newMonth();
      months.set(key, month);
    }
    return month;
  }

  collectSessions(data, memberId, now.getTime(), monthFor);

  const { access, payments } = memberPayments(data, memberId, now);
  for (const payment of payments) {
    const month = monthFor(payment.date);
    if (payment.kind === 'refund') month.refunded += payment.amount;
    else month.collected += payment.amount;
    month.payments.push(payment);
  }

  let first = offsetMonth(current, -11);
  for (const [key, month] of months) {
    if (key < first) first = key;
    summarizeSessions(month);
    month.payments.sort((a, b) => b.postedAt - a.postedAt);
  }
  const options: string[] = [];
  for (let key = current; key >= first; key = offsetMonth(key, -1)) {
    options.push(key);
    monthFor(key);
  }
  return { current, months, options, access };
}
