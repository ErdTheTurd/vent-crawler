import { MOUSE_SENS } from '../game/constants';
import type { InputFrame } from '../game/types';

/**
 * Mouse look matches Red Hot: accumulate movementX/Y while pointer-locked,
 * consume each frame, apply MOUSE_SENS (0.0024) as yaw/pitch radians.
 */
export class InputManager {
  private keys = new Set<string>();
  private mouseDx = 0;
  private mouseDy = 0;
  private interactPressed = false;
  private confirmPressed = false;
  private pausePressed = false;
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
      this.mouseDx += e.movementX || 0;
      this.mouseDy += e.movementY || 0;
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

  /** Red Hot: consume and clear mouse delta for this frame. */
  consumeMouseDelta(): { dx: number; dy: number } {
    const dx = this.mouseDx;
    const dy = this.mouseDy;
    this.mouseDx = 0;
    this.mouseDy = 0;
    return { dx, dy };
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

    const { dx, dy } = uiMode ? { dx: 0, dy: 0 } : this.consumeMouseDelta();
    // Red Hot: yaw -= dx * sens, pitch -= dy * sens (applied in sim as lookYaw/lookPitch)
    const lookYaw = -dx * MOUSE_SENS;
    const lookPitch = -dy * MOUSE_SENS;

    const interactNow = k.has('KeyE') || k.has('Space');
    const interactEdge = interactNow && !this.interactPressed;
    this.interactPressed = interactNow;

    const confirmNow = k.has('Enter');
    const confirmEdge = confirmNow && !this.confirmPressed;
    this.confirmPressed = confirmNow;

    const pauseNow = k.has('Escape');
    const pauseEdge = pauseNow && !this.pausePressed;
    this.pausePressed = pauseNow;

    return {
      forward,
      strafe,
      turn,
      lookYaw,
      lookPitch,
      pitchDelta: lookPitch,
      interact: interactEdge,
      interactHeld: interactNow,
      pause: pauseEdge,
      confirm: confirmEdge || interactEdge,
      back: k.has('Backspace') || pauseEdge,
      menuUp: k.has('KeyW') || k.has('ArrowUp'),
      menuDown: k.has('KeyS') || k.has('ArrowDown'),
      menuLeft: k.has('KeyA') || k.has('ArrowLeft'),
      menuRight: k.has('KeyD') || k.has('ArrowRight'),
    };
  }
}