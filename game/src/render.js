// Pocket Strikers — everything the eye sees: pitch, crowd, players,
// ball, scoreboard, banners and screens. One clear job: draw a frame
// from the match state. No game logic lives here.

import { PITCH, STRINGS, TEAMS, TUNING, VIEW_H, VIEW_W } from './config.js';
import { makeRng, range } from './random.js';

let crowdDots = null;

function buildCrowd() {
  if (crowdDots) return crowdDots;
  const rng = makeRng('pocket-strikers-crowd');
  const dots = [];
  const palette = ['#f5d76e', '#e86a6a', '#7fb2f0', '#f2f2f2', '#8fd18a', '#f0a35e', '#c99df0'];
  const band = (x0, y0, x1, y1, count) => {
    for (let i = 0; i < count; i++) {
      dots.push({
        x: range(rng, x0, x1),
        y: range(rng, y0, y1),
        r: range(rng, 2.2, 3.6),
        color: palette[Math.floor(rng() * palette.length)],
        phase: rng() * Math.PI * 2,
        speed: range(rng, 2.2, 4.2),
      });
    }
  };
  band(16, 14, VIEW_W - 16, 92, 520); // north stand
  band(16, 724, VIEW_W - 16, 786, 520); // south stand
  band(16, 100, 64, 716, 200); // west stand
  band(VIEW_W - 64, 100, VIEW_W - 16, 716, 200); // east stand
  crowdDots = dots;
  return dots;
}

