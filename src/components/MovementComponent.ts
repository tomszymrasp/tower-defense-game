import { BaseComponent, ComponentType } from './Component';
import { Vector2D, Vector2DUtils } from '../utils/Vector2D';
import { PathFollower, PathfindingSystem } from '../pathfinding/PathfindingSystem';

/**
 * Movement component for entities that need to move along paths
 */
export class MovementComponent extends BaseComponent {
  public readonly type = ComponentType.MOVEMENT;
  
  private pathFollower: PathFollower | null = null;
  private pathfindingSystem: PathfindingSystem | null = null;
  private speed: number;
  private entityPosition: Vector2D;

  constructor(
    entityPosition: Vector2D,
    speed: number,
    pathfindingSystem?: PathfindingSystem
  ) {
    super();
    this.entityPosition = entityPosition;
    this.speed = speed;
    this.pathfindingSystem = pathfindingSystem || null;
  }

  /**
   * Set the path for this entity to follow
   */
  setPath(waypoints: Vector2D[]): void {
    if (this.pathfindingSystem) {
      this.pathFollower = this.pathfindingSystem.createPathFollower(waypoints);
    } else {
      // Create basic path follower without pathfinding system
      this.pathFollower = {
        currentPath: [...waypoints],
        currentWaypointIndex: 0,
        targetPosition: waypoints.length > 0 ? waypoints[0] : null,
        isFollowingPath: waypoints.length > 0
      };
    }
  }

  /**
   * Set pathfinding system for advanced path following
   */
  setPathfindingSystem(pathfindingSystem: PathfindingSystem): void {
    this.pathfindingSystem = pathfindingSystem;
  }

  /**
   * Get current path follower
   */
  getPathFollower(): PathFollower | null {
    return this.pathFollower;
  }

  /**
   * Check if entity is currently following a path
   */
  isFollowingPath(): boolean {
    return this.pathFollower?.isFollowingPath || false;
  }

  /**
   * Get current target position
   */
  getCurrentTarget(): Vector2D | null {
    return this.pathFollower?.targetPosition || null;
  }

  /**
   * Get progress along current path (0-1)
   */
  getPathProgress(): number {
    if (!this.pathFollower || this.pathFollower.currentPath.length === 0) {
      return 0;
    }

    return this.pathFollower.currentWaypointIndex / this.pathFollower.currentPath.length;
  }

  /**
   * Set movement speed
   */
  setSpeed(speed: number): void {
    this.speed = Math.max(0, speed);
  }

  /**
   * Get current movement speed
   */
  getSpeed(): number {
    return this.speed;
  }

  /**
   * Stop following current path
   */
  stopMovement(): void {
    if (this.pathFollower) {
      this.pathFollower.isFollowingPath = false;
      this.pathFollower.targetPosition = null;
    }
  }

  /**
   * Resume following path if stopped
   */
  resumeMovement(): void {
    if (this.pathFollower && this.pathFollower.currentWaypointIndex < this.pathFollower.currentPath.length) {
      this.pathFollower.isFollowingPath = true;
      this.pathFollower.targetPosition = this.pathFollower.currentPath[this.pathFollower.currentWaypointIndex];
    }
  }

  /**
   * Update movement along path
   */
  update(deltaTime: number): void {
    if (!this.pathFollower || !this.pathfindingSystem) {
      this.updateBasicMovement(deltaTime);
      return;
    }

    // Use pathfinding system for advanced movement
    const newPosition = this.pathfindingSystem.updatePathFollower(
      this.pathFollower,
      this.entityPosition,
      this.speed,
      deltaTime
    );

    // Update entity position
    this.entityPosition.x = newPosition.x;
    this.entityPosition.y = newPosition.y;
  }

  /**
   * Basic movement update without pathfinding system
   */
  private updateBasicMovement(deltaTime: number): void {
    if (!this.pathFollower || !this.pathFollower.isFollowingPath || !this.pathFollower.targetPosition) {
      return;
    }

    const distanceToTarget = Vector2DUtils.distance(this.entityPosition, this.pathFollower.targetPosition);
    const moveDistance = this.speed * deltaTime;

    // Check if we've reached the current waypoint
    if (distanceToTarget <= moveDistance) {
      // Move to target position
      this.entityPosition.x = this.pathFollower.targetPosition.x;
      this.entityPosition.y = this.pathFollower.targetPosition.y;

      // Move to next waypoint
      this.pathFollower.currentWaypointIndex++;
      
      if (this.pathFollower.currentWaypointIndex >= this.pathFollower.currentPath.length) {
        // Reached end of path
        this.pathFollower.isFollowingPath = false;
        this.pathFollower.targetPosition = null;
      } else {
        // Set next waypoint as target
        this.pathFollower.targetPosition = this.pathFollower.currentPath[this.pathFollower.currentWaypointIndex];
      }
    } else {
      // Move towards current target
      const direction = Vector2DUtils.subtract(this.pathFollower.targetPosition, this.entityPosition);
      const normalizedDirection = Vector2DUtils.normalize(direction);
      const movement = Vector2DUtils.multiply(normalizedDirection, moveDistance);
      
      this.entityPosition.x += movement.x;
      this.entityPosition.y += movement.y;
    }
  }
}