/**
 * Main game controller that integrates all game systems
 * Provides a unified interface for managing the complete game experience
 */

import { GameEngine, GameState } from '../engine/GameEngine';
import { Renderer } from '../rendering/Renderer';
import { UIManager } from '../ui/UIManager';
import { ResourceManager } from '../resources/Resources';
import { AudioManager, SoundEffect, BackgroundMusic } from '../audio/AudioManager';
import { EntityManager } from '../entities/EntityManager';
import { WaveManager } from '../systems/WaveManager';
import { TowerManager } from '../systems/TowerManager';
import { PhysicsSystem } from '../systems/PhysicsSystem';
import { CombatSystem } from '../systems/CombatSystem';
import { PlayerHealthSystem } from '../systems/PlayerHealthSystem';
import { GameProgressionSystem } from '../systems/GameProgressionSystem';
import { PerformanceMonitor } from '../utils/PerformanceMonitor';
import { GameMap } from '../map/GameMap';
import { Vector2D } from '../utils/Vector2D';
import { PathfindingSystem } from '../pathfinding/PathfindingSystem';
import { TowerType } from '../entities/Tower';

export interface GameConfig {
  difficulty: DifficultyLevel;
  audioEnabled: boolean;
  masterVolume: number;
  targetFPS: number;
  enablePerformanceMonitoring: boolean;
}

export enum DifficultyLevel {
  EASY = 'easy',
  NORMAL = 'normal',
  HARD = 'hard',
  NIGHTMARE = 'nightmare'
}

export interface GameSaveData {
  currentWave: number;
  playerHealth: number;
  resources: { gold: number; wood: number; stone: number };
  towers: Array<{
    id: string;
    type: string;
    position: Vector2D;
    level: number;
  }>;
  gameTime: number;
  difficulty: DifficultyLevel;
  score: number;
  timestamp: number;
}

export class GameController {
  private gameEngine: GameEngine;
  private renderer: Renderer;
  private uiManager: UIManager;
  private resourceManager: ResourceManager;
  private audioManager: AudioManager;
  private entityManager: EntityManager;
  private waveManager: WaveManager;
  private towerManager: TowerManager;
  private physicsSystem: PhysicsSystem;
  private combatSystem: CombatSystem;
  private playerHealthSystem: PlayerHealthSystem;
  private gameProgressionSystem: GameProgressionSystem;
  private performanceMonitor: PerformanceMonitor;
  private gameMap: GameMap;
  private pathfindingSystem: PathfindingSystem;

