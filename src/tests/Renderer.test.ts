/**
 * Tests for the Renderer class and coordinate transformations
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Renderer, Viewport } from '../rendering/Renderer';
import { Vector2D } from '../utils/Vector2D';

// Mock HTMLCanvasElement and CanvasRenderingContext2D
const mockContext = {
  fillStyle: '',
  strokeStyle: '',
  lineWidth: 1,
  globalAlpha: 1,
  font: '',
  textAlign: 'start' as CanvasTextAlign,
  fillRect: vi.fn(),
  strokeRect: vi.fn(),
  beginPath: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
  stroke: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  closePath: vi.fn(),
  fillText: vi.fn(),
  strokeText: vi.fn(),
  drawImage: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  quadraticCurveTo: vi.fn()
};

const mockCanvas = {
  width: 800,
  height: 600,
  getContext: vi.fn(() => mockContext)
} as unknown as HTMLCanvasElement;

describe('Renderer', () => {
  let renderer: Renderer;

  beforeEach(() => {
    vi.clearAllMocks();
    renderer = new Renderer(mockCanvas);
  });

  describe('Constructor and Initialization', () => {
    it('should initialize with canvas and context', () => {
      expect(renderer.getCanvas()).toBe(mockCanvas);
      expect(renderer.getContext()).toBe(mockContext);
    });

    it('should throw error if canvas context is not available', () => {
      const badCanvas = {
        getContext: vi.fn(() => null)
      } as unknown as HTMLCanvasElement;

      expect(() => new Renderer(badCanvas)).toThrow('Failed to get 2D rendering context');
    });

    it('should initialize viewport to match canvas size', () => {
      const viewport = renderer.getViewport();
      expect(viewport).toEqual({
        x: 0,
        y: 0,
        width: 800,
        height: 600,
        scale: 1
      });
    });
  });

  describe('Viewport Management', () => {
    it('should set viewport properties', () => {
      const newViewport: Partial<Viewport> = {
        x: 100,
        y: 50,
        scale: 2
      };

      renderer.setViewport(newViewport);
      const viewport = renderer.getViewport();

      expect(viewport.x).toBe(100);
      expect(viewport.y).toBe(50);
      expect(viewport.scale).toBe(2);
      expect(viewport.width).toBe(800); // Should remain unchanged
      expect(viewport.height).toBe(600); // Should remain unchanged
    });

    it('should return a copy of viewport to prevent external modification', () => {
      const viewport1 = renderer.getViewport();
      const viewport2 = renderer.getViewport();

      expect(viewport1).not.toBe(viewport2);
      expect(viewport1).toEqual(viewport2);
    });
  });

  describe('Coordinate Transformations', () => {
    beforeEach(() => {
      renderer.setViewport({ x: 100, y: 50, scale: 2 });
    });

    it('should transform world coordinates to screen coordinates', () => {
      const worldPos: Vector2D = { x: 150, y: 100 };
      const screenPos = renderer.worldToScreen(worldPos);

      // Expected: (150 - 100) * 2 = 100, (100 - 50) * 2 = 100
      expect(screenPos).toEqual({ x: 100, y: 100 });
    });

    it('should transform screen coordinates to world coordinates', () => {
      const screenPos: Vector2D = { x: 100, y: 100 };
      const worldPos = renderer.screenToWorld(screenPos);

      // Expected: 100 / 2 + 100 = 150, 100 / 2 + 50 = 100
      expect(worldPos).toEqual({ x: 150, y: 100 });
    });

    it('should handle coordinate transformation with scale = 1', () => {
      renderer.setViewport({ x: 0, y: 0, scale: 1 });
      
      const worldPos: Vector2D = { x: 100, y: 200 };
      const screenPos = renderer.worldToScreen(worldPos);
      const backToWorld = renderer.screenToWorld(screenPos);

      expect(screenPos).toEqual(worldPos);
      expect(backToWorld).toEqual(worldPos);
    });

    it('should handle coordinate transformation with offset viewport', () => {
      renderer.setViewport({ x: -50, y: -25, scale: 1 });
      
      const worldPos: Vector2D = { x: 0, y: 0 };
      const screenPos = renderer.worldToScreen(worldPos);

      // Expected: (0 - (-50)) * 1 = 50, (0 - (-25)) * 1 = 25
      expect(screenPos).toEqual({ x: 50, y: 25 });
    });

    it('should maintain precision in coordinate transformations', () => {
      renderer.setViewport({ x: 123.456, y: 789.012, scale: 1.5 });
      
      const worldPos: Vector2D = { x: 200.5, y: 300.75 };
      const screenPos = renderer.worldToScreen(worldPos);
      const backToWorld = renderer.screenToWorld(screenPos);

      expect(backToWorld.x).toBeCloseTo(worldPos.x, 10);
      expect(backToWorld.y).toBeCloseTo(worldPos.y, 10);
    });
  });

  describe('Clear Method', () => {
    it('should clear canvas with default black color', () => {
      renderer.clear();

      expect(mockContext.fillStyle).toBe('#000000');
      expect(mockContext.fillRect).toHaveBeenCalledWith(0, 0, 800, 600);
    });

    it('should clear canvas with specified color', () => {
      renderer.clear('#ff0000');

      expect(mockContext.fillStyle).toBe('#ff0000');
      expect(mockContext.fillRect).toHaveBeenCalledWith(0, 0, 800, 600);
    });
  });

  describe('Drawing Methods', () => {
    beforeEach(() => {
      renderer.setViewport({ x: 0, y: 0, scale: 1 });
    });

    it('should draw rectangle with fill color', () => {
      const position: Vector2D = { x: 10, y: 20 };
      const width = 100;
      const height = 50;

      renderer.drawRect(position, width, height, { fillColor: '#ff0000' });

      expect(mockContext.fillStyle).toBe('#ff0000');
      expect(mockContext.fillRect).toHaveBeenCalledWith(10, 20, 100, 50);
    });

    it('should draw rectangle with stroke color', () => {
      const position: Vector2D = { x: 10, y: 20 };
      const width = 100;
      const height = 50;

      renderer.drawRect(position, width, height, { strokeColor: '#00ff00', lineWidth: 2 });

      expect(mockContext.strokeStyle).toBe('#00ff00');
      expect(mockContext.lineWidth).toBe(2);
      expect(mockContext.strokeRect).toHaveBeenCalledWith(10, 20, 100, 50);
    });

    it('should draw circle with coordinate transformation', () => {
      renderer.setViewport({ x: 10, y: 5, scale: 2 });
      
      const center: Vector2D = { x: 20, y: 15 };
      const radius = 25;

      renderer.drawCircle(center, radius, { fillColor: '#0000ff' });

      // Expected screen position: (20 - 10) * 2 = 20, (15 - 5) * 2 = 20
      // Expected scaled radius: 25 * 2 = 50
      expect(mockContext.beginPath).toHaveBeenCalled();
      expect(mockContext.arc).toHaveBeenCalledWith(20, 20, 50, 0, 2 * Math.PI);
      expect(mockContext.fillStyle).toBe('#0000ff');
      expect(mockContext.fill).toHaveBeenCalled();
    });

    it('should draw line with coordinate transformation', () => {
      renderer.setViewport({ x: 5, y: 10, scale: 0.5 });
      
      const start: Vector2D = { x: 10, y: 20 };
      const end: Vector2D = { x: 30, y: 40 };

      renderer.drawLine(start, end, { strokeColor: '#ffff00' });

      // Expected screen start: (10 - 5) * 0.5 = 2.5, (20 - 10) * 0.5 = 5
      // Expected screen end: (30 - 5) * 0.5 = 12.5, (40 - 10) * 0.5 = 15
      expect(mockContext.beginPath).toHaveBeenCalled();
      expect(mockContext.moveTo).toHaveBeenCalledWith(2.5, 5);
      expect(mockContext.lineTo).toHaveBeenCalledWith(12.5, 15);
      expect(mockContext.strokeStyle).toBe('#ffff00');
      expect(mockContext.stroke).toHaveBeenCalled();
    });

    it('should draw text with coordinate transformation', () => {
      renderer.setViewport({ x: 0, y: 0, scale: 1 });
      
      const position: Vector2D = { x: 100, y: 200 };
      const text = 'Test Text';

      renderer.drawText(text, position, { 
        fillColor: '#ffffff', 
        font: '16px Arial',
        textAlign: 'center'
      });

      expect(mockContext.font).toBe('16px Arial');
      expect(mockContext.textAlign).toBe('center');
      expect(mockContext.fillStyle).toBe('#ffffff');
      expect(mockContext.fillText).toHaveBeenCalledWith(text, 100, 200);
    });

    it('should apply alpha transparency', () => {
      renderer.drawRect({ x: 0, y: 0 }, 10, 10, { fillColor: '#ff0000', alpha: 0.5 });

      expect(mockContext.globalAlpha).toBe(0.5);
    });

    it('should reset alpha to 1.0 when not specified', () => {
      // First set alpha to something else
      renderer.drawRect({ x: 0, y: 0 }, 10, 10, { fillColor: '#ff0000', alpha: 0.3 });
      expect(mockContext.globalAlpha).toBe(0.3);

      // Then draw without alpha - should reset to 1.0
      renderer.drawRect({ x: 0, y: 0 }, 10, 10, { fillColor: '#ff0000' });
      expect(mockContext.globalAlpha).toBe(1.0);
    });
  });

  describe('Canvas Management', () => {
    it('should resize canvas and update viewport', () => {
      renderer.resize(1024, 768);

      expect(mockCanvas.width).toBe(1024);
      expect(mockCanvas.height).toBe(768);
      
      const viewport = renderer.getViewport();
      expect(viewport.width).toBe(1024);
      expect(viewport.height).toBe(768);
    });

    it('should save and restore context state', () => {
      renderer.save();
      expect(mockContext.save).toHaveBeenCalled();

      renderer.restore();
      expect(mockContext.restore).toHaveBeenCalled();
    });
  });

  describe('Polygon Drawing', () => {
    it('should draw polygon with multiple points', () => {
      const points: Vector2D[] = [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 5, y: 10 }
      ];

      renderer.drawPolygon(points, { fillColor: '#ff00ff' });

      expect(mockContext.beginPath).toHaveBeenCalled();
      expect(mockContext.moveTo).toHaveBeenCalledWith(0, 0);
      expect(mockContext.lineTo).toHaveBeenCalledWith(10, 0);
      expect(mockContext.lineTo).toHaveBeenCalledWith(5, 10);
      expect(mockContext.closePath).toHaveBeenCalled();
      expect(mockContext.fillStyle).toBe('#ff00ff');
      expect(mockContext.fill).toHaveBeenCalled();
    });

    it('should not draw polygon with less than 3 points', () => {
      const points: Vector2D[] = [
        { x: 0, y: 0 },
        { x: 10, y: 0 }
      ];

      renderer.drawPolygon(points, { fillColor: '#ff00ff' });

      expect(mockContext.beginPath).not.toHaveBeenCalled();
    });
  });
});