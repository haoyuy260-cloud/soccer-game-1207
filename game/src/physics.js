// Pocket Strikers — ball physics, tackles, passes, shots and goals.
// One clear job: move the ball, decide what happens when players meet
// it, and judge when it crosses the line.

import { PITCH, TUNING } from './config.js';

function clampToPitch(state, body, radius) {
  body.x = Math.max(PITCH.left + radius, Math.min(PITCH.right - radius, body.x));
  body.y = Math.max(PITCH.top + radius, Math.min(PITCH.bottom - radius, body.y));
}

/** Move a player with acceleration toward a target velocity. */
export function movePlayer(player, tx, ty, maxSpeed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    player.vx *= Math.max(0, 1 - 10 * dt);
    player.vy *= Math.max(0, 1 - 10 * dt);
  } else {
    const want = Math.min(maxSpeed, dist * 6);
    const ux = dx / dist;
    const uy = dy / dist;
    player.vx += (ux * want - player.vx) * Math.min(1, TUNING.accel * dt / Math.max(1, want));
    player.vy += (uy * want - player.vy) * Math.min(1, TUNING.accel * dt / Math.max(1, want));
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > 12) player.facing = Math.atan2(player.vy, player.vx);
  clampToPitch(player, player, TUNING.playerRadius);
}

/** Advance the ball one step. Returns 'goal-home' | 'goal-away' | null. */
export function stepBall(state, dt) {
  const ball = state.ball;
  if (ball.owner) {
    const owner = ball.owner;
    const fx = Math.cos(owner.facing);
    const fy = Math.sin(owner.facing);
    ball.x = owner.x + fx * (TUNING.playerRadius + TUNING.ballRadius + 2);
    ball.y = owner.y + fy * (TUNING.playerRadius + TUNING.ballRadius + 2);
    ball.vx = owner.vx;
    ball.vy = owner.vy;
    ball.z = 0;
    ball.vz = 0;
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 10) ball.trail.shift();
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.exp(-TUNING.ballFriction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.hypot(ball.vx, ball.vy) < 8) {
    ball.vx = 0;
    ball.vy = 0;
  }

  // Height: shots rise, then fall back and bounce once, softly.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= TUNING.shotGravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = Math.abs(ball.vz) > 180 ? -ball.vz * 0.4 : 0;
    }
  }
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 10) ball.trail.shift();

  // Goal mouths: the ball must fully cross the line between the posts.
  // Inside the mouth the boards do not apply, or no shot could ever
  // cross the line: the mouth check runs before any clamping.
  const midY = (PITCH.top + PITCH.bottom) / 2;
  const inMouth = Math.abs(ball.y - midY) < PITCH.goalMouthHalf - TUNING.ballRadius;
  if (inMouth && ball.x < PITCH.left - TUNING.ballRadius) return 'goal-away';
  if (inMouth && ball.x > PITCH.right + TUNING.ballRadius) return 'goal-home';

  // Boards: the ball stays in play off the touchlines and behind the
  // goals outside the mouth, so the match never stalls. During a goal
  // celebration the ball is allowed into the net, then held there.
  if (state.mode === 'goal') {
    const maxOut = PITCH.goalDepth + 16;
    if (ball.x < PITCH.left - maxOut) {
      ball.x = PITCH.left - maxOut;
      ball.vx = 0;
    }
    if (ball.x > PITCH.right + maxOut) {
      ball.x = PITCH.right + maxOut;
      ball.vx = 0;
    }
  } else if (!inMouth) {
    if (ball.x < PITCH.left + TUNING.ballRadius) {
      ball.x = PITCH.left + TUNING.ballRadius;
      ball.vx = Math.abs(ball.vx) * TUNING.ballBounce;
    }
    if (ball.x > PITCH.right - TUNING.ballRadius) {
      ball.x = PITCH.right - TUNING.ballRadius;
      ball.vx = -Math.abs(ball.vx) * TUNING.ballBounce;
    }
  }
  if (ball.y < PITCH.top + TUNING.ballRadius) {
    ball.y = PITCH.top + TUNING.ballRadius;
    ball.vy = Math.abs(ball.vy) * TUNING.ballBounce;
  }
  if (ball.y > PITCH.bottom - TUNING.ballRadius) {
    ball.y = PITCH.bottom - TUNING.ballRadius;
    ball.vy = -Math.abs(ball.vy) * TUNING.ballBounce;
  }
  return null;
}

/** Can this player trap the loose ball right now? */
export function canTrap(state, player) {
  const ball = state.ball;
  if (ball.owner || ball.z > 26) return false;
  const dist = Math.hypot(ball.x - player.x, ball.y - player.y);
  return dist < TUNING.trapRadius;
}

export function trapBall(state, player) {
  state.ball.owner = player;
  player.hasBall = true;
  state.ball.lastTouch = player.team;
}

/** A defender's tackle: win the ball if close and the cooldown is over. */
export function tryTackle(state, defender, dt) {
  defender.tackleCooldown = Math.max(0, defender.tackleCooldown - dt);
  const ball = state.ball;
  if (!ball.owner || ball.owner.team === defender.team) return false;
  if (defender.tackleCooldown > 0) return false;
  const dist = Math.hypot(ball.x - defender.x, ball.y - defender.y);
  if (dist > TUNING.tackleRadius) return false;
  const victim = ball.owner;
  victim.hasBall = false;
  ball.owner = null;
  ball.vx = (ball.x - victim.x) * 6;
  ball.vy = (ball.y - victim.y) * 6;
  defender.tackleCooldown = 0.7;
  return true;
}

/** Pass to the teammate best placed in the given direction. */
export function passBall(state, passer, dirX, dirY) {
  const mates = state.players.filter((p) => p.team === passer.team && p !== passer);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) continue;
    const align = (dx * dirX + dy * dirY) / dist;
    if (align < 0.15) continue;
    // Prefer open mates ahead of the passer, not too far away.
    let openness = 0;
    for (const foe of state.players) {
      if (foe.team === passer.team) continue;
      openness += Math.hypot(foe.x - mate.x, foe.y - mate.y);
    }
    const score = align * 2 + openness / 400 - dist / 500;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  const ball = state.ball;
  passer.hasBall = false;
  ball.owner = null;
  if (best) {
    // Lead the receiver: aim where he is running to, not where he stands.
    const lead = 0.22;
    const tx = best.x + best.vx * lead;
    const ty = best.y + best.vy * lead;
    const dx = tx - ball.x;
    const dy = ty - ball.y;
    const dist = Math.hypot(dx, dy) || 1;
    ball.vx = (dx / dist) * TUNING.passSpeed;
    ball.vy = (dy / dist) * TUNING.passSpeed;
    ball.lastTouch = passer.team;
    return best;
  }
  ball.vx = dirX * TUNING.passSpeed;
  ball.vy = dirY * TUNING.passSpeed;
  ball.lastTouch = passer.team;
  return null;
}

/** Shoot in the given direction. Power 0..1 sets speed and lift. */
export function shootBall(state, shooter, dirX, dirY, power) {
  const ball = state.ball;
  shooter.hasBall = false;
  ball.owner = null;
  const speed = TUNING.shotMinSpeed + (TUNING.shotMaxSpeed - TUNING.shotMinSpeed) * power;
  const len = Math.hypot(dirX, dirY) || 1;
  ball.vx = (dirX / len) * speed;
  ball.vy = (dirY / len) * speed;
  ball.vz = 90 + 260 * power;
  ball.lastTouch = shooter.team;
  state.stats.shots[shooter.team] += 1;
}
