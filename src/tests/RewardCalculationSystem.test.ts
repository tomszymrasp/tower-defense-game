/**
 * Unit tests for RewardCalculationSystem
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { RewardCalculationSystem } from '../systems/RewardCalculationSystem';
import { EnemyType } from '../entities/Enemy';

describe('RewardCalculationSystem', () => {
  let rewardSystem: RewardCalculationSystem;

  beforeEach(() => {
    rewardSystem = new RewardCalculationSystem();
  });

  describe('enemy reward calculation', () => {
    it('should calculate correct base rewards for different enemy types', () => {
      const peasantReward = rewardSystem.calculateEnemyReward(EnemyType.PEASANT, 1);
      const knightReward = rewardSystem.calculateEnemyReward(EnemyType.KNIGHT, 1);
      const cavalryReward = rewardSystem.calculateEnemyReward(EnemyType.CAVALRY, 1);
      const siegeReward = rewardSystem.calculateEnemyReward(EnemyType.SIEGE_ENGINE, 1);

      expect(peasantReward).toEqual({ gold: 5, wood: 1 });
      expect(knightReward).toEqual({ gold: 15, wood: 2, stone: 1 });
      expect(cavalryReward).toEqual({ gold: 12, wood: 3 });
      expect(siegeReward).toEqual({ gold: 50, wood: 10, stone: 5 });
    });

    it('should scale rewards with wave difficulty', () => {
      const wave1Reward = rewardSystem.calculateEnemyReward(EnemyType.PEASANT, 1);
      const wave3Reward = rewardSystem.calculateEnemyReward(EnemyType.PEASANT, 3);
      const wave5Reward = rewardSystem.calculateEnemyReward(EnemyType.PEASANT, 5);

      expect(wave1Reward.gold).toBe(5);
      expect(wave3Reward.gold).toBe(7); // 5 * 1.4 = 7
      expect(wave5Reward.gold).toBe(9); // 5 * 1.8 = 9
    });

    it('should handle unknown enemy types with fallback reward', () => {
      const unknownReward = rewardSystem.calculateEnemyReward('unknown' as EnemyType, 1);
      expect(unknownReward).toEqual({ gold: 1 });
    });
  });

  describe('wave completion reward calculation', () => {
    it('should calculate base wave completion rewards', () => {
      const result = rewardSystem.calculateWaveCompletionReward(1, 180, 0.5, 2);
      
      expect(result.baseReward).toEqual({ gold: 50, wood: 10 });
      expect(result.totalReward.gold).toBeGreaterThanOrEqual(50);
      expect(result.totalReward.wood).toBeGreaterThanOrEqual(10);
    });

    it('should award speed bonus for quick completion', () => {
      const quickResult = rewardSystem.calculateWaveCompletionReward(1, 60, 0.5, 2); // 1 minute
      const slowResult = rewardSystem.calculateWaveCompletionReward(1, 180, 0.5, 2); // 3 minutes

      expect(quickResult.speedBonus).toEqual({ gold: 20 });
      expect(slowResult.speedBonus).toEqual({});
      expect(quickResult.totalReward.gold).toBeGreaterThan(slowResult.totalReward.gold);
    });

    it('should award health bonus for maintaining high health', () => {
      const highHealthResult = rewardSystem.calculateWaveCompletionReward(1, 180, 0.9, 2);
      const lowHealthResult = rewardSystem.calculateWaveCompletionReward(1, 180, 0.5, 2);

      expect(highHealthResult.healthBonus).toEqual({ gold: 10 });
      expect(lowHealthResult.healthBonus).toEqual({});
      expect(highHealthResult.totalReward.gold).toBeGreaterThan(lowHealthResult.totalReward.gold);
    });

    it('should award perfect bonus for no enemies escaping', () => {
      const perfectResult = rewardSystem.calculateWaveCompletionReward(1, 180, 0.5, 0);
      const imperfectResult = rewardSystem.calculateWaveCompletionReward(1, 180, 0.5, 2);

      expect(perfectResult.perfectBonus).toEqual({ gold: 25, wood: 5 });
      expect(imperfectResult.perfectBonus).toEqual({});
      expect(perfectResult.totalReward.gold).toBeGreaterThan(imperfectResult.totalReward.gold);
    });

    it('should combine all bonuses correctly', () => {
      const perfectResult = rewardSystem.calculateWaveCompletionReward(1, 60, 0.9, 0);
      
      expect(perfectResult.baseReward).toEqual({ gold: 50, wood: 10 });
      expect(perfectResult.speedBonus).toEqual({ gold: 20 });
      expect(perfectResult.healthBonus).toEqual({ gold: 10 });
      expect(perfectResult.perfectBonus).toEqual({ gold: 25, wood: 5 });
      expect(perfectResult.totalReward).toEqual({ gold: 105, wood: 15 });
    });

    it('should scale rewards for higher waves', () => {
      const wave1Result = rewardSystem.calculateWaveCompletionReward(1, 180, 0.5, 2);
      const wave3Result = rewardSystem.calculateWaveCompletionReward(3, 180, 0.5, 2);

      expect(wave3Result.baseReward.gold).toBeGreaterThan(wave1Result.baseReward.gold);
      expect(wave3Result.totalReward.gold).toBeGreaterThan(wave1Result.totalReward.gold);
    });
  });

  describe('victory bonus calculation', () => {
    it('should calculate victory bonus based on performance', () => {
      const victoryBonus = rewardSystem.calculateVictoryBonus(5, 50, 10, 0.8, 300);
      
      expect(victoryBonus.gold).toBeGreaterThan(500); // Base bonus is 500
      expect(victoryBonus.wood).toBeGreaterThan(100);
      expect(victoryBonus.stone).toBeGreaterThan(50);
    });

    it('should reward high health percentage', () => {
      const highHealthBonus = rewardSystem.calculateVictoryBonus(5, 50, 10, 1.0, 300);
      const lowHealthBonus = rewardSystem.calculateVictoryBonus(5, 50, 10, 0.2, 300);

      expect(highHealthBonus.gold).toBeGreaterThan(lowHealthBonus.gold);
    });

    it('should reward efficiency (enemies defeated per tower)', () => {
      const efficientBonus = rewardSystem.calculateVictoryBonus(5, 100, 10, 0.8, 300); // 10:1 ratio
      const inefficientBonus = rewardSystem.calculateVictoryBonus(5, 50, 25, 0.8, 300); // 2:1 ratio

      expect(efficientBonus.gold).toBeGreaterThan(inefficientBonus.gold);
    });

    it('should reward speed completion', () => {
      const fastBonus = rewardSystem.calculateVictoryBonus(5, 50, 10, 0.8, 300); // 5 minutes
      const slowBonus = rewardSystem.calculateVictoryBonus(5, 50, 10, 0.8, 900); // 15 minutes

      expect(fastBonus.gold).toBeGreaterThan(slowBonus.gold);
    });
  });

  describe('next wave reward preview', () => {
    it('should provide preview of next wave rewards', () => {
      const wave1Preview = rewardSystem.getNextWaveRewardPreview(1);
      const wave3Preview = rewardSystem.getNextWaveRewardPreview(3);

      expect(wave1Preview).toEqual({ gold: 50, wood: 10 });
      expect(wave3Preview.gold).toBeGreaterThan(wave1Preview.gold);
    });

    it('should handle waves beyond configured bonuses', () => {
      const wave10Preview = rewardSystem.getNextWaveRewardPreview(10);
      expect(wave10Preview).toEqual({ gold: 50, wood: 10 }); // Falls back to first wave config
    });
  });

  describe('utility functions', () => {
    it('should format rewards for display', () => {
      const reward = { gold: 100, wood: 50, stone: 25 };
      const formatted = rewardSystem.formatReward(reward);
      
      expect(formatted).toBe('🪙100 🪵50 🪨25');
    });

    it('should format partial rewards', () => {
      const goldOnly = { gold: 100 };
      const woodStone = { wood: 50, stone: 25 };
      
      expect(rewardSystem.formatReward(goldOnly)).toBe('🪙100');
      expect(rewardSystem.formatReward(woodStone)).toBe('🪵50 🪨25');
    });

    it('should detect empty rewards', () => {
      const emptyReward = {};
      const nonEmptyReward = { gold: 1 };
      
      expect(rewardSystem.isEmptyReward(emptyReward)).toBe(true);
      expect(rewardSystem.isEmptyReward(nonEmptyReward)).toBe(false);
    });

    it('should calculate reward value correctly', () => {
      const reward = { gold: 100, wood: 50, stone: 25 };
      const value = rewardSystem.getRewardValue(reward);
      
      // gold * 1 + wood * 2 + stone * 5 = 100 + 100 + 125 = 325
      expect(value).toBe(325);
    });

    it('should handle partial rewards in value calculation', () => {
      const goldOnly = { gold: 100 };
      const stoneOnly = { stone: 10 };
      
      expect(rewardSystem.getRewardValue(goldOnly)).toBe(100);
      expect(rewardSystem.getRewardValue(stoneOnly)).toBe(50);
    });
  });

  describe('configuration management', () => {
    it('should allow configuration updates', () => {
      const newConfig = {
        speedBonusThreshold: 90,
        healthBonusThreshold: 0.9
      };
      
      rewardSystem.updateConfig(newConfig);
      const config = rewardSystem.getConfig();
      
      expect(config.speedBonusThreshold).toBe(90);
      expect(config.healthBonusThreshold).toBe(0.9);
    });

    it('should preserve existing config when updating', () => {
      const originalConfig = rewardSystem.getConfig();
      
      rewardSystem.updateConfig({ speedBonusThreshold: 90 });
      const updatedConfig = rewardSystem.getConfig();
      
      expect(updatedConfig.speedBonusThreshold).toBe(90);
      expect(updatedConfig.healthBonusThreshold).toBe(originalConfig.healthBonusThreshold);
      expect(updatedConfig.difficultyScaling).toBe(originalConfig.difficultyScaling);
    });
  });
});