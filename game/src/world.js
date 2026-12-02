// The world: one lantern rising through the night, fireflies to catch, rain and bats to
// dodge, storm clouds that shed rain. Fixed-step, seeded, no I/O: the same seed and the
// same steering always play the same game.
import {
  BAT,
  CLOUD,
  EMBER,
  FIELD,
  FIREFLY,
  LANTERN,
  LIVES,
  MOTH,
  RAIN,
  WAVE,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_COLLECT = 4;
export const EVENT_MOTH = 8;
export const EVENT_WAVE = 16;
export const EVENT_EMBER = 32;

const TAU = Math.PI * 2;

function makeStars(random, count) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height * 0.72,
      size: 0.6 + random() * 1.7,
      phase: random() * TAU,
      speed: 0.4 + random() * 1.4,
    });
  }
  return stars;
}

function makeRidge(random, baseY, amplitude, points) {
  const ridge = [];
  for (let i = 0; i <= points; i += 1) {
    ridge.push({
      x: (FIELD.width / points) * i,
      y: baseY - random() * amplitude - (i % 3 === 0 ? amplitude * 0.35 : 0),
    });
  }
  return ridge;
}

export function createWorld(random) {
  const world = {
    random,
    state: null,
  };

  function reset() {
    world.state = {
      time: 0,
      score: 0,
      combo: 0,
      comboTimer: 0,
      flames: LIVES,
      wave: 1,
      waveTimer: 0,
      shake: 0,
      flash: 0,
      lightning: 0,
      lantern: {
        x: LANTERN.x,
        y: LANTERN.y,
        vx: 0,
        vy: 0,
        tilt: 0,
        invulnerable: 0,
        shield: 0,
        bobPhase: 0,
      },
      entities: [],
      sparks: [],
      stars: makeStars(random, 130),
      ridgeFar: makeRidge(random, 668, 70, 14),
      ridgeNear: makeRidge(random, 700, 46, 10),
      spawn: {
        firefly: 0.4,
        rain: 1.2,
        bat: 4,
        moth: 12,
        ember: 18,
        cloud: 5,
      },
    };
  }

  function spawnFirefly(state) {
    const fromLeft = random() < 0.5;
    state.entities.push({
      kind: 'firefly',
      x: fromLeft ? -12 : FIELD.width + 12,
      y: 140 + random() * 460,
      vx: (fromLeft ? 1 : -1) * (26 + random() * 40),
      vy: (random() - 0.5) * 24,
      phase: random() * TAU,
      age: 0,
      life: FIREFLY.life * (0.7 + random() * 0.6),
    });
  }

  function spawnRain(state, x, y, speedBoost) {
    state.entities.push({
      kind: 'rain',
      x: x ?? random() * FIELD.width,
      y: y ?? -16,
      vx: RAIN.slant * (RAIN.speed + RAIN.speedPerWave * (state.wave - 1)),
      vy: RAIN.speed + RAIN.speedPerWave * (state.wave - 1) + (speedBoost ?? random() * 60),
      length: 22 + random() * 14,
    });
  }

  function spawnBat(state) {
    const fromLeft = random() < 0.5;
    state.entities.push({
      kind: 'bat',
      x: fromLeft ? -30 : FIELD.width + 30,
      y: 130 + random() * 380,
      vx: (fromLeft ? 1 : -1) * (BAT.speed + BAT.speedPerWave * (state.wave - 1)),
      baseY: 0,
      phase: random() * TAU,
      flap: random() * TAU,
    });
    const bat = state.entities[state.entities.length - 1];
    bat.baseY = bat.y;
  }

  function spawnMoth(state) {
    const fromLeft = random() < 0.5;
    state.entities.push({
      kind: 'moth',
      x: fromLeft ? -20 : FIELD.width + 20,
      y: 150 + random() * 380,
      vx: (fromLeft ? 1 : -1) * MOTH.speed,
      phase: random() * TAU,
    });
  }

  function spawnEmber(state) {
    state.entities.push({
      kind: 'ember',
      x: 80 + random() * (FIELD.width - 160),
      y: -16,
      vy: EMBER.fallSpeed,
      phase: random() * TAU,
    });
  }

  function spawnCloud(state) {
    const fromLeft = random() < 0.5;
    state.entities.push({
      kind: 'cloud',
      x: fromLeft ? -180 : FIELD.width + 180,
      y: 40 + random() * 90,
      vx: (fromLeft ? 1 : -1) * CLOUD.speed * (0.8 + random() * 0.5),
      width: 150 + random() * 110,
      shed: 1 + random(),
      seed: random() * TAU,
    });
  }

  function burst(state, x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * TAU;
      const v = speed * (0.3 + random() * 0.7);
      state.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        age: 0,
        life: 0.4 + random() * 0.5,
        color,
        size: 1.5 + random() * 2.5,
      });
    }
  }

  function hitLantern(state) {
    state.flames -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.shake = 0.5;
    state.flash = 0.35;
    const lantern = state.lantern;
    lantern.invulnerable = LANTERN.invulnerable;
    burst(state, lantern.x, lantern.y, '#ffb347', 26, 260);
    burst(state, lantern.x, lantern.y, '#ff5d5d', 12, 180);
    if (state.flames <= 0) return EVENT_HIT | EVENT_OVER;
    return EVENT_HIT;
  }

  /** Advance one fixed step. `steer` is {x, y} in -1..1 (keys, or toward the mouse).
   * `peaceful` (the title screen) moves the night but lets nothing be caught or hit. */
  function step(dt, steer, opts) {
    const peaceful = Boolean(opts && opts.peaceful);
    const state = world.state;
    let events = 0;
    state.time += dt;
    state.waveTimer += dt;

    // Wave up every WAVE.seconds: faster rain, more bats, a bonus, a whoosh.
    if (state.waveTimer >= WAVE.seconds && state.wave < WAVE.max) {
      state.wave += 1;
      state.waveTimer = 0;
      state.score += WAVE.bonus * state.wave;
      events |= EVENT_WAVE;
    }

    const lantern = state.lantern;
    lantern.bobPhase += dt * 2.2;
    lantern.vx += steer.x * LANTERN.accel * dt;
    lantern.vy += steer.y * LANTERN.accel * dt;
    const damp = Math.max(0, 1 - LANTERN.damping * dt);
    lantern.vx *= damp;
    lantern.vy *= damp;
    const speed = Math.hypot(lantern.vx, lantern.vy);
    if (speed > LANTERN.maxSpeed) {
      lantern.vx = (lantern.vx / speed) * LANTERN.maxSpeed;
      lantern.vy = (lantern.vy / speed) * LANTERN.maxSpeed;
    }
    lantern.x = Math.min(FIELD.width - 30, Math.max(30, lantern.x + lantern.vx * dt));
    lantern.y = Math.min(LANTERN.maxY, Math.max(LANTERN.minY, lantern.y + lantern.vy * dt));
    lantern.tilt = Math.max(-0.35, Math.min(0.35, lantern.vx * 0.0006));
    if (lantern.invulnerable > 0) lantern.invulnerable -= dt;
    if (lantern.shield > 0) lantern.shield -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.shake > 0) state.shake -= dt;
    if (state.flash > 0) state.flash -= dt;
    if (state.lightning > 0) state.lightning -= dt;

    // Spawning, scaled by wave.
    const s = state.spawn;
    s.firefly -= dt;
    if (s.firefly <= 0) {
      spawnFirefly(state);
      s.firefly = Math.max(FIREFLY.minInterval, FIREFLY.interval * Math.pow(FIREFLY.intervalScale, state.wave - 1)) * (0.7 + random() * 0.6);
    }
    s.rain -= dt;
    if (s.rain <= 0) {
      spawnRain(state);
      if (state.wave >= 3 && random() < 0.3) spawnRain(state);
      s.rain = Math.max(RAIN.minInterval, RAIN.interval * Math.pow(RAIN.intervalScale, state.wave - 1)) * (0.7 + random() * 0.6);
    }
    s.bat -= dt;
    if (s.bat <= 0 && state.wave >= 2) {
      spawnBat(state);
      s.bat = Math.max(BAT.minInterval, BAT.interval * Math.pow(BAT.intervalScale, state.wave - 1)) * (0.7 + random() * 0.6);
    }
    s.moth -= dt;
    if (s.moth <= 0) {
      spawnMoth(state);
      s.moth = MOTH.interval * (0.8 + random() * 0.5);
    }
    s.ember -= dt;
    if (s.ember <= 0) {
      spawnEmber(state);
      s.ember = EMBER.interval * (0.8 + random() * 0.5);
    }
    s.cloud -= dt;
    if (s.cloud <= 0) {
      spawnCloud(state);
      s.cloud = Math.max(CLOUD.minInterval, CLOUD.interval * Math.pow(CLOUD.intervalScale, state.wave - 1)) * (0.7 + random() * 0.6);
    }

    // Entities.
    for (let i = state.entities.length - 1; i >= 0; i -= 1) {
      const e = state.entities[i];
      if (e.kind === 'firefly') {
        e.age += dt;
        e.phase += dt * 3;
        e.x += e.vx * dt + Math.sin(e.phase) * 22 * dt;
        e.y += e.vy * dt + Math.cos(e.phase * 0.7) * 16 * dt;
        if (e.age > e.life || e.x < -30 || e.x > FIELD.width + 30) {
          state.entities.splice(i, 1);
          continue;
        }
      } else if (e.kind === 'moth') {
        e.phase += dt * 2;
        e.x += e.vx * dt;
        e.y += Math.sin(e.phase) * 26 * dt;
        if (e.x < -40 || e.x > FIELD.width + 40) {
          state.entities.splice(i, 1);
          continue;
        }
      } else if (e.kind === 'ember') {
        e.phase += dt * 2.4;
        e.y += e.vy * dt;
        e.x += Math.sin(e.phase) * 18 * dt;
        if (e.y > FIELD.height + 20) {
          state.entities.splice(i, 1);
          continue;
        }
      } else if (e.kind === 'rain') {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.y > FIELD.height + 20 || e.x < -30 || e.x > FIELD.width + 30) {
          state.entities.splice(i, 1);
          continue;
        }
      } else if (e.kind === 'bat') {
        e.flap += dt * 11;
        e.phase += dt * 1.8;
        e.x += e.vx * dt;
        e.y = e.baseY + Math.sin(e.phase) * BAT.bob;
        if (e.x < -60 || e.x > FIELD.width + 60) {
          state.entities.splice(i, 1);
          continue;
        }
      } else if (e.kind === 'cloud') {
        e.x += e.vx * dt;
        e.shed -= dt;
        if (e.shed <= 0) {
          spawnRain(state, e.x + (random() - 0.5) * e.width * 0.6, e.y + 26, -40);
          e.shed = CLOUD.shedInterval;
        }
        if (state.wave >= 3 && random() < dt * 0.12) state.lightning = 0.18;
        if (e.x < -260 || e.x > FIELD.width + 260) {
          state.entities.splice(i, 1);
          continue;
        }
      }

      // Collision with the lantern (circle test, generous on pickups, fair on hazards).
      // Skipped on the title screen, and once the last flame is gone the game is over.
      const dx = e.x - lantern.x;
      const dy = e.y - lantern.y;
      const rr = (e.kind === 'firefly' ? FIREFLY.radius : e.kind === 'moth' ? MOTH.radius : e.kind === 'ember' ? EMBER.radius : e.kind === 'rain' ? RAIN.radius : BAT.radius) + LANTERN.radius;
      if (!peaceful && dx * dx + dy * dy < rr * rr) {
        if (e.kind === 'firefly') {
          state.combo = Math.min(state.combo + 1, FIREFLY.comboMax);
          state.comboTimer = FIREFLY.comboWindow;
          state.score += FIREFLY.points * state.combo;
          burst(state, e.x, e.y, '#b8ff7a', 10, 140);
          state.entities.splice(i, 1);
          events |= EVENT_COLLECT;
        } else if (e.kind === 'moth') {
          state.combo = Math.min(state.combo + 1, FIREFLY.comboMax);
          state.comboTimer = FIREFLY.comboWindow;
          state.score += MOTH.points * state.combo;
          burst(state, e.x, e.y, '#ffd94d', 18, 200);
          state.entities.splice(i, 1);
          events |= EVENT_MOTH;
        } else if (e.kind === 'ember') {
          if (state.flames < LIVES) state.flames += 1;
          else lantern.shield = LANTERN.shieldSeconds;
          state.score += 25;
          burst(state, e.x, e.y, '#ff7a3c', 14, 170);
          state.entities.splice(i, 1);
          events |= EVENT_EMBER;
        } else if (lantern.invulnerable <= 0 && state.flames > 0) {
          // A shield eats the hit instead of a flame.
          if (lantern.shield > 0) {
            lantern.shield = 0;
            lantern.invulnerable = LANTERN.invulnerable;
            burst(state, e.x, e.y, '#9fc4ff', 16, 200);
            state.entities.splice(i, 1);
            events |= EVENT_HIT;
          } else {
            events |= hitLantern(state);
            state.entities.splice(i, 1);
            if (events & EVENT_OVER) return events;
          }
        }
      }
    }

    // Sparks fade.
    for (let i = state.sparks.length - 1; i >= 0; i -= 1) {
      const p = state.sparks[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 2 * dt;
      p.vy *= 1 - 2 * dt;
      if (p.age >= p.life) state.sparks.splice(i, 1);
    }

    return events;
  }

  reset();
  // `state` is a getter: reset() replaces the state object, and callers must see the new one.
  return {
    get state() {
      return world.state;
    },
    reset,
    step,
  };
}
