import { Enemy, EnemyType } from '../entities/Enemy';
import { EnemyFactory } from '../entities/EnemyFactory';
import { Resources, ResourceReward } from '../resources/Resources';
import { Vector2D } from '../utils/Vector2D';

/**
 * Configuration for a specific enemy type in a wave
 */
export interface WaveEnemyConfig {
  type: EnemyType;
  count: number;
  spawnInterval: number; // milliseconds between spawns of this type
  healthMultiplier: number;
  speedMultiplier: number;
  delay?: number; // optional delay before starting to spawn this enemy type
}

/**
 * Configuration for a complete wave
 */
export interface WaveConfig {
  number: number;
  enemies: WaveEnemyConfig[];
  spawnDelay: number; // delay before wave starts (milliseconds)
  reward: ResourceReward; // bonus reward for completing the wave
  description?: string;
}

/**
 * Current state of enemy spawning within a wave
 */
interface EnemySpawnState {
  config: WaveEnemyConfig;
  spawned: number;
  lastSpawnTime: number;
  startTime: number;
}

/**
 * Wave manager state
 */
export enum WaveManagerState {
  WAITING = 'waiting',
  SPAWNING = 'spawning',
  COMPLETED = 'completed'
}

/**
 * Events that the WaveManager can emit
 */
export interface WaveManagerEvents {
  onWaveStart: (waveNumber: number) => void;
  onWaveComplete: (waveNumber: number, reward: ResourceReward) => void;
  onEnemySpawn: (enemy: Enemy) => void;
  onAllWavesComplete: () => void;
}

/**
 * WaveManager handles enemy spawning, wave progression, and difficulty scaling
 */
export class WaveManager {
  private waves: WaveConfig[] = [];
  private currentWaveIndex: number = 0;
  private state: WaveManagerState = WaveManagerState.WAITING;
  private spawnStates: EnemySpawnState[] = [];
  private waveStartTime: number = 0;
  private spawnPoints: Vector2D[] = [];
  private events: Partial<WaveManagerEvents> = {};
  private activeEnemies: Set<string> = new Set(); // Track active enemy IDs
  private allEnemiesSpawned: boolean = false;

  constructor(spawnPoints: Vector2D[] = []) {
    this.spawnPoints = [...spawnPoints];
    this.initializeDefaultWaves();
  }

  /**
   * Initialize default wave configurations with progressive difficulty
   */
  private initializeDefaultWaves(): void {
    this.waves = [
      // Wave 1 - Tutorial wave
      {
        number: 1,
        spawnDelay: 2000,
        reward: { gold: 50, wood: 10 },
        enemies: [
          {
            type: EnemyType.PEASANT,
            count: 5,
            spawnInterval: 1500,
            healthMultiplier: 1.0,
            speedMultiplier: 1.0
          }
        ],
        description: "A small group of peasants approaches"
      },

      // Wave 2 - Mixed enemies
      {
        number: 2,
        spawnDelay: 3000,
        reward: { gold: 75, wood: 15 },
        enemies: [
          {
            type: EnemyType.PEASANT,
            count: 8,
            spawnInterval: 1200,
            healthMultiplier: 1.1,
            speedMultiplier: 1.0
          },
          {
            type: EnemyType.KNIGHT,
            count: 2,
            spawnInterval: 3000,
            healthMultiplier: 1.0,
            speedMultiplier: 1.0,
            delay: 5000
          }
        ],
        description: "Peasants with knight reinforcements"
      },

      // Wave 3 - Cavalry introduction
      {
        number: 3,
        spawnDelay: 4000,
        reward: { gold: 100, wood: 20, stone: 5 },
        enemies: [
          {
            type: EnemyType.PEASANT,
            count: 6,
            spawnInterval: 1000,
            healthMultiplier: 1.2,
            speedMultiplier: 1.1
          },
          {
            type: EnemyType.CAVALRY,
            count: 3,
            spawnInterval: 2500,
            healthMultiplier: 1.0,
            speedMultiplier: 1.0,
            delay: 3000
          },
          {
            type: EnemyType.KNIGHT,
            count: 2,
            spawnInterval: 4000,
            healthMultiplier: 1.1,
            speedMultiplier: 1.0,
            delay: 8000
          }
        ],
        description: "Fast cavalry joins the assault"
      },

      // Wave 4 - Increased difficulty
      {
        number: 4,
        spawnDelay: 5000,
        reward: { gold: 125, wood: 25, stone: 10 },
        enemies: [
          {
            type: EnemyType.PEASANT,
            count: 10,
            spawnInterval: 800,
            healthMultiplier: 1.3,
            speedMultiplier: 1.2
          },
          {
            type: EnemyType.KNIGHT,
            count: 4,
            spawnInterval: 2000,
            healthMultiplier: 1.2,
            speedMultiplier: 1.0,
            delay: 2000
          },
          {
            type: EnemyType.CAVALRY,
            count: 3,
            spawnInterval: 2000,
            healthMultiplier: 1.1,
            speedMultiplier: 1.1,
            delay: 6000
          }
        ],
        description: "The enemy forces grow stronger"
      },

      // Wave 5 - Boss wave with siege engine
      {
        number: 5,
        spawnDelay: 6000,
        reward: { gold: 200, wood: 40, stone: 20 },
        enemies: [
          {
            type: EnemyType.PEASANT,
            count: 8,
            spawnInterval: 600,
            healthMultiplier: 1.4,
            speedMultiplier: 1.3
          },
          {
            type: EnemyType.KNIGHT,
            count: 5,
            spawnInterval: 1500,
            healthMultiplier: 1.3,
            speedMultiplier: 1.1,
            delay: 3000
          },
          {
            type: EnemyType.CAVALRY,
            count: 4,
            spawnInterval: 1800,
            healthMultiplier: 1.2,
            speedMultiplier: 1.2,
            delay: 7000
          },
          {
            type: EnemyType.SIEGE_ENGINE,
            count: 1,
            spawnInterval: 0,
            healthMultiplier: 1.0,
            speedMultiplier: 1.0,
            delay: 12000
          }
        ],
        description: "A massive siege engine leads the final assault!"
      }
    ];
  }

