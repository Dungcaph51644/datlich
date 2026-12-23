import React from 'react';
import { Trash2 } from 'lucide-react';
import type { AlbumPhoto, TeamAlbum } from './albumTypes';
import { rpc } from './lib';
import { Modal } from './Modal';
import type { useTeamAlbum } from './useTeamAlbum';

export function AlbumTrashDialog({
  item,
  store,
  onClose,
}: {
  item: TeamAlbum | AlbumPhoto;
  store: Pick<
    ReturnType<typeof useTeamAlbum>,
    'write' | 'online' | 'available' | 'saveState' | 'notice'
  >;
  onClose: () => void;
}) {
  const album = 'title' in item;
  const busy = store.saveState === 'saving';
  async function confirm() {
    const ok = await store.write(
      () =>
        rpc(album ? 'set_team_album_deleted' : 'set_team_album_photo_deleted', {
          p_id: item.id,
          p_deleted: true,
          p_expected_version: item.version,
        }),
      'Đã chuyển vào Thùng rác',
    );
    if (ok) onClose();
  }
  return (
    <Modal
      title={
        album ? 'Chuyển album vào Thùng rác?' : 'Chuyển ảnh vào Thùng rác?'
      }
      locked={busy}
      onClose={onClose}
    >
      <div className="album-form">
        <p>
          {album
            ? 'Album “' +
              item.title +
              '” và ảnh bên trong sẽ được ẩn khỏi bộ sưu tập.'
            : 'Ảnh “' +
              (item.caption || item.filename) +
              '” sẽ được ẩn khỏi Album đội và Lịch đánh của cả nhóm.'}{' '}
          Bạn có thể khôi phục từ Thùng rác.
        </p>
        {store.saveState === 'error' && (
          <p role="alert" className="form-error">
            {store.notice}
          </p>
        )}
        <div className="album-form-actions">
          <button className="btn btn-light" disabled={busy} onClick={onClose}>
            Giữ lại
          </button>
          <button
            className="btn btn-dark"
            disabled={busy || !store.available || !store.online}
            onClick={confirm}
          >
            <Trash2 size={16} />{' '}
            {busy ? 'Đang chuyển…' : 'Chuyển vào Thùng rác'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
