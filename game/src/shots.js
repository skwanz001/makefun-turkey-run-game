// Turkey Run — screenshot staging.
// One job: put the game into a fixed, good-looking state for each
// screenshot the maker takes, from a ?shot= query parameter, with a
// fixed seed so the shot is the same every time it is taken:
//   ?shot=start   — the title screen over the farmyard
//   ?shot=play    — mid-run in the farmyard, turkey jumping a fence,
//                   the farmer close behind
//   ?shot=kitchen — mid-run in the kitchen, oven and swinging knife
//   ?shot=end     — the CAUGHT end screen
// Normal play (no query) is untouched: it starts on the title screen
// with a fresh random seed.

export const SHOT_MODES = ['start', 'play', 'kitchen', 'end'];

export function readShotMode() {
  const q = new URLSearchParams(window.location.search).get('shot');
  return SHOT_MODES.includes(q) ? q : null;
}

// Steps the simulation forward a fixed number of frames without
// drawing, so a staged shot shows a lived-in scene, not frame zero.
// `decide` runs before each step (an autopilot can press jump there);
// stepping stops early if the run ends.
export function fastForward(game, step, frames, decide) {
  const dt = 1 / 60;
  for (let i = 0; i < frames; i++) {
    if (decide) decide(game);
    step(game, dt, true);
    if (game.state !== 'playing') break;
  }
}
