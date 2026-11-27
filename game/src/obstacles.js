// Turkey Run — obstacles and pickups.
// One job: everything the turkey must dodge or collect. Fences and hay
// bales are jumped, pumpkins are jumped, the swinging carving knife is
// timed, the oven is jumped over, corn is eaten and the golden feather
// is a rare bonus. All art is drawn here, in code.

import { VIEW, RUN, SCORE, stageFor } from './config.js';
import { pick, range, chance } from './random.js';

// kind -> {w, h, ground (sits on ground?), score, draw}
const KINDS = {
  fence: { w: 46, h: 74, y: VIEW.groundY - 74 },
  haybale: { w: 84, h: 62, y: VIEW.groundY - 62 },
  pumpkin: { w: 56, h: 52, y: VIEW.groundY - 52, rolls: true },
  oven: { w: 130, h: 110, y: VIEW.groundY - 110 },
  knife: { w: 30, h: 190, hang: true }, // swings from the top of the screen
  corn: { w: 40, h: 40, pickup: true },
  feather: { w: 44, h: 30, pickup: true },
};

export function createSpawner(rng) {
  return { rng, timer: 1.1, nextAt: 1.1 };
}

function availableKinds(distanceM) {
  const kinds = ['fence', 'haybale', 'corn'];
  if (distanceM > 150) kinds.push('pumpkin');
  if (distanceM > 350) kinds.push('knife');
  if (distanceM > 650) kinds.push('haybale', 'fence');
  if (distanceM > 1350) kinds.push('oven', 'knife', 'oven');
  return kinds;
}

export function updateSpawner(sp, dt, distanceM, speed, obstacles) {
  sp.timer -= dt;
  if (sp.timer > 0) return;
  // Spawn a little faster as the run speeds up, and a little closer
  // together in the kitchen — the danger grows with the distance.
  const pressure = Math.min(1, distanceM / 2000);
  sp.timer = range(sp.rng, RUN.spawnMin, RUN.spawnMax) * (1 - pressure * 0.25);
  const kind = pick(sp.rng, availableKinds(distanceM));
  spawnObstacle(sp, obstacles, kind, distanceM);
  // A second obstacle right behind the first, sometimes, so the player
  // has to chain a jump and a slide — but never so close that the chain
  // is impossible to clear.
  if (chance(sp.rng, 0.15 + pressure * 0.15)) {
    spawnObstacle(sp, obstacles, pick(sp.rng, availableKinds(distanceM)), distanceM, 420);
  }
}

function spawnObstacle(sp, obstacles, kind, distanceM, extraX = 0) {
  const def = KINDS[kind];
  const x = VIEW.width + 60 + extraX;
  const ob = {
    kind,
    x,
    y: def.y ?? 0,
    w: def.w,
    h: def.h,
    seed: sp.rng() * Math.PI * 2,
    swing: 0,
    passed: false,
    bobPhase: sp.rng() * Math.PI * 2,
  };
  if (kind === 'corn') ob.y = VIEW.groundY - 150 - range(sp.rng, 0, 90);
  if (kind === 'feather') ob.y = VIEW.groundY - 210;
  if (kind === 'knife') ob.y = 0;
  obstacles.push(ob);
}

export function updateObstacles(obstacles, dt, speed, time) {
  for (const ob of obstacles) {
    ob.x -= speed * dt;
    if (ob.kind === 'pumpkin') ob.seed += dt * 6;
    if (ob.kind === 'knife') {
      // The knife swings like a pendulum; its danger zone moves.
      ob.swing = Math.sin(time * 2.2 + ob.seed) * 0.9;
    }
    if (ob.kind === 'corn' || ob.kind === 'feather') {
      ob.y += Math.sin(time * 3 + ob.bobPhase) * 12 * dt;
    }
  }
  // Drop anything far behind the screen.
  for (let i = obstacles.length - 1; i >= 0; i--) {
    if (obstacles[i].x + obstacles[i].w < -80) obstacles.splice(i, 1);
  }
}

