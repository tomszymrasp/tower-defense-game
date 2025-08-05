import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UIManager, UIManagerOptions } from '../ui/UIManager';
import { ResourceDisplay } from '../ui/ResourceDisplay';
import { GameHUD, GameHUDState } from '../ui/GameHUD';
import { TowerSelectionMenu } from '../ui/TowerSelectionMenu';
import { PauseMenu } from '../ui/PauseMenu';
import { TowerInteractionUI } from '../ui/TowerInteractionUI';
import { ResourceManager, Resources, ResourceCost } from '../resources/Resources';
import { TowerType, Tower, TowerFactory, TowerUpgradePreview } from '../entities/Tower';
import { Renderer } from '../rendering/Renderer';
import { Vector2D } from '../utils/Vector2D';

// Mock renderer
const createMockRenderer = () => ({
  drawRect: vi.fn(),
  drawText: vi.fn(),
  drawCircle: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  setViewport: vi.fn(),
  getViewport: vi.fn(() => ({ x: 0, y: 0, width: 800, height: 600, scale: 1 }))
}) as unknown as Renderer;

describe('UIManager', () => {
  let uiManager: UIManager;
  let resourceManager: ResourceManager;
  let mockRenderer: Renderer;
  
  const defaultOptions: UIManagerOptions = {
    canvasWidth: 800,
    canvasHeight: 600
  };

  const testResources: Resources = {
    gold: 150,
    wood: 75,
    stone: 25
  };

  beforeEach(() => {
    uiManager = new UIManager(defaultOptions);
    resourceManager = new ResourceManager(testResources);
    mockRenderer = createMockRenderer();
  });

  describe('constructor', () => {
    it('should initialize with provided options', () => {
      expect(uiManager).toBeDefined();
      expect(uiManager.getVisibleComponents()).toHaveLength(0);
    });
  });

  describe('initialize', () => {
    it('should create resource display component', () => {
      uiManager.initialize(resourceManager);
      
      const resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      expect(resourceDisplay).toBeDefined();
      expect(resourceDisplay?.isVisible()).toBe(true);
    });

    it('should create game HUD component', () => {
      uiManager.initialize(resourceManager);
      
      const gameHUD = uiManager.getComponent<GameHUD>('gameHUD');
      expect(gameHUD).toBeDefined();
      expect(gameHUD?.isVisible()).toBe(true);
    });

    it('should create pause menu component', () => {
      uiManager.initialize(resourceManager);
      
      const pauseMenu = uiManager.getComponent<PauseMenu>('pauseMenu');
      expect(pauseMenu).toBeDefined();
      expect(pauseMenu?.isVisible()).toBe(false); // Should be hidden initially
    });

    it('should initialize resource display with current resources', () => {
      uiManager.initialize(resourceManager);
      
      const resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      const state = resourceDisplay?.getResourceState();
      
      expect(state?.resources).toEqual(testResources);
    });

    it('should initialize all components in correct order', () => {
      uiManager.initialize(resourceManager);
      
      expect(uiManager.getVisibleComponents()).toHaveLength(2); // resourceDisplay + gameHUD (pauseMenu is hidden)
    });
  });

  describe('component management', () => {
    beforeEach(() => {
      uiManager.initialize(resourceManager);
    });

    it('should add and retrieve components', () => {
      const testComponent = new ResourceDisplay({
        position: { x: 0, y: 0 },
        width: 100,
        height: 30
      });

      uiManager.addComponent('test', testComponent);
      const retrieved = uiManager.getComponent('test');
      
      expect(retrieved).toBe(testComponent);
    });

    it('should remove components', () => {
      const testComponent = new ResourceDisplay({
        position: { x: 0, y: 0 },
        width: 100,
        height: 30
      });

      uiManager.addComponent('test', testComponent);
      expect(uiManager.getComponent('test')).toBe(testComponent);
      
      uiManager.removeComponent('test');
      expect(uiManager.getComponent('test')).toBeNull();
    });

    it('should return null for non-existent components', () => {
      expect(uiManager.getComponent('nonexistent')).toBeNull();
    });
  });

  describe('resource display updates', () => {
    beforeEach(() => {
      uiManager.initialize(resourceManager);
    });

    it('should update resource display with new resources', () => {
      const newResources: Resources = { gold: 200, wood: 100, stone: 50 };
      
      uiManager.updateResourceDisplay(newResources);
      
      const resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      const state = resourceDisplay?.getResourceState();
      
      expect(state?.resources).toEqual(newResources);
    });

    it('should handle resource display updates when component exists', () => {
      const newResources: Resources = { gold: 0, wood: 0, stone: 0 };
      
      expect(() => uiManager.updateResourceDisplay(newResources)).not.toThrow();
      
      const resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      const state = resourceDisplay?.getResourceState();
      
      expect(state?.resources).toEqual(newResources);
    });

    it('should handle resource display updates when component does not exist', () => {
      uiManager.removeComponent('resourceDisplay');
      
      const newResources: Resources = { gold: 100, wood: 50, stone: 25 };
      
      expect(() => uiManager.updateResourceDisplay(newResources)).not.toThrow();
    });

    it('should recreate resource display when width changes significantly', () => {
      const originalDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      
      // Resources with much longer numbers should trigger recreation
      const longResources: Resources = { gold: 999999, wood: 999999, stone: 999999 };
      
      uiManager.updateResourceDisplay(longResources);
      
      const newDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      const state = newDisplay?.getResourceState();
      
      expect(state?.resources).toEqual(longResources);
      // Component should be recreated with new resources
      expect(newDisplay).toBeDefined();
    });
  });

  describe('insufficient resources feedback', () => {
    beforeEach(() => {
      uiManager.initialize(resourceManager);
    });

    it('should show insufficient resources feedback', () => {
      const cost: ResourceCost = { gold: 200, wood: 100, stone: 50 };
      
      uiManager.showInsufficientResources(cost, testResources);
      
      const resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      const state = resourceDisplay?.getResourceState();
      
      expect(state?.highlightInsufficient).toBe(true);
      expect(state?.insufficientResources).toEqual({
        gold: 50, // 200 - 150
        wood: 25, // 100 - 75
        stone: 25 // 50 - 25
      });
    });

    it('should clear insufficient resources feedback', () => {
      const cost: ResourceCost = { gold: 200 };
      
      // First show insufficient resources
      uiManager.showInsufficientResources(cost, testResources);
      let resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      let state = resourceDisplay?.getResourceState();
      expect(state?.highlightInsufficient).toBe(true);
      
      // Then clear the feedback
      uiManager.clearInsufficientResourcesFeedback();
      resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      state = resourceDisplay?.getResourceState();
      
      expect(state?.highlightInsufficient).toBe(false);
      expect(state?.insufficientResources).toBeUndefined();
    });

    it('should handle insufficient resources feedback when component does not exist', () => {
      uiManager.removeComponent('resourceDisplay');
      
      const cost: ResourceCost = { gold: 200 };
      
      expect(() => uiManager.showInsufficientResources(cost, testResources)).not.toThrow();
      expect(() => uiManager.clearInsufficientResourcesFeedback()).not.toThrow();
    });
  });

  describe('update and render', () => {
    beforeEach(() => {
      uiManager.initialize(resourceManager);
    });

    it('should update all visible components', () => {
      const testComponent = new ResourceDisplay({
        position: { x: 0, y: 0 },
        width: 100,
        height: 30
      });
      
      const updateSpy = vi.spyOn(testComponent, 'update');
      uiManager.addComponent('test', testComponent);
      
      uiManager.update(16.67);
      
      expect(updateSpy).toHaveBeenCalledWith(16.67);
    });

    it('should not update invisible components', () => {
      const testComponent = new ResourceDisplay({
        position: { x: 0, y: 0 },
        width: 100,
        height: 30
      });
      
      testComponent.setVisible(false);
      const updateSpy = vi.spyOn(testComponent, 'update');
      uiManager.addComponent('test', testComponent);
      
      uiManager.update(16.67);
      
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it('should render all visible components', () => {
      uiManager.render(mockRenderer);
      
      // Should save and restore renderer state
      expect(mockRenderer.save).toHaveBeenCalled();
      expect(mockRenderer.restore).toHaveBeenCalled();
      
      // Should set viewport for UI rendering
      expect(mockRenderer.setViewport).toHaveBeenCalledWith({ x: 0, y: 0, scale: 1 });
    });

    it('should not render invisible components', () => {
      const resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      resourceDisplay?.setVisible(false);
      
      const renderSpy = vi.spyOn(resourceDisplay!, 'render');
      
      uiManager.render(mockRenderer);
      
      expect(renderSpy).not.toHaveBeenCalled();
    });
  });

  describe('input handling', () => {
    beforeEach(() => {
      uiManager.initialize(resourceManager);
    });

    it('should handle click events on components', () => {
      const resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      const bounds = resourceDisplay?.getBounds();
      
      if (bounds) {
        const clickPoint: Vector2D = { 
          x: bounds.x + bounds.width / 2, 
          y: bounds.y + bounds.height / 2 
        };
        
        const handled = uiManager.handleClick(clickPoint);
        expect(handled).toBe(true);
      }
    });

    it('should return false for clicks outside components', () => {
      const clickPoint: Vector2D = { x: 1000, y: 1000 };
      
      const handled = uiManager.handleClick(clickPoint);
      expect(handled).toBe(false);
    });

    it('should handle hover events on components', () => {
      const resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      const bounds = resourceDisplay?.getBounds();
      
      if (bounds) {
        const hoverPoint: Vector2D = { 
          x: bounds.x + bounds.width / 2, 
          y: bounds.y + bounds.height / 2 
        };
        
        const handled = uiManager.handleHover(hoverPoint);
        expect(handled).toBe(true);
      }
    });

    it('should return false for hover outside components', () => {
      const hoverPoint: Vector2D = { x: 1000, y: 1000 };
      
      const handled = uiManager.handleHover(hoverPoint);
      expect(handled).toBe(false);
    });
  });

  describe('visibility management', () => {
    beforeEach(() => {
      uiManager.initialize(resourceManager);
    });

    it('should set visibility for all components', () => {
      const resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      
      expect(resourceDisplay?.isVisible()).toBe(true);
      
      uiManager.setVisible(false);
      expect(resourceDisplay?.isVisible()).toBe(false);
      
      uiManager.setVisible(true);
      expect(resourceDisplay?.isVisible()).toBe(true);
    });

    it('should return only visible components', () => {
      const testComponent = new ResourceDisplay({
        position: { x: 0, y: 0 },
        width: 100,
        height: 30
      });
      
      uiManager.addComponent('test', testComponent);
      
      expect(uiManager.getVisibleComponents()).toHaveLength(3); // resourceDisplay + gameHUD + test
      
      testComponent.setVisible(false);
      expect(uiManager.getVisibleComponents()).toHaveLength(2); // resourceDisplay + gameHUD
    });
  });

  describe('resize handling', () => {
    beforeEach(() => {
      uiManager.initialize(resourceManager);
    });

    it('should handle canvas resize', () => {
      expect(() => uiManager.resize(1024, 768)).not.toThrow();
    });
  });

  describe('game HUD management', () => {
    beforeEach(() => {
      uiManager.initialize(resourceManager);
    });

    it('should update game HUD state', () => {
      const hudState: Partial<GameHUDState> = {
        playerHealth: 75,
        currentWave: 3,
        waveProgress: 0.6,
        activeEnemies: 8,
        isPaused: true
      };

      uiManager.updateGameHUD(hudState);
      
      const gameHUD = uiManager.getComponent<GameHUD>('gameHUD');
      const state = gameHUD?.getState();
      
      expect(state?.playerHealth).toBe(75);
      expect(state?.currentWave).toBe(3);
      expect(state?.waveProgress).toBe(0.6);
      expect(state?.activeEnemies).toBe(8);
      expect(state?.isPaused).toBe(true);
    });

    it('should handle HUD updates when component does not exist', () => {
      uiManager.removeComponent('gameHUD');
      
      const hudState: Partial<GameHUDState> = { playerHealth: 50 };
      
      expect(() => uiManager.updateGameHUD(hudState)).not.toThrow();
    });

    it('should get current HUD state', () => {
      const hudState: Partial<GameHUDState> = {
        playerHealth: 80,
        currentWave: 2
      };

      uiManager.updateGameHUD(hudState);
      const retrievedState = uiManager.getGameHUDState();
      
      expect(retrievedState?.playerHealth).toBe(80);
      expect(retrievedState?.currentWave).toBe(2);
    });

    it('should return null when HUD does not exist', () => {
      // First verify the HUD exists and has state
      expect(uiManager.getGameHUDState()).not.toBeNull();
      
      // Remove the HUD component
      uiManager.removeComponent('gameHUD');
      
      // Now it should return null
      const state = uiManager.getGameHUDState();
      expect(state).toBeNull();
    });
  });

  describe('pause menu management', () => {
    beforeEach(() => {
      uiManager.initialize(resourceManager);
    });

    it('should show pause menu', () => {
      uiManager.showPauseMenu();
      
      const pauseMenu = uiManager.getComponent<PauseMenu>('pauseMenu');
      expect(pauseMenu?.isVisible()).toBe(true);
    });

    it('should hide pause menu', () => {
      uiManager.showPauseMenu();
      expect(uiManager.isPauseMenuVisible()).toBe(true);
      
      uiManager.hidePauseMenu();
      expect(uiManager.isPauseMenuVisible()).toBe(false);
    });

    it('should check pause menu visibility', () => {
      expect(uiManager.isPauseMenuVisible()).toBe(false);
      
      uiManager.showPauseMenu();
      expect(uiManager.isPauseMenuVisible()).toBe(true);
      
      uiManager.hidePauseMenu();
      expect(uiManager.isPauseMenuVisible()).toBe(false);
    });

    it('should handle pause menu actions when component does not exist', () => {
      uiManager.removeComponent('pauseMenu');
      
      expect(() => uiManager.showPauseMenu()).not.toThrow();
      expect(() => uiManager.hidePauseMenu()).not.toThrow();
      expect(uiManager.isPauseMenuVisible()).toBe(false);
    });

    it('should set pause menu action callback', () => {
      const callback = vi.fn();
      
      uiManager.onPauseMenuActionCallback(callback);
      
      // Simulate pause menu button click
      const pauseMenu = uiManager.getComponent<PauseMenu>('pauseMenu');
      if (pauseMenu) {
        // Trigger the callback manually since we can't easily simulate the button click
        uiManager.showPauseMenu();
        // The callback should be set up internally
        expect(pauseMenu).toBeDefined();
      }
    });
  });

  describe('tower selection menu management', () => {
    beforeEach(() => {
      uiManager.initialize(resourceManager);
    });

    it('should show tower selection menu', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      uiManager.showTowerSelectionMenu(position, testResources);
      
      const towerMenu = uiManager.getComponent<TowerSelectionMenu>('towerSelectionMenu');
      expect(towerMenu).toBeDefined();
      expect(towerMenu?.isVisible()).toBe(true);
    });

    it('should hide tower selection menu', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      uiManager.showTowerSelectionMenu(position, testResources);
      expect(uiManager.getComponent('towerSelectionMenu')).toBeDefined();
      
      uiManager.hideTowerSelectionMenu();
      expect(uiManager.getComponent('towerSelectionMenu')).toBeNull();
    });

    it('should adjust menu position to stay on screen', () => {
      // Position near edge of screen
      const position: Vector2D = { x: 750, y: 550 };
      
      uiManager.showTowerSelectionMenu(position, testResources);
      
      const towerMenu = uiManager.getComponent<TowerSelectionMenu>('towerSelectionMenu');
      const bounds = towerMenu?.getBounds();
      
      if (bounds) {
        // Menu should be adjusted to stay within canvas bounds
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(defaultOptions.canvasWidth);
        expect(bounds.y + bounds.height).toBeLessThanOrEqual(defaultOptions.canvasHeight);
      }
    });

    it('should set tower selection callback', () => {
      const callback = vi.fn();
      
      uiManager.onTowerSelect(callback);
      
      // Show menu and simulate selection
      const position: Vector2D = { x: 100, y: 100 };
      uiManager.showTowerSelectionMenu(position, testResources);
      
      const towerMenu = uiManager.getComponent<TowerSelectionMenu>('towerSelectionMenu');
      expect(towerMenu).toBeDefined();
    });

    it('should replace existing tower selection menu', () => {
      const position1: Vector2D = { x: 100, y: 100 };
      const position2: Vector2D = { x: 200, y: 200 };
      
      uiManager.showTowerSelectionMenu(position1, testResources);
      const firstMenu = uiManager.getComponent<TowerSelectionMenu>('towerSelectionMenu');
      
      uiManager.showTowerSelectionMenu(position2, testResources);
      const secondMenu = uiManager.getComponent<TowerSelectionMenu>('towerSelectionMenu');
      
      expect(firstMenu).not.toBe(secondMenu);
      expect(secondMenu).toBeDefined();
    });
  });

  describe('enhanced input handling', () => {
    beforeEach(() => {
      uiManager.initialize(resourceManager);
    });

    it('should prioritize pause menu clicks', () => {
      uiManager.showPauseMenu();
      
      const clickPoint: Vector2D = { x: 400, y: 300 }; // Center of screen
      const handled = uiManager.handleClickEnhanced(clickPoint);
      
      expect(handled).toBe(true);
    });

    it('should handle tower selection menu clicks', () => {
      const position: Vector2D = { x: 100, y: 100 };
      uiManager.showTowerSelectionMenu(position, testResources);
      
      const towerMenu = uiManager.getComponent<TowerSelectionMenu>('towerSelectionMenu');
      const bounds = towerMenu?.getBounds();
      
      if (bounds) {
        const clickPoint: Vector2D = { 
          x: bounds.x + bounds.width / 2, 
          y: bounds.y + bounds.height / 2 
        };
        
        const handled = uiManager.handleClickEnhanced(clickPoint);
        expect(handled).toBe(true);
      }
    });

    it('should handle enhanced hover events', () => {
      uiManager.showPauseMenu();
      
      const hoverPoint: Vector2D = { x: 400, y: 300 };
      const handled = uiManager.handleHoverEnhanced(hoverPoint);
      
      expect(handled).toBe(true);
    });

    it('should fall back to regular input handling', () => {
      const resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      const bounds = resourceDisplay?.getBounds();
      
      if (bounds) {
        const clickPoint: Vector2D = { 
          x: bounds.x + bounds.width / 2, 
          y: bounds.y + bounds.height / 2 
        };
        
        const handled = uiManager.handleClickEnhanced(clickPoint);
        expect(handled).toBe(true);
      }
    });
  });

  describe('modal state management', () => {
    beforeEach(() => {
      uiManager.initialize(resourceManager);
    });

    it('should detect when pause menu is active', () => {
      expect(uiManager.isModalActive()).toBe(false);
      
      uiManager.showPauseMenu();
      expect(uiManager.isModalActive()).toBe(true);
      
      uiManager.hidePauseMenu();
      expect(uiManager.isModalActive()).toBe(false);
    });

    it('should detect when tower selection menu is active', () => {
      expect(uiManager.isModalActive()).toBe(false);
      
      const position: Vector2D = { x: 100, y: 100 };
      uiManager.showTowerSelectionMenu(position, testResources);
      expect(uiManager.isModalActive()).toBe(true);
      
      uiManager.hideTowerSelectionMenu();
      expect(uiManager.isModalActive()).toBe(false);
    });

    it('should detect when any modal is active', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      uiManager.showPauseMenu();
      uiManager.showTowerSelectionMenu(position, testResources);
      
      expect(uiManager.isModalActive()).toBe(true);
    });
  });

  describe('tower interaction management', () => {
    let testTower: Tower;
    let testUpgradePreview: TowerUpgradePreview;

    beforeEach(() => {
      uiManager.initialize(resourceManager);
      testTower = TowerFactory.createTower({ x: 200, y: 200 }, TowerType.ARCHER_TOWER);
      testUpgradePreview = testTower.getUpgradePreview()!;
    });

    it('should show tower interaction UI', () => {
      uiManager.showTowerInteractionUI(testTower, testUpgradePreview, true);
      
      const towerInteractionUI = uiManager.getComponent<TowerInteractionUI>('towerInteractionUI');
      expect(towerInteractionUI).toBeDefined();
      expect(towerInteractionUI?.isVisible()).toBe(true);
      expect(uiManager.isTowerInteractionUIVisible()).toBe(true);
    });

    it('should hide tower interaction UI', () => {
      uiManager.showTowerInteractionUI(testTower, testUpgradePreview, true);
      expect(uiManager.isTowerInteractionUIVisible()).toBe(true);
      
      uiManager.hideTowerInteractionUI();
      expect(uiManager.isTowerInteractionUIVisible()).toBe(false);
      expect(uiManager.getComponent('towerInteractionUI')).toBeNull();
    });

    it('should update tower interaction UI', () => {
      uiManager.showTowerInteractionUI(testTower, testUpgradePreview, false);
      
      const towerInteractionUI = uiManager.getComponent<TowerInteractionUI>('towerInteractionUI');
      let state = towerInteractionUI?.getState();
      expect(state?.canAffordUpgrade).toBe(false);
      
      uiManager.updateTowerInteractionUI(testTower, testUpgradePreview, true);
      state = towerInteractionUI?.getState();
      expect(state?.canAffordUpgrade).toBe(true);
    });

    it('should get selected tower', () => {
      expect(uiManager.getSelectedTower()).toBeNull();
      
      uiManager.showTowerInteractionUI(testTower, testUpgradePreview, true);
      expect(uiManager.getSelectedTower()).toBe(testTower);
      
      uiManager.hideTowerInteractionUI();
      expect(uiManager.getSelectedTower()).toBeNull();
    });

    it('should render tower range indicator', () => {
      uiManager.showTowerInteractionUI(testTower, testUpgradePreview, true);
      
      expect(() => uiManager.renderTowerRangeIndicator(mockRenderer)).not.toThrow();
      expect(mockRenderer.save).toHaveBeenCalled();
      expect(mockRenderer.restore).toHaveBeenCalled();
    });

    it('should not render range indicator when UI is not visible', () => {
      expect(() => uiManager.renderTowerRangeIndicator(mockRenderer)).not.toThrow();
      // Should not call save/restore when nothing to render
    });

    it('should set tower upgrade callback', () => {
      const callback = vi.fn();
      uiManager.onTowerUpgradeCallback(callback);
      
      uiManager.showTowerInteractionUI(testTower, testUpgradePreview, true);
      
      // Simulate upgrade button click through the UI component
      const towerInteractionUI = uiManager.getComponent<TowerInteractionUI>('towerInteractionUI');
      const upgradeButtonBounds = (towerInteractionUI as any).getUpgradeButtonBounds();
      const clickPoint = {
        x: upgradeButtonBounds.x + upgradeButtonBounds.width / 2,
        y: upgradeButtonBounds.y + upgradeButtonBounds.height / 2
      };
      
      uiManager.handleClickEnhanced(clickPoint);
      expect(callback).toHaveBeenCalledWith(testTower.id);
    });

    it('should set tower sell callback', () => {
      const callback = vi.fn();
      uiManager.onTowerSellCallback(callback);
      
      uiManager.showTowerInteractionUI(testTower, testUpgradePreview, true);
      
      // Simulate sell button click through the UI component
      const towerInteractionUI = uiManager.getComponent<TowerInteractionUI>('towerInteractionUI');
      const sellButtonBounds = (towerInteractionUI as any).getSellButtonBounds();
      const clickPoint = {
        x: sellButtonBounds.x + sellButtonBounds.width / 2,
        y: sellButtonBounds.y + sellButtonBounds.height / 2
      };
      
      uiManager.handleClickEnhanced(clickPoint);
      expect(callback).toHaveBeenCalledWith(testTower.id);
      
      // UI should be hidden after sell
      expect(uiManager.isTowerInteractionUIVisible()).toBe(false);
    });

    it('should replace existing tower interaction UI', () => {
      const tower1 = TowerFactory.createTower({ x: 100, y: 100 }, TowerType.ARCHER_TOWER);
      const tower2 = TowerFactory.createTower({ x: 300, y: 300 }, TowerType.CANNON_TOWER);
      
      uiManager.showTowerInteractionUI(tower1, tower1.getUpgradePreview(), true);
      expect(uiManager.getSelectedTower()).toBe(tower1);
      
      uiManager.showTowerInteractionUI(tower2, tower2.getUpgradePreview(), true);
      expect(uiManager.getSelectedTower()).toBe(tower2);
    });

    it('should handle tower interaction UI in enhanced click handling', () => {
      uiManager.showTowerInteractionUI(testTower, testUpgradePreview, true);
      
      const towerInteractionUI = uiManager.getComponent<TowerInteractionUI>('towerInteractionUI');
      const bounds = towerInteractionUI?.getBounds();
      
      if (bounds) {
        const clickPoint: Vector2D = { 
          x: bounds.x + bounds.width / 2, 
          y: bounds.y + bounds.height / 2 
        };
        
        const handled = uiManager.handleClickEnhanced(clickPoint);
        expect(handled).toBe(true);
      }
    });

    it('should handle tower interaction UI in enhanced hover handling', () => {
      uiManager.showTowerInteractionUI(testTower, testUpgradePreview, true);
      
      const towerInteractionUI = uiManager.getComponent<TowerInteractionUI>('towerInteractionUI');
      const bounds = towerInteractionUI?.getBounds();
      
      if (bounds) {
        const hoverPoint: Vector2D = { 
          x: bounds.x + bounds.width / 2, 
          y: bounds.y + bounds.height / 2 
        };
        
        const handled = uiManager.handleHoverEnhanced(hoverPoint);
        expect(handled).toBe(true);
      }
    });

    it('should include tower interaction UI in modal state', () => {
      expect(uiManager.isModalActive()).toBe(false);
      
      uiManager.showTowerInteractionUI(testTower, testUpgradePreview, true);
      expect(uiManager.isModalActive()).toBe(true);
      
      uiManager.hideTowerInteractionUI();
      expect(uiManager.isModalActive()).toBe(false);
    });

    it('should handle tower interaction UI without callbacks set', () => {
      uiManager.showTowerInteractionUI(testTower, testUpgradePreview, true);
      
      const towerInteractionUI = uiManager.getComponent<TowerInteractionUI>('towerInteractionUI');
      const upgradeButtonBounds = (towerInteractionUI as any).getUpgradeButtonBounds();
      const clickPoint = {
        x: upgradeButtonBounds.x + upgradeButtonBounds.width / 2,
        y: upgradeButtonBounds.y + upgradeButtonBounds.height / 2
      };
      
      expect(() => uiManager.handleClickEnhanced(clickPoint)).not.toThrow();
    });
  });

  describe('integration scenarios', () => {
    beforeEach(() => {
      uiManager.initialize(resourceManager);
    });

    it('should handle complete resource update cycle', () => {
      // Initial state
      let resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      let state = resourceDisplay?.getResourceState();
      expect(state?.resources).toEqual(testResources);
      expect(state?.highlightInsufficient).toBe(false);
      
      // Show insufficient resources
      const cost: ResourceCost = { gold: 200 };
      uiManager.showInsufficientResources(cost, testResources);
      
      state = resourceDisplay?.getResourceState();
      expect(state?.highlightInsufficient).toBe(true);
      
      // Update resources (player gains more gold)
      const newResources: Resources = { gold: 250, wood: 75, stone: 25 };
      uiManager.updateResourceDisplay(newResources);
      
      state = resourceDisplay?.getResourceState();
      expect(state?.resources).toEqual(newResources);
      expect(state?.highlightInsufficient).toBe(true); // Still highlighted until cleared
      
      // Clear insufficient feedback
      uiManager.clearInsufficientResourcesFeedback();
      
      state = resourceDisplay?.getResourceState();
      expect(state?.highlightInsufficient).toBe(false);
    });

    it('should handle rapid resource updates without errors', () => {
      const resources1: Resources = { gold: 100, wood: 50, stone: 25 };
      const resources2: Resources = { gold: 200, wood: 100, stone: 50 };
      const resources3: Resources = { gold: 0, wood: 0, stone: 0 };
      
      expect(() => {
        uiManager.updateResourceDisplay(resources1);
        uiManager.updateResourceDisplay(resources2);
        uiManager.updateResourceDisplay(resources3);
      }).not.toThrow();
      
      const resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      const state = resourceDisplay?.getResourceState();
      expect(state?.resources).toEqual(resources3);
    });

    it('should maintain UI state during render cycles', () => {
      const cost: ResourceCost = { gold: 200 };
      uiManager.showInsufficientResources(cost, testResources);
      
      // Render multiple times
      uiManager.render(mockRenderer);
      uiManager.render(mockRenderer);
      uiManager.render(mockRenderer);
      
      // State should remain consistent
      const resourceDisplay = uiManager.getComponent<ResourceDisplay>('resourceDisplay');
      const state = resourceDisplay?.getResourceState();
      expect(state?.highlightInsufficient).toBe(true);
    });
  });
});