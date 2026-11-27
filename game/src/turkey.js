// Turkey Run — the turkey: physics, drawing, and how it feels.
// One job: the player character. It runs, jumps, slides and dashes,
// and it is drawn as original vector art — a plump brown bird with a
// fanned tail, a red wattle and very worried eyes.

import { TURKEY, VIEW } from './config.js';

export function createTurkey() {
  return {
    y: VIEW.groundY - TURKEY.height, // top of the bird
    vy: 0,
    grounded: true,
    sliding: false,
    slideTimer: 0,
    dashTimer: 0,
    runCycle: 0, // drives the legs and the bob
    squash: 0, // landing squash, decays to 0
    blink: 0,
  };
}

export function turkeyBox(t) {
  // A forgiving hitbox: smaller than the drawing, so a graze reads fair.
  // It follows the bird's real height: jumping lifts the box with it.
  const h = t.sliding ? TURKEY.height * 0.55 : TURKEY.height;
  const w = t.sliding ? TURKEY.width * 1.25 : TURKEY.width * 0.72;
  return {
    x: TURKEY.x + (TURKEY.width - w) / 2,
    y: t.y + (TURKEY.height - h),
    w,
    h,
  };
}

export function updateTurkey(t, input, dt, speed, onJump, onLand) {
  t.runCycle += dt * (speed / 38);
  if (t.squash > 0) t.squash = Math.max(0, t.squash - dt * 4);
  t.blink -= dt;

  if (t.dashTimer > 0) t.dashTimer -= dt;

  // Slide: only on the ground, and it ends by itself.
  if (input.slideHeld && t.grounded && t.slideTimer <= 0) {
    t.sliding = true;
    t.slideTimer = TURKEY.slideTime;
  }
  if (t.slideTimer > 0) {
    t.slideTimer -= dt;
    if (t.slideTimer <= 0) t.sliding = false;
  }

  // Jump: grounded only, and a slide cancels into a jump cleanly.
  if (input.jumpPressed && t.grounded) {
    t.vy = TURKEY.jumpVelocity;
    t.grounded = false;
    t.sliding = false;
    t.slideTimer = 0;
    if (onJump) onJump();
  }

  // Dash: a short burst of speed in the air or on the ground.
  if (input.dashPressed && t.dashTimer <= 0) {
    t.dashTimer = TURKEY.dashTime;
    return TURKEY.dashBoost;
  }

  if (!t.grounded) {
    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    const floor = VIEW.groundY - TURKEY.height;
    if (t.y >= floor) {
      t.y = floor;
      t.vy = 0;
      t.grounded = true;
      t.squash = 1;
      if (onLand) onLand();
    }
  }
  return 0;
}

export function drawTurkey(ctx, t, time) {
  const box = turkeyBox(t);
  const cx = box.x + box.w / 2;
  const ground = VIEW.groundY;
  const bob = t.grounded ? Math.sin(t.runCycle * 2) * 3 : 0;
  const squashY = 1 - t.squash * 0.12;
  const squashX = 1 + t.squash * 0.1;
  const airH = Math.max(0, ground - (t.y + TURKEY.height));

  ctx.save();
  // The bird lifts off the ground when it jumps: its drawing follows
  // its real height, and only the shadow stays on the dirt.
  ctx.translate(cx, ground + bob - airH);
  ctx.scale(squashX, squashY);

  // Shadow under the bird, shrinking as it jumps.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  const shScale = Math.max(0.4, 1 - airH / 500);
  ctx.beginPath();
  ctx.ellipse(0, 4, 46 * shScale, 8 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const legSwing = t.grounded ? Math.sin(t.runCycle * 2) * 14 : 10;
  const bodyY = -TURKEY.height * 0.55;

  // Legs: two orange sticks mid-stride (tucked when sliding).
  ctx.strokeStyle = '#e07b1f';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  if (t.sliding) {
    ctx.beginPath();
    ctx.moveTo(-8, -18);
    ctx.lineTo(-22, 0);
    ctx.moveTo(8, -18);
    ctx.lineTo(24, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-6, -22);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(8, -22);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
  }

  // Tail fan: five feathers spread behind the body.
  const tailColors = ['#a34d12', '#c96a1b', '#e07b1f', '#8a3a0e', '#d94f04'];
  for (let i = 0; i < 5; i++) {
    const angle = -0.9 + i * 0.45;
    const len = 62 - Math.abs(i - 2) * 6;
    ctx.save();
    ctx.translate(-34, bodyY - 6);
    ctx.rotate(angle);
    ctx.fillStyle = tailColors[i];
    ctx.beginPath();
    ctx.ellipse(-len / 2, 0, len / 2, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7e3b0';
    ctx.beginPath();
    ctx.ellipse(-len + 8, 0, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body: a plump brown oval, slightly leaning forward when running.
  const lean = t.grounded ? 0.1 : 0.22;
  ctx.save();
  ctx.translate(0, bodyY);
  ctx.rotate(lean);
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.ellipse(0, 0, 46, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  // Breast feathers: lighter scallops on the front.
  ctx.fillStyle = '#a06838';
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3 - r; c++) {
      ctx.beginPath();
      ctx.arc(6 + c * 14 - r * 7, -14 + r * 14, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Wing, flapping a little with the run.
  const flap = t.grounded ? Math.sin(t.runCycle * 2) * 0.12 : -0.35;
  ctx.save();
  ctx.translate(-6, -4);
  ctx.rotate(flap);
  ctx.fillStyle = '#5d3717';
  ctx.beginPath();
  ctx.ellipse(-4, 0, 26, 15, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // Neck and head, up front and high.
  const headX = 34;
  const headY = bodyY - 52 + (t.sliding ? 18 : 0);
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(22, bodyY - 28);
  ctx.quadraticCurveTo(34, bodyY - 46, headX, headY + 8);
  ctx.stroke();

  // Head.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(headX, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  // Snood and wattle: the red bits that make it a turkey.
  ctx.fillStyle = '#d92038';
  ctx.beginPath();
  ctx.ellipse(headX + 6, headY + 12, 6, 10, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX + 14, headY - 2, 4, 7, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#f2a007';
  ctx.beginPath();
  ctx.moveTo(headX + 12, headY - 4);
  ctx.lineTo(headX + 30, headY + 2);
  ctx.lineTo(headX + 12, headY + 6);
  ctx.closePath();
  ctx.fill();
  // Worried eye: wide open, looking back at the farmer.
  const eyeOpen = t.blink > 0 ? 0.15 : 1;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(headX + 4, headY - 6, 6, 6 * eyeOpen, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(headX + 6, headY - 6, 3 * eyeOpen, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
