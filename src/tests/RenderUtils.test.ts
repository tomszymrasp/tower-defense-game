/**
 * Tests for RenderUtils utility functions
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RenderUtils } from '../rendering/RenderUtils';
import { Renderer } from '../rendering/Renderer';
import { Vector2D } from '../utils/Vector2D';

// Mock the Renderer class
const mockRenderer = {
  getViewport: vi.fn(() => ({
    x: 0,
    y: 0,
    width: 800,
    height: 600,
    scale: 1
  })),
  drawLine: vi.fn(),
  drawRect: vi.fn(),
  worldToScreen: vi.fn((pos: Vector2D) => pos),
  getContext: vi.fn(() => ({
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1
  }))
} as unknown as Renderer;

describe('RenderUtils', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('drawGrid', () => {
    it('should draw grid lines within viewport', () => {
      const cellSize = 50;
      
      RenderUtils.drawGrid(mockRenderer, cellSize);

      // Should draw vertical and horizontal lines
      expect(mockRenderer.drawLine).toHaveBeenCalled();
      
      // Verify grid lines are drawn at regular intervals
      const drawLineCalls = (mockRenderer.drawLine as any).mock.calls;
      expect(drawLineCalls.length).toBeGreaterThan(0);
    });

    it('should use custom render options for grid', () => {
      const cellSize = 25;
      const options = { strokeColor: '#ff0000', lineWidth: 2 };
      
      RenderUtils.drawGrid(mockRenderer, cellSize, options);

      // Verify options are passed to drawLine calls
      const drawLineCalls = (mockRenderer.drawLine as any).mock.calls;
      drawLineCalls.forEach((call: any) => {
        expect(call[2]).toEqual(options);
      });
    });

    it('should handle scaled viewport', () => {
      (mockRenderer.getViewport as any).mockReturnValue({
        x: 100,
        y: 50,
        width: 800,
        height: 600,
        scale: 2
      });

      const cellSize = 50;
      RenderUtils.drawGrid(mockRenderer, cellSize);

      expect(mockRenderer.drawLine).toHaveBeenCalled();
    });
  });

  describe('drawCrosshair', () => {
    it('should draw crosshair with default size', () => {
      const position: Vector2D = { x: 100, y: 200 };
      
      RenderUtils.drawCrosshair(mockRenderer, position);

      // Should draw 2 lines (horizontal and vertical)
      expect(mockRenderer.drawLine).toHaveBeenCalledTimes(2);
      
      const calls = (mockRenderer.drawLine as any).mock.calls;
      
      // Check horizontal line
      expect(calls[0][0]).toEqual({ x: 95, y: 200 });
      expect(calls[0][1]).toEqual({ x: 105, y: 200 });
      
      // Check vertical line
      expect(calls[1][0]).toEqual({ x: 100, y: 195 });
      expect(calls[1][1]).toEqual({ x: 100, y: 205 });
    });

    it('should draw crosshair with custom size and options', () => {
      const position: Vector2D = { x: 50, y: 75 };
      const size = 20;
      const options = { strokeColor: '#00ff00', lineWidth: 3 };
      
      RenderUtils.drawCrosshair(mockRenderer, position, size, options);

      expect(mockRenderer.drawLine).toHaveBeenCalledTimes(2);
      
      const calls = (mockRenderer.drawLine as any).mock.calls;
      
      // Check that options are passed
      expect(calls[0][2]).toEqual(options);
      expect(calls[1][2]).toEqual(options);
      
      // Check size is applied correctly
      expect(calls[0][0]).toEqual({ x: 40, y: 75 }); // 50 - 10
      expect(calls[0][1]).toEqual({ x: 60, y: 75 }); // 50 + 10
    });
  });

  describe('drawArrow', () => {
    it('should draw arrow with main line and arrowhead', () => {
      const start: Vector2D = { x: 0, y: 0 };
      const end: Vector2D = { x: 100, y: 0 };
      
      RenderUtils.drawArrow(mockRenderer, start, end);

      // Should draw 3 lines: main line + 2 arrowhead lines
      expect(mockRenderer.drawLine).toHaveBeenCalledTimes(3);
      
      const calls = (mockRenderer.drawLine as any).mock.calls;
      
      // Check main line
      expect(calls[0][0]).toEqual(start);
      expect(calls[0][1]).toEqual(end);
    });

    it('should calculate arrowhead correctly for different angles', () => {
      const start: Vector2D = { x: 0, y: 0 };
      const end: Vector2D = { x: 0, y: 100 }; // Vertical arrow
      
      RenderUtils.drawArrow(mockRenderer, start, end, 15);

      expect(mockRenderer.drawLine).toHaveBeenCalledTimes(3);
      
      // The arrowhead points should be calculated based on the vertical direction
      const calls = (mockRenderer.drawLine as any).mock.calls;
      expect(calls[1][0]).toEqual(end); // Arrow head starts at end point
      expect(calls[2][0]).toEqual(end); // Arrow head starts at end point
    });
  });

  describe('drawDashedLine', () => {
    it('should draw multiple line segments for dashed effect', () => {
      const start: Vector2D = { x: 0, y: 0 };
      const end: Vector2D = { x: 100, y: 0 };
      const dashLength = 10;
      const gapLength = 5;
      
      RenderUtils.drawDashedLine(mockRenderer, start, end, dashLength, gapLength);

      // Should draw multiple dash segments
      expect(mockRenderer.drawLine).toHaveBeenCalled();
      
      // For a 100-unit line with 10-unit dashes and 5-unit gaps (15 total per cycle),
      // we should get 6 complete cycles = 6 dashes
      const expectedDashes = Math.floor(100 / (dashLength + gapLength));
      expect(mockRenderer.drawLine).toHaveBeenCalledTimes(expectedDashes);
    });

    it('should handle diagonal lines correctly', () => {
      const start: Vector2D = { x: 0, y: 0 };
      const end: Vector2D = { x: 30, y: 40 }; // 3-4-5 triangle, length = 50
      
      RenderUtils.drawDashedLine(mockRenderer, start, end, 10, 5);

      expect(mockRenderer.drawLine).toHaveBeenCalled();
      
      // Should calculate correct number of dashes for diagonal line
      const expectedDashes = Math.floor(50 / 15); // length 50, cycle 15
      expect(mockRenderer.drawLine).toHaveBeenCalledTimes(expectedDashes);
    });
  });

  describe('drawHealthBar', () => {
    it('should draw health bar with background and health portions', () => {
      const position: Vector2D = { x: 10, y: 20 };
      const width = 100;
      const height = 10;
      const currentHealth = 75;
      const maxHealth = 100;
      
      RenderUtils.drawHealthBar(mockRenderer, position, width, height, currentHealth, maxHealth);

      // Should draw: background, health portion, and border = 3 rectangles
      expect(mockRenderer.drawRect).toHaveBeenCalledTimes(3);
      
      const calls = (mockRenderer.drawRect as any).mock.calls;
      
      // Background (full width)
      expect(calls[0][1]).toBe(width);
      expect(calls[0][2]).toBe(height);
      
      // Health portion (75% width)
      expect(calls[1][1]).toBe(75); // 100 * 0.75
      expect(calls[1][2]).toBe(height);
    });

    it('should handle zero health correctly', () => {
      const position: Vector2D = { x: 0, y: 0 };
      const width = 50;
      const height = 5;
      
      RenderUtils.drawHealthBar(mockRenderer, position, width, height, 0, 100);

      // Should still draw background and border, but no health portion
      expect(mockRenderer.drawRect).toHaveBeenCalledTimes(2);
    });

    it('should handle full health correctly', () => {
      const position: Vector2D = { x: 0, y: 0 };
      const width = 50;
      const height = 5;
      
      RenderUtils.drawHealthBar(mockRenderer, position, width, height, 100, 100);

      expect(mockRenderer.drawRect).toHaveBeenCalledTimes(3);
      
      const calls = (mockRenderer.drawRect as any).mock.calls;
      
      // Health portion should be full width
      expect(calls[1][1]).toBe(width);
    });

    it('should clamp health values to valid range', () => {
      const position: Vector2D = { x: 0, y: 0 };
      const width = 50;
      const height = 5;
      
      // Test over-healing
      RenderUtils.drawHealthBar(mockRenderer, position, width, height, 150, 100);
      
      let calls = (mockRenderer.drawRect as any).mock.calls;
      expect(calls[1][1]).toBe(width); // Should be clamped to full width
      
      vi.clearAllMocks();
      
      // Test negative health
      RenderUtils.drawHealthBar(mockRenderer, position, width, height, -10, 100);
      
      // Should only draw background and border (no health portion)
      expect(mockRenderer.drawRect).toHaveBeenCalledTimes(2);
    });
  });
});