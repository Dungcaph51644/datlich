/** DOM-free motion port of the supplied Huệ photo-universe reference. */
export interface AlbumPhotoMotion {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly phase: number;
  readonly speed: number;
  readonly orbitX: number;
  readonly orbitY: number;
  readonly dive: number;
  readonly tilt: number;
  readonly size: number;
}

/** Preserve the reference's twelve placements, depths, phases and orbit rates. */
export const PHOTO_MOTIONS: readonly AlbumPhotoMotion[] = [
  {
    x: -0.34,
    y: -0.27,
    z: -310,
    phase: 0.2,
    speed: 0.24,
    orbitX: 0.11,
    orbitY: 0.09,
    dive: 130,
    tilt: -13,
    size: 0.88,
  },
  {
    x: 0.08,
    y: -0.34,
    z: 120,
    phase: 2.1,
    speed: 0.19,
    orbitX: 0.09,
    orbitY: 0.12,
    dive: 220,
    tilt: 9,
    size: 0.82,
  },
  {
    x: 0.37,
    y: -0.2,
    z: -120,
    phase: 1.1,
    speed: 0.31,
    orbitX: 0.12,
    orbitY: 0.08,
    dive: 170,
    tilt: 17,
    size: 0.92,
  },
  {
    x: -0.12,
    y: 0.02,
    z: 240,
    phase: 3.4,
    speed: 0.16,
    orbitX: 0.08,
    orbitY: 0.1,
    dive: 250,
    tilt: -8,
    size: 0.78,
  },
  {
    x: 0.27,
    y: 0.06,
    z: -390,
    phase: 4.1,
    speed: 0.27,
    orbitX: 0.14,
    orbitY: 0.1,
    dive: 120,
    tilt: 12,
    size: 0.92,
  },
  {
    x: -0.39,
    y: 0.28,
    z: 80,
    phase: 2.8,
    speed: 0.22,
    orbitX: 0.1,
    orbitY: 0.13,
    dive: 230,
    tilt: -18,
    size: 0.82,
  },
  {
    x: 0.02,
    y: 0.34,
    z: -210,
    phase: 5.3,
    speed: 0.34,
    orbitX: 0.12,
    orbitY: 0.08,
    dive: 180,
    tilt: 6,
    size: 0.9,
  },
  {
    x: 0.39,
    y: 0.31,
    z: 180,
    phase: 0.8,
    speed: 0.18,
    orbitX: 0.1,
    orbitY: 0.12,
    dive: 260,
    tilt: 14,
    size: 0.8,
  },
  {
    x: -0.08,
    y: -0.46,
    z: -80,
    phase: 4.7,
    speed: 0.29,
    orbitX: 0.13,
    orbitY: 0.08,
    dive: 190,
    tilt: -11,
    size: 0.84,
  },
  {
    x: 0.45,
    y: 0.02,
    z: -300,
    phase: 3.1,
    speed: 0.21,
    orbitX: 0.08,
    orbitY: 0.12,
    dive: 140,
    tilt: 19,
    size: 0.88,
  },
  {
    x: -0.44,
    y: -0.06,
    z: -40,
    phase: 5.8,
    speed: 0.26,
    orbitX: 0.12,
    orbitY: 0.11,
    dive: 210,
    tilt: -16,
    size: 0.82,
  },
  {
    x: 0.12,
    y: 0.47,
    z: 260,
    phase: 1.8,
    speed: 0.17,
    orbitX: 0.11,
    orbitY: 0.1,
    dive: 250,
    tilt: 10,
    size: 0.78,
  },
];

export interface AlbumFlightProfile {
  readonly motion: AlbumPhotoMotion;
  readonly spinAxis: 'x' | 'y';
  readonly spinSpeed: number;
}

export interface AlbumFlightBounds {
  width: number;
  height: number;
}

export interface AlbumFlightPose {
  x: number;
  y: number;
  z: number;
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  scale: number;
}

function finite(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function hash(value: string): number {
  let result = 0x811c9dc5;
  for (let index = 0; index < value.length; index++) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 0x01000193);
  }
  return result >>> 0;
}

/** Only the added full-spin speed is seeded; reference motion stays unmodified. */
export function createAlbumFlight(
  id: string,
  index: number,
): AlbumFlightProfile {
  const laneIndex = Math.max(0, Math.floor(finite(index)));
  const seed = hash(`${id}:${laneIndex}`) / 0x100000000;
  return {
    motion: PHOTO_MOTIONS[laneIndex % PHOTO_MOTIONS.length],
    spinAxis: laneIndex % 2 === 0 ? 'y' : 'x',
    spinSpeed: (14 + seed * 9) * (laneIndex % 4 < 2 ? 1 : -1),
  };
}

