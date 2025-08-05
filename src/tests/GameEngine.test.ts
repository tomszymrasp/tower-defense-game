import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GameEngine, GameState } from '../engine/GameEngine';

// Mock requestAnimationFrame and cancelAnimationFrame
const mockRequestAnimationFrame = vi.fn();
const mockCancelAnimationFrame = vi.fn();
const mockPerformanceNow = vi.fn();

// Setup global mocks
global.requestAnimationFrame = mockRequestAnimationFrame;
global.cancelAnimationFrame = mockCancelAnimationFrame;
global.performance = { now: mockPerformanceNow } as any;

describe('GameEngine', () => {
  let gameEngine: GameEngine;
  let currentTime: number;

  beforeEach(() => {
    gameEngine = new GameEngine();
    currentTime = 0;
    
    // Reset mocks
    mockRequestAnimationFrame.mockClear();
    mockCancelAnimationFrame.mockClear();
    mockPerformanceNow.mockClear();
    
    // Setup performance.now to return incrementing time
    mockPerformanceNow.mockImplementation(() => currentTime);
    
    // Setup requestAnimationFrame to immediately call the callback
    mockRequestAnimationFrame.mockImplementation((callback) => {
      const id = Math.random();
      setTimeout(() => {
        currentTime += 16.67; // Simulate ~60 FPS
        callback(currentTime);
      }, 0);
      return id;
    });
  });

  afterEach(() => {
    gameEngine.stop();
  });

  describe('Initialization', () => {
    it('should initialize with MENU state', () => {
      expect(gameEngine.getState()).toBe(GameState.MENU);
    });

    it('should not be running initially', () => {
      expect(gameEngine.isEngineRunning()).toBe(false);
    });

    it('should have zero delta time initially', () => {
      expect(gameEngine.getDeltaTime()).toBe(0);
    });

    it('should accept custom configuration', () => {
      const customEngine = new GameEngine({ targetFPS: 30, maxDeltaTime: 50 });
      expect(customEngine.getState()).toBe(GameState.MENU);
    });
  });

  describe('Game Loop', () => {
    it('should start the game loop', () => {
      gameEngine.start();
      expect(gameEngine.isEngineRunning()).toBe(true);
      expect(mockRequestAnimationFrame).toHaveBeenCalled();
    });

    it('should not start if already running', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      gameEngine.start();
      gameEngine.start(); // Try to start again
      
      expect(consoleSpy).toHaveBeenCalledWith('GameEngine is already running');
      consoleSpy.mockRestore();
    });

    it('should stop the game loop', () => {
      gameEngine.start();
      gameEngine.stop();
      
      expect(gameEngine.isEngineRunning()).toBe(false);
      expect(mockCancelAnimationFrame).toHaveBeenCalled();
    });

    it('should calculate delta time correctly', async () => {
      let updateCallCount = 0;
      let capturedDeltaTime = 0;
      
      gameEngine.onUpdate(GameState.MENU, (deltaTime) => {
        updateCallCount++;
        capturedDeltaTime = deltaTime;
      });

      // Set up initial time
      currentTime = 0;
      mockPerformanceNow.mockReturnValue(0);
      
      gameEngine.start();
      
      // Simulate time passing for next frame
      currentTime = 16.67;
      mockPerformanceNow.mockReturnValue(16.67);
      
      // Wait for a few frames
      await new Promise(resolve => setTimeout(resolve, 50));
      
      expect(updateCallCount).toBeGreaterThan(0);
      expect(capturedDeltaTime).toBeGreaterThan(0);
      expect(capturedDeltaTime).toBeLessThan(100);
    });

    it('should provide delta time in seconds', () => {
      // Manually set delta time by simulating a frame
      mockPerformanceNow.mockReturnValueOnce(0).mockReturnValueOnce(16.67);
      
      gameEngine.start();
      
      expect(gameEngine.getDeltaTimeSeconds()).toBeCloseTo(0.01667, 4);
    });
  });

  describe('State Management', () => {
    it('should change state correctly', () => {
      gameEngine.setState(GameState.PLAYING);
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
    });

    it('should not change to the same state', () => {
      const stateChangeCallback = vi.fn();
      gameEngine.onStateChange(stateChangeCallback);
      
      gameEngine.setState(GameState.MENU); // Same as initial state
      expect(stateChangeCallback).not.toHaveBeenCalled();
    });

    it('should call state change callbacks', () => {
      const stateChangeCallback = vi.fn();
      gameEngine.onStateChange(stateChangeCallback);
      
      gameEngine.setState(GameState.PLAYING);
      
      expect(stateChangeCallback).toHaveBeenCalledWith(GameState.MENU, GameState.PLAYING);
    });

    it('should support multiple state change callbacks', () => {
      const callback1 = vi.fn();
      const callback2 = vi.fn();
      
      gameEngine.onStateChange(callback1);
      gameEngine.onStateChange(callback2);
      
      gameEngine.setState(GameState.PLAYING);
      
      expect(callback1).toHaveBeenCalledWith(GameState.MENU, GameState.PLAYING);
      expect(callback2).toHaveBeenCalledWith(GameState.MENU, GameState.PLAYING);
    });

    it('should toggle pause correctly from playing state', () => {
      gameEngine.setState(GameState.PLAYING);
      
      const result = gameEngine.togglePause();
      expect(result).toBe(true);
      expect(gameEngine.getState()).toBe(GameState.PAUSED);
    });

    it('should toggle pause correctly from paused state', () => {
      gameEngine.setState(GameState.PAUSED);
      
      const result = gameEngine.togglePause();
      expect(result).toBe(true);
      expect(gameEngine.getState()).toBe(GameState.PLAYING);
    });

    it('should not toggle pause from non-playing/paused states', () => {
      gameEngine.setState(GameState.MENU);
      
      const result = gameEngine.togglePause();
      expect(result).toBe(false);
      expect(gameEngine.getState()).toBe(GameState.MENU);
    });
  });

  describe('Callback System', () => {
    it('should call update callbacks for current state', async () => {
      const menuUpdateCallback = vi.fn();
      const playingUpdateCallback = vi.fn();
      
      gameEngine.onUpdate(GameState.MENU, menuUpdateCallback);
      gameEngine.onUpdate(GameState.PLAYING, playingUpdateCallback);
      
      gameEngine.start();
      
      // Wait for update calls
      await new Promise(resolve => setTimeout(resolve, 50));
      
      expect(menuUpdateCallback).toHaveBeenCalled();
      expect(playingUpdateCallback).not.toHaveBeenCalled();
    });

    it('should call render callbacks for current state', async () => {
      const menuRenderCallback = vi.fn();
      const playingRenderCallback = vi.fn();
      
      gameEngine.onRender(GameState.MENU, menuRenderCallback);
      gameEngine.onRender(GameState.PLAYING, playingRenderCallback);
      
      gameEngine.start();
      
      // Wait for render calls
      await new Promise(resolve => setTimeout(resolve, 50));
      
      expect(menuRenderCallback).toHaveBeenCalled();
      expect(playingRenderCallback).not.toHaveBeenCalled();
    });

    it('should not call update callbacks when paused', async () => {
      const updateCallback = vi.fn();
      gameEngine.onUpdate(GameState.PAUSED, updateCallback);
      
      gameEngine.setState(GameState.PAUSED);
      gameEngine.start();
      
      // Wait for potential update calls
      await new Promise(resolve => setTimeout(resolve, 50));
      
      expect(updateCallback).not.toHaveBeenCalled();
    });

    it('should still call render callbacks when paused', async () => {
      const renderCallback = vi.fn();
      gameEngine.onRender(GameState.PAUSED, renderCallback);
      
      gameEngine.setState(GameState.PAUSED);
      gameEngine.start();
      
      // Wait for render calls
      await new Promise(resolve => setTimeout(resolve, 50));
      
      expect(renderCallback).toHaveBeenCalled();
    });
  });

  describe('Performance Features', () => {
    it('should cap delta time to prevent large jumps', () => {
      const maxDeltaTime = 50;
      const engineWithCap = new GameEngine({ maxDeltaTime });
      
      let capturedDeltaTime = 0;
      engineWithCap.onUpdate(GameState.MENU, (deltaTime) => {
        capturedDeltaTime = deltaTime;
      });
      
      // Mock a large time jump
      mockPerformanceNow.mockReturnValueOnce(0).mockReturnValueOnce(1000);
      
      engineWithCap.start();
      
      // The delta time should be capped
      expect(capturedDeltaTime).toBeLessThanOrEqual(maxDeltaTime);
    });

    it('should calculate current FPS', () => {
      // Manually trigger a frame with specific delta time
      mockPerformanceNow.mockReturnValueOnce(0).mockReturnValueOnce(16.67);
      
      gameEngine.start();
      
      const fps = gameEngine.getCurrentFPS();
      expect(fps).toBeCloseTo(60, 0);
    });

    it('should handle zero delta time for FPS calculation', () => {
      const fps = gameEngine.getCurrentFPS();
      expect(fps).toBe(0);
    });
  });

  describe('Game State Enum', () => {
    it('should have all required game states', () => {
      expect(GameState.MENU).toBe('menu');
      expect(GameState.PLAYING).toBe('playing');
      expect(GameState.PAUSED).toBe('paused');
      expect(GameState.GAME_OVER).toBe('game_over');
      expect(GameState.VICTORY).toBe('victory');
    });
  });
});