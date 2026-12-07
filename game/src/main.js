// Kampung Kickoff — the loop that ties it together: the state machine
// (title, playing, goal, full time, paused), the human player's intent, the
// sounds for the world's events, and the deterministic `?shot=` scenes the
// screenshots are taken from.

import { BALL, CANVAS_H, CANVAS_W, CENTER, MATCH_SECONDS, PITCH } from './config.js';
import { attachInput, consumeClick, input, keyIsDown } from './input.js';
import { computeIntents } from './ai.js';
import { applyGoal, attackGoalX, ballOwner, createWorld, nearestPlayer, resetKickoff, stepWorld } from './world.js';
import { render } from './render.js';
import { playCheer, playClick, playKick, playWhistle, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(window.location.search);
const shotScene = params.get('shot');
const shotSeed = Number(params.get('seed') || '7');

const HOME_INDEX = 3; // the human plays Merapi's number 4, a midfielder

const game = {
  phase: 'title',
  world: createWorld(shotSeed),
  controlledIndex: HOME_INDEX,
  pausedFrom: null,
  goalTimer: 0,
  pendingPass: null,
  lastTime: 0,
  now: 0,
};

function switchControlledToBall() {
  // The human always drives the Merapi player closest to the ball, so the
  // game never strands them on a defender while the ball is upfield.
  const near = nearestPlayer(game.world, 'home', game.world.ball.x, game.world.ball.y);
  if (near.player && !near.player.isKeeper) {
    game.controlledIndex = game.world.players.indexOf(near.player);
  }
}

function humanIntent(clicked) {
  const world = game.world;
  const me = world.players[game.controlledIndex];
  const intent = {
    mx: input.moveX,
    my: input.moveY,
    sprint: input.sprint,
    kick: null,
  };
  if (!me || me.kickCooldown > 0) return intent;
  const near = Math.hypot(me.x - world.ball.x, me.y - world.ball.y);
  if (near > BALL.dribbleDistance + 14) return intent;
  if (clicked || keyIsDown('Space')) {
    // Shoot: at the mouse when it is on the pitch, else straight at goal.
    const onPitch = input.mouseX > PITCH.x && input.mouseX < PITCH.x + PITCH.w
      && input.mouseY > PITCH.y && input.mouseY < PITCH.y + PITCH.h;
    const tx = onPitch ? input.mouseX : attackGoalX('home');
    const ty = onPitch ? input.mouseY : CENTER.y;
    intent.kick = { kind: 'shoot', tx, ty, power: 1, lift: 150 };
  }
  return intent;
}

function humanPassIntent() {
  const world = game.world;
  const me = world.players[game.controlledIndex];
  if (!me || me.kickCooldown > 0) return null;
  const near = Math.hypot(me.x - world.ball.x, me.y - world.ball.y);
  if (near > BALL.dribbleDistance + 14) return null;
  // Pass to the nearest teammate ahead of the ball, with a little lead.
  let best = null;
  let bestScore = -Infinity;
  for (const mate of world.players) {
    if (mate.team !== 'home' || mate === me) continue;
    const forward = mate.x - me.x;
    const dist = Math.hypot(mate.x - me.x, mate.y - me.y);
    const score = forward * 1.2 - dist * 0.4 + (mate.isKeeper ? -500 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return null;
  return { kind: 'pass', tx: best.x + best.vx * 0.15, ty: best.y + best.vy * 0.15, power: 1, lift: 0 };
}

function handleEvents(events) {
  for (const event of events) {
    if (event.type === 'kick') playKick(event.power);
    if (event.type === 'save' || event.type === 'block') playKick(0.35);
    if (event.type === 'goal') {
      applyGoal(game.world, event.team);
      playCheer();
      playWhistle(1);
      game.phase = 'goal';
      game.goalTimer = 2.6;
    }
    if (event.type === 'fulltime') {
      game.phase = 'fulltime';
      playWhistle(2);
    }
  }
}

function startMatch() {
  game.world = createWorld(shotSeed + Math.floor(Math.random() * 1000));
  game.world.clock = MATCH_SECONDS;
  game.phase = 'playing';
  game.controlledIndex = HOME_INDEX;
  playClick();
  playWhistle(1);
}

function startFromTitle() {
  if (game.phase === 'title' || game.phase === 'fulltime') startMatch();
}

let mutedFlag = false;

const handlers = {
  onShootKey() {
    if (game.phase === 'title' || game.phase === 'fulltime') startFromTitle();
  },
  onPassKey() {
    if (game.phase !== 'playing') return;
    const pass = humanPassIntent();
    if (pass) game.pendingPass = pass;
  },
  onConfirm() {
    startFromTitle();
  },
  onRestart() {
    if (game.phase === 'fulltime' || game.phase === 'paused' || game.phase === 'playing') startMatch();
  },
  onPause() {
    if (game.phase === 'playing') {
      game.pausedFrom = 'playing';
      game.phase = 'paused';
    } else if (game.phase === 'paused') {
      game.phase = game.pausedFrom || 'playing';
    }
  },
  onMute() {
    mutedFlag = !mutedFlag;
    setMuted(mutedFlag);
  },
  onShootMouse() {
    if (game.phase === 'title' || game.phase === 'fulltime') startFromTitle();
  },
};

attachInput(canvas, handlers);

// Losing the window pauses the match, so a player who tabs away does not
// come back to a finished game.
window.addEventListener('blur', () => {
  if (game.phase === 'playing') {
    game.pausedFrom = 'playing';
    game.phase = 'paused';
  }
});

// ---- deterministic screenshot scenes -------------------------------------
// `?shot=start` shows the kickoff, `?shot=play` eight seconds of AI-vs-AI
// play, `?shot=goal` the moment after a goal, `?shot=end` the full-time
// screen. Every scene is the game itself, simulated or placed by its own
// code, so each screenshot is a real render of the game.

function simulateAiSeconds(seconds) {
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i += 1) {
    const intents = computeIntents(game.world, dt, -1);
    const events = stepWorld(game.world, dt, intents, false);
    for (const event of events) {
      if (event.type === 'goal') applyGoal(game.world, event.team);
    }
    if (game.world.clock <= 0) break;
  }
}

function setupShotScene() {
  if (!shotScene) return true;
  const world = game.world;
  if (shotScene === 'start') {
    // The cover: kickoff, whistle just blown — pitch, goals, both teams, the
    // ball and the scoreboard all in plain view, no overlay in the way.
    game.phase = 'playing';
    resetKickoff(world, 'home');
    world.clock = MATCH_SECONDS - 1;
    game.controlledIndex = HOME_INDEX;
    return true;
  }
  if (shotScene === 'play') {
    game.phase = 'playing';
    world.clock = 72;
    world.score.home = 1;
    world.score.away = 0;
    simulateAiSeconds(8);
    switchControlledToBall();
    return true;
  }
  if (shotScene === 'goal') {
    // A goal just happened: play spreads out first, then the ball is placed
    // in the net and the celebration starts, exactly as after a real goal.
    game.phase = 'goal';
    world.clock = 64;
    world.score.home = 1;
    world.score.away = 0;
    simulateAiSeconds(6);
    world.ball.x = PITCH.x + PITCH.w + 8;
    world.ball.y = CENTER.y - 20;
    world.ball.z = 0;
    world.ball.vx = 0;
    world.ball.vy = 0;
    applyGoal(world, 'home');
    game.goalTimer = 2.6;
    return true;
  }
  if (shotScene === 'end') {
    game.phase = 'fulltime';
    world.clock = 0;
    world.score.home = 2;
    world.score.away = 1;
    world.shots = 9;
    world.passes = 23;
    simulateAiSeconds(2);
    return true;
  }
  return true;
}

// ---- the loop ------------------------------------------------------------

function frame(time) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.001, (time - game.lastTime) / 1000 || 0.016));
  game.lastTime = time;
  game.now = time / 1000;
  const clicked = consumeClick();

  if (game.phase === 'playing') {
    const intents = computeIntents(game.world, dt, game.controlledIndex);
    const intent = humanIntent(clicked);
    if (game.pendingPass) {
      intent.kick = game.pendingPass;
      game.pendingPass = null;
    }
    intents[game.controlledIndex] = intent;
    const events = stepWorld(game.world, dt, intents, true);
    handleEvents(events);
    switchControlledToBall();
  } else if (game.phase === 'goal') {
    game.goalTimer -= dt;
    const intents = computeIntents(game.world, dt, -1);
    stepWorld(game.world, dt, intents, false);
    if (game.goalTimer <= 0) {
      resetKickoff(game.world, game.world.lastScorer === 'home' ? 'away' : 'home');
      game.phase = 'playing';
      game.controlledIndex = HOME_INDEX;
    }
  }

  render(ctx, game.world, {
    now: game.now,
    dt,
    phase: game.phase,
    controlledIndex: game.phase === 'playing' ? game.controlledIndex : -1,
    mouse: { x: input.mouseX, y: input.mouseY },
  });
}

setupShotScene();
if (shotScene) {
  // A screenshot scene is one frozen frame: draw it once and stop, so the
  // banner, the clock and the celebration cannot drift before the capture.
  game.now = 1.2;
  render(ctx, game.world, {
    now: game.now,
    dt: 0,
    phase: game.phase,
    controlledIndex: game.phase === 'playing' ? game.controlledIndex : -1,
    mouse: { x: input.mouseX, y: input.mouseY },
  });
} else {
  requestAnimationFrame(frame);
}
