import { PathfindingSystem, PathfindingResult, PathFollower } from '../pathfinding/PathfindingSystem';
import { GameMap } from '../map/GameMap';
import { TileType, TileFactory } from '../map/Tile';

describe('PathfindingSystem', () => {
  let gameMap: GameMap;
  let pathfindingSystem: PathfindingSystem;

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

    pathfindingSystem = new PathfindingSystem(gameMap);
  });

  describe('findPath', () => {
    it('should return valid pathfinding result for successful path', () => {
      const startTile = { x: 0, y: 0 };
      const endTile = { x: 2, y: 0 };
      const start = gameMap.tileToWorld(startTile);
      const end = gameMap.tileToWorld(endTile);

      const result: PathfindingResult = pathfindingSystem.findPath(start, end);

      expect(result.valid).toBe(true);
      expect(result.path.length).toBeGreaterThan(0);
      expect(result.distance).toBeGreaterThan(0);
      expect(result.path[0]).toEqual(start);
      expect(result.path[result.path.length - 1]).toEqual(end);
    });

    it('should return invalid result when no path exists', () => {
      // Create a completely blocked scenario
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

      const blockedSystem = new PathfindingSystem(blockedMap);

      const startTile = { x: 0, y: 0 };
      const endTile = { x: 2, y: 2 };
      const start = blockedMap.tileToWorld(startTile);
      const end = blockedMap.tileToWorld(endTile);

      const result = blockedSystem.findPath(start, end);

      expect(result.valid).toBe(false);
      expect(result.path).toEqual([]);
      expect(result.distance).toBe(0);
    });

    it('should calculate correct path distance', () => {
      const startTile = { x: 0, y: 0 };
      const endTile = { x: 2, y: 0 };
      const start = gameMap.tileToWorld(startTile);
      const end = gameMap.tileToWorld(endTile);

      const result = pathfindingSystem.findPath(start, end);

      expect(result.distance).toBeGreaterThan(0);

      // Manually calculate expected distance
      let expectedDistance = 0;
      for (let i = 1; i < result.path.length; i++) {
        const dx = result.path[i].x - result.path[i - 1].x;
        const dy = result.path[i].y - result.path[i - 1].y;
        expectedDistance += Math.sqrt(dx * dx + dy * dy);
      }

      expect(result.distance).toBeCloseTo(expectedDistance, 2);
    });
  });

  describe('createPathFollower', () => {
    it('should create path follower with valid waypoints', () => {
      const waypoints = [
        { x: 0, y: 0 },
        { x: 32, y: 0 },
        { x: 64, y: 0 }
      ];

      const follower = pathfindingSystem.createPathFollower(waypoints);

      expect(follower.currentPath).toEqual(waypoints);
      expect(follower.currentWaypointIndex).toBe(0);
      expect(follower.targetPosition).toEqual(waypoints[0]);
      expect(follower.isFollowingPath).toBe(true);
    });

    it('should create inactive follower with empty waypoints', () => {
      const follower = pathfindingSystem.createPathFollower([]);

      expect(follower.currentPath).toEqual([]);
      expect(follower.currentWaypointIndex).toBe(0);
      expect(follower.targetPosition).toBeNull();
      expect(follower.isFollowingPath).toBe(false);
    });
  });

  describe('updatePathFollower', () => {
    it('should move entity towards current waypoint', () => {
      const waypoints = [
        { x: 0, y: 0 },
        { x: 100, y: 0 }
      ];

      const follower = pathfindingSystem.createPathFollower(waypoints);
      const currentPosition = { x: 0, y: 0 };
      const speed = 50; // pixels per second
      const deltaTime = 0.1; // 100ms

      const newPosition = pathfindingSystem.updatePathFollower(
        follower, currentPosition, speed, deltaTime
      );

      expect(newPosition.x).toBeGreaterThan(currentPosition.x);
      expect(newPosition.y).toBe(currentPosition.y);
      expect(newPosition.x).toBeCloseTo(5, 1); // 50 * 0.1 = 5 pixels moved
    });

    it('should advance to next waypoint when current is reached', () => {
      const waypoints = [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 20, y: 0 }
      ];

      const follower = pathfindingSystem.createPathFollower(waypoints);
      // Start very close to the first waypoint so we can reach it
      const currentPosition = { x: 0.5, y: 0 };
      const speed = 50;
      const deltaTime = 0.1; // Will move 5 pixels, easily reaching the first waypoint

      const newPosition = pathfindingSystem.updatePathFollower(
        follower, currentPosition, speed, deltaTime
      );

      // Should have moved past first waypoint and be targeting second
      expect(follower.currentWaypointIndex).toBe(1);
      expect(follower.targetPosition).toEqual(waypoints[1]);
    });

    it('should stop following when reaching final waypoint', () => {
      const waypoints = [
        { x: 0, y: 0 },
        { x: 10, y: 0 }
      ];

      const follower = pathfindingSystem.createPathFollower(waypoints);
      // Start very close to the first waypoint so we can reach it
      const currentPosition = { x: 0.5, y: 0 };
      const speed = 50;
      const deltaTime = 0.1; // Will move 5 pixels, easily reaching the first waypoint

      // First update should advance to the second waypoint
      pathfindingSystem.updatePathFollower(follower, currentPosition, speed, deltaTime);

      // Now we should be targeting the second (final) waypoint
      expect(follower.currentWaypointIndex).toBe(1);
      expect(follower.targetPosition).toEqual(waypoints[1]);

      // Move close to the final waypoint
      const nearFinalPosition = { x: 9.5, y: 0 };
      const finalPosition = pathfindingSystem.updatePathFollower(
        follower, nearFinalPosition, speed, deltaTime
      );

      expect(follower.isFollowingPath).toBe(false);
      expect(follower.targetPosition).toBeNull();
      expect(finalPosition).toEqual(waypoints[waypoints.length - 1]);
    });

    it('should return current position when not following path', () => {
      const follower: PathFollower = {
        currentPath: [],
        currentWaypointIndex: 0,
        targetPosition: null,
        isFollowingPath: false
      };

      const currentPosition = { x: 50, y: 50 };
      const speed = 100;
      const deltaTime = 0.1;

      const newPosition = pathfindingSystem.updatePathFollower(
        follower, currentPosition, speed, deltaTime
      );

      expect(newPosition).toEqual(currentPosition);
    });
  });

  describe('validatePath', () => {
    it('should return true for valid walkable path', () => {
      const path = [
        gameMap.tileToWorld({ x: 0, y: 0 }),
        gameMap.tileToWorld({ x: 1, y: 0 }),
        gameMap.tileToWorld({ x: 2, y: 0 })
      ];

      const isValid = pathfindingSystem.validatePath(path);

      expect(isValid).toBe(true);
    });

    it('should return false for path containing non-walkable tiles', () => {
      const path = [
        gameMap.tileToWorld({ x: 0, y: 0 }),
        gameMap.tileToWorld({ x: 1, y: 1 }), // Wall tile
        gameMap.tileToWorld({ x: 2, y: 0 })
      ];

      const isValid = pathfindingSystem.validatePath(path);

      expect(isValid).toBe(false);
    });

    it('should return true for empty path', () => {
      const isValid = pathfindingSystem.validatePath([]);

      expect(isValid).toBe(true);
    });
  });

  describe('optimizePath', () => {
    it('should remove unnecessary waypoints from straight line', () => {
      const path = [
        { x: 0, y: 0 },
        { x: 32, y: 0 },
        { x: 64, y: 0 },
        { x: 96, y: 0 }
      ];

      const optimized = pathfindingSystem.optimizePath(path);

      // Should keep only start and end points for straight line
      expect(optimized.length).toBeLessThan(path.length);
      expect(optimized[0]).toEqual(path[0]);
      expect(optimized[optimized.length - 1]).toEqual(path[path.length - 1]);
    });

    it('should keep necessary waypoints around obstacles', () => {
      // Create a path that goes around an obstacle
      const path = [
        gameMap.tileToWorld({ x: 0, y: 1 }),
        gameMap.tileToWorld({ x: 0, y: 0 }),
        gameMap.tileToWorld({ x: 1, y: 0 }),
        gameMap.tileToWorld({ x: 2, y: 0 }),
        gameMap.tileToWorld({ x: 3, y: 0 }),
        gameMap.tileToWorld({ x: 4, y: 0 }),
        gameMap.tileToWorld({ x: 4, y: 1 })
      ];

      const optimized = pathfindingSystem.optimizePath(path);

      expect(optimized.length).toBeGreaterThanOrEqual(2); // Should keep at least start and end
      expect(optimized[0]).toEqual(path[0]);
      expect(optimized[optimized.length - 1]).toEqual(path[path.length - 1]);
    });

    it('should handle short paths correctly', () => {
      const shortPath = [
        { x: 0, y: 0 },
        { x: 32, y: 0 }
      ];

      const optimized = pathfindingSystem.optimizePath(shortPath);

      expect(optimized).toEqual(shortPath);
    });

    it('should handle single point path', () => {
      const singlePoint = [{ x: 0, y: 0 }];

      const optimized = pathfindingSystem.optimizePath(singlePoint);

      expect(optimized).toEqual(singlePoint);
    });
  });

  describe('getNextPositionOnPath', () => {
    it('should move towards target at correct speed', () => {
      const currentPosition = { x: 0, y: 0 };
      const targetPosition = { x: 100, y: 0 };
      const speed = 50; // pixels per second
      const deltaTime = 0.2; // 200ms

      const nextPosition = pathfindingSystem.getNextPositionOnPath(
        currentPosition, targetPosition, speed, deltaTime
      );

      expect(nextPosition.x).toBeCloseTo(10, 1); // 50 * 0.2 = 10 pixels
      expect(nextPosition.y).toBe(0);
    });

    it('should return target position when close enough', () => {
      const currentPosition = { x: 95, y: 0 };
      const targetPosition = { x: 100, y: 0 };
      const speed = 50;
      const deltaTime = 0.2; // Would move 10 pixels, but only 5 needed

      const nextPosition = pathfindingSystem.getNextPositionOnPath(
        currentPosition, targetPosition, speed, deltaTime
      );

      expect(nextPosition).toEqual(targetPosition);
    });

    it('should handle diagonal movement correctly', () => {
      const currentPosition = { x: 0, y: 0 };
      const targetPosition = { x: 30, y: 40 }; // 3-4-5 triangle, distance = 50
      const speed = 25; // Half the distance
      const deltaTime = 1;

      const nextPosition = pathfindingSystem.getNextPositionOnPath(
        currentPosition, targetPosition, speed, deltaTime
      );

      // Should move halfway to target
      expect(nextPosition.x).toBeCloseTo(15, 1);
      expect(nextPosition.y).toBeCloseTo(20, 1);
    });
  });

  describe('updateMap', () => {
    it('should update pathfinding when map changes', () => {
      const start = { x: 0, y: 1 };
      const end = { x: 4, y: 1 };

      // Find initial path
      const initialResult = pathfindingSystem.findPath(start, end);
      expect(initialResult.valid).toBe(true);

      // Modify map
      gameMap.setTile(0, 2, TileFactory.createTile(TileType.CASTLE_WALL, 0, 2));

      // Update pathfinding system
      pathfindingSystem.updateMap();

      // Should still be able to find a path (though it might be different)
      const newResult = pathfindingSystem.findPath(start, end);
      expect(newResult.valid).toBe(true);
    });
  });

  describe('performance', () => {
    it('should handle multiple pathfinding operations efficiently', () => {
      const operations = [
        () => pathfindingSystem.findPath({ x: 0, y: 0 }, { x: 4, y: 4 }),
        () => pathfindingSystem.validatePath([
          gameMap.tileToWorld({ x: 0, y: 0 }),
          gameMap.tileToWorld({ x: 1, y: 0 })
        ]),
        () => pathfindingSystem.optimizePath([
          { x: 0, y: 0 }, { x: 32, y: 0 }, { x: 64, y: 0 }
        ])
      ];

      const startTime = performance.now();

      // Perform multiple operations
      for (let i = 0; i < 10; i++) {
        operations.forEach(op => op());
      }

      const endTime = performance.now();

      expect(endTime - startTime).toBeLessThan(100); // Should complete within 100ms
    });

    it('should handle path follower updates efficiently', () => {
      const waypoints = Array.from({ length: 100 }, (_, i) => ({
        x: i * 10,
        y: 0
      }));

      const follower = pathfindingSystem.createPathFollower(waypoints);
      let currentPosition = { x: 0, y: 0 };

      const startTime = performance.now();

      // Simulate many updates
      for (let i = 0; i < 1000; i++) {
        currentPosition = pathfindingSystem.updatePathFollower(
          follower, currentPosition, 100, 0.016 // 60 FPS
        );
      }

      const endTime = performance.now();

      expect(endTime - startTime).toBeLessThan(50); // Should complete within 50ms
    });
  });
});