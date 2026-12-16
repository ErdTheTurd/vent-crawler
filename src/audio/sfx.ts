export class Sfx {
  private ctx: AudioContext | null = null;
  muted = false;

  async unlock(): Promise<void> {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.07, slide = 0): void {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur);
  }

  uiTick(): void {
    this.tone(380, 0.04, 'square', 0.04);
  }

  step(): void {
    this.tone(90 + Math.random() * 30, 0.05, 'triangle', 0.03);
  }

  dust(): void {
    this.tone(140, 0.03, 'sawtooth', 0.015);
  }

  pickup(): void {
    this.tone(520, 0.05, 'triangle', 0.06);
    this.tone(780, 0.08, 'triangle', 0.04);
  }

  hurt(): void {
    this.tone(110, 0.12, 'sawtooth', 0.08, -60);
  }

  spark(): void {
    this.tone(900 + Math.random() * 400, 0.04, 'square', 0.035, -400);
  }

  steam(): void {
    this.tone(220, 0.1, 'sawtooth', 0.02);
  }

  fan(): void {
    this.tone(160, 0.2, 'square', 0.05, -80);
  }

  win(): void {
    this.tone(440, 0.07, 'square', 0.05);
    this.tone(554, 0.07, 'square', 0.05);
    this.tone(659, 0.12, 'square', 0.05);
  }
}