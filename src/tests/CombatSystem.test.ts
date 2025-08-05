import { CombatSystem, TargetingStrategy, CombatResult } from '../systems/CombatSystem';
import { Tower, TowerType, TowerFactory } from '../entities/Tower';
import { Enemy, EnemyType } from '../entities/Enemy';
import { EnemyFactory } from '../entities/EnemyFactory';
import { Projectile, ProjectileType } from '../entities/Projectile';
import { Vector2D } from '../utils/Vector2D';
import { EffectsManager } from '../effects/EffectsManager';

describe('CombatSystem', () => {
  let combatSystem: CombatSystem;
  let effectsManager: EffectsManager;
  let tower: Tower;
  let enemies: Enemy[];

  beforeEach(() => {
    effectsManager = new EffectsManager();
    combatSystem = new CombatSystem(effectsManager);
    tower = TowerFactory.createTower({ x: 100, y: 100 }, TowerType.ARCHER_TOWER);
    
    // Create test enemies at different positions and with different stats
    enemies = [
      EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 150, y: 100 }), // Close
      EnemyFactory.createEnemy(EnemyType.KNIGHT, { x: 170, y: 100 }),  // Medium distance
      EnemyFactory.createEnemy(EnemyType.CAVALRY, { x: 120, y: 100 })  // Very close
    ];
    
    // Set different health values for testing
    enemies[0].health = 50; // Peasant - medium health
    enemies[1].health = 100; // Knight - high health  
    enemies[2].health = 25;  // Cavalry - low health
  });

  describe('findTarget', () => {
    describe('FIRST strategy', () => {
      it('should target enemy furthest along path', () => {
        // Mock path progress
        vi.spyOn(enemies[0], 'getPathProgress').mockReturnValue(0.3);
        vi.spyOn(enemies[1], 'getPathProgress').mockReturnValue(0.7); // Furthest
        vi.spyOn(enemies[2], 'getPathProgress').mockReturnValue(0.1);
        
        const result = combatSystem.findTarget(tower, enemies, TargetingStrategy.FIRST);
        
        expect(result.target).toBe(enemies[1]);
        expect(result.distance).toBeCloseTo(70, 1);
      });
    });

    describe('LAST strategy', () => {
      it('should target enemy least far along path', () => {
        vi.spyOn(enemies[0], 'getPathProgress').mockReturnValue(0.3);
        vi.spyOn(enemies[1], 'getPathProgress').mockReturnValue(0.7);
        vi.spyOn(enemies[2], 'getPathProgress').mockReturnValue(0.1); // Least far
        
        const result = combatSystem.findTarget(tower, enemies, TargetingStrategy.LAST);
        
        expect(result.target).toBe(enemies[2]);
        expect(result.distance).toBeCloseTo(20, 1);
      });
    });

    describe('CLOSEST strategy', () => {
      it('should target closest enemy', () => {
        const result = combatSystem.findTarget(tower, enemies, TargetingStrategy.CLOSEST);
        
        expect(result.target).toBe(enemies[2]); // At x: 120, closest to tower at x: 100
        expect(result.distance).toBeCloseTo(20, 1);
      });
    });

    describe('STRONGEST strategy', () => {
      it('should target enemy with most health', () => {
        const result = combatSystem.findTarget(tower, enemies, TargetingStrategy.STRONGEST);
        
        expect(result.target).toBe(enemies[1]); // Knight with 100 health
        expect(result.distance).toBeCloseTo(70, 1);
      });
    });

    describe('WEAKEST strategy', () => {
      it('should target enemy with least health', () => {
        const result = combatSystem.findTarget(tower, enemies, TargetingStrategy.WEAKEST);
        
        expect(result.target).toBe(enemies[2]); // Cavalry with 25 health
        expect(result.distance).toBeCloseTo(20, 1);
      });
    });

    it('should return null when no enemies in range', () => {
      const farEnemies = [
        EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 300, y: 100 }) // Out of range
      ];
      
      const result = combatSystem.findTarget(tower, farEnemies, TargetingStrategy.FIRST);
      
      expect(result.target).toBeNull();
      expect(result.distance).toBe(0);
    });

    it('should ignore dead enemies', () => {
      enemies[2].isAlive = false; // Kill the closest enemy
      
      const result = combatSystem.findTarget(tower, enemies, TargetingStrategy.CLOSEST);
      
      expect(result.target).toBe(enemies[0]); // Should target next closest alive enemy
    });

    it('should only consider enemies within tower range', () => {
      const mixedEnemies = [
        EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 150, y: 100 }), // In range
        EnemyFactory.createEnemy(EnemyType.KNIGHT, { x: 300, y: 100 })   // Out of range
      ];
      
      const result = combatSystem.findTarget(tower, mixedEnemies, TargetingStrategy.STRONGEST);
      
      expect(result.target).toBe(mixedEnemies[0]); // Only in-range enemy
    });
  });

  describe('attemptAttack', () => {
    let target: Enemy;
    let currentTime: number;

    beforeEach(() => {
      target = enemies[0];
      currentTime = 1000;
    });

    it('should successfully attack when tower can attack', () => {
      const result = combatSystem.attemptAttack(tower, target, currentTime);
      
      expect(result).toBe(true);
      expect(tower.lastAttackTime).toBe(currentTime);
      expect(combatSystem.getProjectileCount()).toBe(1);
    });

    it('should fail to attack when tower is on cooldown', () => {
      tower.setLastAttackTime(currentTime - 100); // Recent attack
      
      const result = combatSystem.attemptAttack(tower, target, currentTime);
      
      expect(result).toBe(false);
      expect(combatSystem.getProjectileCount()).toBe(0);
    });

    it('should fail to attack when target is out of range', () => {
      const farTarget = EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 300, y: 100 });
      
      const result = combatSystem.attemptAttack(tower, farTarget, currentTime);
      
      expect(result).toBe(false);
      expect(tower.target).toBeNull();
      expect(combatSystem.getProjectileCount()).toBe(0);
    });

    it('should fail to attack when target is dead', () => {
      target.isAlive = false;
      
      const result = combatSystem.attemptAttack(tower, target, currentTime);
      
      expect(result).toBe(false);
      expect(tower.target).toBeNull();
      expect(combatSystem.getProjectileCount()).toBe(0);
    });

    it('should create projectile with correct properties', () => {
      combatSystem.attemptAttack(tower, target, currentTime);
      
      const projectiles = combatSystem.getActiveProjectiles();
      expect(projectiles.length).toBe(1);
      
      const projectile = projectiles[0];
      expect(projectile.damage).toBe(tower.damage);
      expect(projectile.target).toBe(target);
      expect(projectile.type).toBe(ProjectileType.ARROW);
    });

    it('should create muzzle flash effect when attacking', () => {
      const initialEffectCount = effectsManager.getActiveEffectCount();
      
      combatSystem.attemptAttack(tower, target, currentTime);
      
      // Should have created a muzzle flash effect
      expect(effectsManager.getActiveEffectCount()).toBeGreaterThan(initialEffectCount);
    });

    it('should create projectile trail effect when attacking', () => {
      combatSystem.attemptAttack(tower, target, currentTime);
      
      const projectiles = combatSystem.getActiveProjectiles();
      const projectile = projectiles[0];
      
      // Projectile should have trail effect ID
      expect(projectile.trailEffectId).toBeDefined();
      expect(effectsManager.hasEffect(projectile.trailEffectId!)).toBe(true);
    });
  });

  describe('updateProjectiles', () => {
    let projectile: Projectile;
    let target: Enemy;

    beforeEach(() => {
      target = enemies[0];
      combatSystem.attemptAttack(tower, target, 1000);
      projectile = combatSystem.getActiveProjectiles()[0];
    });

    it('should update projectile positions', () => {
      const initialX = projectile.position.x;
      
      combatSystem.updateProjectiles(100, enemies);
      
      expect(projectile.position.x).toBeGreaterThan(initialX);
    });

    it('should handle projectile hitting target', () => {
      const initialHealth = target.health;
      
      // Move projectile to target and deactivate it to simulate hit
      projectile.position = { x: target.position.x, y: target.position.y };
      projectile.deactivate();
      
      const results = combatSystem.updateProjectiles(100, enemies);
      
      expect(results.length).toBe(1);
      expect(results[0].damageDealt).toBe(tower.damage);
      expect(target.health).toBeLessThan(initialHealth);
      expect(combatSystem.getProjectileCount()).toBe(0); // Projectile removed
    });

    it('should remove projectiles that travel too far', () => {
      // Move projectile very far from target
      projectile.position = { x: -600, y: 100 };
      
      combatSystem.updateProjectiles(100, enemies);
      
      expect(combatSystem.getProjectileCount()).toBe(0);
    });

    it('should handle multiple projectiles', () => {
      // Create second projectile with sufficient time gap to avoid cooldown
      const attackCooldown = 1000 / tower.attackSpeed;
      combatSystem.attemptAttack(tower, enemies[1], 1000 + attackCooldown + 10);
      
      expect(combatSystem.getProjectileCount()).toBe(2);
      
      combatSystem.updateProjectiles(100, enemies);
      
      // Both projectiles should still be active (not hit yet)
      expect(combatSystem.getProjectileCount()).toBe(2);
    });
  });

  describe('damage calculations', () => {
    it('should apply armor reduction correctly', () => {
      const armoredEnemy = EnemyFactory.createEnemy(EnemyType.KNIGHT, { x: 150, y: 100 });
      armoredEnemy.health = 100;
      // Knight has armor that should reduce damage
      
      combatSystem.attemptAttack(tower, armoredEnemy, 1000);
      const projectile = combatSystem.getActiveProjectiles()[0];
      
      // Move projectile to target and deactivate it to simulate hit
      projectile.position = { x: armoredEnemy.position.x, y: armoredEnemy.position.y };
      projectile.deactivate();
      
      const results = combatSystem.updateProjectiles(100, [armoredEnemy]);
      
      expect(results[0].actualDamage).toBeLessThan(results[0].damageDealt);
      expect(armoredEnemy.health).toBe(100 - results[0].actualDamage);
    });

    it('should detect enemy kills', () => {
      const weakEnemy = EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 150, y: 100 });
      weakEnemy.health = 5; // Very low health
      
      combatSystem.attemptAttack(tower, weakEnemy, 1000);
      const projectile = combatSystem.getActiveProjectiles()[0];
      
      // Move projectile to target and deactivate it to simulate hit
      projectile.position = { x: weakEnemy.position.x, y: weakEnemy.position.y };
      projectile.deactivate();
      
      const results = combatSystem.updateProjectiles(100, [weakEnemy]);
      
      expect(results[0].enemyKilled).toBe(true);
      expect(weakEnemy.isAlive).toBe(false);
    });
  });

  describe('splash damage', () => {
    let cannonTower: Tower;
    let clusteredEnemies: Enemy[];
    let splashCombatSystem: CombatSystem;

    beforeEach(() => {
      const splashEffectsManager = new EffectsManager();
      splashCombatSystem = new CombatSystem(splashEffectsManager); // Fresh combat system
      cannonTower = TowerFactory.createTower({ x: 100, y: 100 }, TowerType.CANNON_TOWER);
      
      // Create enemies clustered together
      clusteredEnemies = [
        EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 150, y: 100 }), // Target
        EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 160, y: 100 }), // Close to target
        EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 200, y: 100 })  // Far from target
      ];
    });

    it('should debug cannon tower attack', () => {
      // Debug information
      console.log('Cannon tower range:', cannonTower.range);
      console.log('Cannon tower attack speed:', cannonTower.attackSpeed);
      console.log('Cannon tower lastAttackTime:', cannonTower.lastAttackTime);
      console.log('Current time:', 1000);
      console.log('Attack cooldown:', 1000 / cannonTower.attackSpeed);
      console.log('Time since last attack:', 1000 - cannonTower.lastAttackTime);
      console.log('Enemy position:', clusteredEnemies[0].position);
      console.log('Enemy isAlive:', clusteredEnemies[0].isAlive);
      console.log('Tower can attack:', cannonTower.canAttack(1000));
      console.log('Is in range:', cannonTower.isInRange(clusteredEnemies[0]));
      
      const attackResult = splashCombatSystem.attemptAttack(cannonTower, clusteredEnemies[0], 1000);
      console.log('Attack result:', attackResult);
      console.log('Projectile count:', splashCombatSystem.getProjectileCount());
      
      expect(attackResult).toBe(true);
    });

    it('should apply splash damage to multiple enemies', () => {
      const attackResult = splashCombatSystem.attemptAttack(cannonTower, clusteredEnemies[0], 1000);
      expect(attackResult).toBe(true); // Ensure attack succeeded
      const projectile = splashCombatSystem.getActiveProjectiles()[0];
      expect(projectile).toBeDefined(); // Ensure projectile was created
      
      // Move projectile to target and deactivate it to simulate hit
      projectile.position = { x: clusteredEnemies[0].position.x - 3, y: clusteredEnemies[0].position.y };
      projectile.deactivate();
      
      const initialHealth1 = clusteredEnemies[0].health;
      const initialHealth2 = clusteredEnemies[1].health;
      const initialHealth3 = clusteredEnemies[2].health;
      
      const results = splashCombatSystem.updateProjectiles(100, clusteredEnemies);
      
      expect(results.length).toBe(1);
      expect(clusteredEnemies[0].health).toBeLessThan(initialHealth1); // Direct hit
      expect(clusteredEnemies[1].health).toBeLessThan(initialHealth2); // Splash damage
      expect(clusteredEnemies[2].health).toBe(initialHealth3); // Too far for splash
    });

    it('should apply damage falloff based on distance', () => {
      const attackResult = splashCombatSystem.attemptAttack(cannonTower, clusteredEnemies[0], 1000);
      expect(attackResult).toBe(true); // Ensure attack succeeded
      const projectile = splashCombatSystem.getActiveProjectiles()[0];
      expect(projectile).toBeDefined(); // Ensure projectile was created
      
      // Move projectile to target and deactivate it to simulate hit
      projectile.position = { x: clusteredEnemies[0].position.x - 3, y: clusteredEnemies[0].position.y };
      projectile.deactivate();
      
      const initialHealth1 = clusteredEnemies[0].health;
      const initialHealth2 = clusteredEnemies[1].health;
      
      splashCombatSystem.updateProjectiles(100, clusteredEnemies);
      
      const damage1 = initialHealth1 - clusteredEnemies[0].health;
      const damage2 = initialHealth2 - clusteredEnemies[1].health;
      
      expect(damage1).toBeGreaterThan(damage2); // Direct hit should do more damage
    });
  });

  describe('updateTowerTargeting', () => {
    it('should find new target when tower has no target', () => {
      expect(tower.target).toBeNull();
      
      combatSystem.updateTowerTargeting(tower, enemies);
      
      expect(tower.target).not.toBeNull();
      expect(enemies).toContain(tower.target);
    });

    it('should keep current target if still valid', () => {
      tower.target = enemies[0];
      
      combatSystem.updateTowerTargeting(tower, enemies);
      
      expect(tower.target).toBe(enemies[0]);
    });

    it('should find new target when current target is dead', () => {
      tower.target = enemies[0];
      enemies[0].isAlive = false;
      
      combatSystem.updateTowerTargeting(tower, enemies);
      
      expect(tower.target).not.toBe(enemies[0]);
      expect(tower.target).not.toBeNull();
    });

    it('should find new target when current target is out of range', () => {
      tower.target = enemies[0];
      enemies[0].position = { x: 300, y: 100 }; // Move out of range
      
      combatSystem.updateTowerTargeting(tower, enemies);
      
      expect(tower.target).not.toBe(enemies[0]);
    });
  });

  describe('processTowerCombat', () => {
    it('should update targeting and attempt attack', () => {
      const result = combatSystem.processTowerCombat(tower, enemies, 1000);
      
      expect(tower.target).not.toBeNull();
      expect(result).toBe(true);
      expect(combatSystem.getProjectileCount()).toBe(1);
    });

    it('should return false when no valid targets', () => {
      const farEnemies = [
        EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 300, y: 100 })
      ];
      
      const result = combatSystem.processTowerCombat(tower, farEnemies, 1000);
      
      expect(result).toBe(false);
      expect(tower.target).toBeNull();
      expect(combatSystem.getProjectileCount()).toBe(0);
    });
  });

  describe('clearProjectiles', () => {
    it('should remove all projectiles', () => {
      combatSystem.attemptAttack(tower, enemies[0], 1000);
      const attackCooldown = 1000 / tower.attackSpeed;
      combatSystem.attemptAttack(tower, enemies[1], 1000 + attackCooldown + 10);
      
      expect(combatSystem.getProjectileCount()).toBe(2);
      
      combatSystem.clearProjectiles();
      
      expect(combatSystem.getProjectileCount()).toBe(0);
      expect(combatSystem.getActiveProjectiles()).toEqual([]);
    });
  });
});