// The knife's blade hangs from a pivot at the top; its tip is where the
// danger is. This is the box the turkey actually collides with.
export function obstacleBox(ob) {
  if (ob.kind === 'knife') {
    const pivotX = ob.x + ob.w / 2;
    const len = 190;
    const tipX = pivotX + Math.sin(ob.swing) * len * 0.85;
    const tipY = 60 + Math.cos(ob.swing) * len * 0.85;
    return { x: tipX - 14, y: tipY - 60, w: 28, h: 120 };
  }
  // Forgiving boxes: a graze is not a hit.
  const pad = ob.kind === 'oven' ? 8 : 10;
  return { x: ob.x + pad, y: ob.y + pad * 0.6, w: ob.w - pad * 2, h: ob.h - pad };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function drawObstacles(ctx, obstacles, time, distanceM) {
  for (const ob of obstacles) drawObstacle(ctx, ob, time);
}

function drawObstacle(ctx, ob, time) {
  ctx.save();
  switch (ob.kind) {
    case 'fence': {
      ctx.fillStyle = '#6e4520';
      ctx.fillRect(ob.x, ob.y + 10, 8, ob.h - 10);
      ctx.fillRect(ob.x + ob.w - 8, ob.y + 10, 8, ob.h - 10);
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(ob.x - 4, ob.y, ob.w + 8, 12);
      ctx.fillRect(ob.x - 4, ob.y + 30, ob.w + 8, 12);
      // A little "KEEP OUT" sign, nailed on crooked.
      ctx.fillStyle = '#f7e3b0';
      ctx.fillRect(ob.x + 6, ob.y + 44, 34, 18);
      ctx.fillStyle = '#b3312a';
      ctx.font = 'bold 9px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KEEP OUT', ob.x + 23, ob.y + 57);
      break;
    }
    case 'haybale': {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.ellipse(ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2, ob.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a67c1e';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2 - 8 - i * 8, ob.h / 2 - 6 - i * 6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'pumpkin': {
      ctx.save();
      ctx.translate(ob.x + ob.w / 2, ob.y + ob.h / 2);
      ctx.rotate(ob.seed);
      ctx.fillStyle = '#e07b1f';
      ctx.beginPath();
      ctx.ellipse(0, 0, 28, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b35c0e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      // A carved, grinning face — the farm's idea of a joke.
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.moveTo(-14, -6);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.moveTo(6, -6);
      ctx.lineTo(14, -6);
      ctx.lineTo(10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-12, 8);
      ctx.quadraticCurveTo(0, 16, 12, 8);
      ctx.quadraticCurveTo(0, 12, -12, 8);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'oven': {
      // A big farmhouse oven, door glowing with fire inside.
      ctx.fillStyle = '#3a3a3f';
      ctx.beginPath();
      ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 8);
      ctx.fill();
      ctx.fillStyle = '#222228';
      ctx.fillRect(ob.x + 8, ob.y + 8, ob.w - 16, 18);
      // Fire glow behind the door window, flickering.
      const flicker = 0.7 + Math.sin(time * 11 + ob.seed) * 0.3;
      ctx.fillStyle = `rgba(255, ${Math.floor(120 + 60 * flicker)}, 20, ${0.75 * flicker})`;
      ctx.beginPath();
      ctx.roundRect(ob.x + 18, ob.y + 38, ob.w - 36, 44, 6);
      ctx.fill();
      ctx.fillStyle = '#ff5a1f';
      ctx.beginPath();
      ctx.moveTo(ob.x + 30, ob.y + 76);
      ctx.quadraticCurveTo(ob.x + 45, ob.y + 46, ob.x + 60, ob.y + 76);
      ctx.quadraticCurveTo(ob.x + 78, ob.y + 50, ob.x + 95, ob.y + 76);
      ctx.closePath();
      ctx.fill();
      // "HOT!" warning plate.
      ctx.fillStyle = '#f7e3b0';
      ctx.fillRect(ob.x + ob.w / 2 - 22, ob.y + 88, 44, 16);
      ctx.fillStyle = '#b3312a';
      ctx.font = 'bold 11px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', ob.x + ob.w / 2, ob.y + 100);
      // Chimney smoke.
      ctx.fillStyle = 'rgba(200,200,200,0.5)';
      ctx.beginPath();
      ctx.arc(ob.x + ob.w - 18, ob.y - 14 - Math.sin(time * 2 + ob.seed) * 4, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'knife': {
      const pivotX = ob.x + ob.w / 2;
      const pivotY = 0;
      const len = 190;
      const tipX = pivotX + Math.sin(ob.swing) * len;
      const tipY = pivotY + Math.cos(ob.swing) * len;
      // The rope it hangs from.
      ctx.strokeStyle = '#4a2c12';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(tipX, tipY - 40);
      ctx.stroke();
      // The carving knife itself: long, silver, and very sharp.
      ctx.save();
      ctx.translate(tipX, tipY - 40);
      ctx.rotate(ob.swing);
      ctx.fillStyle = '#dfe6ec';
      ctx.beginPath();
      ctx.moveTo(-8, -60);
      ctx.lineTo(8, -60);
      ctx.lineTo(4, 30);
      ctx.lineTo(0, 44);
      ctx.lineTo(-4, 30);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9aa5ad';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -58);
      ctx.lineTo(0, 40);
      ctx.stroke();
      // Wooden handle.
      ctx.fillStyle = '#6e4520';
      ctx.fillRect(-7, -84, 14, 26);
      ctx.restore();
      break;
    }
    case 'corn': {
      ctx.save();
      ctx.translate(ob.x + ob.w / 2, ob.y + ob.h / 2);
      ctx.rotate(Math.sin(time * 2 + ob.bobPhase) * 0.15);
      ctx.fillStyle = '#f2c200';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9a400';
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          ctx.beginPath();
          ctx.arc(c * 6, r * 9, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#3f7d2c';
      ctx.beginPath();
      ctx.ellipse(-10, 8, 6, 12, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'feather': {
      ctx.save();
      ctx.translate(ob.x + ob.w / 2, ob.y + ob.h / 2);
      ctx.rotate(Math.sin(time * 2.5 + ob.bobPhase) * 0.3);
      // A golden feather, glowing faintly: worth 500.
      ctx.shadowColor = '#ffd700';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 20, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(4, 18);
      ctx.stroke();
      ctx.restore();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

export { SCORE };
