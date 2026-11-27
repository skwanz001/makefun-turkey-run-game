// Turkey Run — the farmer: the chase.
// One job: the threat behind the turkey. He runs a fixed distance back,
// closes in when the turkey stumbles, and drops back when the turkey
// runs clean. His drawing is original vector art: straw hat, red
// shirt, blue overalls, and a pitchfork held high.

import { FARMER, VIEW } from './config.js';

export function createFarmer() {
  return {
    gap: FARMER.startGap, // pixels behind the turkey
    runCycle: 0,
    shout: 0, // timer for the "HEY!" bubble after a stumble
  };
}

// Returns true when the farmer has caught the turkey.
export function updateFarmer(f, dt, speed, stumbled) {
  f.runCycle += dt * (speed / 34);
  if (stumbled) {
    f.gap = Math.max(FARMER.catchGap, f.gap - FARMER.stumbleShrink);
    f.shout = 1.2;
  } else {
    // Clean running earns breathing room, slowly.
    f.gap = Math.min(FARMER.maxGap, f.gap + FARMER.recoverPerSecond * dt);
  }
  if (f.shout > 0) f.shout -= dt;
  return f.gap <= FARMER.catchGap;
}

export function drawFarmer(ctx, f, turkeyX) {
  const x = turkeyX - f.gap;
  const ground = VIEW.groundY;
  const bob = Math.sin(f.runCycle * 2) * 3;
  const legSwing = Math.sin(f.runCycle * 2) * 16;
  // He looms larger the closer he gets: a little menace, for free.
  const closeness = 1 - f.gap / FARMER.maxGap;
  const scale = 1 + closeness * 0.25;

  ctx.save();
  ctx.translate(x, ground + bob);
  ctx.scale(scale, scale);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 40, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs: blue overalls, mid-stride.
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -58);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(6, -58);
  ctx.lineTo(6 - legSwing, 0);
  ctx.stroke();

  // Body: red plaid shirt.
  ctx.fillStyle = '#b3312a';
  ctx.beginPath();
  ctx.roundRect(-20, -108, 40, 54, 10);
  ctx.fill();
  // Plaid lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-20, -92);
  ctx.lineTo(20, -92);
  ctx.moveTo(-20, -74);
  ctx.lineTo(20, -74);
  ctx.moveTo(-4, -108);
  ctx.lineTo(-4, -54);
  ctx.moveTo(8, -108);
  ctx.lineTo(8, -54);
  ctx.stroke();
  // Overall straps.
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(-14, -108, 7, 26);
  ctx.fillRect(7, -108, 7, 26);

  // Arms: one pumping, one holding the pitchfork up.
  ctx.strokeStyle = '#b3312a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-18, -100);
  ctx.lineTo(-30, -78 + legSwing * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18, -100);
  ctx.lineTo(34, -128);
  ctx.stroke();

  // Pitchfork, held high and glinting.
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(34, -128);
  ctx.lineTo(52, -178);
  ctx.stroke();
  ctx.strokeStyle = '#cfd6dd';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(52 + i * 6, -178);
    ctx.lineTo(52 + i * 8, -196);
    ctx.stroke();
  }

  // Head: round, red-faced, moustached, furious.
  ctx.fillStyle = '#f0c08a';
  ctx.beginPath();
  ctx.arc(0, -126, 17, 0, Math.PI * 2);
  ctx.fill();
  // Moustache.
  ctx.fillStyle = '#4a2c12';
  ctx.beginPath();
  ctx.ellipse(-4, -118, 9, 3.5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(5, -118, 9, 3.5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Angry eyes under the brim.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(-6, -130, 2.5, 0, Math.PI * 2);
  ctx.arc(6, -130, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Straw hat.
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(0, -140, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -146, 17, 10, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#b3312a';
  ctx.fillRect(-17, -146, 34, 4);

  ctx.restore();

  // Shout bubble when he nearly has the bird. It stays on screen even
  // when the farmer himself is at the very edge.
  if (f.shout > 0 || closeness > 0.55) {
    const text = f.shout > 0 ? 'HEY! GET BACK HERE!' : '!';
    ctx.save();
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    const w = ctx.measureText(text).width + 24;
    const centerX = Math.max(w / 2 + 8, Math.min(1280 - w / 2 - 8, x));
    const bx = centerX - w / 2;
    const by = ground - 250;
    ctx.fillStyle = '#fff8e6';
    ctx.strokeStyle = '#4a2c12';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(bx, by, w, 40, 12);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX - 8, by + 38);
    ctx.lineTo(centerX + 8, by + 38);
    ctx.lineTo(centerX, by + 54);
    ctx.closePath();
    ctx.fillStyle = '#fff8e6';
    ctx.fill();
    ctx.fillStyle = '#b3312a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, centerX, by + 21);
    ctx.restore();
  }
}
