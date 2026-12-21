import React, { useState } from 'react';
import { ArrowUpRight, Award, Edit3, Search, Users } from 'lucide-react';
import { MemberAvatar } from './MemberAvatar';
import { MemberHubPanel, MemberHonorSummary } from './MemberHonorsPanel';
import { matchesSearch } from './search';
import type { Member } from './types';
import type { useClub } from './useClub';

export function MemberDirectory({
  club,
  onVerify,
  onEdit,
  onLink,
}: {
  club: ReturnType<typeof useClub>;
  onVerify: () => void;
  onEdit: (member: Member) => void;
  onLink: (member: Member) => void;
}) {
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [honors, setHonors] = useState(false);
  const isAdmin = club.account?.role === 'admin';
  const filtered = club.members.filter(
    (m) =>
      (showInactive || m.active) &&
      matchesSearch(`${m.display_name} ${m.code}`, search),
  );
  return (
    <>
      <div
        className="directory-switch"
        role="group"
        aria-label="Nội dung thành viên"
      >
        <button aria-pressed={!honors} onClick={() => setHonors(false)}>
          <Users size={16} />
          Danh sách
        </button>
        <button aria-pressed={honors} onClick={() => setHonors(true)}>
          <Award size={16} />
          Huy hiệu & avatar
        </button>
      </div>
      {honors ? (
        <MemberHubPanel club={club} onVerify={onVerify} />
      ) : (
        <>
          <div className="member-toolbar">
            <label className="search">
              <Search size={18} />
              <input
                aria-label="Tìm thành viên"
                placeholder="Tìm tên hoặc mã thành viên…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <label className="check-label">
              <input
                type="checkbox"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
              />{' '}
              Hiện người ngừng hoạt động
            </label>
          </div>

          <div className="members-grid">
            {filtered.map((member, i) => (
              <article
                className={`member-card ${member.active ? '' : 'inactive'}`}
                key={member.id}
              >
                <MemberAvatar
                  id={member.id}
                  name={member.display_name}
                  className={`avatar-${i % 4}`}
                />
                <div className="member-info">
                  <h3>
                    {member.display_name}
                    {member.id === club.memberId && <small>Bạn</small>}
                  </h3>
                  <span className="member-code">
                    {member.code} ·{' '}
                    {member.active ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                  </span>
                  <p>{member.note || 'Hẹn gặp trên sân!'}</p>
                  <MemberHonorSummary
                    member={member}
                    club={club}
                    onVerify={onVerify}
                  />
                </div>
                {isAdmin && (
                  <button
                    className="icon-btn"
                    aria-label={`Sửa ${member.display_name}`}
                    onClick={() => onEdit(member)}
                  >
                    <Edit3 size={17} />
                  </button>
                )}
                {isAdmin && member.active && (
                  <button
                    className="member-link text-btn"
                    onClick={() => onLink(member)}
                  >
                    Liên kết email (tùy chọn) <ArrowUpRight size={14} />
                  </button>
                )}
              </article>
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="empty-state">
              <Search />
              <p>Không tìm thấy thành viên phù hợp.</p>
            </div>
          )}
        </>
      )}
    </>
  );
}
