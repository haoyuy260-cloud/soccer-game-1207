// Pocket Strikers — game controller: states, the human player, the
// clock, goals and the frame loop. One clear job: run the match.

import { GOAL_CELEBRATION_SECONDS, MATCH_SECONDS, PITCH, TEAMS, TUNING } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { createMatch, goalCentre, possessingTeam, resetForKickoff } from './world.js';
import { canTrap, movePlayer, passBall, shootBall, stepBall, trapBall, tryTackle } from './physics.js';
import { applyAiAction, steerPlayer } from './ai.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedText = params.get('seed') || 'sunday-cup-final';

const state = createMatch(seedText);
const input = new Input(canvas);
const sounds = new SoundBank();
input.onFirstGesture = () => sounds.unlock();

let lastNow = performance.now();
let pausedFrom = null;

function nearestMateToBall(teamId, exclude) {
  let best = null;
  let bestDist = Infinity;
  for (const p of state.players) {
    if (p.team !== teamId || p === exclude) continue;
    const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

function switchControl() {
  const owner = state.ball.owner;
  const current = state.players[state.controlled];
  if (owner && owner.team === 0) {
    state.controlled = state.players.indexOf(owner);
    return;
  }
  const next = nearestMateToBall(0, current);
  if (next) state.controlled = state.players.indexOf(next);
}

function startMatch() {
  resetForKickoff(state, 0);
  state.mode = 'play';
  state.modeAt = state.time;
  state.clock = MATCH_SECONDS;
  state.score = [0, 0];
  state.stats = { shots: [0, 0], onTarget: [0, 0], possession: [0, 0] };
  state.excitement = 0.3;
  sounds.whistle(false);
}

function endMatch() {
  state.mode = 'fulltime';
  state.modeAt = state.time;
  state.shotCharging = false;
  sounds.whistle(true);
}

function onGoal(scoringTeam) {
  state.score[scoringTeam] += 1;
  state.goalTeam = scoringTeam;
  const scorer = state.players.find((p) => p.team === scoringTeam && p.hasBall) || null;
  state.goalScorer = scorer;
  state.mode = 'goal';
  state.modeAt = state.time;
  state.shotCharging = false;
  state.excitement = 1;
  sounds.goalCheer();
  // On-target credit: the last touch belonged to the scoring team.
  state.stats.onTarget[scoringTeam] += 1;
}

function humanShootDirection(player) {
  // Aim with the mouse when it is over the canvas, else toward goal
  // with a little of the player's facing mixed in.
  if (input.mouseInside) {
    const dx = input.mouseX - player.x;
    const dy = input.mouseY - player.y;
    if (Math.hypot(dx, dy) > 30) return { x: dx, y: dy };
  }
  const goal = goalCentre(player.team);
  return { x: goal.x - player.x, y: goal.y - player.y };
}

function stepHuman(player, dt) {
  const axis = input.moveAxis();
  const sprinting = input.isDown('shift') && player.stamina > 1 && axis;
  if (sprinting) {
    player.stamina = Math.max(0, player.stamina - TUNING.staminaDrain * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + TUNING.staminaRegen * dt);
  }
  const maxSpeed = sprinting ? TUNING.sprintSpeed : TUNING.runSpeed;
  if (axis) {
    movePlayer(player, player.x + axis.x * 60, player.y + axis.y * 60, maxSpeed, dt);
  } else {
    movePlayer(player, player.x, player.y, maxSpeed, dt);
  }

  if (input.wasPressed('q') || input.wasPressed('tab')) switchControl();

  if (player.hasBall) {
    // Pass.
    if (input.wasPressed(' ') || input.wasPressed('z')) {
      const dir = axis || { x: Math.cos(player.facing), y: Math.sin(player.facing) };
      passBall(state, player, dir.x, dir.y);
      sounds.kick(0.5);
      switchControl();
      return;
    }
    // Shoot: hold K or X to charge, release to fire.
    if ((input.isDown('k') || input.isDown('x')) && !state.shotCharging) {
      state.shotCharging = true;
      state.shotCharge = 0;
    }
    if (state.shotCharging) {
      state.shotCharge += dt;
      const released = !input.isDown('k') && !input.isDown('x');
      const full = state.shotCharge >= TUNING.shotChargeSeconds;
      if (released || full) {
        const power = 0.25 + 0.75 * Math.min(1, state.shotCharge / TUNING.shotChargeSeconds);
        const tired = player.stamina < 25 ? 0.85 : 1;
        const dir = humanShootDirection(player);
        shootBall(state, player, dir.x, dir.y, power * tired);
        sounds.kick(power);
        state.shotCharging = false;
        state.shotCharge = 0;
      }
    }
  } else {
    state.shotCharging = false;
  }
}

function stepPlay(dt) {
  state.clock -= dt;
  state.time += dt;
  const poss = possessingTeam(state);
  if (poss >= 0) state.stats.possession[poss] += dt;

  // Excitement: spikes on shots and goals, settles otherwise.
  const ballSpeed = Math.hypot(state.ball.vx, state.ball.vy);
  const target = state.mode === 'goal' ? 1 : 0.25 + Math.min(0.45, ballSpeed / 1600);
  state.excitement += (target - state.excitement) * Math.min(1, 1.4 * dt);

  const controlled = state.players[state.controlled];
  stepHuman(controlled, dt);

  // The AI steers everyone else; the human's teammates trap and tackle.
  for (const player of state.players) {
    const index = state.players.indexOf(player);
    if (index === state.controlled) continue;
    const action = steerPlayer(state, player, state.controlled, dt, state.time);
    applyAiAction(state, player, action, sounds);
  }
  // Human tackle: running into the carrier wins the ball.
  if (!state.ball.owner || state.ball.owner.team !== 0) {
    const carrier = state.ball.owner;
    if (carrier) tryTackle(state, controlled, dt);
  }
  // Traps for everyone near a loose ball.
  for (const player of state.players) {
    if (!state.ball.owner && canTrap(state, player)) {
      trapBall(state, player);
      if (player.team === 0 && state.ball.owner === player) {
        state.controlled = state.players.indexOf(player);
      }
    }
  }
  // A loose ball rolls to a stop near a player: let the nearest take it.
  if (!state.ball.owner && Math.hypot(state.ball.vx, state.ball.vy) < 20 && state.ball.z === 0) {
    const near = nearestMateToBall(possessingTeam(state) === -1 ? 0 : 0, null);
    void near;
  }

  const goal = stepBall(state, dt);
  if (goal === 'goal-home') onGoal(0);
  else if (goal === 'goal-away') onGoal(1);

  // Ball out of the mouth's sides is already boarded; a goal kick
  // after a wild shot behind the goal is not needed in arena rules.

  if (state.clock <= 0 && state.mode === 'play') {
    state.clock = 0;
    endMatch();
  }
}

function handleButtons() {
  const click = input.takeClick();
  if (!click) return;
  if (state.mode === 'title' && state.kickoffButton) {
    const b = state.kickoffButton;
    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
      sounds.click();
      startMatch();
    }
  }
  if (state.mode === 'fulltime' && state.againButton) {
    const b = state.againButton;
    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
      sounds.click();
      startMatch();
    }
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;

  handleButtons();
  sounds.setCrowd(state.mode === 'play' || state.mode === 'goal' ? state.excitement : 0.15);

  if (input.wasPressed('m')) {
    const muted = sounds.toggleMute();
    state.message = muted ? 'Sound off' : 'Sound on';
    state.messageAt = state.time;
  }
  if (input.wasPressed('p') && (state.mode === 'play' || state.mode === 'paused')) {
    if (state.mode === 'play') {
      state.mode = 'paused';
      pausedFrom = state.mode;
    } else {
      state.mode = 'play';
    }
  }
  void pausedFrom;

  if (state.mode === 'title' && (input.wasPressed('enter') || input.wasPressed(' '))) {
    startMatch();
  } else if (state.mode === 'fulltime' && (input.wasPressed('r') || input.wasPressed('enter'))) {
    startMatch();
  } else if (state.mode === 'play') {
    stepPlay(dt);
  } else if (state.mode === 'goal') {
    state.time += dt;
    stepBall(state, dt);
    if (state.time - state.modeAt > GOAL_CELEBRATION_SECONDS) {
      resetForKickoff(state, 1 - state.goalTeam);
      state.mode = 'play';
      state.modeAt = state.time;
      state.controlled = state.players.findIndex(
        (p) => p.team === 0 && p.role === 'fw',
      );
      sounds.whistle(false);
    }
  } else if (state.mode === 'title' || state.mode === 'fulltime') {
    state.time += dt;
  }

  drawGame(ctx, state, state.time, input);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Staged screenshots render one frozen frame and stop the loop.
if (shotName) {
  stageShot(state, shotName);
  state.time = 1.2;
  drawGame(ctx, state, 1.2, input);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}

// Debug hooks for automated self-tests. Not part of the visible game.
window.__game = {
  state,
  input,
  startMatch,
  stepPlay,
  press(key) {
    input.down.add(key);
    input.pressed.add(key);
  },
  release(key) {
    input.down.delete(key);
  },
};
