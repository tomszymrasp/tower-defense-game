import { BaseGameEntity } from './GameEntity';
import { Vector2D } from '../utils/Vector2D';
import { PathFollower } from '../pathfinding/PathfindingSystem';

/**
 * Enemy types with different characteristics
 */
export enum EnemyType {
  PEASANT = 'peasant',
  KNIGHT = 'knight',
  CAVALRY = 'cavalry',
  SIEGE_ENGINE = 'siege'
}

/**
 * Resource reward given when enemy is defeated
 */
export interface ResourceReward {
  gold: number;
  wood?: number;
  stone?: number;
}

/**
 * Enemy statistics and properties
 */
export interface EnemyStats {
  maxHealth: number;
  speed: number;
  armor: number;
  reward: ResourceReward;
}

/**
 * Enemy class representing hostile units that move along paths
 */
export class Enemy extends BaseGameEntity {
  public readonly type: EnemyType;
  public health: number;
  public readonly maxHealth: number;
  public readonly speed: number;
  public readonly armor: number;
  public readonly reward: ResourceReward;
  public pathFollower: PathFollower | null = null;
  public isAlive: boolean = true;

  constructor(
    id: string,
    position: Vector2D,
    type: EnemyType,
    stats: EnemyStats
  ) {
    super(id, position);
    this.type = type;
    this.maxHealth = stats.maxHealth;
    this.health = stats.maxHealth;
    this.speed = stats.speed;
    this.armor = stats.armor;
    this.reward = { ...stats.reward };
  }

  /**
   * Take damage and apply armor reduction
   */
  takeDamage(damage: number): number {
    if (!this.isAlive) return 0;

    // Apply armor reduction (armor reduces damage by percentage)
    const armorReduction = Math.min(this.armor * 0.01, 0.75); // Max 75% reduction
    const actualDamage = Math.max(1, Math.floor(damage * (1 - armorReduction)));

    this.health = Math.max(0, this.health - actualDamage);

    if (this.health <= 0) {
      this.isAlive = false;
    }

    return actualDamage;
  }

  /**
   * Heal the enemy (for special abilities or effects)
   */
  heal(amount: number): void {
    if (!this.isAlive) return;

    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  /**
   * Get health percentage (0-1)
   */
  getHealthPercentage(): number {
    return this.maxHealth > 0 ? this.health / this.maxHealth : 0;
  }

  /**
   * Check if enemy has reached the end of its path
   */
  hasReachedEnd(): boolean {
    return this.pathFollower ? !this.pathFollower.isFollowingPath : false;
  }

  /**
   * Set the path for this enemy to follow
   */
  setPath(pathFollower: PathFollower): void {
    this.pathFollower = pathFollower;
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
   * Update enemy state
   */
  update(deltaTime: number): void {
    super.update(deltaTime);

    // Update path following if available
    if (this.pathFollower && this.isAlive) {
      // PathFollower doesn't have update method, we need to use PathfindingSystem
      // For now, let's implement basic movement towards target
      if (this.pathFollower.targetPosition && this.pathFollower.isFollowingPath) {
        const target = this.pathFollower.targetPosition;
        const dx = target.x - this.position.x;
        const dy = target.y - this.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 2) { // Move towards target if not close enough
          const moveDistance = this.speed * deltaTime / 1000; // Convert to seconds
          const directionX = dx / distance;
          const directionY = dy / distance;
          
          this.position.x += directionX * moveDistance;
          this.position.y += directionY * moveDistance;
        } else {
          // Reached current waypoint, move to next
          this.pathFollower.currentWaypointIndex++;
          if (this.pathFollower.currentWaypointIndex < this.pathFollower.currentPath.length) {
            this.pathFollower.targetPosition = this.pathFollower.currentPath[this.pathFollower.currentWaypointIndex];
          } else {
            // Reached end of path
            this.pathFollower.isFollowingPath = false;
            this.pathFollower.targetPosition = null;
          }
        }
      }
    }
  }

  /**
   * Render the enemy
   */
  render(renderer: any): void {
    if (!this.isAlive) return;

    // Get enemy color based on type
    const color = this.getEnemyColor();
    const size = this.getEnemySize();

    // Draw enemy body
    renderer.drawCircle(
      this.position,
      size,
      { fillColor: color, strokeColor: '#000000', lineWidth: 1 }
    );

    // Draw health bar
    this.renderHealthBar(renderer, size);

    // Draw type indicator
    this.renderTypeIndicator(renderer, size);
  }

  /**
   * Get enemy color based on type
   */
  private getEnemyColor(): string {
    switch (this.type) {
      case EnemyType.PEASANT:
        return '#8B4513'; // Brown
      case EnemyType.KNIGHT:
        return '#C0C0C0'; // Silver
      case EnemyType.CAVALRY:
        return '#8B4513'; // Brown (horse)
      case EnemyType.SIEGE_ENGINE:
        return '#696969'; // Dark gray
      default:
        return '#FF0000'; // Red fallback
    }
  }

  /**
   * Get enemy size based on type
   */
  private getEnemySize(): number {
    switch (this.type) {
      case EnemyType.PEASANT:
        return 8;
      case EnemyType.KNIGHT:
        return 12;
      case EnemyType.CAVALRY:
        return 10;
      case EnemyType.SIEGE_ENGINE:
        return 20;
      default:
        return 8;
    }
  }

  /**
   * Render health bar above enemy
   */
  private renderHealthBar(renderer: any, enemySize: number): void {
    const healthPercentage = this.getHealthPercentage();
    const barWidth = enemySize * 2;
    const barHeight = 4;
    const barY = this.position.y - enemySize - 8;

    // Background (red)
    renderer.drawRect(
      { x: this.position.x - barWidth / 2, y: barY },
      barWidth,
      barHeight,
      { fillColor: '#FF0000' }
    );

    // Health (green)
    if (healthPercentage > 0) {
      renderer.drawRect(
        { x: this.position.x - barWidth / 2, y: barY },
        barWidth * healthPercentage,
        barHeight,
        { fillColor: '#00FF00' }
      );
    }

    // Border
    renderer.drawRect(
      { x: this.position.x - barWidth / 2, y: barY },
      barWidth,
      barHeight,
      { strokeColor: '#000000', lineWidth: 1 }
    );
  }

  /**
   * Render type indicator
   */
  private renderTypeIndicator(renderer: any, enemySize: number): void {
    let symbol = '';
    switch (this.type) {
      case EnemyType.PEASANT:
        symbol = 'P';
        break;
      case EnemyType.KNIGHT:
        symbol = 'K';
        break;
      case EnemyType.CAVALRY:
        symbol = 'C';
        break;
      case EnemyType.SIEGE_ENGINE:
        symbol = 'S';
        break;
    }

    if (symbol) {
      renderer.drawText(
        symbol,
        { x: this.position.x, y: this.position.y + 3 },
        { 
          fillColor: '#FFFFFF', 
          font: `${Math.max(8, enemySize - 2)}px serif`, 
          textAlign: 'center' 
        }
      );
    }
  }
}