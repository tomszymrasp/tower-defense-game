import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentRegistry } from '../components/ComponentRegistry';
import { ComponentType, BaseComponent } from '../components/Component';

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

describe('ComponentRegistry', () => {
  let registry: ComponentRegistry;

  beforeEach(() => {
    // Get fresh instance and clear it
    registry = ComponentRegistry.getInstance();
    registry.clear();
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = ComponentRegistry.getInstance();
      const instance2 = ComponentRegistry.getInstance();
      
      expect(instance1).toBe(instance2);
    });
  });

  describe('Component Registration', () => {
    it('should register component factory', () => {
      const factory = (health: number) => new MockHealthComponent(health);
      
      registry.registerComponent(ComponentType.HEALTH, factory);
      
      expect(registry.isRegistered(ComponentType.HEALTH)).toBe(true);
      expect(registry.getRegisteredTypes()).toContain(ComponentType.HEALTH);
    });

    it('should throw error when registering duplicate component type', () => {
      const factory = (health: number) => new MockHealthComponent(health);
      
      registry.registerComponent(ComponentType.HEALTH, factory);
      
      expect(() => {
        registry.registerComponent(ComponentType.HEALTH, factory);
      }).toThrow(`Component type '${ComponentType.HEALTH}' is already registered`);
    });

    it('should register multiple component types', () => {
      const healthFactory = (health: number) => new MockHealthComponent(health);
      const movementFactory = (speed: number) => new MockMovementComponent(speed);
      
      registry.registerComponent(ComponentType.HEALTH, healthFactory);
      registry.registerComponent(ComponentType.MOVEMENT, movementFactory);
      
      expect(registry.isRegistered(ComponentType.HEALTH)).toBe(true);
      expect(registry.isRegistered(ComponentType.MOVEMENT)).toBe(true);
      expect(registry.getRegisteredTypes()).toHaveLength(2);
    });
  });

  describe('Component Creation', () => {
    it('should create component with factory', () => {
      const factory = (health: number) => new MockHealthComponent(health);
      registry.registerComponent(ComponentType.HEALTH, factory);
      
      const component = registry.createComponent<MockHealthComponent>(ComponentType.HEALTH, 150);
      
      expect(component).toBeInstanceOf(MockHealthComponent);
      expect(component.health).toBe(150);
      expect(component.type).toBe(ComponentType.HEALTH);
    });

    it('should create component with default parameters', () => {
      const factory = () => new MockHealthComponent();
      registry.registerComponent(ComponentType.HEALTH, factory);
      
      const component = registry.createComponent<MockHealthComponent>(ComponentType.HEALTH);
      
      expect(component).toBeInstanceOf(MockHealthComponent);
      expect(component.health).toBe(100); // default value
    });

    it('should throw error when creating unregistered component', () => {
      expect(() => {
        registry.createComponent(ComponentType.HEALTH);
      }).toThrow(`Component type '${ComponentType.HEALTH}' is not registered`);
    });

    it('should increment component count when creating components', () => {
      const factory = (health: number) => new MockHealthComponent(health);
      registry.registerComponent(ComponentType.HEALTH, factory);
      
      expect(registry.getComponentCount(ComponentType.HEALTH)).toBe(0);
      
      registry.createComponent(ComponentType.HEALTH, 100);
      expect(registry.getComponentCount(ComponentType.HEALTH)).toBe(1);
      
      registry.createComponent(ComponentType.HEALTH, 200);
      expect(registry.getComponentCount(ComponentType.HEALTH)).toBe(2);
    });
  });

  describe('Component Tracking', () => {
    it('should track total component count', () => {
      const healthFactory = (health: number) => new MockHealthComponent(health);
      const movementFactory = (speed: number) => new MockMovementComponent(speed);
      
      registry.registerComponent(ComponentType.HEALTH, healthFactory);
      registry.registerComponent(ComponentType.MOVEMENT, movementFactory);
      
      expect(registry.getTotalComponentCount()).toBe(0);
      
      registry.createComponent(ComponentType.HEALTH, 100);
      registry.createComponent(ComponentType.MOVEMENT, 5);
      registry.createComponent(ComponentType.HEALTH, 200);
      
      expect(registry.getTotalComponentCount()).toBe(3);
      expect(registry.getComponentCount(ComponentType.HEALTH)).toBe(2);
      expect(registry.getComponentCount(ComponentType.MOVEMENT)).toBe(1);
    });

    it('should return zero count for unregistered component', () => {
      expect(registry.getComponentCount(ComponentType.HEALTH)).toBe(0);
    });
  });

  describe('Component Unregistration', () => {
    it('should unregister component type', () => {
      const factory = (health: number) => new MockHealthComponent(health);
      registry.registerComponent(ComponentType.HEALTH, factory);
      
      expect(registry.isRegistered(ComponentType.HEALTH)).toBe(true);
      
      const unregistered = registry.unregisterComponent(ComponentType.HEALTH);
      
      expect(unregistered).toBe(true);
      expect(registry.isRegistered(ComponentType.HEALTH)).toBe(false);
      expect(registry.getRegisteredTypes()).not.toContain(ComponentType.HEALTH);
    });

    it('should return false when unregistering non-existent component', () => {
      const unregistered = registry.unregisterComponent(ComponentType.HEALTH);
      
      expect(unregistered).toBe(false);
    });

    it('should clear component count when unregistering', () => {
      const factory = (health: number) => new MockHealthComponent(health);
      registry.registerComponent(ComponentType.HEALTH, factory);
      registry.createComponent(ComponentType.HEALTH, 100);
      
      expect(registry.getComponentCount(ComponentType.HEALTH)).toBe(1);
      
      registry.unregisterComponent(ComponentType.HEALTH);
      
      expect(registry.getComponentCount(ComponentType.HEALTH)).toBe(0);
    });
  });

  describe('Registry Management', () => {
    it('should clear all registered components', () => {
      const healthFactory = (health: number) => new MockHealthComponent(health);
      const movementFactory = (speed: number) => new MockMovementComponent(speed);
      
      registry.registerComponent(ComponentType.HEALTH, healthFactory);
      registry.registerComponent(ComponentType.MOVEMENT, movementFactory);
      registry.createComponent(ComponentType.HEALTH, 100);
      registry.createComponent(ComponentType.MOVEMENT, 5);
      
      expect(registry.getRegisteredTypes()).toHaveLength(2);
      expect(registry.getTotalComponentCount()).toBe(2);
      
      registry.clear();
      
      expect(registry.getRegisteredTypes()).toHaveLength(0);
      expect(registry.getTotalComponentCount()).toBe(0);
      expect(registry.isRegistered(ComponentType.HEALTH)).toBe(false);
      expect(registry.isRegistered(ComponentType.MOVEMENT)).toBe(false);
    });

    it('should get all registered types', () => {
      const healthFactory = (health: number) => new MockHealthComponent(health);
      const movementFactory = (speed: number) => new MockMovementComponent(speed);
      
      registry.registerComponent(ComponentType.HEALTH, healthFactory);
      registry.registerComponent(ComponentType.MOVEMENT, movementFactory);
      
      const registeredTypes = registry.getRegisteredTypes();
      
      expect(registeredTypes).toHaveLength(2);
      expect(registeredTypes).toContain(ComponentType.HEALTH);
      expect(registeredTypes).toContain(ComponentType.MOVEMENT);
    });
  });

  describe('Error Handling', () => {
    it('should handle factory that throws error', () => {
      const faultyFactory = () => {
        throw new Error('Factory error');
      };
      
      registry.registerComponent(ComponentType.HEALTH, faultyFactory);
      
      expect(() => {
        registry.createComponent(ComponentType.HEALTH);
      }).toThrow('Factory error');
    });

    it('should handle complex factory parameters', () => {
      const complexFactory = (config: { health: number; maxHealth: number }) => {
        const component = new MockHealthComponent(config.health);
        return component;
      };
      
      registry.registerComponent(ComponentType.HEALTH, complexFactory);
      
      const component = registry.createComponent<MockHealthComponent>(
        ComponentType.HEALTH, 
        { health: 75, maxHealth: 100 }
      );
      
      expect(component).toBeInstanceOf(MockHealthComponent);
      expect(component.health).toBe(75);
    });
  });
});