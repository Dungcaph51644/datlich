import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Info,
  LockKeyhole,
  Wallet,
} from 'lucide-react';
import { currency } from './bookingUtils';
import { formatDate } from './lib';
import { navigateRoute } from './navigation';
import { duration } from './participation';
import { personalStats, type MonthStats } from './personalStatsData';
import { scrollToClubSection } from './SportUI';
import { STATUS_LABELS, type CourtSession, type Member } from './types';
import type { useClub } from './useClub';

type Props = {
  club: ReturnType<typeof useClub>;
  member: Member;
  month?: string;
  onVerify: () => void;
  onOpenSession: (session: CourtSession) => void;
};

function monthLabel(month: string) {
  return 'Tháng ' + Number(month.slice(5)) + '/' + month.slice(0, 4);
}

export default function PersonalStats({
  club,
  member,
  month,
  onVerify,
  onOpenSession,
}: Props) {
  const { sessions, roster, attendance, booking } = club;
  const activities = club.error || club.activityError ? null : club.activities;
  const { months, current, options, access } = useMemo(
    () =>
      personalStats(
        { sessions, roster, attendance, booking, activities },
        member.id,
      ),
    [sessions, roster, attendance, booking, activities, member.id],
  );
  const selected = month && months.has(month) ? month : current;
  const index = options.indexOf(selected);
  const summary = months.get(selected)!;
  const recent = options.slice(0, 6).reverse();
  const maxDays = Math.max(
    1,
    ...recent.map((key) => months.get(key)!.goingDays),
  );
  function selectMonth(value: string) {
    navigateRoute(
      {
        page: 'tasks',
        view: 'stats',
        month: value === current ? undefined : value,
      },
      { replace: true },
    );
  }
  return (
    <section className="personal-stats" aria-label="Thống kê cá nhân">
      <div className="stats-month" id="stats-month">
        <button
          aria-label="Tháng trước"
          disabled={index === options.length - 1}
          onClick={() => selectMonth(options[index + 1])}
        >
          <ChevronLeft size={19} />
        </button>
        <select
          aria-label="Tháng thống kê"
          value={selected}
          onChange={(e) => selectMonth(e.target.value)}
        >
          {options.map((value) => (
            <option key={value} value={value}>
              {monthLabel(value)}
            </option>
          ))}
        </select>
        <button
          aria-label="Tháng sau"
          disabled={index === 0}
          onClick={() => selectMonth(options[index - 1])}
        >
          <ChevronRight size={19} />
        </button>
        <button
          className="stats-today"
          disabled={index === 0}
          onClick={() => selectMonth(current)}
        >
          Tháng này
        </button>
      </div>
      <div className="stats-summary" aria-live="polite" aria-atomic="true">
        <section className="stats-score">
          <h2>
            <CalendarDays size={19} aria-hidden /> Đăng ký trong tháng
          </h2>
          <div className="stats-split">
            <div
              className="stats-ring"
              style={
                { '--rate': (summary.rate ?? 0) + '%' } as React.CSSProperties
              }
            >
              <strong>
                {summary.rate === null ? '—' : summary.rate + '%'}
              </strong>
              <span>Chuyên cần</span>
            </div>
            <div className="stats-count">
              <strong>{summary.goingCount} ca</strong>
              <p>
                {summary.days
                  ? `Đã chọn Đi ${summary.goingDays}/${summary.days} ngày`
                  : 'Chưa có ca đủ điều kiện'}
              </p>
              <span>
                <Clock3 size={15} aria-hidden /> {duration(summary.minutes)}
              </span>
            </div>
          </div>
          <p className="stats-note">
            Chỉ tính đăng ký ở sân đã đặt và đã hết giờ. Chưa có điểm danh tại
            sân.
          </p>
        </section>
        <section className="stats-cash">
          <h2>
            <Wallet size={19} aria-hidden /> Tiền sân đã đóng
          </h2>
          {access === 'ready' ? (
            <>
              <strong className="stats-amount">
                {currency(summary.collected - summary.refunded)}
              </strong>
              <dl>
                <div>
                  <dt>Đã thu</dt>
                  <dd>{currency(summary.collected)}</dd>
                </div>
                <div>
                  <dt>Đã hoàn</dt>
                  <dd>{currency(summary.refunded)}</dd>
                </div>
              </dl>
              <p className="stats-note">
                {summary.refunded > summary.collected
                  ? 'Số tiền âm vì tháng này bạn nhận hoàn nhiều hơn số đã đóng.'
                  : summary.payments.length
                    ? 'Tính theo ngày ghi sổ. Khoản hoàn được trừ trong tháng nhận hoàn.'
                    : 'Chưa có giao dịch tiền sân được ghi nhận trong tháng.'}
              </p>
            </>
          ) : access === 'verify' ? (
            <>
              <p>
                Xác minh mã cá nhân của <strong>{member.display_name}</strong>{' '}
                để xem số tiền đã đóng và lịch sử giao dịch.
              </p>
              <button
                className="btn btn-dark"
                onClick={onVerify}
                disabled={!club.online || club.saveState === 'saving'}
              >
                <LockKeyhole size={16} /> Nhập mã cá nhân
              </button>
            </>
          ) : access === 'mismatch' ? (
            <>
              <p>
                Tên đang chọn khác với tên đã xác minh. Chọn đúng tên để xem
                khoản đã đóng.
              </p>
              <button
                className="btn btn-dark"
                onClick={() => club.chooseMember(booking!.verified_member_id)}
              >
                Dùng tên đã xác minh
              </button>
            </>
          ) : (
            <>
              <p>Chưa tải được sổ thu tiền sân.</p>
              <button
                className="btn btn-dark"
                disabled={!club.online || club.loading}
                onClick={() => void club.reload()}
              >
                Thử lại
              </button>
            </>
          )}
        </section>
      </div>
      <div className="stats-lower">
        <section className="stats-trend">
          <h2>
            <ChartColumn size={19} aria-hidden /> Số ngày đăng ký Đi
          </h2>
          <p>6 tháng gần đây · Chọn một cột để xem tháng đó.</p>
          <div className="stats-bars">
            {recent.map((key) => {
              const days = months.get(key)!.goingDays;
              return (
                <button
                  key={key}
                  aria-label={monthLabel(key) + ', ' + days + ' ngày'}
                  aria-pressed={key === selected}
                  onClick={() => {
                    selectMonth(key);
                    const toolbar = document.getElementById('stats-month');
                    const header = document.querySelector('.club-header');
                    if (
                      toolbar &&
                      header &&
                      toolbar.getBoundingClientRect().top <
                        header.getBoundingClientRect().bottom
                    ) {
                      scrollToClubSection('stats-month');
                    }
                  }}
                >
                  <b>{days}</b>
                  <span style={{ height: (days / maxDays) * 96 + 'px' }} />
                  <small>T{Number(key.slice(5))}</small>
                </button>
              );
            })}
          </div>
          <details className="stats-method">
            <summary>
              <Info size={16} /> Cách tính thống kê
            </summary>
            <p>
              Chuyên cần là số ngày đăng ký Đi chia cho số ngày bạn có tên trong
              lịch. Chỉ tính sân đã đặt và đã hết giờ theo giờ Việt Nam. Nhiều
              sân cùng ngày tính một ngày. Các ca trùng giờ chỉ cộng phần thời
              gian trùng một lần.
            </p>
            <p>
              Tiền sân tính các khoản thu và thu bổ sung, trừ tiền hoàn. Bỏ qua
              giao dịch đã hủy, chuyến đi và phần tự tính là đã đóng của người
              phụ trách.
            </p>
          </details>
        </section>
        <History
          key={member.id + selected + access}
          summary={summary}
          canViewPayments={access === 'ready'}
          onOpenSession={onOpenSession}
        />
      </div>
    </section>
  );
}

