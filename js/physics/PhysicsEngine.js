import { MovementSystem } from './MovementSystem.js';
import { CollisionDetector } from './CollisionDetector.js';
import { CollisionResponse } from './CollisionResponse.js';
import { BoundarySystem } from './BoundarySystem.js';

/**
 * Unified 2D physics engine using fixed sub-stepping for stable collision resolution.
 */
export class PhysicsEngine {
  constructor(substeps = 4) {
    this.substeps = substeps;
  }

  /**
   * Advances physics simulation by dt seconds.
   * @param {object} params
   * @param {object} params.player
   * @param {Array<object>} params.targets
   * @param {Array<object>} params.obstacles
   * @param {{ x: number, y: number, width: number, height: number }} params.bounds
   * @param {{ x: number, y: number }} params.inputVector
   * @param {number} params.dt
   * @param {Function} [params.onObstacleStep]
   * @returns {Array<{ type: string, x: number, y: number, speed: number }>} Collision events
   */
  step({ player, targets, obstacles, bounds, inputVector, dt, onObstacleStep }) {
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    if (safeDt <= 0) return [];

    const subDt = safeDt / this.substeps;
    const events = [];

    for (let s = 0; s < this.substeps; s += 1) {
      if (onObstacleStep) {
        onObstacleStep(subDt);
      }

      // 1. Integrate player and active targets
      MovementSystem.updatePlayer(player, inputVector, subDt);

      const activeTargets = targets.filter((t) => !t.completed);
      for (const target of activeTargets) {
        MovementSystem.updateBody(target, subDt);
      }

      // 2. Iterative constraint & collision resolution (2 passes per substep)
      for (let iter = 0; iter < 2; iter += 1) {
        // Player vs Targets
        for (const target of activeTargets) {
          const contact = CollisionDetector.circleToCircle(player, target);
          if (contact) {
            const speed = CollisionResponse.resolveCircleToCircle(player, target, contact);
            MovementSystem.clampVelocity(player);
            MovementSystem.clampVelocity(target);
            if (speed > 28) {
              events.push({
                type: 'player-target',
                x: contact.contactX,
                y: contact.contactY,
                speed,
                targetId: target.id
              });
            }
          }
        }

        // Target vs Target separation & momentum transfer
        for (let i = 0; i < activeTargets.length; i += 1) {
          for (let j = i + 1; j < activeTargets.length; j += 1) {
            const tA = activeTargets[i];
            const tB = activeTargets[j];
            const contact = CollisionDetector.circleToCircle(tA, tB);
            if (contact) {
              const speed = CollisionResponse.resolveCircleToCircle(tA, tB, contact);
              MovementSystem.clampVelocity(tA);
              MovementSystem.clampVelocity(tB);
              if (speed > 25) {
                events.push({
                  type: 'target-target',
                  x: contact.contactX,
                  y: contact.contactY,
                  speed
                });
              }
            }
          }
        }

        // Player & Targets vs Obstacles
        for (const obs of obstacles) {
          const pContact = CollisionDetector.circleToRect(player, obs);
          if (pContact) {
            const speed = CollisionResponse.resolveCircleToRect(player, obs, pContact);
            MovementSystem.clampVelocity(player);
            if (speed > 35) {
              events.push({
                type: 'obstacle',
                x: pContact.contactX,
                y: pContact.contactY,
                speed
              });
            }
          }

          for (const target of activeTargets) {
            const tContact = CollisionDetector.circleToRect(target, obs);
            if (tContact) {
              const speed = CollisionResponse.resolveCircleToRect(target, obs, tContact);
              MovementSystem.clampVelocity(target);
              if (speed > 30) {
                events.push({
                  type: 'obstacle',
                  x: tContact.contactX,
                  y: tContact.contactY,
                  speed
                });
              }
            }
          }
        }

        // Arena Boundary Constraints
        const playerWall = BoundarySystem.constrainCircle(player, bounds);
        if (playerWall.hit && playerWall.impactSpeed > 45) {
          events.push({
            type: 'wall',
            x: playerWall.contactX,
            y: playerWall.contactY,
            speed: playerWall.impactSpeed
          });
        }

        for (const target of activeTargets) {
          const targetWall = BoundarySystem.constrainCircle(target, bounds);
          if (targetWall.hit && targetWall.impactSpeed > 35) {
            events.push({
              type: 'wall',
              x: targetWall.contactX,
              y: targetWall.contactY,
              speed: targetWall.impactSpeed
            });
          }
        }
      }
    }

    return events;
  }
}
