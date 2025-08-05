import { PhysicsSystem, CollisionShape, CollisionLayer, CollisionBody } from '../systems/PhysicsSystem';
import { CollisionBodyFactory, CollisionUtils } from '../systems/CollisionHelpers';
import { Enemy, EnemyType } from '../entities/Enemy';
import { Projectile, ProjectileType } from '../entities/Projectile';
import { Tower, TowerType } from '../entities/Tower';
import { BaseGameEntity } from '../entities/GameEntity';
import { Vector2D } from '../utils/Vector2D';

// Mock entities for testing
class MockEntity extends BaseGameEntity {
  constructor(id: string, position: Vector2D) {
    super(id, position);
  }
}

describe('PhysicsSystem', () => {
  let physicsSystem: PhysicsSystem;

  beforeEach(() => {
    physicsSystem = new PhysicsSystem();
  });

  describe('Basic Body Management', () => {
    test('should add and remove collision bodies', () => {
      const entity = new MockEntity('test1', { x: 100, y: 100 });
      const body: CollisionBody = {
        entity,
        shape: CollisionShape.CIRCLE,
        radius: 10,
        isTrigger: false,
        layer: CollisionLayer.ENEMY
      };

      physicsSystem.addBody(body);
      expect(physicsSystem.getBody('test1')).toBe(body);

      physicsSystem.removeBody('test1');
      expect(physicsSystem.getBody('test1')).toBeUndefined();
    });

    test('should handle multiple bodies', () => {
      const entity1 = new MockEntity('test1', { x: 100, y: 100 });
      const entity2 = new MockEntity('test2', { x: 200, y: 200 });
      
      const body1: CollisionBody = {
        entity: entity1,
        shape: CollisionShape.CIRCLE,
        radius: 10,
        isTrigger: false,
        layer: CollisionLayer.ENEMY
      };

      const body2: CollisionBody = {
        entity: entity2,
        shape: CollisionShape.RECTANGLE,
        width: 20,
        height: 20,
        isTrigger: false,
        layer: CollisionLayer.TOWER
      };

      physicsSystem.addBody(body1);
      physicsSystem.addBody(body2);

      expect(physicsSystem.getBody('test1')).toBe(body1);
      expect(physicsSystem.getBody('test2')).toBe(body2);
    });
  });

  describe('Circle-Circle Collision Detection', () => {
    test('should detect collision between overlapping circles', () => {
      const entity1 = new MockEntity('circle1', { x: 100, y: 100 });
      const entity2 = new MockEntity('circle2', { x: 110, y: 100 });

      const body1: CollisionBody = {
        entity: entity1,
        shape: CollisionShape.CIRCLE,
        radius: 10,
        isTrigger: false,
        layer: CollisionLayer.PROJECTILE
      };

      const body2: CollisionBody = {
        entity: entity2,
        shape: CollisionShape.CIRCLE,
        radius: 10,
        isTrigger: false,
        layer: CollisionLayer.ENEMY
      };

      physicsSystem.addBody(body1);
      physicsSystem.addBody(body2);

      const collisions = physicsSystem.update(16);
      expect(collisions).toHaveLength(1);
      expect(collisions[0].bodyA).toBe(body1);
      expect(collisions[0].bodyB).toBe(body2);
      expect(collisions[0].penetrationDepth).toBeGreaterThan(0);
    });

    test('should not detect collision between separated circles', () => {
      const entity1 = new MockEntity('circle1', { x: 100, y: 100 });
      const entity2 = new MockEntity('circle2', { x: 150, y: 100 });

      const body1: CollisionBody = {
        entity: entity1,
        shape: CollisionShape.CIRCLE,
        radius: 10,
        isTrigger: false,
        layer: CollisionLayer.PROJECTILE
      };

      const body2: CollisionBody = {
        entity: entity2,
        shape: CollisionShape.CIRCLE,
        radius: 10,
        isTrigger: false,
        layer: CollisionLayer.ENEMY
      };

      physicsSystem.addBody(body1);
      physicsSystem.addBody(body2);

      const collisions = physicsSystem.update(16);
      expect(collisions).toHaveLength(0);
    });

    test('should calculate correct collision normal', () => {
      const entity1 = new MockEntity('circle1', { x: 100, y: 100 });
      const entity2 = new MockEntity('circle2', { x: 105, y: 100 });

      const body1: CollisionBody = {
        entity: entity1,
        shape: CollisionShape.CIRCLE,
        radius: 10,
        isTrigger: false,
        layer: CollisionLayer.PROJECTILE
      };

      const body2: CollisionBody = {
        entity: entity2,
        shape: CollisionShape.CIRCLE,
        radius: 10,
        isTrigger: false,
        layer: CollisionLayer.ENEMY
      };

      physicsSystem.addBody(body1);
      physicsSystem.addBody(body2);

      const collisions = physicsSystem.update(16);
      expect(collisions).toHaveLength(1);
      
      const collision = collisions[0];
      expect(collision.normal.x).toBeCloseTo(1, 1); // Normal points right
      expect(collision.normal.y).toBeCloseTo(0, 1);
    });
  });

  describe('Rectangle-Rectangle Collision Detection', () => {
    test('should detect collision between overlapping rectangles', () => {
      const entity1 = new MockEntity('rect1', { x: 100, y: 100 });
      const entity2 = new MockEntity('rect2', { x: 110, y: 100 });

      const body1: CollisionBody = {
        entity: entity1,
        shape: CollisionShape.RECTANGLE,
        width: 20,
        height: 20,
        isTrigger: false,
        layer: CollisionLayer.ENEMY
      };

      const body2: CollisionBody = {
        entity: entity2,
        shape: CollisionShape.RECTANGLE,
        width: 20,
        height: 20,
        isTrigger: false,
        layer: CollisionLayer.TOWER
      };

      physicsSystem.addBody(body1);
      physicsSystem.addBody(body2);

      const collisions = physicsSystem.update(16);
      expect(collisions).toHaveLength(1);
      expect(collisions[0].penetrationDepth).toBeGreaterThan(0);
    });

    test('should not detect collision between separated rectangles', () => {
      const entity1 = new MockEntity('rect1', { x: 100, y: 100 });
      const entity2 = new MockEntity('rect2', { x: 150, y: 100 });

      const body1: CollisionBody = {
        entity: entity1,
        shape: CollisionShape.RECTANGLE,
        width: 20,
        height: 20,
        isTrigger: false,
        layer: CollisionLayer.ENEMY
      };

      const body2: CollisionBody = {
        entity: entity2,
        shape: CollisionShape.RECTANGLE,
        width: 20,
        height: 20,
        isTrigger: false,
        layer: CollisionLayer.TOWER
      };

      physicsSystem.addBody(body1);
      physicsSystem.addBody(body2);

      const collisions = physicsSystem.update(16);
      expect(collisions).toHaveLength(0);
    });
  });

  describe('Circle-Rectangle Collision Detection', () => {
    test('should detect collision between circle and rectangle', () => {
      const entity1 = new MockEntity('circle', { x: 100, y: 100 });
      const entity2 = new MockEntity('rect', { x: 110, y: 100 });

      const body1: CollisionBody = {
        entity: entity1,
        shape: CollisionShape.CIRCLE,
        radius: 15,
        isTrigger: false,
        layer: CollisionLayer.PROJECTILE
      };

      const body2: CollisionBody = {
        entity: entity2,
        shape: CollisionShape.RECTANGLE,
        width: 20,
        height: 20,
        isTrigger: false,
        layer: CollisionLayer.ENEMY
      };

      physicsSystem.addBody(body1);
      physicsSystem.addBody(body2);

      const collisions = physicsSystem.update(16);
      expect(collisions).toHaveLength(1);
    });

    test('should not detect collision when circle and rectangle are separated', () => {
      const entity1 = new MockEntity('circle', { x: 100, y: 100 });
      const entity2 = new MockEntity('rect', { x: 150, y: 100 });

      const body1: CollisionBody = {
        entity: entity1,
        shape: CollisionShape.CIRCLE,
        radius: 10,
        isTrigger: false,
        layer: CollisionLayer.PROJECTILE
      };

      const body2: CollisionBody = {
        entity: entity2,
        shape: CollisionShape.RECTANGLE,
        width: 20,
        height: 20,
        isTrigger: false,
        layer: CollisionLayer.ENEMY
      };

      physicsSystem.addBody(body1);
      physicsSystem.addBody(body2);

      const collisions = physicsSystem.update(16);
      expect(collisions).toHaveLength(0);
    });
  });

  describe('Collision Layer Filtering', () => {
    test('should only detect collisions between compatible layers', () => {
      const entity1 = new MockEntity('projectile', { x: 100, y: 100 });
      const entity2 = new MockEntity('enemy', { x: 105, y: 100 });
      const entity3 = new MockEntity('tower', { x: 105, y: 100 });

      const projectileBody: CollisionBody = {
        entity: entity1,
        shape: CollisionShape.CIRCLE,
        radius: 10,
        isTrigger: true,
        layer: CollisionLayer.PROJECTILE
      };

      const enemyBody: CollisionBody = {
        entity: entity2,
        shape: CollisionShape.CIRCLE,
        radius: 10,
        isTrigger: false,
        layer: CollisionLayer.ENEMY
      };

      const towerBody: CollisionBody = {
        entity: entity3,
        shape: CollisionShape.RECTANGLE,
        width: 20,
        height: 20,
        isTrigger: false,
        layer: CollisionLayer.TOWER
      };

      physicsSystem.addBody(projectileBody);
      physicsSystem.addBody(enemyBody);
      physicsSystem.addBody(towerBody);

      const collisions = physicsSystem.update(16);
      
      // Should detect projectile-enemy collision but not projectile-tower
      expect(collisions).toHaveLength(2); // projectile-enemy and enemy-tower
      
      const hasProjectileEnemyCollision = collisions.some(c => 
        (c.bodyA.layer === CollisionLayer.PROJECTILE && c.bodyB.layer === CollisionLayer.ENEMY) ||
        (c.bodyA.layer === CollisionLayer.ENEMY && c.bodyB.layer === CollisionLayer.PROJECTILE)
      );
      
      expect(hasProjectileEnemyCollision).toBe(true);
    });
  });

  describe('Point-in-Body Testing', () => {
    test('should detect point inside circle', () => {
      const entity = new MockEntity('circle', { x: 100, y: 100 });
      const body: CollisionBody = {
        entity,
        shape: CollisionShape.CIRCLE,
        radius: 20,
        isTrigger: false,
        layer: CollisionLayer.ENEMY
      };

      physicsSystem.addBody(body);

      expect(physicsSystem.pointInBody({ x: 105, y: 105 }, body)).toBe(true);
      expect(physicsSystem.pointInBody({ x: 130, y: 100 }, body)).toBe(false);
    });

    test('should detect point inside rectangle', () => {
      const entity = new MockEntity('rect', { x: 100, y: 100 });
      const body: CollisionBody = {
        entity,
        shape: CollisionShape.RECTANGLE,
        width: 40,
        height: 30,
        isTrigger: false,
        layer: CollisionLayer.TOWER
      };

      physicsSystem.addBody(body);

      expect(physicsSystem.pointInBody({ x: 105, y: 105 }, body)).toBe(true);
      expect(physicsSystem.pointInBody({ x: 130, y: 100 }, body)).toBe(false);
    });
  });

  describe('Spatial Grid Optimization', () => {
    test('should handle many bodies efficiently', () => {
      const bodies: CollisionBody[] = [];
      
      // Create a grid of bodies
      for (let x = 0; x < 10; x++) {
        for (let y = 0; y < 10; y++) {
          const entity = new MockEntity(`entity_${x}_${y}`, { x: x * 100, y: y * 100 });
          const body: CollisionBody = {
            entity,
            shape: CollisionShape.CIRCLE,
            radius: 10,
            isTrigger: false,
            layer: CollisionLayer.ENEMY
          };
          bodies.push(body);
          physicsSystem.addBody(body);
        }
      }

      const startTime = performance.now();
      physicsSystem.update(16);
      const endTime = performance.now();

      // Should complete in reasonable time (less than 100ms for 100 bodies)
      expect(endTime - startTime).toBeLessThan(100);
    });
  });

  describe('Layer Filtering', () => {
    test('should return bodies in specific layer', () => {
      const enemy1 = new MockEntity('enemy1', { x: 100, y: 100 });
      const enemy2 = new MockEntity('enemy2', { x: 200, y: 200 });
      const tower = new MockEntity('tower', { x: 300, y: 300 });

      const enemyBody1: CollisionBody = {
        entity: enemy1,
        shape: CollisionShape.CIRCLE,
        radius: 10,
        isTrigger: false,
        layer: CollisionLayer.ENEMY
      };

      const enemyBody2: CollisionBody = {
        entity: enemy2,
        shape: CollisionShape.CIRCLE,
        radius: 10,
        isTrigger: false,
        layer: CollisionLayer.ENEMY
      };

      const towerBody: CollisionBody = {
        entity: tower,
        shape: CollisionShape.RECTANGLE,
        width: 32,
        height: 32,
        isTrigger: false,
        layer: CollisionLayer.TOWER
      };

      physicsSystem.addBody(enemyBody1);
      physicsSystem.addBody(enemyBody2);
      physicsSystem.addBody(towerBody);

      const enemyBodies = physicsSystem.getBodiesInLayer(CollisionLayer.ENEMY);
      const towerBodies = physicsSystem.getBodiesInLayer(CollisionLayer.TOWER);

      expect(enemyBodies).toHaveLength(2);
      expect(towerBodies).toHaveLength(1);
      expect(enemyBodies).toContain(enemyBody1);
      expect(enemyBodies).toContain(enemyBody2);
      expect(towerBodies).toContain(towerBody);
    });
  });
});