/** entranceProgress is raw 0..1; the reference uses elapsed/2.65 seconds. */
export function sampleAlbumFlight(
  profile: AlbumFlightProfile,
  seconds: number,
  bounds: AlbumFlightBounds,
  light: boolean,
  entranceProgress = 1,
): AlbumFlightPose {
  const time = finite(seconds);
  const width = Math.max(0, finite(bounds.width));
  const height = Math.max(0, finite(bounds.height));
  const motion = profile.motion;
  const phase = time * motion.speed + motion.phase;
  const progress = Math.min(1, Math.max(0, finite(entranceProgress)));
  const eased = 1 - Math.pow(1 - progress, 3);
  const settledDepth = motion.z + Math.sin(phase * 0.72) * motion.dive;
  const depth = settledDepth * (light ? 0.52 : 1) - (1 - eased) * 1250;
  const perspectiveScale = Math.min(1.72, 1050 / Math.max(520, 1050 - depth));
  const pitch = Math.sin(phase * 0.38) * 8;
  const yaw = Math.cos(phase * 0.47) * 12;
  return {
    x:
      (motion.x +
        Math.sin(phase) * motion.orbitX +
        Math.cos(phase * 0.53) * 0.035) *
      width *
      (light ? 0.64 : 1),
    y:
      (motion.y +
        Math.cos(phase * 0.76) * motion.orbitY +
        Math.sin(phase * 0.41) * 0.03) *
      height *
      (light ? 0.72 : 1),
    z: depth,
    rotateX: pitch + (profile.spinAxis === 'x' ? profile.spinSpeed * time : 0),
    rotateY: yaw + (profile.spinAxis === 'y' ? profile.spinSpeed * time : 0),
    rotateZ: motion.tilt + Math.sin(phase * 0.6) * 9,
    scale: motion.size * perspectiveScale,
  };
}

export function sampleAlbumWorld(seconds: number): {
  rotateX: number;
  rotateY: number;
} {
  // Reference auto-yaw: 0.000028 rad per millisecond. Drag pitch is controlled
  // separately by the scene and clamped there to +/-0.42 radians.
  return {
    rotateX: 0,
    rotateY: (finite(seconds) * 0.000028 * 1000 * 180) / Math.PI,
  };
}

function cssNumber(value: number): string {
  return finite(value).toFixed(3);
}

/** Keep physical depth outside the independent two-sided photo card. */
export function flightTransform(pose: AlbumFlightPose): string {
  return `translate3d(${cssNumber(pose.x)}px, ${cssNumber(pose.y)}px, ${cssNumber(pose.z)}px)`;
}

export function photoTransform(pose: AlbumFlightPose): string {
  return `translate(-50%, -50%) rotateX(${cssNumber(pose.rotateX)}deg) rotateY(${cssNumber(pose.rotateY)}deg) rotateZ(${cssNumber(pose.rotateZ)}deg) scale(${cssNumber(pose.scale)})`;
}

/** Positions relative to the middle of the stage, plus a slight tilt in degrees. */
type Anchor = readonly [x: number, y: number, bank: number];
const wide: Anchor[] = [
  [0.24, 0.278, 8],
  [0.389, 0.164, 13],
  [0.386, -0.22, -7],
  [0.24, -0.18, 7],
  [-0.245, -0.264, 7],
  [-0.389, -0.163, -12],
  [-0.39, 0.21, 10],
  [-0.236, 0.22, -9],
];
const tall: Anchor[] = [
  [0.397, 0.01, 12],
  [0.298, -0.3, 10],
  [0.023, -0.356, -4],
  [-0.276, -0.29, -11],
  [-0.396, -0.01, -9],
  [-0.29, 0.303, 8],
  [-0.009, 0.355, -5],
  [0.284, 0.29, 11],
];
// For small collections, spread the photographs over both halves first.
const paths = [
  [],
  [],
  [1],
  [1, 5],
  [0, 2, 5],
  [0, 2, 4, 6],
  [0, 2, 3, 4, 6],
  [0, 2, 3, 4, 5, 6],
  [0, 2, 3, 4, 5, 6, 7],
  [0, 1, 2, 3, 4, 5, 6, 7],
];
const verticalPaths = [
  [],
  [],
  [1],
  [2, 6],
  [1, 3, 6],
  [1, 3, 5, 7],
  [1, 2, 3, 5, 7],
  [1, 2, 3, 5, 6, 7],
  [0, 1, 2, 3, 5, 6, 7],
  [0, 1, 2, 3, 4, 5, 6, 7],
];

