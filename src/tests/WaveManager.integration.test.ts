import { describe, it, expect, beforeEach } from 'vitest';
import { WaveManager, WaveManagerState } from '../systems/WaveManager';
import { EnemyType } from '../entities/Enemy';
import { Vector2D } from '../utils/Vector2D';

describe('WaveManager - Integration Tests', () => {
  let waveManager: WaveManager;
  let mockSpawnPoints: Vector2D[];

  beforeEach(() => {
    mockSpawnPoints = [{ x: 0, y: 100 }];
    waveManager = new WaveManager(mockSpawnPoints);
  });

  describe('Enemy Spawning Integration', () => {
    it('should spawn enemies with correct timing', () => {
      waveManager.startWave(0);
      
      const currentWave = waveManager.getCurrentWave()!;
      const spawnTime = currentWave.spawnDelay + 100;
      
      // First spawn should work
      const enemies1 = waveManager.update(spawnTime);
      expect(enemies1).toHaveLength(1);
      expect(enemies1[0].type).toBe(EnemyType.PEASANT);
      
      // Should not spawn again immediately
      const enemies2 = waveManager.update(spawnTime + 100);
      expect(enemies2).toHaveLength(0);
    });

    it('should complete wave after spawning all enemies', () => {
      waveManager.startWave(0);
      
      const currentWave = waveManager.getCurrentWave()!;
      const enemyConfig = currentWave.enemies[0];
      let totalSpawned = 0;
      const spawnedEnemyIds: string[] = [];
      
      // Spawn all enemies
      for (let i = 0; i < enemyConfig.count; i++) {
        const spawnTime = currentWave.spawnDelay + (i * enemyConfig.spawnInterval);
        const enemies = waveManager.update(spawnTime);
        totalSpawned += enemies.length;
        enemies.forEach(enemy => spawnedEnemyIds.push(enemy.id));
      }
      
      expect(totalSpawned).toBe(enemyConfig.count);
      
      // Defeat all spawned enemies to complete the wave
      spawnedEnemyIds.forEach(id => waveManager.onEnemyDefeated(id));
      expect(waveManager.getState()).toBe(WaveManagerState.COMPLETED);
    });

    it('should handle multiple enemy types in later waves', () => {
      // Complete wave 1 first
      waveManager.startWave(0);
      const wave1 = waveManager.getCurrentWave()!;
      const wave1EnemyIds: string[] = [];
      
      for (let i = 0; i < wave1.enemies[0].count; i++) {
        const spawnTime = wave1.spawnDelay + (i * wave1.enemies[0].spawnInterval);
        const enemies = waveManager.update(spawnTime);
        enemies.forEach(enemy => wave1EnemyIds.push(enemy.id));
      }
      
      // Defeat all wave 1 enemies to complete it
      wave1EnemyIds.forEach(id => waveManager.onEnemyDefeated(id));
      expect(waveManager.getState()).toBe(WaveManagerState.COMPLETED);
      
      // Move to wave 2 which has multiple enemy types
      waveManager.nextWave();
      waveManager.startWave(0);
      
      const currentWave = waveManager.getCurrentWave()!;
      expect(currentWave.enemies.length).toBe(2); // Peasants and Knights
      
      // Should spawn peasants first
      const peasantSpawnTime = currentWave.spawnDelay + 100;
      const peasants = waveManager.update(peasantSpawnTime);
      expect(peasants.length).toBeGreaterThan(0);
      expect(peasants[0].type).toBe(EnemyType.PEASANT);
      
      // Knights should spawn later due to delay
      const knightConfig = currentWave.enemies.find(e => e.type === EnemyType.KNIGHT)!;
      const knightSpawnTime = currentWave.spawnDelay + knightConfig.delay! + 100;
      const knights = waveManager.update(knightSpawnTime);
      expect(knights.some(e => e.type === EnemyType.KNIGHT)).toBe(true);
    });
  });

  describe('Wave Progression', () => {
    it('should have increasing difficulty', () => {
      const wave1 = waveManager.getCurrentWave()!;
      
      // Complete wave 1 to advance
      waveManager.startWave(0);
      const wave1EnemyIds: string[] = [];
      for (let i = 0; i < wave1.enemies[0].count; i++) {
        const spawnTime = wave1.spawnDelay + (i * wave1.enemies[0].spawnInterval);
        const enemies = waveManager.update(spawnTime);
        enemies.forEach(enemy => wave1EnemyIds.push(enemy.id));
      }
      
      // Defeat all wave 1 enemies
      wave1EnemyIds.forEach(id => waveManager.onEnemyDefeated(id));
      expect(waveManager.getState()).toBe(WaveManagerState.COMPLETED);
      
      waveManager.nextWave();
      const wave2 = waveManager.getCurrentWave()!;
      
      // Complete wave 2 to advance
      waveManager.startWave(0);
      const wave2EnemyIds: string[] = [];
      
      // Simulate time progression to spawn all enemies from all types
      let currentTime = wave2.spawnDelay;
      const maxTime = currentTime + 30000; // 30 seconds should be enough for all enemies
      const totalWave2Enemies = wave2.enemies.reduce((sum, config) => sum + config.count, 0);
      
      while (waveManager.getSpawnedEnemyCount() < totalWave2Enemies && currentTime < maxTime) {
        const enemies = waveManager.update(currentTime);
        enemies.forEach(enemy => wave2EnemyIds.push(enemy.id));
        currentTime += 100; // Advance by 100ms
      }
      
      // Defeat all wave 2 enemies
      wave2EnemyIds.forEach(id => waveManager.onEnemyDefeated(id));
      expect(waveManager.getState()).toBe(WaveManagerState.COMPLETED);
      
      waveManager.nextWave();
      const wave3 = waveManager.getCurrentWave()!;
      
      // Check that later waves have more enemies or stronger multipliers
      const wave1Enemies = wave1.enemies.reduce((sum, e) => sum + e.count, 0);
      const wave2Enemies = wave2.enemies.reduce((sum, e) => sum + e.count, 0);
      const wave3Enemies = wave3.enemies.reduce((sum, e) => sum + e.count, 0);
      
      expect(wave2Enemies).toBeGreaterThanOrEqual(wave1Enemies);
      expect(wave3Enemies).toBeGreaterThanOrEqual(wave2Enemies);
      
      // Check for stronger multipliers in wave 3 (peasants have 1.2 health, 1.1 speed)
      const wave3HasStrongerEnemies = wave3.enemies.some(e => 
        e.healthMultiplier > 1.0 || e.speedMultiplier > 1.0
      );
      expect(wave3HasStrongerEnemies).toBe(true);
    });
  });
});