// Turkey Run — tuning constants and stage palettes.
// One job: every number the game balances on lives here, so tuning
// never means hunting through the draw code. Distances are in metres,
// speeds in pixels per second, canvas space is 1280 x 720.

export const VIEW = { width: 1280, height: 720, groundY: 600 };

// How far the turkey must run to reach the forest and be safe.
export const ESCAPE_DISTANCE_M = 2000;
// Pixels the turkey covers for every metre of the run.
export const PX_PER_METRE = 4.2;

export const TURKEY = {
  x: 300, // fixed screen position; the world scrolls past it
  width: 92,
  height: 96,
  jumpVelocity: -1200,
  gravity: 3200,
  slideTime: 0.55, // seconds a slide lasts
  dashTime: 0.28,
  dashBoost: 520, // extra px/s while dashing
  maxHearts: 3,
};

export const FARMER = {
  // Gap in pixels between the farmer and the turkey. A stumble shrinks
  // it; clean running lets it grow back. Zero means caught.
  startGap: 260,
  maxGap: 340,
  stumbleShrink: 90,
  recoverPerSecond: 32,
  catchGap: 4,
};

export const RUN = {
  startSpeed: 430,
  speedPer100m: 26,
  maxSpeed: 800,
  // Minimum / maximum gap in seconds between obstacle spawns.
  spawnMin: 0.62,
  spawnMax: 1.25,
};

export const SCORE = {
  corn: 100,
  feather: 500,
  perMetre: 10,
  nearMiss: 25,
};

// Three stages of the escape. The farmyard is open and golden, the barn
// is darker and tighter, the kitchen is where the oven and the knives
// live — the danger the turkey is actually running from.
export const STAGES = [
  {
    name: 'THE FARMYARD',
    fromM: 0,
    skyTop: '#f7b733',
    skyBottom: '#f9e2a0',
    ground: '#8a5a2b',
    groundTop: '#b07a3e',
    hill: '#c98a3d',
    tree: '#7a5c1e',
    accent: '#d94f04',
  },
  {
    name: 'THE BARN',
    fromM: 650,
    skyTop: '#e08a3c',
    skyBottom: '#f2c98a',
    ground: '#6e4520',
    groundTop: '#96602e',
    hill: '#a06a2e',
    tree: '#5f4517',
    accent: '#b33c00',
  },
  {
    name: 'THE KITCHEN',
    fromM: 1350,
    skyTop: '#7a2e12',
    skyBottom: '#e08a4a',
    ground: '#4a2c1c',
    groundTop: '#7a4a28',
    hill: '#5c3a22',
    tree: '#3e2412',
    accent: '#ff5a1f',
  },
];

export function stageFor(distanceM) {
  let stage = STAGES[0];
  for (const s of STAGES) if (distanceM >= s.fromM) stage = s;
  return stage;
}
