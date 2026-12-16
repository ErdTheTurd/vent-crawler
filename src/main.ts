import { Sfx } from './audio/sfx';
import { loadCharacter } from './character/storage';
import type { CharacterData } from './character/types';
import { DT, MAX_FRAME_DT, VIEW_H, VIEW_W } from './game/constants';
import { createGame, drainFx, setCharacter, startLevel, stepGame } from './game/sim';
import { InputManager } from './input/input';
import { GameRenderer } from './render/gameRenderer';
import { CharacterCreator } from './ui/creator';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const input = new InputManager(canvas);
const renderer = new GameRenderer(canvas, VIEW_W, VIEW_H);
const sfx = new Sfx();
const state = createGame();
let creator: CharacterCreator | null = null;

const PRESETS: Record<string, CharacterData> = {
  a: {
    name: 'TECH',
    skin: 1,
    hairStyle: 1,
    hairColor: 2,
    top: 0,
    pants: 1,
    accessory: 'headlamp',
  },
  b: {
    name: 'RIO',
    skin: 0,
    hairStyle: 0,
    hairColor: 0,
    top: 1,
    pants: 0,
    accessory: 'goggles',
  },
  c: {
    name: 'VEX',
    skin: 3,
    hairStyle: 2,
    hairColor: 3,
    top: 2,
    pants: 2,
    accessory: 'hardhat',
  },
};

const params = new URLSearchParams(location.search);
if (import.meta.env.DEV && params.get('shots') === '1') {
  setCharacter(state, PRESETS.a!);
  startLevel(state, 0);
  state.mode = 'play';
  state.message = 'Breeze locked the lower vents. Grab the relay bolt.';
  state.messageT = 99;
}
if (import.meta.env.DEV && params.get('shots') === 'dead') {
  setCharacter(state, PRESETS.a!);
  startLevel(state, 0);
  state.mode = 'dead';
  state.deathCause = 'Fan blade. That is all.';
}
if (import.meta.env.DEV && params.get('shots') === 'win') {
  setCharacter(state, PRESETS.a!);
  state.mode = 'win_game';
  state.message = 'Hatch open. Mira is safe.';
}
const creatorPreset = params.get('creator');
if (import.meta.env.DEV && creatorPreset && PRESETS[creatorPreset]) {
  creator = new CharacterCreator(PRESETS[creatorPreset]!);
  state.mode = 'creator';
}

let accum = 0;
let last = performance.now();

async function ensureAudio(): Promise<void> {
  await sfx.unlock();
}

window.addEventListener('pointerdown', () => void ensureAudio(), { once: true });
window.addEventListener('keydown', () => void ensureAudio(), { once: true });

window.addEventListener('keydown', (e) => {
  if (state.mode === 'creator' && creator?.nameEdit) {
    if (e.key === 'Backspace' || e.key.length === 1) {
      creator.typeKey(e.key);
      e.preventDefault();
    }
  }
});

function uiMode(): boolean {
  return state.mode !== 'play' && state.mode !== 'paused';
}

function handleFx(): void {
  const fx = drainFx(state);
  const cx = VIEW_W / 2;
  const cy = VIEW_H * 0.62;
  for (const e of fx) {
    if (e === 'dust') {
      renderer.particles.spawn('dust', cx + (Math.random() - 0.5) * 40, VIEW_H - 30, 3);
      sfx.dust();
    } else if (e === 'spark') {
      renderer.particles.spawn('spark', cx, cy, 5);
      sfx.spark();
    } else if (e === 'steam') {
      renderer.particles.spawn('steam', cx + (Math.random() - 0.5) * 60, cy, 2);
      sfx.steam();
    } else if (e === 'hit') {
      renderer.particles.spawn('hit', cx, cy, 6);
      sfx.hurt();
    } else if (e === 'pickup') sfx.pickup();
    else if (e === 'step') sfx.step();
    else if (e === 'fan') sfx.fan();
    else if (e === 'win') sfx.win();
    else if (e === 'ui') sfx.uiTick();
  }
  renderer.particles.update(DT);
}

function tick(frame = input.frame(uiMode())): void {
  if (state.mode === 'title') {
    input.releaseLock();
    if (frame.confirm) {
      creator = new CharacterCreator(loadCharacter());
      state.mode = 'creator';
      sfx.uiTick();
    }
    return;
  }

  if (state.mode === 'creator' && creator) {
    input.releaseLock();
    creator.handle(frame);
    if (creator.done) {
      setCharacter(state, creator.data);
      state.mode = 'story';
      creator = null;
      sfx.pickup();
    }
    return;
  }

  if (state.mode === 'story') {
    input.releaseLock();
    if (frame.confirm) {
      startLevel(state, 0);
      sfx.uiTick();
    }
    return;
  }

  if (state.mode === 'play' && !input.locked) input.requestLock();

  if (state.mode !== 'paused') {
    stepGame(state, frame, DT);
  } else if (frame.pause) {
    state.mode = 'play';
  }

  handleFx();
}

function loop(now: number): void {
  const dt = Math.min(MAX_FRAME_DT, (now - last) / 1000);
  last = now;
  accum += dt;
  while (accum >= DT) {
    tick();
    accum -= DT;
  }
  if (state.mode === 'creator' && creator) {
    renderer.drawCreator(creator);
  } else {
    renderer.draw(state, { locked: input.locked });
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);