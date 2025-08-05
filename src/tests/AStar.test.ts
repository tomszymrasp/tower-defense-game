import { AStar } from '../pathfinding/AStar';
import { GameMap } from '../map/GameMap';
import { TileType, TileFactory } from '../map/Tile';

describe('AStar', () => {
  let gameMap: GameMap;
  let aStar: AStar;

  beforeEach(() => {
    // Create a simple 5x5 test map
    gameMap = new GameMap(5, 5, 32);
    
    // Set up a map with paths and obstacles
    // Row 0: all paths
    for (let x = 0; x < 5; x++) {
      gameMap.setTile(x, 0, TileFactory.createTile(TileType.STONE_PATH, x, 0));
    }
    
    // Row 1: path with obstacles
    gameMap.setTile(0, 1, TileFactory.createTile(TileType.STONE_PATH, 0, 1));
    gameMap.setTile(1, 1, TileFactory.createTile(TileType.CASTLE_WALL, 1, 1));
    gameMap.setTile(2, 1, TileFactory.createTile(TileType.CASTLE_WALL, 2, 1));
    gameMap.setTile(3, 1, TileFactory.createTile(TileType.CASTLE_WALL, 3, 1));
    gameMap.setTile(4, 1, TileFactory.createTile(TileType.STONE_PATH, 4, 1));
    
    // Row 2: mixed
    gameMap.setTile(0, 2, TileFactory.createTile(TileType.STONE_PATH, 0, 2));
    gameMap.setTile(1, 2, TileFactory.createTile(TileType.STONE_PATH, 1, 2));
    gameMap.setTile(2, 2, TileFactory.createTile(TileType.STONE_PATH, 2, 2));
    gameMap.setTile(3, 2, TileFactory.createTile(TileType.CASTLE_WALL, 3, 2));
    gameMap.setTile(4, 2, TileFactory.createTile(TileType.STONE_PATH, 4, 2));
    
    // Row 3: mixed
    gameMap.setTile(0, 3, TileFactory.createTile(TileType.STONE_PATH, 0, 3));
    gameMap.setTile(1, 3, TileFactory.createTile(TileType.CASTLE_WALL, 1, 3));
    gameMap.setTile(2, 3, TileFactory.createTile(TileType.STONE_PATH, 2, 3));
    gameMap.setTile(3, 3, TileFactory.createTile(TileType.CASTLE_WALL, 3, 3));
    gameMap.setTile(4, 3, TileFactory.createTile(TileType.STONE_PATH, 4, 3));
    
    // Row 4: all paths
    for (let x = 0; x < 5; x++) {
      gameMap.setTile(x, 4, TileFactory.createTile(TileType.STONE_PATH, x, 4));
    }
    
    aStar = new AStar(gameMap);
  });

  describe('findPath', () => {
    it('should find a direct path when no obstacles', () => {
      const startTile = { x: 0, y: 0 };
      const endTile = { x: 2, y: 0 };
      const start = gameMap.tileToWorld(startTile);
      const end = gameMap.tileToWorld(endTile);
      
      const path = aStar.findPath(start, end);
      
      expect(path.length).toBeGreaterThan(0);
      expect(path[0]).toEqual(start);
      expect(path[path.length - 1]).toEqual(end);
    });

    it('should find path around obstacles', () => {
      const startTile = { x: 0, y: 1 };
      const endTile = { x: 4, y: 1 };
      const start = gameMap.tileToWorld(startTile);
      const end = gameMap.tileToWorld(endTile);
      
      const path = aStar.findPath(start, end);
      
      expect(path.length).toBeGreaterThan(0);
      expect(path[0]).toEqual(start);
      expect(path[path.length - 1]).toEqual(end);
      
      // Path should be longer than direct distance due to obstacles
      expect(path.length).toBeGreaterThan(3);
    });

    it('should return empty path when no path exists', () => {
      // Create a completely blocked map
      const blockedMap = new GameMap(3, 3, 32);
      
      // Set up blocked scenario - surround target with walls
      blockedMap.setTile(0, 0, TileFactory.createTile(TileType.STONE_PATH, 0, 0));
      blockedMap.setTile(1, 0, TileFactory.createTile(TileType.CASTLE_WALL, 1, 0));
      blockedMap.setTile(2, 0, TileFactory.createTile(TileType.STONE_PATH, 2, 0));
      
      blockedMap.setTile(0, 1, TileFactory.createTile(TileType.CASTLE_WALL, 0, 1));
      blockedMap.setTile(1, 1, TileFactory.createTile(TileType.CASTLE_WALL, 1, 1));
      blockedMap.setTile(2, 1, TileFactory.createTile(TileType.CASTLE_WALL, 2, 1));
      
      blockedMap.setTile(0, 2, TileFactory.createTile(TileType.STONE_PATH, 0, 2));
      blockedMap.setTile(1, 2, TileFactory.createTile(TileType.CASTLE_WALL, 1, 2));
      blockedMap.setTile(2, 2, TileFactory.createTile(TileType.STONE_PATH, 2, 2));
      
      const blockedAStar = new AStar(blockedMap);
      
      const startTile = { x: 0, y: 0 };
      const endTile = { x: 2, y: 2 };
      const start = blockedMap.tileToWorld(startTile);
      const end = blockedMap.tileToWorld(endTile);
      
      const path = blockedAStar.findPath(start, end);
      
      expect(path).toEqual([]);
    });

    it('should return empty path for invalid coordinates', () => {
      const start = { x: -1, y: 0 };
      const end = { x: 2, y: 0 };
      
      const path = aStar.findPath(start, end);
      
      expect(path).toEqual([]);
    });

    it('should return empty path when target is not walkable', () => {
      const startTile = { x: 0, y: 0 };
      const endTile = { x: 1, y: 1 }; // Wall tile
      const start = gameMap.tileToWorld(startTile);
      const end = gameMap.tileToWorld(endTile);
      
      const path = aStar.findPath(start, end);
      
      expect(path).toEqual([]);
    });

    it('should handle world coordinates correctly', () => {
      const startWorld = gameMap.tileToWorld({ x: 0, y: 0 });
      const endWorld = gameMap.tileToWorld({ x: 2, y: 0 });
      
      const path = aStar.findPath(startWorld, endWorld);
      
      expect(path.length).toBeGreaterThan(0);
      expect(path[0]).toEqual(startWorld);
      expect(path[path.length - 1]).toEqual(endWorld);
    });
  });

  describe('updateGrid', () => {
    it('should update pathfinding grid when map changes', () => {
      const start = { x: 0, y: 1 };
      const end = { x: 4, y: 1 };
      
      // Find initial path
      const initialPath = aStar.findPath(start, end);
      expect(initialPath.length).toBeGreaterThan(0);
      
      // Modify map to block more tiles
      gameMap.setTile(0, 2, TileFactory.createTile(TileType.CASTLE_WALL, 0, 2));
      gameMap.setTile(1, 0, TileFactory.createTile(TileType.CASTLE_WALL, 1, 0));
      
      // Update grid and find path again
      aStar.updateGrid();
      const newPath = aStar.findPath(start, end);
      
      // Path should still exist but potentially be different
      expect(newPath.length).toBeGreaterThan(0);
    });
  });

  describe('performance', () => {
    it('should find path efficiently on larger maps', () => {
      // Create a larger 20x20 map
      const largeMap = new GameMap(20, 20, 32);
      
      // Fill with walkable paths
      for (let y = 0; y < 20; y++) {
        for (let x = 0; x < 20; x++) {
          largeMap.setTile(x, y, TileFactory.createTile(TileType.STONE_PATH, x, y));
        }
      }
      
      // Add some obstacles
      for (let i = 5; i < 15; i++) {
        largeMap.setTile(i, 10, TileFactory.createTile(TileType.CASTLE_WALL, i, 10));
      }
      
      const largeAStar = new AStar(largeMap);
      
      const startTile = { x: 0, y: 0 };
      const endTile = { x: 19, y: 19 };
      const start = largeMap.tileToWorld(startTile);
      const end = largeMap.tileToWorld(endTile);
      
      const startTime = performance.now();
      const path = largeAStar.findPath(start, end);
      const endTime = performance.now();
      
      expect(path.length).toBeGreaterThan(0);
      expect(endTime - startTime).toBeLessThan(100); // Should complete within 100ms
    });

    it('should handle multiple pathfinding requests efficiently', () => {
      const requests = [
        { startTile: { x: 0, y: 0 }, endTile: { x: 4, y: 0 } }, // Row 0: all walkable
        { startTile: { x: 0, y: 4 }, endTile: { x: 4, y: 4 } }, // Row 4: all walkable
        { startTile: { x: 0, y: 2 }, endTile: { x: 2, y: 2 } }, // Row 2: walkable path
        { startTile: { x: 0, y: 3 }, endTile: { x: 2, y: 3 } }  // Row 3: walkable path
      ];
      
      const startTime = performance.now();
      
      const paths = requests.map(req => {
        const start = gameMap.tileToWorld(req.startTile);
        const end = gameMap.tileToWorld(req.endTile);
        return aStar.findPath(start, end);
      });
      
      const endTime = performance.now();
      
      // All paths should be found
      paths.forEach(path => {
        expect(path.length).toBeGreaterThan(0);
      });
      
      expect(endTime - startTime).toBeLessThan(50); // Should complete within 50ms
    });
  });

  describe('path accuracy', () => {
    it('should find optimal path length', () => {
      const startTile = { x: 0, y: 0 };
      const endTile = { x: 2, y: 0 };
      const start = gameMap.tileToWorld(startTile);
      const end = gameMap.tileToWorld(endTile);
      
      const path = aStar.findPath(start, end);
      
      // For a straight line path, should have 3 points (start, middle, end)
      expect(path.length).toBe(3);
    });

    it('should prefer shorter paths when multiple options exist', () => {
      // Create a map where there are multiple paths of different lengths
      const pathMap = new GameMap(5, 5, 32);
      
      // Set up a scenario with multiple path options
      // Row 0: all paths
      for (let x = 0; x < 5; x++) {
        pathMap.setTile(x, 0, TileFactory.createTile(TileType.STONE_PATH, x, 0));
      }
      
      // Row 1: blocked except middle
      pathMap.setTile(0, 1, TileFactory.createTile(TileType.CASTLE_WALL, 0, 1));
      pathMap.setTile(1, 1, TileFactory.createTile(TileType.CASTLE_WALL, 1, 1));
      pathMap.setTile(2, 1, TileFactory.createTile(TileType.STONE_PATH, 2, 1));
      pathMap.setTile(3, 1, TileFactory.createTile(TileType.CASTLE_WALL, 3, 1));
      pathMap.setTile(4, 1, TileFactory.createTile(TileType.CASTLE_WALL, 4, 1));
      
      // Rows 2-4: all paths
      for (let y = 2; y < 5; y++) {
        for (let x = 0; x < 5; x++) {
          pathMap.setTile(x, y, TileFactory.createTile(TileType.STONE_PATH, x, y));
        }
      }
      
      const pathAStar = new AStar(pathMap);
      
      const startTile = { x: 0, y: 0 };
      const endTile = { x: 4, y: 0 };
      const start = pathMap.tileToWorld(startTile);
      const end = pathMap.tileToWorld(endTile);
      
      const path = pathAStar.findPath(start, end);
      
      expect(path.length).toBeGreaterThan(0);
      
      // Calculate path length
      let totalDistance = 0;
      for (let i = 1; i < path.length; i++) {
        const dx = path[i].x - path[i-1].x;
        const dy = path[i].y - path[i-1].y;
        totalDistance += Math.sqrt(dx * dx + dy * dy);
      }
      
      // Should find a reasonably short path
      expect(totalDistance).toBeLessThan(200); // Reasonable threshold for 5x5 map
    });
  });
});