function drawCrowd(ctx, time, excitement) {
  ctx.fillStyle = '#3a3f4a';
  ctx.fillRect(0, 0, VIEW_W, 96);
  ctx.fillRect(0, 722, VIEW_W, VIEW_H - 722);
  ctx.fillRect(0, 96, 68, 626);
  ctx.fillRect(VIEW_W - 68, 96, 68, 626);
  ctx.fillStyle = '#2c3038';
  for (let x = 0; x < VIEW_W; x += 46) {
    ctx.fillRect(x, 92, 2, 6);
    ctx.fillRect(x, 716, 2, 6);
  }
  for (const dot of buildCrowd()) {
    const bob = Math.sin(time * dot.speed + dot.phase) * (1.1 + excitement * 3.2);
    const jump = excitement > 0.6 ? Math.max(0, Math.sin(time * 9 + dot.phase)) * excitement * 7 : 0;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y + bob - jump, dot.r, 0, Math.PI * 2);
    ctx.fillStyle = dot.color;
    ctx.globalAlpha = 0.9;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPitch(ctx) {
  const { left, right, top, bottom } = PITCH;
  ctx.fillStyle = '#2e8b47';
  ctx.fillRect(left, top, right - left, bottom - top);
  // Mowing stripes.
  const stripes = 10;
  const stripeW = (right - left) / stripes;
  ctx.fillStyle = '#35a054';
  for (let i = 0; i < stripes; i += 2) {
    ctx.fillRect(left + i * stripeW, top, stripeW, bottom - top);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(left, top, right - left, bottom - top);
  const midX = (left + right) / 2;
  const midY = (top + bottom) / 2;
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(midX, top);
  ctx.lineTo(midX, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(midX, midY, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(midX, midY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Boxes, spots and corner arcs, both ends.
  for (const side of [1, -1]) {
    const gx = side === 1 ? left : right;
    const dir = side === 1 ? 1 : -1;
    const boxW = 150;
    const boxH = 300;
    ctx.strokeRect(
      side === 1 ? gx : gx - boxW,
      midY - boxH / 2,
      boxW,
      boxH,
    );
    const sixW = 62;
    const sixH = 168;
    ctx.strokeRect(
      side === 1 ? gx : gx - sixW,
      midY - sixH / 2,
      sixW,
      sixH,
    );
    const spotX = gx + dir * 108;
    ctx.beginPath();
    ctx.arc(spotX, midY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(spotX, midY, 62, side === 1 ? -0.9 : Math.PI - 0.9, side === 1 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [top, bottom]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 12, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  const { left, right, top, bottom, goalMouthHalf, goalDepth } = PITCH;
  const midY = (top + bottom) / 2;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  for (const [gx, dir] of [[left, -1], [right, 1]]) {
    const x0 = gx;
    const x1 = gx + dir * goalDepth;
    const y0 = midY - goalMouthHalf;
    const y1 = midY + goalMouthHalf;
    // Net: light crosshatch behind the line.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x += 8) {
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
    }
    for (let y = y0; y <= y1; y += 8) {
      ctx.moveTo(Math.min(x0, x1), y);
      ctx.lineTo(Math.max(x0, x1), y);
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(Math.min(x0, x1), y0, goalDepth, y1 - y0);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x0, y0, 4, 0, Math.PI * 2);
    ctx.arc(x0, y1, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShadow(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.75, r * 1.05, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fill();
}

function drawPlayer(ctx, player, team, controlled, time) {
  drawShadow(ctx, player.x, player.y, TUNING.playerRadius);
  const speed = Math.hypot(player.vx, player.vy);
  const lean = Math.min(3, speed * 0.008);
  const cx = player.x + Math.cos(player.facing) * lean;
  const cy = player.y + Math.sin(player.facing) * lean;
  // Kit body.
  ctx.beginPath();
  ctx.arc(cx, cy, TUNING.playerRadius, 0, Math.PI * 2);
  ctx.fillStyle = team.kit;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = team.kitDark;
  ctx.stroke();
  // Shirt stripe sits above the number so the number stays readable.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, TUNING.playerRadius - 1, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = team.trim;
  ctx.fillRect(cx - TUNING.playerRadius, cy - 13, TUNING.playerRadius * 2, 5);
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), cx, cy - 0.5);
  // Facing tick.
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(player.facing) * (TUNING.playerRadius - 2), cy + Math.sin(player.facing) * (TUNING.playerRadius - 2));
  ctx.lineTo(cx + Math.cos(player.facing) * (TUNING.playerRadius + 5), cy + Math.sin(player.facing) * (TUNING.playerRadius + 5));
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (controlled) {
    const pulse = 1 + Math.sin(time * 5) * 0.08;
    ctx.beginPath();
    ctx.arc(player.x, player.y, (TUNING.playerRadius + 7) * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Stamina arc under the controlled player.
    ctx.beginPath();
    ctx.arc(player.x, player.y, TUNING.playerRadius + 11, -Math.PI / 2, -Math.PI / 2 + (player.stamina / 100) * Math.PI * 2);
    ctx.strokeStyle = player.stamina < 25 ? '#ff5a4d' : '#7be382';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
}

function drawBall(ctx, ball) {
  // Trail when the ball flies.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 420 && ball.trail.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const trail = ball.trail;
    ctx.moveTo(trail[0].x, trail[0].y);
    for (const p of trail) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.restore();
  }
  const lift = ball.z * 0.55;
  drawShadow(ctx, ball.x, ball.y, TUNING.ballRadius);
  const scale = 1 + ball.z / 260;
  const bx = ball.x;
  const by = ball.y - lift;
  ctx.beginPath();
  ctx.arc(bx, by, TUNING.ballRadius * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#222222';
  ctx.stroke();
  // Pentagon dots, rotating slowly with the roll.
  ctx.fillStyle = '#222222';
  const roll = (ball.x + ball.y) * 0.02;
  for (let i = 0; i < 5; i++) {
    const a = roll + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * 4.6 * scale, by + Math.sin(a) * 4.6 * scale, 1.7 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(bx, by, 1.8 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function clockText(seconds) {
  const left = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(left / 60);
  const s = left % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function drawScoreboard(ctx, state) {
  const w = 420;
  const h = 52;
  const x = (VIEW_W - w) / 2;
  const y = 16;
  ctx.save();
  ctx.fillStyle = 'rgba(12,16,24,0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[0].kit;
  ctx.textAlign = 'right';
  ctx.fillText(TEAMS[0].short, x + 118, y + h / 2);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${state.score[0]} – ${state.score[1]}`, x + w / 2, y + h / 2 + 1);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[1].kit;
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS[1].short, x + w - 118, y + h / 2);
  // Clock chip.
  const cw = 86;
  const cx = x + w + 12;
  ctx.fillStyle = state.clock <= 15 ? '#c23b2e' : 'rgba(12,16,24,0.88)';
  ctx.beginPath();
  ctx.roundRect(cx, y, cw, h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(clockText(state.clock), cx + cw / 2, y + h / 2 + 1);
  ctx.restore();
}

function drawHints(ctx, state) {
  ctx.save();
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(STRINGS.controls, VIEW_W / 2, VIEW_H - 26);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('M mute · P pause', VIEW_W / 2, VIEW_H - 8);
  ctx.restore();
}

function drawShotCharge(ctx, state) {
  if (!state.shotCharging) return;
  const player = state.players[state.controlled];
  if (!player) return;
  const power = Math.min(1, state.shotCharge / 0.55);
  const w = 90;
  const h = 10;
  const x = player.x - w / 2;
  const y = player.y - 34;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  ctx.fillStyle = power > 0.75 ? '#ff5a4d' : '#ffd94d';
  ctx.fillRect(x, y, w * power, h);
  ctx.restore();
}

function drawAimArrow(ctx, state, input) {
  if (!input || !input.mouseInside || state.mode !== 'play') return;
  const player = state.players[state.controlled];
  if (!player || !player.hasBall) return;
  const dx = input.mouseX - player.x;
  const dy = input.mouseY - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 30) return;
  const ux = dx / dist;
  const uy = dy / dist;
  const x0 = player.x + ux * 26;
  const y0 = player.y + uy * 26;
  const x1 = player.x + ux * 52;
  const y1 = player.y + uy * 52;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,77,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * 9 - uy * 5, y1 - uy * 9 + ux * 5);
  ctx.lineTo(x1 - ux * 9 + uy * 5, y1 - uy * 9 - ux * 5);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,217,77,0.9)';
  ctx.fill();
  ctx.restore();
}

function drawGoalBanner(ctx, state, time) {
  if (state.mode !== 'goal') return;
  const age = time - state.modeAt;
  const pop = age < 0.25 ? age / 0.25 : 1;
  const scorer = state.goalScorer;
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(12,16,24,0.82)';
  ctx.beginPath();
  ctx.roundRect(-240, -64, 480, 128, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(STRINGS.goalBanner, 0, -14);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(
    scorer ? `${scorer.name} scores for ${TEAMS[state.goalTeam].name}` : '',
    0,
    38,
  );
  ctx.restore();
}

function drawTitle(ctx, state, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const bounce = Math.sin(time * 2.2) * 6;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText(STRINGS.title, VIEW_W / 2, 238 + bounce);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${TEAMS[0].name}  vs  ${TEAMS[1].name}`, VIEW_W / 2, 312);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(STRINGS.subtitle, VIEW_W / 2, 348);
  // Kick-off button.
  const bw = 260;
  const bh = 62;
  const bx = VIEW_W / 2 - bw / 2;
  const by = 396;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 14);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('KICK OFF', VIEW_W / 2, by + bh / 2 + 1);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(STRINGS.pressStart, VIEW_W / 2, 500);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(STRINGS.controls, VIEW_W / 2, 548);
  ctx.restore();
  state.kickoffButton = { x: bx, y: by, w: bw, h: bh };
}

function drawFullTime(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,20,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 560;
  const h = 340;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2 - 20;
  ctx.fillStyle = 'rgba(12,16,24,0.94)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(STRINGS.fullTime, VIEW_W / 2, y + 56);
  const [a, b] = state.score;
  const result =
    a === b ? 'It ends all square.' : `${TEAMS[a > b ? 0 : 1].name} take the Sunday Cup!`;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${TEAMS[0].short} ${a} – ${b} ${TEAMS[1].short}`, VIEW_W / 2, y + 118);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(result, VIEW_W / 2, y + 158);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '18px system-ui, sans-serif';
  const s = state.stats;
  const possTotal = Math.max(1, s.possession[0] + s.possession[1]);
  ctx.fillText(
    `Shots ${s.shots[0]} – ${s.shots[1]}   ·   On target ${s.onTarget[0]} – ${s.onTarget[1]}   ·   Possession ${Math.round((s.possession[0] / possTotal) * 100)}% – ${Math.round((s.possession[1] / possTotal) * 100)}%`,
    VIEW_W / 2,
    y + 198,
  );
  // Play-again button.
  const bw = 260;
  const bh = 56;
  const bx = VIEW_W / 2 - bw / 2;
  const by = y + 238;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 14);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('PLAY AGAIN', VIEW_W / 2, by + bh / 2 + 1);
  ctx.restore();
  state.againButton = { x: bx, y: by, w: bw, h: bh };
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,20,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(STRINGS.paused, VIEW_W / 2, VIEW_H / 2);
  ctx.restore();
}

/** Draw one frame. `input` is only used for the aim arrow. */
export function drawGame(ctx, state, time, input) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawCrowd(ctx, time, state.excitement);
  drawPitch(ctx);
  drawGoals(ctx);
  for (const player of state.players) {
    drawPlayer(ctx, player, TEAMS[player.team], state.players.indexOf(player) === state.controlled && state.mode === 'play', time);
  }
  drawBall(ctx, state.ball);
  drawShotCharge(ctx, state);
  drawAimArrow(ctx, state, input);
  drawScoreboard(ctx, state);
  if (state.mode === 'play' || state.mode === 'goal' || state.mode === 'paused') drawHints(ctx, state);
  drawGoalBanner(ctx, state, time);
  if (state.mode === 'title') drawTitle(ctx, state, time);
  if (state.mode === 'fulltime') drawFullTime(ctx, state);
  if (state.mode === 'paused') drawPaused(ctx);
}
