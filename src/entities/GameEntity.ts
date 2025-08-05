import { Vector2D } from '../utils/Vector2D';
import { Component } from '../components/Component';

/**
 * Core GameEntity interface for all game objects
 */
export interface GameEntity {
  id: string;
  position: Vector2D;
  components: Component[];
  addComponent(component: Component): void;
  removeComponent(componentType: string): void;
  getComponent<T extends Component>(componentType: string): T | undefined;
  hasComponent(componentType: string): boolean;
  update(deltaTime: number): void;
}

/**
 * Base GameEntity class implementation
 */
export class BaseGameEntity implements GameEntity {
  public id: string;
  public position: Vector2D;
  public components: Component[];

  constructor(id: string, position: Vector2D) {
    this.id = id;
    this.position = position;
    this.components = [];
  }

  /**
   * Add a component to this entity
   */
  addComponent(component: Component): void {
    this.components.push(component);
  }

  /**
   * Remove a component from this entity
   */
  removeComponent(componentType: string): void {
    this.components = this.components.filter(c => c.type !== componentType);
  }

  /**
   * Get a component by type
   */
  getComponent<T extends Component>(componentType: string): T | undefined {
    return this.components.find(c => c.type === componentType) as T;
  }

  /**
   * Check if entity has a specific component
   */
  hasComponent(componentType: string): boolean {
    return this.components.some(c => c.type === componentType);
  }

  /**
   * Update all components
   */
  update(deltaTime: number): void {
    this.components.forEach(component => component.update(deltaTime));
  }
}