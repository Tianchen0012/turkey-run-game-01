// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// The turkey runs left to right through three stages of the escape: the farmyard, the
// kitchen, and the forest edge. Reach ESCAPE_DISTANCE and the turkey is free.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many metres of freedom the turkey wins: the finish line of the escape. */
export const ESCAPE_DISTANCE = 1500;

/** Pixels of world scrolled per metre of distance. */
export const PX_PER_METRE = 40;

export const PLAYER = {
  x: 240,
  width: 62,
  height: 66,
  duckHeight: 38,
  jumpVelocity: -1150,
  gravity: 2400,
  /** Seconds of mercy after a stumble, during which the turkey cannot be hit again. */
  invulnerable: 1.4,
};

export const FARMER = {
  /** Gap in pixels between the farmer and the turkey when a run starts. */
  startGap: 330,
  /** How fast the gap closes while the turkey is stumbling after a hit. */
  stumbleClose: 95,
  /** How fast the gap opens again while the turkey runs clean (the farmer lags). */
  cleanRecover: 26,
  /** Corn nibbled on the run buys a little breathing room. */
  cornPushback: 10,
  /** The widest the gap ever gets: the farmer never falls that far behind. */
  maxGap: 420,
};

/** Base scroll speed (px/s) and how much faster the chase gets per metre run. */
export const SPEED = { base: 310, perMetre: 0.16, max: 640, stumbleFactor: 0.55, stumbleTime: 0.55 };

export const LIVES = 3;

/** Obstacle kinds: what they look like, how big their hitbox is, and how to beat them. */
export const OBSTACLES = {
  fence: { width: 44, height: 72, beat: 'jump' },
  hay: { width: 74, height: 58, beat: 'jump' },
  oven: { width: 118, height: 112, beat: 'jump' },
  knife: { width: 30, height: 190, beat: 'duck' },
};

/** Metres between obstacles, shrinking as the chase heats up. */
export const SPAWN = { minGap: 26, maxGap: 44, minGapLate: 17, maxGapLate: 30 };

export const CORN = { size: 26, points: 10, goldenPoints: 50, arc: 5 };

/** The three stages of the escape, by distance in metres, with their own palette. */
export const STAGES = [
  { name: 'The Farmyard', from: 0, skyTop: '#f7b267', skyBottom: '#f4845f', ground: '#8a5a2b', hill: '#c97b2d', accent: '#5c3a21' },
  { name: 'The Kitchen', from: 500, skyTop: '#e8a34c', skyBottom: '#b85c38', ground: '#6b4a2f', hill: '#a05a28', accent: '#7a3b22' },
  { name: 'The Forest Edge', from: 1000, skyTop: '#7fb069', skyBottom: '#e9c46a', ground: '#4a6b2f', hill: '#2f5233', accent: '#26411f' },
];

/** The turkey's autumn palette, shared by the world and the renderer. */
export const PALETTE = {
  body: '#8a5230',
  bodyDark: '#6e3f22',
  wing: '#5e3418',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f32', '#8f5a2b'],
  head: '#e8dcc8',
  beak: '#e8a33c',
  wattle: '#e5534b',
  leg: '#e8a33c',
  farmerHat: '#7a5c2e',
  farmerShirt: '#b8452f',
  farmerOveralls: '#3a5a8c',
  farmerSkin: '#e8b98a',
  corn: '#f2c94c',
  cornHusk: '#7fb069',
  gold: '#ffd700',
  knifeBlade: '#d7dce3',
  knifeHandle: '#4a2c14',
  ovenBody: '#5b6770',
  ovenDoor: '#2f363d',
  ovenFire: '#ff7b24',
  text: '#fff8ec',
  textDark: '#2b1a12',
  muted: '#e8c9a0',
  panel: 'rgba(43, 26, 18, 0.82)',
  heart: '#e5534b',
  heartEmpty: '#5b4636',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkeys-great-escape.best';