  /**
   * Set spawn points for enemies
   */
  setSpawnPoints(spawnPoints: Vector2D[]): void {
    this.spawnPoints = [...spawnPoints];
  }

  /**
   * Add event listeners
   */
  on<K extends keyof WaveManagerEvents>(event: K, callback: WaveManagerEvents[K]): void {
    this.events[event] = callback;
  }

  /**
   * Start the current wave
   */
  startWave(currentTime: number = Date.now()): boolean {
    if (this.state !== WaveManagerState.WAITING || this.currentWaveIndex >= this.waves.length) {
      return false;
    }

    const currentWave = this.waves[this.currentWaveIndex];
    this.state = WaveManagerState.SPAWNING;
    this.waveStartTime = currentTime + currentWave.spawnDelay;
    
    // Initialize spawn states for each enemy type
    this.spawnStates = currentWave.enemies.map(enemyConfig => ({
      config: enemyConfig,
      spawned: 0,
      lastSpawnTime: this.waveStartTime + (enemyConfig.delay || 0) - enemyConfig.spawnInterval,
      startTime: this.waveStartTime + (enemyConfig.delay || 0)
    }));

    // Emit wave start event
    if (this.events.onWaveStart) {
      this.events.onWaveStart(currentWave.number);
    }

    return true;
  }

  /**
   * Update wave manager and spawn enemies as needed
   */
  update(currentTime: number = Date.now()): Enemy[] {
    if (this.state !== WaveManagerState.SPAWNING) {
      return [];
    }

    const spawnedEnemies: Enemy[] = [];

    // Check each enemy type for spawning
    for (const spawnState of this.spawnStates) {
      if (spawnState.spawned < spawnState.config.count) {
        // Check if it's time to spawn this enemy type
        if (currentTime >= spawnState.startTime &&
            currentTime >= spawnState.lastSpawnTime + spawnState.config.spawnInterval) {
          
          const enemy = this.spawnEnemy(spawnState.config);
          if (enemy) {
            spawnedEnemies.push(enemy);
            spawnState.spawned++;
            spawnState.lastSpawnTime = currentTime;

            // Emit enemy spawn event
            if (this.events.onEnemySpawn) {
              this.events.onEnemySpawn(enemy);
            }
          }
        }
      }
    }

    // Check if wave completion should be evaluated
    this.checkWaveCompletion();

    return spawnedEnemies;
  }

  /**
   * Spawn a single enemy based on configuration
   */
  private spawnEnemy(config: WaveEnemyConfig): Enemy | null {
    if (this.spawnPoints.length === 0) {
      console.warn('No spawn points available for enemy spawning');
      return null;
    }

    // Choose a random spawn point
    const spawnPoint = this.spawnPoints[Math.floor(Math.random() * this.spawnPoints.length)];
    
    // Create enemy with multipliers
    const enemy = EnemyFactory.createEnemyWithMultipliers(
      config.type,
      { ...spawnPoint },
      config.healthMultiplier,
      config.speedMultiplier,
      this.getRewardMultiplier()
    );

    // Track this enemy as active
    this.activeEnemies.add(enemy.id);

    return enemy;
  }

  /**
   * Notify wave manager that an enemy has been defeated
   */
  onEnemyDefeated(enemyId: string): void {
    console.log(`WaveManager: Enemy ${enemyId} defeated. Active enemies before: ${this.activeEnemies.size}`);
    this.activeEnemies.delete(enemyId);
    console.log(`WaveManager: Active enemies after: ${this.activeEnemies.size}`);
    this.checkWaveCompletion();
  }

  /**
   * Notify wave manager that an enemy has reached the end (escaped)
   */
  onEnemyEscaped(enemyId: string): void {
    this.activeEnemies.delete(enemyId);
    this.checkWaveCompletion();
  }

