// Pocket Strikers — staged scenes for the entry's screenshots.
// One clear job: given a shot name, put the match in a fixed, readable
// pose so screenshots/ shows the game at its best. Deterministic: the
// same seed and the same fixed poses every time.

import { PITCH } from './config.js';
import { pitchPoint, resetForKickoff } from './world.js';

function place(state, teamId, role, fx, fy, occurrence = 0) {
  const matches = state.players.filter((q) => q.team === teamId && q.role === role);
  const p = matches[occurrence] || matches[0];
  const spot = pitchPoint(fx, fy);
  p.x = spot.x;
  p.y = spot.y;
  p.vx = 0;
  p.vy = 0;
  p.facing = teamId === 0 ? 0 : Math.PI;
  return p;
}

/** Stage a named shot. Names: start | play | goal | end. */
export function stageShot(state, name) {
  if (name === 'start') {
    resetForKickoff(state, 0);
    state.mode = 'title';
    state.score = [0, 0];
    state.clock = 120;
    state.excitement = 0.3;
    return;
  }
  if (name === 'play') {
    resetForKickoff(state, 0);
    state.mode = 'play';
    state.score = [1, 1];
    state.clock = 63;
    state.excitement = 0.55;
    // A pass travelling between two Comets, Foxes pressing.
    const passer = place(state, 0, 'mf', 0.42, 0.55);
    const receiver = place(state, 0, 'fw', 0.62, 0.38);
    const defender = place(state, 1, 'mf', 0.55, 0.5);
    const defender2 = place(state, 1, 'df', 0.66, 0.62);
    place(state, 1, 'fw', 0.5, 0.3);
    place(state, 0, 'df', 0.3, 0.3, 0);
    place(state, 0, 'df', 0.3, 0.72, 1);
    passer.hasBall = false;
    state.ball.owner = null;
    state.ball.x = (passer.x + receiver.x) / 2;
    state.ball.y = (passer.y + receiver.y) / 2;
    state.ball.vx = 420;
    state.ball.vy = -160;
    state.ball.z = 0;
    state.ball.trail = [
      { x: passer.x, y: passer.y },
      { x: passer.x + 40, y: passer.y - 18 },
      { x: state.ball.x, y: state.ball.y },
    ];
    defender.facing = Math.atan2(passer.y - defender.y, passer.x - defender.x);
    defender2.facing = Math.atan2(receiver.y - defender2.y, receiver.x - defender2.x);
    receiver.facing = 0;
    state.controlled = state.players.indexOf(receiver);
    return;
  }
  if (name === 'goal') {
    resetForKickoff(state, 0);
    state.mode = 'goal';
    state.modeAt = 0.4;
    state.score = [2, 1];
    state.clock = 41;
    state.excitement = 1;
    const scorer = place(state, 0, 'fw', 0.86, 0.5);
    place(state, 0, 'mf', 0.7, 0.35);
    place(state, 1, 'gk', 0.955, 0.56);
    place(state, 1, 'df', 0.82, 0.66, 0);
    place(state, 1, 'df', 0.8, 0.32, 1);
    scorer.facing = 0;
    state.goalScorer = scorer;
    state.goalTeam = 0;
    state.ball.owner = null;
    state.ball.x = PITCH.right + 14;
    state.ball.y = (PITCH.top + PITCH.bottom) / 2;
    state.ball.vx = 120;
    state.ball.vy = 0;
    state.ball.z = 8;
    state.ball.trail = [];
    return;
  }
  // end: full-time panel over a finished match.
  resetForKickoff(state, 0);
  state.mode = 'fulltime';
  state.score = [3, 2];
  state.clock = 0;
  state.excitement = 0.7;
  state.stats.shots = [11, 8];
  state.stats.onTarget = [6, 4];
  state.stats.possession = [54, 46];
  place(state, 0, 'fw', 0.6, 0.45);
  place(state, 1, 'fw', 0.45, 0.6);
  state.ball.x = pitchPoint(0.5, 0.5).x;
  state.ball.y = pitchPoint(0.5, 0.5).y;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.owner = null;
}
