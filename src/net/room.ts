import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { CharacterData } from '../character/types';
import { CHANNEL_PREFIX, MAX_PLAYERS, POSE_HZ, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './config';
import type { NetMsg, PresenceMeta, RemotePeer, RoomPhase } from './types';

function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function makeRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += alphabet[(Math.random() * alphabet.length) | 0]!;
  return s;
}

export class RoomSession {
  readonly localId = randomId();
  roomCode = '';
  phase: RoomPhase = 'off';
  isHost = false;
  peers = new Map<string, RemotePeer>();
  presenceList: PresenceMeta[] = [];
  status = '';
  error = '';

  private client: SupabaseClient | null = null;
  private channel: RealtimeChannel | null = null;
  private poseAcc = 0;
  private onMsg: ((msg: NetMsg) => void) | null = null;
  private onPresence: (() => void) | null = null;

  get channelName(): string {
    return `${CHANNEL_PREFIX}${this.roomCode}`;
  }

  get connected(): boolean {
    return this.phase !== 'off' && !!this.channel;
  }

  onMessage(fn: (msg: NetMsg) => void): void {
    this.onMsg = fn;
  }

  onPresenceChange(fn: () => void): void {
    this.onPresence = fn;
  }

  private ensureClient(): SupabaseClient {
    if (!this.client) {
      this.client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    }
    return this.client;
  }

  async create(character: CharacterData): Promise<boolean> {
    return this.join(makeRoomCode(), character, true);
  }

  async join(code: string, character: CharacterData, asHost = false): Promise<boolean> {
    const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (clean.length < 3) {
      this.error = 'Need a room code.';
      return false;
    }
    await this.leave();
    this.roomCode = clean;
    this.isHost = asHost;
    this.error = '';
    this.status = 'Connecting...';

    const name = `${CHANNEL_PREFIX}${this.roomCode}`;
    if (!name.startsWith(CHANNEL_PREFIX)) {
      this.error = 'Bad channel name.';
      return false;
    }

    const client = this.ensureClient();
    const ch = client.channel(name, {
      config: {
        broadcast: { self: false },
        presence: { key: this.localId },
      },
    });
    this.channel = ch;

    ch.on('broadcast', { event: 'vc' }, ({ payload }) => {
      const msg = payload as NetMsg;
      if (!msg || typeof msg !== 'object' || !('t' in msg)) return;
      if (msg.t === 'pose') this.applyPose(msg);
      this.onMsg?.(msg);
    });

    ch.on('presence', { event: 'sync' }, () => {
      this.rebuildPresence();
      this.onPresence?.();
    });

    return new Promise((resolve) => {
      ch.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          const meta: PresenceMeta = {
            id: this.localId,
            name: character.name,
            character,
            host: this.isHost,
            ready: true,
          };
          const state = ch.presenceState();
          const count = Object.keys(state).length;
          if (!asHost && count >= MAX_PLAYERS) {
            this.error = 'Room full (4).';
            this.status = '';
            await this.leave();
            resolve(false);
            return;
          }
          await ch.track(meta);
          this.phase = 'lobby';
          this.status = this.isHost ? 'Host lobby' : 'Joined lobby';
          this.rebuildPresence();
          this.onPresence?.();
          resolve(true);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          this.error = 'Could not reach room.';
          this.status = '';
          resolve(false);
        }
      });
    });
  }

  async leave(): Promise<void> {
    if (this.channel) {
      try {
        await this.channel.untrack();
        await this.ensureClient().removeChannel(this.channel);
      } catch {
        /* ignore */
      }
    }
    this.channel = null;
    this.phase = 'off';
    this.roomCode = '';
    this.isHost = false;
    this.peers.clear();
    this.presenceList = [];
    this.status = '';
  }

  beginPlay(): void {
    if (this.phase === 'lobby') this.phase = 'play';
  }

  send(msg: NetMsg): void {
    if (!this.channel || this.phase === 'off') return;
    void this.channel.send({ type: 'broadcast', event: 'vc', payload: msg });
  }

  /** Call from the game tick with dt; throttles pose broadcasts. */
  tickPose(
    dt: number,
    pose: {
      x: number;
      y: number;
      angle: number;
      pitch: number;
      level: number;
      health: number;
      crawlPhase: number;
      hasBolt: boolean;
      hasFuse: boolean;
    },
  ): void {
    if (this.phase !== 'play') return;
    this.poseAcc += dt;
    if (this.poseAcc < 1 / POSE_HZ) return;
    this.poseAcc = 0;
    this.send({
      t: 'pose',
      id: this.localId,
      ...pose,
    });
  }

  /** Soft-lerp remotes toward their last pose. */
  interpolate(dt: number): void {
    const a = 1 - Math.pow(0.001, dt);
    for (const p of this.peers.values()) {
      p.x += (p.tx - p.x) * a;
      p.y += (p.ty - p.y) * a;
      // shortest-path angle lerp
      let da = p.tangle - p.angle;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      p.angle += da * a;
      p.pitch += (p.tpitch - p.pitch) * a;
      p.crawlPhase += dt * 4;
    }
  }

  private applyPose(msg: Extract<NetMsg, { t: 'pose' }>): void {
    if (msg.id === this.localId) return;
    let p = this.peers.get(msg.id);
    if (!p) {
      const meta = this.presenceList.find((m) => m.id === msg.id);
      p = {
        id: msg.id,
        name: meta?.name ?? 'TECH',
        character: meta?.character ?? {
          name: 'TECH',
          skin: 1,
          hairStyle: 1,
          hairColor: 1,
          top: 0,
          pants: 1,
          accessory: 'none',
        },
        host: meta?.host ?? false,
        x: msg.x,
        y: msg.y,
        angle: msg.angle,
        pitch: msg.pitch,
        crawlPhase: msg.crawlPhase,
        health: msg.health,
        level: msg.level,
        hasBolt: msg.hasBolt,
        hasFuse: msg.hasFuse,
        tx: msg.x,
        ty: msg.y,
        tangle: msg.angle,
        tpitch: msg.pitch,
        lastPoseAt: performance.now(),
      };
      this.peers.set(msg.id, p);
    }
    p.tx = msg.x;
    p.ty = msg.y;
    p.tangle = msg.angle;
    p.tpitch = msg.pitch;
    p.health = msg.health;
    p.level = msg.level;
    p.hasBolt = msg.hasBolt;
    p.hasFuse = msg.hasFuse;
    p.crawlPhase = msg.crawlPhase;
    p.lastPoseAt = performance.now();
  }

  private rebuildPresence(): void {
    if (!this.channel) {
      this.presenceList = [];
      return;
    }
    const state = this.channel.presenceState<PresenceMeta>();
    const list: PresenceMeta[] = [];
    for (const key of Object.keys(state)) {
      const arr = state[key] ?? [];
      const meta = arr[0];
      if (meta) list.push(meta);
    }
    // Prefer tracked host flag; if none, first joiner by id
    list.sort((a, b) => a.id.localeCompare(b.id));
    this.presenceList = list;

    // Drop peers who left
    const ids = new Set(list.map((m) => m.id));
    for (const id of this.peers.keys()) {
      if (!ids.has(id)) this.peers.delete(id);
    }
    // Refresh peer meta from presence
    for (const m of list) {
      if (m.id === this.localId) continue;
      const p = this.peers.get(m.id);
      if (p) {
        p.name = m.name;
        p.character = m.character;
        p.host = m.host;
      }
    }

    // Cap: if somehow over max and we are not host, leave
    if (list.length > MAX_PLAYERS && !this.isHost) {
      this.error = 'Room full.';
      void this.leave();
    }
  }
}