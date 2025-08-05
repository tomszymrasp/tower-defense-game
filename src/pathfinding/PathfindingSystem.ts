import { Vector2D, Vector2DUtils } from '../utils/Vector2D';
import { GameMap, Path } from '../map/GameMap';
import { AStar } from './AStar';

/**
 * Pathfinding result with path and metadata
 */
export interface PathfindingResult {
  path: Vector2D[];
  distance: number;
  valid: boolean;
}

/**
 * Path following state for entities
 */
export interface PathFollower {
  currentPath: Vector2D[];
  currentWaypointIndex: number;
  targetPosition: Vector2D | null;
  isFollowingPath: boolean;
}

/**
 * Main pathfinding system managing A* algorithm and waypoint navigation
 */
export class PathfindingSystem {
  private aStar: AStar;

  constructor(private gameMap: GameMap) {
    this.aStar = new AStar(gameMap);
  }

  /**
   * Find path between two points
   */
  findPath(start: Vector2D, end: Vector2D): PathfindingResult {
    const path = this.aStar.findPath(start, end);
    
    if (path.length === 0) {
      return {
        path: [],
        distance: 0,
        valid: false
      };
    }

    const distance = this.calculatePathDistance(path);
    
    return {
      path,
      distance,
      valid: true
    };
  }

  /**
   * Create path follower for waypoint-based navigation
   */
  createPathFollower(waypoints: Vector2D[]): PathFollower {
    if (waypoints.length === 0) {
      return {
        currentPath: [],
        currentWaypointIndex: 0,
        targetPosition: null,
        isFollowingPath: false
      };
    }

    return {
      currentPath: [...waypoints],
      currentWaypointIndex: 0,
      targetPosition: waypoints[0],
      isFollowingPath: true
    };
  }

  /**
   * Update path follower position and advance to next waypoint if needed
   */
  updatePathFollower(
    follower: PathFollower, 
    currentPosition: Vector2D, 
    speed: number, 
    deltaTime: number
  ): Vector2D {
    if (!follower.isFollowingPath || !follower.targetPosition) {
      return currentPosition;
    }

    const distanceToTarget = Vector2DUtils.distance(currentPosition, follower.targetPosition);
    const moveDistance = speed * deltaTime;

    // Check if we've reached the current waypoint
    if (distanceToTarget <= moveDistance) {
      // Move to next waypoint
      follower.currentWaypointIndex++;
      
      if (follower.currentWaypointIndex >= follower.currentPath.length) {
        // Reached end of path
        follower.isFollowingPath = false;
        follower.targetPosition = null;
        return follower.currentPath[follower.currentPath.length - 1];
      } else {
        // Set next waypoint as target
        follower.targetPosition = follower.currentPath[follower.currentWaypointIndex];
      }
    }

    // Move towards current target
    if (follower.targetPosition) {
      const direction = Vector2DUtils.subtract(follower.targetPosition, currentPosition);
      const normalizedDirection = Vector2DUtils.normalize(direction);
      const movement = Vector2DUtils.multiply(normalizedDirection, moveDistance);
      return Vector2DUtils.add(currentPosition, movement);
    }

    return currentPosition;
  }

  /**
   * Get predefined paths from game map
   */
  getPredefinedPaths(): Path[] {
    return this.gameMap.getPaths();
  }

  /**
   * Validate if a path is still walkable
   */
  validatePath(path: Vector2D[]): boolean {
    for (const point of path) {
      const tilePos = this.gameMap.worldToTile(point);
      if (!this.gameMap.isWalkable(tilePos.x, tilePos.y)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Optimize path by removing unnecessary waypoints
   */
  optimizePath(path: Vector2D[]): Vector2D[] {
    if (path.length <= 2) {
      return [...path];
    }

    const optimized: Vector2D[] = [path[0]]; // Always keep start point
    
    for (let i = 1; i < path.length - 1; i++) {
      const prev = path[i - 1];
      const current = path[i];
      const next = path[i + 1];

      // Check if we can skip this waypoint by going directly from prev to next
      if (!this.canMoveDirect(prev, next)) {
        optimized.push(current);
      }
    }

    optimized.push(path[path.length - 1]); // Always keep end point
    return optimized;
  }

  /**
   * Check if direct movement between two points is possible
   */
  private canMoveDirect(start: Vector2D, end: Vector2D): boolean {
    const startTile = this.gameMap.worldToTile(start);
    const endTile = this.gameMap.worldToTile(end);

    // Use Bresenham's line algorithm to check all tiles along the path
    const tiles = this.getLineOfSightTiles(startTile, endTile);
    
    for (const tile of tiles) {
      if (!this.gameMap.isWalkable(tile.x, tile.y)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Get all tiles along a line using Bresenham's algorithm
   */
  private getLineOfSightTiles(start: Vector2D, end: Vector2D): Vector2D[] {
    const tiles: Vector2D[] = [];
    
    let x0 = Math.floor(start.x);
    let y0 = Math.floor(start.y);
    const x1 = Math.floor(end.x);
    const y1 = Math.floor(end.y);

    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      tiles.push({ x: x0, y: y0 });

      if (x0 === x1 && y0 === y1) break;

      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
      }
    }

    return tiles;
  }

  /**
   * Calculate total distance of a path
   */
  private calculatePathDistance(path: Vector2D[]): number {
    if (path.length < 2) return 0;

    let totalDistance = 0;
    for (let i = 1; i < path.length; i++) {
      totalDistance += Vector2DUtils.distance(path[i - 1], path[i]);
    }

    return totalDistance;
  }

  /**
   * Update pathfinding system when map changes
   */
  updateMap(): void {
    this.aStar.updateGrid();
  }

  /**
   * Get next position along path for smooth movement
   */
  getNextPositionOnPath(
    currentPosition: Vector2D,
    targetPosition: Vector2D,
    speed: number,
    deltaTime: number
  ): Vector2D {
    const distance = Vector2DUtils.distance(currentPosition, targetPosition);
    const moveDistance = speed * deltaTime;

    if (distance <= moveDistance) {
      return targetPosition;
    }

    const direction = Vector2DUtils.subtract(targetPosition, currentPosition);
    const normalizedDirection = Vector2DUtils.normalize(direction);
    const movement = Vector2DUtils.multiply(normalizedDirection, moveDistance);
    
    return Vector2DUtils.add(currentPosition, movement);
  }
}