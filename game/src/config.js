// Ember Clash — shared tuning numbers and the move table.
// One place holds every number the fighters use, so balancing a move
// means editing one row here instead of hunting through the fighter code.

export const ARENA = {
  width: 1280,
  height: 720,
  floorY: 620,
  leftWall: 70,
  rightWall: 1210,
  gravity: 0.9,
  roundSeconds: 60,
  roundsToWin: 2,
};

export const FIGHTER_DEFS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Dancer',
    body: '#ff5a1f',
    dark: '#c22e08',
    trim: '#ffc233',
    glow: '#ff8a3d',
    accent: '#ffd23d',
    speed: 5.4,
    jump: -16.5,
    height: 132,
    width: 62,
  },
  volt: {
    id: 'volt',
    name: 'VOLT',
    title: 'Storm Runner',
    body: '#2f7bff',
    dark: '#123a9e',
    trim: '#ffe94d',
    glow: '#59b7ff',
    accent: '#ffe94d',
    speed: 5.9,
    jump: -17.5,
    height: 128,
    width: 58,
  },
};

// Every attack: how far it reaches, how long it takes to come out,
// how long the attacker is stuck afterwards, and how hard it hits.
// Jab is fast and short, heavy is slow and long, special is a burst
// that costs meter and has a cooldown.
export const MOVES = {
  jab:   { startup: 4,  active: 3,  recovery: 9,  reach: 78,  damage: 6,  knockback: 4,  hitStop: 4,  meter: 8 },
  heavy: { startup: 11, active: 4,  recovery: 20, reach: 108, damage: 13, knockback: 9,  hitStop: 7,  meter: 14 },
  special: { startup: 14, active: 6, recovery: 26, reach: 150, damage: 20, knockback: 14, hitStop: 9, meter: -100, cooldown: 240 },
};

export const BLOCK_CHIP = 2;      // damage that leaks through a block
export const BLOCK_KNOCKBACK = 3;
export const MAX_METER = 100;
export const SPECIAL_COST = 100;  // full meter bar buys one special
