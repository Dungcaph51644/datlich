import React from 'react';

const ink = '#081744';
const sides = [-1, 1];
const lamps = Array.from({ length: 12 }, (_, i) => i);
const stars = Array.from({ length: 36 }, (_, i) => i);

export function SmashArena() {
  return (
    <g>
      <defs>
        <linearGradient id="cc-floor" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#137dd6" />
          <stop offset=".19" stopColor="#1643be" />
          <stop offset=".51" stopColor="#101f70" />
          <stop offset="1" stopColor="#060e37" />
        </linearGradient>
        <linearGradient id="cc-beam" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#88faff" stopOpacity=".62" />
          <stop offset="1" stopColor="#52abff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="cc-light">
          <stop stopColor="#fff" />
          <stop offset=".2" stopColor="#9effff" stopOpacity=".8" />
          <stop offset="1" stopColor="#0ddaff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cc-pool">
          <stop stopColor="#72ffff" stopOpacity=".65" />
          <stop offset="1" stopColor="#11beff" stopOpacity="0" />
        </radialGradient>
        <pattern
          id="cc-net"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0H10V10" fill="none" stroke="#aeecff" strokeWidth="1.2" />
        </pattern>
        <pattern
          id="cc-stands"
          width="89"
          height="35"
          patternUnits="userSpaceOnUse"
        >
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((i) => (
            <circle
              key={i}
              cx={4 + ((i * 39) % 81)}
              cy={3 + ((i * 23) % 29)}
              r={(i % 3) * 0.65 + 1}
              fill={
                ['#adffff', '#a5b6ff', '#72aaff', '#ffc776', '#52e6ff'][i % 5]
              }
            />
          ))}
        </pattern>
      </defs>

      <g opacity=".44">
        <path d="M-1800-180Q0 166 1800-180V130H-1800Z" fill="#051041" />
        <path
          d="M-1800-153Q0 174 1800-153L1800 125H-1800Z"
          fill="url(#cc-stands)"
        />
        <path
          d="M-1800-180Q0 166 1800-180M-1800-174Q0 172 1800-174"
          stroke="#42beff"
          strokeWidth="2"
          fill="none"
        />
      </g>
      <rect x="-1800" y="125" width="3600" height="780" fill="url(#cc-floor)" />
      <path
        d="M-1800 125H1800M-1800 158H1800M-1800 242H1800M0 125V158M0 242V905"
        stroke="#7bdefe"
        strokeWidth="3"
        fill="none"
        opacity=".68"
      />
      {sides.map((side) => (
        <g key={side} transform={'scale(' + side + ' 1)'}>
          <path
            d="M149 125L1227 705M189 125L1480 705"
            stroke="#97f7ff"
            strokeWidth="4"
            opacity=".72"
          />
          <path
            d="M151 125L1229 705"
            stroke="#4eeaff"
            strokeWidth="17"
            opacity=".15"
          />
          <path d="M0 114L1800 68L1800 89L0 119Z" fill="#063b88" />
          <path d="M0 114L1800 68" stroke="#1fe9ff" strokeWidth="3" />
        </g>
      ))}
      <ellipse cy="189" rx="289" ry="68" fill="url(#cc-pool)" />
      <g opacity=".68">
        <path
          d="M-375 53Q0 76 375 53L375 105Q0 124-375 105Z"
          fill="url(#cc-net)"
        />
        <path
          d="M-375 53Q0 76 375 53"
          stroke="#d3ffff"
          strokeWidth="5"
          fill="none"
        />
        {sides.map((side) => (
          <path
            key={side}
            d={'M' + side * 375 + ' 46v110'}
            stroke="#fff5a7"
            strokeWidth="7"
          />
        ))}
      </g>
      {sides.map((side) => (
        <g key={side} transform={'scale(' + side + ' 1)'}>
          <g data-part={side === 1 ? 'rightBank' : 'leftBank'}>
            <path
              d="M-57 0L55 0L123 527H-467Z"
              fill="url(#cc-beam)"
              opacity=".56"
            />
            <path
              d="M-53 0L-31 0L-119 435H-241ZM29 0L49 0L24 483H-69Z"
              fill="url(#cc-beam)"
              opacity=".48"
            />
            <g transform="rotate(17)">
              <rect
                x="-64"
                y="-20"
                width="128"
                height="40"
                rx="10"
                fill="#0b2368"
                stroke="#368eff"
                strokeWidth="3"
              />
              <ellipse rx="134" ry="72" fill="url(#cc-light)" />
              {lamps.map((i) => (
                <circle
                  key={i}
                  cx={-50 + (i % 6) * 20}
                  cy={i < 6 ? -8 : 8}
                  r="6.6"
                  fill="white"
                  stroke="#a2faff"
                  strokeWidth="1.5"
                />
              ))}
            </g>
          </g>
        </g>
      ))}
      <g>
        {stars.map((i) => (
          <circle
            key={i}
            cx={((i * 137) % 871) - 428}
            cy={132 - ((i * 123) % 544)}
            r={0.9 + (i % 4) * 0.48}
            fill={i % 3 ? '#a2faff' : '#fff592'}
            opacity={0.28 + (i % 6) * 0.09}
          />
        ))}
      </g>
    </g>
  );
}

