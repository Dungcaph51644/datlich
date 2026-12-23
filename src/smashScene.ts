import {
  CONTACT,
  HOLD,
  IMPACT,
  LANDING,
  TAKEOFF,
  FLOOR,
  SMASH_DURATION_MS,
  type LaunchPoint,
  mix,
  ease,
  unit,
  smashPose,
  shuttleFlight,
  swingTime,
} from './smashMotion';

function pop(t: number, start: number, end: number) {
  const u = unit(t, start, end) - 1;
  return 1 + 2.65 * u * u * u + 1.65 * u * u;
}

// One animation clock drives the court, player and projectile. Read layout
// only on mount/resize. All coordinates below are in the same SVG viewBox.
export function createScene(root: HTMLDivElement, origin: LaunchPoint) {
  const layers = root.querySelectorAll('svg');
  const parts = Object.fromEntries(
    Array.from(
      root.querySelectorAll<SVGElement | HTMLElement>('[data-part]'),
      (el) => [el.dataset.part!, el],
    ),
  );
  const sparks = root.querySelectorAll<SVGGElement>('[data-spark]');
  const move = (key: string, transform: string) => {
    if (parts[key].getAttribute('transform') !== transform)
      parts[key].setAttribute('transform', transform);
  };
  const show = (key: string, opacity: number) => {
    const value = String(opacity);
    if (parts[key].style.opacity !== value) parts[key].style.opacity = value;
  };
  const hit = smashPose(CONTACT).hit;
  let fromX: number,
    fromY: number,
    initialSize: number,
    captionY: number,
    scale: number,
    lensRadius: number,
    narrow: number;
  const initialWidth = window.innerWidth,
    initialHeight = window.innerHeight;
  function resize() {
    const width = root.clientWidth || window.innerWidth;
    const height = root.clientHeight || window.innerHeight;
    scale = Math.min(width / 550, height / 640);
    const w = width / scale,
      h = height / scale;
    narrow = 1 - ease(w, 550, 770);
    lensRadius = Math.min(970, Math.hypot(w, h) / 2);
    const viewBox = [-w / 2, -h / 2, w, h].join(' ');
    layers.forEach((svg) => svg.setAttribute('viewBox', viewBox));
    fromX = (origin.x / initialWidth - 0.5) * w;
    fromY = (origin.y / initialHeight - 0.5) * h;
    initialSize = Math.max(0.08, origin.size / (280 * scale));
    captionY = -Math.min(199, h * 0.25);
    for (const bank of ['leftBank', 'rightBank']) {
      move(
        bank,
        `translate(${Math.min(w * 0.34, 430)} ${-Math.min(h * 0.36, 390)})`,
      );
    }
  }

  function drawPlayer(t: number, entering: number) {
    const p = smashPose(t);
    const x = mix(fromX, p.x, entering);
    const y =
      mix(fromY, p.y, entering) -
      Math.min(110, Math.max(0, fromY + 70)) * 4 * entering * (1 - entering);
    move(
      'actor',
      `translate(${x} ${y}) scale(${mix(initialSize, 1, entering)})`,
    );
    move('body', `rotate(${p.lean})`);
    move('balance', `rotate(${p.reach} -47 7)`);
    move('plumes', `rotate(${p.flex} 0 -32) scale(1 ${1 - p.squash * 0.003})`);
    move('ribbons', `rotate(${p.flex + 7 * Math.sin(t / 85)} -52 -24)`);
    parts.arm.setAttribute(
      'd',
      `M47 8L${p.elbow.x} ${p.elbow.y}L${p.hand.x} ${p.hand.y}`,
    );
    move('racket', `translate(${p.hand.x} ${p.hand.y}) rotate(${p.racket})`);

    // Split the feet in flight. On the ground, bend the knees under the
    // moving body, keeping both soles planted through the crouch.
    const spread = 32 + Math.abs(p.kick) * 0.55 + p.squash * 0.32;
    const leftY = 66 - p.squash - Math.max(0, p.kick) * 0.27;
    const rightY = 66 - p.squash - Math.max(0, -p.kick) * 0.45;
    parts.legs.setAttribute(
      'd',
      `M-22 30L${-spread} ${leftY}M22 30L${spread} ${rightY}`,
    );
    move(
      'leftShoe',
      `translate(${-spread} ${leftY}) rotate(${p.kick * 0.5}) scale(-1 1)`,
    );
    move(
      'rightShoe',
      `translate(${spread} ${rightY}) rotate(${-p.kick * 0.62})`,
    );
    const track = ease(t, 860, 1350) - ease(t, CONTACT, 2300);
    move('features', `translate(${4 * track} ${-3 * track})`);
    for (const eye of ['leftEye', 'rightEye'])
      move(eye, `translate(${track * 2} ${-track * 2})`);
    show('focus', t < IMPACT ? 1 : 0);
    show('shock', t >= IMPACT && t < 3500 ? 1 : 0);
    show('grin', t >= 3500 ? 1 : 0);

    show('ground', entering);
    show('shadow', 0.57 - p.height * 0.002);
    move('shadow', `translate(${p.x} ${FLOOR}) scale(${1 - p.height * 0.002})`);
    const lift = unit(t, TAKEOFF - 40, TAKEOFF + 270);
    show('liftoff', 4 * lift * (1 - lift));
    if (lift > 0 && lift < 1)
      move(
        'liftoff',
        `translate(-78 ${FLOOR - 38 * lift}) scale(${0.45 + lift} ${0.6 + lift})`,
      );
    const ring = unit(
      t,
      t < LANDING ? TAKEOFF : LANDING,
      t < LANDING ? TAKEOFF + 340 : LANDING + 420,
    );
    show('ring', 4 * ring * (1 - ring));
    if (ring > 0 && ring < 1)
      move(
        'ring',
        `translate(${t < LANDING ? -78 : 10} ${FLOOR}) scale(${0.42 + ring * 1.25})`,
      );
  }

  function drawShot(t: number) {
    // Sweep along the actual head of the racket. Don't shorten the arc
    // during the brief freeze on contact.
    const swing = swingTime(t);
    const intensity = ease(swing, 1790, 1920) - ease(swing, 2060, 2210);
    show('trail', intensity * 0.91);
    if (intensity > 0) {
      let d = '';
      for (let i = 0; i <= 12; i++) {
        const at = swing - (12 - i) * 11;
        const { x, y } = smashPose(at > CONTACT ? at + HOLD : at).hit;
        d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      for (const part of ['sweepGlow', 'sweep', 'sweepCore'])
        parts[part].setAttribute('d', d);
    }
    const flare =
      ease(t, CONTACT - 10, CONTACT + 40) -
      ease(t, CONTACT + HOLD, CONTACT + HOLD + 155);
    show('flare', flare);
    if (flare)
      move(
        'flare',
        `translate(${hit.x} ${hit.y}) rotate(-4) scale(${0.38 + 0.69 * unit(t, CONTACT, CONTACT + HOLD + 70)})`,
      );
    const speed =
      ease(t, CONTACT + HOLD, IMPACT - 55) - ease(t, IMPACT - 55, IMPACT);
    show('lines', speed * 0.38);
    if (speed)
      move('lines', `scale(${1.4 - 0.62 * unit(t, CONTACT + HOLD, IMPACT)})`);
    const visible = t >= 1100 && t < IMPACT;
    show('projectile', visible ? ease(t, 1100, 1200) : 0);
    if (!visible) return;
    const bird = shuttleFlight(t);
    move(
      'projectile',
      `translate(${bird.x} ${bird.y}) rotate(${bird.angle}) scale(${bird.scale})`,
    );
    show('tail', ease(bird.approach, 0, 0.24) - ease(bird.approach, 0.6, 0.98));
    move('tail', `scale(.85 ${1 - 0.72 * bird.approach})`);
    // As the shuttle turns end-on, expose the circular fan behind the cork.
    const facing = ease(bird.approach, 0.51, 0.87);
    show('skirt', 1 - ease(facing, 0.26, 0.73));
    move('skirt', `scale(1 ${1 - 0.45 * bird.approach ** 2})`);
    show('fan', ease(facing, 0, 0.32));
    show('corkSide', 1 - ease(facing, 0.48, 0.85));
    show('corkFront', facing);
    move(
      'fan',
      `translate(0 ${-34 * (1 - facing)}) scale(${0.73 + 0.27 * facing} ${0.24 + 0.76 * facing}) rotate(${bird.approach * 100})`,
    );
    move('tip', `scale(${1 + 0.16 * facing} ${0.65 + facing * 0.6})`);
  }

  function drawCamera(t: number) {
    // Pan up with the jump. Keep moving slightly while the pose holds,
    // then pull back on release. The lens itself stays in screen space.
    const rise = ease(t, TAKEOFF, CONTACT + HOLD);
    const release = ease(t, CONTACT + HOLD, IMPACT);
    // On narrow screens leave room on both sides for the follow-through.
    const sweep =
      narrow *
      (ease(t, CONTACT + HOLD - 30, CONTACT + HOLD + 78) -
        ease(t, CONTACT + HOLD + 90, IMPACT));
    const close =
      (1 - release) *
      (0.12 * ease(t, 620, 1160) + (0.4 - 0.13 * narrow) * rise) *
      (1 - 0.38 * sweep);
    const age = t - IMPACT;
    const recoil = age > 0 && age < 420 ? Math.exp(-age / 105) : 0;
    const x =
      (11 - 37 * rise) * close -
      36 * sweep +
      8 * recoil * Math.sin(age * 0.075);
    // In landscape, tilt back down a little earlier so the racket has
    // clearance below the player at the end of the swing.
    const settle = ease(t, CONTACT + HOLD, IMPACT - 122 * (1 - narrow));
    const y =
      (133 - 24 * narrow) * rise * (1 - settle) +
      16 * recoil * Math.sin(age * 0.052);
    const tilt =
      -4.2 * rise * (1 - release) + 1.2 * recoil * Math.sin(age * 0.064);
    const zoom = 1 + close + 0.095 * recoil * Math.sin(age * 0.03);
    if (close || recoil) {
      move('stage', `translate(${x} ${y}) rotate(${tilt}) scale(${zoom})`);
      parts.backdrop.style.transform = `translateY(${y * 0.38 * scale}px) scale(${1 + close * 0.42 + recoil * 0.03})`;
    } else if (parts.stage.hasAttribute('transform')) {
      parts.stage.removeAttribute('transform');
      parts.backdrop.style.transform = '';
    }
    const focus = ease(t, 850, CONTACT) - ease(t, IMPACT + 180, IMPACT + 760);
    show('vignette', focus * 0.91);
  }

  function drawImpact(t: number) {
    const age = t - IMPACT;
    const glass = age < 0 ? 0 : 1 - ease(age, 365, 875);
    show('glass', glass);
    if (glass) {
      const wave = unit(age, 0, 252);
      parts.crackFront.setAttribute(
        'r',
        String(18 + lensRadius * (1 - (1 - wave) ** 2)),
      );
    }
    // A short bloom at the collision gives way to a thin pressure wave.
    const burst = age < 0 ? 0 : 1 - ease(age, 100, 300);
    show('burst', burst);
    if (burst) move('burst', `scale(${0.42 + ease(age, 0, 300) * 1.05})`);
    const pulse = unit(age, 0, 410);
    show('shockwave', age < 0 ? 0 : 0.66 * (1 - pulse) ** 2);
    if (age >= 0 && pulse < 1)
      move('shockwave', `scale(${0.33 + 3.9 * (1 - (1 - pulse) ** 2)})`);
    const active = age >= 0 && age < 1070;
    show('sparks', active ? 1 : 0);
    if (active)
      sparks.forEach((el, i) => {
        // Rapid initial separation, then the tumbling shards hang briefly
        // in the light before falling out of frame.
        const u = unit(age, (i % 6) * 13, 695 + (i % 8) * 53);
        const angle = (i * 137.5 * Math.PI) / 180;
        const depth = 0.3 + ((i * 37) % 13) / 13;
        const r =
          (149 + ((i * 73) % 339)) * (0.83 * (1 - (1 - u) ** 4) + 0.17 * u);
        const size =
          depth * ease(u, 0, 0.12) * (1 - ease(u, 0.55, 1)) * (1 + 0.72 * u);
        const spin = Math.cos(angle + u * ((i % 3) + 1) * 4);
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r + 345 * u ** 3;
        el.setAttribute(
          'transform',
          `translate(${x} ${y}) rotate(${i * 61 + u * 192}) scale(${size * spin} ${size})`,
        );
      });
  }

  function draw(t: number) {
    const entering = ease(t, 0, 555) - ease(t, 4220, SMASH_DURATION_MS);
    const lights = ease(t, 0, 430) - ease(t, 4210, 4710);
    show('backdrop', lights);

    const call = ease(t, 270, 470) - ease(t, 1080, 1290);
    show('call', call);
    if (call)
      move(
        'call',
        `translate(0 ${captionY}) rotate(-5) scale(${pop(t, 270, 600)})`,
      );
    const bubble = ease(t, 3090, 3250) - ease(t, 4160, 4340);
    show('bubble', bubble);
    if (bubble)
      move(
        'bubble',
        `translate(0 ${captionY + Math.sin(t / 190) * 5}) rotate(-4) scale(${pop(t, 3090, 3400)})`,
      );
    drawPlayer(t, entering);
    drawShot(t);
    drawCamera(t);
    drawImpact(t);
  }
  return { resize, draw };
}
