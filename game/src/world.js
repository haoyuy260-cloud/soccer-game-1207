// Pocket Strikers — match state: teams, players, ball, clock, score.
// One clear job: build the state of a match and reset it for kickoff.

import { FORMATION, MATCH_SECONDS, PITCH, TEAMS } from './config.js';

export function pitchPoint(fx, fy) {
  return {
    x: PITCH.left + fx * (PITCH.right - PITCH.left),
    y: PITCH.top + fy * (PITCH.bottom - PITCH.top),
  };
}

function makePlayer(team, spec, fx, fy) {
  const home = pitchPoint(fx, fy);
  return {
    team: team.id,
    name: spec.name,
    number: spec.number,
    role: spec.role,
    homeX: home.x,
    homeY: home.y,
    x: home.x,
    y: home.y,
    vx: 0,
    vy: 0,
    facing: team.attacksRight ? 0 : Math.PI,
    stamina: 100,
    hasBall: false,
    tackleCooldown: 0,
    thinkX: home.x,
    thinkY: home.y,
    thinkAt: 0,
  };
}

export function createMatch(seedText) {
  const teams = TEAMS.map((team) => {
    const players = team.players.map((spec, i) => {
      const [fx, fy] = FORMATION[i];
      const [mx, my] = team.attacksRight ? [fx, fy] : [1 - fx, fy];
      return makePlayer(team, spec, mx, my);
    });
    return { ...team, players };
  });
  const state = {
    seedText,
    mode: 'title', // title | play | goal | fulltime | paused
    modeAt: 0,
    time: 0,
    clock: MATCH_SECONDS,
    score: [0, 0],
    stats: {
      shots: [0, 0],
      onTarget: [0, 0],
      possession: [0, 0],
    },
    players: teams.flatMap((t) => t.players),
    ball: { x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0, trail: [] },
    controlled: 4,
    kickoffTeam: 0,
    goalScorer: null,
    goalTeam: -1,
    excitement: 0.25,
    shotCharge: 0,
    shotCharging: false,
    message: '',
    messageAt: 0,
  };
  resetForKickoff(state, 0);
  return state;
}

/** Put both teams on their formation spots and the ball at the centre. */
export function resetForKickoff(state, possessingTeam) {
  for (const player of state.players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.hasBall = false;
    player.stamina = Math.max(player.stamina, 60);
    player.facing = TEAMS[player.team].attacksRight ? 0 : Math.PI;
  }
  const centre = pitchPoint(0.5, 0.5);
  state.ball.x = centre.x;
  state.ball.y = centre.y;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.ball.owner = null;
  state.ball.lastTouch = possessingTeam;
  state.ball.trail = [];
  state.kickoffTeam = possessingTeam;
  // The kickoff team's forward starts with the ball at his feet.
  const forward = state.players.find((p) => p.team === possessingTeam && p.role === 'fw');
  if (forward) {
    forward.hasBall = true;
    state.ball.owner = forward;
    forward.x = centre.x - (TEAMS[possessingTeam].attacksRight ? 26 : -26);
    forward.y = centre.y;
  }
  state.controlled = state.players.indexOf(forward);
}

/** Which team, if any, owns the ball right now. -1 when the ball is loose. */
export function possessingTeam(state) {
  if (state.ball.owner) return state.ball.owner.team;
  return -1;
}

export function goalCentre(teamId) {
  const attacksRight = TEAMS[teamId].attacksRight;
  return {
    x: attacksRight ? PITCH.right : PITCH.left,
    y: (PITCH.top + PITCH.bottom) / 2,
  };
}

export function ownGoalCentre(teamId) {
  return goalCentre(1 - teamId);
}
