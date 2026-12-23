import React from 'react';
import { RACKET_LENGTH } from './smashMotion';

const ink = '#101e4e';

function Shoe({ side }: { side: 'left' | 'right' }) {
  return (
    <g data-part={side + 'Shoe'} stroke={ink} strokeWidth="3.5">
      <path
        d="M-14 0Q-14-11 0-12L9-10Q25-10 27 2Q26 10 19 10H-11Q-17 8-14 0"
        fill="url(#cc-white)"
      />
      <path
        d="M-14 2Q4 6 26 1Q30 11 18 11H-9Q-17 11-14 2"
        fill="#88caff"
        strokeWidth="2.5"
      />
      <path d="M-9-5L1 1L9-7" stroke="#2254e9" strokeWidth="5" />
      <path d="M11-9L9-5M16-8L14-4" stroke="#f77930" strokeWidth="2.5" />
    </g>
  );
}

function Racket() {
  return (
    <g data-part="racket">
      <path d="M0 13V-73" stroke={ink} strokeWidth="9" />
      <path d="M0-8V-72" stroke="#a3c8ff" strokeWidth="4" />
      <path d="M0-19V-38" stroke="#faff51" strokeWidth="4" />
      <path d="M0 19V-17" stroke={ink} strokeWidth="16" />
      <path d="M0 18V-17" stroke="#fa7547" strokeWidth="10" />
      <path d="M-4 12L4 8M-4 4L4 0M-4-4L4-8" stroke="#ffe875" strokeWidth="2" />
      <g transform={'translate(0 -' + RACKET_LENGTH + ')'}>
        <ellipse
          rx="34"
          ry="44"
          fill="#22aafa"
          fillOpacity=".26"
          stroke={ink}
          strokeWidth="12"
        />
        <ellipse
          rx="33"
          ry="43"
          fill="url(#cc-strings)"
          stroke="url(#cc-rim)"
          strokeWidth="6"
        />
        <path d="M-31-16Q-21-47 5-44" stroke="white" strokeWidth="3" />
        <path d="M-32 11L-28 22M32 11L28 22" stroke="#fa7e37" strokeWidth="7" />
        <path d="M-4 44H4" stroke="#fcffb3" strokeWidth="5" />
      </g>
      <path
        d="M-11-2Q-18-6-10-10Q1-16 10-8Q17-1 9 9Q-1 16-11 8Q-15 5-11-2"
        fill="url(#cc-white)"
        stroke={ink}
        strokeWidth="3.5"
      />
      <path d="M-11-2L-4 0M5-8Q-3-3 1 1" stroke="#4476bb" strokeWidth="2.3" />
    </g>
  );
}

function Plume({ angle, length }: { angle: number; length: number }) {
  return (
    <g transform={'rotate(' + angle + ') scale(1 ' + length + ')'}>
      <path
        d="M-10 2C-15-28-21-68-18-96Q-16-122 0-134Q17-127 19-96L19-82L13-74L19-77C20-43 12-13 10 3Z"
        fill="url(#cc-white)"
        stroke={ink}
        strokeWidth="4"
      />
      <path d="M1-128Q16-113 13-88L7-84Q13-110 1-128" fill="white" />
      <path
        d="M0-110L0-4M-11-91L0-78L9-88M-10-63L0-53L12-65M-8-35L0-26L9-35"
        stroke="#79aee1"
        strokeWidth="2.6"
      />
      <path d="M-5-127Q-16-112-15-95" stroke="#d5fcff" strokeWidth="4" />
    </g>
  );
}

function Eyes() {
  return (
    <>
      <g className="shuttle-angry-face" data-part="focus">
        {[-1, 1].map((side) => (
          <g key={side} transform={'translate(' + side * 24 + ' 4)'}>
            <ellipse
              rx="11.5"
              ry="14"
              fill="white"
              stroke={ink}
              strokeWidth="3"
            />
            <g data-part={side === -1 ? 'leftEye' : 'rightEye'}>
              <ellipse rx="8.5" ry="11" fill={ink} />
              <path d="M-6 5Q0 15 6 5Q0 8-6 5" fill="#1485e8" />
              <circle cx="-3" cy="-5" r="3.3" fill="white" />
              <circle cx="3" cy="2" r="1.8" fill="#a1edff" />
            </g>
            <path
              d={side === -1 ? 'M-15-16Q-9-16 13-6' : 'M-13-6Q9-16 15-16'}
              stroke={ink}
              strokeWidth="6"
            />
          </g>
        ))}
        <path
          d="M-12 25Q-6 17 10 20L14 28Q3 34-11 31Z"
          fill="white"
          stroke={ink}
          strokeWidth="3"
        />
        <path d="M-10 27L12 24" stroke="#8e6076" strokeWidth="1.7" />
      </g>
      <g data-part="shock" fill={ink} opacity="0">
        {[-23, 23].map((x) => (
          <g key={x} transform={'translate(' + x + ' 4)'}>
            <ellipse
              rx="14"
              ry="16"
              stroke={ink}
              strokeWidth="3.4"
              fill="white"
            />
            <circle r="4" />
          </g>
        ))}
        <ellipse cy="28" rx="9" ry="10" />
        <path d="M-6 32Q0 26 6 32Q0 40-6 32" fill="#fb7178" />
        <path
          d="M64-14Q41 10 59 11Q77 13 64-14"
          fill="#68e9ff"
          stroke={ink}
          strokeWidth="3"
        />
        <path d="M61-3l-2 4" stroke="white" strokeWidth="3" />
      </g>
      <g data-part="grin" opacity="0">
        <ellipse cx="-24" cy="4" rx="9.5" ry="12.5" fill={ink} />
        <circle cx="-27" cy="-1" r="3.6" fill="white" />
        <path
          d="M14 7Q24-7 35 5M-33-12L-23-14M19-11L27-14"
          stroke={ink}
          strokeWidth="5"
        />
        <path
          d="M-15 20Q0 24 16 16Q14 37 1 37Q-11 36-15 20"
          stroke={ink}
          strokeWidth="3"
          fill="#651946"
        />
        <path d="M-8 30Q1 25 10 28Q4 39-8 30" fill="#ff8190" />
        <path
          d="M43-23L46-11L57-8L46-5L43 7L40-5L29-8L40-11Z"
          fill="#fff742"
          stroke={ink}
          strokeWidth="2"
        />
      </g>
    </>
  );
}

