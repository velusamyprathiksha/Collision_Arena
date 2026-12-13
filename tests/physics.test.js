import test from 'node:test';
import assert from 'node:assert/strict';

import { CollisionDetector } from '../js/physics/CollisionDetector.js';
import { CollisionResponse } from '../js/physics/CollisionResponse.js';
import { MovementSystem } from '../js/physics/MovementSystem.js';
import { BoundarySystem } from '../js/physics/BoundarySystem.js';
import { PhysicsEngine } from '../js/physics/PhysicsEngine.js';
import { Player } from '../js/gameplay/Player.js';
import { Target } from '../js/gameplay/Target.js';
import { ObstacleManager } from '../js/gameplay/ObstacleManager.js';

test('CollisionDetector.circleToCircle detects overlap and separation', () => {
  const a = { x: 100, y: 100, radius: 20 };
  const b = { x: 130, y: 100, radius: 20 };
  const contact = CollisionDetector.circleToCircle(a, b);
  assert.ok(contact);
  assert.equal(contact.nx, 1);
  assert.equal(contact.ny, 0);
  assert.equal(contact.penetration, 10);

  const far = { x: 200, y: 100, radius: 20 };
  assert.equal(CollisionDetector.circleToCircle(a, far), null);
});

test('CollisionDetector.circleToRect detects edge, corner, and inside collisions', () => {
  const rect = { x: 200, y: 100, width: 40, height: 100 };

  const leftHit = CollisionDetector.circleToRect({ x: 185, y: 150, radius: 20 }, rect);
  assert.ok(leftHit);
  assert.equal(leftHit.nx, -1);
  assert.equal(leftHit.penetration, 5);

  const miss = CollisionDetector.circleToRect({ x: 150, y: 150, radius: 20 }, rect);
  assert.equal(miss, null);

  const insideHit = CollisionDetector.circleToRect({ x: 205, y: 150, radius: 20 }, rect);
  assert.ok(insideHit);
  assert.equal(insideHit.nx, -1);
  assert.equal(insideHit.penetration, 25);
});

test('CollisionResponse.resolveCircleToCircle transfers momentum proportionally to mass', () => {
  const striker = { x: 100, y: 100, vx: 300, vy: 0, radius: 20, mass: 2, restitution: 1 };
  const target = { x: 135, y: 100, vx: 0, vy: 0, radius: 20, mass: 1, restitution: 1 };

  const initialMomentum = striker.mass * striker.vx + target.mass * target.vx;
  const contact = CollisionDetector.circleToCircle(striker, target);
  const speed = CollisionResponse.resolveCircleToCircle(striker, target, contact, 1);

  assert.equal(speed, 300);
  assert.ok(target.vx > 0, 'Target should accelerate in impact direction');
  assert.ok(striker.vx < 300, 'Striker should slow down after transfer');

  const finalMomentum = striker.mass * striker.vx + target.mass * target.vx;
  assert.ok(Math.abs(finalMomentum - initialMomentum) < 1e-6);
  assert.ok(Math.hypot(target.x - striker.x, target.y - striker.y) >= 39.5);
});

test('MovementSystem applies acceleration, friction deceleration, and velocity limits', () => {
  const player = new Player({ x: 200, y: 200 });
  MovementSystem.updatePlayer(player, { x: 1, y: 0 }, 0.1);
  assert.ok(player.vx > 0);

  // Drive past maxSpeed to verify clamp
  for (let i = 0; i < 60; i += 1) {
    MovementSystem.updatePlayer(player, { x: 1, y: 0 }, 0.05);
  }
  assert.ok(Math.hypot(player.vx, player.vy) <= player.maxSpeed + 1e-6);

  const peakVx = player.vx;
  MovementSystem.updatePlayer(player, { x: 0, y: 0 }, 0.2);
  assert.ok(player.vx < peakVx, 'Velocity must decay under deceleration and friction');
});

test('BoundarySystem keeps bodies inside arena bounds and bounces velocity', () => {
  const bounds = { x: 24, y: 24, width: 912, height: 552 };
  const ball = { x: 30, y: 300, vx: -200, vy: 0, radius: 20 };

  const res = BoundarySystem.constrainCircle(ball, bounds, 0.8);
  assert.equal(res.hit, true);
  assert.equal(ball.x, bounds.x + ball.radius);
  assert.ok(ball.vx > 0);
});

test('PhysicsEngine prevents target tunneling through obstacles and separates overlapping targets', () => {
  const engine = new PhysicsEngine(4);
  const bounds = { x: 24, y: 24, width: 912, height: 552 };
  const player = new Player({ x: 100, y: 300 });
  const t1 = new Target({ id: 1, x: 260, y: 300, assignedZoneId: 1 });
  const t2 = new Target({ id: 2, x: 270, y: 300, assignedZoneId: 2 }); // Initially overlapping t1
  t1.vx = 500;

  const obsManager = new ObstacleManager([
    { id: 'wall', kind: 'static', x: 320, y: 200, width: 24, height: 200 }
  ]);

  for (let i = 0; i < 20; i += 1) {
    engine.step({
      player,
      targets: [t1, t2],
      obstacles: obsManager.getObstacles(),
      bounds,
      inputVector: { x: 0, y: 0 },
      dt: 0.016
    });
  }

  assert.ok(t1.x + t1.radius <= 320.5, 'Target must not pass through static obstacle');
  assert.ok(Math.hypot(t2.x - t1.x, t2.y - t1.y) >= t1.radius + t2.radius - 0.5, 'Targets must separate');
});

test('Moving obstacles impart velocity onto collided targets', () => {
  const engine = new PhysicsEngine(4);
  const bounds = { x: 24, y: 24, width: 912, height: 552 };
  const player = new Player({ x: 100, y: 100 });
  const target = new Target({ id: 1, x: 400, y: 310, assignedZoneId: 1 });
  const obsManager = new ObstacleManager([
    { id: 'mover', kind: 'moving', x: 350, y: 220, width: 30, height: 120, rangeX: 120, speed: 3.0 }
  ]);

  for (let i = 0; i < 30; i += 1) {
    engine.step({
      player,
      targets: [target],
      obstacles: obsManager.getObstacles(),
      bounds,
      inputVector: { x: 0, y: 0 },
      dt: 0.016,
      onObstacleStep: (subDt) => obsManager.update(subDt)
    });
  }

  assert.ok(target.x > 400 || target.vx > 0, 'Moving obstacle should push target rightward');
});
