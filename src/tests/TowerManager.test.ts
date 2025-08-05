import { TowerManager, PlacementError } from '../systems/TowerManager';
import { TowerType } from '../entities/Tower';
import { GameMap } from '../map/GameMap';
import { TileType } from '../map/Tile';
import { ResourceManager } from '../resources/Resources';
import { Vector2D } from '../utils/Vector2D';
import { Enemy, EnemyType } from '../entities/Enemy';
import { EnemyFactory } from '../entities/EnemyFactory';

describe('TowerManager', () => {
  let towerManager: TowerManager;
  let gameMap: GameMap;
  let resourceManager: ResourceManager;

  beforeEach(() => {
    // Create a simple 5x5 map
    gameMap = new GameMap(5, 5, 32);
    
    // Set up some buildable and non-buildable tiles
    const mapConfig = {
      width: 5,
      height: 5,
      tileSize: 32,
      layout: [
        [TileType.GRASS, TileType.GRASS, TileType.STONE_PATH, TileType.GRASS, TileType.GRASS],
        [TileType.GRASS, TileType.GRASS, TileType.STONE_PATH, TileType.GRASS, TileType.GRASS],
        [TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH],
        [TileType.GRASS, TileType.GRASS, TileType.STONE_PATH, TileType.GRASS, TileType.GRASS],
        [TileType.GRASS, TileType.GRASS, TileType.STONE_PATH, TileType.GRASS, TileType.GRASS]
      ],
      paths: [],
      spawnPoints: [],
      endPoints: []
    };
    
    gameMap = GameMap.fromConfig(mapConfig);
    resourceManager = new ResourceManager({ gold: 1000, wood: 500, stone: 250 });
    towerManager = new TowerManager(gameMap, resourceManager);
  });

  describe('validateTowerPlacement', () => {
    it('should validate placement on buildable tile', () => {
      const tilePos = { x: 0, y: 0 }; // Grass tile - buildable
      const result = towerManager.validateTowerPlacement(tilePos, TowerType.ARCHER_TOWER);
      
      expect(result.valid).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('should reject placement on non-buildable tile', () => {
      const tilePos = { x: 2, y: 0 }; // Stone path - not buildable
      const result = towerManager.validateTowerPlacement(tilePos, TowerType.ARCHER_TOWER);
      
      expect(result.valid).toBe(false);
      expect(result.reason).toBe(PlacementError.NOT_BUILDABLE);
    });

    it('should reject placement out of bounds', () => {
      const tilePos = { x: 10, y: 10 }; // Out of 5x5 map
      const result = towerManager.validateTowerPlacement(tilePos, TowerType.ARCHER_TOWER);
      
      expect(result.valid).toBe(false);
      expect(result.reason).toBe(PlacementError.OUT_OF_BOUNDS);
    });

    it('should reject placement where tower already exists', () => {
      const tilePos = { x: 0, y: 0 };
      const worldPos = gameMap.tileToWorld(tilePos);
      
      // Place first tower
      towerManager.placeTower(worldPos, TowerType.ARCHER_TOWER);
      
      // Try to place second tower at same position
      const result = towerManager.validateTowerPlacement(tilePos, TowerType.CANNON_TOWER);
      
      expect(result.valid).toBe(false);
      expect(result.reason).toBe(PlacementError.TOWER_EXISTS);
    });
  });

  describe('placeTower', () => {
    it('should successfully place tower on valid position with sufficient resources', () => {
      const worldPos = { x: 16, y: 16 }; // Center of tile (0,0)
      const result = towerManager.placeTower(worldPos, TowerType.ARCHER_TOWER);
      
      expect(result.valid).toBe(true);
      expect(result.reason).toBeUndefined();
      
      // Check tower was added
      expect(towerManager.getTowerCount()).toBe(1);
      
      // Check resources were deducted
      const resources = resourceManager.getResources();
      expect(resources.gold).toBe(980); // 1000 - 20
      expect(resources.wood).toBe(490); // 500 - 10
    });

    it('should fail to place tower with insufficient resources', () => {
      // Set low resources
      resourceManager.setResources({ gold: 10, wood: 5, stone: 0 });
      
      const worldPos = { x: 16, y: 16 };
      const result = towerManager.placeTower(worldPos, TowerType.ARCHER_TOWER);
      
      expect(result.valid).toBe(false);
      expect(result.reason).toBe(PlacementError.INSUFFICIENT_RESOURCES);
      expect(towerManager.getTowerCount()).toBe(0);
    });

    it('should fail to place tower on invalid position', () => {
      const worldPos = { x: 80, y: 16 }; // Stone path position
      const result = towerManager.placeTower(worldPos, TowerType.ARCHER_TOWER);
      
      expect(result.valid).toBe(false);
      expect(result.reason).toBe(PlacementError.NOT_BUILDABLE);
      expect(towerManager.getTowerCount()).toBe(0);
    });

    it('should place tower at correct world position', () => {
      const worldPos = { x: 16, y: 16 };
      towerManager.placeTower(worldPos, TowerType.ARCHER_TOWER);
      
      const tower = towerManager.getTowerAtWorldPosition(worldPos);
      expect(tower).toBeDefined();
      expect(tower!.position).toEqual(worldPos);
      expect(tower!.type).toBe(TowerType.ARCHER_TOWER);
    });
  });

  describe('getTower operations', () => {
    let towerId: string;

    beforeEach(() => {
      const worldPos = { x: 16, y: 16 };
      towerManager.placeTower(worldPos, TowerType.ARCHER_TOWER);
      const tower = towerManager.getTowerAtWorldPosition(worldPos);
      towerId = tower!.id;
    });

    it('should get tower by ID', () => {
      const tower = towerManager.getTower(towerId);
      expect(tower).toBeDefined();
      expect(tower!.id).toBe(towerId);
    });

    it('should get tower at tile position', () => {
      const tilePos = { x: 0, y: 0 };
      const tower = towerManager.getTowerAtPosition(tilePos);
      expect(tower).toBeDefined();
      expect(tower!.id).toBe(towerId);
    });

    it('should get tower at world position', () => {
      const worldPos = { x: 16, y: 16 };
      const tower = towerManager.getTowerAtWorldPosition(worldPos);
      expect(tower).toBeDefined();
      expect(tower!.id).toBe(towerId);
    });

    it('should return undefined for non-existent tower', () => {
      expect(towerManager.getTower('non-existent')).toBeUndefined();
      expect(towerManager.getTowerAtPosition({ x: 1, y: 1 })).toBeUndefined();
      expect(towerManager.getTowerAtWorldPosition({ x: 48, y: 48 })).toBeUndefined();
    });
  });

  describe('removeTower', () => {
    let towerId: string;

    beforeEach(() => {
      const worldPos = { x: 16, y: 16 };
      towerManager.placeTower(worldPos, TowerType.ARCHER_TOWER);
      const tower = towerManager.getTowerAtWorldPosition(worldPos);
      towerId = tower!.id;
    });

    it('should successfully remove existing tower', () => {
      expect(towerManager.getTowerCount()).toBe(1);
      
      const result = towerManager.removeTower(towerId);
      expect(result).toBe(true);
      expect(towerManager.getTowerCount()).toBe(0);
      expect(towerManager.getTower(towerId)).toBeUndefined();
    });

    it('should fail to remove non-existent tower', () => {
      const result = towerManager.removeTower('non-existent');
      expect(result).toBe(false);
      expect(towerManager.getTowerCount()).toBe(1);
    });

    it('should allow placing tower at same position after removal', () => {
      const worldPos = { x: 16, y: 16 };
      
      towerManager.removeTower(towerId);
      const result = towerManager.placeTower(worldPos, TowerType.CANNON_TOWER);
      
      expect(result.valid).toBe(true);
      expect(towerManager.getTowerCount()).toBe(1);
      
      const newTower = towerManager.getTowerAtWorldPosition(worldPos);
      expect(newTower!.type).toBe(TowerType.CANNON_TOWER);
    });
  });

  describe('getAllTowers', () => {
    it('should return empty array when no towers', () => {
      expect(towerManager.getAllTowers()).toEqual([]);
    });

    it('should return all towers', () => {
      towerManager.placeTower({ x: 16, y: 16 }, TowerType.ARCHER_TOWER);
      towerManager.placeTower({ x: 48, y: 16 }, TowerType.CANNON_TOWER);
      
      const towers = towerManager.getAllTowers();
      expect(towers.length).toBe(2);
      expect(towers.map(t => t.type)).toContain(TowerType.ARCHER_TOWER);
      expect(towers.map(t => t.type)).toContain(TowerType.CANNON_TOWER);
    });
  });

  describe('getTowersInRange', () => {
    beforeEach(() => {
      towerManager.placeTower({ x: 16, y: 16 }, TowerType.ARCHER_TOWER);   // (0,0)
      towerManager.placeTower({ x: 48, y: 16 }, TowerType.CANNON_TOWER);   // (1,0)
      towerManager.placeTower({ x: 16, y: 144 }, TowerType.MAGIC_TOWER);   // (0,4)
    });

    it('should find towers within range', () => {
      const position = { x: 16, y: 16 };
      const towersInRange = towerManager.getTowersInRange(position, 50);
      
      expect(towersInRange.length).toBe(2); // Archer and Cannon towers
      expect(towersInRange.map(t => t.type)).toContain(TowerType.ARCHER_TOWER);
      expect(towersInRange.map(t => t.type)).toContain(TowerType.CANNON_TOWER);
    });

    it('should not find towers outside range', () => {
      const position = { x: 16, y: 16 };
      const towersInRange = towerManager.getTowersInRange(position, 20);
      
      expect(towersInRange.length).toBe(1); // Only Archer tower at exact position
      expect(towersInRange[0].type).toBe(TowerType.ARCHER_TOWER);
    });
  });

  describe('resource and cost operations', () => {
    it('should return correct placement cost', () => {
      const cost = towerManager.getPlacementCost(TowerType.ARCHER_TOWER);
      expect(cost).toEqual({ gold: 20, wood: 10 });
    });

    it('should check if player can afford tower', () => {
      expect(towerManager.canAffordTower(TowerType.ARCHER_TOWER)).toBe(true);
      
      resourceManager.setResources({ gold: 10, wood: 5, stone: 0 });
      expect(towerManager.canAffordTower(TowerType.ARCHER_TOWER)).toBe(false);
    });
  });

  describe('isValidPlacementPosition', () => {
    it('should return true for valid placement position', () => {
      const worldPos = { x: 16, y: 16 }; // Buildable grass tile
      expect(towerManager.isValidPlacementPosition(worldPos)).toBe(true);
    });

    it('should return false for invalid placement position', () => {
      const worldPos = { x: 80, y: 16 }; // Stone path tile
      expect(towerManager.isValidPlacementPosition(worldPos)).toBe(false);
    });
  });

  describe('getBuildablePositionsAround', () => {
    it('should find buildable positions around center', () => {
      const centerPos = { x: 80, y: 80 }; // Center of map
      const buildablePositions = towerManager.getBuildablePositionsAround(centerPos, 1);
      
      expect(buildablePositions.length).toBeGreaterThan(0);
      
      // All returned positions should be valid for placement
      buildablePositions.forEach(pos => {
        expect(towerManager.isValidPlacementPosition(pos)).toBe(true);
      });
    });

    it('should return empty array when no buildable positions', () => {
      const centerPos = { x: 80, y: 80 }; // Stone path area
      const buildablePositions = towerManager.getBuildablePositionsAround(centerPos, 0);
      
      expect(buildablePositions.length).toBe(0);
    });
  });

  describe('tower counting', () => {
    beforeEach(() => {
      towerManager.placeTower({ x: 16, y: 16 }, TowerType.ARCHER_TOWER);
      towerManager.placeTower({ x: 48, y: 16 }, TowerType.ARCHER_TOWER);
      towerManager.placeTower({ x: 16, y: 48 }, TowerType.CANNON_TOWER);
    });

    it('should count total towers', () => {
      expect(towerManager.getTowerCount()).toBe(3);
    });

    it('should count towers by type', () => {
      expect(towerManager.getTowerCountByType(TowerType.ARCHER_TOWER)).toBe(2);
      expect(towerManager.getTowerCountByType(TowerType.CANNON_TOWER)).toBe(1);
      expect(towerManager.getTowerCountByType(TowerType.MAGIC_TOWER)).toBe(0);
    });
  });

  describe('clear', () => {
    it('should clear all towers', () => {
      towerManager.placeTower({ x: 16, y: 16 }, TowerType.ARCHER_TOWER);
      towerManager.placeTower({ x: 48, y: 16 }, TowerType.CANNON_TOWER);
      
      expect(towerManager.getTowerCount()).toBe(2);
      
      towerManager.clear();
      
      expect(towerManager.getTowerCount()).toBe(0);
      expect(towerManager.getAllTowers()).toEqual([]);
    });
  });

  describe('update', () => {
    it('should update all towers', () => {
      towerManager.placeTower({ x: 16, y: 16 }, TowerType.ARCHER_TOWER);
      towerManager.placeTower({ x: 48, y: 16 }, TowerType.CANNON_TOWER);
      
      // Mock the update method
      const towers = towerManager.getAllTowers();
      const updateSpy1 = vi.spyOn(towers[0], 'update');
      const updateSpy2 = vi.spyOn(towers[1], 'update');
      
      towerManager.update(16.67); // ~60 FPS
      
      expect(updateSpy1).toHaveBeenCalledWith(16.67);
      expect(updateSpy2).toHaveBeenCalledWith(16.67);
    });

    it('should process tower combat with enemies', () => {
      towerManager.placeTower({ x: 16, y: 16 }, TowerType.ARCHER_TOWER);
      const enemies = [
        EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 50, y: 16 }) // In range
      ];
      
      const tower = towerManager.getAllTowers()[0];
      expect(tower.target).toBeNull();
      
      towerManager.update(16.67, enemies, 1000);
      
      expect(tower.target).toBe(enemies[0]);
    });

    it('should create projectiles when towers attack', () => {
      towerManager.placeTower({ x: 16, y: 16 }, TowerType.ARCHER_TOWER);
      const enemies = [
        EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 50, y: 16 })
      ];
      
      expect(towerManager.getActiveProjectiles().length).toBe(0);
      
      towerManager.update(16.67, enemies, 1000);
      
      expect(towerManager.getActiveProjectiles().length).toBe(1);
    });
  });

  describe('combat system integration', () => {
    let enemies: Enemy[];

    beforeEach(() => {
      towerManager.placeTower({ x: 16, y: 16 }, TowerType.ARCHER_TOWER);
      enemies = [
        EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 50, y: 16 }),
        EnemyFactory.createEnemy(EnemyType.KNIGHT, { x: 200, y: 16 }) // Out of range
      ];
    });

    it('should get combat system', () => {
      const combatSystem = towerManager.getCombatSystem();
      expect(combatSystem).toBeDefined();
    });

    it('should get active projectiles', () => {
      towerManager.update(16.67, enemies, 1000);
      
      const projectiles = towerManager.getActiveProjectiles();
      expect(projectiles.length).toBe(1);
      expect(projectiles[0].target).toBe(enemies[0]);
    });

    it('should clear projectiles', () => {
      towerManager.update(16.67, enemies, 1000);
      expect(towerManager.getActiveProjectiles().length).toBe(1);
      
      towerManager.clearProjectiles();
      expect(towerManager.getActiveProjectiles().length).toBe(0);
    });

    it('should target enemies within range only', () => {
      towerManager.update(16.67, enemies, 1000);
      
      const tower = towerManager.getAllTowers()[0];
      expect(tower.target).toBe(enemies[0]); // Should target the in-range enemy
      expect(tower.target).not.toBe(enemies[1]); // Should not target out-of-range enemy
    });

    it('should handle multiple towers attacking different targets', () => {
      towerManager.placeTower({ x: 48, y: 16 }, TowerType.CANNON_TOWER);
      
      const moreEnemies = [
        ...enemies,
        EnemyFactory.createEnemy(EnemyType.CAVALRY, { x: 80, y: 16 }) // Near second tower
      ];
      
      towerManager.update(16.67, moreEnemies, 1000);
      
      const towers = towerManager.getAllTowers();
      expect(towers[0].target).toBeDefined();
      expect(towers[1].target).toBeDefined();
      
      // Both towers should be able to attack and create projectiles
      expect(towerManager.getActiveProjectiles().length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('targeting strategy', () => {
    it('should set tower targeting strategy', () => {
      towerManager.placeTower({ x: 16, y: 16 }, TowerType.ARCHER_TOWER);
      const tower = towerManager.getAllTowers()[0];
      
      const result = towerManager.setTowerTargetingStrategy(tower.id, 'closest' as any);
      expect(result).toBe(true);
    });

    it('should fail to set strategy for non-existent tower', () => {
      const result = towerManager.setTowerTargetingStrategy('non-existent', 'closest' as any);
      expect(result).toBe(false);
    });
  });
});