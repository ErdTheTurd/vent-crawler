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
  private pointerLocked = false;

  /** Latched edges from keydown; cleared when frame() consumes them. */
  private edgeConfirm = false;
  private edgePause = false;
  private edgeInteract = false;
  private edgeMenuUp = false;
  private edgeMenuDown = false;
  private edgeMenuLeft = false;
  private edgeMenuRight = false;

  constructor(private canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', (e) => {
      const repeat = e.repeat;
      this.keys.add(e.code);
      if (!repeat) {
        if (e.code === 'Enter') this.edgeConfirm = true;
        if (e.code === 'Escape') this.edgePause = true;
        if (e.code === 'KeyE' || e.code === 'Space') this.edgeInteract = true;
        if (e.code === 'KeyW' || e.code === 'ArrowUp') this.edgeMenuUp = true;
        if (e.code === 'KeyS' || e.code === 'ArrowDown') this.edgeMenuDown = true;
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.edgeMenuLeft = true;
        if (e.code === 'KeyD' || e.code === 'ArrowRight') this.edgeMenuRight = true;
      }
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
    const lookYaw = -dx * MOUSE_SENS;
    const lookPitch = -dy * MOUSE_SENS;

    const interact = this.edgeInteract;
    const confirm = this.edgeConfirm || this.edgeInteract;
    const pause = this.edgePause;
    const menuUp = this.edgeMenuUp;
    const menuDown = this.edgeMenuDown;
    const menuLeft = this.edgeMenuLeft;
    const menuRight = this.edgeMenuRight;

    this.edgeConfirm = false;
    this.edgePause = false;
    this.edgeInteract = false;
    this.edgeMenuUp = false;
    this.edgeMenuDown = false;
    this.edgeMenuLeft = false;
    this.edgeMenuRight = false;

    return {
      forward,
      strafe,
      turn,
      lookYaw,
      lookPitch,
      pitchDelta: lookPitch,
      interact,
      interactHeld: k.has('KeyE') || k.has('Space'),
      pause,
      confirm,
      back: k.has('Backspace') || pause,
      menuUp,
      menuDown,
      menuLeft,
      menuRight,
    };
  }
}