export function Callouts() {
  return (
    <>
      <defs>
        <path id="cc-flare" d="M0-15L3-3L12 0L3 3L0 15L-3 3L-12 0L-3-3Z" />
      </defs>
      <g
        data-part="call"
        textAnchor="middle"
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        <path d="M-174 47L174 34L150 45L-127 56Z" fill="#01e2ff" />
        <g
          transform="skewX(-11)"
          stroke={ink}
          strokeWidth="9"
          fontSize="49"
          fontWeight="900"
          letterSpacing="-2.5"
        >
          <text y="-19" fill="white" fontSize="36">
            NÉ RA,
          </text>
          <text y="33" fill="#edff46">
            ĐỂ TỚ GÁNH!
          </text>
        </g>
        <use href="#cc-flare" x="-110" y="-19" fill="#fff054" />
        <use href="#cc-flare" x="132" y="-33" fill="white" />
        <path d="M-186-7L-155 2L-196 1ZM197 5L152 10L175 2Z" fill="#e9ff51" />
      </g>
      <g data-part="bubble" strokeLinejoin="round">
        <path
          d="M-154-45H154Q183-45 183-14V14Q183 45 151 45H27L-5 71L0 45H-154Q-183 45-183 15V-15Q-183-45-154-45Z"
          transform="translate(2 6)"
          fill="#1ee2df"
          stroke={ink}
          strokeWidth="8"
        />
        <path
          d="M-154-45H154Q183-45 183-14V14Q183 45 151 45H27L-5 71L0 45H-154Q-183 45-183 15V-15Q-183-45-154-45Z"
          fill="white"
          stroke={ink}
          strokeWidth="5"
        />
        <text
          textAnchor="middle"
          y="10"
          fill={ink}
          fontSize="30"
          fontWeight="900"
          letterSpacing="-1"
        >
          Kính vẫn ổn chứ?
        </text>
        <use href="#cc-flare" x="-194" y="25" fill="#ffe955" />
        <use href="#cc-flare" x="190" y="-41" fill="#ffe955" />
      </g>
    </>
  );
}

