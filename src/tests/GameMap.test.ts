import { describe, it, expect, beforeEach } from 'vitest';
import { GameMap, MapConfig, Path } from '../map/GameMap';
import { TileType, TileFactory } from '../map/Tile';
import { Vector2D } from '../utils/Vector2D';

describe('GameMap', () => {
  let gameMap: GameMap;
  const mapWidth = 10;
  const mapHeight = 8;
  const tileSize = 32;

  beforeEach(() => {
    gameMap = new GameMap(mapWidth, mapHeight, tileSize);
  });

  describe('Constructor and Basic Properties', () => {
    it('should create a map with correct dimensions', () => {
      expect(gameMap.width).toBe(mapWidth);
      expect(gameMap.height).toBe(mapHeight);
      expect(gameMap.tileSize).toBe(tileSize);
    });

    it('should initialize with grass tiles by default', () => {
      const tile = gameMap.getTile(0, 0);
      expect(tile).not.toBeNull();
      expect(tile!.type).toBe(TileType.GRASS);
      expect(tile!.buildable).toBe(true);
      expect(tile!.walkable).toBe(false);
    });
  });

  describe('Tile Access and Validation', () => {
    it('should get and set tiles correctly', () => {
      const stoneTile = TileFactory.createTile(TileType.STONE_PATH, 5, 3);
      const success = gameMap.setTile(5, 3, stoneTile);
      
      expect(success).toBe(true);
      const retrievedTile = gameMap.getTile(5, 3);
      expect(retrievedTile).toEqual(stoneTile);
    });

    it('should return null for invalid coordinates', () => {
      expect(gameMap.getTile(-1, 0)).toBeNull();
      expect(gameMap.getTile(0, -1)).toBeNull();
      expect(gameMap.getTile(mapWidth, 0)).toBeNull();
      expect(gameMap.getTile(0, mapHeight)).toBeNull();
    });

    it('should validate coordinates correctly', () => {
      expect(gameMap.isValidCoordinate(0, 0)).toBe(true);
      expect(gameMap.isValidCoordinate(mapWidth - 1, mapHeight - 1)).toBe(true);
      expect(gameMap.isValidCoordinate(-1, 0)).toBe(false);
      expect(gameMap.isValidCoordinate(mapWidth, 0)).toBe(false);
    });

    it('should not set tiles at invalid coordinates', () => {
      const tile = TileFactory.createTile(TileType.STONE_PATH, -1, -1);
      const success = gameMap.setTile(-1, -1, tile);
      expect(success).toBe(false);
    });
  });

  describe('Buildable and Walkable Checks', () => {
    beforeEach(() => {
      // Set up different tile types for testing
      gameMap.setTile(0, 0, TileFactory.createTile(TileType.GRASS, 0, 0));
      gameMap.setTile(1, 0, TileFactory.createTile(TileType.STONE_PATH, 1, 0));
      gameMap.setTile(2, 0, TileFactory.createTile(TileType.CASTLE_WALL, 2, 0));
      gameMap.setTile(3, 0, TileFactory.createTile(TileType.WATER, 3, 0));
    });

    it('should correctly identify buildable tiles', () => {
      expect(gameMap.isBuildable(0, 0)).toBe(true);  // Grass
      expect(gameMap.isBuildable(1, 0)).toBe(false); // Stone path
      expect(gameMap.isBuildable(2, 0)).toBe(false); // Castle wall
      expect(gameMap.isBuildable(3, 0)).toBe(false); // Water
    });

    it('should correctly identify walkable tiles', () => {
      expect(gameMap.isWalkable(0, 0)).toBe(false); // Grass
      expect(gameMap.isWalkable(1, 0)).toBe(true);  // Stone path
      expect(gameMap.isWalkable(2, 0)).toBe(false); // Castle wall
      expect(gameMap.isWalkable(3, 0)).toBe(false); // Water
    });

    it('should return false for invalid coordinates', () => {
      expect(gameMap.isBuildable(-1, 0)).toBe(false);
      expect(gameMap.isWalkable(-1, 0)).toBe(false);
    });
  });

  describe('Coordinate Conversion', () => {
    it('should convert world coordinates to tile coordinates', () => {
      const worldPos: Vector2D = { x: 96, y: 64 }; // 3 * 32, 2 * 32
      const tilePos = gameMap.worldToTile(worldPos);
      expect(tilePos).toEqual({ x: 3, y: 2 });
    });

    it('should convert tile coordinates to world coordinates', () => {
      const tilePos: Vector2D = { x: 3, y: 2 };
      const worldPos = gameMap.tileToWorld(tilePos);
      expect(worldPos).toEqual({ x: 112, y: 80 }); // 3*32+16, 2*32+16 (center of tile)
    });

    it('should handle edge cases in coordinate conversion', () => {
      const worldPos: Vector2D = { x: 0, y: 0 };
      const tilePos = gameMap.worldToTile(worldPos);
      expect(tilePos).toEqual({ x: 0, y: 0 });

      const backToWorld = gameMap.tileToWorld(tilePos);
      expect(backToWorld).toEqual({ x: 16, y: 16 }); // Center of first tile
    });
  });

  describe('Neighbor Finding', () => {
    it('should find all neighbors for a center tile', () => {
      const neighbors = gameMap.getNeighbors(5, 4);
      expect(neighbors).toHaveLength(4);
      
      const positions = neighbors.map(tile => ({ x: tile.x, y: tile.y }));
      expect(positions).toContainEqual({ x: 5, y: 3 }); // North
      expect(positions).toContainEqual({ x: 6, y: 4 }); // East
      expect(positions).toContainEqual({ x: 5, y: 5 }); // South
      expect(positions).toContainEqual({ x: 4, y: 4 }); // West
    });

    it('should find fewer neighbors for edge tiles', () => {
      const cornersNeighbors = gameMap.getNeighbors(0, 0);
      expect(cornersNeighbors).toHaveLength(2); // Only East and South

      const edgeNeighbors = gameMap.getNeighbors(0, 4);
      expect(edgeNeighbors).toHaveLength(3); // North, East, South
    });
  });

  describe('Tile Type Queries', () => {
    beforeEach(() => {
      // Create a small pattern
      gameMap.setTile(0, 0, TileFactory.createTile(TileType.STONE_PATH, 0, 0));
      gameMap.setTile(1, 0, TileFactory.createTile(TileType.STONE_PATH, 1, 0));
      gameMap.setTile(2, 0, TileFactory.createTile(TileType.CASTLE_WALL, 2, 0));
    });

    it('should find tiles by type', () => {
      const stoneTiles = gameMap.getTilesByType(TileType.STONE_PATH);
      expect(stoneTiles).toHaveLength(2);
      expect(stoneTiles[0].x).toBe(0);
      expect(stoneTiles[1].x).toBe(1);

      const wallTiles = gameMap.getTilesByType(TileType.CASTLE_WALL);
      expect(wallTiles).toHaveLength(1);
      expect(wallTiles[0].x).toBe(2);
    });

    it('should return empty array for non-existent tile types', () => {
      const waterTiles = gameMap.getTilesByType(TileType.WATER);
      expect(waterTiles).toHaveLength(0);
    });
  });
});

