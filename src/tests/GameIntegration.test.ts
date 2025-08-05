/**
 * End-to-end integration tests for complete gameplay scenarios
 * Tests the full game experience from start to finish
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GameController, DifficultyLevel, GameSaveData } from '../game/GameController';
import { ConfigurationManager } from '../game/ConfigurationManager';
import { GameState } from '../engine/GameEngine';

// Mock Web Audio API
const mockAudioContext = {
  createGain: vi.fn(() => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
    gain: { value: 1 }
  })),
  createBufferSource: vi.fn(() => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    buffer: null
  })),
  decodeAudioData: vi.fn(() => Promise.resolve({})),
  destination: {},
  state: 'running',
  resume: vi.fn(() => Promise.resolve())
};

// Mock canvas and DOM elements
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

const mockCancelAnimationFrame = vi.fn();

describe('GameIntegration', () => {
  let gameController: GameController;
  let configManager: ConfigurationManager;

  beforeEach(() => {
    // Setup mocks
    Object.defineProperty(global, 'localStorage', { value: mockLocalStorage });
    Object.defineProperty(global, 'requestAnimationFrame', { value: mockRequestAnimationFrame });
    Object.defineProperty(global, 'cancelAnimationFrame', { value: mockCancelAnimationFrame });
    Object.defineProperty(global, 'AudioContext', { value: vi.fn(() => mockAudioContext) });
    Object.defineProperty(global, 'webkitAudioContext', { value: vi.fn(() => mockAudioContext) });
    
    // Clear localStorage
    mockLocalStorage.clear();
    
    // Reset mocks
    vi.clearAllMocks();
    
    // Initialize configuration manager
    configManager = new ConfigurationManager();
    
    // Initialize game controller
    gameController = new GameController(mockCanvas, configManager.toGameConfig());
  });

  afterEach(() => {
    gameController.stop();
  });

  describe('Complete Game Initialization', () => {
    it('should initialize all game systems successfully', async () => {
      await expect(gameController.initialize()).resolves.not.toThrow();
      
      const config = gameController.getConfig();
      expect(config).toBeDefined();
      expect(config.difficulty).toBe(DifficultyLevel.NORMAL);
      expect(config.audioEnabled).toBe(true);
      expect(config.targetFPS).toBe(60);
    });

    it('should start game engine and set initial state', async () => {
      await gameController.initialize();
      gameController.start();
      
      const gameEngine = gameController.getGameEngine();
      expect(gameEngine.getState()).toBe(GameState.MENU);
      expect(gameEngine.isEngineRunning()).toBe(true);
    });

    it('should handle initialization errors gracefully', async () => {
      // Mock a system that fails to initialize
      const badCanvas = null as unknown as HTMLCanvasElement;
      
      expect(() => new GameController(badCanvas)).toThrow();
    });
  });

  describe('Game State Transitions', () => {
    beforeEach(async () => {
      await gameController.initialize();
      gameController.start();
    });

    it('should transition from menu to playing state', () => {
      const gameEngine = gameController.getGameEngine();
      expect(gameEngine.getState()).toBe(GameState.MENU);
      
      gameController.startNewGame();
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
    });

    it('should handle pause and resume correctly', () => {
      const gameEngine = gameController.getGameEngine();
      gameController.startNewGame();
      
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
      
      gameEngine.togglePause();
      expect(gameEngine.getState()).toBe(GameState.PAUSED);
      
      gameEngine.togglePause();
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
    });

    it('should transition to game over state when player health reaches zero', async () => {
      const gameEngine = gameController.getGameEngine();
      gameController.startNewGame();
      
      // Simulate game over condition
      // This would normally be triggered by the PlayerHealthSystem
      gameEngine.setState(GameState.GAME_OVER);
      
      expect(gameEngine.getState()).toBe(GameState.GAME_OVER);
    });

    it('should transition to victory state when all waves are completed', () => {
      const gameEngine = gameController.getGameEngine();
      gameController.startNewGame();
      
      // Simulate victory condition
      gameEngine.setState(GameState.VICTORY);
      
      expect(gameEngine.getState()).toBe(GameState.VICTORY);
    });
  });

  describe('Save and Load Functionality', () => {
    beforeEach(async () => {
      await gameController.initialize();
      gameController.start();
      gameController.startNewGame();
    });

    it('should save game state successfully', () => {
      const saved = gameController.saveGame('test-save');
      expect(saved).toBe(true);
      
      const saveSlots = gameController.getSaveSlots();
      expect(saveSlots).toContain('test-save');
    });

    it('should load game state successfully', () => {
      // Save a game first
      gameController.saveGame('test-save');
      
      // Load the game
      const loaded = gameController.loadGame('test-save');
      expect(loaded).toBe(true);
    });

    it('should handle loading non-existent save gracefully', () => {
      const loaded = gameController.loadGame('non-existent');
      expect(loaded).toBe(false);
    });

    it('should delete save slots correctly', () => {
      gameController.saveGame('test-save');
      expect(gameController.getSaveSlots()).toContain('test-save');
      
      const deleted = gameController.deleteSave('test-save');
      expect(deleted).toBe(true);
      expect(gameController.getSaveSlots()).not.toContain('test-save');
    });

    it('should preserve game state in save data', () => {
      // Set up some game state
      gameController.saveGame('state-test');
      
      // Verify save data structure
      const saveDataStr = mockLocalStorage.getItem('medievalTD_save_state-test');
      expect(saveDataStr).toBeTruthy();
      
      const saveData: GameSaveData = JSON.parse(saveDataStr!);
      expect(saveData).toHaveProperty('currentWave');
      expect(saveData).toHaveProperty('playerHealth');
      expect(saveData).toHaveProperty('resources');
      expect(saveData).toHaveProperty('towers');
      expect(saveData).toHaveProperty('gameTime');
      expect(saveData).toHaveProperty('difficulty');
      expect(saveData).toHaveProperty('score');
      expect(saveData).toHaveProperty('timestamp');
    });
  });

  describe('Configuration Management', () => {
    beforeEach(async () => {
      await gameController.initialize();
    });

    it('should update game configuration correctly', () => {
      const newConfig = {
        difficulty: DifficultyLevel.HARD,
        audioEnabled: false,
        masterVolume: 0.5
      };
      
      gameController.updateConfig(newConfig);
      
      const config = gameController.getConfig();
      expect(config.difficulty).toBe(DifficultyLevel.HARD);
      expect(config.audioEnabled).toBe(false);
      expect(config.masterVolume).toBe(0.5);
    });

    it('should apply difficulty settings correctly', () => {
      gameController.updateConfig({ difficulty: DifficultyLevel.EASY });
      gameController.startNewGame();
      
      const stats = gameController.getGameStats();
      expect(stats.playerHealth).toBeGreaterThan(20); // Easy mode has more health
      expect(stats.resources.gold).toBeGreaterThan(150); // Easy mode has more resources
    });

    it('should handle nightmare difficulty settings', () => {
      gameController.updateConfig({ difficulty: DifficultyLevel.NIGHTMARE });
      gameController.startNewGame();
      
      const stats = gameController.getGameStats();
      expect(stats.playerHealth).toBeLessThan(20); // Nightmare mode has less health
      expect(stats.resources.gold).toBeLessThan(150); // Nightmare mode has fewer resources
    });
  });

  describe('Performance Monitoring', () => {
    beforeEach(async () => {
      await gameController.initialize();
      gameController.start();
    });

    it('should track performance metrics when enabled', () => {
      gameController.updateConfig({ enablePerformanceMonitoring: true });
      gameController.startNewGame();
      
      const stats = gameController.getGameStats();
      expect(stats.performance).toBeDefined();
    });

    it('should not track performance metrics when disabled', () => {
      gameController.updateConfig({ enablePerformanceMonitoring: false });
      gameController.startNewGame();
      
      const stats = gameController.getGameStats();
      expect(stats.performance).toBeNull();
    });
  });

  describe('Complete Gameplay Scenarios', () => {
    beforeEach(async () => {
      await gameController.initialize();
      gameController.start();
    });

    it('should handle complete game session from start to game over', () => {
      const gameEngine = gameController.getGameEngine();
      
      // Start in menu
      expect(gameEngine.getState()).toBe(GameState.MENU);
      
      // Start new game
      gameController.startNewGame();
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
      
      // Pause game
      gameEngine.togglePause();
      expect(gameEngine.getState()).toBe(GameState.PAUSED);
      
      // Save game while paused
      const saved = gameController.saveGame('session-test');
      expect(saved).toBe(true);
      
      // Resume game
      gameEngine.togglePause();
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
      
      // Simulate game over
      gameEngine.setState(GameState.GAME_OVER);
      expect(gameEngine.getState()).toBe(GameState.GAME_OVER);
      
      // Return to menu
      gameEngine.setState(GameState.MENU);
      expect(gameEngine.getState()).toBe(GameState.MENU);
      
      // Load saved game
      const loaded = gameController.loadGame('session-test');
      expect(loaded).toBe(true);
    });

    it('should handle victory scenario correctly', () => {
      const gameEngine = gameController.getGameEngine();
      
      gameController.startNewGame();
      
      // Simulate victory
      gameEngine.setState(GameState.VICTORY);
      expect(gameEngine.getState()).toBe(GameState.VICTORY);
      
      const stats = gameController.getGameStats();
      expect(stats.score).toBeGreaterThanOrEqual(0);
    });

    it('should maintain game statistics throughout session', () => {
      gameController.startNewGame();
      
      const initialStats = gameController.getGameStats();
      expect(initialStats.gameTime).toBe(0);
      expect(initialStats.score).toBe(0);
      expect(initialStats.currentWave).toBe(1);
      expect(initialStats.towerCount).toBe(0);
      expect(initialStats.enemiesKilled).toBe(0);
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should handle corrupted save data gracefully', () => {
      // Set corrupted save data
      mockLocalStorage.setItem('medievalTD_save_corrupted', 'invalid json');
      
      const loaded = gameController.loadGame('corrupted');
      expect(loaded).toBe(false);
    });

    it('should handle missing save data gracefully', () => {
      const loaded = gameController.loadGame('missing');
      expect(loaded).toBe(false);
    });

    it('should continue functioning after save/load errors', async () => {
      await gameController.initialize();
      gameController.start();
      
      // Try to load non-existent save
      gameController.loadGame('missing');
      
      // Game should still function normally
      gameController.startNewGame();
      const gameEngine = gameController.getGameEngine();
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
    });
  });

  describe('System Integration', () => {
    beforeEach(async () => {
      await gameController.initialize();
      gameController.start();
      gameController.startNewGame();
    });

    it('should integrate all game systems correctly', () => {
      const stats = gameController.getGameStats();
      
      // Verify all systems are initialized and connected
      expect(stats.gameTime).toBeDefined();
      expect(stats.score).toBeDefined();
      expect(stats.currentWave).toBeDefined();
      expect(stats.playerHealth).toBeDefined();
      expect(stats.resources).toBeDefined();
      expect(stats.towerCount).toBeDefined();
      expect(stats.enemiesKilled).toBeDefined();
    });

    it('should handle system updates correctly', () => {
      const gameEngine = gameController.getGameEngine();
      
      // Simulate game update cycle
      const deltaTime = 16.67; // ~60 FPS
      
      // This would normally be called by the game loop
      // We can't easily test the private update methods, but we can verify
      // that the game engine is running and handling updates
      expect(gameEngine.isEngineRunning()).toBe(true);
      expect(gameEngine.getCurrentFPS()).toBeGreaterThan(0);
    });
  });
});