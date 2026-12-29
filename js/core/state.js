import { GAME_STATUS } from './config.js';

/**
 * Creates a fresh application state object.
 * @returns {{
 *   status: string,
 *   entities: Array<import('../entities/entity.js').Entity>,
 *   collisionCount: number,
 *   fps: number,
 * }}
 */
export function createInitialState() {
  return {
    status: GAME_STATUS.READY,
    entities: [],
    collisionCount: 0,
    fps: 0,
  };
}