describe('CollisionBodyFactory', () => {
  test('should create enemy collision body', () => {
    const enemy = new Enemy('enemy1', { x: 100, y: 100 }, EnemyType.KNIGHT, {
      maxHealth: 100,
      speed: 50,
      armor: 10,
      reward: { gold: 10 }
    });

    const body = CollisionBodyFactory.createEnemyBody(enemy);

    expect(body.entity).toBe(enemy);
    expect(body.shape).toBe(CollisionShape.CIRCLE);
    expect(body.layer).toBe(CollisionLayer.ENEMY);
    expect(body.radius).toBeGreaterThan(0);
    expect(body.isTrigger).toBe(false);
  });

  test('should create projectile collision body', () => {
    const enemy = new Enemy('target', { x: 200, y: 200 }, EnemyType.PEASANT, {
      maxHealth: 50,
      speed: 30,
      armor: 0,
      reward: { gold: 5 }
    });

    const projectile = new Projectile('proj1', { x: 100, y: 100 }, ProjectileType.ARROW, 25, enemy);
    const body = CollisionBodyFactory.createProjectileBody(projectile);

    expect(body.entity).toBe(projectile);
    expect(body.shape).toBe(CollisionShape.CIRCLE);
    expect(body.layer).toBe(CollisionLayer.PROJECTILE);
    expect(body.radius).toBeGreaterThan(0);
    expect(body.isTrigger).toBe(true);
  });
});

