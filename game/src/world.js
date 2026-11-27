// Turkey Run — the world the turkey runs through.
// One job: the parallax scenery behind the play. Three stages — the
// farmyard, the barn and the kitchen — each with its own sky, hills and
// props, so the escape visibly moves from open fields toward the house.

import { VIEW, STAGES } from './config.js';
import { makeRng } from './random.js';

// Pre-rolled scenery so the same seed always draws the same farm.
function buildLayer(seed, count, minX, maxX, minY, maxY) {
  const rng = makeRng(seed);
  const items = [];
  for (let i = 0; i < count; i++) {
    items.push({ x: minX + rng() * (maxX - minX), y: minY + rng() * (maxY - minY), s: 0.6 + rng() * 0.8 });
  }
  return items;
}

const CLOUDS = buildLayer(11, 9, 0, 2600, 40, 190);
const HILLS = buildLayer(23, 7, 0, 2600, 0, 60);
const TREES = buildLayer(37, 14, 0, 2600, 0, 40);
const FENCES = buildLayer(51, 22, 0, 2600, 0, 10);
const PUMPKIN_PATCH = buildLayer(67, 10, 0, 2600, 0, 20);

function wrapX(x, span, offset) {
  const v = (x - offset) % span;
  return v < 0 ? v + span : v;
}

export function drawWorld(ctx, stage, scrollX, distanceM, time) {
  const W = VIEW.width;
  const H = VIEW.height;
  const groundY = VIEW.groundY;

  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, groundY);

  // Sun, low and warm — it is late afternoon on Thanksgiving eve.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(1050, 110, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
  ctx.beginPath();
  ctx.arc(1050, 110, 70, 0, Math.PI * 2);
  ctx.fill();

  // Clouds, drifting slowly.
  ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
  for (const c of CLOUDS) {
    const x = wrapX(c.x, 2600, scrollX * 0.12 + time * 6);
    ctx.beginPath();
    ctx.ellipse(x, c.y, 56 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 34 * c.s, c.y + 6, 40 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hills.
  ctx.fillStyle = stage.hill;
  for (const h of HILLS) {
    const x = wrapX(h.x, 2600, scrollX * 0.25);
    ctx.beginPath();
    ctx.ellipse(x, groundY - 10, 260 * h.s, 70 + h.y, 0, Math.PI, 0);
    ctx.fill();
  }

  // Stage props: trees and fences in the farmyard, the barn itself in
  // the barn stage, the farmhouse kitchen windows in the kitchen.
  const stageIndex = STAGES.indexOf(stage);
  if (stageIndex === 0) {
    for (const t of TREES) {
      const x = wrapX(t.x, 2600, scrollX * 0.45);
      drawTree(ctx, x, groundY - 6, t.s, stage.tree);
    }
    for (const p of PUMPKIN_PATCH) {
      const x = wrapX(p.x, 2600, scrollX * 0.6);
      drawPumpkinProp(ctx, x, groundY - 4, p.s);
    }
  } else if (stageIndex === 1) {
    for (const f of FENCES) {
      const x = wrapX(f.x, 2600, scrollX * 0.5);
      drawFenceProp(ctx, x, groundY);
    }
    drawBarn(ctx, wrapX(900, 2600, scrollX * 0.3), groundY);
  } else {
    // The kitchen: the farmhouse looms behind, windows glowing warm.
    drawFarmhouse(ctx, wrapX(700, 2600, scrollX * 0.3), groundY, time);
    for (const t of TREES) {
      const x = wrapX(t.x, 2600, scrollX * 0.45);
      drawTree(ctx, x, groundY - 6, t.s, stage.tree);
    }
  }

  // Ground: a dirt track with grass tufts rushing past.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = stage.groundTop;
  ctx.fillRect(0, groundY, W, 10);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  const dashOffset = scrollX % 90;
  for (let x = -dashOffset; x < W; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, groundY + 34);
    ctx.lineTo(x + 44, groundY + 34);
    ctx.stroke();
  }
  // Grass tufts.
  ctx.strokeStyle = '#5d8a2a';
  ctx.lineWidth = 3;
  for (let x = -((scrollX * 1.4) % 130); x < W; x += 130) {
    ctx.beginPath();
    ctx.moveTo(x, groundY + 2);
    ctx.lineTo(x - 5, groundY - 10);
    ctx.moveTo(x + 6, groundY + 2);
    ctx.lineTo(x + 10, groundY - 12);
    ctx.stroke();
  }
}

