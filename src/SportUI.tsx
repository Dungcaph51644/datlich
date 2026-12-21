import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

export function scrollToClubSection(
  id: string,
  block: ScrollLogicalPosition = 'start',
) {
  const reduced =
    document.documentElement.dataset.motion === 'reduced' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches;
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block });
}

/** Only the visual preference lives on this device; club data stays on Supabase. */
export function useMotionPreference() {
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem('club-motion') !== 'reduced';
    } catch {
      return true;
    }
  });
  useEffect(() => {
    document.documentElement.dataset.motion = enabled ? 'full' : 'reduced';
    try {
      localStorage.setItem('club-motion', enabled ? 'full' : 'reduced');
    } catch {
      // Private browsing may disable preference storage.
    }
  }, [enabled]);
  return [enabled, setEnabled] as const;
}

export function MotionToggle({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      className="icon-btn motion-toggle"
      aria-label={
        enabled ? 'Giảm hiệu ứng chuyển động' : 'Bật hiệu ứng chuyển động'
      }
      aria-pressed={enabled}
      title={enabled ? 'Giảm hiệu ứng' : 'Bật hiệu ứng'}
      onClick={onToggle}
    >
      <Sparkles size={18} />
    </button>
  );
}

// Keep scrolling independent of React renders and avoid invalidating styles
// on the whole document for every frame.
export function useSportMotion(page: string, week: number, enabled: boolean) {
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.scroll-progress');
    const root = document.documentElement;
    if (!bar || !enabled) return;
    let frame = 0;
    const progress = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const range = root.scrollHeight - innerHeight;
        bar.style.transform = `scaleX(${range > 0 ? Math.max(0, Math.min(1, scrollY / range)) : 0})`;
      });
    };
    const visibility = () => {
      root.dataset.paused = String(document.hidden);
      if (!document.hidden) progress();
    };
    const resize =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(progress);
    resize?.observe(document.body);
    window.addEventListener('scroll', progress, { passive: true });
    window.addEventListener('resize', progress);
    document.addEventListener('visibilitychange', visibility);
    visibility();
    return () => {
      resize?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', progress);
      window.removeEventListener('resize', progress);
      document.removeEventListener('visibilitychange', visibility);
      delete root.dataset.paused;
      bar.style.transform = 'scaleX(0)';
    };
  }, [page, week, enabled]);
}
