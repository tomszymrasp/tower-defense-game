import { Tower, TowerType, TowerFactory, TOWER_CONFIGS } from '../entities/Tower';
import { Enemy, EnemyType } from '../entities/Enemy';
import { EnemyFactory } from '../entities/EnemyFactory';
import { Vector2D } from '../utils/Vector2D';

describe('Tower', () => {
  let tower: Tower;
  let position: Vector2D;

  beforeEach(() => {
    position = { x: 100, y: 100 };
    tower = new Tower('test-tower', position, TowerType.ARCHER_TOWER);
  });

  describe('constructor', () => {
    it('should create tower with correct initial properties', () => {
      expect(tower.id).toBe('test-tower');
      expect(tower.position).toEqual(position);
      expect(tower.type).toBe(TowerType.ARCHER_TOWER);
      expect(tower.level).toBe(1);
      expect(tower.target).toBeNull();
      expect(tower.lastAttackTime).toBe(0);
    });

    it('should initialize stats from configuration', () => {
      const config = TOWER_CONFIGS[TowerType.ARCHER_TOWER];
      expect(tower.damage).toBe(config.damage);
      expect(tower.range).toBe(config.range);
      expect(tower.attackSpeed).toBe(config.attackSpeed);
      expect(tower.maxLevel).toBe(config.maxLevel);
    });

    it('should create tower with custom level', () => {
      const level2Tower = new Tower('test-tower-2', position, TowerType.ARCHER_TOWER, 2);
      expect(level2Tower.level).toBe(2);
      
      // Should have scaled stats
      const baseDamage = TOWER_CONFIGS[TowerType.ARCHER_TOWER].damage;
      const expectedDamage = Math.floor(baseDamage * 1.5); // 50% increase for level 2
      expect(level2Tower.damage).toBe(expectedDamage);
    });
  });

  describe('level scaling', () => {
    it('should scale damage correctly with level', () => {
      const baseDamage = TOWER_CONFIGS[TowerType.ARCHER_TOWER].damage;
      
      const level2Tower = new Tower('test-2', position, TowerType.ARCHER_TOWER, 2);
      const level3Tower = new Tower('test-3', position, TowerType.ARCHER_TOWER, 3);
      
      expect(level2Tower.damage).toBe(Math.floor(baseDamage * 1.5));
      expect(level3Tower.damage).toBe(Math.floor(baseDamage * 2.0));
    });

    it('should scale range correctly with level', () => {
      const baseRange = TOWER_CONFIGS[TowerType.ARCHER_TOWER].range;
      
      const level2Tower = new Tower('test-2', position, TowerType.ARCHER_TOWER, 2);
      const level3Tower = new Tower('test-3', position, TowerType.ARCHER_TOWER, 3);
      
      expect(level2Tower.range).toBe(Math.floor(baseRange * 1.2));
      expect(level3Tower.range).toBe(Math.floor(baseRange * 1.4));
    });

    it('should scale attack speed correctly with level', () => {
      const baseSpeed = TOWER_CONFIGS[TowerType.ARCHER_TOWER].attackSpeed;
      
      const level2Tower = new Tower('test-2', position, TowerType.ARCHER_TOWER, 2);
      const level3Tower = new Tower('test-3', position, TowerType.ARCHER_TOWER, 3);
      
      expect(level2Tower.attackSpeed).toBe(baseSpeed * 1.3);
      expect(level3Tower.attackSpeed).toBe(baseSpeed * 1.6);
    });
  });

  describe('canAttack', () => {
    it('should return true when no previous attack', () => {
      expect(tower.canAttack(1000)).toBe(true);
    });

    it('should return false when attack is on cooldown', () => {
      tower.setLastAttackTime(1000);
      const attackCooldown = 1000 / tower.attackSpeed;
      const tooEarly = 1000 + attackCooldown - 10;
      
      expect(tower.canAttack(tooEarly)).toBe(false);
    });

    it('should return true when cooldown has passed', () => {
      tower.setLastAttackTime(1000);
      const attackCooldown = 1000 / tower.attackSpeed;
      const readyTime = 1000 + attackCooldown + 10;
      
      expect(tower.canAttack(readyTime)).toBe(true);
    });
  });

  describe('isInRange', () => {
    let enemy: Enemy;

    beforeEach(() => {
      enemy = EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 150, y: 100 });
    });

    it('should return true when enemy is within range', () => {
      // Enemy at (150, 100), tower at (100, 100) = distance 50
      // Archer tower range is 80
      expect(tower.isInRange(enemy)).toBe(true);
    });

    it('should return false when enemy is out of range', () => {
      enemy.position = { x: 200, y: 100 }; // Distance 100, range is 80
      expect(tower.isInRange(enemy)).toBe(false);
    });

    it('should return true when enemy is exactly at range limit', () => {
      const rangeDistance = tower.range;
      enemy.position = { x: tower.position.x + rangeDistance, y: tower.position.y };
      expect(tower.isInRange(enemy)).toBe(true);
    });
  });

  describe('getInfo', () => {
    it('should return correct tower information', () => {
      const info = tower.getInfo();
      
      expect(info.id).toBe(tower.id);
      expect(info.type).toBe(tower.type);
      expect(info.level).toBe(tower.level);
      expect(info.maxLevel).toBe(tower.maxLevel);
      expect(info.damage).toBe(tower.damage);
      expect(info.range).toBe(tower.range);
      expect(info.attackSpeed).toBe(tower.attackSpeed);
      expect(info.position).toEqual(tower.position);
      expect(info.hasTarget).toBe(false);
    });

    it('should show hasTarget as true when tower has target', () => {
      const enemy = EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 150, y: 100 });
      tower.target = enemy;
      
      const info = tower.getInfo();
      expect(info.hasTarget).toBe(true);
    });
  });

  describe('canUpgrade', () => {
    it('should return true when tower is below max level', () => {
      expect(tower.canUpgrade()).toBe(true);
    });

    it('should return false when tower is at max level', () => {
      const maxLevelTower = new Tower('max-tower', position, TowerType.ARCHER_TOWER, 3);
      expect(maxLevelTower.canUpgrade()).toBe(false);
    });
  });

  describe('getUpgradeCost', () => {
    it('should return upgrade cost for upgradeable tower', () => {
      const cost = tower.getUpgradeCost();
      expect(cost).not.toBeNull();
      
      const baseCost = TOWER_CONFIGS[TowerType.ARCHER_TOWER].cost;
      const expectedMultiplier = Math.pow(1.5, tower.level);
      
      expect(cost!.gold).toBe(Math.floor(baseCost.gold! * expectedMultiplier));
      expect(cost!.wood).toBe(Math.floor(baseCost.wood! * expectedMultiplier));
    });

    it('should return null for max level tower', () => {
      const maxLevelTower = new Tower('max-tower', position, TowerType.ARCHER_TOWER, 3);
      expect(maxLevelTower.getUpgradeCost()).toBeNull();
    });

    it('should calculate increasing costs for higher levels', () => {
      const level1Cost = tower.getUpgradeCost();
      const level2Tower = new Tower('level2', position, TowerType.ARCHER_TOWER, 2);
      const level2Cost = level2Tower.getUpgradeCost();
      
      expect(level2Cost!.gold!).toBeGreaterThan(level1Cost!.gold!);
    });
  });

  describe('different tower types', () => {
    it('should create cannon tower with correct stats', () => {
      const cannonTower = new Tower('cannon', position, TowerType.CANNON_TOWER);
      const config = TOWER_CONFIGS[TowerType.CANNON_TOWER];
      
      expect(cannonTower.type).toBe(TowerType.CANNON_TOWER);
      expect(cannonTower.damage).toBe(config.damage);
      expect(cannonTower.range).toBe(config.range);
      expect(cannonTower.attackSpeed).toBe(config.attackSpeed);
    });

    it('should create magic tower with correct stats', () => {
      const magicTower = new Tower('magic', position, TowerType.MAGIC_TOWER);
      const config = TOWER_CONFIGS[TowerType.MAGIC_TOWER];
      
      expect(magicTower.type).toBe(TowerType.MAGIC_TOWER);
      expect(magicTower.damage).toBe(config.damage);
      expect(magicTower.range).toBe(config.range);
      expect(magicTower.attackSpeed).toBe(config.attackSpeed);
    });

    it('should create ballista tower with correct stats', () => {
      const ballistaTower = new Tower('ballista', position, TowerType.BALLISTA_TOWER);
      const config = TOWER_CONFIGS[TowerType.BALLISTA_TOWER];
      
      expect(ballistaTower.type).toBe(TowerType.BALLISTA_TOWER);
      expect(ballistaTower.damage).toBe(config.damage);
      expect(ballistaTower.range).toBe(config.range);
      expect(ballistaTower.attackSpeed).toBe(config.attackSpeed);
    });
  });
});

