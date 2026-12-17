import type { CharacterData } from '../character/types';

export type RoomPhase = 'off' | 'lobby' | 'play';

export interface PresenceMeta {
  id: string;
  name: string;
  character: CharacterData;
  host: boolean;
  ready: boolean;
}

export interface PoseMsg {
  t: 'pose';
  id: string;
  x: number;
  y: number;
  angle: number;
  pitch: number;
  level: number;
  health: number;
  crawlPhase: number;
  hasBolt: boolean;
  hasFuse: boolean;
}

export interface PickupMsg {
  t: 'pickup';
  id: string;
  kind: 'bolt' | 'fuse';
  level: number;
  cx: number;
  cy: number;
}

export interface FanMsg {
  t: 'fan';
  id: string;
  level: number;
}

export interface LevelMsg {
  t: 'level';
  level: number;
  hostId: string;
}

export interface StartMsg {
  t: 'start';
  hostId: string;
}

export interface WinMsg {
  t: 'win';
  level: number;
  final: boolean;
  hostId: string;
}

export type NetMsg = PoseMsg | PickupMsg | FanMsg | LevelMsg | StartMsg | WinMsg;

export interface RemotePeer {
  id: string;
  name: string;
  character: CharacterData;
  host: boolean;
  /** Interpolated display pose */
  x: number;
  y: number;
  angle: number;
  pitch: number;
  crawlPhase: number;
  health: number;
  level: number;
  hasBolt: boolean;
  hasFuse: boolean;
  /** Latest network target */
  tx: number;
  ty: number;
  tangle: number;
  tpitch: number;
  lastPoseAt: number;
}