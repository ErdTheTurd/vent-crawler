export class Sfx {
  private ctx: AudioContext | null = null;
  muted = false;

  async unlock(): Promise<void> {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
  }

  beep(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.08): void {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur);
  }

  uiTick(): void {
    this.beep(440, 0.04, 'square', 0.05);
  }

  pickup(): void {
    this.beep(660, 0.06, 'triangle', 0.07);
    this.beep(880, 0.08, 'triangle', 0.05);
  }

  hurt(): void {
    this.beep(120, 0.15, 'sawtooth', 0.09);
  }

  win(): void {
    this.beep(523, 0.08, 'square', 0.06);
    this.beep(659, 0.08, 'square', 0.06);
    this.beep(784, 0.12, 'square', 0.06);
  }
}