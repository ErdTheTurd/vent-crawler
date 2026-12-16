import { DEFAULT_CHARACTER, type CharacterData } from '../character/types';
import { loadCharacter } from '../character/storage';
import { MOVE_SPEED, PITCH_LIMIT, PLAYER_RADIUS, TURN_SPEED } from './constants';
import { updateEnemies } from './enemies';
import { LEVELS, STORY_PAGES, enemiesForLevel } from './levels';
import { cellAt, tryMove } from './map';
import type { FxEvent, GameState, InputFrame, Player, VentMap } from './types';

function freshPlayer(map: VentMap): Player {
  return {
    x: map.spawnX,
    y: map.spawnY,
    angle: map.spawnAngle,
    pitch: 0,
    health: 1,
    crawlPhase: 0,
    hasBolt: false,
    hasFuse: false,
    bob: 0,
  };
}

function pushFx(state: GameState, e: FxEvent): void {
  state.fx.push(e);
}

export function drainFx(state: GameState): FxEvent[] {
  const out = state.fx.slice();
  state.fx.length = 0;
  return out;
}

export function createGame(): GameState {
  const character = loadCharacter() ?? { ...DEFAULT_CHARACTER };
  return {
    mode: 'title',
    character,
    levelIndex: 0,
    map: LEVELS[0]!,
    player: freshPlayer(LEVELS[0]!),
    enemies: [],
    time: 0,
    sceneT: 0,
    message: null,
    messageT: 0,
    fanOff: false,
    heatT: 0,
    died: false,
    deathCause: '',
    flash: 0,
    shake: 0,
    storyPage: 0,
    fx: [],
  };
}

export function startLevel(state: GameState, index: number): void {
  state.levelIndex = index;
  state.map = structuredClone(LEVELS[index]!);
  state.player = freshPlayer(state.map);
  state.enemies = enemiesForLevel(index);
  state.fanOff = index > 1;
  state.heatT = 0;
  state.died = false;
  state.deathCause = '';
  state.sceneT = 0;
  state.shake = 0;
  state.flash = 0;
  if (index === 1) state.player.hasBolt = true;
  if (index === 2) {
    state.player.hasBolt = true;
    state.player.hasFuse = true;
  }
  state.mode = 'level_intro';
  state.message = state.map.storyBeat;
  state.messageT = 4;
}

export function beginPlay(state: GameState): void {
  state.mode = 'play';
}

export function applyLook(state: GameState, yawDelta: number, pitchDelta: number): void {
  state.player.angle += yawDelta;
  state.player.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, state.player.pitch + pitchDelta));
}

