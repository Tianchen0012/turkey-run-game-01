// The chase itself: the turkey runs, the farmer closes in, obstacles and corn scroll
// past, and the run ends caught or escaped. Everything here is pure simulation over a
// fixed step; drawing lives in render.js and the screenshot autopilot in shots.js.

import {
  CORN, ESCAPE_DISTANCE, FARMER, FIELD, LIVES, OBSTACLES, PLAYER, PX_PER_METRE,
  SPAWN, SPEED, STAGES,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_JUMP = 1;
export const EVENT_HIT = 2;
export const EVENT_PICKUP = 4;
export const EVENT_GOLDEN = 8;
export const EVENT_DODGE = 16;
export const EVENT_OVER = 32;
export const EVENT_ESCAPED = 64;

/** The farmer's grab reaches this far past the turkey's left edge. */
const GRAB_REACH = 26;
/** How far above the ground a swinging knife's blade stops: low enough to catch a */
/** standing turkey, high enough for a ducking one to slip under. */
const KNIFE_CLEARANCE = 45;
/** A stumble also costs the turkey this many points of dignity (score). */
const STUMBLE_PENALTY = 0;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const state = {
    distance: 0,
    score: 0,
    cornScore: 0,
    dodgeScore: 0,
    lives: LIVES,
    speed: SPEED.base,
    farmerGap: FARMER.startGap,
    stage: 0,
    time: 0,
    status: 'running',
    cause: '',
    cornCollected: 0,
    obstaclesDodged: 0,
    obstacles: [],
    corns: [],
    turkey: {
      y: FIELD.groundY - PLAYER.height,
      vy: 0,
      ducking: false,
      onGround: true,
      invulnerable: 0,
      stumble: 0,
      runPhase: 0,
    },
  };
  let nextObstacleAt = 26;
  let nextCornAt = 14;

  function reset() {
    state.distance = 0;
    state.score = 0;
    state.cornScore = 0;
    state.dodgeScore = 0;
    state.lives = LIVES;
    state.speed = SPEED.base;
    state.farmerGap = FARMER.startGap;
    state.stage = 0;
    state.time = 0;
    state.status = 'running';
    state.cause = '';
    state.cornCollected = 0;
    state.obstaclesDodged = 0;
    state.obstacles.length = 0;
    state.corns.length = 0;
    state.turkey.y = FIELD.groundY - PLAYER.height;
    state.turkey.vy = 0;
    state.turkey.ducking = false;
    state.turkey.onGround = true;
    state.turkey.invulnerable = 0;
    state.turkey.stumble = 0;
    state.turkey.runPhase = 0;
    nextObstacleAt = 26;
    nextCornAt = 14;
  }

  function stageIndex(distance) {
    let index = 0;
    for (let i = 0; i < STAGES.length; i += 1) {
      if (distance >= STAGES[i].from) index = i;
    }
    return index;
  }

  function spawnObstacle() {
    const stage = state.stage;
    const kinds = stage === 1
      ? ['oven', 'knife', 'oven', 'fence', 'knife', 'hay']
      : stage === 2
        ? ['fence', 'hay', 'knife', 'fence', 'hay', 'oven']
        : ['fence', 'hay', 'fence', 'knife', 'hay', 'oven'];
    const kind = random.pick(kinds);
    const spec = OBSTACLES[kind];
    state.obstacles.push({
      kind,
      x: FIELD.width + 60,
      width: spec.width,
      height: kind === 'knife' ? spec.height - KNIFE_CLEARANCE : spec.height,
      y: kind === 'knife' ? FIELD.groundY - spec.height : FIELD.groundY - spec.height,
      phase: random.range(0, Math.PI * 2),
      swing: random.range(1.6, 2.4),
      passed: false,
    });
    const late = state.distance > 600;
    const gap = random.range(
      late ? SPAWN.minGapLate : SPAWN.minGap,
      late ? SPAWN.maxGapLate : SPAWN.maxGap,
    );
    nextObstacleAt = state.distance + gap;
  }

  function spawnCornArc() {
    const golden = random.next() < 0.14;
    const baseY = FIELD.groundY - 120 - random.range(0, 90);
    const startX = FIELD.width + 60;
    for (let i = 0; i < CORN.arc; i += 1) {
      const arcLift = Math.sin((i / (CORN.arc - 1)) * Math.PI) * 46;
      state.corns.push({
        x: startX + i * 44,
        y: baseY - arcLift,
        golden,
        taken: false,
      });
    }
    nextCornAt = state.distance + random.range(22, 46);
  }

  function turkeyBox() {
    const turkey = state.turkey;
    const height = turkey.ducking ? PLAYER.duckHeight : PLAYER.height;
    return {
      x: PLAYER.x,
      y: turkey.y + (PLAYER.height - height),
      width: PLAYER.width,
      height,
    };
  }

  function obstacleBox(obstacle) {
    if (obstacle.kind === 'knife') {
      const swing = Math.sin(obstacle.phase) * 34;
      return {
        x: obstacle.x + swing - obstacle.width / 2 + 15,
        y: obstacle.y,
        width: obstacle.width,
        height: obstacle.height,
      };
    }
    return { x: obstacle.x, y: obstacle.y, width: obstacle.width, height: obstacle.height };
  }

  /**
   * Advance the world one fixed step. `input` is { jump: boolean, duck: boolean }.
   * When `demo` is true the turkey cannot be caught: the title screen's backdrop run.
   * Returns an event bitmask for sounds and announcements.
   */
  function step(dt, input, demo = false) {
    if (state.status !== 'running') return EVENT_NONE;
    let events = EVENT_NONE;
    state.time += dt;
    const turkey = state.turkey;

    // Speed grows with distance; a stumble briefly halves it.
    let speed = Math.min(SPEED.base + state.distance * SPEED.perMetre, SPEED.max);
    if (turkey.stumble > 0) {
      speed *= SPEED.stumbleFactor;
      turkey.stumble -= dt;
    }
    state.speed = speed;
    state.distance += (speed * dt) / PX_PER_METRE;
    state.stage = stageIndex(state.distance);

    // The turkey's own motion: jump, gravity, landing, ducking.
    if (input.jump && turkey.onGround) {
      turkey.vy = PLAYER.jumpVelocity;
      turkey.onGround = false;
      events |= EVENT_JUMP;
    }
    turkey.vy += PLAYER.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= FIELD.groundY - PLAYER.height) {
      turkey.y = FIELD.groundY - PLAYER.height;
      turkey.vy = 0;
      turkey.onGround = true;
    }
    turkey.ducking = Boolean(input.duck && turkey.onGround);
    turkey.runPhase += (speed * dt) / 26;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;

    // The farmer: he gains while the turkey stumbles, lags while it runs clean.
    if (turkey.stumble > 0) state.farmerGap -= FARMER.stumbleClose * dt;
    else state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.cleanRecover * dt);

    // Spawn what the run needs next.
    if (state.distance >= nextObstacleAt) spawnObstacle();
    if (state.distance >= nextCornAt) spawnCornArc();

    const box = turkeyBox();

    // Obstacles scroll in, swing, and are dodged or hit.
    for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
      const obstacle = state.obstacles[i];
      obstacle.x -= speed * dt;
      obstacle.phase += obstacle.swing * dt;
      if (obstacle.x + obstacle.width < -80) {
        state.obstacles.splice(i, 1);
        continue;
      }
      if (!obstacle.passed && obstacle.x + obstacle.width < PLAYER.x) {
        obstacle.passed = true;
        state.obstaclesDodged += 1;
        state.dodgeScore += 2;
        events |= EVENT_DODGE;
      }
      if (turkey.invulnerable <= 0 && overlaps(box, obstacleBox(obstacle))) {
        if (demo) {
          obstacle.passed = true;
          state.obstacles.splice(i, 1);
          continue;
        }
        state.lives -= 1;
        turkey.invulnerable = PLAYER.invulnerable;
        turkey.stumble = SPEED.stumbleTime;
        state.farmerGap -= 70;
        state.score = Math.max(0, state.score - STUMBLE_PENALTY);
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          state.status = 'caught';
          state.cause = 'lives';
          events |= EVENT_OVER;
        }
      }
    }

    // Corn is gathered, golden corn doubly so.
    for (let i = state.corns.length - 1; i >= 0; i -= 1) {
      const corn = state.corns[i];
      corn.x -= speed * dt;
      if (corn.x < -60) {
        state.corns.splice(i, 1);
        continue;
      }
      if (!corn.taken && overlaps(box, { x: corn.x - 14, y: corn.y - 14, width: 28, height: 28 })) {
        corn.taken = true;
        state.corns.splice(i, 1);
        state.cornCollected += 1;
        const points = corn.golden ? CORN.goldenPoints : CORN.points;
        state.cornScore += points;
        state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.cornPushback);
        events |= corn.golden ? EVENT_GOLDEN : EVENT_PICKUP;
      }
    }

    state.score = Math.floor(state.distance) + state.cornScore + state.dodgeScore;

    // The farmer's grab ends the run; the forest's edge ends it in triumph.
    if (!demo && state.status === 'running' && state.farmerGap <= GRAB_REACH) {
      state.status = 'caught';
      state.cause = 'farmer';
      events |= EVENT_OVER;
    }
    if (state.status === 'running' && state.distance >= ESCAPE_DISTANCE) {
      state.status = 'escaped';
      state.score += 500;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  return { state, reset, step, turkeyBox, obstacleBox, stageIndex };
}
