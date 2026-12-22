import React from 'react';
import { ArrowDownRight, ArrowRight, ArrowLeftRight, BadgeCheck, CalendarDays, ChartColumn, ClipboardCheck, Mountain, Users, Wallet } from 'lucide-react';
import { needsReply } from './attendanceIndex';
import { formatDate, vietnamDateKey } from './lib';
import { currency, weekLabel, memberName } from './bookingUtils';
import { effectivePaid, type ClubActivity } from './activityTypes';
import { scrollToClubSection } from './SportUI';
import { navigateRoute, type AppRoute } from './navigation';
import { QuickRegistration } from './QuickRegistration';
import type { CourtSession, Snapshot } from './types';
import type { useClub } from './useClub';

type Club = ReturnType<typeof useClub>;
const PersonalStats = React.lazy(() =>
  Promise.all([import('./PersonalStats'), import('./personalStats.css')]).then(([module]) => module),
);

export function myTaskData(club: Snapshot, memberId: string | null, verifiedId: string | null, now = new Date()) {
  const today = vietnamDateKey(now);
  const upcoming = club.sessions.filter((s) => s.booking_status !== 'cancelled' && new Date(s.session_date + 'T' + s.end_time + '+07:00') > now);
  const pending = upcoming.filter((s) => memberId && (!s.deadline || new Date(s.deadline) > now) && needsReply(club, s.id, memberId));
  const assignments = club.booking?.assignments.filter((a) => a.member_id === verifiedId && a.week_end >= today) ?? [];
  const requests = club.booking?.requests.filter((r) => r.status === 'pending' && (r.to_member_id === verifiedId || r.from_member_id === verifiedId)) ?? [];
  const activities = club.activities?.activities.filter((a) => !a.merged_into_id && a.status !== 'cancelled') ?? [];
  const balances = activities
    .filter((activity) => activity.fee_status === 'finalized')
    .flatMap((activity) =>
      (activity.calculation?.people ?? [])
        .filter((person) => memberId && person.member_id === memberId)
        .map((person) => ({
          activity,
          person,
          balance:
            person.due - effectivePaid(activity.ledger ?? [], person),
        }))
        .filter((row) => row.balance !== 0),
    );
  const trips = activities.filter((a) => a.kind === 'trip' && a.status === 'open' && (!a.details.end_date || a.details.end_date >= today) && (!a.details.deadline || new Date(a.details.deadline) > now) && memberId && !(a.participants ?? []).some((p) => p.member_id === memberId && p.status !== 'unanswered'));
  return { pending, assignments, requests, balances, trips };
}

