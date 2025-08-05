import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ResourceDisplay, ResourceDisplayOptions } from '../ui/ResourceDisplay';
import { Resources, ResourceCost } from '../resources/Resources';
import { Renderer } from '../rendering/Renderer';

// Mock renderer
const createMockRenderer = () => ({
  drawRect: vi.fn(),
  drawText: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  setViewport: vi.fn(),
  getViewport: vi.fn(() => ({ x: 0, y: 0, width: 800, height: 600, scale: 1 }))
}) as unknown as Renderer;

describe('ResourceDisplay', () => {
  let resourceDisplay: ResourceDisplay;
  let mockRenderer: Renderer;
  const defaultOptions: ResourceDisplayOptions = {
    position: { x: 10, y: 10 },
    width: 200,
    height: 40,
    fontSize: 16,
    textColor: '#ffffff',
    spacing: 10,
    showIcons: true,
    padding: 5
  };

  const testResources: Resources = {
    gold: 150,
    wood: 75,
    stone: 25
  };

  beforeEach(() => {
    resourceDisplay = new ResourceDisplay(defaultOptions);
    mockRenderer = createMockRenderer();
  });

  describe('constructor', () => {
    it('should initialize with default values', () => {
      const display = new ResourceDisplay({
        position: { x: 0, y: 0 },
        width: 100,
        height: 30
      });

      expect(display.isVisible()).toBe(true);
      expect(display.getPosition()).toEqual({ x: 0, y: 0 });
    });

    it('should initialize with custom options', () => {
      expect(resourceDisplay.getPosition()).toEqual({ x: 10, y: 10 });
      expect(resourceDisplay.getBounds().width).toBe(200);
      expect(resourceDisplay.getBounds().height).toBe(40);
    });
  });

  describe('updateResources', () => {
    it('should update displayed resources', () => {
      resourceDisplay.updateResources(testResources);
      const state = resourceDisplay.getResourceState();

      expect(state.resources).toEqual(testResources);
    });

    it('should not affect original resources object', () => {
      const testResourcesCopy = { ...testResources };
      const originalResources = { ...testResources };
      resourceDisplay.updateResources(testResourcesCopy);
      
      testResourcesCopy.gold = 999;
      const state = resourceDisplay.getResourceState();
      
      expect(state.resources).toEqual(originalResources);
    });
  });

  describe('highlightInsufficientResources', () => {
    beforeEach(() => {
      resourceDisplay.updateResources(testResources);
    });

    it('should highlight insufficient resources', () => {
      const cost: ResourceCost = { gold: 200, wood: 100, stone: 50 };
      resourceDisplay.highlightInsufficientResources(cost, testResources);
      
      const state = resourceDisplay.getResourceState();
      
      expect(state.highlightInsufficient).toBe(true);
      expect(state.insufficientResources).toEqual({
        gold: 50, // 200 - 150
        wood: 25, // 100 - 75
        stone: 25 // 50 - 25
      });
    });

    it('should not highlight when resources are sufficient', () => {
      const cost: ResourceCost = { gold: 100, wood: 50, stone: 20 };
      resourceDisplay.highlightInsufficientResources(cost, testResources);
      
      const state = resourceDisplay.getResourceState();
      
      expect(state.highlightInsufficient).toBe(false);
      expect(state.insufficientResources).toBeUndefined();
    });

    it('should highlight only insufficient resource types', () => {
      const cost: ResourceCost = { gold: 100, wood: 100, stone: 20 };
      resourceDisplay.highlightInsufficientResources(cost, testResources);
      
      const state = resourceDisplay.getResourceState();
      
      expect(state.highlightInsufficient).toBe(true);
      expect(state.insufficientResources).toEqual({
        wood: 25 // Only wood is insufficient
      });
    });

    it('should handle partial resource costs', () => {
      const cost: ResourceCost = { gold: 200 }; // Only gold specified
      resourceDisplay.highlightInsufficientResources(cost, testResources);
      
      const state = resourceDisplay.getResourceState();
      
      expect(state.highlightInsufficient).toBe(true);
      expect(state.insufficientResources).toEqual({
        gold: 50
      });
    });

    it('should handle empty cost', () => {
      const cost: ResourceCost = {};
      resourceDisplay.highlightInsufficientResources(cost, testResources);
      
      const state = resourceDisplay.getResourceState();
      
      expect(state.highlightInsufficient).toBe(false);
      expect(state.insufficientResources).toBeUndefined();
    });
  });

  describe('clearInsufficientHighlight', () => {
    it('should clear insufficient resource highlighting', () => {
      // First set up highlighting
      const cost: ResourceCost = { gold: 200 };
      resourceDisplay.highlightInsufficientResources(cost, testResources);
      
      // Then clear it
      resourceDisplay.clearInsufficientHighlight();
      
      const state = resourceDisplay.getResourceState();
      
      expect(state.highlightInsufficient).toBe(false);
      expect(state.insufficientResources).toBeUndefined();
    });
  });

  describe('renderContent', () => {
    beforeEach(() => {
      resourceDisplay.updateResources(testResources);
    });

    it('should render all resource types', () => {
      resourceDisplay.render(mockRenderer);

      // Should render icons and text for each resource type
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '🪙',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#ffffff' })
      );
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '🪵',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#ffffff' })
      );
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '🪨',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#ffffff' })
      );

      // Should render resource amounts
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '150',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#ffffff' })
      );
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '75',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#ffffff' })
      );
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '25',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#ffffff' })
      );
    });

    it('should render insufficient resources in red', () => {
      const cost: ResourceCost = { gold: 200 };
      resourceDisplay.highlightInsufficientResources(cost, testResources);
      
      resourceDisplay.render(mockRenderer);

      // Gold should be rendered in red
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '🪙',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#ff4444' })
      );
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '150',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#ff4444' })
      );

      // Should show insufficient amount
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '(-50)',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#ff4444' })
      );

      // Other resources should still be normal color
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '🪵',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#ffffff' })
      );
    });

    it('should not render when invisible', () => {
      resourceDisplay.setVisible(false);
      resourceDisplay.render(mockRenderer);

      expect(mockRenderer.drawText).not.toHaveBeenCalled();
    });

    it('should render without icons when showIcons is false', () => {
      const displayNoIcons = new ResourceDisplay({
        ...defaultOptions,
        showIcons: false
      });
      displayNoIcons.updateResources(testResources);
      
      displayNoIcons.render(mockRenderer);

      // Should not render icons
      expect(mockRenderer.drawText).not.toHaveBeenCalledWith(
        '🪙',
        expect.any(Object),
        expect.any(Object)
      );

      // Should still render amounts
      expect(mockRenderer.drawText).toHaveBeenCalledWith(
        '150',
        expect.any(Object),
        expect.objectContaining({ fillColor: '#ffffff' })
      );
    });
  });

  describe('calculateRequiredWidth', () => {
    it('should calculate width for given resources', () => {
      const width = ResourceDisplay.calculateRequiredWidth(testResources);
      
      expect(width).toBeGreaterThan(0);
      expect(typeof width).toBe('number');
    });

    it('should calculate different widths for different resource amounts', () => {
      const smallResources: Resources = { gold: 1, wood: 1, stone: 1 };
      const largeResources: Resources = { gold: 9999, wood: 9999, stone: 9999 };
      
      const smallWidth = ResourceDisplay.calculateRequiredWidth(smallResources);
      const largeWidth = ResourceDisplay.calculateRequiredWidth(largeResources);
      
      expect(largeWidth).toBeGreaterThan(smallWidth);
    });

    it('should account for options in width calculation', () => {
      const defaultWidth = ResourceDisplay.calculateRequiredWidth(testResources);
      const largerFontWidth = ResourceDisplay.calculateRequiredWidth(testResources, {
        fontSize: 24
      });
      const noIconsWidth = ResourceDisplay.calculateRequiredWidth(testResources, {
        showIcons: false
      });
      
      expect(largerFontWidth).toBeGreaterThan(defaultWidth);
      expect(noIconsWidth).toBeLessThan(defaultWidth);
    });
  });

  describe('getResourceState', () => {
    it('should return current resource state', () => {
      resourceDisplay.updateResources(testResources);
      const state = resourceDisplay.getResourceState();

      expect(state.resources).toEqual(testResources);
      expect(state.highlightInsufficient).toBe(false);
      expect(state.insufficientResources).toBeUndefined();
    });

    it('should return state with insufficient resources when highlighted', () => {
      resourceDisplay.updateResources(testResources);
      const cost: ResourceCost = { gold: 200 };
      resourceDisplay.highlightInsufficientResources(cost, testResources);
      
      const state = resourceDisplay.getResourceState();

      expect(state.highlightInsufficient).toBe(true);
      expect(state.insufficientResources).toEqual({ gold: 50 });
    });
  });

  describe('integration scenarios', () => {
    it('should handle rapid resource updates', () => {
      const resources1: Resources = { gold: 100, wood: 50, stone: 25 };
      const resources2: Resources = { gold: 200, wood: 100, stone: 50 };
      const resources3: Resources = { gold: 0, wood: 0, stone: 0 };

      resourceDisplay.updateResources(resources1);
      expect(resourceDisplay.getResourceState().resources).toEqual(resources1);

      resourceDisplay.updateResources(resources2);
      expect(resourceDisplay.getResourceState().resources).toEqual(resources2);

      resourceDisplay.updateResources(resources3);
      expect(resourceDisplay.getResourceState().resources).toEqual(resources3);
    });

    it('should handle highlighting and clearing in sequence', () => {
      resourceDisplay.updateResources(testResources);
      
      // Highlight insufficient
      const cost: ResourceCost = { gold: 200 };
      resourceDisplay.highlightInsufficientResources(cost, testResources);
      expect(resourceDisplay.getResourceState().highlightInsufficient).toBe(true);
      
      // Clear highlighting
      resourceDisplay.clearInsufficientHighlight();
      expect(resourceDisplay.getResourceState().highlightInsufficient).toBe(false);
      
      // Highlight again
      resourceDisplay.highlightInsufficientResources(cost, testResources);
      expect(resourceDisplay.getResourceState().highlightInsufficient).toBe(true);
    });

    it('should maintain state consistency during rendering', () => {
      resourceDisplay.updateResources(testResources);
      const cost: ResourceCost = { gold: 200, wood: 100 };
      resourceDisplay.highlightInsufficientResources(cost, testResources);
      
      // Render multiple times
      resourceDisplay.render(mockRenderer);
      resourceDisplay.render(mockRenderer);
      resourceDisplay.render(mockRenderer);
      
      // State should remain consistent
      const state = resourceDisplay.getResourceState();
      expect(state.highlightInsufficient).toBe(true);
      expect(state.insufficientResources).toEqual({
        gold: 50,
        wood: 25
      });
    });
  });
});