import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WaveManager, WaveManagerState } from '../systems/WaveManager';
import { EnemyType } from '../entities/Enemy';
import { Vector2D } from '../utils/Vector2D';

describe('WaveManager - Simple Tests', () => {
  let waveManager: WaveManager;
  let mockSpawnPoints: Vector2D[];

  beforeEach(() => {
    mockSpawnPoints = [{ x: 0, y: 100 }];
    waveManager = new WaveManager(mockSpawnPoints);
  });

  describe('Basic Functionality', () => {
    it('should initialize correctly', () => {
      expect(waveManager.getCurrentWaveNumber()).toBe(1);
      expect(waveManager.getTotalWaves()).toBe(5);
      expect(waveManager.getState()).toBe(WaveManagerState.WAITING);
    });

    it('should start wave', () => {
      const result = waveManager.startWave(1000);
      expect(result).toBe(true);
      expect(waveManager.getState()).toBe(WaveManagerState.SPAWNING);
    });

    it('should not start wave twice', () => {
      waveManager.startWave(1000);
      const result = waveManager.startWave(2000);
      expect(result).toBe(false);
    });

    it('should emit wave start event', () => {
      const onWaveStart = vi.fn();
      waveManager.on('onWaveStart', onWaveStart);
      
      waveManager.startWave(1000);
      expect(onWaveStart).toHaveBeenCalledWith(1);
    });

    it('should advance to next wave', () => {
      // Manually set state to completed
      waveManager.startWave(0);
      // Force completion by accessing private method through any
      (waveManager as any).completeWave();
      
      const result = waveManager.nextWave();
      expect(result).toBe(true);
      expect(waveManager.getCurrentWaveNumber()).toBe(2);
      expect(waveManager.getState()).toBe(WaveManagerState.WAITING);
    });

    it('should reset correctly', () => {
      waveManager.nextWave();
      waveManager.reset();
      
      expect(waveManager.getCurrentWaveNumber()).toBe(1);
      expect(waveManager.getState()).toBe(WaveManagerState.WAITING);
    });

    it('should handle wave configuration', () => {
      const currentWave = waveManager.getCurrentWave();
      expect(currentWave).toBeTruthy();
      expect(currentWave!.number).toBe(1);
      expect(currentWave!.enemies[0].type).toBe(EnemyType.PEASANT);
    });
  });
});