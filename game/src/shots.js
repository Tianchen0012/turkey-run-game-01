// The screenshot scenes behind ?shot=title|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump the fences, hay and ovens; duck the swinging knives; hop for corn),
// so the frame is what a real game looks like and the same seed always gives the same
// frame. The end scene's pilot is clumsy on purpose: it never ducks and jumps late,
// so the farmer catches it, as a hurried player is caught.

import { ESCAPE_DISTANCE, FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const KITCHEN_TARGET = 640;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** The autopilot's eyes: the next obstacle the turkey is about to meet. */
function nextObstacle(state) {
  let nearest = null;
  for (const obstacle of state.obstacles) {
    // A swinging knife's blade reaches well past its nominal right edge, so an
    // obstacle only stops being "next" once it is clearly behind the turkey.
    if (obstacle.x + obstacle.width < PLAYER.x - 70) continue;
    if (nearest === null || obstacle.x < nearest.x) nearest = obstacle;
  }
  return nearest;
}

/** The nearest corn cob ahead of the turkey, if any. */
function nextCorn(state) {
  let nearest = null;
  for (const corn of state.corns) {
    if (corn.x < PLAYER.x) continue;
    if (nearest === null || corn.x < nearest.x) nearest = corn;
  }
  return nearest;
}

/**
 * Steer one step. `skill` is how early the pilot reacts: 1.0 is a good player, 0.45 a
 * clumsy one. A clumsy pilot never ducks, so the knives always find it. Exported so the
 * title screen's demo run can use the same steering as the screenshot scenes.
 */
export function autopilot(state, skill) {
  const turkey = state.turkey;
  const obstacle = nextObstacle(state);
  if (obstacle !== null) {
    // Time until the obstacle's front reaches the turkey, in seconds. A jump is
    // timed, not early: the turkey must still be high enough while the whole
    // obstacle passes under it, so it jumps only inside that window.
    const gap = obstacle.x - (PLAYER.x + PLAYER.width);
    const timeToImpact = gap / Math.max(1, state.speed);
    if (obstacle.kind === 'knife') {
      // Duck from well before the blade arrives until it has swung fully past:
      // the blade's swing reaches about 140 px behind the turkey's front.
      if (skill >= 0.9 && timeToImpact < 0.55 && gap > -140) return { jump: false, duck: true };
    } else if (timeToImpact < 0.22 * skill + 0.06 && timeToImpact > -0.05 && turkey.onGround) {
      return { jump: true, duck: false };
    }
  }
  const corn = nextCorn(state);
  if (corn !== null && obstacle === null && turkey.onGround) {
    const gap = corn.x - (PLAYER.x + PLAYER.width / 2);
    if (gap > 0 && gap < 110 && corn.y < FIELD.groundY - 90) return { jump: true, duck: false };
  }
  return { jump: false, duck: false };
}

/**
 * Set `world` to the named scene (title, play, kitchen or end; any other name is
 * title) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, autopilot(world.state, 1.0), true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'kitchen') {
    for (let index = 0; index < 900 / STEP; index += 1) {
      world.step(STEP, autopilot(world.state, 1.0), false);
      if (world.state.distance >= KITCHEN_TARGET) break;
      if (world.state.status !== 'running') break;
    }
    // A few more seconds inside the kitchen so the scene settles.
    for (let index = 0; index < 3 / STEP; index += 1) {
      if (world.step(STEP, autopilot(world.state, 1.0), false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, autopilot(world.state, 0.45), false) & EVENT_OVER) break;
    }
    // Stage the caught moment: the farmer has closed right in behind the turkey,
    // so the end frame shows the chase ending, not an empty field.
    world.state.farmerGap = 46;
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state, 1.0), false) & EVENT_OVER) break;
  }
  return { screen: world.state.status === 'running' ? SCREEN_PLAY : SCREEN_OVER, best: world.state.score };
}
