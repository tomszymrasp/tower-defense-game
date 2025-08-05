import { BaseGameEntity } from './GameEntity';
import { Vector2D } from '../utils/Vector2D';
import { Enemy } from './Enemy';
import { TowerType } from './Tower';

/**
 * Projectile types based on tower types
 */
export enum ProjectileType {
  ARROW = 'arrow',
  CANNONBALL = 'cannonball',
  MAGIC_BOLT = 'magic_bolt',
  BALLISTA_BOLT = 'ballista_bolt'
}

/**
 * Projectile configuration for different types
 */
export interface ProjectileConfig {
  speed: number;
  damage: number;
  splashRadius?: number; // For area damage projectiles
}

/**
 * Default projectile configurations
 */
export const PROJECTILE_CONFIGS: Record<ProjectileType, ProjectileConfig> = {
  [ProjectileType.ARROW]: {
    speed: 800, // Zwiększona prędkość z 300 do 800
    damage: 0 // Damage is set by tower
  },
  [ProjectileType.CANNONBALL]: {
    speed: 600, // Zwiększona prędkość z 200 do 600
    damage: 0,
    splashRadius: 30
  },
  [ProjectileType.MAGIC_BOLT]: {
    speed: 1000, // Zwiększona prędkość z 400 do 1000
    damage: 0
  },
  [ProjectileType.BALLISTA_BOLT]: {
    speed: 700, // Zwiększona prędkość z 250 do 700
    damage: 0
  }
};

/**
 * Projectile entity class
 */
export class Projectile extends BaseGameEntity {
  public readonly type: ProjectileType;
  public readonly damage: number;
  public readonly speed: number;
  public readonly splashRadius?: number;
  public readonly target: Enemy;
  public velocity: Vector2D;
  public isActive: boolean = true;
  public trailEffectId?: string; // ID of associated trail effect

  constructor(
    id: string,
    position: Vector2D,
    type: ProjectileType,
    damage: number,
    target: Enemy
  ) {
    super(id, position);
    
    this.type = type;
    this.damage = damage;
    this.target = target;
    
    const config = PROJECTILE_CONFIGS[type];
    this.speed = config.speed;
    this.splashRadius = config.splashRadius;
    
    // Calculate initial velocity towards target
    this.velocity = this.calculateVelocity();
  }

  /**
   * Calculate velocity vector towards target
   */
  private calculateVelocity(): Vector2D {
    const dx = this.target.position.x - this.position.x;
    const dy = this.target.position.y - this.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance === 0) {
      return { x: 0, y: 0 };
    }
    
    return {
      x: (dx / distance) * this.speed,
      y: (dy / distance) * this.speed
    };
  }

  /**
   * Update projectile position and check for collision
   */
  update(deltaTime: number): void {
    super.update(deltaTime);
    
    if (!this.isActive) return;
    
    // Update position
    const deltaSeconds = deltaTime / 1000;
    this.position.x += this.velocity.x * deltaSeconds;
    this.position.y += this.velocity.y * deltaSeconds;
    
    // Check if projectile has reached or passed the target
    if (this.hasReachedTarget()) {
      this.isActive = false;
    }
  }

  /**
   * Check if projectile has reached its target
   */
  private hasReachedTarget(): boolean {
    const dx = this.target.position.x - this.position.x;
    const dy = this.target.position.y - this.position.y;
    const distanceToTarget = Math.sqrt(dx * dx + dy * dy);
    
    // Consider reached if very close (within 5 pixels)
    return distanceToTarget <= 5;
  }

  /**
   * Get distance to target
   */
  getDistanceToTarget(): number {
    const dx = this.target.position.x - this.position.x;
    const dy = this.target.position.y - this.position.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Check if projectile should be removed (inactive or too far from target)
   */
  shouldBeRemoved(): boolean {
    if (!this.isActive) return true;
    
    // Remove if projectile has traveled too far past target
    const distanceToTarget = this.getDistanceToTarget();
    return distanceToTarget > 500; // Max travel distance
  }

  /**
   * Deactivate the projectile
   */
  deactivate(): void {
    this.isActive = false;
  }
}

/**
 * Projectile factory for creating different projectile types
 */
export class ProjectileFactory {
  private static idCounter = 0;

  /**
   * Create projectile based on tower type
   */
  static createProjectileForTower(
    position: Vector2D,
    towerType: TowerType,
    damage: number,
    target: Enemy
  ): Projectile {
    const id = `projectile_${++this.idCounter}`;
    const projectileType = this.getProjectileTypeForTower(towerType);
    
    return new Projectile(id, position, projectileType, damage, target);
  }

  /**
   * Get projectile type for tower type
   */
  private static getProjectileTypeForTower(towerType: TowerType): ProjectileType {
    switch (towerType) {
      case TowerType.ARCHER_TOWER:
        return ProjectileType.ARROW;
      case TowerType.CANNON_TOWER:
        return ProjectileType.CANNONBALL;
      case TowerType.MAGIC_TOWER:
        return ProjectileType.MAGIC_BOLT;
      case TowerType.BALLISTA_TOWER:
        return ProjectileType.BALLISTA_BOLT;
      default:
        return ProjectileType.ARROW;
    }
  }

  /**
   * Get projectile configuration
   */
  static getProjectileConfig(type: ProjectileType): ProjectileConfig {
    return { ...PROJECTILE_CONFIGS[type] };
  }
}