  private config: GameConfig;
  private gameTime: number = 0;
  private score: number = 0;
  private isInitialized: boolean = false;
  private selectedTowerType: string = 'ARCHER_TOWER';
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, config: Partial<GameConfig> = {}) {
    this.canvas = canvas;

    // Set default configuration
    this.config = {
      difficulty: DifficultyLevel.NORMAL,
      audioEnabled: true,
      masterVolume: 0.7,
      targetFPS: 60,
      enablePerformanceMonitoring: true,
      ...config
    };

    // Initialize core systems
    this.gameEngine = new GameEngine({ targetFPS: this.config.targetFPS });
    this.renderer = new Renderer(canvas);
    this.audioManager = new AudioManager();
    this.performanceMonitor = new PerformanceMonitor();

    // Initialize game systems
    this.resourceManager = new ResourceManager(this.getInitialResources());
    this.entityManager = new EntityManager();

    // Initialize wave manager before creating game map (needed for setSpawnPoints)
    this.waveManager = new WaveManager([]);

    this.gameMap = this.createGameMap();

    // Initialize pathfinding system after map is created
    this.pathfindingSystem = new PathfindingSystem(this.gameMap);

    this.uiManager = new UIManager({
      canvasWidth: canvas.width,
      canvasHeight: canvas.height
    });

    // Create a mock EffectsManager for CombatSystem
    const mockEffectsManager = {
      createMuzzleFlash: (position: any, direction: any, type: any) => {
        // Mock implementation - do nothing but don't crash
        return 'muzzle-flash-id';
      },
      createProjectileTrail: (position: any, type: any) => {
        // Mock implementation - return a trail ID
        return 'trail-id';
      },
      updateProjectileTrail: (trailId: any, position: any) => {
        // Mock implementation - do nothing
      },
      createImpactEffect: (position: any, type: any) => {
        // Mock implementation - do nothing
        return 'impact-effect-id';
      },
      createDamageNumber: (position: any, damage: any) => {
        // Mock implementation - do nothing
        return 'damage-number-id';
      },
      createExplosion: (position: any, radius: any) => {
        // Mock implementation - do nothing
        return 'explosion-id';
      }
    } as any;

    this.towerManager = new TowerManager(this.gameMap, this.resourceManager, mockEffectsManager);
    this.physicsSystem = new PhysicsSystem();
    this.combatSystem = new CombatSystem(mockEffectsManager);
    this.playerHealthSystem = new PlayerHealthSystem({ maxHealth: this.getInitialPlayerHealth() });
    this.gameProgressionSystem = new GameProgressionSystem(
      this.waveManager,
      this.playerHealthSystem,
      this.resourceManager
    );

    this.setupSystemIntegration();
    this.setupGameCallbacks();
    this.setupMouseHandling();
    this.setupKeyboardHandling();
  }  /**
   *
 Initialize the complete game system
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.warn('GameController is already initialized');
      return;
    }

    try {
      // Initialize audio system
      this.audioManager.setEnabled(this.config.audioEnabled);
      this.audioManager.setMasterVolume(this.config.masterVolume);

      // Initialize UI system
      this.uiManager.initialize(this.resourceManager);

      // Game map is already initialized in constructor

      // Initialize performance monitoring
      if (this.config.enablePerformanceMonitoring) {
        this.performanceMonitor.startMonitoring();
      }

      // Setup system connections
      this.connectSystems();

      this.isInitialized = true;
      console.log('GameController initialized successfully');
    } catch (error) {
      console.error('Failed to initialize GameController:', error);
      throw error;
    }
  }

  /**
   * Start the game
   */
  public start(): void {
    if (!this.isInitialized) {
      throw new Error('GameController must be initialized before starting');
    }

    this.gameEngine.start();
    this.audioManager.playBackgroundMusic(BackgroundMusic.MENU);
  }

  /**
   * Stop the game
   */
  public stop(): void {
    this.gameEngine.stop();
    this.audioManager.stopAllSounds();

    if (this.config.enablePerformanceMonitoring) {
      this.performanceMonitor.stopMonitoring();
    }
  }

  /**
   * Start a new game
   */
  public startNewGame(): void {
    this.resetGameState();
    this.gameEngine.setState(GameState.PLAYING);
    this.audioManager.playBackgroundMusic(BackgroundMusic.GAMEPLAY);
    this.audioManager.playSoundEffect(SoundEffect.GAME_START);
  }  /**
   * 
Save current game state
   */
  public saveGame(slotName: string = 'default'): boolean {
    try {
      const saveData: GameSaveData = {
        currentWave: this.waveManager.getCurrentWaveNumber(),
        playerHealth: this.playerHealthSystem.getCurrentHealth(),
        resources: this.resourceManager.getResources(),
        towers: this.towerManager.getAllTowers().map(tower => ({
          id: tower.id,
          type: tower.type,
          position: tower.position,
          level: tower.level
        })),
        gameTime: this.gameTime,
        difficulty: this.config.difficulty,
        score: this.score,
        timestamp: Date.now()
      };

      localStorage.setItem(`medievalTD_save_${slotName}`, JSON.stringify(saveData));
      console.log(`Game saved to slot: ${slotName}`);
      return true;
    } catch (error) {
      console.error('Failed to save game:', error);
      return false;
    }
  }

  /**
   * Load game state
   */
  public loadGame(slotName: string = 'default'): boolean {
    try {
      const saveDataStr = localStorage.getItem(`medievalTD_save_${slotName}`);
      if (!saveDataStr) {
        console.warn(`No save data found for slot: ${slotName}`);
        return false;
      }

      const saveData: GameSaveData = JSON.parse(saveDataStr);

      // Restore game state
      // Note: WaveManager doesn't have setCurrentWave, so we'll need to implement this differently
      this.playerHealthSystem.setHealth(saveData.playerHealth);
      this.resourceManager.setResources(saveData.resources);
      this.gameTime = saveData.gameTime;
      this.score = saveData.score;
      this.config.difficulty = saveData.difficulty;

      // Restore towers (if methods exist)
      if (typeof this.towerManager.clearAllTowers === 'function') {
        this.towerManager.clearAllTowers();
      }
      saveData.towers.forEach(towerData => {
        if (typeof this.towerManager.placeTowerFromSave === 'function') {
          this.towerManager.placeTowerFromSave(towerData.type, towerData.position, towerData.level);
        }
      });

      console.log(`Game loaded from slot: ${slotName}`);
      return true;
    } catch (error) {
      console.error('Failed to load game:', error);
      return false;
    }
  }  /**

   * Get available save slots
   */
  public getSaveSlots(): string[] {
    const slots: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('medievalTD_save_')) {
        slots.push(key.replace('medievalTD_save_', ''));
      }
    }
    return slots;
  }

  /**
   * Delete a save slot
   */
  public deleteSave(slotName: string): boolean {
    try {
      localStorage.removeItem(`medievalTD_save_${slotName}`);
      return true;
    } catch (error) {
      console.error('Failed to delete save:', error);
      return false;
    }
  }

  /**
   * Update game configuration
   */
  public updateConfig(newConfig: Partial<GameConfig>): void {
    this.config = { ...this.config, ...newConfig };

    // Apply configuration changes
    if (newConfig.audioEnabled !== undefined) {
      this.audioManager.setEnabled(newConfig.audioEnabled);
    }

    if (newConfig.masterVolume !== undefined) {
      this.audioManager.setMasterVolume(newConfig.masterVolume);
    }

    if (newConfig.enablePerformanceMonitoring !== undefined) {
      if (newConfig.enablePerformanceMonitoring) {
        this.performanceMonitor.startMonitoring();
      } else {
        this.performanceMonitor.stopMonitoring();
      }
    }
  }

  /**
   * Get current game configuration
   */
  public getConfig(): GameConfig {
    return { ...this.config };
  }

  /**
   * Get current game statistics
   */
  public getGameStats() {
    return {
      gameTime: this.gameTime,
      score: this.score,
      currentWave: this.waveManager.getCurrentWaveNumber(),
      playerHealth: this.playerHealthSystem.getCurrentHealth(),
      resources: this.resourceManager.getResources(),
      towerCount: this.towerManager.getAllTowers().length,
      enemiesKilled: this.combatSystem.getEnemiesKilled ? this.combatSystem.getEnemiesKilled() : 0,
      performance: this.config.enablePerformanceMonitoring ?
        this.performanceMonitor.getStats() : null
    };
  }

  /**
   * Get game engine instance for external access
   */
  public getGameEngine(): GameEngine {
    return this.gameEngine;
  }

  /**
   * Get renderer instance for external access
   */
  public getRenderer(): Renderer {
    return this.renderer;
  }

  /**
   * Get wave manager instance for external access
   */
  public getWaveManager(): WaveManager {
    return this.waveManager;
  }
  private setupSystemIntegration(): void {
    // Connect systems safely with error handling
    try {
      // Wave manager spawning is now handled in the main update loop
      // This callback is no longer needed as we process enemies directly from waveManager.update()

      // Connect combat system to resource rewards
      if (typeof this.combatSystem.onEnemyKilled === 'function') {
        this.combatSystem.onEnemyKilled((enemy, reward) => {
          this.resourceManager.addResources(reward);
          this.score += reward.gold * 10; // Score calculation
          this.audioManager.playSoundEffect(SoundEffect.ENEMY_DEATH);
        });
      }

      // Connect player health to game over
      if (typeof this.playerHealthSystem.onHealthChanged === 'function') {
        this.playerHealthSystem.onHealthChanged((health) => {
          if (health <= 0) {
            this.gameEngine.setState(GameState.GAME_OVER);
            this.audioManager.playSoundEffect(SoundEffect.GAME_OVER);
          }
        });
      }

      // Connect wave completion to progression
      if (typeof this.waveManager.onWaveCompleted === 'function') {
        this.waveManager.onWaveCompleted((waveNumber) => {
          const bonus = this.gameProgressionSystem.calculateWaveBonus(waveNumber);
          this.resourceManager.addResources(bonus);
          this.audioManager.playSoundEffect(SoundEffect.WAVE_COMPLETE);
        });
      }

      // Connect game completion to victory
      if (typeof this.gameProgressionSystem.onGameCompleted === 'function') {
        this.gameProgressionSystem.onGameCompleted(() => {
          this.gameEngine.setState(GameState.VICTORY);
          this.audioManager.playSoundEffect(SoundEffect.VICTORY);
        });
      }
    } catch (error) {
      console.warn('Some system integrations could not be established:', error);
    }
  }

  private connectSystems(): void {
    // Connect UI to game systems (these methods may not exist yet, so we'll add them safely)
    try {
      if (typeof this.uiManager.connectToResourceManager === 'function') {
        this.uiManager.connectToResourceManager(this.resourceManager);
      }
      if (typeof this.uiManager.connectToWaveManager === 'function') {
        this.uiManager.connectToWaveManager(this.waveManager);
      }
      if (typeof this.uiManager.connectToPlayerHealth === 'function') {
        this.uiManager.connectToPlayerHealth(this.playerHealthSystem);
      }
      if (typeof this.uiManager.connectToTowerManager === 'function') {
        this.uiManager.connectToTowerManager(this.towerManager);
      }
    } catch (error) {
      console.warn('Some UI connections could not be established:', error);
    }
  }
  private setupGameCallbacks(): void {
    // Setup update callbacks for each game state
    this.gameEngine.onUpdate(GameState.PLAYING, (deltaTime) => {
      this.gameTime += deltaTime;

      // Update all game systems
      this.entityManager.update(deltaTime);
      this.physicsSystem.update(deltaTime);
      this.combatSystem.update(deltaTime);

      // Update wave manager and process newly spawned enemies
      const newEnemies = this.waveManager.update(Date.now());
      if (newEnemies && newEnemies.length > 0) {
        console.log(`Spawned ${newEnemies.length} new enemies`);
        for (const enemy of newEnemies) {
          // Create path for enemy to follow
          const pathPoints: Vector2D[] = [
            { x: 0, y: 9 },   // Start (left middle)
            { x: 5, y: 9 },   // Go right
            { x: 5, y: 5 },   // Go up
            { x: 12, y: 5 },  // Go right
            { x: 12, y: 12 }, // Go down
            { x: 20, y: 12 }, // Go right
            { x: 20, y: 8 },  // Go up
            { x: 24, y: 8 }   // End (right side)
          ];

          // Convert tile coordinates to world coordinates
          const worldPathPoints = pathPoints.map(point =>
            this.gameMap.tileToWorld(point)
          );

          // Create path follower for enemy
          const pathFollower = this.pathfindingSystem.createPathFollower(worldPathPoints);
          enemy.setPath(pathFollower);

          // Add enemy to entity manager and physics system
          const managedEnemy = this.entityManager.createEnemy(enemy);
          this.physicsSystem.addEntity(managedEnemy);
        }
      }

      // Get all enemies for tower combat and check for end-of-path
      const allEnemies = this.entityManager.getAllEntities().filter(entity =>
        entity.constructor.name === 'Enemy' && (entity as any).isAlive
      );

      // Check for enemies that reached the end of their path
      for (const enemy of allEnemies) {
        const enemyObj = enemy as any;
        if (enemyObj.hasReachedEnd && enemyObj.hasReachedEnd()) {
          console.log(`Enemy ${enemyObj.id} reached the end! Player takes damage.`);

          // Damage player when enemy escapes
          this.playerHealthSystem.onEnemyEscaped();

          // Remove enemy from game
          enemyObj.isAlive = false;
          this.entityManager.destroyEntity(enemyObj.id);
          this.waveManager.onEnemyEscaped(enemyObj.id);
        }
      }

      // Store alive enemies before tower update
      const aliveEnemiesBefore = allEnemies.filter(enemy => (enemy as any).isAlive);

      // Update towers
      this.towerManager.update(deltaTime, allEnemies as any[], Date.now());

      // Check for killed enemies after tower update
      const aliveEnemiesAfter = allEnemies.filter(enemy => (enemy as any).isAlive);

      // Find enemies that were killed
      const killedEnemies = aliveEnemiesBefore.filter(enemy =>
        !aliveEnemiesAfter.includes(enemy)
      );

      // Process killed enemies
      for (const killedEnemy of killedEnemies) {
        console.log(`Enemy ${(killedEnemy as any).id} was killed by tower!`);
        this.entityManager.destroyEntity((killedEnemy as any).id);
        this.waveManager.onEnemyDefeated((killedEnemy as any).id);

        // Add resources for killing enemy
        const reward = (killedEnemy as any).reward || { gold: 10 };
        this.resourceManager.addResources(reward);
        this.score += reward.gold * 10;

        // Debug: Check wave state after enemy death
        console.log(`Active enemies: ${this.waveManager.getActiveEnemyCount()}, Wave state: ${this.waveManager.getState()}`);
      }
      this.gameProgressionSystem.update(deltaTime);

      if (this.config.enablePerformanceMonitoring) {
        this.performanceMonitor.update(deltaTime);
      }
    });

    // Setup render callbacks
    this.gameEngine.onRender(GameState.MENU, () => {
      this.renderMenuState();
    });

    this.gameEngine.onRender(GameState.PLAYING, () => {
      this.renderPlayingState();
    });

    this.gameEngine.onRender(GameState.PAUSED, () => {
      this.renderPausedState();
    });

    this.gameEngine.onRender(GameState.GAME_OVER, () => {
      this.renderGameOverState();
    });

    this.gameEngine.onRender(GameState.VICTORY, () => {
      this.renderVictoryState();
    });

    // Setup state change callbacks
    this.gameEngine.onStateChange((oldState, newState) => {
      console.log(`Game state changed: ${oldState} -> ${newState}`);

      switch (newState) {
        case GameState.MENU:
          this.audioManager.playBackgroundMusic(BackgroundMusic.MENU);
          break;
        case GameState.PLAYING:
          this.audioManager.playBackgroundMusic(BackgroundMusic.GAMEPLAY);
          break;
        case GameState.GAME_OVER:
        case GameState.VICTORY:
          this.audioManager.stopBackgroundMusic();
          break;
      }
    });
  }

  private renderMenuState(): void {
    // Dark background for better contrast
    this.renderer.clear('#1a1a1a');

    const centerX = this.renderer.getViewport().width / 2;
    const centerY = this.renderer.getViewport().height / 2;

    // Draw background panel
    this.renderer.drawRect(
      { x: centerX - 300, y: centerY - 150 },
      600,
      300,
      { fillColor: '#2a2a2a', strokeColor: '#ffd700', lineWidth: 3 }
    );

    // Draw title with high contrast
    this.renderer.drawText('Medieval Tower Defense',
      { x: centerX, y: centerY - 100 },
      { fillColor: '#ffd700', font: '32px serif', textAlign: 'center' }
    );

    // Draw menu options with white text
    this.renderer.drawText('Press SPACE to Start New Game',
      { x: centerX, y: centerY - 40 },
      { fillColor: '#ffffff', font: '20px serif', textAlign: 'center' }
    );

    this.renderer.drawText('Press L to Load Game',
      { x: centerX, y: centerY - 10 },
      { fillColor: '#ffffff', font: '18px serif', textAlign: 'center' }
    );

    this.renderer.drawText('Press C for Configuration',
      { x: centerX, y: centerY + 20 },
      { fillColor: '#ffffff', font: '18px serif', textAlign: 'center' }
    );

    // Show current difficulty with bright color
    this.renderer.drawText(`Difficulty: ${this.config.difficulty.toUpperCase()}`,
      { x: centerX, y: centerY + 60 },
      { fillColor: '#00ff00', font: '18px serif', textAlign: 'center' }
    );

    // Show controls
    this.renderer.drawText('Controls: 1-4 (Difficulty), M (Audio), F1 (Help)',
      { x: centerX, y: centerY + 90 },
      { fillColor: '#cccccc', font: '14px serif', textAlign: 'center' }
    );
  }

  private renderPlayingState(): void {
    this.renderer.clear('#2d5016');

    // Render game map
    this.gameMap.render(this.renderer);

    // Render all entities
    this.entityManager.render(this.renderer);

    // Render real towers from TowerManager
    this.renderTowers();

    // Render game UI with better visibility
    this.renderGameUI();

    // Render performance info if enabled
    if (this.config.enablePerformanceMonitoring) {
      this.renderPerformanceInfo();
    }
  }
  private renderGameUI(): void {
    const viewport = this.renderer.getViewport();

    // Top panel background
    this.renderer.drawRect(
      { x: 0, y: 0 },
      viewport.width,
      60,
      { fillColor: 'rgba(0, 0, 0, 0.8)', strokeColor: '#ffd700', lineWidth: 2 }
    );

    // Resources display
    const resources = this.resourceManager.getResources();
    this.renderer.drawText(`Gold: ${resources.gold}`,
      { x: 20, y: 20 },
      { fillColor: '#ffd700', font: '18px serif', textAlign: 'left' }
    );

    this.renderer.drawText(`Wood: ${resources.wood}`,
      { x: 150, y: 20 },
      { fillColor: '#8b4513', font: '18px serif', textAlign: 'left' }
    );

    this.renderer.drawText(`Stone: ${resources.stone}`,
      { x: 280, y: 20 },
      { fillColor: '#696969', font: '18px serif', textAlign: 'left' }
    );

    // Health display
    const health = this.playerHealthSystem.getCurrentHealth();
    const maxHealth = this.playerHealthSystem.getMaxHealth();
    this.renderer.drawText(`Health: ${health}/${maxHealth}`,
      { x: 420, y: 20 },
      { fillColor: health > maxHealth * 0.5 ? '#00ff00' : '#ff0000', font: '18px serif', textAlign: 'left' }
    );

    // Wave info
    const waveNumber = this.waveManager.getCurrentWaveNumber();
    const totalWaves = this.waveManager.getTotalWaves();
    this.renderer.drawText(`Wave: ${waveNumber}/${totalWaves}`,
      { x: viewport.width - 150, y: 20 },
      { fillColor: '#ffffff', font: '18px serif', textAlign: 'left' }
    );

    // Score
    this.renderer.drawText(`Score: ${this.score}`,
      { x: viewport.width - 150, y: 40 },
      { fillColor: '#ffffff', font: '14px serif', textAlign: 'left' }
    );

    // Instructions
    this.renderer.drawText('Press P to Pause | ESC for Menu',
      { x: viewport.width / 2, y: viewport.height - 20 },
      { fillColor: '#ffffff', font: '14px serif', textAlign: 'center' }
    );

    // Wave control instructions
    const waveState = this.waveManager.getState();
    if (waveState === 'waiting') {
      this.renderer.drawText('Press ENTER to Start Wave | Click to place towers (50 gold)',
        { x: viewport.width / 2, y: viewport.height - 40 },
        { fillColor: '#00ff00', font: '14px serif', textAlign: 'center' }
      );
    } else if (waveState === 'spawning') {
      this.renderer.drawText('Wave in Progress...',
        { x: viewport.width / 2, y: viewport.height - 40 },
        { fillColor: '#ffff00', font: '14px serif', textAlign: 'center' }
      );
    } else if (waveState === 'completed') {
      this.renderer.drawText('Wave Complete! Press ENTER for Next Wave',
        { x: viewport.width / 2, y: viewport.height - 40 },
        { fillColor: '#00ff00', font: '14px serif', textAlign: 'center' }
      );
    }
  }
  private renderPausedState(): void {
    // Render the game state first (dimmed)
    this.renderPlayingState();

    // Add pause overlay
    this.renderer.drawRect(
      { x: 0, y: 0 },
      this.renderer.getViewport().width,
      this.renderer.getViewport().height,
      { fillColor: 'rgba(0, 0, 0, 0.5)' }
    );

    const centerX = this.renderer.getViewport().width / 2;
    const centerY = this.renderer.getViewport().height / 2;

    this.renderer.drawText('PAUSED',
      { x: centerX, y: centerY },
      { fillColor: '#ffff00', font: '32px serif', textAlign: 'center' }
    );

    this.renderer.drawText('Press P to Resume | Press S to Save',
      { x: centerX, y: centerY + 40 },
      { fillColor: '#ffff00', font: '18px serif', textAlign: 'center' }
    );
  }

  private renderGameOverState(): void {
    this.renderer.clear('#8b0000');

    const centerX = this.renderer.getViewport().width / 2;
    const centerY = this.renderer.getViewport().height / 2;

    this.renderer.drawText('GAME OVER',
      { x: centerX, y: centerY - 50 },
      { fillColor: '#ff0000', font: '32px serif', textAlign: 'center' }
    );

    this.renderer.drawText(`Final Score: ${this.score}`,
      { x: centerX, y: centerY },
      { fillColor: '#ffffff', font: '20px serif', textAlign: 'center' }
    );

    this.renderer.drawText(`Waves Survived: ${this.waveManager.getCurrentWaveNumber()}`,
      { x: centerX, y: centerY + 30 },
      { fillColor: '#ffffff', font: '18px serif', textAlign: 'center' }
    );

    this.renderer.drawText('Press R to Restart | Press ESC for Menu',
      { x: centerX, y: centerY + 70 },
      { fillColor: '#ffff00', font: '16px serif', textAlign: 'center' }
    );
  }

  private renderVictoryState(): void {
    this.renderer.clear('#006400');

    const centerX = this.renderer.getViewport().width / 2;
    const centerY = this.renderer.getViewport().height / 2;

    this.renderer.drawText('VICTORY!',
      { x: centerX, y: centerY - 50 },
      { fillColor: '#ffd700', font: '32px serif', textAlign: 'center' }
    );

    this.renderer.drawText(`Final Score: ${this.score}`,
      { x: centerX, y: centerY },
      { fillColor: '#ffffff', font: '20px serif', textAlign: 'center' }
    );

    this.renderer.drawText('Congratulations, Defender!',
      { x: centerX, y: centerY + 30 },
      { fillColor: '#ffffff', font: '18px serif', textAlign: 'center' }
    );

    this.renderer.drawText('Press R to Play Again | Press ESC for Menu',
      { x: centerX, y: centerY + 70 },
      { fillColor: '#ffff00', font: '16px serif', textAlign: 'center' }
    );
  }

  private renderPerformanceInfo(): void {
    const stats = this.performanceMonitor.getStats();
    const y = 10;

    this.renderer.drawText(`FPS: ${Math.round(stats.averageFPS)}`,
      { x: 10, y },
      { fillColor: '#ffffff', font: '14px monospace', textAlign: 'left' }
    );

    this.renderer.drawText(`Entities: ${this.entityManager.getEntityCount()}`,
      { x: 10, y: y + 20 },
      { fillColor: '#ffffff', font: '14px monospace', textAlign: 'left' }
    );
  }
  /**
    * Create a simple game map with a path for enemies
    */
  private createGameMap(): GameMap {
    const map = new GameMap(25, 18, 32); // Larger map: 25x18 tiles, 32px each

    // Create a simple path from left to right with some turns
    const pathPoints: Vector2D[] = [
      { x: 0, y: 9 },   // Start (left middle)
      { x: 5, y: 9 },   // Go right
      { x: 5, y: 5 },   // Go up
      { x: 12, y: 5 },  // Go right
      { x: 12, y: 12 }, // Go down
      { x: 20, y: 12 }, // Go right
      { x: 20, y: 8 },  // Go up
      { x: 24, y: 8 }   // End (right side)
    ];

    // Mark path tiles on the map
    this.createPathOnMap(map, pathPoints);

    // Set spawn points (where enemies appear)
    const spawnPoints = [map.tileToWorld({ x: 0, y: 9 })];
    this.waveManager.setSpawnPoints(spawnPoints);

    return map;
  }

  /**
   * Create a visible path on the map by connecting path points
   */
  private createPathOnMap(map: GameMap, pathPoints: Vector2D[]): void {
    // Connect each point to the next with a line of path tiles
    for (let i = 0; i < pathPoints.length - 1; i++) {
      const start = pathPoints[i];
      const end = pathPoints[i + 1];

      // Create horizontal or vertical line between points
      if (start.x === end.x) {
        // Vertical line
        const minY = Math.min(start.y, end.y);
        const maxY = Math.max(start.y, end.y);
        for (let y = minY; y <= maxY; y++) {
          this.setTileAsPath(map, start.x, y);
        }
      } else if (start.y === end.y) {
        // Horizontal line
        const minX = Math.min(start.x, end.x);
        const maxX = Math.max(start.x, end.x);
        for (let x = minX; x <= maxX; x++) {
          this.setTileAsPath(map, x, start.y);
        }
      }
    }
  }

  /**
   * Mark a tile as part of the path (not buildable, walkable)
   */
  private setTileAsPath(map: GameMap, x: number, y: number): void {
    const tile = map.getTile(x, y);
    if (tile) {
      // Mark as path tile (enemies can walk, towers cannot be built)
      (tile as any).isPath = true;
      (tile as any).buildable = false;
      (tile as any).walkable = true;
    }
  }  /**

   * Setup mouse handling for tower placement
   */
  private setupMouseHandling(): void {
    this.canvas.addEventListener('click', (event) => {
      if (this.gameEngine.getState() !== GameState.PLAYING) {
        return;
      }

      const rect = this.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      // Convert screen coordinates to world coordinates
      const worldPos = this.renderer.screenToWorld({ x, y });

      // Try to place a tower
      this.tryPlaceTower(worldPos);
    });
  }

  /**
   * Try to place a tower at the given world position
   */
  private tryPlaceTower(worldPos: Vector2D): void {
    // Skip if click is in UI area (top 60px)
    if (worldPos.y < 60) {
      return;
    }

    // Use TowerManager to place tower
    const result = this.towerManager.placeTower(worldPos, TowerType.ARCHER_TOWER);

    if (result.valid) {
      console.log('Archer Tower placed successfully!');
      this.audioManager.playSoundEffect(SoundEffect.BUTTON_CLICK);
    } else {
      console.log(`Cannot place tower: ${result.reason}`);
    }
  }  /**

   * Place a mock tower (simplified version until tower system is complete)
   */
  private placeMockTower(worldPos: Vector2D): boolean {
    try {
      // Create a simple tower representation
      const tower = {
        id: `tower_${Date.now()}`,
        position: worldPos,
        type: 'ARCHER_TOWER',
        level: 1,
        damage: 25,
        range: 80,
        attackSpeed: 1.0
      };

      // Add to a simple towers array for rendering
      if (!(this as any).mockTowers) {
        (this as any).mockTowers = [];
      }
      (this as any).mockTowers.push(tower);

      return true;
    } catch (error) {
      console.error('Failed to place tower:', error);
      return false;
    }
  }

  /**
   * Render real towers from TowerManager
   */
  private renderTowers(): void {
    const towers = this.towerManager.getAllTowers();

    for (const tower of towers) {
      // Draw tower base (brown circle)
      this.renderer.drawCircle(
        tower.position,
        16,
        { fillColor: '#8b4513', strokeColor: '#654321', lineWidth: 2 }
      );

      // Draw tower top (darker brown)
      this.renderer.drawCircle(
        tower.position,
        12,
        { fillColor: '#654321', strokeColor: '#4a2c17', lineWidth: 1 }
      );

      // Draw range indicator (subtle yellow circle)
      this.renderer.drawCircle(
        tower.position,
        tower.range,
        { fillColor: 'rgba(255, 255, 0, 0.1)', strokeColor: 'rgba(255, 255, 0, 0.3)', lineWidth: 1 }
      );

      // Draw tower level
      this.renderer.drawText(`${tower.level}`,
        { x: tower.position.x, y: tower.position.y - 25 },
        { fillColor: '#ffffff', font: '12px serif', textAlign: 'center' }
      );
    }

    // Render projectiles
    const projectiles = this.towerManager.getActiveProjectiles();
    for (const projectile of projectiles) {
      this.renderer.drawCircle(
        projectile.position,
        3,
        { fillColor: '#ffff00', strokeColor: '#ffa500', lineWidth: 1 }
      );
    }
  }

  /**
   * Render mock towers on the map
   */
  private renderMockTowers(): void {
    const mockTowers = (this as any).mockTowers;
    if (!mockTowers || mockTowers.length === 0) {
      return;
    }

    for (const tower of mockTowers) {
      // Draw tower base (brown circle)
      this.renderer.drawCircle(
        tower.position,
        16,
        { fillColor: '#8b4513', strokeColor: '#654321', lineWidth: 2 }
      );

      // Draw tower top (darker brown)
      this.renderer.drawCircle(
        tower.position,
        12,
        { fillColor: '#654321', strokeColor: '#4a2c17', lineWidth: 1 }
      );

      // Draw range indicator (subtle yellow circle)
      this.renderer.drawCircle(
        tower.position,
        tower.range,
        { fillColor: 'rgba(255, 255, 0, 0.1)', strokeColor: 'rgba(255, 255, 0, 0.3)', lineWidth: 1 }
      );

      // Draw tower level
      this.renderer.drawText(`${tower.level}`,
        { x: tower.position.x, y: tower.position.y - 25 },
        { fillColor: '#ffffff', font: '12px serif', textAlign: 'center' }
      );
    }
  }

  /**
   * Reset mock towers when starting new game
   */
  private resetMockTowers(): void {
    (this as any).mockTowers = [];
  }

  /**
   * Setup keyboard handling for game controls
   */
  private setupKeyboardHandling(): void {
    document.addEventListener('keydown', (event) => {
      const currentState = this.gameEngine.getState();

      switch (event.code) {
        case 'Space':
          event.preventDefault();
          if (currentState === GameState.MENU) {
            this.startNewGame();
          }
          break;

        case 'Enter':
          event.preventDefault();
          if (currentState === GameState.PLAYING) {
            const waveState = this.waveManager.getState();
            if (waveState === 'waiting' || waveState === 'completed') {
              if (waveState === 'completed') {
                this.waveManager.nextWave();
              }
              this.waveManager.startWave();
              console.log('Wave started!');
            }
          }
          break;

        case 'KeyP':
          event.preventDefault();
          if (currentState === GameState.PLAYING) {
            this.gameEngine.setState(GameState.PAUSED);
          } else if (currentState === GameState.PAUSED) {
            this.gameEngine.setState(GameState.PLAYING);
          }
          break;

        case 'Escape':
          event.preventDefault();
          if (currentState === GameState.PLAYING || currentState === GameState.PAUSED) {
            this.gameEngine.setState(GameState.MENU);
          }
          break;

        case 'KeyR':
          event.preventDefault();
          if (currentState === GameState.GAME_OVER || currentState === GameState.VICTORY) {
            this.startNewGame();
          }
          break;

        case 'KeyS':
          event.preventDefault();
          if (currentState === GameState.PAUSED) {
            this.saveGame();
            console.log('Game saved!');
          }
          break;

        case 'KeyL':
          event.preventDefault();
          if (currentState === GameState.MENU) {
            if (this.loadGame()) {
              this.gameEngine.setState(GameState.PLAYING);
            }
          }
          break;
      }
    });
  }

  private resetGameState(): void {
    this.gameTime = 0;
    this.score = 0;
    this.resourceManager.setResources(this.getInitialResources());
    this.playerHealthSystem.setHealth(this.getInitialPlayerHealth());
    this.waveManager.reset();
    this.towerManager.clearAllTowers();
    this.entityManager.clearAllEntities();
    this.combatSystem.reset();
    this.resetMockTowers();
    this.gameProgressionSystem.reset();
  }

  /**
   * Get initial resources based on difficulty
   */
  private getInitialResources() {
    const baseResources = { gold: 100, wood: 50, stone: 25 };

    switch (this.config.difficulty) {
      case DifficultyLevel.EASY:
        return { gold: 150, wood: 75, stone: 40 };
      case DifficultyLevel.NORMAL:
        return baseResources;
      case DifficultyLevel.HARD:
        return { gold: 75, wood: 35, stone: 15 };
      case DifficultyLevel.NIGHTMARE:
        return { gold: 50, wood: 25, stone: 10 };
      default:
        return baseResources;
    }
  }

  /**
   * Get initial player health based on difficulty
   */
  private getInitialPlayerHealth(): number {
    switch (this.config.difficulty) {
      case DifficultyLevel.EASY:
        return 150;
      case DifficultyLevel.NORMAL:
        return 100;
      case DifficultyLevel.HARD:
        return 75;
      case DifficultyLevel.NIGHTMARE:
        return 50;
      default:
        return 100;
    }
  }

}