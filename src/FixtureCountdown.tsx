import React, { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import type { FixtureTime } from './scheduleTime';

export function clockLabel(remaining: number) {
  const seconds = Math.max(0, Math.ceil(remaining / 1000));
  const days = Math.floor(seconds / 86400);
  const clock = [
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
  return (days ? days + ' ngày ' : '') + clock;
}

export function FixtureCountdown({ fixture }: { fixture: FixtureTime }) {
  const { session, started, target } = fixture;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      clearTimeout(timer);
      if (document.hidden) return;
      const current = Date.now();
      setNow(current);
      const remaining = target - current;
      if (remaining > 0) timer = setTimeout(tick, remaining % 1000 || 1000);
    }
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [target]);
  const untilClose = session.deadline
    ? Date.parse(session.deadline) - now
    : Infinity;
  return (
    <div className={'fixture-countdown' + (started ? ' started' : '')}>
      <span role="timer">
        <Timer size={16} aria-hidden />
        {started ? 'Còn lại' : 'Bắt đầu sau'}{' '}
        <strong>{clockLabel(target - now)}</strong>
      </span>
      {untilClose > 0 && untilClose <= 3600000 && (
        <span className="deadline-warning">
          Còn {Math.ceil(untilClose / 60000)} phút đăng ký
        </span>
      )}
    </div>
  );
}
