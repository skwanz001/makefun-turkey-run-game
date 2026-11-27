// Turkey Run — the game loop and state machine.
// One job: own the whole game. It wires input, audio, the turkey, the
// farmer, the obstacles and the world together, runs the states (title,
// playing, paused, caught, escaped), keeps the score, and stages the
// fixed screenshot scenes. Everything else is a specialist it calls.

import { VIEW, TURKEY, FARMER, RUN, SCORE, ESCAPE_DISTANCE_M, PX_PER_METRE, stageFor } from './config.js';
import { makeRng } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createTurkey, updateTurkey, drawTurkey, turkeyBox } from './turkey.js';
import { createFarmer, updateFarmer, drawFarmer } from './farmer.js';
import {
  createSpawner,
  updateSpawner,
  updateObstacles,
  drawObstacles,
  obstacleBox,
  boxesOverlap,
} from './obstacles.js';
import { drawWorld } from './world.js';
import { drawTitle, drawHud, drawDangerFlash, drawToast, drawPause, drawEnd } from './render.js';
import { readShotMode, fastForward } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const input = createInput(canvas);
const audio = createAudio();

function loadBest() {
  try {
    return Number(window.localStorage.getItem('turkey-run-best') || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem('turkey-run-best', String(value));
  } catch {
    // Private mode or a file:// page: the best score just does not persist.
  }
}

function createGame(seed) {
  return {
    state: 'title', // title | playing | paused | caught | escaped
    seed,
    rng: makeRng(seed),
    time: 0,
    scrollX: 0,
    distanceM: 0,
    score: 0,
    corn: 0,
    hearts: TURKEY.maxHearts,
    speed: RUN.startSpeed,
    turkey: createTurkey(),
    farmer: createFarmer(),
    spawner: createSpawner(makeRng(seed + 1)),
    obstacles: [],
    invulnerable: 0, // seconds of grace after a stumble
    toast: null,
    best: loadBest(),
    dashBonus: 0,
  };
}

let game = createGame((Math.random() * 1e9) | 0);

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function showToast(text, color = '#ffd23e') {
  game.toast = { text, color, time: 1.4 };
}

function currentSpeed() {
  const ramp = Math.min(RUN.maxSpeed, RUN.startSpeed + (game.distanceM / 100) * RUN.speedPer100m);
  const dash = game.turkey.dashTimer > 0 ? TURKEY.dashBoost : 0;
  return ramp + dash;
}

function startRun() {
  const keepBest = game.best;
  const seed = (Math.random() * 1e9) | 0;
  game = createGame(seed);
  game.best = keepBest;
  game.state = 'playing';
  audio.sfx.unlock();
  audio.startMusic();
  audio.sfx.gobble();
  announce('Run! Jump the fences, dodge the knives, reach the forest.');
}

function endRun(escaped) {
  game.state = escaped ? 'escaped' : 'caught';
  audio.stopMusic();
  if (escaped) {
    audio.sfx.escaped();
    announce(`Escaped! Final score ${game.score}.`);
  } else {
    audio.sfx.caught();
    announce(`Caught! Final score ${game.score}. Press R to run again.`);
  }
  if (game.score > game.best) {
    game.best = game.score;
    saveBest(game.best);
  }
}

function stumble(ob) {
  if (game.invulnerable > 0) return;
  game.hearts -= 1;
  game.invulnerable = 1.4;
  game.turkey.blink = 0.3;
  audio.sfx.hit();
  audio.sfx.gobble();
  showToast(game.hearts > 0 ? 'OUCH! The farmer is closer!' : 'OUCH!', '#ff6b6b');
  const caughtByFarmer = updateFarmer(game.farmer, 0, game.speed, true);
  if (game.hearts <= 0 || caughtByFarmer) {
    endRun(false);
  }
}

function step(g, dt, silent = false) {
  g.time += dt;
  if (g.toast) g.toast.time -= dt;
  if (g.invulnerable > 0) g.invulnerable -= dt;

  if (g.state !== 'playing') return;

  g.speed = currentSpeed();
  g.scrollX += g.speed * dt;
  g.distanceM += (g.speed * dt) / PX_PER_METRE;
  g.score += Math.floor((g.speed * dt) / PX_PER_METRE) * SCORE.perMetre / 10;

  // The turkey: jump, slide, dash. A dash plays its own sound.
  const dashBefore = g.turkey.dashTimer;
  updateTurkey(
    g.turkey,
    input,
    dt,
    g.speed,
    () => {
      if (!silent) audio.sfx.jump();
    },
    () => {
      if (!silent) audio.sfx.land();
    },
  );
  if (!silent && g.turkey.dashTimer > 0 && dashBefore <= 0) audio.sfx.dash();

  updateSpawner(g.spawner, dt, g.distanceM, g.speed, g.obstacles);
  updateObstacles(g.obstacles, dt, g.speed, g.time);

  // The farmer gains on every stumble and falls back on clean running.
  if (updateFarmer(g.farmer, dt, g.speed, false)) {
    endRun(false);
    return;
  }

  const tb = turkeyBox(g.turkey);
  for (let i = g.obstacles.length - 1; i >= 0; i--) {
    const ob = g.obstacles[i];
    const obBox = obstacleBox(ob);
    if (ob.kind === 'corn' || ob.kind === 'feather') {
      if (boxesOverlap(tb, obBox)) {
        g.obstacles.splice(i, 1);
        if (ob.kind === 'corn') {
          g.corn += 1;
          g.score += SCORE.corn;
          if (!silent) audio.sfx.corn();
        } else {
          g.score += SCORE.feather;
          showToast('GOLDEN FEATHER! +500', '#ffd700');
          if (!silent) audio.sfx.feather();
        }
      }
      continue;
    }
    // Hazards: a hit costs a heart and the farmer closes in.
    if (boxesOverlap(tb, obBox)) {
      g.obstacles.splice(i, 1);
      stumble(ob);
      if (g.state !== 'playing') return;
      continue;
    }
    // A hazard that just slipped past while the turkey was close to it
    // is a near miss: a small reward for brave flying.
    if (!ob.passed && ob.x + ob.w < tb.x) {
      ob.passed = true;
      const gap = Math.abs(tb.y + tb.h - (ob.y + ob.h));
      if (gap < 120) {
        g.score += SCORE.nearMiss;
        if (!silent) audio.sfx.nearMiss();
      }
    }
  }

  // 2,000 metres: the forest gate. The turkey is safe.
  if (g.distanceM >= ESCAPE_DISTANCE_M) {
    endRun(true);
  }
}

function render(g) {
  const stage = stageFor(g.distanceM);
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawWorld(ctx, stage, g.scrollX, g.distanceM, g.time);
  drawObstacles(ctx, g.obstacles, g.time, g.distanceM);

  // The farmer runs behind the turkey; the turkey in front.
  drawFarmer(ctx, g.farmer, TURKEY.x);
  // Blink while invulnerable: the turkey flickers after a hit.
  const flicker = g.invulnerable > 0 && Math.floor(g.time * 12) % 2 === 0;
  if (!flicker) drawTurkey(ctx, g.turkey, g.time);

  if (g.state === 'title') {
    drawTitle(ctx, g.time, g.best);
  } else if (g.state === 'playing' || g.state === 'paused') {
    drawHud(ctx, g, stage);
    drawDangerFlash(ctx, g, g.time);
    drawToast(ctx, g.toast);
    if (g.state === 'paused') drawPause(ctx);
  } else {
    drawHud(ctx, g, stage);
    drawEnd(ctx, g, g.time);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;

  if (input.mutePressed) {
    const muted = audio.toggleMute();
    showToast(muted ? 'Muted' : 'Sound on');
  }

  if (game.state === 'title' && input.startPressed) {
    audio.sfx.click();
    startRun();
  } else if ((game.state === 'caught' || game.state === 'escaped') && input.startPressed) {
    audio.sfx.click();
    startRun();
  } else if (game.state === 'playing' && input.pausePressed) {
    game.state = 'paused';
    audio.stopMusic();
  } else if (game.state === 'paused' && input.pausePressed) {
    game.state = 'playing';
    audio.startMusic();
  }

  if (game.state !== 'paused' && !shotMode) step(game, dt);
  render(game);
  input.consumeFrame();
  requestAnimationFrame(frame);
}
frame.last = performance.now();

// --- Screenshot staging: fixed scenes for the maker's screenshots. ---
// The autopilot hops whenever a hazard is close, so a staged run
// survives its fast-forward instead of being caught before the shot.
function autoPilot(g) {
  input.jumpPressed = false;
  input.slideHeld = false;
  const tb = turkeyBox(g.turkey);
  const near = g.obstacles.find(
    (o) => o.kind !== 'corn' && o.kind !== 'feather' && o.x + o.w > tb.x && o.x - tb.x < 260,
  );
  if (!near) return;
  if (near.kind === 'knife') {
    // Slide under the swinging knife instead of jumping into it.
    if (g.turkey.grounded) input.slideHeld = true;
  } else if (g.turkey.grounded) {
    input.jumpPressed = true;
  }
}

function stageShot(mode) {
  // The seed comes from the query (?seed=N) so the maker can pick the
  // best-looking deterministic scene for each shot; 7 is the default.
  const seed = Number(new URLSearchParams(window.location.search).get('seed')) || 7;
  if (mode === 'start') {
    game = createGame(seed);
    game.state = 'title';
    game.scrollX = 900;
    return;
  }
  if (mode === 'play') {
    game = createGame(seed);
    game.state = 'playing';
    // Let the run settle: obstacles on screen, farmer in frame.
    fastForward(game, (g, dt) => step(g, dt, true), 210, autoPilot);
    game.toast = null; // a clean shot: no hit toast frozen on screen
    game.farmer.gap = 200; // keep the farmer visible, just behind
    // Freeze the turkey mid-jump over a fence for the shot.
    game.turkey.grounded = false;
    game.turkey.vy = -320;
    game.turkey.y = VIEW.groundY - TURKEY.height - 130;
    return;
  }
  if (mode === 'kitchen') {
    game = createGame(seed);
    game.state = 'playing';
    game.distanceM = 1420;
    game.score = 15400;
    game.corn = 9;
    game.scrollX = 1420 * PX_PER_METRE;
    // Step the run forward, but stop well short of the 2,000 m escape
    // so the shot stays a kitchen run, not the escaped end screen.
    fastForward(
      game,
      (g, dt) => {
        if (g.distanceM < 1720) step(g, dt, true);
      },
      200,
      autoPilot,
    );
    game.toast = null;
    game.farmer.gap = 200; // keep the farmer visible, just behind
    game.turkey.grounded = false;
    game.turkey.vy = -260;
    game.turkey.y = VIEW.groundY - TURKEY.height - 110;
    return;
  }
  if (mode === 'end') {
    game = createGame(seed);
    game.state = 'caught';
    game.distanceM = 1180;
    game.score = 12450;
    game.corn = 7;
    game.hearts = 0;
    game.farmer.gap = 12;
    game.scrollX = 1180 * PX_PER_METRE;
    return;
  }
}

const shotMode = readShotMode();
if (shotMode) {
  stageShot(shotMode);
  // One still frame for the screenshot; the loop keeps it alive so the
  // page can be captured whenever the browser is ready.
  render(game);
  // Keep rendering (the scene is static for title/end; for play shots
  // the world keeps moving gently, which is fine — the capture takes
  // the frame it sees).
}
requestAnimationFrame(frame);

// Exposed for automated play-testing in a headless browser.
window.__turkeyRun = {
  game: () => game,
  startRun,
  input,
};
