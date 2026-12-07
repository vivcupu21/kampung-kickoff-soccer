// Kampung Kickoff — tuning and constants. One place for every number the
// rest of the game reads, so a balance change never means hunting through
// physics, AI and rendering code at once.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// The pitch lives inside the stands; the top strip holds the scoreboard.
export const PITCH = { x: 90, y: 140, w: 1100, h: 560 };
export const GOAL_MOUTH = 190; // height of the goal opening, in pixels
export const GOAL_DEPTH = 34; // how far the net sticks out past the line
export const CENTER = {
  x: PITCH.x + PITCH.w / 2,
  y: PITCH.y + PITCH.h / 2,
};

export const MATCH_SECONDS = 120; // a full match lasts two minutes
export const TEAM_SIZE = 5; // four outfield players plus a goalkeeper

export const TEAMS = {
  home: {
    key: 'home',
    name: 'MERAPI',
    fullName: 'Merapi Reds',
    colour: '#e23b3b',
    dark: '#8f1d1d',
    trim: '#ffd23f',
    attacksRight: true,
  },
  away: {
    key: 'away',
    name: 'SAMUDRA',
    fullName: 'Samudra Blues',
    colour: '#2f6fe0',
    dark: '#173a7d',
    trim: '#ffffff',
    attacksRight: false,
  },
};

export const PLAYER_RADIUS = 17;
export const BALL_RADIUS = 10;

export const PLAYER = {
  walkSpeed: 235,
  sprintSpeed: 325,
  acceleration: 1500,
  friction: 6.5,
  staminaMax: 100,
  staminaSprintDrain: 34,
  staminaRegen: 16,
  staminaShootCost: 12,
  staminaPassCost: 6,
  kickCooldown: 0.35,
};

export const BALL = {
  rollFriction: 1.3,
  airFriction: 0.55,
  bounce: 0.62,
  maxSpeed: 900,
  dribbleDistance: 26,
  dribblePush: 340,
  passSpeed: 520,
  shootSpeed: 780,
  shotLift: 260,
  minControlSpeed: 300,
};

export const AI = {
  chaseRadius: 420,
  shootRange: 340,
  tapInRange: 120,
  shootChancePerSecond: 0.35,
  passPressure: 45,
  keeperLine: 26,
  keeperDiveRange: 170,
  supportSpread: 0.55,
};

// Formations: where each shirt starts, as fractions of the pitch. Index 0 is
// the goalkeeper; the rest are outfield players. Home defends the left goal.
export const FORMATIONS = {
  home: [
    { x: 0.045, y: 0.5 },
    { x: 0.2, y: 0.22 },
    { x: 0.2, y: 0.78 },
    { x: 0.38, y: 0.38 },
    { x: 0.38, y: 0.62 },
  ],
  away: [
    { x: 0.955, y: 0.5 },
    { x: 0.8, y: 0.22 },
    { x: 0.8, y: 0.78 },
    { x: 0.62, y: 0.38 },
    { x: 0.62, y: 0.62 },
  ],
};

export const CROWD_ROWS = 3;
export const CROWD_GAP = 26;

// Colours for the ground and the furniture around it.
export const COLOURS = {
  stand: '#17351f',
  standDark: '#10251a',
  grassA: '#3da33d',
  grassB: '#359636',
  line: 'rgba(255,255,255,0.92)',
  board: '#101820',
  boardEdge: '#2a3a48',
  text: '#ffffff',
  muted: '#b8c4cc',
  gold: '#ffd23f',
};
