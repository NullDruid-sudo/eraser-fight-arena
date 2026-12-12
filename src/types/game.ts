export type PlayerSide = 'local' | 'remote';
export type MatchPhase = 'playing' | 'round-over' | 'match-over' | null;
export type AppPhase = 'menu' | 'lobby' | 'playing' | 'results' | 'settings';

export interface Vec2 {
  x: number;
  y: number;
}

export interface EraserState {
  id: string;
  owner: PlayerSide;
  x: number;
  y: number;
  angle: number;
  vx: number;
  vy: number;
  angularVelocity: number;
  sleeping: boolean;
  skin: string;
  color: string;
}

export interface ObstacleDef {
  x: number;
  y: number;
  w: number;
  h: number;
  angle?: number;
}

export interface ArenaConfig {
  id: string;
  name: string;
  width: number;
  height: number;
  friction: number;
  frictionAir: number;
  restitution: number;
  obstacles: ObstacleDef[];
  unlockAt: number;
  description: string;
}

export interface EraserSkin {
  id: string;
  name: string;
  color: string;
  secondary: string;
  unlockAt: number;
}

export interface MatchStats {
  matchesPlayed: number;
  matchWins: number;
  roundWins: number;
  totalFlicks: number;
  totalDistance: number;
  favoriteLevel: string | null;
}

export interface PlayerProfile {
  id: string;
  name: string;
  color: string;
  skinId: string;
}

export interface GameSettings {
  sound: boolean;
  music: boolean;
  sfxVolume: number;
  reducedMotion: boolean;
  resetProgression: () => void;
}

export interface MatchResult {
  winner: PlayerSide | null;
  localRoundWins: number;
  remoteRoundWins: number;
  localFlicks: number;
  remoteFlicks: number;
  durationSeconds: number;
}

export interface RoundSnapshot {
  erasers: EraserState[];
  turn: PlayerSide;
  round: number;
  scores: { local: number; remote: number };
  phase: MatchPhase;
  winner: PlayerSide | null;
  timestamp: number;
}

export interface FlickInput {
  eraserId: string;
  impulse: Vec2;
  torque: number;
  timestamp: number;
}

