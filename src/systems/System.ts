import { GameEntity } from '../entities/GameEntity';

/**
 * Base System interface for the ECS architecture
 */
export interface System {
  update(entities: GameEntity[], deltaTime: number): void;
}

/**
 * Base System class implementation
 */
export abstract class BaseSystem implements System {
  /**
   * Filter entities that this system should process
   */
  protected abstract filterEntities(entities: GameEntity[]): GameEntity[];

  /**
   * Process entities that match this system's requirements
   */
  protected abstract processEntities(entities: GameEntity[], deltaTime: number): void;

  /**
   * Main update method called by the game engine
   */
  update(entities: GameEntity[], deltaTime: number): void {
    const relevantEntities = this.filterEntities(entities);
    this.processEntities(relevantEntities, deltaTime);
  }
}