describe('CollisionUtils', () => {
  test('should detect entity collision', () => {
    const entity1 = new MockEntity('e1', { x: 100, y: 100 });
    const entity2 = new MockEntity('e2', { x: 110, y: 100 });

    expect(CollisionUtils.areEntitiesColliding(entity1, entity2, 10, 10)).toBe(true);
    expect(CollisionUtils.areEntitiesColliding(entity1, entity2, 4, 4)).toBe(false);
  });

  test('should check point in circle', () => {
    expect(CollisionUtils.isPointInCircle(105, 105, 100, 100, 10)).toBe(true);
    expect(CollisionUtils.isPointInCircle(120, 100, 100, 100, 10)).toBe(false);
  });

  test('should check point in rectangle', () => {
    expect(CollisionUtils.isPointInRectangle(105, 105, 100, 100, 20, 20)).toBe(true);
    expect(CollisionUtils.isPointInRectangle(120, 100, 100, 100, 20, 20)).toBe(false);
  });

  test('should get entity bounds', () => {
    const entity = new MockEntity('e1', { x: 100, y: 100 });
    const bounds = CollisionUtils.getEntityBounds(entity, 40, 30);

    expect(bounds.left).toBe(80);
    expect(bounds.right).toBe(120);
    expect(bounds.top).toBe(85);
    expect(bounds.bottom).toBe(115);
  });
});