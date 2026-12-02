// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The lantern drifts with momentum: it accelerates toward the steering input and eases off. */
export const LANTERN = {
  x: 640,
  y: 430,
  radius: 26,
  accel: 2600,
  maxSpeed: 460,
  damping: 3.2,
  minY: 110,
  maxY: 640,
  invulnerable: 1.6,
  shieldSeconds: 6,
};

export const LIVES = 3;

/** Seconds of play per wave; speeds and spawn rates stop growing at the last wave. */
export const WAVE = { seconds: 20, max: 12, bonus: 25 };

export const FIREFLY = {
  radius: 9,
  points: 10,
  interval: 0.9,
  intervalScale: 0.94,
  minInterval: 0.35,
  life: 14,
  /** Combo: each firefly caught within the window raises the multiplier, up to this. */
  comboWindow: 3,
  comboMax: 5,
};

export const MOTH = {
  radius: 14,
  points: 50,
  interval: 24,
  speed: 90,
};

export const EMBER = {
  radius: 13,
  interval: 34,
  fallSpeed: 55,
};

export const RAIN = {
  radius: 5,
  speed: 430,
  speedPerWave: 34,
  interval: 0.62,
  intervalScale: 0.9,
  minInterval: 0.16,
  slant: 0.22,
};

export const BAT = {
  radius: 20,
  speed: 190,
  speedPerWave: 16,
  interval: 3.4,
  intervalScale: 0.9,
  minInterval: 1.4,
  bob: 46,
};

export const CLOUD = {
  interval: 9,
  intervalScale: 0.92,
  minInterval: 4.5,
  speed: 26,
  /** Rain a cloud sheds while it crosses, one drop per interval, in seconds. */
  shedInterval: 0.55,
};

export const PALETTE = {
  skyTop: '#0b1030',
  skyMid: '#1a2350',
  skyLow: '#3b2a63',
  horizon: '#7a4a6b',
  moon: '#f6ead0',
  moonGlow: '#f6ead0',
  ridgeFar: '#241d45',
  ridgeNear: '#171233',
  townLight: '#ffca7a',
  lanternBody: '#ffb347',
  lanternCore: '#ffe9b0',
  lanternRim: '#d97b2b',
  flame: '#ff9d2e',
  flameHot: '#ffd76a',
  firefly: '#b8ff7a',
  fireflyGlow: '#b8ff7a',
  moth: '#ffd94d',
  ember: '#ff7a3c',
  rain: '#9fc4ff',
  bat: '#0d0a1e',
  cloud: '#2c2750',
  text: '#f4eedd',
  muted: '#a9a3c7',
  panel: 'rgba(12, 10, 32, 0.72)',
  danger: '#ff5d5d',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lantern-drift.best';
