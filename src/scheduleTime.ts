import { useEffect, useMemo, useReducer } from 'react';
import { courtTime, vietnamDateKey } from './lib';
import type { ClubAnnouncement, CourtSession } from './types';

export type FixtureTime = {
  session: CourtSession;
  started: boolean;
  target: number;
};

export function scheduleState(
  sessions: CourtSession[],
  announcements: ClubAnnouncement[] | undefined,
  now: number,
) {
  const day = vietnamDateKey(new Date(now));
  let wakeAt = Date.parse(day + 'T00:00:00+07:00') + 86400000;
  let fixture: FixtureTime | undefined;
  let firstStart = Infinity;

  for (const session of sessions) {
    if (session.booking_status === 'cancelled' || session.session_date < day)
      continue;
    const end = courtTime(session, session.end_time);
    const start = courtTime(session, session.start_time);
    if (!(start < end)) continue;
    if (end <= now) continue;
    const started = start <= now;
    const target = started ? end : start;
    const deadline = session.deadline && Date.parse(session.deadline);
    if (deadline && deadline > now) wakeAt = Math.min(wakeAt, deadline);
    wakeAt = Math.min(wakeAt, target);
    // Among simultaneous sessions, show a confirmed court first.
    if (
      start < firstStart ||
      (start === firstStart &&
        fixture?.session.booking_status === 'pending' &&
        session.booking_status === 'booked')
    ) {
      fixture = { session, started, target };
      firstStart = start;
    }
  }

  // The server already places urgent notices first. Expire them locally too,
  // even when the connection drops or the tab has been asleep.
  const active = (announcements ?? []).filter((item) => {
    const expiry = Date.parse(item.expires_at);
    if (!(expiry > now)) return false;
    wakeAt = Math.min(wakeAt, expiry);
    return true;
  });
  return { fixture, active, wakeAt, now };
}

// Redraw the schedule only at a meaningful boundary. Only the small timer
// component needs to update every second.
export function useScheduleTime(
  enabled: boolean,
  sessions: CourtSession[],
  announcements?: ClubAnnouncement[],
) {
  const [revision, refresh] = useReducer((value: number) => value + 1, 0);
  const state = useMemo(
    () => (enabled ? scheduleState(sessions, announcements, Date.now()) : null),
    [enabled, sessions, announcements, revision],
  );
  const wakeAt = state?.wakeAt;
  useEffect(() => {
    if (!wakeAt) return;
    const timer = setTimeout(refresh, Math.max(0, wakeAt - Date.now()));
    const resume = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('focus', resume);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('focus', resume);
    };
  }, [wakeAt, revision]);
  return state;
}
