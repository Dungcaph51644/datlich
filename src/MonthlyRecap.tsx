import React, { useMemo } from 'react';
import { ChartColumn, ChevronRight } from 'lucide-react';
import { vietnamDateKey } from './lib';
import { navigateRoute } from './navigation';
import {
  collectSessions,
  duration,
  emptyParticipation,
  summarizeSessions,
} from './participation';
import type { Member, Snapshot } from './types';

export function MonthlyRecap({
  data: { sessions, attendance, roster },
  member,
  now,
}: {
  data: Pick<Snapshot, 'sessions' | 'attendance' | 'roster'>;
  member: Member;
  now: number;
}) {
  const summary = useMemo(() => {
    const month = vietnamDateKey(new Date(now)).slice(0, 7);
    const result = emptyParticipation();
    collectSessions(
      { sessions, attendance, roster },
      member.id,
      now,
      () => result,
      month,
    );
    summarizeSessions(result);
    return { ...result, month: Number(month.slice(5)) };
  }, [sessions, attendance, roster, member.id, now]);

  return (
    <button
      className="monthly-recap"
      onClick={() => navigateRoute({ page: 'tasks', view: 'stats' })}
    >
      <span className="recap-title">
        <ChartColumn aria-hidden size={21} />
        <span>
          <strong>
            Tháng {summary.month} của {member.display_name}
          </strong>
          <small>Chỉ tính ca đã đặt và kết thúc</small>
        </span>
      </span>
      <span className="recap-metric">
        <strong>{summary.goingCount} ca</strong>Đăng ký đi
      </span>
      <span className="recap-metric">
        <strong>{duration(summary.minutes)}</strong>Thời lượng
      </span>
      <span className="recap-metric">
        <strong>{summary.rate === null ? '—' : summary.rate + '%'}</strong>
        Chuyên cần
      </span>
      <span className="recap-link">
        <span>Xem thống kê</span>
        <ChevronRight size={18} aria-hidden />
      </span>
    </button>
  );
}