export const DEFAULT_ARENAS: ArenaConfig[] = [
  {
    id: 'classroom-desk',
    name: 'Classroom Desk',
    width: 720,
    height: 480,
    friction: 0.55,
    frictionAir: 0.02,
    restitution: 0.35,
    obstacles: [],
    unlockAt: 1,
    description: 'A worn pine classroom desk. Balanced friction, open field.',
  },
  {
    id: 'notebook-cover',
    name: 'Notebook Cover',
    width: 640,
    height: 440,
    friction: 0.4,
    frictionAir: 0.015,
    restitution: 0.45,
    obstacles: [
      { x: 180, y: 140, w: 280, h: 160 },
      { x: 260, y: 340, w: 120, h: 40 },
    ],
    unlockAt: 2,
    description: 'Flexible notebook cover with a pencil pouch in the middle.',
  },
  {
    id: 'wooden-desk',
    name: 'Wooden Desk',
    width: 800,
    height: 520,
    friction: 0.65,
    frictionAir: 0.025,
    restitution: 0.3,
    obstacles: [
      { x: 340, y: 220, w: 60, h: 180 },
      { x: 460, y: 320, w: 100, h: 30 },
    ],
    unlockAt: 3,
    description: 'Solid oak desk with a drawer handle obstacle.',
  },
  {
    id: 'polished-desk',
    name: 'Polished Desk',
    width: 760,
    height: 500,
    friction: 0.25,
    frictionAir: 0.01,
    restitution: 0.55,
    obstacles: [
      { x: 200, y: 250, w: 80, h: 80 },
      { x: 480, y: 250, w: 80, h: 80 },
    ],
    unlockAt: 4,
    description: 'Glossy surface — erasers slide far and bounce hard.',
  },
  {
    id: 'narrow-desk',
    name: 'Narrow Desk',
    width: 520,
    height: 640,
    friction: 0.6,
    frictionAir: 0.02,
    restitution: 0.3,
    obstacles: [],
    unlockAt: 5,
    description: 'Tight corridor desk. One mistake and you are off the edge.',
  },
  {
    id: 'worn-desk',
    name: 'Worn-out Desk',
    width: 840,
    height: 560,
    friction: 0.75,
    frictionAir: 0.04,
    restitution: 0.2,
    obstacles: [
      { x: 140, y: 140, w: 120, h: 40, angle: 0.2 },
      { x: 580, y: 380, w: 120, h: 40, angle: -0.2 },
      { x: 360, y: 260, w: 40, h: 160 },
    ],
    unlockAt: 6,
    description: 'Scuffed surface with high friction — flicks die quickly.',
  },
  {
    id: 'laboratory-table',
    name: 'Laboratory Table',
    width: 900,
    height: 600,
    friction: 0.15,
    frictionAir: 0.005,
    restitution: 0.7,
    obstacles: [
      { x: 400, y: 260, w: 100, h: 100 },
      { x: 400, y: 340, w: 100, h: 20 },
    ],
    unlockAt: 7,
    description: 'Smooth epoxy top. Very low friction, high bounciness.',
  },
  {
    id: 'library-desk',
    name: 'Library Desk',
    width: 880,
    height: 580,
    friction: 0.5,
    frictionAir: 0.02,
    restitution: 0.3,
    obstacles: [
      { x: 120, y: 120, w: 160, h: 40 },
      { x: 600, y: 420, w: 160, h: 40 },
      { x: 340, y: 260, w: 40, h: 120 },
    ],
    unlockAt: 8,
    description: 'Heavy oak with bookends and a reading lamp base.',
  },
  {
    id: 'principals-desk',
    name: "Principal's Desk",
    width: 960,
    height: 640,
    friction: 0.45,
    frictionAir: 0.015,
    restitution: 0.4,
    obstacles: [
      { x: 240, y: 140, w: 100, h: 100 },
      { x: 620, y: 400, w: 100, h: 100 },
      { x: 430, y: 260, w: 40, h: 240 },
    ],
    unlockAt: 9,
    description: 'Large ceremonial desk with three imposing obstacles.',
  },
  {
    id: 'championship-arena',
    name: 'Championship Arena',
    width: 1040,
    height: 700,
    friction: 0.35,
    frictionAir: 0.012,
    restitution: 0.5,
    obstacles: [
      { x: 180, y: 180, w: 60, h: 300 },
      { x: 800, y: 220, w: 60, h: 300 },
      { x: 440, y: 320, w: 320, h: 40 },
    ],
    unlockAt: 10,
    description: 'The final arena. Symmetric obstacles, balanced play.',
  },
];

export const ERASER_SKINS: EraserSkin[] = [
  { id: 'classic', name: 'Classic Pink', color: '#e879f9', secondary: '#db2777', unlockAt: 1 },
  { id: 'neon', name: 'Neon Blue', color: '#22d3ee', secondary: '#0891b2', unlockAt: 3 },
  { id: 'sunset', name: 'Sunset Orange', color: '#fb923c', secondary: '#c2410c', unlockAt: 5 },
  { id: 'forest', name: 'Forest Green', color: '#4ade80', secondary: '#15803d', unlockAt: 7 },
  { id: 'void', name: 'Void Black', color: '#a1a1aa', secondary: '#18181b', unlockAt: 10 },
];

export const DEFAULT_PLAYER: PlayerProfile = {
  id: 'player-local',
  name: 'Player',
  color: '#3b82f6',
  skinId: 'classic',
};

export const DEFAULT_STATS: MatchStats = {
  matchesPlayed: 0,
  matchWins: 0,
  roundWins: 0,
  totalFlicks: 0,
  totalDistance: 0,
  favoriteLevel: null,
};

export const DEFAULT_SETTINGS = {
  sound: true,
  music: false,
  sfxVolume: 0.7,
  reducedMotion: false,
};

export const WIN_ROUNDS = 3;
