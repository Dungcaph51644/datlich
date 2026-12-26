import React, { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles } from 'lucide-react';
import { Modal } from './Modal';

const preference = 'club.tet-2027';

export function useTetTheme() {
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem(preference) !== 'off';
    } catch {
      return true;
    }
  });
  useLayoutEffect(() => {
    const root = document.documentElement;
    const bar = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    const savedColor = bar?.content;
    const savedIcon = icon?.href;
    if (enabled) {
      root.dataset.tet = '2027';
      if (bar) bar.content = '#82172a';
      if (icon) icon.href = '/images/tet-shuttle.svg';
    }
    return () => {
      delete root.dataset.tet;
      if (bar && savedColor) bar.content = savedColor;
      if (icon && savedIcon) icon.href = savedIcon;
    };
  }, [enabled]);
  function toggle() {
    try {
      localStorage.setItem(preference, enabled ? 'off' : 'on');
    } catch {
      // A blocked storage area still allows switching for the current page.
    }
    setEnabled(!enabled);
  }
  return [enabled, toggle] as const;
}

const wishes = [
  [
    'Khai vợt như ý',
    'Chúc bạn năm mới đập cầu trúng đích, bỏ nhỏ sát lưới, lên sân trận nào cũng có đồng đội ăn ý!',
  ],
  [
    'Lộc sức khỏe',
    'Chúc bạn đôi chân thật khỏe, cổ tay thật dẻo, cả năm đi đánh đều và về nhà vẫn đầy năng lượng!',
  ],
  [
    'Lộc đồng đội',
    'Chúc bạn luôn có người bọc lót trên sân, bạn đồng hành ngoài đời và cả hội rủ nhau đi ăn sau trận!',
  ],
  [
    'Cầu được ước thấy',
    'Chúc bạn năm mới đón được mọi đường cầu khó, gặp nhiều điều may và làm được những điều mình ấp ủ.',
  ],
  [
    'Xuân đầy tiếng cười',
    'Chúc bạn một năm vui như lúc cứu được pha cầu tưởng thua, ấm như buổi cả đội quây quần sau giờ đánh.',
  ],
  [
    'Hẹn là đủ đội',
    'Chúc bạn cứ rủ là đủ đôi, cứ đặt là có sân, cứ xách vợt ra cửa là gặp chuyện vui!',
  ],
];

export function LuckyEnvelope({ name }: { name?: string }) {
  const [index, setIndex] = useState<number | null>(null);
  return (
    <>
      <button
        type="button"
        className="tet-gift"
        title="Mở lì xì đầu xuân"
        aria-label="Mở lì xì đầu xuân"
        aria-haspopup="dialog"
        onClick={() => setIndex(Math.floor(Math.random() * wishes.length))}
      >
        <svg
          viewBox="0 0 40 40"
          width="36"
          height="36"
          fill="none"
          aria-hidden="true"
        >
          <g transform="rotate(-14 20 20)">
            <rect
              x="8"
              y="5"
              width="23"
              height="31"
              rx="4"
              fill="#ed3932"
              stroke="#ffce61"
              strokeWidth="1.7"
            />
            <path
              d="M9 10Q20 23 30 10V8Q29 6 27 6H12Q9 6 9 10"
              fill="#ff6f37"
              stroke="#ffd66c"
              strokeWidth="1.5"
            />
            <circle cx="19.5" cy="16" r="4.7" fill="#ffcf43" stroke="#fff1a8" />
            <path d="M17.5 16L19.5 14L21.5 16L19.5 18Z" fill="#cf421b" />
            <path
              d="M11 30Q15 34 19 31T28 30"
              stroke="#ffac42"
              strokeWidth="1.3"
            />
          </g>
          <path
            d="M32 1L33.5 6L38 8L33.5 9L32 14L30 9L26 8L30 6Z M6 19L7 22L10 23L7 24L6 27L5 24L2 23L5 22Z"
            fill="#fff2a3"
          />
        </svg>
      </button>
      {index !== null &&
        createPortal(
          <Modal
            title="Lì xì đầu xuân"
            onClose={() => setIndex(null)}
            protectUnsaved={false}
          >
            <div className="tet-card">
              <div className="tet-wish" aria-live="polite" aria-atomic="true">
                <span>Xuân Đinh Mùi · 2027</span>
                <h3>{wishes[index][0]}</h3>
                <strong>Gửi {name || 'tay vợt của hội'},</strong>
                <p>{wishes[index][1]}</p>
              </div>
              <button
                className="btn btn-lime"
                onClick={() => setIndex((index + 1) % wishes.length)}
              >
                <Sparkles size={17} /> Mở lời chúc khác
              </button>
            </div>
          </Modal>,
          document.body,
        )}
    </>
  );
}

// Paint only in the margins, underneath all club controls.
export function SpringDecor() {
  return (
    <div className="tet-decor" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}