  /**
   * Check if wave should be completed based on enemy status
   */
  private checkWaveCompletion(): void {
    if (this.state !== WaveManagerState.SPAWNING) {
      return;
    }

    // Check if all enemies have been spawned
    const allSpawned = this.spawnStates.every(state => 
      state.spawned >= state.config.count
    );

    // Debug logging
    const totalEnemiesExpected = this.spawnStates.reduce((sum, state) => sum + state.config.count, 0);
    const totalEnemiesSpawned = this.spawnStates.reduce((sum, state) => sum + state.spawned, 0);
    
    console.log(`Wave completion check: Expected: ${totalEnemiesExpected}, Spawned: ${totalEnemiesSpawned}, Active: ${this.activeEnemies.size}, All spawned: ${allSpawned}`);

    // Wave is complete when all enemies are spawned AND no active enemies remain
    if (allSpawned && this.activeEnemies.size === 0) {
      console.log('Wave completed! Moving to next wave...');
      this.completeWave();
    }
  }

  /**
   * Get reward multiplier based on current wave
   */
  private getRewardMultiplier(): number {
    return 1 + (this.currentWaveIndex * 0.1); // 10% increase per wave
  }

  /**
   * Complete the current wave
   */
  private completeWave(): void {
    if (this.state !== WaveManagerState.SPAWNING) {
      return;
    }

    const currentWave = this.waves[this.currentWaveIndex];
    this.state = WaveManagerState.COMPLETED;

    // Emit wave complete event
    if (this.events.onWaveComplete) {
      this.events.onWaveComplete(currentWave.number, currentWave.reward);
    }

    // Check if all waves are complete
    if (this.currentWaveIndex >= this.waves.length - 1) {
      if (this.events.onAllWavesComplete) {
        this.events.onAllWavesComplete();
      }
    }
  }

  /**
   * Advance to the next wave
   */
  nextWave(): boolean {
    if (this.state !== WaveManagerState.COMPLETED) {
      return false;
    }

    this.currentWaveIndex++;
    if (this.currentWaveIndex >= this.waves.length) {
      return false; // No more waves
    }

    this.state = WaveManagerState.WAITING;
    this.spawnStates = [];
    this.activeEnemies.clear(); // Clear active enemies for new wave
    this.allEnemiesSpawned = false;
    return true;
  }

  /**
   * Get current wave information
   */
  getCurrentWave(): WaveConfig | null {
    if (this.currentWaveIndex >= this.waves.length) {
      return null;
    }
    return this.waves[this.currentWaveIndex];
  }

  /**
   * Get current wave number (1-based)
   */
  getCurrentWaveNumber(): number {
    return this.currentWaveIndex + 1;
  }

  /**
   * Get total number of waves
   */
  getTotalWaves(): number {
    return this.waves.length;
  }

  /**
   * Get current wave manager state
   */
  getState(): WaveManagerState {
    return this.state;
  }

  /**
   * Check if all waves are complete
   */
  isAllWavesComplete(): boolean {
    return this.currentWaveIndex >= this.waves.length;
  }

  /**
   * Get wave progress (0-1) for current wave
   * Progress is based on enemies defeated, not just spawned
   */
  getWaveProgress(): number {
    if (this.state !== WaveManagerState.SPAWNING) {
      return this.state === WaveManagerState.COMPLETED ? 1 : 0;
    }

    const currentWave = this.waves[this.currentWaveIndex];
    const totalEnemies = currentWave.enemies.reduce((sum, enemy) => sum + enemy.count, 0);
    const spawnedEnemies = this.spawnStates.reduce((sum, state) => sum + state.spawned, 0);
    const defeatedEnemies = spawnedEnemies - this.activeEnemies.size;

    return totalEnemies > 0 ? defeatedEnemies / totalEnemies : 0;
  }

  /**
   * Get count of active enemies in current wave
   */
  getActiveEnemyCount(): number {
    return this.activeEnemies.size;
  }

  /**
   * Get count of enemies spawned in current wave
   */
  getSpawnedEnemyCount(): number {
    return this.spawnStates.reduce((sum, state) => sum + state.spawned, 0);
  }

  /**
   * Check if all enemies for current wave have been spawned
   */
  areAllEnemiesSpawned(): boolean {
    return this.spawnStates.every(state => state.spawned >= state.config.count);
  }

  /**
   * Reset wave manager to initial state
   */
  reset(): void {
    this.currentWaveIndex = 0;
    this.state = WaveManagerState.WAITING;
    this.spawnStates = [];
    this.waveStartTime = 0;
    this.activeEnemies.clear();
    this.allEnemiesSpawned = false;
  }

  /**
   * Register callback for enemy spawn events (for GameController integration)
   */
  public onEnemySpawn(callback: (enemy: any) => void): void {
    this.on('onEnemySpawn', callback);
  }

  /**
   * Register callback for wave completion events (for GameController integration)
   */
  public onWaveCompleted(callback: (waveNumber: number) => void): void {
    this.on('onWaveComplete', (waveNumber: number, reward: any) => {
      callback(waveNumber);
    });
  }

  /**
   * Add custom wave configuration
   */
  addWave(wave: WaveConfig): void {
    this.waves.push(wave);
  }

  /**
   * Set custom wave configurations (replaces default waves)
   */
  setWaves(waves: WaveConfig[]): void {
    this.waves = [...waves];
    this.reset();
  }
}