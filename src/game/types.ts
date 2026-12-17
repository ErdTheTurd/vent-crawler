import type { CharacterData } from '../character/types';

export type Cell = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface VentMap {
  w: number;
  h: number;
  cells: Cell[];
  spawnX: number;
  spawnY: number;
  spawnAngle: number;
  name: string;
  storyBeat: string;
  goalText: string;
}

export interface Enemy {
  id: number;
  kind: 'rat' | 'drone';
  x: number;
  y: number;
  angle: number;
  hp: number;
  patrol?: { ax: number; ay: number; bx: number; by: number; t: number };
  alert: number;
}

export interface Player {
  x: number;
  y: number;
  angle: number;
  pitch: number;
  health: number;
  crawlPhase: number;
  hasBolt: boolean;
  hasFuse: boolean;
  bob: number;
}

export type GameMode =
  | 'title'
  | 'creator'
  | 'join'
  | 'lobby'
  | 'story'
  | 'level_intro'
  | 'play'
  | 'win_level'
  | 'win_game'
  | 'dead'
  | 'paused';

export type FxEvent = 'dust' | 'spark' | 'steam' | 'hit' | 'pickup' | 'step' | 'fan' | 'win' | 'ui';

export type CoopMode = 'solo' | 'host' | 'client';

export interface GameState {
  mode: GameMode;
  character: CharacterData;
  levelIndex: number;
  map: VentMap;
  player: Player;
  enemies: Enemy[];
  time: number;
  sceneT: number;
  message: string | null;
  messageT: number;
  fanOff: boolean;
  heatT: number;
  died: boolean;
  deathCause: string;
  flash: number;
  shake: number;
  storyPage: number;
  fx: FxEvent[];
  /** solo = offline; host/client = Supabase room */
  coop: CoopMode;
  roomCode: string;
  /** Co-op spawn lane (0 = solo / first). */
  spawnSlot: number;
  /** Set by sim when local player completes a shared pickup/fan; main broadcasts then clears. */
  netOutbox: NetOutEvent[];
}

export type NetOutEvent =
  | { t: 'pickup'; kind: 'bolt' | 'fuse'; cx: number; cy: number }
  | { t: 'fan' }
  | { t: 'win_level' }
  | { t: 'win_game' };

export interface InputFrame {
  forward: number;
  strafe: number;
  turn: number;
  lookYaw: number;
  lookPitch: number;
  pitchDelta: number;
  interact: boolean;
  interactHeld: boolean;
  pause: boolean;
  confirm: boolean;
  back: boolean;
  menuUp: boolean;
  menuDown: boolean;
  menuLeft: boolean;
  menuRight: boolean;
}