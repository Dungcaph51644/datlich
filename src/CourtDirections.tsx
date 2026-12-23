import React from 'react';
import { Navigation } from 'lucide-react';
import type { CourtSession } from './types';

type Location = Pick<CourtSession, 'venue' | 'address' | 'maps_url'>;

// Shared map pins can point to a particular entrance. Keep those links intact.
function savedMap(value: string) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port)
      return;
    const { hostname, pathname } = url;
    if (hostname === 'maps.app.goo.gl' && pathname.length > 1) return url.href;
    if (hostname === 'goo.gl' && pathname.startsWith('/maps/')) return url.href;
    if (/^maps\.google\.(com|com\.vn|[a-z]{2}|co\.[a-z]{2})$/.test(hostname))
      return url.href;
    if (
      /^(www\.)?google\.(com|com\.vn|[a-z]{2}|co\.[a-z]{2})$/.test(hostname) &&
      /^\/maps(\/|$)/.test(pathname)
    )
      return url.href;
  } catch {
    // Old rows can contain incomplete URLs. Use the court name and address.
  }
}

export function courtDirections({ maps_url, venue, address }: Location) {
  const pin = savedMap(maps_url);
  if (pin) return pin;
  const destination = [venue?.trim(), address?.trim()]
    .filter(Boolean)
    .join(', ');
  return destination
    ? 'https://www.google.com/maps/dir/?api=1&destination=' +
        encodeURIComponent(destination)
    : '';
}

export function CourtDirections({ session }: { session: Location }) {
  const href = courtDirections(session);
  if (!href) return null;
  return (
    <a
      className="court-directions"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={
        'Chỉ đường đến ' +
        (session.venue || session.address) +
        ' trên Google Maps'
      }
    >
      <Navigation size={14} fill="currentColor" aria-hidden /> Chỉ đường
    </a>
  );
}
