import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GameHUD, GameHUDState, GameHUDOptions } from '../ui/GameHUD';
import { Renderer } from '../rendering/Renderer';
import { Resources } from '../resources/Resources';

// Mock renderer
const createMockRenderer = () => ({
  drawRect: vi.fn(),
  drawText: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  setViewport: vi.fn(),
  getViewport: vi.fn(() => ({ x: 0, y: 0, width: 800, height: 600, scale: 1 }))
}) as unknown as Renderer;

describe('GameHUD', () => {
  let gameHUD: GameHUD;
  let mockRenderer: Renderer;
  
  const defaultOptions: GameHUDOptions = {
    position: { x: 10, y: 60 },
    width: 400,
    height: 150,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderColor: '#8B4513',
    borderWidth: 2,
    padding: 8,
    fontSize: 16,
    textColor: '#ffffff',
    healthColor: '#4CAF50',
    lowHealthColor: '#f44336',
    waveColor: '#2196F3',
    progressBarColor: '#FFC107',
    progressBarBgColor: '#333333'
  };

  const initialState: GameHUDState = {
    playerHealth: 100,
    maxHealth: 100,
    resources: { gold: 100, wood: 50, stone: 25 },
    currentWave: 1,
    totalWaves: 5,
    waveProgress: 0,
    activeEnemies: 0,
    isPaused: false
  };

  beforeEach(() => {
    gameHUD = new GameHUD(defaultOptions);
    mockRenderer = createMockRenderer();
  });

  describe('constructor', () => {
    it('should initialize with default state', () => {
      const state = gameHUD.getState();
      
      expect(state.playerHealth).toBe(100);
      expect(state.maxHealth).toBe(100);
      expect(state.currentWave).toBe(1);
      expect(state.totalWaves).toBe(5);
      expect(state.waveProgress).toBe(0);
      expect(state.activeEnemies).toBe(0);
      expect(state.isPaused).toBe(false);
    });

    it('should be visible by default', () => {
      expect(gameHUD.isVisible()).toBe(true);
    });
  });

  describe('state management', () => {
    it('should update state with partial updates', () => {
      const partialUpdate: Partial<GameHUDState> = {
        playerHealth: 75,
        currentWave: 2,
        waveProgress: 0.5
      };

      gameHUD.updateState(partialUpdate);
      const state = gameHUD.getState();

      expect(state.playerHealth).toBe(75);
      expect(state.currentWave).toBe(2);
      expect(state.waveProgress).toBe(0.5);
      // Other values should remain unchanged
      expect(state.maxHealth).toBe(100);
      expect(state.totalWaves).toBe(5);
      expect(state.activeEnemies).toBe(0);
    });

    it('should handle resource updates', () => {
      const newResources: Resources = { gold: 200, wood: 100, stone: 50 };
      
      gameHUD.updateState({ resources: newResources });
      const state = gameHUD.getState();

      expect(state.resources).toEqual(newResources);
    });

    it('should handle health updates', () => {
      gameHUD.updateState({ playerHealth: 25, maxHealth: 100 });
      const state = gameHUD.getState();

      expect(state.playerHealth).toBe(25);
      expect(state.maxHealth).toBe(100);
    });

    it('should handle wave progress updates', () => {
      gameHUD.updateState({ 
        currentWave: 3, 
        totalWaves: 5, 
        waveProgress: 0.75,
        activeEnemies: 5
      });
      const state = gameHUD.getState();

      expect(state.currentWave).toBe(3);
      expect(state.totalWaves).toBe(5);
      expect(state.waveProgress).toBe(0.75);
      expect(state.activeEnemies).toBe(5);
    });

    it('should handle pause state updates', () => {
      gameHUD.updateState({ isPaused: true });
      let state = gameHUD.getState();
      expect(state.isPaused).toBe(true);

      gameHUD.updateState({ isPaused: false });
      state = gameHUD.getState();
      expect(state.isPaused).toBe(false);
    });
  });

  describe('rendering', () => {
    beforeEach(() => {
      gameHUD.updateState(initialState);
    });

    it('should render when visible', () => {
      gameHUD.render(mockRenderer);

      expect(mockRenderer.drawRect).toHaveBeenCalled();
      expect(mockRenderer.drawText).toHaveBeenCalled();
    });

    it('should not render when invisible', () => {
      gameHUD.setVisible(false);
      gameHUD.render(mockRenderer);

      expect(mockRenderer.drawRect).not.toHaveBeenCalled();
      expect(mockRenderer.drawText).not.toHaveBeenCalled();
    });

    it('should render health section with correct colors', () => {
      // Normal health
      gameHUD.updateState({ playerHealth: 80, maxHealth: 100 });
      gameHUD.render(mockRenderer);

      // Should use normal health color
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        expect.stringContaining('80/100'),
        expect.any(Object),
        expect.objectContaining({ fillColor: defaultOptions.healthColor })
      );
    });

    it('should render low health with warning color', () => {
      // Low health (below 30%)
      gameHUD.updateState({ playerHealth: 20, maxHealth: 100 });
      gameHUD.render(mockRenderer);

      // Should use low health color
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        expect.stringContaining('20/100'),
        expect.any(Object),
        expect.objectContaining({ fillColor: defaultOptions.lowHealthColor })
      );
    });

    it('should render resource information', () => {
      const resources: Resources = { gold: 150, wood: 75, stone: 30 };
      gameHUD.updateState({ resources });
      gameHUD.render(mockRenderer);

      // Should render resource amounts
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '150',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#FFD700' })
      );
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '75',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#8B4513' })
      );
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '30',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#808080' })
      );
    });

    it('should render wave information', () => {
      gameHUD.updateState({ 
        currentWave: 3, 
        totalWaves: 5, 
        activeEnemies: 7 
      });
      gameHUD.render(mockRenderer);

      // Should render wave text
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        'Wave 3/5',
        expect.any(Object),
        expect.objectContaining({ fillColor: defaultOptions.waveColor })
      );

      // Should render enemies count
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        'Enemies: 7',
        expect.any(Object),
        expect.objectContaining({ fillColor: defaultOptions.textColor })
      );
    });

    it('should render progress bars', () => {
      gameHUD.updateState({ 
        playerHealth: 60, 
        maxHealth: 100,
        waveProgress: 0.4 
      });
      gameHUD.render(mockRenderer);

      // Should draw progress bar backgrounds
      expect(mockRenderer.drawRect).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Number),
        expect.any(Number),
        expect.objectContaining({ fillColor: defaultOptions.progressBarBgColor })
      );

      // Should draw progress bar fills
      expect(mockRenderer.drawRect).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Number),
        expect.any(Number),
        expect.objectContaining({ fillColor: defaultOptions.healthColor })
      );
    });

    it('should render pause indicator when paused', () => {
      gameHUD.updateState({ isPaused: true });
      gameHUD.render(mockRenderer);

      // Should render pause text
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        'PAUSED',
        expect.any(Object),
        expect.objectContaining({ 
          fillColor: '#ffffff',
          font: expect.stringContaining('bold')
        })
      );

      // Should render pause background
      expect(mockRenderer.drawRect).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Number),
        expect.any(Number),
        expect.objectContaining({ fillColor: 'rgba(255, 0, 0, 0.8)' })
      );
    });

    it('should not render pause indicator when not paused', () => {
      gameHUD.updateState({ isPaused: false });
      gameHUD.render(mockRenderer);

      // Should not render pause text
      expect(mockRenderer.drawText).not.toHaveBeenCalledWith(
        'PAUSED',
        expect.any(Object),
        expect.any(Object)
      );
    });
  });

  describe('height calculation', () => {
    it('should calculate required height correctly', () => {
      const height = GameHUD.calculateRequiredHeight(16);
      
      // Should account for 3 sections + spacing + padding
      expect(height).toBeGreaterThan(100);
      expect(height).toBeLessThan(200);
    });

    it('should scale height with font size', () => {
      const smallHeight = GameHUD.calculateRequiredHeight(12);
      const largeHeight = GameHUD.calculateRequiredHeight(20);
      
      expect(largeHeight).toBeGreaterThan(smallHeight);
    });
  });

  describe('state synchronization', () => {
    it('should maintain state consistency across multiple updates', () => {
      const updates = [
        { playerHealth: 90 },
        { currentWave: 2 },
        { waveProgress: 0.3 },
        { activeEnemies: 5 },
        { resources: { gold: 200, wood: 100, stone: 50 } }
      ];

      updates.forEach(update => gameHUD.updateState(update));

      const finalState = gameHUD.getState();
      expect(finalState.playerHealth).toBe(90);
      expect(finalState.currentWave).toBe(2);
      expect(finalState.waveProgress).toBe(0.3);
      expect(finalState.activeEnemies).toBe(5);
      expect(finalState.resources).toEqual({ gold: 200, wood: 100, stone: 50 });
    });

    it('should handle rapid state updates without errors', () => {
      expect(() => {
        for (let i = 0; i < 100; i++) {
          gameHUD.updateState({ 
            playerHealth: Math.floor(Math.random() * 100),
            waveProgress: Math.random(),
            activeEnemies: Math.floor(Math.random() * 20)
          });
        }
      }).not.toThrow();
    });

    it('should preserve unchanged state properties', () => {
      const originalState = gameHUD.getState();
      
      gameHUD.updateState({ playerHealth: 50 });
      const updatedState = gameHUD.getState();

      expect(updatedState.playerHealth).toBe(50);
      expect(updatedState.maxHealth).toBe(originalState.maxHealth);
      expect(updatedState.currentWave).toBe(originalState.currentWave);
      expect(updatedState.totalWaves).toBe(originalState.totalWaves);
    });
  });

  describe('edge cases', () => {
    it('should handle zero health', () => {
      gameHUD.updateState({ playerHealth: 0, maxHealth: 100 });
      
      expect(() => gameHUD.render(mockRenderer)).not.toThrow();
      
      const state = gameHUD.getState();
      expect(state.playerHealth).toBe(0);
    });

    it('should handle zero resources', () => {
      gameHUD.updateState({ resources: { gold: 0, wood: 0, stone: 0 } });
      
      expect(() => gameHUD.render(mockRenderer)).not.toThrow();
      
      const state = gameHUD.getState();
      expect(state.resources).toEqual({ gold: 0, wood: 0, stone: 0 });
    });

    it('should handle maximum wave progress', () => {
      gameHUD.updateState({ waveProgress: 1.0 });
      
      expect(() => gameHUD.render(mockRenderer)).not.toThrow();
      
      const state = gameHUD.getState();
      expect(state.waveProgress).toBe(1.0);
    });

    it('should handle large numbers', () => {
      gameHUD.updateState({ 
        resources: { gold: 999999, wood: 999999, stone: 999999 },
        activeEnemies: 1000
      });
      
      expect(() => gameHUD.render(mockRenderer)).not.toThrow();
      
      const state = gameHUD.getState();
      expect(state.resources.gold).toBe(999999);
      expect(state.activeEnemies).toBe(1000);
    });
  });
});