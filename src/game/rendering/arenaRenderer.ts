/**
 * HTML5 Canvas renderer for the eraser arena.
 * Draws arena surface, obstacles, shadows, and erasers with rubber texture look.
 * Used both by the host (own canvas) and the client (synced snapshot).
 */

export interface EraserDrawState {
  id: string;
  x: number;
  y: number;
  angle: number;
  skin: string;
  color: string;
  owner: 'local' | 'remote';
  sleeping: boolean;
}

export interface ObstacleDraw {
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
}

export class ArenaRenderer {
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  private animationId: number | null = null;
  private running = false;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context not available');
    this.ctx = ctx;
    this.width = canvas.width;
    this.height = canvas.height;
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.ctx.canvas.width = width;
    this.ctx.canvas.height = height;
  }

  clear(): void {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  /** Draw the desk surface (subtle gradient + edge). */
  drawSurface(color: string = '#cbd5e1'): void {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, this.adjustColor(color, 12));
    grad.addColorStop(0.5, color);
    grad.addColorStop(1, this.adjustColor(color, -14));

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Desk edge / border
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, this.width - 6, this.height - 6);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#94a3b8';
    ctx.strokeRect(6, 6, this.width - 12, this.height - 12);
  }

  /** Draw static obstacles (drawn darker/worn). */
  drawObstacles(obstacles: ObstacleDraw[]): void {
    const ctx = this.ctx;
    for (const ob of obstacles) {
      ctx.save();
      ctx.translate(ob.x, ob.y);
      ctx.rotate(ob.angle);
      // Body
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.roundRect(-ob.w / 2, -ob.h / 2, ob.w, ob.h, 8);
      ctx.fill();
      // Highlight / worn edge
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-ob.w / 2 + 2, -ob.h / 2 + 2, ob.w - 4, ob.h - 4, 6);
      ctx.stroke();
      // Contact shadow beneath
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, ob.h / 2 + 6, ob.w / 2 + 6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /** Draw a single eraser with rubber texture, worn corners, shadow. */
  drawEraser(e: EraserDrawState): void {
    const ctx = this.ctx;
    const r = 14;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle);

    // Contact shadow (offset based on owner for subtle depth)
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(4, 4, r + 2, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main eraser body - rounded rect with worn corners
    const bodyGrad = ctx.createLinearGradient(-r, -r, r, r);
    bodyGrad.addColorStop(0, this.adjustColor(e.color, 18));
    bodyGrad.addColorStop(0.5, e.color);
    bodyGrad.addColorStop(1, this.adjustColor(e.color, -22));
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-r, -r, r * 2, r * 2, 7);
    ctx.fill();

    // Worn corner highlights (lighter patches on top-left & bottom-right)
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(-r + 5, -r + 5, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r - 5, r - 5, 4, 0, Math.PI * 2);
    ctx.fill();

    // Side shading band (gives rounded 3D look)
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.moveTo(-r, -r);
    ctx.lineTo(-r + 6, -r + 6);
    ctx.lineTo(r - 6, r - 6);
    ctx.lineTo(r, r);
    ctx.lineTo(r - 2, r - 2);
    ctx.lineTo(-r + 2, -r + 2);
    ctx.fill();

    // Owner accent ring
    ctx.strokeStyle = e.owner === 'local' ? '#22d3ee' : '#f472b6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-r + 2, -r + 2, r * 2 - 4, r * 2 - 4, 5);
    ctx.stroke();

    // Sleep indicator (small dim dot) when resting
    if (e.sleeping) {
      ctx.fillStyle = 'rgba(148,163,184,0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /** Draw all erasers. */
  drawErasers(erasers: EraserDrawState[]): void {
    for (const e of erasers) this.drawEraser(e);
  }

  /** Draw aim line (drag-back vector) for the local player's active eraser. */
  drawAim(from: { x: number; y: number }, to: { x: number; y: number }, power: number): void {
    const ctx = this.ctx;
    const maxLen = 120;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len = Math.hypot(dx, dy);
    if (len < 8) return;

    const drawLen = Math.min(len, maxLen);
    const ux = dx / len;
    const uy = dy / len;
    const endX = from.x + ux * drawLen;
    const endY = from.y + uy * drawLen;

    // Power color: green -> yellow -> red
    const pct = Math.min(drawLen / maxLen, 1);
    const color = pct < 0.5
      ? `rgb(${Math.round(34 + 221 * (pct / 0.5))}, 211, 238)`
      : `rgb(255, ${Math.round(211 - 145 * ((pct - 0.5) / 0.5))}, 238)`;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrow head at the pull point (where finger is)
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(to.x, to.y, 5 + pct * 4, 0, Math.PI * 2);
    ctx.fill();

    // Force label
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'center';
    const label = Math.round(pct * 100) + '%';
    ctx.fillText(label, (from.x + endX) / 2, (from.y + endY) / 2 - 10);
    ctx.restore();
  }

  drawTurnIndicator(text: string, x: number, y: number, color: string): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.font = 'bold 14px system-ui';
    const measure = ctx.measureText(text);
    ctx.fillRect(x - measure.width / 2 - 10, y - 14, measure.width + 20, 26);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y + 4);
    ctx.restore();
  }

  private adjustColor(hex: string, delta: number): string {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map((ch) => ch + ch).join('');
    const r = Math.min(255, Math.max(0, parseInt(c.substring(0, 2), 16) + delta));
    const g = Math.min(255, Math.max(0, parseInt(c.substring(2, 4), 16) + delta));
    const b = Math.min(255, Math.max(0, parseInt(c.substring(4, 6), 16) + delta));
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }

  // ---- Lifecycle ----
  start(loop: () => void): void {
    if (this.running) return;
    this.running = true;
    const tick = () => {
      if (!this.running) return;
      loop();
      this.animationId = requestAnimationFrame(tick);
    };
    this.animationId = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    if (this.animationId) cancelAnimationFrame(this.animationId);
    this.animationId = null;
  }
}