describe('GameMap.fromConfig', () => {
  const sampleConfig: MapConfig = {
    width: 3,
    height: 3,
    tileSize: 32,
    layout: [
      [TileType.GRASS, TileType.STONE_PATH, TileType.GRASS],
      [TileType.GRASS, TileType.STONE_PATH, TileType.GRASS],
      [TileType.GRASS, TileType.STONE_PATH, TileType.GRASS]
    ],
    paths: [
      {
        waypoints: [{ x: 1, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 2 }],
        difficulty: 1
      }
    ],
    spawnPoints: [{ x: 1, y: 0 }],
    endPoints: [{ x: 1, y: 2 }]
  };

  it('should create map from valid configuration', () => {
    const map = GameMap.fromConfig(sampleConfig);
    
    expect(map.width).toBe(3);
    expect(map.height).toBe(3);
    expect(map.tileSize).toBe(32);
    
    // Check tile layout
    expect(map.getTile(0, 0)!.type).toBe(TileType.GRASS);
    expect(map.getTile(1, 0)!.type).toBe(TileType.STONE_PATH);
    expect(map.getTile(1, 1)!.type).toBe(TileType.STONE_PATH);
    
    // Check paths and spawn points
    expect(map.getPaths()).toHaveLength(1);
    expect(map.getSpawnPoints()).toHaveLength(1);
    expect(map.getEndPoints()).toHaveLength(1);
  });

  it('should throw error for invalid layout dimensions', () => {
    const invalidConfig = {
      ...sampleConfig,
      layout: [
        [TileType.GRASS, TileType.STONE_PATH], // Wrong width
        [TileType.GRASS, TileType.STONE_PATH],
        [TileType.GRASS, TileType.STONE_PATH]
      ]
    };

    expect(() => GameMap.fromConfig(invalidConfig)).toThrow();
  });

  it('should throw error for mismatched height', () => {
    const invalidConfig = {
      ...sampleConfig,
      height: 4, // Doesn't match layout height
      layout: sampleConfig.layout
    };

    expect(() => GameMap.fromConfig(invalidConfig)).toThrow();
  });
});