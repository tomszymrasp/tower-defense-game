import { describe, it, expect, beforeEach } from 'vitest';
import { EntityManager } from '../entities/EntityManager';
import { BaseGameEntity } from '../entities/GameEntity';
import { Vector2D } from '../utils/Vector2D';
import { ComponentType, BaseComponent } from '../components/Component';

// Mock component for testing
class MockComponent extends BaseComponent {
  type = ComponentType.HEALTH;
  value: number;

  constructor(value: number = 100) {
    super();
    this.value = value;
  }

  update(deltaTime: number): void {
    // Mock update logic
    this.value -= deltaTime * 0.1;
  }
}

describe('EntityManager', () => {
  let entityManager: EntityManager;
  let testPosition: Vector2D;

  beforeEach(() => {
    entityManager = new EntityManager();
    testPosition = { x: 10, y: 20 };
  });

  describe('Entity Creation', () => {
    it('should create entity with auto-generated ID', () => {
      const entity = entityManager.createEntity(testPosition);
      
      expect(entity).toBeDefined();
      expect(entity.id).toMatch(/^entity_\d+$/);
      expect(entity.position).toEqual(testPosition);
      expect(entity.components).toEqual([]);
    });

    it('should create entity with custom ID', () => {
      const customId = 'test-entity-123';
      const entity = entityManager.createEntity(testPosition, customId);
      
      expect(entity.id).toBe(customId);
      expect(entity.position).toEqual(testPosition);
    });

    it('should throw error when creating entity with duplicate ID', () => {
      const customId = 'duplicate-id';
      entityManager.createEntity(testPosition, customId);
      
      expect(() => {
        entityManager.createEntity(testPosition, customId);
      }).toThrow(`Entity with id '${customId}' already exists`);
    });

    it('should increment entity count when creating entities', () => {
      expect(entityManager.getEntityCount()).toBe(0);
      
      entityManager.createEntity(testPosition);
      expect(entityManager.getEntityCount()).toBe(1);
      
      entityManager.createEntity(testPosition);
      expect(entityManager.getEntityCount()).toBe(2);
    });
  });

  describe('Entity Retrieval', () => {
    it('should retrieve entity by ID', () => {
      const entity = entityManager.createEntity(testPosition);
      const retrieved = entityManager.getEntity(entity.id);
      
      expect(retrieved).toBe(entity);
    });

    it('should return undefined for non-existent entity', () => {
      const retrieved = entityManager.getEntity('non-existent');
      
      expect(retrieved).toBeUndefined();
    });

    it('should get all entities', () => {
      const entity1 = entityManager.createEntity(testPosition);
      const entity2 = entityManager.createEntity({ x: 30, y: 40 });
      
      const allEntities = entityManager.getAllEntities();
      
      expect(allEntities).toHaveLength(2);
      expect(allEntities).toContain(entity1);
      expect(allEntities).toContain(entity2);
    });

    it('should check if entity exists', () => {
      const entity = entityManager.createEntity(testPosition);
      
      expect(entityManager.hasEntity(entity.id)).toBe(true);
      expect(entityManager.hasEntity('non-existent')).toBe(false);
    });
  });

  describe('Entity Destruction', () => {
    it('should destroy entity by ID', () => {
      const entity = entityManager.createEntity(testPosition);
      const component = new MockComponent();
      entity.addComponent(component);
      
      const destroyed = entityManager.destroyEntity(entity.id);
      
      expect(destroyed).toBe(true);
      expect(entityManager.hasEntity(entity.id)).toBe(false);
      expect(entityManager.getEntityCount()).toBe(0);
      expect(entity.components).toHaveLength(0);
    });

    it('should destroy entity by reference', () => {
      const entity = entityManager.createEntity(testPosition);
      
      const destroyed = entityManager.destroyEntityByReference(entity);
      
      expect(destroyed).toBe(true);
      expect(entityManager.hasEntity(entity.id)).toBe(false);
    });

    it('should return false when destroying non-existent entity', () => {
      const destroyed = entityManager.destroyEntity('non-existent');
      
      expect(destroyed).toBe(false);
    });
  });

  describe('Component Management', () => {
    it('should add component to entity', () => {
      const entity = entityManager.createEntity(testPosition);
      const component = new MockComponent();
      
      const added = entityManager.addComponentToEntity(entity.id, component);
      
      expect(added).toBe(true);
      expect(entity.hasComponent(ComponentType.HEALTH)).toBe(true);
      expect(entity.getComponent(ComponentType.HEALTH)).toBe(component);
    });

    it('should return false when adding component to non-existent entity', () => {
      const component = new MockComponent();
      
      const added = entityManager.addComponentToEntity('non-existent', component);
      
      expect(added).toBe(false);
    });

    it('should remove component from entity', () => {
      const entity = entityManager.createEntity(testPosition);
      const component = new MockComponent();
      entity.addComponent(component);
      
      const removed = entityManager.removeComponentFromEntity(entity.id, ComponentType.HEALTH);
      
      expect(removed).toBe(true);
      expect(entity.hasComponent(ComponentType.HEALTH)).toBe(false);
    });

    it('should return false when removing component from non-existent entity', () => {
      const removed = entityManager.removeComponentFromEntity('non-existent', ComponentType.HEALTH);
      
      expect(removed).toBe(false);
    });
  });

  describe('Entity Filtering', () => {
    it('should get entities with specific components', () => {
      const entity1 = entityManager.createEntity(testPosition);
      const entity2 = entityManager.createEntity({ x: 30, y: 40 });
      const entity3 = entityManager.createEntity({ x: 50, y: 60 });
      
      entity1.addComponent(new MockComponent());
      entity2.addComponent(new MockComponent());
      // entity3 has no components
      
      const entitiesWithHealth = entityManager.getEntitiesWithComponents([ComponentType.HEALTH]);
      
      expect(entitiesWithHealth).toHaveLength(2);
      expect(entitiesWithHealth).toContain(entity1);
      expect(entitiesWithHealth).toContain(entity2);
      expect(entitiesWithHealth).not.toContain(entity3);
    });

    it('should get entities by single component type', () => {
      const entity1 = entityManager.createEntity(testPosition);
      const entity2 = entityManager.createEntity({ x: 30, y: 40 });
      
      entity1.addComponent(new MockComponent());
      // entity2 has no health component
      
      const entitiesWithHealth = entityManager.getEntitiesByComponent(ComponentType.HEALTH);
      
      expect(entitiesWithHealth).toHaveLength(1);
      expect(entitiesWithHealth).toContain(entity1);
      expect(entitiesWithHealth).not.toContain(entity2);
    });

    it('should return empty array when no entities match component filter', () => {
      entityManager.createEntity(testPosition);
      
      const entitiesWithHealth = entityManager.getEntitiesByComponent(ComponentType.HEALTH);
      
      expect(entitiesWithHealth).toHaveLength(0);
    });
  });

  describe('Entity Updates', () => {
    it('should update all entities', () => {
      const entity1 = entityManager.createEntity(testPosition);
      const entity2 = entityManager.createEntity({ x: 30, y: 40 });
      
      const component1 = new MockComponent(100);
      const component2 = new MockComponent(200);
      
      entity1.addComponent(component1);
      entity2.addComponent(component2);
      
      const deltaTime = 16.67; // ~60fps
      entityManager.updateAllEntities(deltaTime);
      
      expect(component1.value).toBeLessThan(100);
      expect(component2.value).toBeLessThan(200);
    });
  });

  describe('Cleanup', () => {
    it('should clear all entities', () => {
      entityManager.createEntity(testPosition);
      entityManager.createEntity({ x: 30, y: 40 });
      
      expect(entityManager.getEntityCount()).toBe(2);
      
      entityManager.clear();
      
      expect(entityManager.getEntityCount()).toBe(0);
      expect(entityManager.getAllEntities()).toHaveLength(0);
    });

    it('should reset entity ID counter after clear', () => {
      entityManager.createEntity(testPosition);
      entityManager.createEntity(testPosition);
      
      entityManager.clear();
      
      const newEntity = entityManager.createEntity(testPosition);
      expect(newEntity.id).toBe('entity_1');
    });
  });
});