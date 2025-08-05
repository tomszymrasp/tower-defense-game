/**
 * Reward calculation system for Medieval Tower Defense
 * Handles wave completion bonuses, enemy defeat rewards, and special bonuses
 */

import { Resources, ResourceReward } from '../resources/Resources';
import { EnemyType } from '../entities/Enemy';

export interface WaveCompletionBonus {
  baseReward: ResourceReward;
  difficultyMultiplier: number;
  speedBonus?: ResourceReward; // Bonus for completing wave quickly
  healthBonus?: ResourceReward; // Bonus for maintaining high health
  perfectBonus?: ResourceReward; // Bonus for no enemies escaping
}

export interface RewardCalculationConfig {
  baseEnemyRewards: Map<EnemyType, ResourceReward>;
  waveCompletionBonuses: WaveCompletionBonus[];
  speedBonusThreshold: number; // seconds
  healthBonusThreshold: number; // percentage (0-1)
  difficultyScaling: number; // multiplier per wave
}

/**
 * RewardCalculationSystem manages all reward calculations in the game
 */
export class RewardCalculationSystem {
  private config: RewardCalculationConfig;

  constructor(config?: Partial<RewardCalculationConfig>) {
    this.config = {
      baseEnemyRewards: this.getDefaultEnemyRewards(),
      waveCompletionBonuses: this.getDefaultWaveCompletionBonuses(),
      speedBonusThreshold: 120, // 2 minutes
      healthBonusThreshold: 0.8, // 80% health
      difficultyScaling: 0.2, // 20% increase per wave
      ...config
    };
  }

  /**
   * Get default enemy reward values
   */
  private getDefaultEnemyRewards(): Map<EnemyType, ResourceReward> {
    return new Map([
      [EnemyType.PEASANT, { gold: 5, wood: 1 }],
      [EnemyType.KNIGHT, { gold: 15, wood: 2, stone: 1 }],
      [EnemyType.CAVALRY, { gold: 12, wood: 3 }],
      [EnemyType.SIEGE_ENGINE, { gold: 50, wood: 10, stone: 5 }]
    ]);
  }

  /**
   * Get default wave completion bonuses
   */
  private getDefaultWaveCompletionBonuses(): WaveCompletionBonus[] {
    return [
      // Wave 1
      {
        baseReward: { gold: 50, wood: 10 },
        difficultyMultiplier: 1.0,
        speedBonus: { gold: 20 },
        healthBonus: { gold: 10 },
        perfectBonus: { gold: 25, wood: 5 }
      },
      // Wave 2
      {
        baseReward: { gold: 75, wood: 15 },
        difficultyMultiplier: 1.2,
        speedBonus: { gold: 30 },
        healthBonus: { gold: 15 },
        perfectBonus: { gold: 35, wood: 7 }
      },
      // Wave 3
      {
        baseReward: { gold: 100, wood: 20, stone: 5 },
        difficultyMultiplier: 1.4,
        speedBonus: { gold: 40, wood: 5 },
        healthBonus: { gold: 20, stone: 2 },
        perfectBonus: { gold: 50, wood: 10, stone: 3 }
      },
      // Wave 4
      {
        baseReward: { gold: 125, wood: 25, stone: 10 },
        difficultyMultiplier: 1.6,
        speedBonus: { gold: 50, wood: 8 },
        healthBonus: { gold: 25, stone: 3 },
        perfectBonus: { gold: 60, wood: 12, stone: 5 }
      },
      // Wave 5 (Final wave)
      {
        baseReward: { gold: 200, wood: 40, stone: 20 },
        difficultyMultiplier: 2.0,
        speedBonus: { gold: 100, wood: 20, stone: 10 },
        healthBonus: { gold: 50, wood: 10, stone: 5 },
        perfectBonus: { gold: 150, wood: 30, stone: 15 }
      }
    ];
  }

  /**
   * Calculate reward for defeating an enemy
   */
  calculateEnemyReward(enemyType: EnemyType, waveNumber: number): ResourceReward {
    const baseReward = this.config.baseEnemyRewards.get(enemyType);
    if (!baseReward) {
      return { gold: 1 }; // Fallback reward
    }

    // Apply wave difficulty scaling
    const multiplier = 1 + (waveNumber - 1) * this.config.difficultyScaling;
    
    return this.multiplyReward(baseReward, multiplier);
  }

