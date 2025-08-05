/**
 * Game progression system that manages wave completion, victory conditions, and game statistics
 */

import { WaveManager, WaveManagerState } from './WaveManager';
import { PlayerHealthSystem } from './PlayerHealthSystem';
import { ResourceManager, Resources } from '../resources/Resources';
import { GameOverStats } from '../ui/GameOverScreen';

export interface GameProgressionEvents {
  onWaveCompleted: (waveNumber: number, reward: Resources) => void;
  onGameOver: (stats: GameOverStats) => void;
  onVictory: (stats: GameOverStats) => void;
  onWaveStarted: (waveNumber: number) => void;
}

export interface GameStatistics {
  enemiesDefeated: number;
  towersBuilt: number;
  gameStartTime: number;
  currentWave: number;
}

/**
 * GameProgressionSystem manages overall game progression, win/lose conditions, and statistics
 */
export class GameProgressionSystem {
  private waveManager: WaveManager;
  private playerHealthSystem: PlayerHealthSystem;
  private resourceManager: ResourceManager;
  private events: Partial<GameProgressionEvents> = {};
  private statistics: GameStatistics;
  private isGameActive: boolean = false;
  private isGameOver: boolean = false;
  private hasWon: boolean = false;

  constructor(
    waveManager: WaveManager,
    playerHealthSystem: PlayerHealthSystem,
    resourceManager: ResourceManager
  ) {
    this.waveManager = waveManager;
    this.playerHealthSystem = playerHealthSystem;
    this.resourceManager = resourceManager;
    
    this.statistics = {
      enemiesDefeated: 0,
      towersBuilt: 0,
      gameStartTime: Date.now(),
      currentWave: 1
    };

    this.setupEventListeners();
  }

  /**
   * Setup event listeners for wave manager and player health system
   */
  private setupEventListeners(): void {
    // Wave manager events
    this.waveManager.on('onWaveStart', (waveNumber) => {
      this.statistics.currentWave = waveNumber;
      if (this.events.onWaveStarted) {
        this.events.onWaveStarted(waveNumber);
      }
    });

    this.waveManager.on('onWaveComplete', (waveNumber, reward) => {
      this.handleWaveCompletion(waveNumber, reward);
    });

    this.waveManager.on('onEnemySpawn', (enemy) => {
      // Track spawned enemies if needed
    });

    this.waveManager.on('onAllWavesComplete', () => {
      this.handleVictory();
    });

    // Player health system events
    this.playerHealthSystem.on('onGameOver', () => {
      this.handleGameOver();
    });

    this.playerHealthSystem.on('onHealthChanged', (currentHealth, maxHealth) => {
      // Health change handling if needed
    });
  }

  /**
   * Register event listeners
   */
  on<K extends keyof GameProgressionEvents>(event: K, callback: GameProgressionEvents[K]): void {
    this.events[event] = callback;
  }

  /**
   * Start the game progression system
   */
  startGame(): void {
    if (this.isGameActive) {
      return;
    }

    this.isGameActive = true;
    this.isGameOver = false;
    this.hasWon = false;
    this.statistics.gameStartTime = Date.now();
    this.statistics.currentWave = 1;
    this.statistics.enemiesDefeated = 0;
    this.statistics.towersBuilt = 0;
  }

  /**
   * Handle wave completion
   */
  private handleWaveCompletion(waveNumber: number, reward: Resources): void {
    if (!this.isGameActive || this.isGameOver) {
      return;
    }

    // Add wave completion reward to resources
    this.resourceManager.addResources(reward);

    // Emit wave completed event
    if (this.events.onWaveCompleted) {
      this.events.onWaveCompleted(waveNumber, reward);
    }

    // Check if all waves are complete
    if (this.waveManager.isAllWavesComplete()) {
      this.handleVictory();
    }
  }

  /**
   * Handle game over condition
   */
  private handleGameOver(): void {
    if (this.isGameOver || this.hasWon) {
      return;
    }

    this.isGameOver = true;
    this.isGameActive = false;

    const stats = this.generateGameStats();
    
    if (this.events.onGameOver) {
      this.events.onGameOver(stats);
    }
  }

  /**
   * Handle victory condition
   */
  private handleVictory(): void {
    if (this.isGameOver || this.hasWon) {
      return;
    }

    this.hasWon = true;
    this.isGameActive = false;

    const stats = this.generateGameStats();
    
    if (this.events.onVictory) {
      this.events.onVictory(stats);
    }
  }

