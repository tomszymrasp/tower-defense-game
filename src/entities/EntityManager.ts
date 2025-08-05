import { GameEntity, BaseGameEntity } from './GameEntity';
import { Component } from '../components/Component';
import { Vector2D } from '../utils/Vector2D';

/**
 * EntityManager handles the lifecycle of all game entities
 * Provides methods for creating, updating, and destroying entities
 */
export class EntityManager {
  private entities: Map<string, GameEntity> = new Map();
  private nextEntityId: number = 1;

  /**
   * Create a new entity with a unique ID
   */
  createEntity(position: Vector2D, customId?: string): GameEntity {
    const id = customId || `entity_${this.nextEntityId++}`;
    
    if (this.entities.has(id)) {
      throw new Error(`Entity with id '${id}' already exists`);
    }

    const entity = new BaseGameEntity(id, position);
    this.entities.set(id, entity);
    
    return entity;
  }

  /**
   * Get an entity by its ID
   */
  getEntity(id: string): GameEntity | undefined {
    return this.entities.get(id);
  }

  /**
   * Get all entities
   */
  getAllEntities(): GameEntity[] {
    return Array.from(this.entities.values());
  }

  /**
   * Get entities that have specific components
   */
  getEntitiesWithComponents(componentTypes: string[]): GameEntity[] {
    return this.getAllEntities().filter(entity => 
      componentTypes.every(type => entity.hasComponent(type))
    );
  }

  /**
   * Get entities by component type
   */
  getEntitiesByComponent(componentType: string): GameEntity[] {
    return this.getAllEntities().filter(entity => 
      entity.hasComponent(componentType)
    );
  }

  /**
   * Destroy an entity by ID
   */
  destroyEntity(id: string): boolean {
    const entity = this.entities.get(id);
    if (!entity) {
      return false;
    }

    // Clean up components
    entity.components.length = 0;
    
    // Remove from entities map
    return this.entities.delete(id);
  }

  /**
   * Destroy an entity by reference
   */
  destroyEntityByReference(entity: GameEntity): boolean {
    return this.destroyEntity(entity.id);
  }

  /**
   * Update all entities
   */
  updateAllEntities(deltaTime: number): void {
    for (const entity of this.entities.values()) {
      entity.update(deltaTime);
    }
  }

  /**
   * Add a component to an entity
   */
  addComponentToEntity(entityId: string, component: Component): boolean {
    const entity = this.entities.get(entityId);
    if (!entity) {
      return false;
    }

    entity.addComponent(component);
    return true;
  }

  /**
   * Remove a component from an entity
   */
  removeComponentFromEntity(entityId: string, componentType: string): boolean {
    const entity = this.entities.get(entityId);
    if (!entity) {
      return false;
    }

    entity.removeComponent(componentType);
    return true;
  }

  /**
   * Get the total number of entities
   */
  getEntityCount(): number {
    return this.entities.size;
  }

  /**
   * Clear all entities
   */
  clear(): void {
    // Clean up all entities
    for (const entity of this.entities.values()) {
      entity.components.length = 0;
    }
    
    this.entities.clear();
    this.nextEntityId = 1;
  }

  /**
   * Check if an entity exists
   */
  hasEntity(id: string): boolean {
    return this.entities.has(id);
  }

  /**
   * Create an enemy entity (for GameController integration)
   */
  public createEnemy(enemy: any): any {
    // Store the actual enemy object instead of creating a basic entity
    if (enemy && enemy.id) {
      this.entities.set(enemy.id, enemy);
      return enemy;
    }
    
    // Fallback to basic entity if enemy data is invalid
    const basicEntity = this.createEntity(enemy?.position || { x: 0, y: 0 });
    return basicEntity;
  }

  /**
   * Clear all entities (for GameController integration)
   */
  public clearAllEntities(): void {
    this.clear();
  }

  /**
   * Update entities (for GameController integration)
   */
  public update(deltaTime: number): void {
    this.updateAllEntities(deltaTime);
  }

  /**
   * Render entities (for GameController integration)
   */
  public render(renderer: any): void {
    // This is a placeholder implementation
    // In a real implementation, this would render all entities
    for (const entity of this.entities.values()) {
      // Render entity if it has a render method
      if (typeof (entity as any).render === 'function') {
        (entity as any).render(renderer);
      }
    }
  }
}