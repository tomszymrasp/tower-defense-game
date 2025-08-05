import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TowerInteractionUI, TowerInteractionUIOptions } from '../ui/TowerInteractionUI';
import { Tower, TowerType, TowerFactory, TowerUpgradePreview } from '../entities/Tower';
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

describe('TowerInteractionUI', () => {
  let towerInteractionUI: TowerInteractionUI;
  let mockRenderer: Renderer;
  let testTower: Tower;
  let testUpgradePreview: TowerUpgradePreview;

  const defaultOptions: TowerInteractionUIOptions = {
    position: { x: 100, y: 100 },
    width: 280,
    height: 320,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    borderColor: '#8B4513',
    borderWidth: 2,
    padding: 10,
    fontSize: 14,
    textColor: '#ffffff',
    headerColor: '#FFD700'
  };

  beforeEach(() => {
    towerInteractionUI = new TowerInteractionUI(defaultOptions);
    mockRenderer = createMockRenderer();
    testTower = TowerFactory.createTower({ x: 200, y: 200 }, TowerType.ARCHER_TOWER);
    testUpgradePreview = testTower.getUpgradePreview()!;
  });

  describe('constructor', () => {
    it('should initialize with provided options', () => {
      expect(towerInteractionUI).toBeDefined();
      expect(towerInteractionUI.isVisible()).toBe(true);
    });

    it('should initialize with default state', () => {
      const state = towerInteractionUI.getState();
      expect(state.selectedTower).toBeNull();
      expect(state.upgradePreview).toBeNull();
      expect(state.canAffordUpgrade).toBe(false);
      expect(state.hoveredButton).toBeNull();
      expect(state.showRangeIndicator).toBe(false);
    });
  });

  describe('tower selection', () => {
    it('should set selected tower and show UI', () => {
      towerInteractionUI.setSelectedTower(testTower, testUpgradePreview, true);
      
      const state = towerInteractionUI.getState();
      expect(state.selectedTower).toBe(testTower);
      expect(state.upgradePreview).toBe(testUpgradePreview);
      expect(state.canAffordUpgrade).toBe(true);
      expect(state.showRangeIndicator).toBe(true);
      expect(towerInteractionUI.isVisible()).toBe(true);
    });

    it('should hide UI when tower is set to null', () => {
      towerInteractionUI.setSelectedTower(testTower, testUpgradePreview, true);
      expect(towerInteractionUI.isVisible()).toBe(true);
      
      towerInteractionUI.setSelectedTower(null);
      expect(towerInteractionUI.isVisible()).toBe(false);
      
      const state = towerInteractionUI.getState();
      expect(state.selectedTower).toBeNull();
      expect(state.upgradePreview).toBeNull();
      expect(state.canAffordUpgrade).toBe(false);
      expect(state.showRangeIndicator).toBe(false);
    });

    it('should handle tower without upgrade preview', () => {
      // Create a max level tower
      const maxLevelTower = TowerFactory.createTower({ x: 300, y: 300 }, TowerType.ARCHER_TOWER, 3);
      
      towerInteractionUI.setSelectedTower(maxLevelTower, null, false);
      
      const state = towerInteractionUI.getState();
      expect(state.selectedTower).toBe(maxLevelTower);
      expect(state.upgradePreview).toBeNull();
      expect(state.canAffordUpgrade).toBe(false);
    });
  });

  describe('hover handling', () => {
    beforeEach(() => {
      towerInteractionUI.setSelectedTower(testTower, testUpgradePreview, true);
    });

    it('should return false when UI is not visible', () => {
      towerInteractionUI.setVisible(false);
      const result = towerInteractionUI.handleHover({ x: 150, y: 150 });
      expect(result).toBe(false);
    });

    it('should return false when no tower is selected', () => {
      towerInteractionUI.setSelectedTower(null);
      const result = towerInteractionUI.handleHover({ x: 150, y: 150 });
      expect(result).toBe(false);
    });

    it('should detect hover over upgrade button', () => {
      // Get actual button bounds and hover over it
      const upgradeButtonBounds = (towerInteractionUI as any).getUpgradeButtonBounds();
      expect(upgradeButtonBounds).not.toBeNull();
      
      const hoverPoint = {
        x: upgradeButtonBounds.x + upgradeButtonBounds.width / 2,
        y: upgradeButtonBounds.y + upgradeButtonBounds.height / 2
      };
      
      const result = towerInteractionUI.handleHover(hoverPoint);
      expect(result).toBe(true);
      
      const state = towerInteractionUI.getState();
      expect(state.hoveredButton).toBe('upgrade');
    });

    it('should detect hover over sell button', () => {
      // Get actual button bounds and hover over it
      const sellButtonBounds = (towerInteractionUI as any).getSellButtonBounds();
      expect(sellButtonBounds).not.toBeNull();
      
      const hoverPoint = {
        x: sellButtonBounds.x + sellButtonBounds.width / 2,
        y: sellButtonBounds.y + sellButtonBounds.height / 2
      };
      
      const result = towerInteractionUI.handleHover(hoverPoint);
      expect(result).toBe(true);
      
      const state = towerInteractionUI.getState();
      expect(state.hoveredButton).toBe('sell');
    });

    it('should detect hover over close button', () => {
      // Hover over close button area (top right)
      const result = towerInteractionUI.handleHover({ x: 370, y: 110 });
      expect(result).toBe(true);
      
      const state = towerInteractionUI.getState();
      expect(state.hoveredButton).toBe('close');
    });

    it('should return true for hover within UI bounds', () => {
      const result = towerInteractionUI.handleHover({ x: 200, y: 200 });
      expect(result).toBe(true);
    });

    it('should return false for hover outside UI bounds', () => {
      const result = towerInteractionUI.handleHover({ x: 50, y: 50 });
      expect(result).toBe(false);
    });

    it('should clear hovered button when hovering outside buttons', () => {
      // First hover over a button using actual bounds
      const upgradeButtonBounds = (towerInteractionUI as any).getUpgradeButtonBounds();
      const hoverPoint = {
        x: upgradeButtonBounds.x + upgradeButtonBounds.width / 2,
        y: upgradeButtonBounds.y + upgradeButtonBounds.height / 2
      };
      
      towerInteractionUI.handleHover(hoverPoint);
      expect(towerInteractionUI.getState().hoveredButton).toBe('upgrade');
      
      // Then hover over empty area within UI
      towerInteractionUI.handleHover({ x: 200, y: 200 });
      expect(towerInteractionUI.getState().hoveredButton).toBeNull();
    });
  });

  describe('click handling', () => {
    let upgradeCallback: ReturnType<typeof vi.fn>;
    let sellCallback: ReturnType<typeof vi.fn>;
    let closeCallback: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      upgradeCallback = vi.fn();
      sellCallback = vi.fn();
      closeCallback = vi.fn();
      
      towerInteractionUI.onUpgrade(upgradeCallback);
      towerInteractionUI.onSell(sellCallback);
      towerInteractionUI.onClose(closeCallback);
      
      towerInteractionUI.setSelectedTower(testTower, testUpgradePreview, true);
    });

    it('should return false when UI is not visible', () => {
      towerInteractionUI.setVisible(false);
      const result = towerInteractionUI.handleClick({ x: 150, y: 150 });
      expect(result).toBe(false);
    });

    it('should return false when no tower is selected', () => {
      towerInteractionUI.setSelectedTower(null);
      const result = towerInteractionUI.handleClick({ x: 150, y: 150 });
      expect(result).toBe(false);
    });

    it('should handle upgrade button click when affordable', () => {
      const upgradeButtonBounds = (towerInteractionUI as any).getUpgradeButtonBounds();
      const clickPoint = {
        x: upgradeButtonBounds.x + upgradeButtonBounds.width / 2,
        y: upgradeButtonBounds.y + upgradeButtonBounds.height / 2
      };
      
      const result = towerInteractionUI.handleClick(clickPoint);
      expect(result).toBe(true);
      expect(upgradeCallback).toHaveBeenCalledWith(testTower.id);
    });

    it('should handle upgrade button click when not affordable', () => {
      towerInteractionUI.setSelectedTower(testTower, testUpgradePreview, false);
      
      const result = towerInteractionUI.handleClick({ x: 150, y: 350 });
      expect(result).toBe(true);
      expect(upgradeCallback).not.toHaveBeenCalled();
    });

    it('should handle upgrade button click when no upgrade preview', () => {
      towerInteractionUI.setSelectedTower(testTower, null, false);
      
      const result = towerInteractionUI.handleClick({ x: 150, y: 350 });
      expect(result).toBe(true);
      expect(upgradeCallback).not.toHaveBeenCalled();
    });

    it('should handle sell button click', () => {
      const sellButtonBounds = (towerInteractionUI as any).getSellButtonBounds();
      const clickPoint = {
        x: sellButtonBounds.x + sellButtonBounds.width / 2,
        y: sellButtonBounds.y + sellButtonBounds.height / 2
      };
      
      const result = towerInteractionUI.handleClick(clickPoint);
      expect(result).toBe(true);
      expect(sellCallback).toHaveBeenCalledWith(testTower.id);
    });

    it('should handle close button click', () => {
      const result = towerInteractionUI.handleClick({ x: 370, y: 110 });
      expect(result).toBe(true);
      expect(closeCallback).toHaveBeenCalled();
    });

    it('should consume clicks within UI bounds', () => {
      const result = towerInteractionUI.handleClick({ x: 200, y: 200 });
      expect(result).toBe(true);
      expect(upgradeCallback).not.toHaveBeenCalled();
      expect(sellCallback).not.toHaveBeenCalled();
      expect(closeCallback).not.toHaveBeenCalled();
    });

    it('should return false for clicks outside UI bounds', () => {
      const result = towerInteractionUI.handleClick({ x: 50, y: 50 });
      expect(result).toBe(false);
    });
  });

  describe('rendering', () => {
    beforeEach(() => {
      towerInteractionUI.setSelectedTower(testTower, testUpgradePreview, true);
    });

    it('should render when visible and tower is selected', () => {
      towerInteractionUI.render(mockRenderer);
      
      // Should render background and border
      expect(mockRenderer.drawRect).toHaveBeenCalled();
      
      // Should render text content
      expect(mockRenderer.drawText).toHaveBeenCalled();
    });

    it('should not render when not visible', () => {
      towerInteractionUI.setVisible(false);
      towerInteractionUI.render(mockRenderer);
      
      expect(mockRenderer.drawRect).not.toHaveBeenCalled();
      expect(mockRenderer.drawText).not.toHaveBeenCalled();
    });

    it('should not render content when no tower is selected', () => {
      towerInteractionUI.setSelectedTower(null);
      towerInteractionUI.render(mockRenderer);
      
      // When no tower is selected, the component is hidden, so nothing should be rendered
      expect(mockRenderer.drawRect).not.toHaveBeenCalled();
      expect(mockRenderer.drawText).not.toHaveBeenCalled();
    });

    it('should render tower header information', () => {
      towerInteractionUI.render(mockRenderer);
      
      // Should render tower name and level
      const textCalls = (mockRenderer.drawText as any).mock.calls;
      const headerCalls = textCalls.filter((call: any) => 
        call[0].includes('ARCHER') || call[0].includes('Level')
      );
      
      expect(headerCalls.length).toBeGreaterThan(0);
    });

    it('should render tower stats', () => {
      towerInteractionUI.render(mockRenderer);
      
      const textCalls = (mockRenderer.drawText as any).mock.calls;
      const statCalls = textCalls.filter((call: any) => 
        call[0].includes('Damage') || call[0].includes('Range') || call[0].includes('Attack Speed')
      );
      
      expect(statCalls.length).toBeGreaterThan(0);
    });

    it('should render upgrade section when upgrade preview is available', () => {
      towerInteractionUI.render(mockRenderer);
      
      const textCalls = (mockRenderer.drawText as any).mock.calls;
      const upgradeCalls = textCalls.filter((call: any) => 
        call[0].includes('Upgrade') || call[0].includes('Cost')
      );
      
      expect(upgradeCalls.length).toBeGreaterThan(0);
    });

    it('should not render upgrade section when no upgrade preview', () => {
      const maxLevelTower = TowerFactory.createTower({ x: 300, y: 300 }, TowerType.ARCHER_TOWER, 3);
      towerInteractionUI.setSelectedTower(maxLevelTower, null, false);
      
      towerInteractionUI.render(mockRenderer);
      
      const textCalls = (mockRenderer.drawText as any).mock.calls;
      const upgradeCalls = textCalls.filter((call: any) => 
        call[0].includes('Upgrade to Level')
      );
      
      expect(upgradeCalls.length).toBe(0);
    });

    it('should render action buttons', () => {
      towerInteractionUI.render(mockRenderer);
      
      const textCalls = (mockRenderer.drawText as any).mock.calls;
      const buttonCalls = textCalls.filter((call: any) => 
        call[0].includes('UPGRADE') || call[0].includes('SELL') || call[0] === '×'
      );
      
      expect(buttonCalls.length).toBeGreaterThan(0);
    });
  });

  describe('range indicator rendering', () => {
    beforeEach(() => {
      towerInteractionUI.setSelectedTower(testTower, testUpgradePreview, true);
    });

    it('should render range indicator when tower is selected', () => {
      towerInteractionUI.renderRangeIndicator(mockRenderer);
      
      expect(mockRenderer.drawCircle).toHaveBeenCalledWith(
        testTower.position,
        testTower.range,
        expect.objectContaining({
          strokeColor: expect.any(String),
          fillColor: expect.any(String)
        })
      );
    });

    it('should not render range indicator when no tower is selected', () => {
      towerInteractionUI.setSelectedTower(null);
      towerInteractionUI.renderRangeIndicator(mockRenderer);
      
      expect(mockRenderer.drawCircle).not.toHaveBeenCalled();
    });

    it('should not render range indicator when showRangeIndicator is false', () => {
      towerInteractionUI.setRangeIndicatorVisible(false);
      
      towerInteractionUI.renderRangeIndicator(mockRenderer);
      
      expect(mockRenderer.drawCircle).not.toHaveBeenCalled();
    });
  });

  describe('callback management', () => {
    it('should set upgrade callback', () => {
      const callback = vi.fn();
      towerInteractionUI.onUpgrade(callback);
      
      towerInteractionUI.setSelectedTower(testTower, testUpgradePreview, true);
      
      const upgradeButtonBounds = (towerInteractionUI as any).getUpgradeButtonBounds();
      const clickPoint = {
        x: upgradeButtonBounds.x + upgradeButtonBounds.width / 2,
        y: upgradeButtonBounds.y + upgradeButtonBounds.height / 2
      };
      
      towerInteractionUI.handleClick(clickPoint);
      
      expect(callback).toHaveBeenCalledWith(testTower.id);
    });

    it('should set sell callback', () => {
      const callback = vi.fn();
      towerInteractionUI.onSell(callback);
      
      towerInteractionUI.setSelectedTower(testTower, testUpgradePreview, true);
      
      const sellButtonBounds = (towerInteractionUI as any).getSellButtonBounds();
      const clickPoint = {
        x: sellButtonBounds.x + sellButtonBounds.width / 2,
        y: sellButtonBounds.y + sellButtonBounds.height / 2
      };
      
      towerInteractionUI.handleClick(clickPoint);
      
      expect(callback).toHaveBeenCalledWith(testTower.id);
    });

    it('should set close callback', () => {
      const callback = vi.fn();
      towerInteractionUI.onClose(callback);
      
      towerInteractionUI.setSelectedTower(testTower, testUpgradePreview, true);
      towerInteractionUI.handleClick({ x: 370, y: 110 });
      
      expect(callback).toHaveBeenCalled();
    });
  });

  describe('dimension calculation', () => {
    it('should calculate dimensions with upgrade preview', () => {
      const dimensions = TowerInteractionUI.calculateRequiredDimensions(true);
      
      expect(dimensions.width).toBe(280);
      expect(dimensions.height).toBe(320); // 200 base + 120 upgrade
    });

    it('should calculate dimensions without upgrade preview', () => {
      const dimensions = TowerInteractionUI.calculateRequiredDimensions(false);
      
      expect(dimensions.width).toBe(280);
      expect(dimensions.height).toBe(200); // 200 base + 0 upgrade
    });
  });

  describe('edge cases', () => {
    it('should handle rapid tower selection changes', () => {
      const tower1 = TowerFactory.createTower({ x: 100, y: 100 }, TowerType.ARCHER_TOWER);
      const tower2 = TowerFactory.createTower({ x: 200, y: 200 }, TowerType.CANNON_TOWER);
      
      towerInteractionUI.setSelectedTower(tower1, tower1.getUpgradePreview(), true);
      expect(towerInteractionUI.getState().selectedTower).toBe(tower1);
      
      towerInteractionUI.setSelectedTower(tower2, tower2.getUpgradePreview(), false);
      expect(towerInteractionUI.getState().selectedTower).toBe(tower2);
      
      towerInteractionUI.setSelectedTower(null);
      expect(towerInteractionUI.getState().selectedTower).toBeNull();
    });

    it('should handle clicks without callbacks set', () => {
      towerInteractionUI.setSelectedTower(testTower, testUpgradePreview, true);
      
      expect(() => {
        towerInteractionUI.handleClick({ x: 150, y: 350 }); // upgrade button
        towerInteractionUI.handleClick({ x: 250, y: 350 }); // sell button
        towerInteractionUI.handleClick({ x: 370, y: 110 }); // close button
      }).not.toThrow();
    });

    it('should handle rendering with different tower types', () => {
      const cannonTower = TowerFactory.createTower({ x: 300, y: 300 }, TowerType.CANNON_TOWER);
      const magicTower = TowerFactory.createTower({ x: 400, y: 400 }, TowerType.MAGIC_TOWER);
      
      towerInteractionUI.setSelectedTower(cannonTower, cannonTower.getUpgradePreview(), true);
      expect(() => towerInteractionUI.render(mockRenderer)).not.toThrow();
      
      towerInteractionUI.setSelectedTower(magicTower, magicTower.getUpgradePreview(), true);
      expect(() => towerInteractionUI.render(mockRenderer)).not.toThrow();
    });

    it('should maintain state consistency during updates', () => {
      towerInteractionUI.setSelectedTower(testTower, testUpgradePreview, true);
      
      const initialState = towerInteractionUI.getState();
      expect(initialState.selectedTower).toBe(testTower);
      expect(initialState.upgradePreview).toBe(testUpgradePreview);
      expect(initialState.canAffordUpgrade).toBe(true);
      
      // Update with different affordability
      towerInteractionUI.setSelectedTower(testTower, testUpgradePreview, false);
      
      const updatedState = towerInteractionUI.getState();
      expect(updatedState.selectedTower).toBe(testTower);
      expect(updatedState.upgradePreview).toBe(testUpgradePreview);
      expect(updatedState.canAffordUpgrade).toBe(false);
    });
  });
});