export function printLayout(
  bounds: AlbumFlightBounds,
  index: number,
  count: number,
  ratio: number,
) {
  const { width, height } = bounds;
  const portrait = width < 1.3 * height;
  const featured = index === 0;
  const pair = count === 2;
  const few = count < 4;
  const lane = (portrait ? verticalPaths : paths)[count][index - 1];
  const anchor: Anchor = featured
    ? [
        pair ? (portrait ? -0.05 : -0.105) : 0,
        pair && portrait ? -0.095 : 0,
        -2,
      ]
    : pair
      ? portrait
        ? [0.16, 0.265, 11]
        : [0.246, 0.06, 10]
      : !portrait && count === 3
        ? index === 1
          ? [0.34, -0.08, 10]
          : [-0.34, 0.08, -10]
        : (portrait ? tall : wide)[lane];

  // Size the actual frame once, then move it through depth using transforms.
  // Leave the same space for the paper border and the caption on every print.
  const aspect = Math.max(0.65, Math.min(1.95, ratio || 1));
  const maxW = width * (portrait ? (few ? 0.77 : 0.62) : few ? 0.45 : 0.338);
  const maxH = height * (portrait ? (count === 1 ? 0.78 : 0.45) : 0.735);
  const border = width < 600 ? 10 : 16;
  const caption = width < 600 ? 30 : 40;
  const size = Math.max(
    1,
    Math.min(maxW - border, (maxH - caption - border) * aspect),
  );
  const w = size + border;
  const h = size / aspect + border + caption;
  const flank = portrait && (lane === 0 || lane === 4);
  const satelliteW = portrait
    ? flank
      ? 0.17
      : 0.235
    : count < 6
      ? 0.19
      : 0.133;
  const satelliteH = portrait ? 0.213 : count < 6 ? 0.42 : 0.32;
  const scale = featured
    ? 1
    : pair
      ? 0.7
      : Math.min(0.78, (width * satelliteW) / w, (height * satelliteH) / h);
  return { anchor, width: w, height: h, scale, featured };
}

export function samplePrint(
  profile: AlbumFlightProfile,
  layout: ReturnType<typeof printLayout>,
  seconds: number,
  bounds: AlbumFlightBounds,
  light: boolean,
  entrance: number,
): AlbumFlightPose {
  const {
    anchor: [x, y, bank],
    scale,
    featured,
  } = layout;
  // Use the free-flight curves as subtle drift around each anchor. Keep the
  // image facing the viewer even when its original spin passes 90 degrees.
  const drift = sampleAlbumFlight(
    profile,
    seconds,
    { width: 1, height: 1 },
    light,
  );
  const amplitude = featured ? 0.055 : 0.105;
  const approach = Math.pow(1 - entrance, 3);
  const z =
    (featured ? 84 : -32) +
    drift.z * (featured ? 0.026 : 0.092) -
    approach * 200;
  const radians = Math.PI / 180;
  return {
    x:
      (x + (drift.x - profile.motion.x * (light ? 0.64 : 1)) * amplitude) *
      bounds.width,
    y:
      (y +
        (drift.y - profile.motion.y * (light ? 0.72 : 1)) * amplitude +
        0.075 * approach) *
      bounds.height,
    z,
    rotateX: Math.sin(drift.rotateX * radians) * (featured ? 2 : 9),
    rotateY: Math.sin(drift.rotateY * radians) * (featured ? 3 : 11),
    rotateZ:
      bank +
      (drift.rotateZ - profile.motion.tilt) * (featured ? 0.15 : 0.43) +
      bank * approach,
    scale: scale * (featured ? 0.93 : 1) * (1 - approach * 0.18),
  };
}

export function blendPrint(
  from: AlbumFlightPose,
  to: AlbumFlightPose,
  progress: number,
): AlbumFlightPose {
  const eased = progress * progress * (3 - 2 * progress);
  const mix = (a: number, b: number) => a + (b - a) * eased;
  return {
    x: mix(from.x, to.x),
    y: mix(from.y, to.y),
    z: mix(from.z, to.z),
    rotateX: mix(from.rotateX, to.rotateX),
    rotateY: mix(from.rotateY, to.rotateY),
    rotateZ: mix(from.rotateZ, to.rotateZ),
    scale: mix(from.scale, to.scale),
  };
}
