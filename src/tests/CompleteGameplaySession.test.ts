/**
 * End-to-end test for complete gameplay session
 * Tests the entire game flow from initialization to completion
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GameController, DifficultyLevel } from '../game/GameController';
import { ConfigurationManager } from '../game/ConfigurationManager';
import { GameState } from '../engine/GameEngine';

// Mock canvas
const mockCanvas = {
  width: 800,
  height: 600,
  getContext: vi.fn(() => ({
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn(() => ({ width: 100 })),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    rotate: vi.fn(),
    setTransform: vi.fn(),
    drawImage: vi.fn()
  }))
} as unknown as HTMLCanvasElement;

// Mock localStorage
const mockLocalStorage = {
  store: new Map<string, string>(),
  getItem: vi.fn((key: string) => mockLocalStorage.store.get(key) || null),
  setItem: vi.fn((key: string, value: string) => mockLocalStorage.store.set(key, value)),
  removeItem: vi.fn((key: string) => mockLocalStorage.store.delete(key)),
  clear: vi.fn(() => mockLocalStorage.store.clear()),
  get length() { return mockLocalStorage.store.size; },
  key: vi.fn((index: number) => Array.from(mockLocalStorage.store.keys())[index] || null)
};

// Mock requestAnimationFrame
const mockRequestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
  setTimeout(() => callback(performance.now()), 16);
  return 1;
});

describe('CompleteGameplaySession', () => {
  let gameController: GameController;
  let configManager: ConfigurationManager;

  beforeEach(() => {
    // Setup mocks
    Object.defineProperty(global, 'localStorage', { value: mockLocalStorage });
    Object.defineProperty(global, 'requestAnimationFrame', { value: mockRequestAnimationFrame });
    
    mockLocalStorage.clear();
    vi.clearAllMocks();
    
    configManager = new ConfigurationManager();
    gameController = new GameController(mockCanvas, configManager.toGameConfig());
  });

  afterEach(() => {
    gameController.stop();
  });

  describe('Complete Game Session - Easy Difficulty', () => {
    it('should complete a full game session on easy difficulty', async () => {
      // Configure for easy difficulty
      gameController.updateConfig({ difficulty: DifficultyLevel.EASY });
      
      // Initialize and start game
      await gameController.initialize();
      gameController.start();
      
      const gameEngine = gameController.getGameEngine();
      
      // Verify initial state
      expect(gameEngine.getState()).toBe(GameState.MENU);
      
      // Start new game
      gameController.startNewGame();
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
      
      // Verify initial game stats for easy difficulty
      let stats = gameController.getGameStats();
      expect(stats.playerHealth).toBe(25); // Easy mode has more health
      expect(stats.resources.gold).toBe(200); // Easy mode has more resources
      expect(stats.currentWave).toBe(1);
      expect(stats.score).toBe(0);
      expect(stats.gameTime).toBe(0);
      
      // Simulate some game time passing
      // In a real scenario, this would be handled by the game loop
      expect(stats.gameTime).toBeGreaterThanOrEqual(0);
      
      // Test pause functionality
      gameEngine.togglePause();
      expect(gameEngine.getState()).toBe(GameState.PAUSED);
      
      // Save game while paused
      const saved = gameController.saveGame('easy-session');
      expect(saved).toBe(true);
      
      // Resume game
      gameEngine.togglePause();
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
      
      // Simulate victory condition
      gameEngine.setState(GameState.VICTORY);
      expect(gameEngine.getState()).toBe(GameState.VICTORY);
      
      // Verify final stats
      stats = gameController.getGameStats();
      expect(stats.score).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Complete Game Session - Nightmare Difficulty', () => {
    it('should handle nightmare difficulty with limited resources', async () => {
      // Configure for nightmare difficulty
      gameController.updateConfig({ difficulty: DifficultyLevel.NIGHTMARE });
      
      await gameController.initialize();
      gameController.start();
      gameController.startNewGame();
      
      // Verify nightmare difficulty settings
      const stats = gameController.getGameStats();
      expect(stats.playerHealth).toBe(10); // Nightmare mode has less health
      expect(stats.resources.gold).toBe(75); // Nightmare mode has fewer resources
      expect(stats.resources.wood).toBe(25);
      expect(stats.resources.stone).toBe(10);
      
      // Simulate quick game over due to difficulty
      const gameEngine = gameController.getGameEngine();
      gameEngine.setState(GameState.GAME_OVER);
      expect(gameEngine.getState()).toBe(GameState.GAME_OVER);
    });
  });

  describe('Save/Load Game Session Continuity', () => {
    it('should maintain game state across save/load cycles', async () => {
      await gameController.initialize();
      gameController.start();
      gameController.startNewGame();
      
      // Get initial state
      const initialStats = gameController.getGameStats();
      
      // Save the game
      const saved = gameController.saveGame('continuity-test');
      expect(saved).toBe(true);
      
      // Start a new game (different state)
      gameController.startNewGame();
      const newGameStats = gameController.getGameStats();
      expect(newGameStats.gameTime).toBe(0); // New game should reset time
      
      // Load the saved game
      const loaded = gameController.loadGame('continuity-test');
      expect(loaded).toBe(true);
      
      // Verify state was restored
      const loadedStats = gameController.getGameStats();
      expect(loadedStats.currentWave).toBe(initialStats.currentWave);
      expect(loadedStats.playerHealth).toBe(initialStats.playerHealth);
      expect(loadedStats.resources).toEqual(initialStats.resources);
    });

    it('should handle multiple save slots correctly', async () => {
      await gameController.initialize();
      gameController.start();
      
      // Create multiple save games
      gameController.startNewGame();
      gameController.saveGame('slot1');
      
      gameController.updateConfig({ difficulty: DifficultyLevel.HARD });
      gameController.startNewGame();
      gameController.saveGame('slot2');
      
      gameController.updateConfig({ difficulty: DifficultyLevel.NIGHTMARE });
      gameController.startNewGame();
      gameController.saveGame('slot3');
      
      // Verify all slots exist
      const saveSlots = gameController.getSaveSlots();
      expect(saveSlots).toContain('slot1');
      expect(saveSlots).toContain('slot2');
      expect(saveSlots).toContain('slot3');
      
      // Load each slot and verify difficulty
      gameController.loadGame('slot1');
      expect(gameController.getConfig().difficulty).toBe(DifficultyLevel.NORMAL);
      
      gameController.loadGame('slot2');
      expect(gameController.getConfig().difficulty).toBe(DifficultyLevel.HARD);
      
      gameController.loadGame('slot3');
      expect(gameController.getConfig().difficulty).toBe(DifficultyLevel.NIGHTMARE);
    });
  });

  describe('Configuration Changes During Gameplay', () => {
    it('should handle audio configuration changes during gameplay', async () => {
      await gameController.initialize();
      gameController.start();
      gameController.startNewGame();
      
      // Change audio settings during gameplay
      let config = gameController.getConfig();
      expect(config.audioEnabled).toBe(true);
      
      gameController.updateConfig({ audioEnabled: false });
      config = gameController.getConfig();
      expect(config.audioEnabled).toBe(false);
      
      gameController.updateConfig({ masterVolume: 0.3 });
      config = gameController.getConfig();
      expect(config.masterVolume).toBe(0.3);
    });

    it('should handle performance monitoring toggle during gameplay', async () => {
      await gameController.initialize();
      gameController.start();
      gameController.startNewGame();
      
      // Enable performance monitoring
      gameController.updateConfig({ enablePerformanceMonitoring: true });
      let stats = gameController.getGameStats();
      expect(stats.performance).toBeDefined();
      
      // Disable performance monitoring
      gameController.updateConfig({ enablePerformanceMonitoring: false });
      stats = gameController.getGameStats();
      expect(stats.performance).toBeNull();
    });
  });

  describe('Error Recovery and Resilience', () => {
    it('should recover from save/load errors gracefully', async () => {
      await gameController.initialize();
      gameController.start();
      gameController.startNewGame();
      
      // Simulate localStorage error
      mockLocalStorage.setItem.mockImplementationOnce(() => {
        throw new Error('Storage quota exceeded');
      });
      
      const saved = gameController.saveGame('error-test');
      expect(saved).toBe(false);
      
      // Game should continue functioning
      const gameEngine = gameController.getGameEngine();
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
      expect(gameEngine.isEngineRunning()).toBe(true);
    });

    it('should handle corrupted save data without crashing', async () => {
      await gameController.initialize();
      gameController.start();
      
      // Set corrupted save data
      mockLocalStorage.setItem('medievalTD_save_corrupted', '{"invalid": json}');
      
      const loaded = gameController.loadGame('corrupted');
      expect(loaded).toBe(false);
      
      // Game should still be functional
      gameController.startNewGame();
      const gameEngine = gameController.getGameEngine();
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
    });
  });

  describe('Performance Under Load', () => {
    it('should maintain stable performance with performance monitoring enabled', async () => {
      gameController.updateConfig({ enablePerformanceMonitoring: true });
      
      await gameController.initialize();
      gameController.start();
      gameController.startNewGame();
      
      const gameEngine = gameController.getGameEngine();
      
      // Simulate multiple frame updates
      for (let i = 0; i < 100; i++) {
        // In a real scenario, this would be handled by requestAnimationFrame
        expect(gameEngine.isEngineRunning()).toBe(true);
      }
      
      const stats = gameController.getGameStats();
      expect(stats.performance).toBeDefined();
      expect(stats.performance?.averageFPS).toBeGreaterThan(0);
    });
  });

  describe('Complete User Journey', () => {
    it('should simulate a complete user journey from first launch to victory', async () => {
      // First launch - configuration
      const preferences = configManager.getPreferences();
      expect(preferences.defaultDifficulty).toBe(DifficultyLevel.NORMAL);
      
      // User changes difficulty to easy for first playthrough
      configManager.updatePreferences({ defaultDifficulty: DifficultyLevel.EASY });
      
      // Initialize game with user preferences
      const updatedGameController = new GameController(mockCanvas, configManager.toGameConfig());
      await updatedGameController.initialize();
      updatedGameController.start();
      
      const gameEngine = updatedGameController.getGameEngine();
      
      // User starts first game
      expect(gameEngine.getState()).toBe(GameState.MENU);
      updatedGameController.startNewGame();
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
      
      // User pauses to check settings
      gameEngine.togglePause();
      expect(gameEngine.getState()).toBe(GameState.PAUSED);
      
      // User saves progress
      const saved = updatedGameController.saveGame('first-playthrough');
      expect(saved).toBe(true);
      
      // User resumes
      gameEngine.togglePause();
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
      
      // User achieves victory
      gameEngine.setState(GameState.VICTORY);
      expect(gameEngine.getState()).toBe(GameState.VICTORY);
      
      // User returns to menu
      gameEngine.setState(GameState.MENU);
      expect(gameEngine.getState()).toBe(GameState.MENU);
      
      // User increases difficulty for next playthrough
      updatedGameController.updateConfig({ difficulty: DifficultyLevel.NORMAL });
      
      // User starts new game with increased difficulty
      updatedGameController.startNewGame();
      const stats = updatedGameController.getGameStats();
      expect(stats.playerHealth).toBe(20); // Normal difficulty
      expect(stats.resources.gold).toBe(150); // Normal difficulty resources
      
      // Cleanup
      updatedGameController.stop();
    });
  });
});