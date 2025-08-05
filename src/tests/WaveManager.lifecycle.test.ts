import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WaveManager, WaveManagerState } from '../systems/WaveManager';
import { EnemyType } from '../entities/Enemy';
import { Vector2D } from '../utils/Vector2D';

describe('WaveManager - Enemy Lifecycle Tests', () => {
  let waveManager: WaveManager;
  let mockSpawnPoints: Vector2D[];

  beforeEach(() => {
    mockSpawnPoints = [{ x: 0, y: 100 }];
    waveManager = new WaveManager(mockSpawnPoints);
  });

  describe('Enemy Lifecycle Tracking', () => {
    it('should track active enemies when spawned', () => {
      waveManager.startWave(0);
      const currentWave = waveManager.getCurrentWave()!;
      const spawnTime = currentWave.spawnDelay + 100;
      
      // Spawn first enemy
      const enemies = waveManager.update(spawnTime);
      expect(enemies).toHaveLength(1);
      expect(waveManager.getActiveEnemyCount()).toBe(1);
      expect(waveManager.getSpawnedEnemyCount()).toBe(1);
    });

    it('should remove enemy from active list when defeated', () => {
      waveManager.startWave(0);
      const currentWave = waveManager.getCurrentWave()!;
      const spawnTime = currentWave.spawnDelay + 100;
      
      // Spawn enemy
      const enemies = waveManager.update(spawnTime);
      const enemyId = enemies[0].id;
      expect(waveManager.getActiveEnemyCount()).toBe(1);
      
      // Defeat enemy
      waveManager.onEnemyDefeated(enemyId);
      expect(waveManager.getActiveEnemyCount()).toBe(0);
    });

    it('should remove enemy from active list when escaped', () => {
      waveManager.startWave(0);
      const currentWave = waveManager.getCurrentWave()!;
      const spawnTime = currentWave.spawnDelay + 100;
      
      // Spawn enemy
      const enemies = waveManager.update(spawnTime);
      const enemyId = enemies[0].id;
      expect(waveManager.getActiveEnemyCount()).toBe(1);
      
      // Enemy escapes
      waveManager.onEnemyEscaped(enemyId);
      expect(waveManager.getActiveEnemyCount()).toBe(0);
    });

    it('should not complete wave until all enemies are spawned and defeated', () => {
      const onWaveComplete = vi.fn();
      waveManager.on('onWaveComplete', onWaveComplete);
      
      waveManager.startWave(0);
      const currentWave = waveManager.getCurrentWave()!;
      const enemyConfig = currentWave.enemies[0];
      
      // Spawn and defeat enemies one by one
      const spawnedEnemyIds: string[] = [];
      
      for (let i = 0; i < enemyConfig.count; i++) {
        const spawnTime = currentWave.spawnDelay + (i * enemyConfig.spawnInterval);
        const enemies = waveManager.update(spawnTime);
        
        if (enemies.length > 0) {
          spawnedEnemyIds.push(enemies[0].id);
        }
        
        // Wave should not be complete yet if there are still active enemies
        if (i < enemyConfig.count - 1) {
          expect(waveManager.getState()).toBe(WaveManagerState.SPAWNING);
          expect(onWaveComplete).not.toHaveBeenCalled();
        }
      }
      
      // Defeat all enemies except the last one
      for (let i = 0; i < spawnedEnemyIds.length - 1; i++) {
        waveManager.onEnemyDefeated(spawnedEnemyIds[i]);
        expect(waveManager.getState()).toBe(WaveManagerState.SPAWNING);
        expect(onWaveComplete).not.toHaveBeenCalled();
      }
      
      // Defeat the last enemy - now wave should complete
      waveManager.onEnemyDefeated(spawnedEnemyIds[spawnedEnemyIds.length - 1]);
      expect(waveManager.getState()).toBe(WaveManagerState.COMPLETED);
      expect(onWaveComplete).toHaveBeenCalledWith(1, currentWave.reward);
    });

    it('should calculate wave progress based on defeated enemies', () => {
      waveManager.startWave(0);
      const currentWave = waveManager.getCurrentWave()!;
      const enemyConfig = currentWave.enemies[0];
      
      // Initially no progress
      expect(waveManager.getWaveProgress()).toBe(0);
      
      // Spawn all enemies
      const spawnedEnemyIds: string[] = [];
      for (let i = 0; i < enemyConfig.count; i++) {
        const spawnTime = currentWave.spawnDelay + (i * enemyConfig.spawnInterval);
        const enemies = waveManager.update(spawnTime);
        if (enemies.length > 0) {
          spawnedEnemyIds.push(enemies[0].id);
        }
      }
      
      // Still no progress since no enemies defeated
      expect(waveManager.getWaveProgress()).toBe(0);
      
      // Defeat half the enemies
      const halfCount = Math.floor(enemyConfig.count / 2);
      for (let i = 0; i < halfCount; i++) {
        waveManager.onEnemyDefeated(spawnedEnemyIds[i]);
      }
      
      const expectedProgress = halfCount / enemyConfig.count;
      expect(waveManager.getWaveProgress()).toBeCloseTo(expectedProgress, 2);
      
      // Defeat all enemies
      for (let i = halfCount; i < spawnedEnemyIds.length; i++) {
        waveManager.onEnemyDefeated(spawnedEnemyIds[i]);
      }
      
      expect(waveManager.getWaveProgress()).toBe(1);
    });
  });

  describe('Multi-Enemy Type Wave Lifecycle', () => {
    it('should handle complex waves with multiple enemy types', () => {
      // Complete wave 1 to get to wave 2 (which has multiple enemy types)
      waveManager.startWave(0);
      const wave1 = waveManager.getCurrentWave()!;
      
      // Spawn and defeat all wave 1 enemies
      const wave1EnemyIds: string[] = [];
      for (let i = 0; i < wave1.enemies[0].count; i++) {
        const spawnTime = wave1.spawnDelay + (i * wave1.enemies[0].spawnInterval);
        const enemies = waveManager.update(spawnTime);
        if (enemies.length > 0) {
          wave1EnemyIds.push(enemies[0].id);
        }
      }
      
      wave1EnemyIds.forEach(id => waveManager.onEnemyDefeated(id));
      expect(waveManager.getState()).toBe(WaveManagerState.COMPLETED);
      
      // Move to wave 2
      waveManager.nextWave();
      waveManager.startWave(0);
      
      const wave2 = waveManager.getCurrentWave()!;
      expect(wave2.enemies.length).toBe(2); // Peasants and Knights
      
      const onWaveComplete = vi.fn();
      waveManager.on('onWaveComplete', onWaveComplete);
      
      // Spawn all enemies from both types
      const allEnemyIds: string[] = [];
      const totalEnemies = wave2.enemies.reduce((sum, config) => sum + config.count, 0);
      
      // Simulate time progression to spawn all enemies
      let currentTime = wave2.spawnDelay;
      const maxTime = currentTime + 20000; // 20 seconds should be enough
      
      while (waveManager.getSpawnedEnemyCount() < totalEnemies && currentTime < maxTime) {
        const enemies = waveManager.update(currentTime);
        enemies.forEach(enemy => allEnemyIds.push(enemy.id));
        currentTime += 100; // Advance by 100ms
      }
      
      expect(allEnemyIds.length).toBe(totalEnemies);
      expect(waveManager.areAllEnemiesSpawned()).toBe(true);
      expect(waveManager.getState()).toBe(WaveManagerState.SPAWNING); // Still spawning until all defeated
      
      // Defeat all enemies
      allEnemyIds.forEach(id => waveManager.onEnemyDefeated(id));
      
      expect(waveManager.getState()).toBe(WaveManagerState.COMPLETED);
      expect(onWaveComplete).toHaveBeenCalledWith(2, wave2.reward);
    });
  });

  describe('Wave Reset and Cleanup', () => {
    it('should clear active enemies when resetting', () => {
      waveManager.startWave(0);
      const currentWave = waveManager.getCurrentWave()!;
      const spawnTime = currentWave.spawnDelay + 100;
      
      // Spawn some enemies
      waveManager.update(spawnTime);
      waveManager.update(spawnTime + 2000);
      
      expect(waveManager.getActiveEnemyCount()).toBeGreaterThan(0);
      
      // Reset should clear active enemies
      waveManager.reset();
      expect(waveManager.getActiveEnemyCount()).toBe(0);
      expect(waveManager.getState()).toBe(WaveManagerState.WAITING);
    });

    it('should clear active enemies when advancing to next wave', () => {
      // Complete wave 1
      waveManager.startWave(0);
      const wave1 = waveManager.getCurrentWave()!;
      
      const wave1EnemyIds: string[] = [];
      for (let i = 0; i < wave1.enemies[0].count; i++) {
        const spawnTime = wave1.spawnDelay + (i * wave1.enemies[0].spawnInterval);
        const enemies = waveManager.update(spawnTime);
        if (enemies.length > 0) {
          wave1EnemyIds.push(enemies[0].id);
        }
      }
      
      wave1EnemyIds.forEach(id => waveManager.onEnemyDefeated(id));
      expect(waveManager.getState()).toBe(WaveManagerState.COMPLETED);
      
      // Advance to next wave should clear any remaining tracking
      const result = waveManager.nextWave();
      expect(result).toBe(true);
      expect(waveManager.getActiveEnemyCount()).toBe(0);
      expect(waveManager.getState()).toBe(WaveManagerState.WAITING);
    });
  });
});