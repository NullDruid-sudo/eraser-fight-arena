/**
 * Drag-to-flick input handling.
 * Player clicks & drags backward on their eraser to aim, releases to flick.
 * Returns a normalized impulse vector and torque.
 */

export interface FlickGesture {
  active: boolean;
  start: { x: number; y: number };
  current: { x: number; y: number };
  eraserId: string | null;
}

export class FlickControls {
  private canvas: HTMLCanvasElement;
  private gesture: FlickGesture = { active: false, start: { x: 0, y: 0 }, current: { x: 0, y: 0 }, eraserId: null };
  private onStart: ((id: string, x: number, y: number) => void) | null = null;
  private onMove: ((x: number, y: number) => void) | null = null;
  private onEnd: ((impulse: { x: number; y: number }, torque: number, power: number) => void) | null = null;
  private boundDown: (e: PointerEvent) => void;
  private boundMove: (e: PointerEvent) => void;
  private boundUp: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.boundDown = (e) => this.onPointerDown(e);
    this.boundMove = (e) => this.onPointerMove(e);
    this.boundUp = () => this.onPointerUp();
    this.attach();
  }

  private attach(): void {
    this.canvas.addEventListener('pointerdown', this.boundDown);
    window.addEventListener('pointermove', this.boundMove);
    window.addEventListener('pointerup', this.boundUp);
    window.addEventListener('pointercancel', this.boundUp);
  }

  destroy(): void {
    this.canvas.removeEventListener('pointerdown', this.boundDown);
    window.removeEventListener('pointermove', this.boundMove);
    window.removeEventListener('pointerup', this.boundUp);
    window.removeEventListener('pointercancel', this.boundUp);
  }

  onStartFlick(cb: (id: string, x: number, y: number) => void): void {
    this.onStart = cb;
  }
  onFlickMove(cb: (x: number, y: number) => void): void {
    this.onMove = cb;
  }
  onFlickEnd(cb: (impulse: { x: number; y: number }, torque: number, power: number) => void): void {
    this.onEnd = cb;
  }

  getGesture(): FlickGesture {
    return this.gesture;
  }

  private getPos(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  private onPointerDown(e: PointerEvent): void {
    if (!this.onStart) return;
    const { x, y } = this.getPos(e);
    this.gesture = { active: true, start: { x, y }, current: { x, y }, eraserId: null };
    this.onStart('', x, y); // eraserId resolved by caller via hit-test
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.gesture.active || !this.onMove) return;
    const { x, y } = this.getPos(e);
    this.gesture.current = { x, y };
    this.onMove(x, y);
  }

  private onPointerUp(): void {
    if (!this.gesture.active || !this.onEnd) {
      this.gesture.active = false;
      return;
    }
    const { start, current } = this.gesture;
    // Impulse is opposite of drag (drag back -> flick forward)
    const dx = start.x - current.x;
    const dy = start.y - current.y;
    const dist = Math.hypot(dx, dy);
    const maxDist = 160;
    const power = Math.min(dist / maxDist, 1);
    // Scale impulse; tune constants for Matter.js feel
    const impulse = { x: (dx / maxDist) * 0.018, y: (dy / maxDist) * 0.018 };
    // Torque from sideways drag component
    const torque = ((dx - dy) / maxDist) * 0.06;
    this.onEnd(impulse, torque, power);
    this.gesture.active = false;
  }

  setActiveEraserId(id: string): void {
    this.gesture.eraserId = id;
  }
}
