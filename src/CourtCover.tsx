import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, CalendarDays, Pause, Play } from 'lucide-react';
import { scrollToClubSection } from './SportUI';
import { brandName } from './ClubBrand';

const standardCovers = [
  { image: 'smash', name: 'Mèo cam' },
  { image: 'bunny', name: 'Thỏ trắng' },
  { image: 'panda', name: 'Gấu trúc' },
  { image: 'duck', name: 'Vịt vàng' },
];
const tetCovers = [
  { image: 'tet-goat', name: 'Dê con đón xuân' },
  { image: 'tet-cat', name: 'Mèo cam du xuân' },
];
const intervalMs = 6000;
const pauseKey = 'club.cover.paused';

function nextCover(index: number, failed: number[], total: number) {
  for (let offset = 1; offset < total; offset++) {
    const next = (index + offset) % total;
    if (!failed.includes(next)) return next;
  }
  return null;
}

type Slides = {
  current: number | null;
  previous: number | null;
  loading: number | null;
  failed: number[];
};

export function CourtCover({
  tet = false,
  weekLabel,
  motionEnabled,
}: {
  tet?: boolean;
  weekLabel?: string;
  motionEnabled: boolean;
}) {
  const covers = tet ? tetCovers : standardCovers;
  const cover = useRef<HTMLDivElement>(null);
  const [slides, setSlides] = useState<Slides>({
    current: null,
    previous: null,
    loading: 0,
    failed: [],
  });
  const { current, previous, loading, failed } = slides;
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [paused, setPaused] = useState(() => {
    try {
      return localStorage.getItem(pauseKey) === '1';
    } catch {
      return false;
    }
  });
  const canPlay =
    motionEnabled && !reduced && covers.length - failed.length > 1;

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReduced(!!media?.matches);
    let inView = typeof IntersectionObserver === 'undefined';
    const updateVisibility = () => setVisible(inView && !document.hidden);
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            updateVisibility();
          });
    if (cover.current) observer?.observe(cover.current);
    updateMotion();
    updateVisibility();
    media?.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      observer?.disconnect();
      media?.removeEventListener('change', updateMotion);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  // Only request the next responsive image when its turn arrives. The timer
  // restarts after load, so a slow image still gets its full display time.
  useEffect(() => {
    if (!canPlay || paused || !visible || current === null || loading !== null)
      return;
    const timer = window.setTimeout(() => {
      setSlides((state) =>
        state.current === current && state.loading === null
          ? {
              ...state,
              loading: nextCover(current, state.failed, covers.length),
              previous: null,
            }
          : state,
      );
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [canPlay, paused, visible, current, loading, covers.length]);

  function togglePause() {
    if (!paused && current !== null)
      setSlides((state) => ({ ...state, loading: null }));
    setPaused(!paused);
    try {
      localStorage.setItem(pauseKey, paused ? '0' : '1');
    } catch {
      /* Keep the in-memory preference when storage is blocked. */
    }
  }

  function show(index: number) {
    setSlides((state) =>
      state.loading === index
        ? { ...state, previous: state.current, current: index, loading: null }
        : state,
    );
  }

  function skip(index: number) {
    setSlides((state) => {
      if (index !== state.loading && index !== state.current) return state;
      const failed = [...state.failed, index];
      const current = index === state.current ? null : state.current;
      return {
        current,
        previous: null,
        failed,
        loading:
          current === null ? nextCover(index, failed, covers.length) : null,
      };
    });
  }

  return (
    <div className="court-cover" ref={cover}>
      {covers.map(({ image }, i) => {
        if (i !== current && i !== loading && i !== previous) return null;
        const path = `/images/chibi-${image}`;
        return (
          <img
            key={image}
            alt=""
            data-cover={image}
            data-current={i === current || current === null}
            src={`${path}-768.webp`}
            srcSet={`${path}-768.webp 768w, ${path}-1600.webp 1600w`}
            sizes="(max-width: 700px) calc(100vw - 32px), (max-width: 1024px) 92vw, (max-width: 1440px) 57vw, 818px"
            width="1600"
            height="900"
            fetchPriority={current === null ? 'high' : 'auto'}
            onLoad={() => show(i)}
            onError={() => skip(i)}
            onTransitionEnd={() => {
              if (i === previous)
                setSlides((state) =>
                  state.previous === i ? { ...state, previous: null } : state,
                );
            }}
          />
        );
      })}
      <div className="court-copy">
        <span className="court-label">
          <i /> {tet ? 'Đinh Mùi 2027' : brandName}
        </span>
        <h1>
          {tet ? 'Khai xuân' : 'Hẹn nhau'}
          <br />
          <em>lên sân!</em>
        </h1>
        {weekLabel && (
          <p>
            <CalendarDays size={16} /> {weekLabel}
          </p>
        )}
        <button
          className="btn btn-lime"
          onClick={() => scrollToClubSection('weekly')}
        >
          Xem lịch tuần <ArrowDown size={17} />
        </button>
        {covers.length - failed.length > 1 && (
          <div
            className="cover-controls"
            role="group"
            aria-label="Ảnh bìa cầu lông"
          >
            {canPlay && (
              <button
                className="cover-play"
                aria-label={
                  paused ? 'Tiếp tục đổi ảnh bìa' : 'Tạm dừng đổi ảnh bìa'
                }
                onClick={togglePause}
              >
                {paused ? (
                  <Play size={13} fill="currentColor" />
                ) : (
                  <Pause size={13} fill="currentColor" />
                )}
              </button>
            )}
            {covers.map(
              ({ image, name }, i) =>
                !failed.includes(i) && (
                  <button
                    key={image}
                    className="cover-dot"
                    aria-label={'Ảnh bìa ' + name}
                    title={name}
                    aria-pressed={(current ?? loading) === i}
                    onClick={() =>
                      setSlides((state) => ({
                        ...state,
                        previous: null,
                        loading: i === state.current ? null : i,
                      }))
                    }
                  />
                ),
            )}
          </div>
        )}
      </div>
    </div>
  );
}
