import { Vector2D, Vector2DUtils } from '../utils/Vector2D';
import { BaseGameEntity } from '../entities/GameEntity';
import { Enemy } from '../entities/Enemy';
import { Projectile } from '../entities/Projectile';
import { Tower } from '../entities/Tower';

/**
 * Collision shape types
 */
export enum CollisionShape {
  CIRCLE = 'circle',
  RECTANGLE = 'rectangle'
}

/**
 * Collision body interface
 */
export interface CollisionBody {
  entity: BaseGameEntity;
  shape: CollisionShape;
  radius?: number; // For circles
  width?: number;  // For rectangles
  height?: number; // For rectangles
  isTrigger: boolean; // If true, doesn't block movement but triggers events
  layer: CollisionLayer;
}

/**
 * Collision layers for filtering
 */
export enum CollisionLayer {
  ENEMY = 'enemy',
  PROJECTILE = 'projectile',
  TOWER = 'tower',
  TERRAIN = 'terrain'
}

/**
 * Collision event data
 */
export interface CollisionEvent {
  bodyA: CollisionBody;
  bodyB: CollisionBody;
  contactPoint: Vector2D;
  penetrationDepth: number;
  normal: Vector2D;
}

/**
 * Spatial grid cell for optimization
 */
interface SpatialCell {
  bodies: CollisionBody[];
}

/**
 * Physics system for collision detection and response
 */
export class PhysicsSystem {
  private bodies: Map<string, CollisionBody> = new Map();
  private spatialGrid: Map<string, SpatialCell> = new Map();
  private readonly cellSize: number = 64; // Grid cell size in pixels
  private collisionEvents: CollisionEvent[] = [];

  /**
   * Add collision body to physics system
   */
  addBody(body: CollisionBody): void {
    this.bodies.set(body.entity.id, body);
    this.updateSpatialGrid(body);
  }

  /**
   * Remove collision body from physics system
   */
  removeBody(entityId: string): void {
    const body = this.bodies.get(entityId);
    if (body) {
      this.removeFromSpatialGrid(body);
      this.bodies.delete(entityId);
    }
  }

  /**
   * Update physics system
   */
  update(deltaTime: number): CollisionEvent[] {
    this.collisionEvents = [];
    
    // Update spatial grid for all bodies
    for (const body of this.bodies.values()) {
      this.updateSpatialGrid(body);
    }

    // Check collisions
    this.checkCollisions();

    return [...this.collisionEvents];
  }

  /**
   * Check for collisions between all bodies
   */
  private checkCollisions(): void {
    const checkedPairs = new Set<string>();

    for (const body of this.bodies.values()) {
      const nearbyBodies = this.getNearbyBodies(body);
      
      for (const otherBody of nearbyBodies) {
        if (body === otherBody) continue;
        
        // Create unique pair key
        const pairKey = this.createPairKey(body.entity.id, otherBody.entity.id);
        if (checkedPairs.has(pairKey)) continue;
        checkedPairs.add(pairKey);

        // Check if layers should collide
        if (!this.shouldLayersCollide(body.layer, otherBody.layer)) continue;

        // Perform collision detection
        const collision = this.detectCollision(body, otherBody);
        if (collision) {
          this.collisionEvents.push(collision);
        }
      }
    }
  }

  /**
   * Detect collision between two bodies
   */
  private detectCollision(bodyA: CollisionBody, bodyB: CollisionBody): CollisionEvent | null {
    if (bodyA.shape === CollisionShape.CIRCLE && bodyB.shape === CollisionShape.CIRCLE) {
      return this.circleCircleCollision(bodyA, bodyB);
    } else if (bodyA.shape === CollisionShape.RECTANGLE && bodyB.shape === CollisionShape.RECTANGLE) {
      return this.rectangleRectangleCollision(bodyA, bodyB);
    } else {
      // Circle-Rectangle collision
      const circleBody = bodyA.shape === CollisionShape.CIRCLE ? bodyA : bodyB;
      const rectBody = bodyA.shape === CollisionShape.RECTANGLE ? bodyA : bodyB;
      return this.circleRectangleCollision(circleBody, rectBody);
    }
  }

