/**
 * Unit tests for GameProgressionSystem
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GameProgressionSystem } from '../systems/GameProgressionSystem';
import { WaveManager, WaveManagerState } from '../systems/WaveManager';
import { PlayerHealthSystem } from '../systems/PlayerHealthSystem';
import { ResourceManager } from '../resources/Resources';
import { Vector2D } from '../utils/Vector2D';

// Mock the dependencies
vi.mock('../systems/WaveManager');
vi.mock('../systems/PlayerHealthSystem');
vi.mock('../resources/Resources');

describe('GameProgressionSystem', () => {
  let gameProgression: GameProgressionSystem;
  let mockWaveManager: any;
  let mockPlayerHealth: any;
  let mockResourceManager: any;
  let mockEvents: {
    onWaveCompleted: ReturnType<typeof vi.fn>;
    onGameOver: ReturnType<typeof vi.fn>;
    onVictory: ReturnType<typeof vi.fn>;
    onWaveStarted: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    // Create mocked instances
    mockWaveManager = {
      getTotalWaves: vi.fn().mockReturnValue(5),
      getCurrentWaveNumber: vi.fn().mockReturnValue(1),
      getState: vi.fn().mockReturnValue(WaveManagerState.WAITING),
      getWaveProgress: vi.fn().mockReturnValue(0),
      getActiveEnemyCount: vi.fn().mockReturnValue(0),
      isAllWavesComplete: vi.fn().mockReturnValue(false),
      startWave: vi.fn().mockReturnValue(true),
      nextWave: vi.fn().mockReturnValue(true),
      update: vi.fn().mockReturnValue([]),
      reset: vi.fn(),
      on: vi.fn()
    };

    mockPlayerHealth = {
      getHealthPercentage: vi.fn().mockReturnValue(1.0),
      onEnemyEscaped: vi.fn(),
      reset: vi.fn(),
      on: vi.fn()
    };

    mockResourceManager = {
      addResources: vi.fn()
    };

    gameProgression = new GameProgressionSystem(
      mockWaveManager,
      mockPlayerHealth,
      mockResourceManager
    );

    mockEvents = {
      onWaveCompleted: vi.fn(),
      onGameOver: vi.fn(),
      onVictory: vi.fn(),
      onWaveStarted: vi.fn()
    };

    gameProgression.on('onWaveCompleted', mockEvents.onWaveCompleted);
    gameProgression.on('onGameOver', mockEvents.onGameOver);
    gameProgression.on('onVictory', mockEvents.onVictory);
    gameProgression.on('onWaveStarted', mockEvents.onWaveStarted);
  });

  describe('initialization', () => {
    it('should initialize with correct default state', () => {
      expect(gameProgression.isActive()).toBe(false);
      expect(gameProgression.isOver()).toBe(false);
      expect(gameProgression.hasPlayerWon()).toBe(false);
    });

    it('should setup event listeners on dependencies', () => {
      expect(mockWaveManager.on).toHaveBeenCalledWith('onWaveStart', expect.any(Function));
      expect(mockWaveManager.on).toHaveBeenCalledWith('onWaveComplete', expect.any(Function));
      expect(mockWaveManager.on).toHaveBeenCalledWith('onEnemySpawn', expect.any(Function));
      expect(mockWaveManager.on).toHaveBeenCalledWith('onAllWavesComplete', expect.any(Function));
      expect(mockPlayerHealth.on).toHaveBeenCalledWith('onGameOver', expect.any(Function));
      expect(mockPlayerHealth.on).toHaveBeenCalledWith('onHealthChanged', expect.any(Function));
    });
  });

  describe('game lifecycle', () => {
    it('should start game correctly', () => {
      gameProgression.startGame();
      
      expect(gameProgression.isActive()).toBe(true);
      expect(gameProgression.isOver()).toBe(false);
      expect(gameProgression.hasPlayerWon()).toBe(false);
    });

    it('should not start game if already active', () => {
      gameProgression.startGame();
      const stats1 = gameProgression.getStatistics();
      
      // Try to start again
      gameProgression.startGame();
      const stats2 = gameProgression.getStatistics();
      
      expect(stats1.gameStartTime).toBe(stats2.gameStartTime);
    });

    it('should reset game state correctly', () => {
      gameProgression.startGame();
      gameProgression.onEnemyDefeated();
      gameProgression.onTowerBuilt();
      
      gameProgression.reset();
      
      expect(gameProgression.isActive()).toBe(false);
      expect(gameProgression.isOver()).toBe(false);
      expect(gameProgression.hasPlayerWon()).toBe(false);
      expect(mockWaveManager.reset).toHaveBeenCalled();
      expect(mockPlayerHealth.reset).toHaveBeenCalled();
      
      const stats = gameProgression.getStatistics();
      expect(stats.enemiesDefeated).toBe(0);
      expect(stats.towersBuilt).toBe(0);
    });
  });

  describe('wave progression', () => {
    beforeEach(() => {
      gameProgression.startGame();
    });

    it('should handle wave start events', () => {
      // Simulate wave start event from wave manager
      const waveStartCallback = mockWaveManager.on.mock.calls.find(
        call => call[0] === 'onWaveStart'
      )?.[1];
      
      if (waveStartCallback) {
        waveStartCallback(2);
      }
      
      expect(mockEvents.onWaveStarted).toHaveBeenCalledWith(2);
      expect(gameProgression.getStatistics().currentWave).toBe(2);
    });

    it('should handle wave completion', () => {
      const reward = { gold: 100, wood: 50 };
      
      // Simulate wave complete event from wave manager
      const waveCompleteCallback = mockWaveManager.on.mock.calls.find(
        call => call[0] === 'onWaveComplete'
      )?.[1];
      
      if (waveCompleteCallback) {
        waveCompleteCallback(1, reward);
      }
      
      expect(mockResourceManager.addResources).toHaveBeenCalledWith(reward);
      expect(mockEvents.onWaveCompleted).toHaveBeenCalledWith(1, reward);
    });

    it('should start next wave when possible', () => {
      mockWaveManager.getState.mockReturnValue(WaveManagerState.WAITING);
      
      const result = gameProgression.startNextWave();
      
      expect(result).toBe(true);
      expect(mockWaveManager.startWave).toHaveBeenCalled();
    });

    it('should advance to next wave after completion', () => {
      mockWaveManager.getState.mockReturnValue(WaveManagerState.COMPLETED);
      
      const result = gameProgression.startNextWave();
      
      expect(result).toBe(true);
      expect(mockWaveManager.nextWave).toHaveBeenCalled();
      expect(mockWaveManager.startWave).toHaveBeenCalled();
    });

    it('should not start wave when game is not active', () => {
      gameProgression.reset(); // Make game inactive
      
      const result = gameProgression.startNextWave();
      
      expect(result).toBe(false);
      expect(mockWaveManager.startWave).not.toHaveBeenCalled();
    });
  });

  describe('victory conditions', () => {
    beforeEach(() => {
      gameProgression.startGame();
    });

    it('should handle victory when all waves complete', () => {
      mockWaveManager.isAllWavesComplete.mockReturnValue(true);
      mockPlayerHealth.getHealthPercentage.mockReturnValue(0.8);
      
      // Simulate all waves complete event
      const allWavesCompleteCallback = mockWaveManager.on.mock.calls.find(
        call => call[0] === 'onAllWavesComplete'
      )?.[1];
      
      if (allWavesCompleteCallback) {
        allWavesCompleteCallback();
      }
      
      expect(gameProgression.hasPlayerWon()).toBe(true);
      expect(gameProgression.isActive()).toBe(false);
      expect(mockEvents.onVictory).toHaveBeenCalled();
      
      const victoryStats = mockEvents.onVictory.mock.calls[0][0];
      expect(victoryStats.wavesCompleted).toBe(5); // All waves completed
      expect(victoryStats.finalScore).toBeGreaterThan(5000); // Should include victory bonus
    });

    it('should handle victory through wave completion event', () => {
      mockWaveManager.isAllWavesComplete.mockReturnValue(true);
      
      // Simulate wave complete event that triggers victory
      const waveCompleteCallback = mockWaveManager.on.mock.calls.find(
        call => call[0] === 'onWaveComplete'
      )?.[1];
      
      if (waveCompleteCallback) {
        waveCompleteCallback(5, { gold: 200 });
      }
      
      expect(gameProgression.hasPlayerWon()).toBe(true);
      expect(mockEvents.onVictory).toHaveBeenCalled();
    });
  });

  describe('game over conditions', () => {
    beforeEach(() => {
      gameProgression.startGame();
    });

    it('should handle game over from player health system', () => {
      // Simulate game over event from player health system
      const gameOverCallback = mockPlayerHealth.on.mock.calls.find(
        call => call[0] === 'onGameOver'
      )?.[1];
      
      if (gameOverCallback) {
        gameOverCallback();
      }
      
      expect(gameProgression.isOver()).toBe(true);
      expect(gameProgression.isActive()).toBe(false);
      expect(mockEvents.onGameOver).toHaveBeenCalled();
      
      const gameOverStats = mockEvents.onGameOver.mock.calls[0][0];
      expect(gameOverStats.wavesCompleted).toBe(0); // Current wave - 1
      expect(gameOverStats.totalWaves).toBe(5);
    });

    it('should not trigger game over multiple times', () => {
      const gameOverCallback = mockPlayerHealth.on.mock.calls.find(
        call => call[0] === 'onGameOver'
      )?.[1];
      
      if (gameOverCallback) {
        gameOverCallback();
        gameOverCallback(); // Second call should be ignored
      }
      
      expect(mockEvents.onGameOver).toHaveBeenCalledTimes(1);
    });
  });

  describe('statistics tracking', () => {
    beforeEach(() => {
      gameProgression.startGame();
    });

    it('should track enemy defeats', () => {
      gameProgression.onEnemyDefeated();
      gameProgression.onEnemyDefeated();
      
      const stats = gameProgression.getStatistics();
      expect(stats.enemiesDefeated).toBe(2);
    });

    it('should track tower builds', () => {
      gameProgression.onTowerBuilt();
      gameProgression.onTowerBuilt();
      gameProgression.onTowerBuilt();
      
      const stats = gameProgression.getStatistics();
      expect(stats.towersBuilt).toBe(3);
    });

    it('should handle enemy escapes', () => {
      gameProgression.onEnemyEscaped();
      
      expect(mockPlayerHealth.onEnemyEscaped).toHaveBeenCalled();
    });

    it('should not track statistics when game is inactive', () => {
      gameProgression.reset(); // Make game inactive
      
      gameProgression.onEnemyDefeated();
      gameProgression.onTowerBuilt();
      
      const stats = gameProgression.getStatistics();
      expect(stats.enemiesDefeated).toBe(0);
      expect(stats.towersBuilt).toBe(0);
    });
  });

  describe('wave progress information', () => {
    it('should return correct wave progress information', () => {
      mockWaveManager.getCurrentWaveNumber.mockReturnValue(3);
      mockWaveManager.getTotalWaves.mockReturnValue(5);
      mockWaveManager.getWaveProgress.mockReturnValue(0.6);
      mockWaveManager.getActiveEnemyCount.mockReturnValue(8);
      mockWaveManager.getState.mockReturnValue(WaveManagerState.SPAWNING);
      
      const progress = gameProgression.getWaveProgress();
      
      expect(progress.currentWave).toBe(3);
      expect(progress.totalWaves).toBe(5);
      expect(progress.waveProgress).toBe(0.6);
      expect(progress.activeEnemies).toBe(8);
      expect(progress.waveState).toBe(WaveManagerState.SPAWNING);
    });
  });

  describe('score calculation', () => {
    it('should calculate score with victory bonus', () => {
      gameProgression.startGame();
      gameProgression.onEnemyDefeated(); // +10
      gameProgression.onTowerBuilt(); // +50
      
      mockPlayerHealth.getHealthPercentage.mockReturnValue(0.8); // +800
      mockWaveManager.isAllWavesComplete.mockReturnValue(true);
      
      // Trigger victory
      const allWavesCompleteCallback = mockWaveManager.on.mock.calls.find(
        call => call[0] === 'onAllWavesComplete'
      )?.[1];
      
      if (allWavesCompleteCallback) {
        allWavesCompleteCallback();
      }
      
      const victoryStats = mockEvents.onVictory.mock.calls[0][0];
      // 5000 (5 waves * 1000) + 10 (1 enemy * 10) + 50 (1 tower * 50) + 5000 (victory) + 800 (health) = 10860
      expect(victoryStats.finalScore).toBe(10860);
    });

    it('should calculate score without victory bonus on game over', () => {
      gameProgression.startGame();
      gameProgression.onEnemyDefeated(); // +10
      gameProgression.onTowerBuilt(); // +50
      
      mockPlayerHealth.getHealthPercentage.mockReturnValue(0.0); // +0
      
      // Trigger game over
      const gameOverCallback = mockPlayerHealth.on.mock.calls.find(
        call => call[0] === 'onGameOver'
      )?.[1];
      
      if (gameOverCallback) {
        gameOverCallback();
      }
      
      const gameOverStats = mockEvents.onGameOver.mock.calls[0][0];
      // 0 (0 waves completed * 1000) + 10 (1 enemy * 10) + 50 (1 tower * 50) + 0 (no victory) + 0 (no health) = 60
      expect(gameOverStats.finalScore).toBe(60);
    });
  });
});