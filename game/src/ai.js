// Pocket Strikers — team brains: pressing, marking, runs and goalkeeping.
// One clear job: decide where every non-controlled player runs, and what
// the AI ball carrier does with the ball.

import { PITCH, TEAMS, TUNING } from './config.js';
import { goalCentre, ownGoalCentre, possessingTeam } from './world.js';
import { movePlayer, passBall, shootBall } from './physics.js';

function nearest(players, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

function teamMates(state, teamId) {
  return state.players.filter((p) => p.team === teamId);
}

function shiftTowardBall(player, ball, amount) {
  return {
    x: player.homeX + (ball.x - player.homeX) * amount,
    y: player.homeY + (ball.y - player.homeY) * amount,
  };
}

/** Goalkeeper: hold the arc, track the ball, charge loose balls nearby. */
function goalkeeperBrain(state, keeper, dt) {
  const ball = state.ball;
  const ownGoal = ownGoalCentre(keeper.team);
  const goalLineX = ownGoal.x;
  const dir = TEAMS[keeper.team].attacksRight ? -1 : 1;
  const arcX = goalLineX + dir * 42;
  const midY = (PITCH.top + PITCH.bottom) / 2;
  const ballClose = Math.hypot(ball.x - keeper.x, ball.y - keeper.y) < 190;
  const loose = !ball.owner && ballClose;
  let tx;
  let ty;
  if (loose) {
    tx = ball.x;
    ty = ball.y;
  } else {
    tx = arcX;
    ty = midY + (ball.y - midY) * 0.45;
    ty = Math.max(midY - 70, Math.min(midY + 70, ty));
  }
  movePlayer(keeper, tx, ty, TUNING.aiSpeed * 0.95, dt);
  if (loose && Math.hypot(ball.x - keeper.x, ball.y - keeper.y) < TUNING.trapRadius) {
    return 'trap';
  }
  return null;
}

/** What an AI ball carrier does: dribble, pass or shoot. */
function carrierBrain(state, carrier, dt) {
  const target = goalCentre(carrier.team);
  const dx = target.x - carrier.x;
  const dy = target.y - carrier.y;
  const distGoal = Math.hypot(dx, dy);
  const mates = teamMates(state, carrier.team).filter((p) => p !== carrier);
  const nearestFoe = nearest(
    state.players.filter((p) => p.team !== carrier.team),
    carrier.x,
    carrier.y,
  );
  const foeDist = nearestFoe ? Math.hypot(nearestFoe.x - carrier.x, nearestFoe.y - carrier.y) : 999;

  // Shoot when close and the lane is decent.
  if (distGoal < 330 && foeDist > 34) {
    const aim = Math.atan2(dy, dx) + (Math.sin(state.time * 1.7 + carrier.x) * 0.06);
    return { action: 'shoot', dirX: Math.cos(aim), dirY: Math.sin(aim), power: 0.55 + Math.min(0.45, (330 - distGoal) / 500) };
  }
  // Pass when pressed, to the most open mate upfield.
  if (foeDist < 46) {
    const upX = TEAMS[carrier.team].attacksRight ? 1 : -1;
    const best = mates
      .map((m) => ({ m, score: (m.x - carrier.x) * upX + Math.hypot(m.x - carrier.x, m.y - carrier.y) * 0.2 }))
      .sort((a, b) => b.score - a.score)[0];
    if (best) {
      const dir = Math.atan2(best.m.y - carrier.y, best.m.x - carrier.x);
      return { action: 'pass', dirX: Math.cos(dir), dirY: Math.sin(dir) };
    }
  }
  // Dribble: toward goal, veering away from the nearest opponent.
  let vx = dx / (distGoal || 1);
  let vy = dy / (distGoal || 1);
  if (nearestFoe && foeDist < 90) {
    const away = Math.atan2(carrier.y - nearestFoe.y, carrier.x - nearestFoe.x);
    vx = vx * 0.6 + Math.cos(away) * 0.7;
    vy = vy * 0.6 + Math.sin(away) * 0.7;
    const len = Math.hypot(vx, vy) || 1;
    vx /= len;
    vy /= len;
  }
  return {
    action: 'dribble',
    tx: carrier.x + vx * 120,
    ty: carrier.y + vy * 120,
  };
}

/**
 * Steer one AI player for a frame. `controlledIndex` is the human's
 * player and is never steered here. Returns a ball action, if any.
 */
export function steerPlayer(state, player, controlledIndex, dt, time) {
  const index = state.players.indexOf(player);
  if (index === controlledIndex) return null;
  if (player.role === 'gk') {
    const result = goalkeeperBrain(state, player, dt);
    if (result === 'trap') return { action: 'trap' };
    return null;
  }

  // Think in small steps so movement looks deliberate, not jittery.
  if (time - player.thinkAt > TUNING.aiThinkSeconds) {
    player.thinkAt = time;
    const ball = state.ball;
    const mine = possessingTeam(state) === player.team;
    const anchor = shiftTowardBall(player, ball, mine ? 0.35 : 0.22);
    let tx = anchor.x;
    let ty = anchor.y;
    if (!mine) {
      // Two nearest press; the rest hold a shifted shape.
      const foes = teamMates(state, player.team)
        .filter((p) => p.role !== 'gk')
        .map((p) => ({ p, d: Math.hypot(p.x - ball.x, p.y - ball.y) }))
        .sort((a, b) => a.d - b.d);
      const pressing = foes.slice(0, 2).some((f) => f.p === player);
      if (pressing && !ball.owner) {
        tx = ball.x;
        ty = ball.y;
      } else if (pressing && ball.owner && ball.owner.team !== player.team) {
        tx = ball.owner.x;
        ty = ball.owner.y;
      } else if (player.role === 'fw') {
        tx = anchor.x - (TEAMS[player.team].attacksRight ? 60 : -60);
        ty = anchor.y;
      }
    } else if (ball.owner && ball.owner.team === player.team && ball.owner !== player) {
      // Make a run: push upfield into space beside the carrier.
      const up = TEAMS[player.team].attacksRight ? 1 : -1;
      tx = player.homeX + up * 170 + (ball.x - player.homeX) * 0.3;
      ty = player.homeY + (ball.y - player.homeY) * 0.25;
      tx = Math.max(PITCH.left + 40, Math.min(PITCH.right - 40, tx));
    } else if (ball.owner === player) {
      tx = player.x;
      ty = player.y;
    }
    player.thinkX = tx;
    player.thinkY = ty;
  }

  if (state.ball.owner === player) {
    const decision = carrierBrain(state, player, dt);
    if (decision.action === 'shoot') {
      return { action: 'shoot', dirX: decision.dirX, dirY: decision.dirY, power: decision.power };
    }
    if (decision.action === 'pass') {
      return { action: 'pass', dirX: decision.dirX, dirY: decision.dirY };
    }
    movePlayer(player, decision.tx, decision.ty, TUNING.aiSpeed, dt);
    return null;
  }
  movePlayer(player, player.thinkX, player.thinkY, TUNING.aiSpeed, dt);
  return null;
}

/** Apply an AI ball action decided by steerPlayer. */
export function applyAiAction(state, player, action, sounds) {
  if (!action) return;
  if (action.action === 'trap') {
    state.ball.owner = player;
    player.hasBall = true;
    return;
  }
  if (state.ball.owner !== player) return;
  if (action.action === 'pass') {
    passBall(state, player, action.dirX, action.dirY);
    sounds.kick(0.5);
  } else if (action.action === 'shoot') {
    shootBall(state, player, action.dirX, action.dirY, action.power);
    sounds.kick(0.9);
  }
}
