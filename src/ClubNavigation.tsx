import { useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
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
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { LuckyEnvelope } from './Tet';
import { MemberAvatar } from './MemberAvatar';
import { Modal } from './Modal';
import { MotionToggle } from './SportUI';
import type { AppPage } from './navigation';
import type { useClub } from './useClub';

const destinations = [
  ['schedule', 'Lịch đánh', CalendarDays],
  ['tasks', 'Việc của tôi', ClipboardList],
  ['members', 'Thành viên', Users],
  ['booking', 'Phân công', BadgeCheck],
  ['finance', 'Tiền sân', Wallet],
  ['travel', 'Du lịch & sự kiện', Mountain],
  ['album', 'Album đội', Images],
  ['history', 'Lịch sử', History],
] as const;

export function ClubNavigation({
  club,
  page,
  navigate,
  onChoose,
  onAccount,
  tet,
  motion,
  onMotion,
}: {
  club: ReturnType<typeof useClub>;
  page: AppPage;
  navigate: (page: AppPage) => void;
  onChoose: () => void;
  onAccount: () => void;
  tet?: boolean;
  motion: boolean;
  onMotion: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const tabs = useRef<HTMLElement>(null);
  const isAdmin = club.account?.role === 'admin';
  const unread =
    club.booking?.notifications.filter((n) => !n.read_at).length ?? 0;
  const accountLabel = club.user ? 'Đăng xuất quản trị' : 'Đăng nhập quản trị';
  const AccountIcon = club.user ? LogOut : ShieldCheck;

  // Only move the horizontal strip. Changing routes must not scroll the page
  // away from a deep link or a dialog restored by Back.
  useLayoutEffect(() => {
    const nav = tabs.current;
    if (!nav) return;
    const revealPage = () => {
      const current = nav.querySelector<HTMLElement>('[aria-current]');
      if (!current || nav.scrollWidth <= nav.clientWidth) return;
      const start =
        current.offsetLeft - parseFloat(getComputedStyle(nav).paddingLeft);
      const end =
        current.offsetLeft +
        current.offsetWidth +
        parseFloat(getComputedStyle(nav).paddingRight);
      if (start < nav.scrollLeft) nav.scrollLeft = start;
      else if (end > nav.scrollLeft + nav.clientWidth)
        nav.scrollLeft = end - nav.clientWidth;
    };
    revealPage();
    window.addEventListener('resize', revealPage);
    return () => window.removeEventListener('resize', revealPage);
  }, [page, isAdmin]);

  const go = (destination: AppPage) => {
    setMenu(false);
    navigate(destination);
  };
  function links(expanded = false) {
    return destinations.map(([key, name, Icon]) => {
      if (key === 'history' && !isAdmin) return null;
      return (
        <button
          key={key}
          data-destination={key}
          aria-current={page === key ? 'page' : undefined}
          onClick={() => go(key)}
        >
          <Icon size={expanded ? 21 : 16} aria-hidden />
          {key === 'travel' && !expanded ? (
            <span>
              Du lịch<span className="travel-suffix"> & sự kiện</span>
            </span>
          ) : (
            name
          )}
          {key === 'booking' && unread > 0 && <small>{unread}</small>}
          {expanded && <ArrowUpRight size={15} aria-hidden />}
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
            <img
              src={tet ? '/images/tet-shuttle.svg' : '/shuttle.svg'}
              width="42"
              height="42"
              alt=""
            />
            <span>
              Cầu lông<small>và những người bạn</small>
            </span>
          </a>
          <nav ref={tabs} className="club-links" aria-label="Điều hướng chính">
            {links()}
          </nav>
          <div className="club-controls">
            {tet && <LuckyEnvelope name={club.me?.display_name} />}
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
              className="icon-btn menu-toggle"
              aria-label="Mở menu"
              aria-haspopup="dialog"
              aria-expanded={menu}
              onClick={() => setMenu(true)}
            >
              <Menu size={22} />
              {unread > 0 && <small>{unread}</small>}
            </button>
          </div>
        </div>
      </header>
      {menu && (
        <Modal title="Menu" onClose={() => setMenu(false)}>
          <nav className="club-menu" aria-label="Tất cả các mục">
            {links(true)}
          </nav>
          <div className="club-menu-tools">
            <button aria-pressed={motion} onClick={onMotion}>
              <Sparkles size={17} />
              {motion ? 'Giảm hiệu ứng' : 'Bật hiệu ứng'}
            </button>
            <button
              onClick={() => {
                setMenu(false);
                onAccount();
              }}
            >
              <AccountIcon size={17} /> {accountLabel}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
