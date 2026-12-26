const first = 'Easy';
const second = 'Badminton';
export const brandName = first + second;

export function ClubBrand({
  tet,
  footer = false,
  onHome,
}: {
  tet?: boolean;
  footer?: boolean;
  onHome: () => void;
}) {
  return (
    <a
      className={footer ? 'footer-brand' : 'club-wordmark'}
      href="#schedule"
      aria-label={brandName}
      onClick={(event) => {
        event.preventDefault();
        onHome();
      }}
    >
      <img
        src={tet ? '/images/tet-shuttle.svg' : '/shuttle.svg'}
        width={footer ? 48 : 42}
        height={footer ? 48 : 42}
        alt=""
      />
      <span className="brand-word">
        <span>{first}</span>{second}
      </span>
    </a>
  );
}

export function ShuttleTrail() {
  return (
    <svg
      className="shuttle-trail"
      viewBox="0 0 220 132"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M2 112C59 132 125 114 110 84C101 65 73 78 88 96C106 118 156 93 175 52"
        strokeWidth="1.8"
        strokeDasharray="4 6"
        opacity=".76"
      />
      <g transform="translate(185 31) rotate(34)" strokeWidth="2.6">
        <path d="M-10-12a10 10 0 0 1 20 0v2h-20Z" fill="currentColor" />
        <path d="M-10-5h20l10 29-10-3-10 6-10-6-10 3Z" />
        <path d="M-5-5l-5 26M0-5v32M5-5l5 26M-13 5q13 5 26 0" />
      </g>
      <path d="m138 33 3 8 8 3-8 3-3 8-3-8-8-3 8-3ZM198 63l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM52 86l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="currentColor" stroke="none" />
    </svg>
  );
}
