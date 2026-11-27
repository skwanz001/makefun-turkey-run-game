// Turkey Run — screens and HUD.
// One job: everything drawn on top of the world — the title screen, the
// running HUD (score, distance, hearts, stage), the pause veil, and the
// two end screens (caught or escaped) with their restart buttons.

import { VIEW, ESCAPE_DISTANCE_M, TURKEY } from './config.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';

function panel(ctx, x, y, w, h, fill = 'rgba(43, 26, 16, 0.82)') {
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#f2c200';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
}

function bigText(ctx, text, x, y, size, color, outline = '#4a2c12') {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = outline;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function smallText(ctx, text, x, y, size, color, align = 'center') {
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawTitle(ctx, time, best) {
  const W = VIEW.width;
  const H = VIEW.height;
  // Warm veil so the title reads over the farmyard.
  ctx.fillStyle = 'rgba(43, 26, 16, 0.45)';
  ctx.fillRect(0, 0, W, H);

  // A roasted-turkey poster gag: the menu the turkey is running from.
  panel(ctx, W / 2 - 330, 56, 660, 96, 'rgba(255, 248, 230, 0.94)');
  smallText(ctx, "TONIGHT'S MENU", W / 2, 84, 20, '#b3312a');
  smallText(ctx, 'Roast Turkey with all the trimmings — 6 PM sharp', W / 2, 116, 22, '#4a2c12');

  bigText(ctx, 'TURKEY RUN', W / 2, 250, 110, '#ffd23e');
  bigText(ctx, 'THE GREAT THANKSGIVING ESCAPE', W / 2, 322, 34, '#fff8e6');

  smallText(ctx, 'You are the turkey. Dinner is at 6. Run 2,000 m to the forest.', W / 2, 380, 24, '#fff8e6');
  smallText(ctx, 'The farmer is right behind you — and the oven is already hot.', W / 2, 412, 24, '#ffb37a');

  // Controls card.
  panel(ctx, W / 2 - 290, 448, 580, 118);
  smallText(ctx, 'SPACE / CLICK — jump      ↓ — slide      SHIFT — dash', W / 2, 478, 22, '#fff8e6');
  smallText(ctx, 'Eat corn (+100) · grab the golden feather (+500)', W / 2, 510, 20, '#ffd23e');
  smallText(ctx, 'Dodge fences, pumpkins, carving knives and ovens', W / 2, 538, 20, '#ffd23e');

  // Start prompt, pulsing.
  const pulse = 0.7 + Math.sin(time * 4) * 0.3;
  ctx.globalAlpha = pulse;
  bigText(ctx, 'PRESS SPACE OR CLICK TO RUN', W / 2, 620, 30, '#ffd23e');
  ctx.globalAlpha = 1;

  if (best > 0) smallText(ctx, `Best score: ${best.toLocaleString('en-US')}`, W / 2, 668, 20, '#fff8e6');
  smallText(ctx, 'M — mute · P — pause', W / 2, 696, 16, 'rgba(255,248,230,0.7)');
}

export function drawHud(ctx, game, stage) {
  const W = VIEW.width;
  const { score, distanceM, hearts } = game;

  // Score, top left.
  panel(ctx, 20, 16, 250, 64, 'rgba(43, 26, 16, 0.72)');
  smallText(ctx, 'SCORE', 40, 36, 15, '#ffd23e', 'left');
  ctx.font = `900 30px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff8e6';
  ctx.fillText(score.toLocaleString('en-US'), 40, 60);

  // Distance bar, top centre: how far to the forest.
  const barW = 420;
  const barX = W / 2 - barW / 2;
  panel(ctx, barX - 10, 16, barW + 20, 64, 'rgba(43, 26, 16, 0.72)');
  smallText(ctx, `${stage.name}  ·  ${Math.floor(distanceM)} / ${ESCAPE_DISTANCE_M} m`, W / 2, 36, 15, '#ffd23e');
  ctx.fillStyle = '#3a2415';
  ctx.beginPath();
  ctx.roundRect(barX, 50, barW, 14, 7);
  ctx.fill();
  const prog = Math.min(1, distanceM / ESCAPE_DISTANCE_M);
  ctx.fillStyle = '#7bc043';
  ctx.beginPath();
  ctx.roundRect(barX, 50, barW * prog, 14, 7);
  ctx.fill();
  // Little forest flag at the end of the bar.
  ctx.fillStyle = '#fff8e6';
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('🌲 forest', barX + barW + 4, 57);

  // Hearts, top right. No label needed: three hearts read as lives.
  panel(ctx, W - 210, 16, 190, 64, 'rgba(43, 26, 16, 0.72)');
  for (let i = 0; i < TURKEY.maxHearts; i++) {
    const x = W - 180 + i * 52;
    drawHeart(ctx, x, 48, i < hearts);
  }
}

function drawHeart(ctx, x, y, full) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.15, 1.15);
  ctx.fillStyle = full ? '#e63946' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-16, -4, -8, -14, 0, -6);
  ctx.bezierCurveTo(8, -14, 16, -4, 0, 10);
  ctx.fill();
  ctx.restore();
}

export function drawDangerFlash(ctx, game, time) {
  // The screen edges burn red while the farmer is nearly on the bird.
  const closeness = 1 - game.farmer.gap / 340;
  if (closeness < 0.45) return;
  const alpha = (closeness - 0.45) * 0.5 * (0.7 + Math.sin(time * 8) * 0.3);
  const grad = ctx.createLinearGradient(0, 0, VIEW.width, 0);
  grad.addColorStop(0, `rgba(230, 57, 70, ${alpha})`);
  grad.addColorStop(0.25, 'rgba(230, 57, 70, 0)');
  grad.addColorStop(0.75, 'rgba(230, 57, 70, 0)');
  grad.addColorStop(1, `rgba(230, 57, 70, ${alpha})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

export function drawToast(ctx, toast) {
  if (!toast || toast.time <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, toast.time * 2);
  bigText(ctx, toast.text, VIEW.width / 2, 150, 34, toast.color || '#ffd23e');
  ctx.restore();
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(43, 26, 16, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  bigText(ctx, 'PAUSED', VIEW.width / 2, 330, 72, '#fff8e6');
  smallText(ctx, 'Press P to keep running', VIEW.width / 2, 400, 24, '#ffd23e');
}

export function drawEnd(ctx, game, time) {
  const W = VIEW.width;
  const escaped = game.state === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(31, 90, 40, 0.55)' : 'rgba(60, 10, 10, 0.55)';
  ctx.fillRect(0, 0, W, VIEW.height);

  if (escaped) {
    // Confetti over the forest.
    for (let i = 0; i < 90; i++) {
      const x = (i * 137.5 + time * 60) % W;
      const y = (i * 89.3 + time * 140) % VIEW.height;
      ctx.fillStyle = ['#ffd23e', '#e63946', '#7bc043', '#fff8e6'][i % 4];
      ctx.fillRect(x, y, 8, 12);
    }
    bigText(ctx, 'ESCAPED!', W / 2, 220, 100, '#7bc043', '#1f3d12');
    smallText(ctx, 'You made it to the forest. Thanksgiving is cancelled — for you, anyway.', W / 2, 300, 26, '#fff8e6');
  } else {
    bigText(ctx, 'CAUGHT!', W / 2, 220, 100, '#e63946', '#3d0a0a');
    smallText(ctx, 'The farmer got you. Dinner is at 6 PM sharp.', W / 2, 300, 26, '#fff8e6');
    smallText(ctx, 'Somewhere, a cranberry sauce is already waiting.', W / 2, 336, 22, '#ffb37a');
  }

  panel(ctx, W / 2 - 260, 380, 520, 150);
  smallText(ctx, 'FINAL SCORE', W / 2, 410, 18, '#ffd23e');
  ctx.font = `900 52px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e6';
  ctx.fillText(game.score.toLocaleString('en-US'), W / 2, 452);
  smallText(
    ctx,
    `${Math.floor(game.distanceM)} m run  ·  ${game.corn} corn eaten  ·  best ${game.best.toLocaleString('en-US')}`,
    W / 2,
    500,
    20,
    '#ffd23e',
  );

  const pulse = 0.7 + Math.sin(time * 4) * 0.3;
  ctx.globalAlpha = pulse;
  bigText(ctx, 'PRESS R OR CLICK TO RUN AGAIN', W / 2, 590, 30, '#ffd23e');
  ctx.globalAlpha = 1;
}
