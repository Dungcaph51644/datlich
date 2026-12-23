import React, { memo, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Callouts,
  ShuttleAndTrail,
  SmashArena,
  SmashGlass,
} from './SmashArena';
import { SmashPlayer } from './SmashPlayer';
import { type LaunchPoint, SMASH_DURATION_MS } from './smashMotion';
import { createScene } from './smashScene';

export { SMASH_DURATION_MS };

type Props = {
  origin: LaunchPoint;
  automatic: boolean;
  onComplete: () => void;
};

export const MascotSmash = memo(function MascotSmash({
  origin,
  automatic,
  onComplete,
}: Props) {
  const overlay = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const scene = createScene(overlay.current!, origin);
    scene.resize();
    scene.draw(0);
    let done = false;
    let frame: number;
    const finish = () => {
      if (done) return;
      done = true;
      onComplete();
    };
    const start = window.performance.now();
    const animate = (now: number) => {
      if (done) return;
      const elapsed = Math.max(0, now - start);
      if (elapsed >= SMASH_DURATION_MS) return finish();
      scene.draw(elapsed);
      frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);
    const timer = setTimeout(finish, SMASH_DURATION_MS);
    const actions = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
    for (const event of actions)
      document.addEventListener(event, finish, { passive: true });
    window.addEventListener('resize', scene.resize);
    return () => {
      done = true;
      clearTimeout(timer);
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', scene.resize);
      for (const event of actions) document.removeEventListener(event, finish);
    };
  }, [origin, onComplete]);

  return createPortal(
    <div
      ref={overlay}
      className="mascot-smash"
      data-automatic={automatic}
      aria-hidden="true"
    >
      <svg
        className="smash-backdrop"
        data-part="backdrop"
        fill="none"
        focusable="false"
      >
        <SmashArena />
      </svg>
      <div className="smash-vignette" data-part="vignette" />
      <svg className="smash-stage" fill="none" focusable="false">
        <g data-part="stage">
          <g data-part="ground">
            <g data-part="liftoff" fill="#79f4ff">
              {[-1, 1].map((side) => (
                <g key={side} transform={'scale(' + side + ' 1)'}>
                  <path d="M40 0Q60-12 78-58Q75-26 62-13Q87-32 108-32Q76-3 40 0" />
                  <path
                    d="M74-1Q99-19 130-9Z M79-48L92-68L88-51Z"
                    fill="#e1ffff"
                  />
                </g>
              ))}
            </g>
            <ellipse data-part="shadow" rx="85" ry="13" fill="#061355" />
            <ellipse
              data-part="ring"
              rx="110"
              ry="16"
              stroke="#bdffff"
              strokeWidth="4"
            />
          </g>
          <g data-part="lines">
            {Array.from({ length: 32 }, (_, i) => (
              <path
                key={i}
                transform={'rotate(' + i * 11.25 + ')'}
                d={
                  'M0 ' +
                  (-141 - ((i * 37) % 166)) +
                  'L-' +
                  (5 + (i % 3) * 7) +
                  ' -930L15 -930Z'
                }
                fill={i % 3 ? '#5fefff' : '#fff'}
              />
            ))}
          </g>
          <Callouts />
          <SmashPlayer />
          <ShuttleAndTrail />
        </g>
        <SmashGlass />
      </svg>
    </div>,
    document.body,
  );
});
