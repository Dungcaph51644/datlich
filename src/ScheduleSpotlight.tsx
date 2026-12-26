import {
  Zap,
  ArrowUpRight,
  CalendarDays,
  Check,
  Edit3,
  MapPin,
  UserRound,
  Users,
} from 'lucide-react';
import { formatDate } from './lib';
import { sessionAttendance } from './attendanceIndex';
import { MemberAvatar } from './MemberAvatar';
import { QuickRegistration } from './QuickRegistration';
import { FixtureCountdown } from './FixtureCountdown';
import type { FixtureTime } from './scheduleTime';
import { CourtDirections } from './CourtDirections';
import { RecentMoments } from './RecentMoments';
import { CourtCover } from './CourtCover';
import { BOOKING_LABELS, type CourtSession } from './types';
import type { useClub } from './useClub';

type Club = ReturnType<typeof useClub>;

export function ScheduleSpotlight({
  club,
  fixture,
  weekLabel,
  tet,
  motionEnabled,
  busy,
  onChoose,
  onEdit,
  onDetail,
  onCreate,
}: {
  club: Club;
  fixture?: FixtureTime;
  weekLabel: string;
  tet: boolean;
  motionEnabled: boolean;
  busy: boolean;
  onChoose: () => void;
  onEdit: (session: CourtSession) => void;
  onDetail: (session: CourtSession) => void;
  onCreate: () => void;
}) {
  const session = fixture?.session;
  return (
    <section className="spotlight" aria-label="Lên sân cùng những người bạn">
      <CourtCover
        key={tet ? 'tet' : 'standard'}
        tet={tet}
        weekLabel={!club.loading && !club.error ? weekLabel : undefined}
        motionEnabled={motionEnabled}
      />
      <aside className="next-fixture">
        <div className="fixture-title">
          <h2>
            <Zap size={17} fill="currentColor" aria-hidden />
            {fixture?.started
              ? session?.booking_status === 'booked'
                ? 'Đang diễn ra'
                : 'Đến giờ theo lịch'
              : 'Buổi đánh sắp tới'}
          </h2>
          {session && (
            <span className={`badge ${session.booking_status}`}>
              <span />
              {BOOKING_LABELS[session.booking_status]}
            </span>
          )}
          <RecentMoments />
        </div>
        {club.loading ? (
          <div className="fixture-loading" role="status">
            Đang lấy lịch mới nhất…
            <i />
            <i />
            <i />
          </div>
        ) : fixture ? (
          <Fixture
            key={fixture.session.id}
            club={club}
            fixture={fixture}
            onChoose={onChoose}
            onDetail={() => onDetail(fixture.session)}
            onEdit={() => onEdit(fixture.session)}
            busy={busy}
          />
        ) : (
          <div className="fixture-empty">
            <CalendarDays size={32} />
            <h3>
              {club.error || !club.online
                ? 'Chưa lấy được lịch mới'
                : 'Chưa có buổi đánh sắp tới'}
            </h3>
            {club.quickReady && (
              <button
                className="btn btn-dark"
                disabled={busy}
                onClick={onCreate}
              >
                Tạo buổi đánh
              </button>
            )}
          </div>
        )}
      </aside>
    </section>
  );
}

function Fixture({
  club,
  fixture,
  onDetail,
  onChoose,
  onEdit,
  busy,
}: {
  club: Club;
  fixture: FixtureTime;
  onDetail: () => void;
  onChoose: () => void;
  onEdit: () => void;
  busy: boolean;
}) {
  const s = fixture.session;
  const { rows, counts } = sessionAttendance(club, s.id);
  const count =
    club.quickReady || club.account ? counts.going : (s.going_count ?? 0);
  const players = club.members
    .filter((m) => rows.get(m.id)?.status === 'going')
    .slice(0, 4);
  const editable =
    club.bookingReady &&
    (club.account?.role === 'admin' ||
      club.me ||
      (s.organizer_id && club.booking?.verified_member_id === s.organizer_id));
  return (
    <>
      <div className="fixture-timing">
        <div className="fixture-time">
          <time dateTime={s.session_date}>
            <strong>{s.session_date.slice(8)}</strong>Tháng{' '}
            {Number(s.session_date.slice(5, 7))}
          </time>
          <div>
            <span>{formatDate(s.session_date, { weekday: 'long' })}</span>
            <strong>
              {s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}
            </strong>
          </div>
          {editable && (
            <button
              className="icon-btn"
              disabled={busy}
              title="Cập nhật đặt sân"
              aria-label="Cập nhật đặt sân"
              onClick={onEdit}
            >
              <Edit3 size={17} />
            </button>
          )}
        </div>
        <div className="fixture-shortcuts">
          <FixtureCountdown fixture={fixture} />
          <CourtDirections session={s} />
        </div>
      </div>
      <div className="fixture-place">
        <MapPin size={17} />
        <div>
          <strong>
            {s.venue} <span className="fixture-court">· {s.court}</span>
          </strong>
          {s.address && <p>{s.address}</p>}
        </div>
        <UserRound size={17} />
        <div>
          Phụ trách · <strong>{s.organizer_name || 'Chưa phân công'}</strong>
          {s.organizer_mode && (
            <small>
              {' '}
              ·{' '}
              {s.organizer_mode === 'override' ? 'Chỉ định riêng' : 'Theo tuần'}
            </small>
          )}
        </div>
        {s.booked_by_member_id && (
          <>
            <Check size={17} />
            <div>
              {s.booked_at ? 'Đã đặt' : 'Người đặt theo dữ liệu cũ'} ·{' '}
              {s.booked_by_name}
            </div>
          </>
        )}
      </div>
      <button
        className="fixture-team"
        onClick={onDetail}
        title="Danh sách và chi tiết"
      >
        <span className="fixture-players">
          {players.length ? (
            players.map((m) => (
              <MemberAvatar key={m.id} id={m.id} name={m.display_name} />
            ))
          ) : (
            <Users size={16} />
          )}
        </span>
        <span>
          <strong>
            {count}
            {s.max_players ? '/' + s.max_players : ''}
          </strong>{' '}
          người đi
        </span>
        <span>
          Chi tiết <ArrowUpRight size={15} />
        </span>
      </button>
      {!!s.max_players && (
        <div className="fixture-capacity">
          <div aria-hidden="true">
            <i
              style={{
                width: Math.min(100, (count * 100) / s.max_players) + '%',
              }}
            />
          </div>
          <span>
            {count >= s.max_players
              ? 'Đã đủ người'
              : `Còn ${s.max_players - count} chỗ`}
          </span>
        </div>
      )}
      <div id="next-registration">
        <QuickRegistration
          session={s}
          club={club}
          onChoose={onChoose}
          featured
        />
      </div>
    </>
  );
}
