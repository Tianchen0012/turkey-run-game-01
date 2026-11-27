// Every pixel is drawn here on a 2D canvas: the turkey, the farmer, the farmyard, the
// kitchen and the forest, the obstacles, the HUD and the screens. No images are loaded;
// the art is original shapes, so the game plays with no network request at all.

import { ESCAPE_DISTANCE, FARMER, FIELD, FONT, PALETTE, PLAYER, STAGES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

/** A deterministic hash of an integer, for placing scenery that never jumps around. */
function hash(n) {
  let h = (n * 2654435761) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.bezierCurveTo(0, 8, 0, 2, 4, 2);
  ctx.bezierCurveTo(6, 2, 8, 4, 8, 5);
  ctx.bezierCurveTo(8, 4, 10, 2, 12, 2);
  ctx.bezierCurveTo(16, 2, 16, 8, 8, 14);
  ctx.closePath();
  ctx.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function stageOf(state) {
    return STAGES[state.stage] ?? STAGES[0];
  }

  function drawSky(state) {
    const stage = stageOf(state);
    if (state.stage === 1) {
      // The kitchen is indoors: a warm plaster wall, no sky, no sun, no clouds.
      const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
      gradient.addColorStop(0, '#d89a55');
      gradient.addColorStop(1, '#b4713a');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      return;
    }
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, stage.skyTop);
    gradient.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // A low autumn sun.
    ctx.fillStyle = '#fff3c4';
    ellipse(ctx, 1080, 110, 46, 46);
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ellipse(ctx, 1080, 110, 70, 70);
    // Drifting clouds, parallaxed against the distance run.
    ctx.fillStyle = 'rgba(255, 248, 236, 0.85)';
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 317 + 140 - state.distance * 8) % 1500 + 1500) % 1500 - 110;
      const cy = 56 + hash(i * 7 + 1) * 130;
      ellipse(ctx, cx, cy, 52, 20);
      ellipse(ctx, cx + 38, cy + 8, 36, 16);
      ellipse(ctx, cx - 40, cy + 10, 30, 14);
    }
  }

  function drawHills(state) {
    // No rolling hills inside the kitchen: the wall meets the floor.
    if (state.stage === 1) return;
    const stage = stageOf(state);
    ctx.fillStyle = stage.hill;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 32) {
      const worldX = x + state.distance * 20;
      const hill = Math.sin(worldX * 0.004) * 42 + Math.sin(worldX * 0.011) * 18;
      ctx.lineTo(x, FIELD.groundY - 60 - hill);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
  }

  function drawGround(state) {
    const stage = stageOf(state);
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
    // Scuffed dirt and grass tufts scrolling past.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    for (let i = 0; i < 26; i += 1) {
      const wx = i * 97 + 31;
      const x = ((wx - state.distance * PX_SCROLL) % (FIELD.width + 120) + FIELD.width + 120) % (FIELD.width + 120) - 60;
      ellipse(ctx, x, FIELD.groundY + 24 + hash(i) * 44, 14 + hash(i * 3) * 10, 4);
    }
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 18; i += 1) {
      const wx = i * 131 + 57;
      const x = ((wx - state.distance * PX_SCROLL) % (FIELD.width + 120) + FIELD.width + 120) % (FIELD.width + 120) - 60;
      const y = FIELD.groundY + 12 + hash(i * 5) * 56;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y - 9);
      ctx.moveTo(x + 4, y);
      ctx.lineTo(x + 8, y - 8);
      ctx.stroke();
    }
  }

  const PX_SCROLL = 40;

  function drawFarmyardDecor(state) {
    // A red barn and a fence line, scrolling with the world.
    const barnX = 980 - ((state.distance * PX_SCROLL) % 2400);
    if (barnX > -260 && barnX < FIELD.width + 60) {
      ctx.fillStyle = '#a63d2f';
      ctx.fillRect(barnX, FIELD.groundY - 190, 220, 190);
      ctx.fillStyle = '#7e2c20';
      ctx.beginPath();
      ctx.moveTo(barnX - 16, FIELD.groundY - 190);
      ctx.lineTo(barnX + 110, FIELD.groundY - 268);
      ctx.lineTo(barnX + 236, FIELD.groundY - 190);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5e2015';
      ctx.fillRect(barnX + 82, FIELD.groundY - 96, 56, 96);
      ctx.strokeStyle = '#e8c9a0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(barnX + 82, FIELD.groundY - 96);
      ctx.lineTo(barnX + 138, FIELD.groundY);
      ctx.moveTo(barnX + 138, FIELD.groundY - 96);
      ctx.lineTo(barnX + 82, FIELD.groundY);
      ctx.stroke();
    }
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 6;
    for (let i = 0; i < 12; i += 1) {
      const x = ((i * 130 - state.distance * PX_SCROLL) % (FIELD.width + 160) + FIELD.width + 160) % (FIELD.width + 160) - 80;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY - 52);
      ctx.lineTo(x, FIELD.groundY);
      ctx.stroke();
    }
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY - 34);
    ctx.lineTo(FIELD.width, FIELD.groundY - 34);
    ctx.moveTo(0, FIELD.groundY - 18);
    ctx.lineTo(FIELD.width, FIELD.groundY - 18);
    ctx.stroke();
  }

  function drawKitchenDecor(state) {
    // A warm kitchen wall: tiles, a window, hanging pots and a table edge.
    ctx.fillStyle = 'rgba(255, 244, 214, 0.16)';
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 16; col += 1) {
        if ((row + col) % 2 === 0) ctx.fillRect(col * 84, 96 + row * 84, 80, 80);
      }
    }
    const winX = 880 - ((state.distance * 12) % 1600);
    if (winX > -200 && winX < FIELD.width + 40) {
      ctx.fillStyle = '#3a5a8c';
      roundRect(ctx, winX, 150, 170, 190, 10);
      ctx.fill();
      ctx.fillStyle = '#bfe3ff';
      ctx.fillRect(winX + 12, 162, 146, 166);
      ctx.fillStyle = '#3a5a8c';
      ctx.fillRect(winX + 80, 162, 10, 166);
      ctx.fillRect(winX + 12, 240, 146, 10);
      ctx.fillStyle = '#fff3c4';
      ellipse(ctx, winX + 48, 200, 22, 22);
    }
    // Hanging copper pots.
    ctx.strokeStyle = '#4a2c14';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      const x = 140 + i * 240 - ((state.distance * 6) % 240);
      ctx.beginPath();
      ctx.moveTo(x, 60);
      ctx.lineTo(x, 108);
      ctx.stroke();
      ctx.fillStyle = '#b87333';
      ellipse(ctx, x, 128, 26, 20);
    }
    // A long kitchen table along the back wall.
    ctx.fillStyle = '#5e3418';
    ctx.fillRect(0, FIELD.groundY - 96, FIELD.width, 18);
    ctx.fillStyle = '#4a2c14';
    ctx.fillRect(60, FIELD.groundY - 78, 16, 78);
    ctx.fillRect(1180, FIELD.groundY - 78, 16, 78);
    // A pumpkin pie cooling on the table.
    ctx.fillStyle = '#d2691e';
    ellipse(ctx, 340, FIELD.groundY - 104, 34, 12);
    ctx.fillStyle = '#e8c9a0';
    ellipse(ctx, 340, FIELD.groundY - 108, 26, 8);
  }

  function drawForestDecor(state) {
    // Pines and oaks crowd in as the turkey nears freedom.
    for (let i = 0; i < 9; i += 1) {
      const wx = i * 197 + 80;
      const x = ((wx - state.distance * 28) % (FIELD.width + 260) + FIELD.width + 260) % (FIELD.width + 260) - 130;
      const h = 150 + hash(i * 11) * 110;
      const top = FIELD.groundY - h;
      ctx.fillStyle = hash(i * 3) > 0.5 ? '#2f5233' : '#3a6b35';
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x - 52, top + h * 0.62);
      ctx.lineTo(x - 26, top + h * 0.62);
      ctx.lineTo(x - 58, top + h);
      ctx.lineTo(x + 58, top + h);
      ctx.lineTo(x + 26, top + h * 0.62);
      ctx.lineTo(x + 52, top + h * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5e3418';
      ctx.fillRect(x - 8, FIELD.groundY - 26, 16, 26);
    }
    // Fallen leaves drifting down.
    ctx.fillStyle = 'rgba(232, 163, 60, 0.8)';
    for (let i = 0; i < 12; i += 1) {
      const lx = (i * 173 + state.time * 34) % (FIELD.width + 40) - 20;
      const ly = (hash(i * 13) * 420 + state.time * 26 + i * 37) % 560 + 40;
      ellipse(ctx, lx, ly, 6, 3);
    }
  }

  function drawCorn(corn) {
    ctx.save();
    ctx.translate(corn.x, corn.y);
    ctx.fillStyle = corn.golden ? PALETTE.gold : PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 19, 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(180, 120, 20, 0.55)';
    for (let r = -1; r <= 1; r += 1) {
      for (let c = -1; c <= 1; c += 1) {
        ctx.beginPath();
        ctx.arc(c * 6, r * 9, 2, 0, TAU);
        ctx.fill();
      }
    }
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(-10, 8);
    ctx.lineTo(-20, 26);
    ctx.lineTo(-4, 18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, 8);
    ctx.lineTo(20, 26);
    ctx.lineTo(4, 18);
    ctx.closePath();
    ctx.fill();
    if (corn.golden) {
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFence(obstacle) {
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(obstacle.x, obstacle.y, 8, obstacle.height);
    ctx.fillRect(obstacle.x + obstacle.width - 8, obstacle.y, 8, obstacle.height);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(obstacle.x - 4, obstacle.y + 8, obstacle.width + 8, 12);
    ctx.fillRect(obstacle.x - 4, obstacle.y + 34, obstacle.width + 8, 12);
  }

  function drawHay(obstacle) {
    ctx.fillStyle = '#d9a441';
    ellipse(ctx, obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, obstacle.width / 2, obstacle.height / 2);
    ctx.strokeStyle = '#a67c2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, obstacle.width / 2 - 10, obstacle.height / 2 - 8, 0, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2, obstacle.width / 4, obstacle.height / 4, 0, 0, TAU);
    ctx.stroke();
  }

  function drawOven(obstacle) {
    const x = obstacle.x;
    const y = obstacle.y;
    ctx.fillStyle = PALETTE.ovenBody;
    roundRect(ctx, x, y, obstacle.width, obstacle.height, 10);
    ctx.fill();
    ctx.fillStyle = '#4a545e';
    ctx.fillRect(x + 14, y + 8, obstacle.width - 28, 16);
    // The door window glows with the fire inside: this is where dinner gets made.
    ctx.fillStyle = PALETTE.ovenDoor;
    roundRect(ctx, x + 16, y + 34, obstacle.width - 32, 52, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenFire;
    const flicker = 0.7 + Math.sin(stateTime * 9 + x) * 0.3;
    ctx.globalAlpha = flicker;
    ctx.beginPath();
    ctx.moveTo(x + 26, y + 78);
    ctx.quadraticCurveTo(x + obstacle.width / 2, y + 34, x + obstacle.width - 26, y + 78);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e8e2d4';
    for (let i = 0; i < 3; i += 1) ellipse(ctx, x + 30 + i * 26, y + 16, 5, 5);
    ctx.fillStyle = '#2f363d';
    ctx.fillRect(x + 8, y + obstacle.height - 12, 10, 12);
    ctx.fillRect(x + obstacle.width - 18, y + obstacle.height - 12, 10, 12);
  }

  let stateTime = 0;

  function drawKnife(obstacle) {
    const swing = Math.sin(obstacle.phase) * 34;
    const x = obstacle.x + swing;
    const top = obstacle.y;
    const bottom = obstacle.y + obstacle.height;
    // The chain up to its hook, and the beam it hangs from.
    ctx.strokeStyle = '#3a3a3a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 15, top - 46);
    ctx.lineTo(x + 15, top);
    ctx.stroke();
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(x - 24, top - 56, 78, 12);
    // The blade, tilted with the swing.
    ctx.save();
    ctx.translate(x + 15, (top + bottom) / 2);
    ctx.rotate(Math.sin(obstacle.phase) * 0.16);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-14, -obstacle.height / 2);
    ctx.lineTo(14, -obstacle.height / 2);
    ctx.lineTo(14, obstacle.height / 2 - 26);
    ctx.lineTo(0, obstacle.height / 2);
    ctx.lineTo(-14, obstacle.height / 2 - 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    roundRect(ctx, -9, -obstacle.height / 2 - 26, 18, 28, 6);
    ctx.fill();
    ctx.restore();
  }

  function drawObstacle(obstacle) {
    if (obstacle.kind === 'fence') drawFence(obstacle);
    else if (obstacle.kind === 'hay') drawHay(obstacle);
    else if (obstacle.kind === 'oven') drawOven(obstacle);
    else if (obstacle.kind === 'knife') drawKnife(obstacle);
  }

  function drawTurkey(state) {
    const turkey = state.turkey;
    const blink = turkey.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    const x = PLAYER.x;
    const top = turkey.y;
    const ducking = turkey.ducking;
    const legSwing = turkey.onGround ? Math.sin(turkey.runPhase * 2) * 10 : 6;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.45;
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    const groundGap = FIELD.groundY - (top + PLAYER.height);
    ellipse(ctx, x + 30, FIELD.groundY + 6, 30 - Math.min(12, groundGap * 0.05), 5);
    // Tail fan, fanned behind.
    const tailColors = PALETTE.tail;
    for (let i = 0; i < 5; i += 1) {
      const angle = -2.4 + i * 0.42;
      ctx.save();
      ctx.translate(x + 12, top + (ducking ? 34 : 30));
      ctx.rotate(angle);
      ctx.fillStyle = tailColors[i];
      ctx.beginPath();
      ctx.ellipse(-26, 0, 26, 11, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    // Legs, running or tucked.
    ctx.strokeStyle = PALETTE.leg;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const hipY = top + (ducking ? 34 : 48);
    ctx.beginPath();
    ctx.moveTo(x + 24, hipY);
    ctx.lineTo(x + 24 + legSwing, FIELD.groundY);
    ctx.moveTo(x + 38, hipY);
    ctx.lineTo(x + 38 - legSwing, FIELD.groundY);
    ctx.stroke();
    // Body.
    ctx.fillStyle = PALETTE.body;
    ellipse(ctx, x + 32, top + (ducking ? 26 : 38), 32, ducking ? 15 : 24);
    ctx.fillStyle = PALETTE.bodyDark;
    ellipse(ctx, x + 26, top + (ducking ? 30 : 46), 22, ducking ? 10 : 14);
    // Wing, flapping a little with the run.
    const flap = turkey.onGround ? Math.sin(turkey.runPhase * 2) * 3 : -8;
    ctx.fillStyle = PALETTE.wing;
    ctx.beginPath();
    ctx.ellipse(x + 30, top + (ducking ? 24 : 36) + flap, 18, 10, -0.5, 0, TAU);
    ctx.fill();
    // Head, neck and face, held high (or stretched forward while ducking).
    const headX = ducking ? x + 58 : x + 52;
    const headY = ducking ? top + 8 : top + 8;
    ctx.strokeStyle = PALETTE.body;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(x + 48, top + (ducking ? 26 : 28));
    ctx.lineTo(headX - 4, headY + 8);
    ctx.stroke();
    ctx.fillStyle = PALETTE.head;
    ellipse(ctx, headX, headY, 12, 11);
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(headX + 8, headY - 2);
    ctx.lineTo(headX + 22, headY + 3);
    ctx.lineTo(headX + 8, headY + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(headX + 4, headY + 12, 4, 7, 0.3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ellipse(ctx, headX + 4, headY - 3, 2.4, 2.4);
    ctx.restore();
  }

  function drawFarmer(state) {
    const gap = state.farmerGap;
    const x = PLAYER.x - gap - 84;
    if (x < -140) return;
    const runPhase = state.turkey.runPhase * 1.15;
    const legSwing = Math.sin(runPhase * 2) * 12;
    const bob = Math.abs(Math.sin(runPhase * 2)) * -4;
    const top = FIELD.groundY - 118 + bob;
    ctx.save();
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ellipse(ctx, x + 42, FIELD.groundY + 6, 36, 5);
    // Legs in overalls.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 32, top + 78);
    ctx.lineTo(x + 32 + legSwing, FIELD.groundY);
    ctx.moveTo(x + 52, top + 78);
    ctx.lineTo(x + 52 - legSwing, FIELD.groundY);
    ctx.stroke();
    // Body: checked shirt and overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, x + 14, top + 34, 58, 50, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(x + 22, top + 56, 42, 28);
    ctx.fillStyle = '#d9c25a';
    ctx.fillRect(x + 24, top + 58, 8, 22);
    ctx.fillRect(x + 52, top + 58, 8, 22);
    // Arms pumping forward, reaching for the turkey.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(x + 62, top + 44);
    ctx.lineTo(x + 88, top + 52 - legSwing * 0.4);
    ctx.moveTo(x + 20, top + 44);
    ctx.lineTo(x + 2, top + 56 + legSwing * 0.4);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, x + 90, top + 52 - legSwing * 0.4, 7, 7);
    ellipse(ctx, x + 0, top + 56 + legSwing * 0.4, 7, 7);
    // Head with a straw hat and a very determined moustache.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, x + 44, top + 18, 17, 16);
    ctx.fillStyle = '#4a2c14';
    ctx.fillRect(x + 28, top + 20, 32, 6);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, x + 44, top + 6, 30, 7);
    ctx.fillRect(x + 30, top - 12, 28, 20);
    ctx.fillStyle = '#1c1c1c';
    ellipse(ctx, x + 50, top + 14, 2.4, 2.4);
    ctx.strokeStyle = '#4a2c14';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 44, top + 28);
    ctx.lineTo(x + 60, top + 28);
    ctx.stroke();
    ctx.restore();
  }

  function drawHud(state, screen, best) {
    ctx.textBaseline = 'alphabetic';
    // Score, top left.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 34px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${state.score}`, 24, 48);
    ctx.font = `500 19px ${FONT}`;
    ctx.fillStyle = '#4a2c14';
    ctx.fillText(`${Math.floor(state.distance)} m  ·  BEST ${Math.max(best, state.score)}`, 24, 76);
    // Escape progress, top centre.
    const barX = FIELD.width / 2 - 190;
    ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
    roundRect(ctx, barX - 10, 18, 400, 52, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${STAGES[state.stage].name.toUpperCase()}  ·  ESCAPE ${ESCAPE_DISTANCE} m`, FIELD.width / 2, 40);
    ctx.fillStyle = 'rgba(255, 248, 236, 0.35)';
    roundRect(ctx, barX, 48, 380, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, barX, 48, Math.max(6, (380 * state.distance) / ESCAPE_DISTANCE), 10, 5);
    ctx.fill();
    // Lives, top right.
    for (let i = 0; i < 3; i += 1) drawHeart(ctx, FIELD.width - 40 - i * 40, 26, 30, i < state.lives);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 17px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('LIVES', FIELD.width - 140, 48);
    // Farmer meter, bottom left: how close the farmer is.
    const closeness = 1 - Math.max(0, Math.min(1, state.farmerGap / FARMER.maxGap));
    ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
    roundRect(ctx, 14, FIELD.height - 52, 260, 38, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('FARMER', 26, FIELD.height - 27);
    ctx.fillStyle = 'rgba(255, 248, 236, 0.35)';
    roundRect(ctx, 104, FIELD.height - 40, 150, 12, 6);
    ctx.fill();
    ctx.fillStyle = closeness > 0.75 ? '#e5534b' : closeness > 0.45 ? '#e8a33c' : '#7fb069';
    roundRect(ctx, 104, FIELD.height - 40, Math.max(4, 150 * closeness), 12, 6);
    ctx.fill();
    if (state.farmerGap < 130 && screen === SCREEN_PLAY) {
      ctx.fillStyle = '#e5534b';
      ctx.font = `800 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText("HE'S RIGHT BEHIND YOU!", FIELD.width / 2, 150);
    }
    // A red flash while the turkey is reeling from a hit.
    if (state.turkey.invulnerable > 0 && screen === SCREEN_PLAY) {
      ctx.fillStyle = `rgba(229, 83, 75, ${0.10 + 0.08 * Math.sin(state.time * 14)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function drawPanel(title, lines, accent, width = 800) {
    const panelX = FIELD.width / 2 - width / 2;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, panelX, 118, width, 470, 18);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    roundRect(ctx, panelX, 118, width, 470, 18);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = `800 58px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(title, FIELD.width / 2, 196);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `500 22px ${FONT}`;
    lines.forEach((line, index) => {
      ctx.fillText(line, FIELD.width / 2, 248 + index * 36);
    });
  }

  function drawTitle(state, best) {
    drawPanel("TURKEY'S GREAT ESCAPE", [
      'Thanksgiving is coming — and you are the main course.',
      'Outrun the farmer, dodge the oven and the carving knife,',
      'grab the corn, and reach the forest 1500 m away.',
      '',
      'SPACE / CLICK — jump      DOWN — duck under the knife',
      'P — pause      M — mute',
      best > 0 ? `Best escape so far: ${best} points` : 'No escape yet. The farmer is hungry.',
    ], PALETTE.gold);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 26px ${FONT}`;
    ctx.textAlign = 'center';
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) ctx.fillText('PRESS SPACE OR CLICK TO RUN', FIELD.width / 2, 540);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawPanel('PAUSED', ['The farmer waits. He is patient. He is also hungry.', '', 'Press P or click to keep running.'], PALETTE.muted);
  }

  function drawOver(state, best) {
    const escaped = state.status === 'escaped';
    const title = escaped ? 'ESCAPED!' : 'CAUGHT!';
    const lines = escaped
      ? ['You made it to the wild woods — no Thanksgiving dinner today!', '', `Score ${state.score}  ·  Best ${Math.max(best, state.score)}`, `Corn gobbled: ${state.cornCollected}  ·  Obstacles dodged: ${state.obstaclesDodged}`]
      : state.cause === 'lives'
        ? ['Three stumbles too many — the farmer scoops you up.', 'Thanksgiving dinner is served...', '', `Score ${state.score}  ·  Best ${Math.max(best, state.score)}`, `You ran ${Math.floor(state.distance)} m of ${ESCAPE_DISTANCE} m`]
        : ['The farmer grabs you by the tail feathers!', 'Thanksgiving dinner is served...', '', `Score ${state.score}  ·  Best ${Math.max(best, state.score)}`, `You ran ${Math.floor(state.distance)} m of ${ESCAPE_DISTANCE} m`];
    drawPanel(title, lines, escaped ? PALETTE.gold : PALETTE.heart, 680);
    ctx.fillStyle = escaped ? PALETTE.gold : PALETTE.text;
    ctx.font = `800 26px ${FONT}`;
    ctx.textAlign = 'center';
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) ctx.fillText('PRESS SPACE OR CLICK TO RUN AGAIN', FIELD.width / 2, 540);
  }

  function draw(state, screen, best) {
    stateTime = state.time;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2b1a12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    drawSky(state);
    drawHills(state);
    if (state.stage === 0) drawFarmyardDecor(state);
    else if (state.stage === 1) drawKitchenDecor(state);
    else drawForestDecor(state);
    drawGround(state);
    for (const corn of state.corns) drawCorn(corn);
    for (const obstacle of state.obstacles) drawObstacle(obstacle);
    drawFarmer(state);
    drawTurkey(state);
    if (screen !== SCREEN_TITLE) drawHud(state, screen, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
