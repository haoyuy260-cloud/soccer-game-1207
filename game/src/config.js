// Pocket Strikers — tuning, pitch geometry, teams and names.
// One clear job: every number the game balances on lives here.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The pitch, in canvas pixels. The camera never moves: the whole match
// is visible at once, so every screenshot reads at a glance.
export const PITCH = {
  left: 76,
  right: 1204,
  top: 104,
  bottom: 716,
  goalMouthHalf: 58,
  goalDepth: 30,
  spotLeft: 190,
  spotRight: 1090,
};

export const MATCH_SECONDS = 120;
export const GOAL_CELEBRATION_SECONDS = 2.6;

export const TUNING = {
  playerRadius: 16,
  ballRadius: 9,
  runSpeed: 255,
  sprintSpeed: 330,
  aiSpeed: 242,
  accel: 1900,
  ballFriction: 1.05,
  ballBounce: 0.55,
  shotGravity: 980,
  passSpeed: 540,
  shotMinSpeed: 720,
  shotMaxSpeed: 1080,
  shotChargeSeconds: 0.55,
  tackleRadius: 26,
  trapRadius: 24,
  staminaDrain: 26,
  staminaRegen: 17,
  aiThinkSeconds: 0.12,
};

export const TEAMS = [
  {
    id: 0,
    name: 'Azure Comets',
    short: 'AZC',
    kit: '#2f7de1',
    kitDark: '#1b4f9e',
    trim: '#ffffff',
    attacksRight: true,
    players: [
      { name: 'M. Okafor', number: 1, role: 'gk' },
      { name: 'L. Brandt', number: 4, role: 'df' },
      { name: 'S. Iwu', number: 5, role: 'df' },
      { name: 'T. Hale', number: 8, role: 'mf' },
      { name: 'R. Duarte', number: 9, role: 'fw' },
    ],
  },
  {
    id: 1,
    name: 'Crimson Foxes',
    short: 'CRF',
    kit: '#e1433a',
    kitDark: '#a02a24',
    trim: '#ffd94d',
    attacksRight: false,
    players: [
      { name: 'K. Voss', number: 1, role: 'gk' },
      { name: 'D. Marek', number: 2, role: 'df' },
      { name: 'J. Osei', number: 6, role: 'df' },
      { name: 'P. Lindt', number: 10, role: 'mf' },
      { name: 'A. Ferro', number: 7, role: 'fw' },
    ],
  },
];

// Kickoff shape, in fractions of the pitch. Each entry: [fx, fy].
// Home attacks right, away attacks left; away coordinates are mirrored.
export const FORMATION = [
  [0.055, 0.5], // goalkeeper
  [0.28, 0.28], // defender
  [0.28, 0.72], // defender
  [0.46, 0.5], // midfielder
  [0.58, 0.5], // forward
];

export const STRINGS = {
  title: 'POCKET STRIKERS',
  subtitle: 'Sunday Cup Final — first to the final whistle wins',
  pressStart: 'Press ENTER or click KICK OFF',
  controls:
    'Move WASD / Arrows · Pass SPACE · Shoot K (hold to charge) · Sprint SHIFT · Switch Q · Aim shots with the mouse',
  goalBanner: 'GOAL!',
  fullTime: 'FULL TIME',
  playAgain: 'Press R or click PLAY AGAIN',
  paused: 'PAUSED — press P to resume',
};
