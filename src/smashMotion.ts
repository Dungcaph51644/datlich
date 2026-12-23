// Court-space units. The floor is y = 194, y grows downwards and the lens is at (0, 0).
export const SMASH_DURATION_MS = 4800;
export const TAKEOFF = 1240;
export const CONTACT = 1960;
export const HOLD = 128;
export const IMPACT = 2550;
export const LANDING = CONTACT * 2 - TAKEOFF + HOLD;
export const RACKET_LENGTH = 110;
export const FLOOR = 194;
export type Point = { x: number; y: number };
export type LaunchPoint = Point & { size: number };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const unit = (t: number, from: number, to: number) =>
  Math.max(0, Math.min(1, (t - from) / (to - from)));
export const ease = (t: number, from: number, to: number) => {
  const u = unit(t, from, to);
  return u * u * (3 - 2 * u);
};

function offset(base: Point, degrees: number, length: number): Point {
  const angle = (degrees * Math.PI) / 180;
  return {
    x: base.x + length * Math.cos(angle),
    y: base.y + length * Math.sin(angle),
  };
}

// Joint angles are measured in the player's local coordinates. The wrist
// lags the elbow, then snaps forward as the player reaches the apex.
const poses = [
  // ms, lean, upper arm, forearm, racket, free hand, feather flex, scissor kick
  [0, -8, 12, -50, 24, 10, 0, 0],
  [350, 10, 6, -40, 56, 32, -14, 36],
  [600, -6, 35, -42, 36, -6, 9, 0],
  [820, 3, 15, -50, 20, 12, -6, 0],
  [1160, 13, 30, -19, 58, 43, -8, 0],
  [1380, -12, 18, -33, 64, 55, 16, 16],
  [1690, -19, -28, -78, -43, 37, 8, 52],
  [1810, -12, -48, -96, -55, 27, 4, 54],
  [1900, -4, -38, -75, -29, -11, -4, 42],
  [CONTACT, 6, -24, -56, 8, -34, -15, 23],
  [2040, 20, 0, -23, 75, -41, -19, -4],
  [2190, 23, 48, 36, 130, -17, -8, -33],
  [2350, 11, 33, 32, 114, 8, 6, -29],
  [2680, -5, 22, -9, 77, 22, -7, 0],
  [2770, 9, 45, -11, 60, 8, 13, 0],
  [2960, -9, 18, -47, 16, 42, -8, 0],
  [3220, 3, 23, -43, 32, 30, 5, 0],
  [3550, -6, 12, -49, 22, 64, 1, 0],
  [3770, -3, 10, -51, 19, 36, -5, 0],
  [3990, -6, 13, -46, 27, 62, 4, 0],
  [4160, 2, 17, -44, 28, 34, 0, 0],
  [4500, 12, 12, -35, 68, 8, -16, 35],
  [SMASH_DURATION_MS - HOLD, 0, 16, -44, 25, 0, 0, 0],
];

// Pause both the player and the swing arc at contact.
export const swingTime = (ms: number) =>
  ms - Math.min(HOLD, Math.max(0, ms - CONTACT));

export function smashPose(ms: number) {
  const t = swingTime(ms);
  let i = 1;
  while (i < poses.length - 1 && poses[i][0] < t) i++;
  const a = poses[i - 1],
    b = poses[i];
  const linear = unit(t, a[0], b[0]);
  const u = mix(linear, ease(t, a[0], b[0]), 0.62);
  const joint = (j: number) => mix(a[j], b[j], u);
  const lean = joint(1);
  const elbow = offset({ x: 47, y: 8 }, joint(2), 34);
  const hand = offset(elbow, joint(3), 33);
  const racket = joint(4);
  const head = offset(hand, racket - 90, RACKET_LENGTH);
  const jump = unit(t, TAKEOFF, CONTACT * 2 - TAKEOFF);
  const rebound = unit(t, 2780, 3080);
  const height = 4 * jump * (1 - jump) * 162 + 4 * rebound * (1 - rebound) * 13;
  const dip = (start: number, bottom: number, end: number) =>
    ease(t, start, bottom) - ease(t, bottom, end);
  const squash =
    14 * dip(515, 620, 810) +
    23 * dip(850, 1140, TAKEOFF) +
    20 * dip(2680, 2760, 2940) +
    6 * dip(2940, 3080, 3240);
  const x =
    -78 + jump * 88 - 18 * dip(820, 1140, 1550) - 22 * ease(t, 2780, 3080);
  const y = FLOOR - 77 - height + squash;
  const center = offset({ x, y }, lean, head.x);
  const hit = offset(center, lean + 90, head.y);
  return {
    x,
    y,
    height,
    squash,
    lean,
    elbow,
    hand,
    racket,
    hit,
    reach: joint(5),
    flex: joint(6),
    kick: joint(7),
  };
}

const contact = smashPose(CONTACT).hit;

export function shuttleFlight(ms: number) {
  if (ms <= CONTACT) {
    const t = unit(ms, 1100, CONTACT);
    return {
      x: contact.x + 266 * (1 - t),
      y: mix(-134, contact.y, t) - 82 * 4 * t * (1 - t),
      angle: mix(110, 31, t),
      scale: mix(0.39, 0.74, t),
      approach: 0,
    };
  }
  // Perspective projection. End the arc at the lens and turn the cork
  // towards the camera; the skirt is progressively foreshortened.
  const t = unit(ms, CONTACT + HOLD, IMPACT);
  const scale = 0.74 / (1 - 0.965 * t);
  return {
    x: contact.x * (1 - t) + 28 * t * (1 - t),
    y: contact.y * (1 - t ** 1.55),
    angle: mix(31, 5, t),
    scale,
    approach: t,
  };
}
