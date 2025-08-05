import { Projectile, ProjectileType, ProjectileFactory, PROJECTILE_CONFIGS } from '../entities/Projectile';
import { Enemy, EnemyType } from '../entities/Enemy';
import { EnemyFactory } from '../entities/EnemyFactory';
import { TowerType } from '../entities/Tower';
import { Vector2D } from '../utils/Vector2D';

describe('Projectile', () => {
  let projectile: Projectile;
  let enemy: Enemy;
  let startPosition: Vector2D;

  beforeEach(() => {
    startPosition = { x: 100, y: 100 };
    enemy = EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 200, y: 100 });
    projectile = new Projectile('test-projectile', startPosition, ProjectileType.ARROW, 25, enemy);
  });

  describe('constructor', () => {
    it('should create projectile with correct initial properties', () => {
      expect(projectile.id).toBe('test-projectile');
      expect(projectile.position).toEqual(startPosition);
      expect(projectile.type).toBe(ProjectileType.ARROW);
      expect(projectile.damage).toBe(25);
      expect(projectile.target).toBe(enemy);
      expect(projectile.isActive).toBe(true);
    });

    it('should initialize speed from configuration', () => {
      const config = PROJECTILE_CONFIGS[ProjectileType.ARROW];
      expect(projectile.speed).toBe(config.speed);
    });

    it('should calculate initial velocity towards target', () => {
      // Target is at (200, 100), projectile at (100, 100)
      // Distance = 100, so velocity should be (speed, 0)
      expect(projectile.velocity.x).toBe(projectile.speed);
      expect(projectile.velocity.y).toBe(0);
    });

    it('should handle splash radius for area damage projectiles', () => {
      const cannonball = new Projectile('cannonball', startPosition, ProjectileType.CANNONBALL, 40, enemy);
      expect(cannonball.splashRadius).toBe(PROJECTILE_CONFIGS[ProjectileType.CANNONBALL].splashRadius);
    });
  });

  describe('velocity calculation', () => {
    it('should calculate correct velocity for diagonal movement', () => {
      const diagonalEnemy = EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 200, y: 200 });
      const diagonalProjectile = new Projectile('diagonal', startPosition, ProjectileType.ARROW, 25, diagonalEnemy);
      
      // Distance = sqrt(100^2 + 100^2) = ~141.42
      // Velocity should be normalized to speed
      const expectedSpeed = Math.sqrt(diagonalProjectile.velocity.x ** 2 + diagonalProjectile.velocity.y ** 2);
      expect(expectedSpeed).toBeCloseTo(diagonalProjectile.speed, 1);
    });

    it('should handle zero distance (same position)', () => {
      const samePositionEnemy = EnemyFactory.createEnemy(EnemyType.PEASANT, startPosition);
      const zeroDistanceProjectile = new Projectile('zero', startPosition, ProjectileType.ARROW, 25, samePositionEnemy);
      
      expect(zeroDistanceProjectile.velocity.x).toBe(0);
      expect(zeroDistanceProjectile.velocity.y).toBe(0);
    });
  });

  describe('update', () => {
    it('should move projectile towards target', () => {
      const initialX = projectile.position.x;
      
      projectile.update(100); // 100ms
      
      expect(projectile.position.x).toBeGreaterThan(initialX);
      expect(projectile.position.y).toBe(100); // No Y movement for horizontal shot
    });

    it('should deactivate when reaching target', () => {
      // Create a new projectile that starts very close to target
      const closeEnemy = EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 104, y: 100 });
      const closeProjectile = new Projectile('close-projectile', { x: 100, y: 100 }, ProjectileType.ARROW, 25, closeEnemy);
      
      // Arrow speed is 300 pixels/second, so in 10ms it moves 3 pixels
      // Starting 4 pixels away, after 10ms it will be 1 pixel away (within threshold)
      expect(closeProjectile.getDistanceToTarget()).toBe(4);
      
      closeProjectile.update(10); // Use smaller time delta
      
      expect(closeProjectile.isActive).toBe(false);
    });

    it('should not update when inactive', () => {
      projectile.isActive = false;
      const initialPosition = { ...projectile.position };
      
      projectile.update(100);
      
      expect(projectile.position).toEqual(initialPosition);
    });
  });

  describe('hasReachedTarget', () => {
    it('should return true when very close to target', () => {
      projectile.position = { x: 198, y: 100 }; // Within 5 pixels
      expect(projectile.getDistanceToTarget()).toBeLessThanOrEqual(5);
    });

    it('should return false when far from target', () => {
      expect(projectile.getDistanceToTarget()).toBeGreaterThan(5);
    });
  });

  describe('shouldBeRemoved', () => {
    it('should be removed when inactive', () => {
      projectile.isActive = false;
      expect(projectile.shouldBeRemoved()).toBe(true);
    });

    it('should be removed when too far from target', () => {
      projectile.position = { x: -400, y: 100 }; // 600 pixels from target
      expect(projectile.shouldBeRemoved()).toBe(true);
    });

    it('should not be removed when active and in range', () => {
      expect(projectile.shouldBeRemoved()).toBe(false);
    });
  });

  describe('deactivate', () => {
    it('should set projectile as inactive', () => {
      expect(projectile.isActive).toBe(true);
      
      projectile.deactivate();
      
      expect(projectile.isActive).toBe(false);
    });
  });
});