export function MyTasks({ club, route, onChoose, onVerify, onOpenSession }: {
  club: Club;
  route: AppRoute;
  onChoose: () => void;
  onVerify: () => void;
  onOpenSession: (session: CourtSession) => void;
}) {
  const stats = route.view === 'stats';
  const verified = club.booking?.verified_member_id ?? null;
  const { pending, assignments, requests, balances, trips } = stats
    ? { pending: [], assignments: [], requests: [], balances: [], trips: [] }
    : myTaskData(club, club.memberId, verified);
  const busy = !club.online || club.saveState === 'saving';
  const overview = [
    { id: 'task-schedule', Icon: CalendarDays, label: 'Chờ phản hồi', count: pending.length },
    { id: 'task-booking', Icon: ArrowLeftRight, label: 'Yêu cầu đổi lượt', count: requests.filter((r) => r.to_member_id === verified).length },
    { id: 'task-balances', Icon: Wallet, label: 'Khoản cần đối chiếu', count: balances.length },
    { id: 'task-trips', Icon: Mountain, label: 'Chuyến mở đăng ký', count: trips.length },
  ];
  const total = overview.reduce((sum, item) => sum + item.count, 0);
  function showSection(id: string) {
    document.getElementById(id)?.focus({ preventScroll: true });
    scrollToClubSection(id);
  }
  async function respond(id: string, decision: 'accept' | 'reject') {
    let outcome = '';
    const ok = await club.run(async () => {
      outcome = await club.bookingRpc<string>('respond_booking_swap', { p_request_id: id, p_decision: decision });
    }, decision === 'accept' ? 'Đã đồng ý đổi lượt' : 'Đã từ chối, giữ nguyên phân công');
    if (ok && outcome === 'invalid') club.setNotice('Yêu cầu đã hết hiệu lực vì lịch vừa thay đổi. Phân công chưa được đổi.');
  }
  function openActivity(activity: ClubActivity) { navigateRoute({ page: activity.kind === 'trip' ? 'travel' : 'finance', activity: activity.id }); }
  return <section className="management my-tasks-page">
    <div className="section-heading">
      <div>
        <span className="section-kicker">CÁ NHÂN</span>
        <h1>Việc của tôi {!stats && <span className="count-chip">{total} việc cần xem</span>}</h1>
        <p className="muted">{stats ? 'Theo dõi lịch đã đăng ký và tiền sân theo tháng.' : 'Theo dõi đăng ký, phân công và các khoản cần thanh toán.'}</p>
      </div>
      {club.me && <button className="btn btn-soft" onClick={onChoose}><Users size={16} /> {club.me.display_name} · Đổi tên</button>}
    </div>
    <div className="directory-switch task-views" role="group" aria-label="Nội dung cá nhân">
      <button aria-pressed={!stats} onClick={() => navigateRoute({ page: 'tasks', view: undefined, month: undefined })}>
        <ClipboardCheck size={17} aria-hidden /> Việc cần xem
      </button>
      <button aria-pressed={stats} onClick={() => navigateRoute({ page: 'tasks', view: 'stats' })}>
        <ChartColumn size={17} aria-hidden /> Thống kê cá nhân
      </button>
    </div>
    {club.loading && <p role="status">Đang lấy dữ liệu mới nhất…</p>}
    {club.bookingError && <div className="alert danger" role="alert">Chưa tải được việc đặt sân: {club.bookingError}</div>}
    {club.activityError && <div className="alert danger" role="alert">Chưa tải được tiền sân và du lịch: {club.activityError} <button className="text-btn" onClick={() => void club.reload()}>Thử lại</button></div>}
    {!club.loading && !club.activities && !club.activityError && <div className="alert">Dữ liệu tiền sân và du lịch chưa sẵn sàng. Mở mục Tiền sân để kiểm tra kết nối hoặc cấu hình backend.</div>}
    {!club.me && !club.loading && <div className="activity-empty"><Users size={32} /><h2>{stats ? 'Chọn tên để xem thống kê' : 'Chọn tên để xem việc của bạn'}</h2><p>Không cần email để xem lịch và đăng ký nhanh.</p><button className="btn btn-dark" onClick={onChoose}>Chọn tên của tôi</button></div>}
    {club.me && stats && (
      <React.Suspense fallback={<p role="status">Đang mở thống kê…</p>}>
        <PersonalStats club={club} member={club.me} month={route.month} onVerify={onVerify} onOpenSession={onOpenSession} />
      </React.Suspense>
    )}
    {club.me && !stats && <>
      <div className="task-overview">
        {overview.map(({ id, label, count, Icon }) => (
          <button key={id} aria-controls={id} onClick={() => showSection(id)}>
            <span className="task-type"><Icon size={18} aria-hidden /></span>
            <strong>{count}</strong><span>{label}</span><ArrowDownRight size={18} aria-hidden />
          </button>
        ))}
      </div>
      <div className="my-tasks-grid">
        <section className="task-section" id="task-schedule" tabIndex={-1}><h2><CalendarDays size={20} /> Lịch chờ tôi phản hồi <small>{pending.length}</small></h2>
          {pending.length ? pending.map((s) => <article className="task-card" key={s.id}><div className="task-card-heading"><strong>{formatDate(s.session_date)} · {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}</strong><button className="text-btn" onClick={() => onOpenSession(s)}>Chi tiết <ArrowRight size={14} /></button></div><p>{s.venue} · {s.court}</p><QuickRegistration session={s} club={club} compact onChoose={onChoose} /></article>) : <p className="task-empty"><ClipboardCheck size={18} /> Đã trả lời các lịch đang mở đăng ký.</p>}
        </section>
        <section className="task-section" id="task-booking" tabIndex={-1}><h2><BadgeCheck size={20} /> Việc đặt sân của tôi</h2>
          {!verified ? <p className="task-empty">Xác minh mã cá nhân ở mục Phân công CS để hiện lượt đặt sân và yêu cầu gửi đến bạn. <button className="text-btn" onClick={() => navigateRoute({ page: 'booking' })}>Mở Phân công CS <ArrowRight size={14} /></button></p> : <>
            <p className="form-help">Theo danh tính đã xác minh: <strong>{memberName(club.members, verified)}</strong>.</p>
            {assignments.slice(0, 4).map((assignment) => { const sessions = club.sessions.filter((s) => s.session_date >= assignment.week_start && s.session_date <= assignment.week_end && s.booking_status !== 'cancelled' && s.organizer_id === verified); return <article className="task-card" key={assignment.id}><strong>{weekLabel(assignment.week_start, assignment.week_end)}</strong><p>{sessions.filter((s) => s.booking_status === 'booked').length}/{sessions.length} buổi đã đặt sân{!sessions.length ? ' · Chưa có buổi cần đặt' : ''}</p><button className="text-btn" onClick={() => navigateRoute({ page: 'schedule', week: assignment.week_start, day: undefined, session: undefined })}>Mở tuần phụ trách <ArrowRight size={14} /></button></article>; })}
            {!assignments.length && <p className="task-empty">Bạn chưa có phân công sắp tới.</p>}
            {requests.map((r) => <article className="task-card task-swap" key={r.id}><strong><ArrowLeftRight size={16} /> {memberName(club.members, r.from_member_id)} ↔ {memberName(club.members, r.to_member_id)}</strong><p>{weekLabel(r.from_week_start)} / {weekLabel(r.to_week_start)}</p>{r.reason && <p>{r.reason}</p>}{r.to_member_id === verified ? <div className="task-card-actions"><button className="btn btn-soft" disabled={busy} onClick={() => void respond(r.id, 'reject')}>Từ chối</button><button className="btn btn-dark" disabled={busy} onClick={() => void respond(r.id, 'accept')}>Đồng ý đổi lượt</button></div> : <p className="form-help">Đã gửi, đang chờ người nhận phản hồi.</p>}</article>)}
          </>}
        </section>
        <section className="task-section" id="task-balances" tabIndex={-1}><h2><Wallet size={20} /> Tiền cần đối chiếu <small>{balances.length}</small></h2><p className="form-help">Chỉ tính các bảng phí đã chốt. Tiền tạm tính xem trong từng hoạt động.</p>
          {balances.map(({ activity, person, balance }) => <article className="task-card" key={activity.id + ':' + person.id}><strong>{activity.title}</strong><p className={balance > 0 ? 'task-money-due' : 'task-money-refund'}>{balance > 0 ? 'Còn cần đóng: ' : 'Cần nhận hoàn: '}{currency(Math.abs(balance))}</p><button className="text-btn" onClick={() => openActivity(activity)}>Xem bảng phí và khoản thu <ArrowRight size={14} /></button></article>)}
          {!balances.length && club.activities && !club.activityError && <p className="task-empty"><ClipboardCheck size={18} /> Không có khoản còn thiếu hoặc cần hoàn trong bảng phí đã chốt.</p>}
        </section>
        <section className="task-section" id="task-trips" tabIndex={-1}><h2><Mountain size={20} /> Chuyến đi chờ tôi trả lời <small>{trips.length}</small></h2>
          {trips.map((trip) => <article className="task-card" key={trip.id}><strong>{trip.title}</strong><p>{trip.details.start_date ? formatDate(trip.details.start_date) : 'Ngày sẽ được cập nhật'}{trip.details.location ? ' · ' + trip.details.location : ''}</p><button className="btn btn-soft" onClick={() => openActivity(trip)}>Xem chuyến và đăng ký <ArrowRight size={14} /></button></article>)}
          {!trips.length && club.activities && !club.activityError && <p className="task-empty">Không có chuyến mở đăng ký cần bạn phản hồi.</p>}
        </section>
      </div>
    </>}
  </section>;
}