  /**
   * Circle-Circle collision detection
   */
  private circleCircleCollision(bodyA: CollisionBody, bodyB: CollisionBody): CollisionEvent | null {
    const distance = Vector2DUtils.distance(bodyA.entity.position, bodyB.entity.position);
    const radiusSum = (bodyA.radius || 0) + (bodyB.radius || 0);

    if (distance <= radiusSum) {
      const penetrationDepth = radiusSum - distance;
      const direction = Vector2DUtils.subtract(bodyB.entity.position, bodyA.entity.position);
      const normal = distance > 0 ? Vector2DUtils.normalize(direction) : { x: 1, y: 0 };
      
      const contactPoint = Vector2DUtils.add(
        bodyA.entity.position,
        Vector2DUtils.multiply(normal, bodyA.radius || 0)
      );

      return {
        bodyA,
        bodyB,
        contactPoint,
        penetrationDepth,
        normal
      };
    }

    return null;
  }

  /**
   * Rectangle-Rectangle collision detection (AABB)
   */
  private rectangleRectangleCollision(bodyA: CollisionBody, bodyB: CollisionBody): CollisionEvent | null {
    const aLeft = bodyA.entity.position.x - (bodyA.width || 0) / 2;
    const aRight = bodyA.entity.position.x + (bodyA.width || 0) / 2;
    const aTop = bodyA.entity.position.y - (bodyA.height || 0) / 2;
    const aBottom = bodyA.entity.position.y + (bodyA.height || 0) / 2;

    const bLeft = bodyB.entity.position.x - (bodyB.width || 0) / 2;
    const bRight = bodyB.entity.position.x + (bodyB.width || 0) / 2;
    const bTop = bodyB.entity.position.y - (bodyB.height || 0) / 2;
    const bBottom = bodyB.entity.position.y + (bodyB.height || 0) / 2;

    if (aLeft < bRight && aRight > bLeft && aTop < bBottom && aBottom > bTop) {
      // Calculate overlap
      const overlapX = Math.min(aRight - bLeft, bRight - aLeft);
      const overlapY = Math.min(aBottom - bTop, bBottom - aTop);

      let normal: Vector2D;
      let penetrationDepth: number;

      if (overlapX < overlapY) {
        // Horizontal collision
        penetrationDepth = overlapX;
        normal = bodyA.entity.position.x < bodyB.entity.position.x ? { x: -1, y: 0 } : { x: 1, y: 0 };
      } else {
        // Vertical collision
        penetrationDepth = overlapY;
        normal = bodyA.entity.position.y < bodyB.entity.position.y ? { x: 0, y: -1 } : { x: 0, y: 1 };
      }

      const contactPoint = {
        x: (Math.max(aLeft, bLeft) + Math.min(aRight, bRight)) / 2,
        y: (Math.max(aTop, bTop) + Math.min(aBottom, bBottom)) / 2
      };

      return {
        bodyA,
        bodyB,
        contactPoint,
        penetrationDepth,
        normal
      };
    }

    return null;
  }

  /**
   * Circle-Rectangle collision detection
   */
  private circleRectangleCollision(circleBody: CollisionBody, rectBody: CollisionBody): CollisionEvent | null {
    const circlePos = circleBody.entity.position;
    const rectPos = rectBody.entity.position;
    const radius = circleBody.radius || 0;
    const rectWidth = rectBody.width || 0;
    const rectHeight = rectBody.height || 0;

    // Find closest point on rectangle to circle center
    const closestX = Math.max(rectPos.x - rectWidth / 2, Math.min(circlePos.x, rectPos.x + rectWidth / 2));
    const closestY = Math.max(rectPos.y - rectHeight / 2, Math.min(circlePos.y, rectPos.y + rectHeight / 2));

    const distance = Vector2DUtils.distance(circlePos, { x: closestX, y: closestY });

    if (distance <= radius) {
      const penetrationDepth = radius - distance;
      const direction = Vector2DUtils.subtract(circlePos, { x: closestX, y: closestY });
      const normal = distance > 0 ? Vector2DUtils.normalize(direction) : { x: 0, y: -1 };

      return {
        bodyA: circleBody,
        bodyB: rectBody,
        contactPoint: { x: closestX, y: closestY },
        penetrationDepth,
        normal
      };
    }

    return null;
  }

  /**
   * Update spatial grid for a body
   */
  private updateSpatialGrid(body: CollisionBody): void {
    // Remove from old cells
    this.removeFromSpatialGrid(body);

    // Add to new cells
    const cells = this.getCellsForBody(body);
    for (const cellKey of cells) {
      if (!this.spatialGrid.has(cellKey)) {
        this.spatialGrid.set(cellKey, { bodies: [] });
      }
      this.spatialGrid.get(cellKey)!.bodies.push(body);
    }
  }