describe('ProjectileFactory', () => {
  let enemy: Enemy;

  beforeEach(() => {
    enemy = EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 200, y: 100 });
  });

  describe('createProjectileForTower', () => {
    it('should create projectile with unique ID', () => {
      const position = { x: 100, y: 100 };
      const projectile1 = ProjectileFactory.createProjectileForTower(position, TowerType.ARCHER_TOWER, 25, enemy);
      const projectile2 = ProjectileFactory.createProjectileForTower(position, TowerType.ARCHER_TOWER, 25, enemy);
      
      expect(projectile1.id).not.toBe(projectile2.id);
      expect(projectile1.id).toMatch(/^projectile_\d+$/);
      expect(projectile2.id).toMatch(/^projectile_\d+$/);
    });

    it('should create arrow projectile for archer tower', () => {
      const position = { x: 100, y: 100 };
      const projectile = ProjectileFactory.createProjectileForTower(position, TowerType.ARCHER_TOWER, 25, enemy);
      
      expect(projectile.type).toBe(ProjectileType.ARROW);
      expect(projectile.damage).toBe(25);
      expect(projectile.target).toBe(enemy);
    });

    it('should create cannonball projectile for cannon tower', () => {
      const position = { x: 100, y: 100 };
      const projectile = ProjectileFactory.createProjectileForTower(position, TowerType.CANNON_TOWER, 40, enemy);
      
      expect(projectile.type).toBe(ProjectileType.CANNONBALL);
      expect(projectile.damage).toBe(40);
      expect(projectile.splashRadius).toBeDefined();
    });

    it('should create magic bolt projectile for magic tower', () => {
      const position = { x: 100, y: 100 };
      const projectile = ProjectileFactory.createProjectileForTower(position, TowerType.MAGIC_TOWER, 30, enemy);
      
      expect(projectile.type).toBe(ProjectileType.MAGIC_BOLT);
      expect(projectile.damage).toBe(30);
    });

    it('should create ballista bolt projectile for ballista tower', () => {
      const position = { x: 100, y: 100 };
      const projectile = ProjectileFactory.createProjectileForTower(position, TowerType.BALLISTA_TOWER, 60, enemy);
      
      expect(projectile.type).toBe(ProjectileType.BALLISTA_BOLT);
      expect(projectile.damage).toBe(60);
    });
  });

  describe('getProjectileConfig', () => {
    it('should return correct configuration for each projectile type', () => {
      const arrowConfig = ProjectileFactory.getProjectileConfig(ProjectileType.ARROW);
      const cannonConfig = ProjectileFactory.getProjectileConfig(ProjectileType.CANNONBALL);
      
      expect(arrowConfig).toEqual(PROJECTILE_CONFIGS[ProjectileType.ARROW]);
      expect(cannonConfig).toEqual(PROJECTILE_CONFIGS[ProjectileType.CANNONBALL]);
      
      // Ensure it's a copy, not reference
      arrowConfig.speed = 999;
      expect(PROJECTILE_CONFIGS[ProjectileType.ARROW].speed).not.toBe(999);
    });
  });

  describe('projectile type mapping', () => {
    it('should map all tower types to correct projectile types', () => {
      const position = { x: 100, y: 100 };
      
      const archerProjectile = ProjectileFactory.createProjectileForTower(position, TowerType.ARCHER_TOWER, 25, enemy);
      const cannonProjectile = ProjectileFactory.createProjectileForTower(position, TowerType.CANNON_TOWER, 40, enemy);
      const magicProjectile = ProjectileFactory.createProjectileForTower(position, TowerType.MAGIC_TOWER, 30, enemy);
      const ballistaProjectile = ProjectileFactory.createProjectileForTower(position, TowerType.BALLISTA_TOWER, 60, enemy);
      
      expect(archerProjectile.type).toBe(ProjectileType.ARROW);
      expect(cannonProjectile.type).toBe(ProjectileType.CANNONBALL);
      expect(magicProjectile.type).toBe(ProjectileType.MAGIC_BOLT);
      expect(ballistaProjectile.type).toBe(ProjectileType.BALLISTA_BOLT);
    });
  });

  describe('projectile speeds', () => {
    it('should have different speeds for different projectile types', () => {
      const position = { x: 100, y: 100 };
      
      const arrow = ProjectileFactory.createProjectileForTower(position, TowerType.ARCHER_TOWER, 25, enemy);
      const cannonball = ProjectileFactory.createProjectileForTower(position, TowerType.CANNON_TOWER, 40, enemy);
      const magicBolt = ProjectileFactory.createProjectileForTower(position, TowerType.MAGIC_TOWER, 30, enemy);
      const ballistaBolt = ProjectileFactory.createProjectileForTower(position, TowerType.BALLISTA_TOWER, 60, enemy);
      
      expect(arrow.speed).toBe(300);
      expect(cannonball.speed).toBe(200);
      expect(magicBolt.speed).toBe(400);
      expect(ballistaBolt.speed).toBe(250);
    });
  });
});