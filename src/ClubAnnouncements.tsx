import React, { useState, type FormEvent } from 'react';
import { ChevronRight, Edit3, Megaphone, Plus, Trash2 } from 'lucide-react';
import { localDeadline, rpc } from './lib';
import { Modal } from './Modal';
import type { ClubAnnouncement } from './types';
import type { useClub } from './useClub';

type Panel = 'list' | 'create' | ClubAnnouncement | null;
type Props = {
  club: ReturnType<typeof useClub>;
  active: ClubAnnouncement[];
  busy: boolean;
};
const expiryLabel = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function ClubAnnouncements({ club, active, busy }: Props) {
  const admin = club.account?.role === 'admin';
  const [panel, setPanel] = useState<Panel>(null);
  const [error, setError] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [first] = active;
  const saving = club.saveState === 'saving';
  const editing = typeof panel === 'object' ? panel : null;
  const conflict =
    editing &&
    !active.some((a) => a.id === editing.id && a.version === editing.version);

  function open(next: Panel) {
    setAttempted(false);
    setError('');
    setPanel(next);
  }

  async function withdraw(item: ClubAnnouncement) {
    if (
      busy ||
      !admin ||
      !window.confirm('Gỡ thông báo này khỏi lịch của cả nhóm?')
    )
      return;
    setAttempted(true);
    const ok = await club.run(
      () =>
        rpc('withdraw_club_announcement', {
          p_id: item.id,
          p_expected_version: item.version,
        }),
      'Đã gỡ thông báo',
    );
    if (ok && active.length === 1) open(null);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !admin || conflict) return;
    const form = new FormData(event.currentTarget);
    const message = String(form.get('message') ?? '').trim();
    const expires = Date.parse(form.get('expires') + ':00+07:00');
    if (!message) return setError('Nhập nội dung thông báo.');
    if (!(expires > Date.now()))
      return setError('Chọn thời điểm hết hạn trong tương lai.');
    setError('');
    setAttempted(true);
    const ok = await club.run(
      () =>
        rpc('save_club_announcement', {
          p_id: editing?.id ?? null,
          p_expected_version: editing?.version ?? 0,
          p_message: message,
          p_priority: form.get('priority'),
          p_expires_at: new Date(expires).toISOString(),
        }),
      editing ? 'Đã cập nhật thông báo' : 'Đã đăng thông báo cho nhóm',
    );
    if (ok) open(null);
  }

  if (!admin && !first && panel !== 'list') return null;
  const failure =
    error || (attempted && club.saveState === 'failed' && club.notice);
  const create = (
    <button
      className="btn btn-soft"
      onClick={() => open('create')}
      disabled={busy}
    >
      <Plus size={16} aria-hidden /> Đăng thông báo
    </button>
  );
  return (
    <>
      {first ? (
        <button
          className={'club-announcement ' + first.priority}
          aria-haspopup="dialog"
          onClick={() => open('list')}
        >
          <Megaphone size={19} aria-hidden />
          <span className="announcement-preview">
            <strong>
              {first.priority === 'urgent' ? 'Quan trọng' : 'Thông báo nhóm'}
            </strong>{' '}
            <span>{first.message}</span>
          </span>
          {active.length > 1 && (
            <span className="announcement-more">+{active.length - 1}</span>
          )}
          <ChevronRight size={18} aria-hidden />
        </button>
      ) : (
        admin &&
        !club.loading && <div className="announcement-create">{create}</div>
      )}
      {panel === 'list' && (
        <Modal
          title="Thông báo nhóm"
          onClose={() => open(null)}
          locked={saving}
          protectUnsaved={false}
        >
          {!active.length && <p>Hiện không có thông báo nào.</p>}
          {active.map((item) => (
            <article
              className={'announcement-item ' + item.priority}
              key={item.id}
            >
              <strong>
                <Megaphone size={16} aria-hidden />
                {item.priority === 'urgent' ? 'Quan trọng' : 'Thông báo'}
              </strong>
              <p>{item.message}</p>
              <small>
                Đến {expiryLabel.format(new Date(item.expires_at))} (giờ Việt
                Nam)
              </small>
              {admin && (
                <div>
                  <button
                    className="btn btn-soft"
                    disabled={busy}
                    onClick={() => open(item)}
                  >
                    <Edit3 size={15} aria-hidden /> Sửa
                  </button>
                  <button
                    className="btn btn-danger"
                    disabled={busy}
                    onClick={() => void withdraw(item)}
                  >
                    <Trash2 size={15} aria-hidden /> Gỡ
                  </button>
                </div>
              )}
            </article>
          ))}
          {failure && (
            <p className="form-error" role="alert">
              {failure}
            </p>
          )}
          {admin && create}
        </Modal>
      )}
      {admin && (panel === 'create' || editing) && (
        <Modal
          title={editing ? 'Sửa thông báo' : 'Đăng thông báo'}
          onClose={() => open(null)}
          locked={saving}
        >
          {!club.announcements ? (
            <p className="form-intro">
              Cần cập nhật cơ sở dữ liệu Supabase để bật thông báo nhóm. Hãy
              chạy tệp 202612220001_club_announcements.sql rồi tải lại trang.
            </p>
          ) : (
            <form onSubmit={save}>
              <p className="form-intro">
                Mọi người xem lịch, kể cả khách, đều đọc được thông báo này.
              </p>
              <label className="field">
                Nội dung (tối đa 280 ký tự)
                <textarea
                  name="message"
                  required
                  maxLength={280}
                  rows={4}
                  defaultValue={editing?.message}
                  placeholder="Ví dụ, tối nay nhóm chuyển sang sân số 3."
                />
              </label>
              <label className="field">
                Mức ưu tiên
                <select
                  name="priority"
                  defaultValue={editing?.priority ?? 'normal'}
                >
                  <option value="normal">Bình thường</option>
                  <option value="urgent">Quan trọng · Hiện trước</option>
                </select>
              </label>
              <label className="field">
                Tự ẩn lúc (giờ Việt Nam)
                <input
                  name="expires"
                  type="datetime-local"
                  required
                  defaultValue={localDeadline(
                    editing?.expires_at ??
                      new Date(Date.now() + 86400000).toISOString(),
                  )}
                />
              </label>
              {conflict ? (
                <p className="form-error" role="alert">
                  Thông báo đã thay đổi, bị gỡ hoặc hết hạn. Hãy sao chép nội
                  dung cần giữ rồi mở lại.
                </p>
              ) : (
                failure && (
                  <p className="form-error" role="alert">
                    {failure}
                  </p>
                )
              )}
              <div className="form-actions">
                <button className="btn btn-dark" disabled={busy || !!conflict}>
                  <Megaphone size={16} aria-hidden />
                  {saving
                    ? 'Đang lưu…'
                    : editing
                      ? 'Lưu thay đổi'
                      : 'Đăng thông báo'}
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
