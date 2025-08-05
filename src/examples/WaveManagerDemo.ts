import { WaveManager, WaveManagerState } from '../systems/WaveManager';
import { Vector2D } from '../utils/Vector2D';

/**
 * Demo showing how to use WaveManager for enemy spawning and wave management
 */
export class WaveManagerDemo {
  private waveManager: WaveManager;
  private enemies: any[] = [];
  private isRunning: boolean = false;

  constructor() {
    // Set up spawn points where enemies will appear
    const spawnPoints: Vector2D[] = [
      { x: 0, y: 150 },
      { x: 0, y: 250 },
      { x: 0, y: 350 }
    ];

    this.waveManager = new WaveManager(spawnPoints);
    this.setupEventHandlers();
  }

  /**
   * Set up event handlers for wave manager events
   */
  private setupEventHandlers(): void {
    this.waveManager.on('onWaveStart', (waveNumber) => {
      console.log(`🌊 Wave ${waveNumber} started!`);
      const currentWave = this.waveManager.getCurrentWave();
      if (currentWave?.description) {
        console.log(`📖 ${currentWave.description}`);
      }
    });

    this.waveManager.on('onEnemySpawn', (enemy) => {
      console.log(`👹 Enemy spawned: ${enemy.type} (ID: ${enemy.id}) at (${enemy.position.x}, ${enemy.position.y})`);
      this.enemies.push(enemy);
      
      // Simulate enemy defeat after a random time (for demo purposes)
      const defeatTime = Math.random() * 3000 + 1000; // 1-4 seconds
      setTimeout(() => {
        this.simulateEnemyDefeat(enemy.id);
      }, defeatTime);
    });

    this.waveManager.on('onWaveComplete', (waveNumber, reward) => {
      console.log(`✅ Wave ${waveNumber} completed!`);
      console.log(`💰 Rewards: Gold: ${reward.gold}, Wood: ${reward.wood || 0}, Stone: ${reward.stone || 0}`);
    });

    this.waveManager.on('onAllWavesComplete', () => {
      console.log('🎉 All waves completed! Victory!');
      this.isRunning = false;
    });
  }

  /**
   * Simulate enemy defeat (for demo purposes)
   */
  private simulateEnemyDefeat(enemyId: string): void {
    const enemyIndex = this.enemies.findIndex(e => e.id === enemyId);
    if (enemyIndex !== -1) {
      const enemy = this.enemies[enemyIndex];
      console.log(`💀 Enemy defeated: ${enemy.type} (ID: ${enemyId})`);
      this.enemies.splice(enemyIndex, 1);
      this.waveManager.onEnemyDefeated(enemyId);
    }
  }

  /**
   * Start the wave manager demo
   */
  start(): void {
    console.log('🎮 Starting Wave Manager Demo');
    console.log(`📊 Total waves: ${this.waveManager.getTotalWaves()}`);
    
    this.isRunning = true;
    this.startNextWave();
    this.gameLoop();
  }

  /**
   * Start the next wave
   */
  private startNextWave(): void {
    if (this.waveManager.getState() === WaveManagerState.WAITING) {
      const currentWave = this.waveManager.getCurrentWave();
      if (currentWave) {
        console.log(`🚀 Starting wave ${currentWave.number}...`);
        this.waveManager.startWave();
      }
    }
  }

  /**
   * Main game loop
   */
  private gameLoop(): void {
    if (!this.isRunning) return;

    // Update wave manager
    this.waveManager.update();
    
    // Show wave progress and active enemy count
    if (this.waveManager.getState() === WaveManagerState.SPAWNING) {
      const progress = this.waveManager.getWaveProgress();
      const progressBar = '█'.repeat(Math.floor(progress * 20)) + '░'.repeat(20 - Math.floor(progress * 20));
      const activeEnemies = this.waveManager.getActiveEnemyCount();
      const spawnedEnemies = this.waveManager.getSpawnedEnemyCount();
      console.log(`📈 Wave Progress: [${progressBar}] ${Math.floor(progress * 100)}% | Active: ${activeEnemies} | Spawned: ${spawnedEnemies}`);
    }

    // Check if wave is completed and advance to next
    if (this.waveManager.getState() === WaveManagerState.COMPLETED) {
      setTimeout(() => {
        if (this.waveManager.nextWave()) {
          console.log('⏳ Preparing next wave...');
          setTimeout(() => this.startNextWave(), 2000);
        }
      }, 1000);
    }

    // Continue game loop
    setTimeout(() => this.gameLoop(), 500);
  }

  /**
   * Get current game state for display
   */
  getGameState() {
    return {
      currentWave: this.waveManager.getCurrentWaveNumber(),
      totalWaves: this.waveManager.getTotalWaves(),
      state: this.waveManager.getState(),
      progress: this.waveManager.getWaveProgress(),
      enemiesSpawned: this.enemies.length,
      isComplete: this.waveManager.isAllWavesComplete()
    };
  }

  /**
   * Stop the demo
   */
  stop(): void {
    this.isRunning = false;
    console.log('🛑 Demo stopped');
  }
}

// Example usage:
// const demo = new WaveManagerDemo();
// demo.start();