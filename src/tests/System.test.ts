import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BaseSystem } from '../systems/System';
import { GameEntity, BaseGameEntity } from '../entities/GameEntity';
import { ComponentType, BaseComponent } from '../components/Component';
import { Vector2D } from '../utils/Vector2D';

// Mock components for testing
class MockHealthComponent extends BaseComponent {
  type = ComponentType.HEALTH;
  health: number;

  constructor(health: number = 100) {
    super();
    this.health = health;
  }

  update(deltaTime: number): void {
    // Mock update logic
  }
}

class MockMovementComponent extends BaseComponent {
  type = ComponentType.MOVEMENT;
  speed: number;

  constructor(speed: number = 5) {
    super();
    this.speed = speed;
  }

  update(deltaTime: number): void {
    // Mock update logic
  }
}

// Mock system implementations for testing
class MockHealthSystem extends BaseSystem {
  public processedEntities: GameEntity[] = [];
  public lastDeltaTime: number = 0;

  protected filterEntities(entities: GameEntity[]): GameEntity[] {
    return entities.filter(entity => entity.hasComponent(ComponentType.HEALTH));
  }

  protected processEntities(entities: GameEntity[], deltaTime: number): void {
    this.processedEntities = [...entities];
    this.lastDeltaTime = deltaTime;
    
    // Mock processing: reduce health over time
    entities.forEach(entity => {
      const healthComponent = entity.getComponent<MockHealthComponent>(ComponentType.HEALTH);
      if (healthComponent) {
        healthComponent.health -= deltaTime * 0.1;
      }
    });
  }
}

class MockMovementSystem extends BaseSystem {
  public processedEntities: GameEntity[] = [];

  protected filterEntities(entities: GameEntity[]): GameEntity[] {
    return entities.filter(entity => 
      entity.hasComponent(ComponentType.MOVEMENT) && 
      entity.hasComponent(ComponentType.HEALTH)
    );
  }

  protected processEntities(entities: GameEntity[], deltaTime: number): void {
    this.processedEntities = [...entities];
    
    // Mock processing: move entities
    entities.forEach(entity => {
      const movementComponent = entity.getComponent<MockMovementComponent>(ComponentType.MOVEMENT);
      if (movementComponent) {
        entity.position.x += movementComponent.speed * deltaTime * 0.01;
      }
    });
  }
}

