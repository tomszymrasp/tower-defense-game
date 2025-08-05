import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UIComponent, UIComponentOptions } from '../ui/UIComponent';
import { Renderer } from '../rendering/Renderer';
import { Vector2D } from '../utils/Vector2D';

// Mock concrete implementation for testing
class TestUIComponent extends UIComponent {
  public renderContentCalled = false;
  public lastRenderer: Renderer | null = null;

  protected renderContent(renderer: Renderer): void {
    this.renderContentCalled = true;
    this.lastRenderer = renderer;
  }

  // Expose protected methods for testing
  public getContentAreaPublic() {
    return this.getContentArea();
  }
}

// Mock renderer
const createMockRenderer = () => ({
  drawRect: vi.fn(),
  drawText: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  setViewport: vi.fn(),
  getViewport: vi.fn(() => ({ x: 0, y: 0, width: 800, height: 600, scale: 1 }))
}) as unknown as Renderer;

describe('UIComponent', () => {
  let component: TestUIComponent;
  let mockRenderer: Renderer;
  const defaultOptions: UIComponentOptions = {
    position: { x: 10, y: 20 },
    width: 100,
    height: 50,
    visible: true,
    backgroundColor: '#333333',
    borderColor: '#666666',
    borderWidth: 2,
    padding: 5
  };

  beforeEach(() => {
    component = new TestUIComponent(defaultOptions);
    mockRenderer = createMockRenderer();
  });

  describe('constructor', () => {
    it('should initialize with provided options', () => {
      expect(component.getPosition()).toEqual({ x: 10, y: 20 });
      expect(component.getBounds()).toEqual({
        x: 10,
        y: 20,
        width: 100,
        height: 50
      });
      expect(component.isVisible()).toBe(true);
    });

    it('should use default values for optional properties', () => {
      const minimalComponent = new TestUIComponent({
        position: { x: 0, y: 0 },
        width: 50,
        height: 25
      });

      expect(minimalComponent.isVisible()).toBe(true);
      expect(minimalComponent.getBounds()).toEqual({
        x: 0,
        y: 0,
        width: 50,
        height: 25
      });
    });
  });

  describe('render', () => {
    it('should not render when invisible', () => {
      component.setVisible(false);
      component.render(mockRenderer);

      expect(mockRenderer.drawRect).not.toHaveBeenCalled();
      expect(component.renderContentCalled).toBe(false);
    });

    it('should render background when visible and backgroundColor is set', () => {
      component.render(mockRenderer);

      expect(mockRenderer.drawRect).toHaveBeenCalledWith(
        { x: 10, y: 20 },
        100,
        50,
        { fillColor: '#333333' }
      );
    });

    it('should render border when borderColor and borderWidth are set', () => {
      component.render(mockRenderer);

      expect(mockRenderer.drawRect).toHaveBeenCalledWith(
        { x: 10, y: 20 },
        100,
        50,
        { strokeColor: '#666666', lineWidth: 2 }
      );
    });

    it('should call renderContent when visible', () => {
      component.render(mockRenderer);

      expect(component.renderContentCalled).toBe(true);
      expect(component.lastRenderer).toBe(mockRenderer);
    });

    it('should not render background if backgroundColor is not set', () => {
      const componentWithoutBg = new TestUIComponent({
        ...defaultOptions,
        backgroundColor: undefined
      });

      componentWithoutBg.render(mockRenderer);

      // Should only be called once for border, not for background
      expect(mockRenderer.drawRect).toHaveBeenCalledTimes(1);
      expect(mockRenderer.drawRect).toHaveBeenCalledWith(
        { x: 10, y: 20 },
        100,
        50,
        { strokeColor: '#666666', lineWidth: 2 }
      );
    });

    it('should not render border if borderWidth is 0', () => {
      const componentWithoutBorder = new TestUIComponent({
        ...defaultOptions,
        borderWidth: 0
      });

      componentWithoutBorder.render(mockRenderer);

      // Should only be called once for background, not for border
      expect(mockRenderer.drawRect).toHaveBeenCalledTimes(1);
      expect(mockRenderer.drawRect).toHaveBeenCalledWith(
        { x: 10, y: 20 },
        100,
        50,
        { fillColor: '#333333' }
      );
    });
  });

  describe('containsPoint', () => {
    it('should return true for points inside the component', () => {
      expect(component.containsPoint({ x: 50, y: 40 })).toBe(true);
      expect(component.containsPoint({ x: 10, y: 20 })).toBe(true); // Top-left corner
      expect(component.containsPoint({ x: 110, y: 70 })).toBe(true); // Bottom-right corner
    });

    it('should return false for points outside the component', () => {
      expect(component.containsPoint({ x: 5, y: 40 })).toBe(false); // Left of component
      expect(component.containsPoint({ x: 115, y: 40 })).toBe(false); // Right of component
      expect(component.containsPoint({ x: 50, y: 15 })).toBe(false); // Above component
      expect(component.containsPoint({ x: 50, y: 75 })).toBe(false); // Below component
    });

    it('should handle edge cases correctly', () => {
      expect(component.containsPoint({ x: 9.9, y: 40 })).toBe(false);
      expect(component.containsPoint({ x: 110.1, y: 40 })).toBe(false);
      expect(component.containsPoint({ x: 50, y: 19.9 })).toBe(false);
      expect(component.containsPoint({ x: 50, y: 70.1 })).toBe(false);
    });
  });

  describe('visibility', () => {
    it('should set and get visibility correctly', () => {
      expect(component.isVisible()).toBe(true);
      
      component.setVisible(false);
      expect(component.isVisible()).toBe(false);
      
      component.setVisible(true);
      expect(component.isVisible()).toBe(true);
    });
  });

  describe('position', () => {
    it('should set and get position correctly', () => {
      const newPosition = { x: 100, y: 200 };
      component.setPosition(newPosition);
      
      expect(component.getPosition()).toEqual(newPosition);
      expect(component.getBounds().x).toBe(100);
      expect(component.getBounds().y).toBe(200);
    });

    it('should not affect original position object when setting', () => {
      const newPosition = { x: 100, y: 200 };
      component.setPosition(newPosition);
      
      newPosition.x = 999;
      expect(component.getPosition().x).toBe(100);
    });

    it('should not affect returned position object when getting', () => {
      const position = component.getPosition();
      position.x = 999;
      
      expect(component.getPosition().x).toBe(10);
    });
  });

  describe('bounds', () => {
    it('should return correct bounds', () => {
      const bounds = component.getBounds();
      
      expect(bounds).toEqual({
        x: 10,
        y: 20,
        width: 100,
        height: 50
      });
    });

    it('should update bounds when position changes', () => {
      component.setPosition({ x: 50, y: 100 });
      const bounds = component.getBounds();
      
      expect(bounds.x).toBe(50);
      expect(bounds.y).toBe(100);
      expect(bounds.width).toBe(100);
      expect(bounds.height).toBe(50);
    });
  });

  describe('content area', () => {
    it('should calculate content area with padding', () => {
      const contentArea = component.getContentAreaPublic();
      
      expect(contentArea).toEqual({
        x: 15, // 10 + 5 padding
        y: 25, // 20 + 5 padding
        width: 90, // 100 - (5 * 2) padding
        height: 40 // 50 - (5 * 2) padding
      });
    });

    it('should handle zero padding', () => {
      const componentNoPadding = new TestUIComponent({
        ...defaultOptions,
        padding: 0
      });
      
      const contentArea = componentNoPadding.getContentAreaPublic();
      
      expect(contentArea).toEqual({
        x: 10,
        y: 20,
        width: 100,
        height: 50
      });
    });
  });

  describe('update', () => {
    it('should call update without errors', () => {
      expect(() => component.update(16.67)).not.toThrow();
    });
  });
});