function History({
  summary,
  canViewPayments,
  onOpenSession,
}: {
  summary: MonthStats;
  canViewPayments: boolean;
  onOpenSession: Props['onOpenSession'];
}) {
  const [money, setMoney] = useState(false);
  const [limit, setLimit] = useState(5);
  const count = money ? summary.payments.length : summary.sessions.length;
  function switchList(payments: boolean) {
    setMoney(payments);
    setLimit(5);
  }
  return (
    <section aria-label="Chi tiết tháng" className="stats-history">
      {canViewPayments ? (
        <div className="stats-lists">
          <button aria-pressed={!money} onClick={() => switchList(false)}>
            Lịch đánh ({summary.sessions.length})
          </button>
          <button aria-pressed={money} onClick={() => switchList(true)}>
            Giao dịch ({summary.payments.length})
          </button>
        </div>
      ) : (
        <h2>Lịch đánh trong tháng</h2>
      )}
      {count === 0 && (
        <p>
          {money
            ? 'Chưa ghi nhận khoản thu hoặc hoàn nào.'
            : 'Chưa có lịch đã đặt và kết thúc trong tháng này.'}
        </p>
      )}
      {money
        ? summary.payments.slice(0, limit).map((entry) => (
            <button
              key={entry.id}
              className="stats-row"
              onClick={() =>
                navigateRoute({ page: 'finance', activity: entry.activityId })
              }
            >
              <span>
                <strong>{entry.title}</strong>
                <small>
                  {formatDate(entry.date)} ·{' '}
                  {entry.kind === 'refund'
                    ? 'Hoàn tiền'
                    : entry.kind === 'supplement'
                      ? 'Thu bổ sung'
                      : 'Thu tiền'}
                </small>
              </span>
              <b className={entry.kind === 'refund' ? 'is-refund' : ''}>
                {currency(
                  entry.kind === 'refund' ? -entry.amount : entry.amount,
                )}
              </b>
              <ArrowUpRight size={15} aria-hidden />
            </button>
          ))
        : summary.sessions.slice(0, limit).map(({ session, status }) => (
            <button
              key={session.id}
              className="stats-row"
              onClick={() => onOpenSession(session)}
            >
              <span>
                <strong>
                  {formatDate(session.session_date)} ·{' '}
                  {session.start_time.slice(0, 5)}–
                  {session.end_time.slice(0, 5)}
                </strong>
                <small>
                  {session.venue} · {session.court}
                </small>
              </span>
              <b data-reply={status}>{STATUS_LABELS[status]}</b>
              <ArrowUpRight size={15} aria-hidden />
            </button>
          ))}
      {count > limit && (
        <button
          className="text-btn stats-more"
          onClick={() => setLimit(limit + 10)}
        >
          Xem thêm ({count - limit})
        </button>
      )}
    </section>
  );
}
