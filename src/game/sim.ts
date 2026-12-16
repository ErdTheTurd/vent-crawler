import { DEFAULT_CHARACTER, type CharacterData } from '../character/types';
import { loadCharacter } from '../character/storage';
import { MOVE_SPEED, PITCH_LIMIT, PLAYER_RADIUS, TURN_SPEED } from './constants';
import { updateEnemies } from './enemies';
import { LEVELS, STORY_PAGES, enemiesForLevel } from './levels';
import { cellAt, tryMove } from './map';
import type { GameState, InputFrame, Player, VentMap } from './types';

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
  };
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
    storyPage: 0,
  };
}

export function startLevel(state: GameState, index: number): void {
  state.levelIndex = index;
  state.map = LEVELS[index]!;
  state.player = freshPlayer(state.map);
  state.enemies = enemiesForLevel(index);
  state.fanOff = index > 1;
  state.heatT = 0;
  state.died = false;
  state.deathCause = '';
  state.sceneT = 0;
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
  if (state.flash > 0) state.flash -= dt;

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

  if (state.mode !== 'play') return;

  if (input.pause) {
    state.mode = 'paused';
    return;
  }

  const p = state.player;
  const map = state.map;

  applyLook(state, input.turn * TURN_SPEED * dt + input.strafe * 0, input.pitchDelta);

  const crawlMul = 0.92;
  const spd = MOVE_SPEED * crawlMul * dt;
  const sin = Math.sin(p.angle);
  const cos = Math.cos(p.angle);
  let nx = p.x;
  let ny = p.y;
  nx += (cos * input.forward + -sin * input.strafe) * spd;
  ny += (sin * input.forward + cos * input.strafe) * spd;
  const moved = tryMove(map, p.x, p.y, nx, ny, PLAYER_RADIUS);
  p.x = moved.x;
  p.y = moved.y;
  if (input.forward !== 0 || input.strafe !== 0) p.crawlPhase += dt * 7;

  const c = cellAt(map, p.x, p.y);
  if (c === 7 && input.interact) {
    if (state.levelIndex === 0) {
      p.hasBolt = true;
      setCell(map, p.x, p.y, 0);
      state.message = 'Picked up RELAY BOLT.';
      state.messageT = 2.5;
      state.flash = 0.15;
    } else if (state.levelIndex === 1) {
      p.hasFuse = true;
      setCell(map, p.x, p.y, 0);
      state.message = 'Snagged SPARE FUSE.';
      state.messageT = 2.5;
    }
  }

  if (c === 5 && !state.fanOff) {
    if (!p.hasBolt) {
      hurt(state, dt * 0.7, 'THE FAN BLADE CHEWED YOU.');
    } else if (input.interact) {
      state.fanOff = true;
      state.message = 'Breaker tripped. Fan coasting down.';
      state.messageT = 3;
      state.flash = 0.2;
    }
  }

  if (c === 6) {
    state.heatT += dt;
    hurt(state, dt * 0.35, 'HEAT BLEED. MOVE.');
    if (state.heatT > 14) hurt(state, dt * 0.5, '');
  }

  const exitCell = c === 8;
  if (exitCell) {
    if (state.levelIndex === 0 && p.hasBolt) {
      state.mode = 'win_level';
      state.message = 'SHAFT LIFT OPEN. CLIMBING...';
    } else if (state.levelIndex === 1 && state.fanOff && p.hasFuse) {
      state.mode = 'win_level';
      state.message = 'Duct clear. Hot section ahead.';
    } else if (state.levelIndex === 2) {
      state.mode = 'win_game';
      state.message = 'HATCH OPEN. MIRA IS SAFE.';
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
    if (!state.deathCause) state.deathCause = 'YOU STALLED IN THE VENT.';
  }
}

function hurt(state: GameState, amount: number, cause: string): void {
  state.player.health -= amount;
  state.flash = Math.max(state.flash, 0.08);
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