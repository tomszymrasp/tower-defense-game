import { Enemy, EnemyType, EnemyStats } from './Enemy';
import { Vector2D } from '../utils/Vector2D';

// Re-export EnemyType for convenience
export { EnemyType } from './Enemy';

/**
 * Factory class for creating different types of enemies
 */
export class EnemyFactory {
  private static nextEnemyId = 1;

  /**
   * Get default stats for each enemy type
   */
  private static getDefaultStats(type: EnemyType): EnemyStats {
    switch (type) {
      case EnemyType.PEASANT:
        return {
          maxHealth: 50,
          speed: 60, // pixels per second
          armor: 0,
          reward: { gold: 10 }
        };

      case EnemyType.KNIGHT:
        return {
          maxHealth: 120,
          speed: 40,
          armor: 25, // 25% damage reduction
          reward: { gold: 25, stone: 2 }
        };

      case EnemyType.CAVALRY:
        return {
          maxHealth: 80,
          speed: 100,
          armor: 10,
          reward: { gold: 20, wood: 3 }
        };

      case EnemyType.SIEGE_ENGINE:
        return {
          maxHealth: 300,
          speed: 20,
          armor: 50, // 50% damage reduction
          reward: { gold: 50, wood: 5, stone: 5 }
        };

      default:
        throw new Error(`Unknown enemy type: ${type}`);
    }
  }

  /**
   * Create a new enemy of the specified type
   */
  static createEnemy(
    type: EnemyType,
    position: Vector2D,
    customStats?: Partial<EnemyStats>
  ): Enemy {
    const id = `enemy_${this.nextEnemyId++}`;
    const defaultStats = this.getDefaultStats(type);
    
    // Merge custom stats with defaults
    const finalStats: EnemyStats = {
      ...defaultStats,
      ...customStats,
      reward: {
        ...defaultStats.reward,
        ...customStats?.reward
      }
    };

    return new Enemy(id, position, type, finalStats);
  }

  /**
   * Create enemy with multipliers (for wave scaling)
   */
  static createEnemyWithMultipliers(
    type: EnemyType,
    position: Vector2D,
    healthMultiplier: number = 1,
    speedMultiplier: number = 1,
    rewardMultiplier: number = 1
  ): Enemy {
    const baseStats = this.getDefaultStats(type);
    
    const scaledStats: EnemyStats = {
      maxHealth: Math.floor(baseStats.maxHealth * healthMultiplier),
      speed: baseStats.speed * speedMultiplier,
      armor: baseStats.armor, // Armor doesn't scale
      reward: {
        gold: Math.floor(baseStats.reward.gold * rewardMultiplier),
        wood: baseStats.reward.wood ? Math.floor(baseStats.reward.wood * rewardMultiplier) : undefined,
        stone: baseStats.reward.stone ? Math.floor(baseStats.reward.stone * rewardMultiplier) : undefined
      }
    };

    return this.createEnemy(type, position, scaledStats);
  }

  /**
   * Get enemy type display name
   */
  static getEnemyTypeName(type: EnemyType): string {
    switch (type) {
      case EnemyType.PEASANT:
        return 'Peasant';
      case EnemyType.KNIGHT:
        return 'Knight';
      case EnemyType.CAVALRY:
        return 'Cavalry';
      case EnemyType.SIEGE_ENGINE:
        return 'Siege Engine';
      default:
        return 'Unknown';
    }
  }

  /**
   * Get enemy type description
   */
  static getEnemyTypeDescription(type: EnemyType): string {
    switch (type) {
      case EnemyType.PEASANT:
        return 'Fast but weak infantry unit';
      case EnemyType.KNIGHT:
        return 'Heavily armored but slow unit';
      case EnemyType.CAVALRY:
        return 'Fast mounted unit with moderate armor';
      case EnemyType.SIEGE_ENGINE:
        return 'Extremely tough but very slow siege weapon';
      default:
        return 'Unknown enemy type';
    }
  }

  /**
   * Reset enemy ID counter (useful for testing)
   */
  static resetIdCounter(): void {
    this.nextEnemyId = 1;
  }
}