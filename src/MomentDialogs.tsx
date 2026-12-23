import React, { useEffect, useState, type FormEvent } from 'react';
import { AlbumLightbox } from './AlbumLightbox';
import { AlbumTrashDialog } from './AlbumTrashDialog';
import { AlbumUploadDialog } from './AlbumUploadDialog';
import { Modal } from './Modal';
import { message, rpc, supabase } from './lib';
import type { AlbumPhoto, TeamAlbum } from './albumTypes';
import type { MomentPanel } from './RecentMoments';
import type { useAlbumFeed } from './useTeamAlbum';

type Store = ReturnType<typeof useAlbumFeed<AlbumPhoto[]>>;

export default function MomentDialogs({
  panel,
  setPanel,
  store,
  photoUrl,
}: {
  panel: MomentPanel;
  setPanel: (next: MomentPanel | null) => void;
  store: Store;
  photoUrl: (path: string) => string;
}) {
  const close = () => setPanel(null);
  if (panel.type === 'upload')
    return <MomentUpload store={store} onClose={close} />;
  if (panel.type === 'trash') {
    return (
      <AlbumTrashDialog item={panel.photo} store={store} onClose={close} />
    );
  }
  return (
    <AlbumLightbox
      photos={store.data ?? []}
      initialId={panel.id}
      photoUrl={photoUrl}
      online={store.online && store.saveState !== 'saving'}
      onClose={close}
      onTrash={(photo) => setPanel({ type: 'trash', photo })}
    />
  );
}

type Destination = Pick<TeamAlbum, 'id' | 'title' | 'kind' | 'deleted_at'>;

function MomentUpload({
  store,
  onClose,
}: {
  store: Store;
  onClose: () => void;
}) {
  const [albums, setAlbums] = useState<Destination[] | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const busy = store.saveState === 'saving';

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let current = true;
    async function load() {
      try {
        if (!supabase) throw new Error('Chưa kết nối Album đội.');
        const { data, error } = await supabase
          .from('team_albums')
          .select('id,title,kind,deleted_at')
          .is('deleted_at', null)
          .order('created_at', { ascending: false })
          .abortSignal(controller.signal);
        if (error) throw error;
        if (current) setAlbums(data);
      } catch (cause) {
        if (current)
          setError(
            controller.signal.aborted
              ? 'Tải danh sách album quá lâu.'
              : message(cause),
          );
      } finally {
        clearTimeout(timeout);
      }
    }
    void load();
    return () => {
      current = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = String(
      new FormData(event.currentTarget).get('title') || '',
    ).trim();
    if (!title || busy) return;
    await store.write(async () => {
      const album = await rpc<TeamAlbum>('save_team_album', {
        p_id: null,
        p_expected_version: null,
        p_patch: { title, kind: 'badminton' },
      });
      setAlbums([album]);
    }, 'Đã tạo album');
  }

  if (albums?.length) {
    const target =
      albums.find((album) => album.kind === 'badminton') ?? albums[0];
    return (
      <AlbumUploadDialog
        albumId={target.id}
        albums={albums}
        write={store.write}
        online={store.online}
        onClose={onClose}
      />
    );
  }
  return (
    <Modal
      title={albums ? 'Tạo album đầu tiên' : 'Thêm ảnh'}
      onClose={onClose}
      locked={busy}
    >
      {error ? (
        <>
          <p className="form-error" role="alert">
            {error}
          </p>
          <button
            className="btn btn-soft"
            onClick={() => {
              setError('');
              setAttempt(attempt + 1);
            }}
          >
            Thử lại
          </button>
        </>
      ) : albums ? (
        <form onSubmit={create}>
          <p className="form-intro">
            Ảnh trong album này sẽ hiển thị công khai trên Album đội và Lịch
            đánh.
          </p>
          <label className="field">
            Tên album
            <input
              name="title"
              required
              maxLength={120}
              pattern=".*\S.*"
              defaultValue="Khoảnh khắc trên sân"
            />
          </label>
          {store.saveState === 'error' && (
            <p className="form-error" role="alert">
              {store.notice}
            </p>
          )}
          <div className="form-actions">
            <button className="btn btn-dark" disabled={!store.online || busy}>
              {busy ? 'Đang tạo…' : 'Tạo album và chọn ảnh'}
            </button>
          </div>
        </form>
      ) : (
        <p role="status">Đang tải danh sách album…</p>
      )}
    </Modal>
  );
}
