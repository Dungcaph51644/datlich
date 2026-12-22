import { sessionAttendance } from './attendanceIndex';
import { courtTime } from './lib';
import type { AttendanceStatus, CourtSession, Snapshot } from './types';

type SessionRow = { session: CourtSession; status: AttendanceStatus };
export type Participation = {
  sessions: SessionRow[];
  days: number;
  goingDays: number;
  goingCount: number;
  minutes: number;
  rate: number | null;
};

export function emptyParticipation(): Participation {
  return {
    sessions: [],
    days: 0,
    goingDays: 0,
    goingCount: 0,
    minutes: 0,
    rate: null,
  };
}

export function collectSessions(
  data: Pick<Snapshot, 'sessions' | 'attendance' | 'roster'>,
  memberId: string,
  now: number,
  monthFor: (date: string) => Participation,
  onlyMonth?: string,
) {
  for (const session of data.sessions) {
    if (onlyMonth && !session.session_date.startsWith(onlyMonth)) continue;
    if (session.booking_status !== 'booked') continue;
    const end = courtTime(session, session.end_time);
    if (!Number.isFinite(end) || end > now) continue;
    const { rows, eligible } = sessionAttendance(data, session.id);
    const row = rows.get(memberId);
    if (!row && !eligible.has(memberId)) continue;
    monthFor(session.session_date).sessions.push({
      session,
      status: row?.status ?? 'unanswered',
    });
  }
}

export function summarizeSessions(month: Participation) {
  // The schedule can contain simultaneous courts. Count days once and
  // merge overlapping time ranges, but retain each registration in history.
  const days = new Set<string>();
  const goingDays = new Set<string>();
  let until = 0;
  let duration = 0;
  month.sessions.sort(
    (a, b) =>
      a.session.session_date.localeCompare(b.session.session_date) ||
      a.session.start_time.localeCompare(b.session.start_time),
  );
  for (const { session, status } of month.sessions) {
    days.add(session.session_date);
    if (status !== 'going') continue;
    goingDays.add(session.session_date);
    month.goingCount++;
    const start = courtTime(session, session.start_time);
    const end = courtTime(session, session.end_time);
    duration += Math.max(0, end - Math.max(until, start));
    until = Math.max(until, end);
  }
  month.minutes = Math.round(duration / 60000);
  month.days = days.size;
  month.goingDays = goingDays.size;
  month.rate = days.size
    ? Math.round((100 * goingDays.size) / days.size)
    : null;
  month.sessions.reverse();
}

export function duration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours && rest
    ? hours + ' giờ ' + rest + ' phút'
    : rest
      ? rest + ' phút'
      : hours + ' giờ';
}