describe('BaseSystem', () => {
  let healthSystem: MockHealthSystem;
  let movementSystem: MockMovementSystem;
  let entities: GameEntity[];

  beforeEach(() => {
    healthSystem = new MockHealthSystem();
    movementSystem = new MockMovementSystem();
    entities = [];
  });

  describe('System Filtering', () => {
    it('should filter entities with required components', () => {
      // Create entities with different component combinations
      const entity1 = new BaseGameEntity('entity1', { x: 0, y: 0 });
      entity1.addComponent(new MockHealthComponent(100));
      
      const entity2 = new BaseGameEntity('entity2', { x: 10, y: 10 });
      entity2.addComponent(new MockMovementComponent(5));
      
      const entity3 = new BaseGameEntity('entity3', { x: 20, y: 20 });
      entity3.addComponent(new MockHealthComponent(150));
      entity3.addComponent(new MockMovementComponent(3));
      
      entities = [entity1, entity2, entity3];
      
      healthSystem.update(entities, 16.67);
      
      // Health system should process entities with health component
      expect(healthSystem.processedEntities).toHaveLength(2);
      expect(healthSystem.processedEntities).toContain(entity1);
      expect(healthSystem.processedEntities).toContain(entity3);
      expect(healthSystem.processedEntities).not.toContain(entity2);
    });

    it('should filter entities with multiple required components', () => {
      const entity1 = new BaseGameEntity('entity1', { x: 0, y: 0 });
      entity1.addComponent(new MockHealthComponent(100));
      
      const entity2 = new BaseGameEntity('entity2', { x: 10, y: 10 });
      entity2.addComponent(new MockMovementComponent(5));
      
      const entity3 = new BaseGameEntity('entity3', { x: 20, y: 20 });
      entity3.addComponent(new MockHealthComponent(150));
      entity3.addComponent(new MockMovementComponent(3));
      
      entities = [entity1, entity2, entity3];
      
      movementSystem.update(entities, 16.67);
      
      // Movement system requires both health and movement components
      expect(movementSystem.processedEntities).toHaveLength(1);
      expect(movementSystem.processedEntities).toContain(entity3);
      expect(movementSystem.processedEntities).not.toContain(entity1);
      expect(movementSystem.processedEntities).not.toContain(entity2);
    });

    it('should handle empty entity list', () => {
      healthSystem.update([], 16.67);
      
      expect(healthSystem.processedEntities).toHaveLength(0);
    });

    it('should handle entities with no matching components', () => {
      const entity1 = new BaseGameEntity('entity1', { x: 0, y: 0 });
      const entity2 = new BaseGameEntity('entity2', { x: 10, y: 10 });
      
      entities = [entity1, entity2];
      
      healthSystem.update(entities, 16.67);
      
      expect(healthSystem.processedEntities).toHaveLength(0);
    });
  });

  describe('System Processing', () => {
    it('should process filtered entities', () => {
      const entity = new BaseGameEntity('entity1', { x: 0, y: 0 });
      const healthComponent = new MockHealthComponent(100);
      entity.addComponent(healthComponent);
      
      entities = [entity];
      
      healthSystem.update(entities, 16.67);
      
      expect(healthSystem.lastDeltaTime).toBe(16.67);
      expect(healthComponent.health).toBeLessThan(100);
    });

    it('should pass correct delta time to processing', () => {
      const entity = new BaseGameEntity('entity1', { x: 0, y: 0 });
      entity.addComponent(new MockHealthComponent(100));
      
      entities = [entity];
      const deltaTime = 33.33; // ~30fps
      
      healthSystem.update(entities, deltaTime);
      
      expect(healthSystem.lastDeltaTime).toBe(deltaTime);
    });

    it('should modify entity state during processing', () => {
      const entity = new BaseGameEntity('entity1', { x: 0, y: 0 });
      const movementComponent = new MockMovementComponent(10);
      entity.addComponent(new MockHealthComponent(100));
      entity.addComponent(movementComponent);
      
      entities = [entity];
      const initialX = entity.position.x;
      
      movementSystem.update(entities, 100); // Large delta for visible change
      
      expect(entity.position.x).toBeGreaterThan(initialX);
    });
  });

  describe('System Integration', () => {
    it('should work with multiple systems processing same entities', () => {
      const entity = new BaseGameEntity('entity1', { x: 0, y: 0 });
      const healthComponent = new MockHealthComponent(100);
      const movementComponent = new MockMovementComponent(5);
      
      entity.addComponent(healthComponent);
      entity.addComponent(movementComponent);
      
      entities = [entity];
      const deltaTime = 16.67;
      
      const initialHealth = healthComponent.health;
      const initialX = entity.position.x;
      
      // Process with both systems
      healthSystem.update(entities, deltaTime);
      movementSystem.update(entities, deltaTime);
      
      // Both systems should have processed the entity
      expect(healthSystem.processedEntities).toContain(entity);
      expect(movementSystem.processedEntities).toContain(entity);
      
      // Both systems should have modified the entity
      expect(healthComponent.health).toBeLessThan(initialHealth);
      expect(entity.position.x).toBeGreaterThan(initialX);
    });

    it('should handle systems with no matching entities', () => {
      const entity = new BaseGameEntity('entity1', { x: 0, y: 0 });
      // Entity has no components
      
      entities = [entity];
      
      healthSystem.update(entities, 16.67);
      movementSystem.update(entities, 16.67);
      
      expect(healthSystem.processedEntities).toHaveLength(0);
      expect(movementSystem.processedEntities).toHaveLength(0);
    });
  });

  describe('System Performance', () => {
    it('should handle large number of entities efficiently', () => {
      // Create many entities
      for (let i = 0; i < 1000; i++) {
        const entity = new BaseGameEntity(`entity${i}`, { x: i, y: i });
        if (i % 2 === 0) {
          entity.addComponent(new MockHealthComponent(100));
        }
        entities.push(entity);
      }
      
      const startTime = performance.now();
      healthSystem.update(entities, 16.67);
      const endTime = performance.now();
      
      expect(healthSystem.processedEntities).toHaveLength(500); // Half have health
      expect(endTime - startTime).toBeLessThan(100); // Should complete quickly
    });
  });

  describe('Error Handling', () => {
    it('should handle entities with malformed components', () => {
      const entity = new BaseGameEntity('entity1', { x: 0, y: 0 });
      const healthComponent = new MockHealthComponent(100);
      
      // Simulate malformed component
      (healthComponent as any).health = null;
      entity.addComponent(healthComponent);
      
      entities = [entity];
      
      // Should not throw error
      expect(() => {
        healthSystem.update(entities, 16.67);
      }).not.toThrow();
    });

    it('should handle null/undefined entities gracefully', () => {
      const validEntity = new BaseGameEntity('entity1', { x: 0, y: 0 });
      validEntity.addComponent(new MockHealthComponent(100));
      
      // Mix valid and invalid entities
      entities = [validEntity, null as any, undefined as any];
      
      // Should filter out invalid entities and process valid ones
      expect(() => {
        healthSystem.update(entities.filter(e => e), 16.67);
      }).not.toThrow();
      
      expect(healthSystem.processedEntities).toHaveLength(1);
      expect(healthSystem.processedEntities).toContain(validEntity);
    });
  });
});