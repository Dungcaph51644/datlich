import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CONTACT,
  FLOOR,
  HOLD,
  IMPACT,
  LANDING,
  RACKET_LENGTH,
  SMASH_DURATION_MS,
  TAKEOFF,
  shuttleFlight,
  smashPose,
} from '../src/smashMotion';

test('Cầu Cầu jumps, holds contact at the apex and lands back on court', () => {
  const peak = smashPose(CONTACT);
  assert.ok(peak.height > 150);
  for (const ms of [TAKEOFF, LANDING, SMASH_DURATION_MS]) {
    const pose = smashPose(ms);
    assert.equal(pose.height, 0);
    assert.equal(pose.y + 77, FLOOR);
  }
  for (let t = 0; t <= SMASH_DURATION_MS; t += 8) {
    const p = smashPose(t);
    assert.ok(p.height >= 0 && p.height <= peak.height);
    assert.ok(Math.abs(Math.hypot(p.elbow.x - 47, p.elbow.y - 8) - 34) < 1e-8);
    assert.ok(
      Math.abs(Math.hypot(p.elbow.x - p.hand.x, p.elbow.y - p.hand.y) - 33) <
        1e-8,
    );
    const lean = (p.lean * Math.PI) / 180;
    const wristX = p.x + Math.cos(lean) * p.hand.x - Math.sin(lean) * p.hand.y;
    const wristY = p.y + Math.sin(lean) * p.hand.x + Math.cos(lean) * p.hand.y;
    assert.ok(
      Math.abs(Math.hypot(p.hit.x - wristX, p.hit.y - wristY) - RACKET_LENGTH) <
        1e-8,
    );
  }
});

test('The cork touches the racket, pauses with it, then accelerates towards the lens', () => {
  for (const t of [CONTACT, CONTACT + HOLD / 2, CONTACT + HOLD]) {
    const { x, y } = shuttleFlight(t);
    assert.deepEqual(smashPose(t), smashPose(CONTACT));
    assert.deepEqual({ x, y }, smashPose(t).hit);
  }
  let previous = shuttleFlight(CONTACT + HOLD);
  for (let ms = CONTACT + HOLD + 1; ms <= IMPACT; ms++) {
    const bird = shuttleFlight(ms);
    assert.ok(bird.scale > previous.scale);
    assert.ok(Math.hypot(bird.x, bird.y) < Math.hypot(previous.x, previous.y));
    previous = bird;
  }
  assert.equal(Math.hypot(previous.x, previous.y), 0);
});
