import { CollisionBody, CollisionShape, CollisionLayer } from './PhysicsSystem';
import { Enemy } from '../entities/Enemy';
import { Projectile } from '../entities/Projectile';
import { Tower } from '../entities/Tower';
import { BaseGameEntity } from '../entities/GameEntity';

/**
 * Factory functions for creating collision bodies
 */
export class CollisionBodyFactory {
  /**
   * Create collision body for enemy
   */
  static createEnemyBody(enemy: Enemy): CollisionBody {
    // Different enemy types have different collision sizes
    const radius = this.getEnemyRadius(enemy.type);
    
    return {
      entity: enemy,
      shape: CollisionShape.CIRCLE,
      radius,
      isTrigger: false,
      layer: CollisionLayer.ENEMY
    };
  }

  /**
   * Create collision body for projectile
   */
  static createProjectileBody(projectile: Projectile): CollisionBody {
    const radius = this.getProjectileRadius(projectile.type);
    
    return {
      entity: projectile,
      shape: CollisionShape.CIRCLE,
      radius,
      isTrigger: true, // Projectiles are triggers - they don't block movement
      layer: CollisionLayer.PROJECTILE
    };
  }

  /**
   * Create collision body for tower
   */
  static createTowerBody(tower: Tower): CollisionBody {
    const size = this.getTowerSize(tower.type);
    
    return {
      entity: tower,
      shape: CollisionShape.RECTANGLE,
      width: size,
      height: size,
      isTrigger: false,
      layer: CollisionLayer.TOWER
    };
  }

  /**
   * Create terrain collision body (for obstacles)
   */
  static createTerrainBody(
    entity: BaseGameEntity, 
    width: number, 
    height: number
  ): CollisionBody {
    return {
      entity,
      shape: CollisionShape.RECTANGLE,
      width,
      height,
      isTrigger: false,
      layer: CollisionLayer.TERRAIN
    };
  }

  /**
   * Get enemy collision radius based on type
   */
  private static getEnemyRadius(enemyType: string): number {
    switch (enemyType) {
      case 'peasant':
        return 8;
      case 'knight':
        return 12;
      case 'cavalry':
        return 16;
      case 'siege':
        return 24;
      default:
        return 10;
    }
  }

  /**
   * Get projectile collision radius based on type
   */
  private static getProjectileRadius(projectileType: string): number {
    switch (projectileType) {
      case 'arrow':
        return 2;
      case 'cannonball':
        return 4;
      case 'magic_bolt':
        return 3;
      case 'ballista_bolt':
        return 3;
      default:
        return 2;
    }
  }

  /**
   * Get tower collision size based on type
   */
  private static getTowerSize(towerType: string): number {
    switch (towerType) {
      case 'archer_tower':
        return 32;
      case 'cannon_tower':
        return 40;
      case 'magic_tower':
        return 36;
      case 'ballista_tower':
        return 44;
      default:
        return 32;
    }
  }
}

/**
 * Collision response handlers
 */
export class CollisionResponseHandler {
  /**
   * Handle projectile-enemy collision
   */
  static handleProjectileEnemyCollision(projectile: Projectile, enemy: Enemy): void {
    if (!enemy.isAlive || !projectile.isActive) return;

    // Deactivate projectile on hit
    projectile.deactivate();
  }

  /**
   * Handle enemy-tower collision (enemies can't move through towers)
   */
  static handleEnemyTowerCollision(enemy: Enemy, tower: Tower): void {
    // This would typically involve pathfinding rerouting
    // For now, we'll just note that the collision occurred
    // The pathfinding system should handle obstacle avoidance
  }

  /**
   * Handle enemy-terrain collision
   */
  static handleEnemyTerrainCollision(enemy: Enemy, terrain: BaseGameEntity): void {
    // Similar to tower collision - pathfinding should handle this
    // Could also damage enemies if terrain is hazardous
  }

  /**
   * Handle projectile-terrain collision
   */
  static handleProjectileTerrainCollision(projectile: Projectile, terrain: BaseGameEntity): void {
    // Projectiles are destroyed when hitting terrain
    projectile.deactivate();
  }
}

/**
 * Collision detection utilities
 */
export class CollisionUtils {
  /**
   * Check if two entities are colliding (simple distance check)
   */
  static areEntitiesColliding(
    entityA: BaseGameEntity, 
    entityB: BaseGameEntity, 
    radiusA: number, 
    radiusB: number
  ): boolean {
    const dx = entityA.position.x - entityB.position.x;
    const dy = entityA.position.y - entityB.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance <= (radiusA + radiusB);
  }

  /**
   * Get collision bounds for an entity
   */
  static getEntityBounds(entity: BaseGameEntity, width: number, height: number) {
    return {
      left: entity.position.x - width / 2,
      right: entity.position.x + width / 2,
      top: entity.position.y - height / 2,
      bottom: entity.position.y + height / 2
    };
  }

  /**
   * Check if point is within circular area
   */
  static isPointInCircle(
    pointX: number, 
    pointY: number, 
    centerX: number, 
    centerY: number, 
    radius: number
  ): boolean {
    const dx = pointX - centerX;
    const dy = pointY - centerY;
    return (dx * dx + dy * dy) <= (radius * radius);
  }

  /**
   * Check if point is within rectangular area
   */
  static isPointInRectangle(
    pointX: number, 
    pointY: number, 
    rectX: number, 
    rectY: number, 
    width: number, 
    height: number
  ): boolean {
    return pointX >= rectX - width / 2 &&
           pointX <= rectX + width / 2 &&
           pointY >= rectY - height / 2 &&
           pointY <= rectY + height / 2;
  }
}