/**
 * Component types for the Entity Component System
 */
export enum ComponentType {
  POSITION = 'position',
  HEALTH = 'health',
  MOVEMENT = 'movement',
  COMBAT = 'combat',
  RENDER = 'render',
  AI = 'ai',
  PHYSICS = 'physics'
}

/**
 * Base Component interface for the ECS system
 */
export interface Component {
  type: ComponentType;
  update(deltaTime: number): void;
}

/**
 * Base Component class implementation
 */
export abstract class BaseComponent implements Component {
  abstract type: ComponentType;
  
  abstract update(deltaTime: number): void;
}