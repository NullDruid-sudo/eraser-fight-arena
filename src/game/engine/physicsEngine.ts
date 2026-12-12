/**
 * Matter.js wrapper for the eraser arena simulation.
 * Host runs this authoritatively; client renders interpolated snapshots.
 */

import Matter, {
  Engine,
  World,
  Bodies,
  Body,
  Composite,
  Vector,
  Events,
  MouseConstraint,
  Mouse,
  Render,
} from 'matter-js';
import type { ArenaConfig } from '@/types/game';

const ERASER_RADIUS = 14;
const ERASER_MASS = 12;
const ERASER_FRICTION = 0.6;
const ERASER_RESTITUTION = 0.35;

export interface PhysicsBody {
  id: string;
  body: Matter.Body;
}

export class PhysicsEngine {
  public engine: Matter.Engine;
  public world: Matter.World;
  private bodies = new Map<string, Matter.Body>(); // eraser id -> body
  private wallBodies: Matter.Body[] = [];
  private obstacleBodies: Matter.Body[] = [];
  private arenaW: number;
  private arenaH: number;

  constructor(arena: ArenaConfig) {
    this.arenaW = arena.width;
    this.arenaH = arena.height;

    this.engine = Engine.create();
    this.engine.gravity.scale = 0; // top-down: no gravity
    this.engine.timing.timeScale = 1;
    this.world = this.engine.world;
    (this.world as any).gravity.x = 0;
    (this.world as any).gravity.y = 0;

    this.buildBounds(arena);
    this.buildObstacles(arena);
  }

  private buildBounds(arena: ArenaConfig): void {
    const { width, height } = arena;
    const thickness = 26;
    const opts = {
      isStatic: true,
      restitution: arena.restitution,
      friction: arena.friction,
      frictionAir: arena.frictionAir,
      label: 'wall',
    };

    // Top wall
    this.wallBodies.push(Bodies.rectangle(width / 2, -thickness / 2, width, thickness, opts));
    // Bottom wall
    this.wallBodies.push(Bodies.rectangle(width / 2, height + thickness / 2, width, thickness, opts));
    // Left wall
    this.wallBodies.push(Bodies.rectangle(-thickness / 2, height / 2, thickness, height, opts));
    // Right wall
    this.wallBodies.push(Bodies.rectangle(width + thickness / 2, height / 2, thickness, height, opts));

    Composite.add(this.world, this.wallBodies);
  }

  private buildObstacles(arena: ArenaConfig): void {
    arena.obstacles.forEach((ob) => {
      const body = Bodies.rectangle(ob.x, ob.y, ob.w, ob.h, {
        isStatic: true,
        angle: ob.angle || 0,
        restitution: arena.restitution,
        friction: arena.friction,
        frictionAir: arena.frictionAir,
        label: 'obstacle',
      });
      this.obstacleBodies.push(body);
    });
    if (this.obstacleBodies.length) Composite.add(this.world, this.obstacleBodies);
  }

  addEraser(id: string, x: number, y: number, skinColor: string): PhysicsBody {
    const body = Bodies.circle(x, y, ERASER_RADIUS, {
      mass: ERASER_MASS,
      inertia: Infinity, // we control rotation via torque; keep stable
      restitution: ERASER_RESTITUTION,
      friction: ERASER_FRICTION,
      frictionAir: 0.02,
      label: 'eraser',
      render: { fillStyle: skinColor },
    });
    (body as any).id = id;
    this.bodies.set(id, body);
    Composite.add(this.world, body);
    return { id, body };
  }

  removeEraser(id: string): void {
    const body = this.bodies.get(id);
    if (body) {
      Composite.remove(this.world, body);
      this.bodies.delete(id);
    }
  }

  getBody(id: string): Matter.Body | undefined {
    return this.bodies.get(id);
  }

  getAllEraserBodies(): Matter.Body[] {
    return Array.from(this.bodies.values());
  }

  applyImpulse(id: string, impulseX: number, impulseY: number, torque: number): void {
    const body = this.bodies.get(id);
    if (!body) return;
    Body.applyForce(body, body.position, { x: impulseX, y: impulseY });
    Body.setAngularVelocity(body, (body.angularVelocity || 0) + torque);
  }

  wake(id: string): void {
    const body = this.bodies.get(id);
    if (body) body.isSleeping = false;
  }

  sleep(id: string): void {
    const body = this.bodies.get(id);
    if (body) body.isSleeping = true;
  }

  setVelocity(id: string, vx: number, vy: number): void {
    const body = this.bodies.get(id);
    if (body) Body.setVelocity(body, { x: vx, y: vy });
  }

  setPosition(id: string, x: number, y: number, angle: number): void {
    const body = this.bodies.get(id);
    if (body) {
      Body.setPosition(body, { x, y });
      if (angle != null) Body.setAngle(body, angle);
    }
  }

  setAngularVelocity(id: string, av: number): void {
    const body = this.bodies.get(id);
    if (body) Body.setAngularVelocity(body, av);
  }

  isSleeping(id: string): boolean {
    const body = this.bodies.get(id);
    return !!(body && body.isSleeping);
  }

  step(): void {
    Engine.update(this.engine, 1000 / 60, 1);
  }

  destroy(): void {
    (Composite as any).clear(this.world);
    this.bodies.clear();
    this.wallBodies = [];
    this.obstacleBodies = [];
  }

  // ---- Debug render (optional, for dev preview) ----
  createDebugRender(canvas: HTMLCanvasElement): Render {
    const render = Render.create({
      canvas,
      engine: this.engine,
      options: {
        width: this.arenaW,
        height: this.arenaH,
        wireframes: false,
        background: '#1e293b',
      },
    });
    Render.run(render);
    return render;
  }
}

export { Matter, Bodies, Body, Vector, Events };
