import { Sfx } from './audio/sfx';
import { loadCharacter } from './character/storage';
import type { CharacterData } from './character/types';
import { DT, MAX_FRAME_DT, VIEW_H, VIEW_W } from './game/constants';
import {
  applySharedFan,
  applySharedPickup,
  createGame,
  drainFx,
  drainNetOut,
  setCharacter,
  startLevel,
  stepGame,
} from './game/sim';
import { InputManager } from './input/input';
import { RoomSession } from './net/room';
import type { NetMsg } from './net/types';
import { GameRenderer } from './render/gameRenderer';
import { CharacterCreator } from './ui/creator';
import { JoinPrompt, LobbyScreen, TitleMenu } from './ui/lobby';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const input = new InputManager(canvas);
const renderer = new GameRenderer(canvas, VIEW_W, VIEW_H);
const sfx = new Sfx();
const state = createGame();
const room = new RoomSession();
const titleMenu = new TitleMenu();

let creator: CharacterCreator | null = null;
let joinPrompt: JoinPrompt | null = null;
let lobby: LobbyScreen | null = null;
/** Pending mode after creator finishes (solo / create / join). */
let pendingPath: 'solo' | 'create' | 'join' = 'solo';
let connecting = false;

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
if (import.meta.env.DEV && params.get('shots') === 'room') {
  setCharacter(state, PRESETS.a!);
  state.mode = 'title';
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
  if (state.mode === 'join' && joinPrompt) {
    if (e.key === 'Backspace' || e.key === 'Enter' || e.key === 'Escape' || e.key.length === 1) {
      joinPrompt.typeKey(e.key);
      e.preventDefault();
    }
  }
});

room.onMessage((msg) => handleNetMsg(msg));
room.onPresenceChange(() => {
  if (lobby) {
    /* redraw via loop */
  }
});

function handleNetMsg(msg: NetMsg): void {
  if (msg.t === 'pose') return; // applied inside RoomSession
  if (msg.t === 'pickup') {
    if (msg.level === state.levelIndex) {
      applySharedPickup(state, msg.kind, msg.cx, msg.cy);
    }
    return;
  }
  if (msg.t === 'fan') {
    if (msg.level === state.levelIndex) applySharedFan(state);
    return;
  }
  if (msg.t === 'start') {
    room.beginPlay();
    state.mode = 'story';
    lobby = null;
    return;
  }
  if (msg.t === 'level') {
    startLevel(state, msg.level, spawnSlot());
    return;
  }
  if (msg.t === 'win') {
    if (msg.final) {
      state.mode = 'win_game';
      state.message = 'Hatch open. Mira is safe.';
    } else if (state.mode === 'play' || state.mode === 'paused') {
      state.mode = 'win_level';
      state.message = state.levelIndex === 0 ? 'Shaft lift open. Climbing.' : 'Duct clear. Hot section ahead.';
    }
  }
}

function flushNetOut(): void {
  if (state.coop === 'solo') {
    drainNetOut(state);
    return;
  }
  const events = drainNetOut(state);
  for (const e of events) {
    if (e.t === 'pickup') {
      room.send({
        t: 'pickup',
        id: room.localId,
        kind: e.kind,
        level: state.levelIndex,
        cx: e.cx,
        cy: e.cy,
      });
    } else if (e.t === 'fan') {
      room.send({ t: 'fan', id: room.localId, level: state.levelIndex });
    } else if (e.t === 'win_level') {
      room.send({ t: 'win', level: state.levelIndex, final: false, hostId: room.localId });
      // Host advances on confirm; notify peers of win screen
    } else if (e.t === 'win_game') {
      room.send({ t: 'win', level: state.levelIndex, final: true, hostId: room.localId });
    }
  }
}

function broadcastPose(): void {
  if (state.coop === 'solo' || state.mode !== 'play') return;
  const p = state.player;
  room.tickPose(DT, {
    x: p.x,
    y: p.y,
    angle: p.angle,
    pitch: p.pitch,
    level: state.levelIndex,
    health: p.health,
    crawlPhase: p.crawlPhase,
    hasBolt: p.hasBolt,
    hasFuse: p.hasFuse,
  });
}

async function enterLobby(asHost: boolean, code?: string): Promise<void> {
  connecting = true;
  state.mode = 'lobby';
  state.roomCode = asHost ? '....' : (code ?? '').toUpperCase();
  lobby = new LobbyScreen(room);
  const ok = asHost
    ? await room.create(state.character)
    : await room.join(code ?? '', state.character, false);
  connecting = false;
  if (!ok) {
    console.warn('[vent] room join failed', room.error);
    state.message = room.error || 'Room failed.';
    state.messageT = 3;
    leaveRoomToTitle();
    return;
  }
  state.coop = asHost ? 'host' : 'client';
  state.roomCode = room.roomCode;
  state.spawnSlot = spawnSlot();
  lobby = new LobbyScreen(room);
  state.mode = 'lobby';
}