describe('TowerFactory', () => {
  describe('createTower', () => {
    it('should create tower with unique ID', () => {
      const position = { x: 100, y: 100 };
      const tower1 = TowerFactory.createTower(position, TowerType.ARCHER_TOWER);
      const tower2 = TowerFactory.createTower(position, TowerType.ARCHER_TOWER);
      
      expect(tower1.id).not.toBe(tower2.id);
      expect(tower1.id).toMatch(/^tower_\d+$/);
      expect(tower2.id).toMatch(/^tower_\d+$/);
    });

    it('should create tower with correct type and position', () => {
      const position = { x: 200, y: 150 };
      const tower = TowerFactory.createTower(position, TowerType.CANNON_TOWER);
      
      expect(tower.type).toBe(TowerType.CANNON_TOWER);
      expect(tower.position).toEqual(position);
      expect(tower.level).toBe(1);
    });

    it('should create tower with custom level', () => {
      const position = { x: 100, y: 100 };
      const tower = TowerFactory.createTower(position, TowerType.ARCHER_TOWER, 2);
      
      expect(tower.level).toBe(2);
    });
  });

  describe('getTowerConfig', () => {
    it('should return correct configuration for each tower type', () => {
      const archerConfig = TowerFactory.getTowerConfig(TowerType.ARCHER_TOWER);
      const cannonConfig = TowerFactory.getTowerConfig(TowerType.CANNON_TOWER);
      
      expect(archerConfig).toEqual(TOWER_CONFIGS[TowerType.ARCHER_TOWER]);
      expect(cannonConfig).toEqual(TOWER_CONFIGS[TowerType.CANNON_TOWER]);
      
      // Ensure it's a copy, not reference
      archerConfig.damage = 999;
      expect(TOWER_CONFIGS[TowerType.ARCHER_TOWER].damage).not.toBe(999);
    });
  });

  describe('getAvailableTowerTypes', () => {
    it('should return all tower types', () => {
      const types = TowerFactory.getAvailableTowerTypes();
      
      expect(types).toContain(TowerType.ARCHER_TOWER);
      expect(types).toContain(TowerType.CANNON_TOWER);
      expect(types).toContain(TowerType.MAGIC_TOWER);
      expect(types).toContain(TowerType.BALLISTA_TOWER);
      expect(types.length).toBe(4);
    });
  });

  describe('isValidTowerType', () => {
    it('should return true for valid tower types', () => {
      expect(TowerFactory.isValidTowerType('archer')).toBe(true);
      expect(TowerFactory.isValidTowerType('cannon')).toBe(true);
      expect(TowerFactory.isValidTowerType('magic')).toBe(true);
      expect(TowerFactory.isValidTowerType('ballista')).toBe(true);
    });

    it('should return false for invalid tower types', () => {
      expect(TowerFactory.isValidTowerType('invalid')).toBe(false);
      expect(TowerFactory.isValidTowerType('')).toBe(false);
      expect(TowerFactory.isValidTowerType('ARCHER_TOWER')).toBe(false);
    });
  });
});