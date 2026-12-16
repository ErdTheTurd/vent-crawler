import type { InputFrame } from '../game/types';

export class InputManager {
  private keys = new Set<string>();
  private lookAccum = 0;
  private pitchAccum = 0;
  private interactPressed = false;
  private confirmPressed = false;
  private pointerLocked = false;

  constructor(private canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    canvas.addEventListener('click', () => this.requestLock());
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === canvas;
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.pointerLocked) return;
      this.lookAccum += e.movementX;
      this.pitchAccum += e.movementY;
    });
  }

  get locked(): boolean {
    return this.pointerLocked;
  }

  requestLock(): void {
    if (this.pointerLocked) return;
    void this.canvas.requestPointerLock();
  }

  releaseLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  frame(uiMode: boolean): InputFrame {
    const k = this.keys;
    let forward = 0;
    if (k.has('KeyW') || k.has('ArrowUp')) forward += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) forward -= 1;
    let strafe = 0;
    if (k.has('KeyD')) strafe += 1;
    if (k.has('KeyA')) strafe -= 1;
    let turn = 0;
    if (k.has('ArrowLeft')) turn -= 1;
    if (k.has('ArrowRight')) turn += 1;

    const lookDelta = uiMode ? 0 : this.lookAccum;
    const pitchDelta = uiMode ? 0 : this.pitchAccum * 0.001;
    this.lookAccum = 0;
    this.pitchAccum = 0;

    const interactNow = k.has('KeyE') || k.has('Space');
    const interactEdge = interactNow && !this.interactPressed;
    this.interactPressed = interactNow;

    const confirmNow = k.has('Enter');
    const confirmEdge = confirmNow && !this.confirmPressed;
    this.confirmPressed = confirmNow;

    return {
      forward,
      strafe,
      turn: turn + lookDelta * 0.0018,
      pitchDelta,
      interact: interactEdge,
      interactHeld: interactNow,
      pause: k.has('Escape'),
      confirm: confirmEdge || interactEdge,
      back: k.has('Backspace') || k.has('Escape'),
      menuUp: k.has('KeyW') || k.has('ArrowUp'),
      menuDown: k.has('KeyS') || k.has('ArrowDown'),
      menuLeft: k.has('KeyA') || k.has('ArrowLeft'),
      menuRight: k.has('KeyD') || k.has('ArrowRight'),
    };
  }
}