// The screenshot scenes behind ?shot=start|play|storm|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (chase the nearest firefly, moth or ember; shy away from rain and bats), so the frame is
// what a short game really looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 22;
const STORM_SECONDS = 48;
const END_LIMIT_SECONDS = 600;

function autopilot(state, skill) {
  const lantern = state.lantern;
  // Nearest pickup wins; a moth is worth crossing the sky for.
  let target = null;
  let targetScore = Infinity;
  for (const e of state.entities) {
    if (e.kind !== 'firefly' && e.kind !== 'moth' && e.kind !== 'ember') continue;
    const d = Math.hypot(e.x - lantern.x, e.y - lantern.y) - (e.kind === 'moth' ? 200 : e.kind === 'ember' ? 120 : 0);
    if (d < targetScore) {
      targetScore = d;
      target = e;
    }
  }
  let ax = 0;
  let ay = 0;
  if (target) {
    ax = target.x - lantern.x;
    ay = target.y - lantern.y;
  } else {
    ax = FIELD.width / 2 - lantern.x;
    ay = 380 - lantern.y;
  }
  const len = Math.hypot(ax, ay) || 1;
  ax /= len;
  ay /= len;

  // Predictive rain dodge: a drop that will cross the lantern's height soon is dodged
  // sideways, away from where it will be — not by waiting until it is on top of the flame.
  // Bats are shied away from by distance. A weak pilot notices both late and little.
  for (const e of state.entities) {
    if (e.kind === 'rain') {
      const t = (lantern.y - e.y) / e.vy;
      if (t > 0 && t < 0.7) {
        const predictedX = e.x + e.vx * t;
        const gap = predictedX - lantern.x;
        if (Math.abs(gap) < 80) {
          ax += (gap >= 0 ? -1 : 1) * (1 - t / 0.7) * skill * 2.2;
        }
      }
    } else if (e.kind === 'bat') {
      const dx = lantern.x - e.x;
      const dy = lantern.y - e.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < 220) {
        const w = ((220 - d) / 220) * skill * 1.4;
        ax += (dx / d) * w;
        ay += (dy / d) * w;
      }
    }
  }
  // A soft pull back from the edges keeps the lantern in frame.
  if (lantern.x < 180) ax += ((180 - lantern.x) / 180) * 0.8;
  if (lantern.x > FIELD.width - 180) ax -= ((lantern.x - (FIELD.width - 180)) / 180) * 0.8;
  if (lantern.y < 180) ay += 0.4;
  if (lantern.y > 580) ay -= 0.4;
  const alen = Math.hypot(ax, ay) || 1;
  return { x: ax / alen, y: ay / alen };
}

/**
 * Set `world` to the named scene (start, play, storm or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'storm' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, autopilot(world.state, 1), { peaceful: true });
    }
    settleVisuals(world.state);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'storm' ? STORM_SECONDS : name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const skill = name === 'end' ? 0.25 : 1;
  let over = false;
  for (let i = 0; i < seconds / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state, skill)) & EVENT_OVER) {
      over = true;
      break;
    }
  }
  // The storm scene wants wave 3 on screen: keep playing (skilled) until it gets there.
  if (name === 'storm' && !over && world.state.wave < 3) {
    for (let i = 0; i < 30 / STEP && world.state.wave < 3; i += 1) {
      if (world.step(STEP, autopilot(world.state, 1)) & EVENT_OVER) {
        over = true;
        break;
      }
    }
  }
  over = world.state.flames <= 0;
  settleVisuals(world.state);
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}

/** A staged frame is taken after the hit flash, shake and lightning have settled. */
function settleVisuals(state) {
  state.flash = 0;
  state.shake = 0;
  state.lightning = 0;
}
