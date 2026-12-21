import type { Attendance, Roster, Snapshot } from './types';

type Lists = Pick<Snapshot, 'roster' | 'attendance'>;
function emptySession() {
  return {
    eligible: new Set<string>(),
    rows: new Map<string, Attendance>(),
    counts: { going: 0, no: 0, unanswered: 0, total: 0 },
  };
}

type SessionIndex = ReturnType<typeof emptySession>;
const empty = emptySession();
// All consumers share one index for the immutable arrays from each snapshot.
// Dropping the snapshot also releases its index, even after switching accounts.
const cache = new WeakMap<
  Roster[],
  {
    attendance: Attendance[];
    sessions: Map<string, SessionIndex>;
  }
>();

export function sessionAttendance({ roster, attendance }: Lists, id: string) {
  let entry = cache.get(roster);
  if (!entry || entry.attendance !== attendance) {
    const sessions = new Map<string, SessionIndex>();
    function get(key: string) {
      let group = sessions.get(key);
      if (!group) {
        group = emptySession();
        sessions.set(key, group);
      }
      return group;
    }
    for (const r of roster) get(r.session_id).eligible.add(r.member_id);
    for (const row of attendance)
      get(row.session_id).rows.set(row.member_id, row);
    for (const { eligible, rows, counts } of sessions.values()) {
      counts.total = eligible.size;
      for (const row of rows.values()) {
        if (!eligible.has(row.member_id)) counts.total++;
        if (row.status === 'going') counts.going++;
        if (row.status === 'not_going') counts.no++;
      }
      counts.unanswered = counts.total - counts.going - counts.no;
    }
    entry = { attendance, sessions };
    cache.set(roster, entry);
  }
  return entry.sessions.get(id) ?? empty;
}

export function needsReply(club: Lists, id: string, memberId: string | null) {
  if (!memberId) return false;
  const { eligible, rows } = sessionAttendance(club, id);
  return (
    eligible.has(memberId) &&
    (rows.get(memberId)?.status ?? 'unanswered') === 'unanswered'
  );
}