export function ShuttleAndTrail() {
  return (
    <>
      <g data-part="trail" fill="none" strokeLinecap="round">
        <path
          data-part="sweepGlow"
          stroke="#00eaff"
          strokeWidth="46"
          opacity=".26"
        />
        <path data-part="sweep" stroke="#8dfbff" strokeWidth="15" />
        <path data-part="sweepCore" stroke="#fff" strokeWidth="6" />
      </g>
      <defs>
        <radialGradient id="cc-bloom">
          <stop stopColor="white" />
          <stop offset=".15" stopColor="#dfffff" stopOpacity=".93" />
          <stop offset=".37" stopColor="#61ecff" stopOpacity=".53" />
          <stop offset="1" stopColor="#2573fd" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cc-streak">
          <stop stopColor="#64adff" stopOpacity="0" />
          <stop offset=".35" stopColor="#79f3ff" />
          <stop offset=".5" stopColor="white" />
          <stop offset=".65" stopColor="#79f3ff" />
          <stop offset="1" stopColor="#64adff" stopOpacity="0" />
        </linearGradient>
        <g id="cc-glint">
          <ellipse rx="300" ry="21" fill="url(#cc-bloom)" />
          <path d="M-344 0L0-3L344 0L0 3Z" fill="url(#cc-streak)" />
          <path d="M-183 7H175" stroke="url(#cc-streak)" strokeWidth="1.5" />
        </g>
      </defs>
      <g data-part="flare">
        <circle r="115" fill="url(#cc-bloom)" />
        <use href="#cc-glint" />
        <path
          d="M-98 28L-16-1L-60-45L-5-16L11-92L13-13L91-41L21 2L68 37L4 15L-11 74L-14 13Z"
          fill="#fff9d4"
        />
        <g stroke="#fff3a9" strokeLinecap="round">
          {lamps.map((i) => (
            <path
              key={i}
              transform={'rotate(' + (i * 30 + (i % 3) * 5) + ')'}
              strokeWidth={1 + (i % 3)}
              d={'M0 ' + (63 + (i % 5) * 8) + 'l-4 ' + (18 + (i % 4) * 9)}
            />
          ))}
        </g>
      </g>
      <g data-part="projectile" className="mascot-smash-projectile">
        <path
          data-part="tail"
          d="M-13 0L-34-142L-15-88L-9-217L9-119L22-172L15 0Z"
          fill="url(#cc-streak)"
        />
        <g data-part="fan">
          {lamps.map((i) => (
            <g
              key={i}
              transform={'rotate(' + i * 30 + ')'}
              stroke={ink}
              strokeWidth="1.35"
            >
              <path
                d="M-4-8L-9-36Q0-42 10-38L7-28L9-27L4-8Z"
                fill="url(#cc-white)"
              />
              <path d="M0-9V-33" stroke="#77abd3" />
            </g>
          ))}
          <circle r="22" stroke="#316cba" strokeWidth="1.8" />
        </g>
        <g
          data-part="skirt"
          fill="url(#cc-white)"
          stroke={ink}
          strokeWidth="2"
          strokeLinejoin="round"
        >
          {[-2, -1, 0, 1, 2].map((i) => (
            <g key={i} transform={'rotate(' + i * 10 + ')'}>
              <path d="M-3-6L-9-47Q-8-63 0-66Q8-63 9-47L3-6Z" />
              <path d="M0-9V-56" stroke="#77abd3" strokeWidth="1.6" />
            </g>
          ))}
          <path
            d="M-21-36Q0-29 21-36M-17-26Q0-21 17-26"
            stroke="#4976bd"
            fill="none"
          />
        </g>
        <g>
          <g data-part="corkSide">
            <path
              d="M-13-12H13V1C13 17-13 17-13 1Z"
              fill="url(#cc-cork)"
              stroke={ink}
              strokeWidth="2.5"
            />
            <path d="M-13-10H13" stroke="#196bde" strokeWidth="5" />
          </g>
          <g data-part="corkFront">
            <circle r="15" fill="#196bde" stroke={ink} strokeWidth="2.4" />
          </g>
          <ellipse
            data-part="tip"
            rx="11"
            ry="10"
            fill="url(#cc-cork)"
            cy="0"
          />
        </g>
      </g>
    </>
  );
}