function leaveRoomToTitle(): void {
  void room.leave();
  lobby = null;
  joinPrompt = null;
  state.coop = 'solo';
  state.roomCode = '';
  state.mode = 'title';
}

function spawnSlot(): number {
  if (state.coop === 'solo') return 0;
  const list = [...room.presenceList].sort((a, b) => a.id.localeCompare(b.id));
  const idx = list.findIndex((m) => m.id === room.localId);
  return Math.max(0, idx);
}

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

function afterCreator(): void {
  setCharacter(state, creator!.data);
  creator = null;
  if (pendingPath === 'solo') {
    state.coop = 'solo';
    state.roomCode = '';
    state.mode = 'story';
    sfx.pickup();
    return;
  }
  if (pendingPath === 'create') {
    void enterLobby(true);
    sfx.pickup();
    return;
  }
  // join
  joinPrompt = new JoinPrompt();
  state.mode = 'join';
  sfx.uiTick();
}

function tick(frame = input.frame(uiMode())): void {
  if (state.mode === 'title') {
    input.releaseLock();
    const choice = titleMenu.handle(frame);
    if (choice) {
      pendingPath = choice;
      creator = new CharacterCreator(loadCharacter());
      state.mode = 'creator';
      sfx.uiTick();
    }
    return;
  }

  if (state.mode === 'creator' && creator) {
    input.releaseLock();
    creator.handle(frame);
    if (creator.done) afterCreator();
    return;
  }

  if (state.mode === 'join' && joinPrompt) {
    input.releaseLock();
    if (joinPrompt.cancelled) {
      joinPrompt = null;
      state.mode = 'title';
      return;
    }
    if (joinPrompt.done && !connecting) {
      const code = joinPrompt.code;
      joinPrompt = null;
      void enterLobby(false, code);
    }
    return;
  }

  if (state.mode === 'lobby') {
    input.releaseLock();
    if (frame.back || frame.pause) {
      leaveRoomToTitle();
      return;
    }
    if (frame.confirm && room.isHost && !connecting) {
      room.beginPlay();
      room.send({ t: 'start', hostId: room.localId });
      state.mode = 'story';
      lobby = null;
      sfx.uiTick();
    }
    return;
  }

  if (state.mode === 'story') {
    input.releaseLock();
    if (frame.confirm) {
      startLevel(state, 0, spawnSlot());
      if (state.coop === 'host') {
        room.send({ t: 'level', level: 0, hostId: room.localId });
      }
      sfx.uiTick();
    }
    return;
  }

  // Host advancing from win_level: broadcast next level
  if (state.mode === 'win_level' && frame.confirm && state.coop === 'host') {
    // stepGame will startLevel; after step, broadcast
  }

  if (state.mode === 'play' && !input.locked) input.requestLock();

  const prevMode = state.mode;
  const prevLevel = state.levelIndex;

  if (state.mode !== 'paused') {
    stepGame(state, frame, DT);
  } else if (frame.pause) {
    state.mode = 'play';
  }

  // After host advances level via confirm on win_level
  if (
    state.coop === 'host' &&
    prevMode === 'win_level' &&
    state.mode === 'level_intro' &&
    state.levelIndex !== prevLevel
  ) {
    room.send({ t: 'level', level: state.levelIndex, hostId: room.localId });
  }

  if (prevMode === 'win_game' && (state.mode as string) === 'title') {
    if (room.connected) void room.leave();
    lobby = null;
    state.coop = 'solo';
    state.roomCode = '';
  }

  flushNetOut();
  broadcastPose();
  room.interpolate(DT);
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
    renderer.draw(state, {
      locked: input.locked,
      titleMenu: state.mode === 'title' ? titleMenu : null,
      joinPrompt,
      lobby,
      remotes: [...room.peers.values()],
      presence: room.presenceList,
    });
  }
  // Dev/test hooks for coop verification scripts
  const w = window as Window & {
    __VC_ROOM_CODE?: string;
    __VC_PRESENCE_COUNT?: number;
    __VC_PEER_COUNT?: number;
    __VC_MODE?: string;
  };
  w.__VC_ROOM_CODE = room.roomCode;
  w.__VC_PRESENCE_COUNT = room.presenceList.length;
  w.__VC_PEER_COUNT = room.peers.size;
  w.__VC_MODE = state.mode;
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
