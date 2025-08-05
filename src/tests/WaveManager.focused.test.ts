import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WaveManager, WaveManagerState } from '../systems/WaveManager';
import { EnemyType } from '../entities/Enemy';
import { Vector2D } from '../utils/Vector2D';

describe('WaveManager Focused Tests', () => {
  let waveManager: WaveManager;
  let mockSpawnPoints: Vector2D[];

  beforeEach(() => {
    mockSpawnPoints = [{ x: 0, y: 100 }];
    waveManager = new WaveManager(mockSpawnPoints);
  });

  it('should emit wave start event', () => {
    const onWaveStart = vi.fn();
    waveManager.on('onWaveStart', onWaveStart);
    
    waveManager.startWave(1000);
    expect(onWaveStart).toHaveBeenCalledWith(1);
  });

  it('should spawn enemies with correct timing', () => {
    waveManager.startWave(0);
    const currentWave = waveManager.getCurrentWave()!;
    const spawnTime = currentWave.spawnDelay + 100;
    
    const enemies = waveManager.update(spawnTime);
    expect(enemies.length).toBe(1);
    expect(enemies[0].type).toBe(EnemyType.PEASANT);
  });

  it('should complete wave and emit event', () => {
    const onWaveComplete = vi.fn();
    waveManager.on('onWaveComplete', onWaveComplete);
    
    waveManager.startWave(0);
    const currentWave = waveManager.getCurrentWave()!;
    
    // Spawn all enemies and collect their IDs
    const spawnedEnemyIds: string[] = [];
    let currentTime = currentWave.spawnDelay;
    for (let i = 0; i < 10; i++) {
      const enemies = waveManager.update(currentTime);
      enemies.forEach(enemy => spawnedEnemyIds.push(enemy.id));
      currentTime += 2000;
      if (waveManager.areAllEnemiesSpawned()) {
        break;
      }
    }
    
    // Defeat all spawned enemies
    spawnedEnemyIds.forEach(id => waveManager.onEnemyDefeated(id));
    
    expect(waveManager.getState()).toBe(WaveManagerState.COMPLETED);
    expect(onWaveComplete).toHaveBeenCalledWith(1, currentWave.reward);
  });

  it('should advance to next wave', () => {
    // Complete first wave
    waveManager.startWave(0);
    const currentWave = waveManager.getCurrentWave()!;
    
    // Spawn all enemies and collect their IDs
    const spawnedEnemyIds: string[] = [];
    let currentTime = currentWave.spawnDelay;
    for (let i = 0; i < 10; i++) {
      const enemies = waveManager.update(currentTime);
      enemies.forEach(enemy => spawnedEnemyIds.push(enemy.id));
      currentTime += 2000;
      if (waveManager.areAllEnemiesSpawned()) {
        break;
      }
    }
    
    // Defeat all spawned enemies to complete the wave
    spawnedEnemyIds.forEach(id => waveManager.onEnemyDefeated(id));
    expect(waveManager.getState()).toBe(WaveManagerState.COMPLETED);
    
    const result = waveManager.nextWave();
    expect(result).toBe(true);
    expect(waveManager.getCurrentWaveNumber()).toBe(2);
  });
});