// Fractures stay anchored to the lens. Each spoke shares exact junctions
// with its neighbours. Build the geometry once, then reveal it radially.
function fracturedLens() {
  const angles = [
    2, 19, 51, 76, 91, 123, 138, 162, 196, 209, 231, 247, 281, 303, 335,
  ];
  const spokes = angles.map((degrees, i) =>
    [17, 42, 79, 123, 199, 302, 487, 880].map((distance, j) => {
      const a = ((degrees + 5 * Math.sin(i * 13 + j * 8)) * Math.PI) / 180;
      const r = distance * (1 + 0.19 * Math.sin(i * 5 + j * 2));
      return [Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a))].join(
        ' ',
      );
    }),
  );
  let rays = '',
    splinters = '',
    facets = '';
  spokes.forEach((ray, i) => {
    const next = spokes[(i + 1) % spokes.length];
    rays += 'M' + ray.slice(0, i % 4 === 1 ? 6 : 8).join('L');
    for (let j = 0; j < 5; j++) {
      if (j > 0 && (i + 2 * j) % 5 < j) continue;
      const end = next[j + ((i + j) % 4 === 0 ? 1 : 0)];
      splinters += 'M' + ray[j] + 'L' + end;
      if ((i + j) % 3 === 1)
        facets += 'M' + ray[j] + 'L' + end + 'L' + ray[j + 1] + 'Z';
    }
    const branch = i % 2 === 0 ? 3 : 4;
    splinters += 'M' + ray[branch] + 'L' + next[branch + 1];
  });
  return { rays, splinters, facets };
}

const cracks = fracturedLens();

export function SmashGlass() {
  return (
    <g className="mascot-smash-glass">
      <defs>
        <clipPath id="cc-crack-spread">
          <circle data-part="crackFront" r="0" />
        </clipPath>
        <linearGradient id="cc-reflection" x1="0" x2="1" y1="0" y2=".85">
          <stop stopColor="#ecfdff" stopOpacity=".96" />
          <stop offset=".42" stopColor="#b6fbff" stopOpacity=".48" />
          <stop offset=".48" stopColor="white" stopOpacity=".91" />
          <stop offset=".54" stopColor="#56bcff" stopOpacity=".15" />
          <stop offset="1" stopColor="#bffbff" stopOpacity=".8" />
        </linearGradient>
        <radialGradient
          id="cc-edges"
          gradientUnits="userSpaceOnUse"
          cx="0"
          cy="0"
          r="530"
        >
          <stop stopColor="white" />
          <stop offset=".38" stopColor="#c6fcff" />
          <stop offset="1" stopColor="#65d1ff" stopOpacity=".35" />
        </radialGradient>
      </defs>
      <g
        data-part="glass"
        clipPath="url(#cc-crack-spread)"
        strokeLinejoin="bevel"
      >
        <path d={cracks.facets} fill="url(#cc-reflection)" opacity=".46" />
        <path
          d={cracks.rays}
          stroke="#031335"
          strokeWidth="4.5"
          opacity=".6"
          transform="translate(1 1)"
        />
        <path d={cracks.rays} stroke="url(#cc-edges)" strokeWidth="2.45" />
        <path
          d={cracks.splinters}
          stroke="url(#cc-edges)"
          strokeWidth="1.55"
          opacity=".84"
        />
        <path
          d="M-17-4L-28-30L-5-17L16-26L22-9L44-5L14 9L6 26L-13 17L-22 22Z"
          fill="#b5edff"
          stroke="white"
          strokeWidth="3"
          fillOpacity=".36"
        />
      </g>
      <g data-part="shockwave" stroke="#d4ffff">
        <circle r="140" strokeWidth="3" />
        <circle r="132" strokeWidth="7" opacity=".26" />
      </g>
      <g data-part="burst">
        <circle r="233" fill="url(#cc-bloom)" />
        <use href="#cc-glint" transform="scale(1.6 2)" />
      </g>
      <g data-part="sparks">
        {stars.map((i) => (
          <g key={i} data-spark={i}>
            {i % 4 === 0 ? (
              <use href="#cc-flare" fill="#fff9ca" />
            ) : (
              <>
                <path
                  d={i % 2 ? 'M-9-13L6-23L12-1L-4 24Z' : 'M-13-11L17-19L-3 20Z'}
                  stroke="#d0ffff"
                  strokeWidth="1.25"
                  fill="url(#cc-reflection)"
                />
                <path
                  d={i % 2 ? 'M-9-13L12-1L6-23Z' : 'M-13-11L17-19L2-8Z'}
                  fill="white"
                  opacity=".87"
                />
              </>
            )}
          </g>
        ))}
      </g>
    </g>
  );
}