function drawTree(ctx, x, groundY, s, color) {
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(x - 5 * s, groundY - 70 * s, 10 * s, 70 * s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, groundY - 90 * s, 34 * s, 0, Math.PI * 2);
  ctx.arc(x - 24 * s, groundY - 70 * s, 22 * s, 0, Math.PI * 2);
  ctx.arc(x + 24 * s, groundY - 70 * s, 22 * s, 0, Math.PI * 2);
  ctx.fill();
  // A few autumn leaves still hanging on.
  ctx.fillStyle = '#d94f04';
  ctx.beginPath();
  ctx.arc(x - 14 * s, groundY - 100 * s, 6 * s, 0, Math.PI * 2);
  ctx.arc(x + 18 * s, groundY - 84 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawPumpkinProp(ctx, x, groundY, s) {
  ctx.fillStyle = '#e07b1f';
  ctx.beginPath();
  ctx.ellipse(x, groundY - 10 * s, 16 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f7d2c';
  ctx.fillRect(x - 2 * s, groundY - 26 * s, 4 * s, 8 * s);
}

function drawFenceProp(ctx, x, groundY) {
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(x, groundY - 44, 6, 44);
  ctx.fillRect(x + 60, groundY - 44, 6, 44);
  ctx.fillRect(x - 6, groundY - 40, 78, 6);
  ctx.fillRect(x - 6, groundY - 22, 78, 6);
}

function drawBarn(ctx, x, groundY) {
  ctx.fillStyle = '#8a2f24';
  ctx.beginPath();
  ctx.moveTo(x - 130, groundY);
  ctx.lineTo(x - 130, groundY - 150);
  ctx.lineTo(x, groundY - 210);
  ctx.lineTo(x + 130, groundY - 150);
  ctx.lineTo(x + 130, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d1f16';
  ctx.beginPath();
  ctx.moveTo(x - 130, groundY - 150);
  ctx.lineTo(x, groundY - 210);
  ctx.lineTo(x + 130, groundY - 150);
  ctx.lineTo(x + 110, groundY - 150);
  ctx.lineTo(x, groundY - 192);
  ctx.lineTo(x - 110, groundY - 150);
  ctx.closePath();
  ctx.fill();
  // Barn door with a white X.
  ctx.fillStyle = '#6e2318';
  ctx.fillRect(x - 42, groundY - 96, 84, 96);
  ctx.strokeStyle = '#f7e3b0';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 42, groundY - 96);
  ctx.lineTo(x + 42, groundY);
  ctx.moveTo(x + 42, groundY - 96);
  ctx.lineTo(x - 42, groundY);
  ctx.stroke();
}

function drawFarmhouse(ctx, x, groundY, time) {
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(x - 150, groundY - 170, 300, 170);
  ctx.fillStyle = '#8a2f24';
  ctx.beginPath();
  ctx.moveTo(x - 170, groundY - 170);
  ctx.lineTo(x, groundY - 240);
  ctx.lineTo(x + 170, groundY - 170);
  ctx.closePath();
  ctx.fill();
  // Windows, glowing: dinner is being prepared inside.
  const glow = 0.75 + Math.sin(time * 3) * 0.15;
  ctx.fillStyle = `rgba(255, 190, 80, ${glow})`;
  ctx.fillRect(x - 120, groundY - 130, 56, 56);
  ctx.fillRect(x - 28, groundY - 130, 56, 56);
  ctx.fillRect(x + 64, groundY - 130, 56, 56);
  ctx.fillStyle = '#4a2c12';
  ctx.fillRect(x - 120, groundY - 104, 56, 4);
  ctx.fillRect(x - 28, groundY - 104, 56, 4);
  ctx.fillRect(x + 64, groundY - 104, 56, 4);
  // The door the turkey must never go through.
  ctx.fillStyle = '#5d3717';
  ctx.fillRect(x - 24, groundY - 78, 48, 78);
  ctx.fillStyle = '#f2c200';
  ctx.beginPath();
  ctx.arc(x + 16, groundY - 40, 4, 0, Math.PI * 2);
  ctx.fill();
}
