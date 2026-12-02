// The renderer: one canvas, one logical 1280x720 field scaled to the window. Everything is
// drawn in code — gradients, glow and silhouettes — so the game needs no image files.
import { FIELD, FONT, LIVES, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function glow(x, y, radius, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(0.85, PALETTE.skyLow);
    g.addColorStop(1, PALETTE.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Twinkling stars.
    for (const s of state.stars) {
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(state.time * s.speed + s.phase));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The moon, high on the right, with a soft halo.
    glow(1090, 108, 130, PALETTE.moonGlow, 0.22);
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(1090, 108, 46, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(190, 175, 140, 0.5)';
    ctx.beginPath();
    ctx.arc(1076, 96, 9, 0, TAU);
    ctx.arc(1104, 122, 6, 0, TAU);
    ctx.arc(1098, 88, 4, 0, TAU);
    ctx.fill();
  }

  function drawRidges(state) {
    // Far ridge.
    ctx.fillStyle = PALETTE.ridgeFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height);
    for (const p of state.ridgeFar) ctx.lineTo(p.x, p.y);
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.closePath();
    ctx.fill();
    // Near ridge with a few warm town lights along its crest.
    ctx.fillStyle = PALETTE.ridgeNear;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height);
    for (const p of state.ridgeNear) ctx.lineTo(p.x, p.y);
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < state.ridgeNear.length; i += 1) {
      const p = state.ridgeNear[i];
      if (i % 2 === 0) continue;
      ctx.fillStyle = PALETTE.townLight;
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(state.time * 1.3 + i * 2.1);
      ctx.fillRect(p.x - 2, p.y - 14, 4, 4);
    }
    ctx.globalAlpha = 1;
  }

  function drawCloud(e) {
    ctx.fillStyle = PALETTE.cloud;
    const w = e.width;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, w * 0.5, 26, 0, 0, TAU);
    ctx.ellipse(e.x - w * 0.28, e.y + 8, w * 0.3, 20, 0, 0, TAU);
    ctx.ellipse(e.x + w * 0.3, e.y + 9, w * 0.32, 21, 0, 0, TAU);
    ctx.ellipse(e.x + w * 0.08, e.y - 14, w * 0.26, 18, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(120, 110, 190, 0.25)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y - 8, w * 0.36, 12, 0, 0, TAU);
    ctx.fill();
  }

  function drawFirefly(e, time) {
    const pulse = 0.6 + 0.4 * Math.sin(e.phase * 2 + time * 2);
    glow(e.x, e.y, 26, PALETTE.fireflyGlow, 0.35 * pulse);
    ctx.fillStyle = PALETTE.firefly;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 4.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(230, 255, 190, 0.9)';
    ctx.beginPath();
    ctx.arc(e.x - 1.5, e.y - 1.5, 1.8, 0, TAU);
    ctx.fill();
  }

  function drawMoth(e) {
    glow(e.x, e.y, 34, PALETTE.moth, 0.4);
    const flap = Math.sin(e.phase * 6) * 0.5;
    ctx.fillStyle = PALETTE.moth;
    ctx.beginPath();
    ctx.ellipse(e.x - 9, e.y - 4 * flap, 10, 5, -0.5 - flap * 0.3, 0, TAU);
    ctx.ellipse(e.x + 9, e.y - 4 * flap, 10, 5, 0.5 + flap * 0.3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#8a6d1f';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, 4, 8, 0, 0, TAU);
    ctx.fill();
  }

  function drawEmber(e) {
    glow(e.x, e.y, 30, PALETTE.ember, 0.5);
    const flick = 1 + 0.15 * Math.sin(e.phase * 5);
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y - 12 * flick);
    ctx.quadraticCurveTo(e.x + 8, e.y + 2, e.x, e.y + 9);
    ctx.quadraticCurveTo(e.x - 8, e.y + 2, e.x, e.y - 12 * flick);
    ctx.fill();
    ctx.fillStyle = PALETTE.flameHot;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y - 6 * flick);
    ctx.quadraticCurveTo(e.x + 4, e.y + 2, e.x, e.y + 5);
    ctx.quadraticCurveTo(e.x - 4, e.y + 2, e.x, e.y - 6 * flick);
    ctx.fill();
  }

  function drawRain(e) {
    ctx.strokeStyle = PALETTE.rain;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x - e.vx * 0.045, e.y - e.length);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawBat(e) {
    const flap = Math.sin(e.flap);
    ctx.fillStyle = PALETTE.bat;
    ctx.beginPath();
    // Left wing, right wing, body: one silhouette.
    ctx.moveTo(e.x, e.y);
    ctx.quadraticCurveTo(e.x - 22, e.y - 16 - flap * 10, e.x - 34, e.y + 2 - flap * 14);
    ctx.quadraticCurveTo(e.x - 20, e.y + 4, e.x - 12, e.y + 6);
    ctx.quadraticCurveTo(e.x - 6, e.y + 10, e.x, e.y + 8);
    ctx.quadraticCurveTo(e.x + 6, e.y + 10, e.x + 12, e.y + 6);
    ctx.quadraticCurveTo(e.x + 20, e.y + 4, e.x + 34, e.y + 2 - flap * 14);
    ctx.quadraticCurveTo(e.x + 22, e.y - 16 - flap * 10, e.x, e.y);
    ctx.fill();
    ctx.fillStyle = '#ff5d5d';
    ctx.beginPath();
    ctx.arc(e.x - 4, e.y + 1, 1.8, 0, TAU);
    ctx.arc(e.x + 4, e.y + 1, 1.8, 0, TAU);
    ctx.fill();
  }

  function drawLantern(state) {
    const l = state.lantern;
    const bob = Math.sin(l.bobPhase) * 4;
    const x = l.x;
    const y = l.y + bob;
    const blink = l.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(l.tilt);
    if (blink) ctx.globalAlpha = 0.35;

    // Warm glow around the paper.
    glow(0, 0, 110, '#ffb347', 0.5);
    // Hanging string.
    ctx.strokeStyle = 'rgba(244, 238, 221, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.lineTo(0, -34);
    ctx.stroke();
    // Paper body: a rounded lantern with ribs and a glowing core.
    const body = ctx.createLinearGradient(-26, 0, 26, 0);
    body.addColorStop(0, PALETTE.lanternRim);
    body.addColorStop(0.35, PALETTE.lanternBody);
    body.addColorStop(0.65, PALETTE.lanternCore);
    body.addColorStop(1, PALETTE.lanternRim);
    ctx.fillStyle = body;
    roundRect(-26, -34, 52, 62, 18);
    ctx.fill();
    // Ribs.
    ctx.strokeStyle = 'rgba(160, 80, 20, 0.55)';
    ctx.lineWidth = 1.5;
    for (const rx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(rx, -32);
      ctx.quadraticCurveTo(rx * 1.25, 0, rx, 26);
      ctx.stroke();
    }
    // Top and bottom caps.
    ctx.fillStyle = '#8a4d1c';
    ctx.fillRect(-14, -38, 28, 6);
    ctx.fillRect(-12, 28, 24, 5);
    // Tassel.
    ctx.strokeStyle = '#d94f3d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 33);
    ctx.lineTo(-3 + Math.sin(state.time * 3) * 2, 46);
    ctx.moveTo(0, 33);
    ctx.lineTo(3 + Math.sin(state.time * 3 + 1) * 2, 46);
    ctx.stroke();
    // The flame inside, flickering.
    const flick = 1 + 0.18 * Math.sin(state.time * 9 + l.bobPhase);
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.moveTo(0, -14 * flick);
    ctx.quadraticCurveTo(9, 2, 0, 12);
    ctx.quadraticCurveTo(-9, 2, 0, -14 * flick);
    ctx.fill();
    ctx.fillStyle = PALETTE.flameHot;
    ctx.beginPath();
    ctx.moveTo(0, -7 * flick);
    ctx.quadraticCurveTo(5, 2, 0, 8);
    ctx.quadraticCurveTo(-5, 2, 0, -7 * flick);
    ctx.fill();
    ctx.restore();

    // Shield ring.
    if (l.shield > 0) {
      ctx.strokeStyle = 'rgba(159, 196, 255, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 52 + Math.sin(state.time * 4) * 3, 0, TAU);
      ctx.stroke();
    }
  }

  function drawFlameIcon(x, y, scale, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = lit ? PALETTE.flame : 'rgba(120, 110, 150, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.quadraticCurveTo(9, 1, 0, 10);
    ctx.quadraticCurveTo(-9, 1, 0, -13);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = PALETTE.flameHot;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(5, 1, 0, 6);
      ctx.quadraticCurveTo(-5, 1, 0, -6);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHud(state, screen) {
    // Top bar: wave left, score centre, flames right.
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, 28, 44);
    ctx.font = `600 15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('LANTERN DRIFT', 28, 68);

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 46px ${FONT}`;
    ctx.fillText(String(state.score).padStart(5, '0'), FIELD.width / 2, 52);
    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('S C O R E', FIELD.width / 2, 74);

    // Combo meter under the score.
    if (state.combo >= 2) {
      const w = 120;
      const frac = state.comboTimer / 3;
      ctx.fillStyle = 'rgba(184, 255, 122, 0.25)';
      roundRect(FIELD.width / 2 - w / 2, 84, w, 8, 4);
      ctx.fill();
      ctx.fillStyle = PALETTE.firefly;
      roundRect(FIELD.width / 2 - w / 2, 84, w * frac, 8, 4);
      ctx.fill();
      ctx.fillStyle = PALETTE.firefly;
      ctx.font = `700 15px ${FONT}`;
      ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 112);
    }

    // Flames (lives) top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText('FLAMES', FIELD.width - 28, 30);
    for (let i = 0; i < LIVES; i += 1) {
      drawFlameIcon(FIELD.width - 44 - i * 34, 52, 1, i < state.flames);
    }

    if (screen === SCREEN_PLAY) {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(244, 238, 221, 0.55)';
      ctx.font = `600 14px ${FONT}`;
      ctx.fillText('Steer with ← → ↑ ↓ or the mouse · Catch fireflies · Dodge rain and bats · P pause · M mute', FIELD.width / 2, FIELD.height - 18);
    }
  }

  function overlayPanel(x, y, w, h) {
    ctx.fillStyle = 'rgba(8, 6, 24, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.5)';
    ctx.lineWidth = 2;
    roundRect(x, y, w, h, 18);
    ctx.stroke();
  }

  function drawTitle(state, best) {
    overlayPanel(290, 130, 700, 460);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.lanternBody;
    ctx.font = `800 74px ${FONT}`;
    ctx.fillText('LANTERN DRIFT', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 21px ${FONT}`;
    ctx.fillText('One paper lantern. One long night. Keep the flame alive.', FIELD.width / 2, 282);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 17px ${FONT}`;
    ctx.fillText('Catch fireflies to score — chains build your combo up to x5.', FIELD.width / 2, 340);
    ctx.fillText('Golden moths are worth 50. Embers relight a lost flame.', FIELD.width / 2, 368);
    ctx.fillText('Rain snuffs you out. Bats hunt the light. Storm clouds shed rain.', FIELD.width / 2, 396);
    ctx.fillText('Every 20 seconds the night grows darker and faster.', FIELD.width / 2, 424);
    ctx.fillStyle = PALETTE.firefly;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('← → ↑ ↓ or mouse to fly · ENTER or click to light your lantern', FIELD.width / 2, 478);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 17px ${FONT}`;
      ctx.fillText(`Best flight so far: ${best}`, FIELD.width / 2, 522);
    }
    // A small lantern emblem under the panel text.
    drawFlameIcon(FIELD.width / 2, 556, 1.4, true);
  }

  function drawPaused() {
    overlayPanel(440, 250, 400, 180);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText('Press P to keep flying', FIELD.width / 2, 372);
  }

  function drawOver(state, best) {
    overlayPanel(330, 150, 620, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `800 52px ${FONT}`;
    ctx.fillText('THE LIGHT WENT OUT', FIELD.width / 2, 252);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText(`The lantern drifted for ${Math.floor(state.time)} seconds, through wave ${state.wave}.`, FIELD.width / 2, 292);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 348);
    ctx.font = `800 72px ${FONT}`;
    ctx.fillStyle = PALETTE.lanternBody;
    ctx.fillText(String(state.score), FIELD.width / 2, 428);
    ctx.fillStyle = best >= state.score ? PALETTE.muted : PALETTE.firefly;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText(best >= state.score ? `Best: ${best}` : `New best! ${state.score}`, FIELD.width / 2, 472);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('Press R or click to fly again', FIELD.width / 2, 528);
  }

  function draw(state, screen, best) {
    ctx.save();
    if (state.shake > 0) {
      const mag = state.shake * 14;
      ctx.translate((Math.sin(state.time * 91) * mag) | 0, (Math.cos(state.time * 113) * mag) | 0);
    }
    drawSky(state);
    drawRidges(state);
    for (const e of state.entities) {
      if (e.kind === 'cloud') drawCloud(e);
    }
    for (const e of state.entities) {
      if (e.kind === 'firefly') drawFirefly(e, state.time);
      else if (e.kind === 'moth') drawMoth(e);
      else if (e.kind === 'ember') drawEmber(e);
      else if (e.kind === 'rain') drawRain(e);
      else if (e.kind === 'bat') drawBat(e);
    }
    for (const p of state.sparks) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawLantern(state);
    ctx.restore();

    // Lightning flash over everything, then the HUD, then the screen overlays.
    if (state.lightning > 0) {
      ctx.fillStyle = `rgba(200, 210, 255, ${state.lightning * 1.4})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 80, 60, ${state.flash * 0.9})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    drawHud(state, screen);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
