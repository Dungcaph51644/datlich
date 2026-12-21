import { useState } from 'react';
import {
  BadgeCheck,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  History,
  Images,
  LogOut,
  Menu,
  Mountain,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { MemberAvatar } from './MemberAvatar';
import { Modal } from './Modal';
import { MotionToggle } from './SportUI';
import type { AppPage } from './navigation';
import type { useClub } from './useClub';

const destinations = [
  ['schedule', 'Lịch đánh', 'Lịch', CalendarDays],
  ['tasks', 'Việc của tôi', 'Việc của tôi', ClipboardList],
  ['members', 'Thành viên', 'Thành viên', Users],
  ['booking', 'Phân công', 'Phân công', BadgeCheck],
  ['finance', 'Tiền sân', 'Tiền sân', Wallet],
  ['travel', 'Du lịch & sự kiện', 'Du lịch', Mountain],
  ['album', 'Album đội', 'Album', Images],
  ['history', 'Lịch sử', 'Lịch sử', History],
] as const;
const dockPages: AppPage[] = ['schedule', 'tasks', 'members', 'finance'];

export function ClubNavigation({
  club,
  page,
  navigate,
  onChoose,
  onAccount,
  motion,
  onMotion,
}: {
  club: ReturnType<typeof useClub>;
  page: AppPage;
  navigate: (page: AppPage) => void;
  onChoose: () => void;
  onAccount: () => void;
  motion: boolean;
  onMotion: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const unread =
    club.booking?.notifications.filter((n) => !n.read_at).length ?? 0;
  const accountLabel = club.user ? 'Đăng xuất quản trị' : 'Đăng nhập quản trị';
  const AccountIcon = club.user ? LogOut : ShieldCheck;
  const go = (destination: AppPage) => {
    setMenu(false);
    navigate(destination);
  };
  function links(compact = false) {
    return destinations.map(([key, name, short, Icon]) => {
      if (key === 'history' && club.account?.role !== 'admin') return null;
      if (compact && !dockPages.includes(key)) return null;
      return (
        <button
          key={key}
          aria-current={page === key ? 'page' : undefined}
          onClick={() => go(key)}
        >
          <Icon size={compact ? 20 : 16} />
          {compact ? short : name}
          {key === 'booking' && unread > 0 && <small>{unread}</small>}
        </button>
      );
    });
  }
  return (
    <>
      <header className="club-header">
        <div className="club-bar">
          <a
            href="#schedule"
            className="club-wordmark"
            onClick={(e) => {
              e.preventDefault();
              go('schedule');
            }}
          >
            <img src="/shuttle.svg" width="40" height="40" alt="" />
            <span>
              Cầu lông<small>và những người bạn</small>
            </span>
          </a>
          <nav className="club-links" aria-label="Điều hướng chính">
            {links()}
          </nav>
          <div className="club-controls">
            <MotionToggle enabled={motion} onToggle={onMotion} />
            <button
              className="icon-btn account-toggle"
              onClick={onAccount}
              title={accountLabel}
              aria-label={accountLabel}
            >
              <AccountIcon size={18} />
            </button>
            <button
              className="profile-switch"
              disabled={!club.quickReady}
              onClick={onChoose}
            >
              {club.me ? (
                <MemberAvatar id={club.me.id} name={club.me.display_name} />
              ) : (
                <Users size={17} />
              )}
              <span>{club.me?.display_name ?? 'Chọn tên'}</span>
              <ChevronDown size={15} />
            </button>
            <button
              className="icon-btn tablet-menu"
              aria-label="Mở điều hướng"
              aria-haspopup="dialog"
              onClick={() => setMenu(true)}
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>
      <nav className="club-dock" aria-label="Truy cập nhanh">
        {links(true)}
        <button
          aria-haspopup="dialog"
          className={dockPages.includes(page) ? '' : 'more-active'}
          onClick={() => setMenu(true)}
        >
          <Menu size={20} /> Thêm {unread > 0 && <small>{unread}</small>}
        </button>
      </nav>
      {menu && (
        <Modal title="Điều hướng" onClose={() => setMenu(false)}>
          <nav className="club-menu" aria-label="Tất cả các mục">
            {links()}
            <button
              onClick={() => {
                setMenu(false);
                onAccount();
              }}
            >
              <AccountIcon size={16} /> {accountLabel}
            </button>
          </nav>
        </Modal>
      )}
    </>
  );
}