export function stepGame(state: GameState, input: InputFrame, dt: number): void {
  state.time += dt;
  state.sceneT += dt;
  if (state.messageT > 0) state.messageT -= dt;
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.2);

  if (state.mode === 'title' || state.mode === 'creator' || state.mode === 'story') return;

  if (state.mode === 'level_intro') {
    if (input.confirm || input.interact) beginPlay(state);
    return;
  }

  if (state.mode === 'win_level' || state.mode === 'win_game' || state.mode === 'dead') {
    if (input.confirm) {
      if (state.mode === 'win_level') {
        startLevel(state, state.levelIndex + 1);
      } else if (state.mode === 'win_game') {
        state.mode = 'title';
        state.levelIndex = 0;
      } else {
        startLevel(state, state.levelIndex);
      }
    }
    return;
  }

  if (state.mode === 'paused') {
    if (input.pause) state.mode = 'play';
    return;
  }

  if (state.mode !== 'play') return;

  if (input.pause) {
    state.mode = 'paused';
    return;
  }

  const p = state.player;
  const map = state.map;

  // Red Hot: mouse deltas are already radians * sens; keyboard turn uses TURN_SPEED * dt
  applyLook(state, input.lookYaw + input.turn * TURN_SPEED * dt, input.lookPitch);

  const crawlMul = 0.92;
  const spd = MOVE_SPEED * crawlMul * dt;
  const sin = Math.sin(p.angle);
  const cos = Math.cos(p.angle);
  let nx = p.x;
  let ny = p.y;
  nx += (cos * input.forward + -sin * input.strafe) * spd;
  ny += (sin * input.forward + cos * input.strafe) * spd;
  const moved = tryMove(map, p.x, p.y, nx, ny, PLAYER_RADIUS);
  const movedDist = Math.hypot(moved.x - p.x, moved.y - p.y);
  p.x = moved.x;
  p.y = moved.y;
  if (input.forward !== 0 || input.strafe !== 0) {
    p.crawlPhase += dt * 7;
    p.bob = Math.sin(p.crawlPhase) * 0.012;
    if (movedDist > 0.001 && Math.floor(state.time * 4) !== Math.floor((state.time - dt) * 4)) {
      pushFx(state, 'dust');
      pushFx(state, 'step');
    }
  } else {
    p.bob *= 0.9;
  }

  const c = cellAt(map, p.x, p.y);
  if (c === 7 && input.interact) {
    if (state.levelIndex === 0) {
      p.hasBolt = true;
      setCell(map, p.x, p.y, 0);
      state.message = 'Relay bolt. Pocketed.';
      state.messageT = 2.5;
      state.flash = 0.12;
      pushFx(state, 'pickup');
    } else if (state.levelIndex === 1) {
      p.hasFuse = true;
      setCell(map, p.x, p.y, 0);
      state.message = 'Spare fuse. Warm to the touch.';
      state.messageT = 2.5;
      pushFx(state, 'pickup');
    }
  }

  if (c === 5 && !state.fanOff) {
    pushFx(state, 'spark');
    if (!p.hasBolt) {
      hurt(state, dt * 0.7, 'Fan blade. That is all.');
    } else if (input.interact) {
      state.fanOff = true;
      state.message = 'Breaker tripped. Blades coasting.';
      state.messageT = 3;
      state.flash = 0.18;
      pushFx(state, 'fan');
      pushFx(state, 'spark');
    }
  }

  if (c === 6) {
    state.heatT += dt;
    pushFx(state, 'steam');
    hurt(state, dt * 0.35, 'Heat bleed. Keep moving.');
    if (state.heatT > 14) hurt(state, dt * 0.5, '');
  }

  const exitCell = c === 8;
  if (exitCell) {
    if (state.levelIndex === 0 && p.hasBolt) {
      state.mode = 'win_level';
      state.message = 'Shaft lift open. Climbing.';
      pushFx(state, 'win');
    } else if (state.levelIndex === 1 && state.fanOff && p.hasFuse) {
      state.mode = 'win_level';
      state.message = 'Duct clear. Hot section ahead.';
      pushFx(state, 'win');
    } else if (state.levelIndex === 2) {
      state.mode = 'win_game';
      state.message = 'Hatch open. Mira is safe.';
      pushFx(state, 'win');
    } else if (!p.hasBolt && state.levelIndex === 0) {
      state.message = 'Need the relay bolt first.';
      state.messageT = 2;
    } else if (state.levelIndex === 1 && (!state.fanOff || !p.hasFuse)) {
      state.message = 'Fan or fuse still missing.';
      state.messageT = 2;
    }
  }

  const dmg = updateEnemies(map, state.enemies, p, dt);
  if (dmg > 0) hurt(state, dmg, 'Something in the dark bit you.');

  if (p.health <= 0) {
    state.mode = 'dead';
    state.died = true;
    if (!state.deathCause) state.deathCause = 'Stalled in the vent.';
  }
}

function hurt(state: GameState, amount: number, cause: string): void {
  const before = state.player.health;
  state.player.health -= amount;
  state.flash = Math.max(state.flash, 0.12);
  state.shake = Math.max(state.shake, 0.35);
  if (state.player.health < before) pushFx(state, 'hit');
  if (cause && state.player.health <= 0) state.deathCause = cause;
}

function setCell(map: VentMap, x: number, y: number, v: VentMap['cells'][0]): void {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= map.w || iy >= map.h) return;
  map.cells[iy * map.w + ix] = v;
}

export function storyLines(): string[] {
  return STORY_PAGES[0] ?? [];
}

export function setCharacter(state: GameState, ch: CharacterData): void {
  state.character = ch;
}