  /**
   * Calculate wave completion reward with bonuses
   */
  calculateWaveCompletionReward(
    waveNumber: number,
    completionTimeSeconds: number,
    playerHealthPercentage: number,
    enemiesEscaped: number
  ): {
    baseReward: ResourceReward;
    speedBonus: ResourceReward;
    healthBonus: ResourceReward;
    perfectBonus: ResourceReward;
    totalReward: ResourceReward;
  } {
    const waveIndex = waveNumber - 1;
    const bonusConfig = this.config.waveCompletionBonuses[waveIndex] || this.config.waveCompletionBonuses[0];

    // Base reward with difficulty multiplier
    const baseReward = this.multiplyReward(bonusConfig.baseReward, bonusConfig.difficultyMultiplier);

    // Speed bonus (if completed quickly)
    const speedBonus = (completionTimeSeconds <= this.config.speedBonusThreshold && bonusConfig.speedBonus)
      ? { ...bonusConfig.speedBonus }
      : {};

    // Health bonus (if maintained high health)
    const healthBonus = (playerHealthPercentage >= this.config.healthBonusThreshold && bonusConfig.healthBonus)
      ? { ...bonusConfig.healthBonus }
      : {};

    // Perfect bonus (if no enemies escaped)
    const perfectBonus = (enemiesEscaped === 0 && bonusConfig.perfectBonus)
      ? { ...bonusConfig.perfectBonus }
      : {};

    // Calculate total reward
    const totalReward = this.combineRewards([baseReward, speedBonus, healthBonus, perfectBonus]);

    return {
      baseReward,
      speedBonus,
      healthBonus,
      perfectBonus,
      totalReward
    };
  }

  /**
   * Calculate final victory bonus
   */
  calculateVictoryBonus(
    totalWaves: number,
    totalEnemiesDefeated: number,
    totalTowersBuilt: number,
    finalHealthPercentage: number,
    totalPlayTimeSeconds: number
  ): ResourceReward {
    // Base victory bonus
    const baseBonus: ResourceReward = {
      gold: 500,
      wood: 100,
      stone: 50
    };

    // Performance multipliers
    const healthMultiplier = 1 + finalHealthPercentage; // 1.0 to 2.0
    const efficiencyRatio = totalTowersBuilt > 0 ? totalEnemiesDefeated / totalTowersBuilt : 1;
    const efficiencyMultiplier = Math.min(3.0, Math.max(0.5, efficiencyRatio / 5)); // Reward efficiency, baseline 5:1 ratio
    const speedMultiplier = Math.max(0.5, 2.0 - (totalPlayTimeSeconds / 600)); // Reward speed (10 min baseline)

    const totalMultiplier = healthMultiplier * efficiencyMultiplier * speedMultiplier;

    return this.multiplyReward(baseBonus, totalMultiplier);
  }

  /**
   * Get preview of next wave reward
   */
  getNextWaveRewardPreview(waveNumber: number): ResourceReward {
    const waveIndex = waveNumber - 1;
    const bonusConfig = this.config.waveCompletionBonuses[waveIndex] || this.config.waveCompletionBonuses[0];
    
    return this.multiplyReward(bonusConfig.baseReward, bonusConfig.difficultyMultiplier);
  }

  /**
   * Multiply a reward by a scalar value
   */
  private multiplyReward(reward: ResourceReward, multiplier: number): ResourceReward {
    const result: ResourceReward = {};
    
    if (reward.gold) result.gold = Math.floor(reward.gold * multiplier);
    if (reward.wood) result.wood = Math.floor(reward.wood * multiplier);
    if (reward.stone) result.stone = Math.floor(reward.stone * multiplier);
    
    return result;
  }

  /**
   * Combine multiple rewards into one
   */
  private combineRewards(rewards: ResourceReward[]): ResourceReward {
    const combined: ResourceReward = {};
    
    for (const reward of rewards) {
      if (reward.gold) combined.gold = (combined.gold || 0) + reward.gold;
      if (reward.wood) combined.wood = (combined.wood || 0) + reward.wood;
      if (reward.stone) combined.stone = (combined.stone || 0) + reward.stone;
    }
    
    return combined;
  }

  /**
   * Format reward for display
   */
  formatReward(reward: ResourceReward): string {
    const parts: string[] = [];
    
    if (reward.gold) parts.push(`🪙${reward.gold}`);
    if (reward.wood) parts.push(`🪵${reward.wood}`);
    if (reward.stone) parts.push(`🪨${reward.stone}`);
    
    return parts.join(' ');
  }

  /**
   * Check if reward is empty
   */
  isEmptyReward(reward: ResourceReward): boolean {
    return !reward.gold && !reward.wood && !reward.stone;
  }

  /**
   * Get total reward value (for scoring purposes)
   */
  getRewardValue(reward: ResourceReward): number {
    return (reward.gold || 0) + (reward.wood || 0) * 2 + (reward.stone || 0) * 5;
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<RewardCalculationConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Get current configuration
   */
  getConfig(): RewardCalculationConfig {
    return { ...this.config };
  }
}