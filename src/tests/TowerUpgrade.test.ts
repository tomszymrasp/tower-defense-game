import { Tower, TowerType, TowerFactory, TowerUpgradePreview, TOWER_CONFIGS } from '../entities/Tower';
import { TowerManager } from '../systems/TowerManager';
import { ResourceManager } from '../resources/Resources';
import { GameMap } from '../map/GameMap';
import { Vector2D } from '../utils/Vector2D';
import { vi } from 'vitest';

describe('Tower Upgrade System', () => {
  let tower: Tower;
  let towerManager: TowerManager;
  let resourceManager: ResourceManager;
  let gameMap: GameMap;

  beforeEach(() => {
    // Create a simple test map
    gameMap = new GameMap(10, 10, 32);
    
    // Initialize resource manager with sufficient resources
    resourceManager = new ResourceManager({ gold: 1000, wood: 1000, stone: 1000 });
    
    // Create tower manager
    towerManager = new TowerManager(gameMap, resourceManager);
    
    // Create a test tower
    tower = TowerFactory.createTower({ x: 100, y: 100 }, TowerType.ARCHER_TOWER);
  });

  describe('Tower Upgrade Mechanics', () => {
    test('should allow upgrade when tower is below max level', () => {
      expect(tower.canUpgrade()).toBe(true);
      expect(tower.level).toBe(1);
      expect(tower.maxLevel).toBe(3);
    });

    test('should not allow upgrade when tower is at max level', () => {
      // Upgrade to max level
      tower.upgrade();
      tower.upgrade();
      expect(tower.level).toBe(3);
      expect(tower.canUpgrade()).toBe(false);
    });

    test('should successfully upgrade tower and increase level', () => {
      const initialLevel = tower.level;
      const result = tower.upgrade();
      
      expect(result).toBe(true);
      expect(tower.level).toBe(initialLevel + 1);
    });

    test('should fail to upgrade tower at max level', () => {
      // Upgrade to max level
      tower.upgrade();
      tower.upgrade();
      
      const result = tower.upgrade();
      expect(result).toBe(false);
      expect(tower.level).toBe(3);
    });

    test('should improve stats when upgraded', () => {
      const initialDamage = tower.damage;
      const initialRange = tower.range;
      const initialAttackSpeed = tower.attackSpeed;
      
      tower.upgrade();
      
      expect(tower.damage).toBeGreaterThan(initialDamage);
      expect(tower.range).toBeGreaterThan(initialRange);
      expect(tower.attackSpeed).toBeGreaterThan(initialAttackSpeed);
    });

    test('should apply correct stat scaling per level', () => {
      const baseDamage = 15; // Archer tower base damage
      const baseRange = 80; // Archer tower base range
      const baseAttackSpeed = 2.0; // Archer tower base attack speed
      
      // Level 2 scaling (50% damage, 20% range, 30% speed increase)
      tower.upgrade();
      expect(tower.damage).toBe(Math.floor(baseDamage * 1.5));
      expect(tower.range).toBe(Math.floor(baseRange * 1.2));
      expect(tower.attackSpeed).toBe(baseAttackSpeed * 1.3);
      
      // Level 3 scaling (100% damage, 40% range, 60% speed increase)
      tower.upgrade();
      expect(tower.damage).toBe(Math.floor(baseDamage * 2.0));
      expect(tower.range).toBe(Math.floor(baseRange * 1.4));
      expect(tower.attackSpeed).toBeCloseTo(baseAttackSpeed * 1.6, 5);
    });
  });

  describe('Upgrade Cost Calculation', () => {
    test('should return null cost when tower cannot be upgraded', () => {
      // Upgrade to max level
      tower.upgrade();
      tower.upgrade();
      
      const cost = tower.getUpgradeCost();
      expect(cost).toBeNull();
    });

    test('should calculate correct upgrade cost for level 1 to 2', () => {
      const cost = tower.getUpgradeCost();
      expect(cost).not.toBeNull();
      
      // Base cost * 1.5^1 = base cost * 1.5
      expect(cost!.gold).toBe(Math.floor(20 * 1.5)); // 30
      expect(cost!.wood).toBe(Math.floor(10 * 1.5)); // 15
    });

    test('should calculate correct upgrade cost for level 2 to 3', () => {
      tower.upgrade();
      const cost = tower.getUpgradeCost();
      expect(cost).not.toBeNull();
      
      // Base cost * 1.5^2 = base cost * 2.25
      expect(cost!.gold).toBe(Math.floor(20 * 2.25)); // 45
      expect(cost!.wood).toBe(Math.floor(10 * 2.25)); // 22
    });

    test('should handle towers with different resource requirements', () => {
      const cannonTower = TowerFactory.createTower({ x: 200, y: 200 }, TowerType.CANNON_TOWER);
      const cost = cannonTower.getUpgradeCost();
      
      expect(cost).not.toBeNull();
      expect(cost!.gold).toBe(Math.floor(50 * 1.5)); // 75
      expect(cost!.stone).toBe(Math.floor(20 * 1.5)); // 30
      expect(cost!.wood).toBeUndefined();
    });
  });

  describe('Upgrade Preview', () => {
    test('should return null preview when tower cannot be upgraded', () => {
      // Upgrade to max level
      tower.upgrade();
      tower.upgrade();
      
      const preview = tower.getUpgradePreview();
      expect(preview).toBeNull();
    });

    test('should provide correct upgrade preview', () => {
      const preview = tower.getUpgradePreview();
      expect(preview).not.toBeNull();
      
      expect(preview!.nextLevel).toBe(2);
      expect(preview!.currentStats.damage).toBe(tower.damage);
      expect(preview!.currentStats.range).toBe(tower.range);
      expect(preview!.currentStats.attackSpeed).toBe(tower.attackSpeed);
      
      // Check upgraded stats
      expect(preview!.upgradedStats.damage).toBe(Math.floor(15 * 1.5));
      expect(preview!.upgradedStats.range).toBe(Math.floor(80 * 1.2));
      expect(preview!.upgradedStats.attackSpeed).toBe(2.0 * 1.3);
      
      // Check improvements
      expect(preview!.improvements.damage).toBe(preview!.upgradedStats.damage - preview!.currentStats.damage);
      expect(preview!.improvements.range).toBe(preview!.upgradedStats.range - preview!.currentStats.range);
      expect(preview!.improvements.attackSpeed).toBe(preview!.upgradedStats.attackSpeed - preview!.currentStats.attackSpeed);
    });

    test('should include correct cost in preview', () => {
      const preview = tower.getUpgradePreview();
      const directCost = tower.getUpgradeCost();
      
      expect(preview!.cost).toEqual(directCost);
    });
  });

  describe('TowerManager Upgrade Integration', () => {
    beforeEach(() => {
      // Place a tower for testing
      towerManager.placeTower({ x: 100, y: 100 }, TowerType.ARCHER_TOWER);
    });

    test('should successfully upgrade tower through manager', () => {
      const towers = towerManager.getAllTowers();
      const towerId = towers[0].id;
      
      const result = towerManager.upgradeTower(towerId);
      expect(result.success).toBe(true);
      expect(result.newLevel).toBe(2);
      
      const upgradedTower = towerManager.getTower(towerId);
      expect(upgradedTower!.level).toBe(2);
    });

    test('should fail to upgrade non-existent tower', () => {
      const result = towerManager.upgradeTower('invalid_id');
      expect(result.success).toBe(false);
      expect(result.reason).toBe('Tower not found');
    });

    test('should fail to upgrade tower at max level', () => {
      const towers = towerManager.getAllTowers();
      const towerId = towers[0].id;
      
      // Upgrade to max level
      towerManager.upgradeTower(towerId);
      towerManager.upgradeTower(towerId);
      
      const result = towerManager.upgradeTower(towerId);
      expect(result.success).toBe(false);
      expect(result.reason).toBe('Tower is already at maximum level');
    });

    test('should fail to upgrade tower with insufficient resources', () => {
      // Set low resources
      resourceManager.setResources({ gold: 10, wood: 5, stone: 5 });
      
      const towers = towerManager.getAllTowers();
      const towerId = towers[0].id;
      
      const result = towerManager.upgradeTower(towerId);
      expect(result.success).toBe(false);
      expect(result.reason).toBe('Insufficient resources for upgrade');
    });

    test('should deduct correct resources on upgrade', () => {
      const towers = towerManager.getAllTowers();
      const towerId = towers[0].id;
      const tower = towerManager.getTower(towerId)!;
      
      const initialResources = resourceManager.getResources();
      const upgradeCost = tower.getUpgradeCost()!;
      
      towerManager.upgradeTower(towerId);
      
      const finalResources = resourceManager.getResources();
      expect(finalResources.gold).toBe(initialResources.gold - upgradeCost.gold!);
      expect(finalResources.wood).toBe(initialResources.wood - upgradeCost.wood!);
    });

    test('should refund resources if upgrade fails after deduction', () => {
      const towers = towerManager.getAllTowers();
      const towerId = towers[0].id;
      
      const initialResources = resourceManager.getResources();
      
      // Mock tower upgrade to fail
      const tower = towerManager.getTower(towerId)!;
      const originalUpgrade = tower.upgrade;
      tower.upgrade = vi.fn().mockReturnValue(false);
      
      const result = towerManager.upgradeTower(towerId);
      expect(result.success).toBe(false);
      
      // Resources should be refunded
      const finalResources = resourceManager.getResources();
      expect(finalResources).toEqual(initialResources);
      
      // Restore original method
      tower.upgrade = originalUpgrade;
    });

    test('should correctly identify upgradeable towers', () => {
      // Place multiple towers
      towerManager.placeTower({ x: 200, y: 200 }, TowerType.CANNON_TOWER);
      towerManager.placeTower({ x: 300, y: 300 }, TowerType.MAGIC_TOWER);
      
      const upgradeableTowers = towerManager.getUpgradeableTowers();
      expect(upgradeableTowers).toHaveLength(3);
      
      // Upgrade one tower to max level
      const towerId = upgradeableTowers[0].id;
      towerManager.upgradeTower(towerId);
      towerManager.upgradeTower(towerId);
      
      const stillUpgradeable = towerManager.getUpgradeableTowers();
      expect(stillUpgradeable).toHaveLength(2);
    });

    test('should correctly identify affordable upgrade towers', () => {
      // Set limited resources that can afford some upgrades but not others
      resourceManager.setResources({ gold: 100, wood: 50, stone: 20 });
      
      // Place different tower types at different positions
      towerManager.placeTower({ x: 200, y: 200 }, TowerType.CANNON_TOWER); // Expensive upgrade (75 gold, 30 stone)
      towerManager.placeTower({ x: 300, y: 300 }, TowerType.MAGIC_TOWER); // Medium cost upgrade (60 gold, 22 wood, 15 stone)
      
      const allTowers = towerManager.getAllTowers();
      const affordableTowers = towerManager.getAffordableUpgradeTowers();
      
      // Should be able to afford archer tower upgrade (30 gold, 15 wood)
      // Should be able to afford magic tower upgrade (60 gold, 22 wood, 15 stone)
      // Should not be able to afford cannon tower upgrade (75 gold, 30 stone - insufficient stone)
      expect(affordableTowers.length).toBeGreaterThan(0); // At least some towers should be affordable
      expect(affordableTowers.length).toBeLessThan(allTowers.length); // But not all
    });

    test('should provide upgrade preview through manager', () => {
      const towers = towerManager.getAllTowers();
      const towerId = towers[0].id;
      
      const preview = towerManager.getTowerUpgradePreview(towerId);
      expect(preview).not.toBeNull();
      expect(preview!.nextLevel).toBe(2);
    });

    test('should check upgrade affordability through manager', () => {
      const towers = towerManager.getAllTowers();
      const towerId = towers[0].id;
      
      expect(towerManager.canUpgradeTower(towerId)).toBe(true);
      
      // Set insufficient resources
      resourceManager.setResources({ gold: 10, wood: 5, stone: 5 });
      expect(towerManager.canUpgradeTower(towerId)).toBe(false);
    });

    test('should get upgrade cost through manager', () => {
      const towers = towerManager.getAllTowers();
      const towerId = towers[0].id;
      
      const cost = towerManager.getTowerUpgradeCost(towerId);
      expect(cost).not.toBeNull();
      expect(cost!.gold).toBe(30);
      expect(cost!.wood).toBe(15);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    beforeEach(() => {
      // Place a tower for testing
      towerManager.placeTower({ x: 100, y: 100 }, TowerType.ARCHER_TOWER);
    });

    test('should handle upgrade cost calculation for towers with undefined resource costs', () => {
      // Test with a tower type that has different resource requirements
      const magicTower = TowerFactory.createTower({ x: 0, y: 0 }, TowerType.MAGIC_TOWER);
      const cost = magicTower.getUpgradeCost();
      
      expect(cost).not.toBeNull();
      expect(cost!.gold).toBe(Math.floor(40 * 1.5)); // 60
      expect(cost!.wood).toBe(Math.floor(15 * 1.5)); // 22
      expect(cost!.stone).toBe(Math.floor(10 * 1.5)); // 15
    });

    test('should handle multiple rapid upgrades correctly', () => {
      const towers = towerManager.getAllTowers();
      const towerId = towers[0].id;
      
      // Perform multiple upgrades in sequence
      const result1 = towerManager.upgradeTower(towerId);
      const result2 = towerManager.upgradeTower(towerId);
      const result3 = towerManager.upgradeTower(towerId); // Should fail - max level
      
      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);
      expect(result3.success).toBe(false);
      
      const finalTower = towerManager.getTower(towerId);
      expect(finalTower!.level).toBe(3);
    });

    test('should maintain tower functionality after upgrade', () => {
      const towers = towerManager.getAllTowers();
      const towerId = towers[0].id;
      const tower = towerManager.getTower(towerId)!;
      
      // Test tower functionality before upgrade
      expect(tower.canAttack(1000)).toBe(true);
      expect(tower.getInfo().type).toBe(TowerType.ARCHER_TOWER);
      
      // Upgrade tower
      towerManager.upgradeTower(towerId);
      
      // Test tower functionality after upgrade
      expect(tower.canAttack(2000)).toBe(true);
      expect(tower.getInfo().type).toBe(TowerType.ARCHER_TOWER);
      expect(tower.getInfo().level).toBe(2);
    });
  });
});