  /**
   * Generate game statistics for game over/victory screen
   */
  private generateGameStats(): GameOverStats {
    const playTime = Date.now() - this.statistics.gameStartTime;
    const wavesCompleted = this.hasWon ? this.waveManager.getTotalWaves() : this.statistics.currentWave - 1;
    
    const baseStats = {
      wavesCompleted,
      totalWaves: this.waveManager.getTotalWaves(),
      enemiesDefeated: this.statistics.enemiesDefeated,
      towersBuilt: this.statistics.towersBuilt,
      playTime: this.formatPlayTime(playTime)
    };

    return {
      ...baseStats,
      finalScore: this.calculateFinalScore(baseStats)
    };
  }

  /**
   * Calculate final score based on performance
   */
  private calculateFinalScore(stats: Omit<GameOverStats, 'finalScore'>): number {
    const waveBonus = stats.wavesCompleted * 1000;
    const enemyBonus = stats.enemiesDefeated * 10;
    const towerBonus = stats.towersBuilt * 50;
    
    // Victory bonus
    const victoryBonus = this.hasWon ? 5000 : 0;
    
    // Health bonus (remaining health percentage * 1000)
    const healthBonus = Math.floor(this.playerHealthSystem.getHealthPercentage() * 1000);
    
    return waveBonus + enemyBonus + towerBonus + victoryBonus + healthBonus;
  }

  /**
   * Format play time from milliseconds to readable string
   */
  private formatPlayTime(milliseconds: number): string {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  /**
   * Record enemy defeat
   */
  onEnemyDefeated(): void {
    if (this.isGameActive) {
      this.statistics.enemiesDefeated++;
    }
  }

  /**
   * Record tower built
   */
  onTowerBuilt(): void {
    if (this.isGameActive) {
      this.statistics.towersBuilt++;
    }
  }

  /**
   * Record enemy escaped (damages player health)
   */
  onEnemyEscaped(): void {
    if (this.isGameActive) {
      this.playerHealthSystem.onEnemyEscaped();
    }
  }

  /**
   * Get current game statistics
   */
  getStatistics(): GameStatistics {
    return { ...this.statistics };
  }

  /**
   * Check if game is currently active
   */
  isActive(): boolean {
    return this.isGameActive;
  }

  /**
   * Check if game is over
   */
  isOver(): boolean {
    return this.isGameOver;
  }

  /**
   * Check if player has won
   */
  hasPlayerWon(): boolean {
    return this.hasWon;
  }

  /**
   * Get current wave progress information
   */
  getWaveProgress(): {
    currentWave: number;
    totalWaves: number;
    waveProgress: number;
    activeEnemies: number;
    waveState: WaveManagerState;
  } {
    return {
      currentWave: this.waveManager.getCurrentWaveNumber(),
      totalWaves: this.waveManager.getTotalWaves(),
      waveProgress: this.waveManager.getWaveProgress(),
      activeEnemies: this.waveManager.getActiveEnemyCount(),
      waveState: this.waveManager.getState()
    };
  }

  /**
   * Start next wave if possible
   */
  startNextWave(): boolean {
    if (!this.isGameActive || this.isGameOver) {
      return false;
    }

    const waveState = this.waveManager.getState();
    
    if (waveState === WaveManagerState.WAITING) {
      return this.waveManager.startWave();
    } else if (waveState === WaveManagerState.COMPLETED) {
      if (this.waveManager.nextWave()) {
        return this.waveManager.startWave();
      }
    }
    
    return false;
  }

  /**
   * Reset the game progression system
   */
  reset(): void {
    this.isGameActive = false;
    this.isGameOver = false;
    this.hasWon = false;
    this.statistics = {
      enemiesDefeated: 0,
      towersBuilt: 0,
      gameStartTime: Date.now(),
      currentWave: 1
    };
    
    this.waveManager.reset();
    this.playerHealthSystem.reset();
  }

  /**
   * Update the progression system
   */
  update(deltaTime: number): void {
    if (!this.isGameActive || this.isGameOver) {
      return;
    }

    // Update wave manager
    const spawnedEnemies = this.waveManager.update();
    
    // Additional progression logic can be added here
  }

  /**
   * Calculate wave completion bonus (for GameController integration)
   */
  public calculateWaveBonus(waveNumber: number): Resources {
    const baseBonus = 50;
    const waveMultiplier = waveNumber * 0.5;
    return {
      gold: Math.floor(baseBonus * (1 + waveMultiplier)),
      wood: Math.floor(10 * (1 + waveMultiplier * 0.5)),
      stone: Math.floor(5 * (1 + waveMultiplier * 0.3))
    };
  }

  /**
   * Register callback for game completion events (for GameController integration)
   */
  public onGameCompleted(callback: () => void): void {
    this.on('onVictory', () => {
      callback();
    });
  }
}