  /**
   * Remove body from spatial grid
   */
  private removeFromSpatialGrid(body: CollisionBody): void {
    for (const cell of this.spatialGrid.values()) {
      const index = cell.bodies.indexOf(body);
      if (index !== -1) {
        cell.bodies.splice(index, 1);
      }
    }
  }

  /**
   * Get spatial grid cells that a body occupies
   */
  private getCellsForBody(body: CollisionBody): string[] {
    const cells: string[] = [];
    const pos = body.entity.position;

    if (body.shape === CollisionShape.CIRCLE) {
      const radius = body.radius || 0;
      const minX = Math.floor((pos.x - radius) / this.cellSize);
      const maxX = Math.floor((pos.x + radius) / this.cellSize);
      const minY = Math.floor((pos.y - radius) / this.cellSize);
      const maxY = Math.floor((pos.y + radius) / this.cellSize);

      for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
          cells.push(`${x},${y}`);
        }
      }
    } else {
      const width = body.width || 0;
      const height = body.height || 0;
      const minX = Math.floor((pos.x - width / 2) / this.cellSize);
      const maxX = Math.floor((pos.x + width / 2) / this.cellSize);
      const minY = Math.floor((pos.y - height / 2) / this.cellSize);
      const maxY = Math.floor((pos.y + height / 2) / this.cellSize);

      for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
          cells.push(`${x},${y}`);
        }
      }
    }

    return cells;
  }

  /**
   * Get nearby bodies for collision checking
   */
  private getNearbyBodies(body: CollisionBody): CollisionBody[] {
    const nearbyBodies = new Set<CollisionBody>();
    const cells = this.getCellsForBody(body);

    for (const cellKey of cells) {
      const cell = this.spatialGrid.get(cellKey);
      if (cell) {
        for (const nearbyBody of cell.bodies) {
          if (nearbyBody !== body) {
            nearbyBodies.add(nearbyBody);
          }
        }
      }
    }

    return Array.from(nearbyBodies);
  }

  /**
   * Check if two collision layers should collide
   */
  private shouldLayersCollide(layerA: CollisionLayer, layerB: CollisionLayer): boolean {
    // Define collision matrix
    const collisionMatrix: Record<CollisionLayer, CollisionLayer[]> = {
      [CollisionLayer.PROJECTILE]: [CollisionLayer.ENEMY, CollisionLayer.TERRAIN],
      [CollisionLayer.ENEMY]: [CollisionLayer.PROJECTILE, CollisionLayer.TOWER, CollisionLayer.TERRAIN],
      [CollisionLayer.TOWER]: [CollisionLayer.ENEMY],
      [CollisionLayer.TERRAIN]: [CollisionLayer.PROJECTILE, CollisionLayer.ENEMY]
    };

    return collisionMatrix[layerA]?.includes(layerB) || false;
  }

  /**
   * Create unique pair key for collision checking
   */
  private createPairKey(idA: string, idB: string): string {
    return idA < idB ? `${idA}-${idB}` : `${idB}-${idA}`;
  }

  /**
   * Get collision body by entity ID
   */
  getBody(entityId: string): CollisionBody | undefined {
    return this.bodies.get(entityId);
  }

  /**
   * Check if point is inside collision body
   */
  pointInBody(point: Vector2D, body: CollisionBody): boolean {
    if (body.shape === CollisionShape.CIRCLE) {
      const distance = Vector2DUtils.distance(point, body.entity.position);
      return distance <= (body.radius || 0);
    } else {
      const pos = body.entity.position;
      const width = body.width || 0;
      const height = body.height || 0;
      
      return point.x >= pos.x - width / 2 &&
             point.x <= pos.x + width / 2 &&
             point.y >= pos.y - height / 2 &&
             point.y <= pos.y + height / 2;
    }
  }

  /**
   * Get all bodies in a specific layer
   */
  getBodiesInLayer(layer: CollisionLayer): CollisionBody[] {
    return Array.from(this.bodies.values()).filter(body => body.layer === layer);
  }

  /**
   * Clear all collision bodies
   */
  clear(): void {
    this.bodies.clear();
    this.spatialGrid.clear();
    this.collisionEvents = [];
  }

  /**
   * Add entity to physics system (for GameController integration)
   */
  addEntity(entity: any): void {
    // Create a basic collision body for the entity
    const body: CollisionBody = {
      entity: entity,
      shape: CollisionShape.CIRCLE,
      radius: 16, // Default radius
      isTrigger: false,
      layer: CollisionLayer.ENEMY // Default layer
    };
    
    this.addBody(body);
  }
}