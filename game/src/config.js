// Every tuning number, colour and formation in one place. The pitch is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// The green rectangle the animals play on, inside the stands.
export const PITCH = { x: 96, y: 96, width: 1088, height: 528 };
export const GOAL_MOUTH = { top: 300, bottom: 420, depth: 30 };
export const GOAL_LINE_LEFT = PITCH.x;
export const GOAL_LINE_RIGHT = PITCH.x + PITCH.width;

export const MATCH_SECONDS = 120;
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 22,
  keeperRadius: 30,
  walkSpeed: 205,
  sprintSpeed: 305,
  staminaMax: 100,
  staminaDrain: 32,
  staminaRegen: 14,
  staminaFloor: 15,
};

export const BALL = {
  radius: 9,
  friction: 0.7,
  dribbleSpeed: 230,
  passSpeed: 430,
  shootSpeed: 640,
  maxSpeed: 780,
};

// Seeded random so the screenshot scenes and the self-test always replay the
// same match. Normal play reseeds from the clock at boot.
let seedState = 20261207;
export function setSeed(seed) {
  seedState = seed >>> 0;
}
export function rng() {
  seedState = (seedState + 0x6d2b79f5) >>> 0;
  let t = seedState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function pickBetween(low, high) {
  return low + (high - low) * rng();
}

export const TEAMS = {
  dogs: {
    name: 'DOGS',
    fur: '#c47a2e',
    furDark: '#8a5420',
    ear: '#7a4a1c',
    shirt: '#e8590c',
    shorts: '#ffffff',
    attackX: GOAL_LINE_RIGHT,
    defendX: GOAL_LINE_LEFT,
  },
  cats: {
    name: 'CATS',
    fur: '#9aa5b1',
    furDark: '#6b7683',
    ear: '#5d6b7a',
    shirt: '#1971c2',
    shorts: '#f1f3f5',
    attackX: GOAL_LINE_LEFT,
    defendX: GOAL_LINE_RIGHT,
  },
};

// Kickoff spots, from each team's own left-to-right view: keeper, two backs,
// one middle, one forward. Mirrored for the team defending the right goal.
export const FORMATION = [
  { role: 'keeper', x: 0.06, y: 0.5, species: 'keeper' },
  { role: 'back', x: 0.24, y: 0.28, species: 'field' },
  { role: 'back', x: 0.24, y: 0.72, species: 'field' },
  { role: 'mid', x: 0.45, y: 0.5, species: 'field' },
  { role: 'forward', x: 0.62, y: 0.5, species: 'field' },
];

export const PALETTE = {
  grassLight: '#3f9e4d',
  grassDark: '#35873f',
  line: '#f8f9fa',
  stand: '#2b2d42',
  standRoof: '#1d1e2e',
  crowd: ['#ffd43b', '#ff8787', '#74c0fc', '#b197fc', '#ffa94d', '#e599f7', '#ffffff'],
  scoreboard: '#14161f',
  scoreboardText: '#ffffff',
  gold: '#ffd43b',
  ball: '#ffffff',
  ballMark: '#212529',
};

export const FONT = '"Arial Black", "Segoe UI", system-ui, sans-serif';
export const FONT_BODY = '"Segoe UI", system-ui, sans-serif';
