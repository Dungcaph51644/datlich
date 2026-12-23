import React, { lazy, Suspense, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Camera,
  ImagePlus,
  RefreshCw,
  Sparkle,
} from 'lucide-react';
import { albumPhotoUrl } from './albumMedia';
import type { AlbumPhoto } from './albumTypes';
import { configured, supabase } from './lib';
import { navigateRoute } from './navigation';
import {
  subscribeToAlbum,
  useAlbumFeed,
  type AlbumTransport,
} from './useTeamAlbum';

const MomentDialogs = lazy(() =>
  Promise.all([import('./MomentDialogs'), import('./album.css')]).then(
    ([module]) => module,
  ),
);

const recentPhotos: AlbumTransport<AlbumPhoto[]> = {
  configured,
  subscribe: subscribeToAlbum,
  async load() {
    // Specify the photo -> album FK because the album also has a cover -> photo FK.
    const { data, error } = await supabase!
      .from('team_album_photos')
      .select('*, team_albums!team_album_photos_album_id_fkey!inner(id)')
      .is('deleted_at', null)
      .is('team_albums.deleted_at', null)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(2)
      .abortSignal(AbortSignal.timeout(15000));
    if (error) throw error;
    return data as AlbumPhoto[];
  },
};

export type MomentPanel =
  | { type: 'upload' }
  | { type: 'view'; id: string }
  | { type: 'trash'; photo: AlbumPhoto };

export function RecentMoments({
  api = recentPhotos,
  photoUrl = albumPhotoUrl,
}: {
  api?: AlbumTransport<AlbumPhoto[]>;
  photoUrl?: (path: string) => string;
}) {
  const store = useAlbumFeed(api);
  const [panel, setPanel] = useState<MomentPanel | null>(null);
  const upload = () => setPanel({ type: 'upload' });
  const failed = !!store.error && !store.data;
  const addDisabled =
    !store.online || store.saveState === 'saving' || store.loading;
  const label = failed ? 'Thử tải lại ảnh' : 'Thêm ảnh';
  return (
    <>
      <div className="moment-actions">
        <button
          className="moment-album"
          title="Xem Album đội"
          onClick={() => navigateRoute({ page: 'album' })}
        >
          <Camera size={14} aria-hidden /> Khoảnh khắc gần đây
          <ArrowUpRight size={13} aria-hidden />
        </button>
        <button
          className="moment-add"
          aria-label={label}
          title={store.online ? label : 'Cần kết nối mạng để thêm ảnh'}
          disabled={addDisabled}
          onClick={failed ? () => void store.reload() : upload}
        >
          {failed ? (
            <RefreshCw size={15} aria-hidden />
          ) : (
            <ImagePlus size={15} aria-hidden />
          )}
          <span>{label}</span>
        </button>
      </div>
      <div
        className="moment-bunny"
        role="group"
        aria-label="Ảnh gần đây của đội"
      >
        <Sparkle
          className="moment-star"
          size={13}
          fill="currentColor"
          aria-hidden
        />
        {[0, 1].map((index) => {
          const photo = store.data?.[index];
          const src = photo && photoUrl(photo.thumbnail_path);
          const title = photo
            ? 'Xem ảnh ' + (photo.caption || photo.filename)
            : store.loading
              ? 'Đang tải ảnh'
              : failed ? label : 'Thêm ảnh vào tai ' + (index === 0 ? 'trái' : 'phải');
          return (
            <button
              className="moment-ear"
              key={photo?.id ?? index}
              title={title}
              aria-label={title}
              aria-haspopup="dialog"
              disabled={!photo && addDisabled}
              onClick={() => {
                if (photo) setPanel({ type: 'view', id: photo.id });
                else if (failed) void store.reload();
                else upload();
              }}
            >
              {src ? (
                <img
                  key={src}
                  src={src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  fetchPriority="low"
                  onError={(event) => {
                    event.currentTarget.hidden = true;
                  }}
                />
              ) : null}
            </button>
          );
        })}
        <span className="moment-face" aria-hidden="true">
          <svg width="44" height="19" viewBox="0 0 44 19" fill="none">
            <ellipse cx="6" cy="14" rx="5" ry="2.6" fill="#ffadc3" />
            <ellipse cx="38" cy="14" rx="5" ry="2.6" fill="#ffadc3" />
            <g fill="#172951">
              <ellipse cx="10" cy="8" rx="2" ry="3" />
              <ellipse cx="34" cy="8" rx="2" ry="3" />
            </g>
            <path
              d="M18 12q1 4 4 0q3 4 4 0"
              stroke="#172951"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path d="M19.5 9q2.5-2 5 0L22 12Z" fill="#f7769c" />
          </svg>
        </span>
      </div>
      {panel &&
        createPortal(
          <Suspense
            fallback={
              <div className="moment-loading" role="status">
                Đang mở ảnh…
              </div>
            }
          >
            <MomentDialogs
              panel={panel}
              setPanel={setPanel}
              store={store}
              photoUrl={photoUrl}
            />
          </Suspense>,
          document.body,
        )}
    </>
  );
}
