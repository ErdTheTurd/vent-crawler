export type ParticleKind = 'dust' | 'spark' | 'steam' | 'hit';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  kind: ParticleKind;
  ch: string;
}

export class ParticleBag {
  list: Particle[] = [];

  spawn(kind: ParticleKind, x: number, y: number, n = 4): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = kind === 'spark' ? 40 + Math.random() * 50 : 10 + Math.random() * 25;
      this.list.push({
        x,
        y,
        vx: Math.cos(a) * sp * (kind === 'steam' ? 0.3 : 1),
        vy: Math.sin(a) * sp * (kind === 'steam' ? -1.2 : kind === 'dust' ? -0.4 : 1),
        life: kind === 'steam' ? 0.7 + Math.random() * 0.5 : 0.25 + Math.random() * 0.35,
        max: 1,
        kind,
        ch: kind === 'spark' ? 'y' : kind === 'hit' ? 'r' : kind === 'steam' ? '4' : '3',
      });
      this.list[this.list.length - 1]!.max = this.list[this.list.length - 1]!.life;
    }
    if (this.list.length > 120) this.list.splice(0, this.list.length - 120);
  }

  update(dt: number): void {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]!;
      p.life -= dt;
      if (p.life <= 0) {
        this.list.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'dust' || p.kind === 'steam') p.vy -= 8 * dt;
      if (p.kind === 'spark') p.vy += 60 * dt;
    }
  }

  draw(ctx: CanvasRenderingContext2D, palFn: (k: string) => string): void {
    for (const p of this.list) {
      const a = Math.max(0.15, p.life / p.max);
      ctx.globalAlpha = a;
      ctx.fillStyle = palFn(p.ch);
      const s = p.kind === 'steam' ? 2 : 1;
      ctx.fillRect(Math.floor(p.x), Math.floor(p.y), s, s);
      if (p.kind === 'spark') ctx.fillRect(Math.floor(p.x) + 1, Math.floor(p.y), 1, 1);
    }
    ctx.globalAlpha = 1;
  }
}