/** Independent joints are in court units; only the body rotates around the face. */
export function SmashPlayer() {
  return (
    <g
      className="mascot-smash-actor"
      data-part="actor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id="cc-white" x1="0" y1=".1" x2=".54" y2="1">
          <stop stopColor="#d1f9ff" />
          <stop offset=".22" stopColor="#ffffff" />
          <stop offset=".54" stopColor="#f2fbff" />
          <stop offset=".85" stopColor="#abcdfb" />
          <stop offset="1" stopColor="#6f95dc" />
        </linearGradient>
        <radialGradient id="cc-cork" cx=".39" cy=".32" r=".74">
          <stop stopColor="#fffef3" />
          <stop offset=".63" stopColor="#fff4cf" />
          <stop offset=".84" stopColor="#ffcb94" />
          <stop offset="1" stopColor="#e58e7b" />
        </radialGradient>
        <linearGradient id="cc-band" x1=".08" y1="0" x2=".97" y2=".2">
          <stop stopColor="#047889" />
          <stop offset=".42" stopColor="#13bc93" />
          <stop offset="1" stopColor="#035c7d" />
        </linearGradient>
        <linearGradient id="cc-rim" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fcffaf" />
          <stop offset=".5" stopColor="#edff36" />
          <stop offset="1" stopColor="#64f6b4" />
        </linearGradient>
        <pattern
          id="cc-strings"
          width="7.5"
          height="7.5"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 0H7.5V7.5"
            stroke="#deffff"
            strokeWidth="1.6"
            fill="none"
          />
        </pattern>
      </defs>
      <g fill="none">
        <path data-part="legs" stroke={ink} strokeWidth="12" />
      </g>
      <Shoe side="left" />
      <Shoe side="right" />
      <g data-part="body">
        <g data-part="ribbons">
          <path
            d="M-48-27C-80-59-89-17-134-58L-126-35L-145-34C-103 6-80-32-55-17Z"
            fill="#ff7738"
            stroke={ink}
            strokeWidth="4"
          />
          <path
            d="M-51-29Q-104-41-123-2L-105-4L-103 8Q-85-13-52-17Z"
            fill="url(#cc-rim)"
            stroke={ink}
            strokeWidth="4"
          />
        </g>
        <g data-part="balance">
          <path
            d="M-47 7Q-75 22-91-7"
            stroke={ink}
            strokeWidth="14"
            fill="none"
          />
          <path
            d="M-82-8Q-79-24-89-20Q-94-31-101-21Q-114-22-109-8Q-105 4-90 4Z"
            stroke={ink}
            strokeWidth="3.5"
            fill="url(#cc-white)"
          />
          <path d="M-87-7L-97-11" stroke="#76a6d8" strokeWidth="2" />
        </g>
        <path data-part="arm" stroke={ink} strokeWidth="15" fill="none" />
        <g data-part="plumes">
          <g transform="translate(0 -32)">
            {[-46, 46, -30, 30, -15, 15, 0].map((angle) => (
              <Plume
                key={angle}
                angle={angle}
                length={1 - Math.abs(angle) * 0.004}
              />
            ))}
          </g>
          <path
            d="M-64-73Q0-45 64-73M-55-59Q0-35 55-59"
            stroke="#6086cb"
            strokeWidth="3"
            fill="none"
          />
          <path
            d="M-62-74Q0-48 62-74"
            stroke="white"
            strokeWidth="2"
            fill="none"
          />
        </g>
        <Racket />
        <path
          d="M-55-37Q0-47 55-37L60-3C65 70-64 70-60-3Z"
          fill="url(#cc-cork)"
          stroke={ink}
          strokeWidth="5"
        />
        <path
          d="M-53-12Q-56 16-37 29"
          fill="none"
          stroke="#fffffa"
          strokeWidth="5"
        />
        <path
          d="M-55-49Q-3-40 55-49Q61-48 62-29L60-19Q-4-8-60-19L-62-29Q-62-45-55-49Z"
          fill="url(#cc-band)"
          stroke={ink}
          strokeWidth="4.5"
        />
        <path
          d="M-57-41Q0-32 57-41M-57-28Q0-18 57-28"
          stroke="#eaff51"
          strokeWidth="3"
          fill="none"
        />
        <path
          d="M0-47L-11-30L-2-31L-6-17L12-36L3-35L8-47Z"
          fill="#fbff58"
          stroke={ink}
          strokeWidth="2"
        />
        <g data-part="features">
          {[-40, 40].map((x) => (
            <g key={x} transform={'translate(' + x + ' 18)'}>
              <ellipse rx="11" ry="6" fill="#ff9296" />
              <path d="M-4 2L-1-2M2 2L5-2" stroke="#ffccd1" strokeWidth="2" />
            </g>
          ))}
          <Eyes />
        </g>
      </g>
    </g>
  );
}
