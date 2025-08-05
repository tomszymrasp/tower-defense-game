/**
 * Utility functions for common rendering operations
 */

import { Vector2D } from '../utils/Vector2D';
import { Renderer, RenderOptions } from './Renderer';

export class RenderUtils {
  /**
   * Draw a grid for debugging purposes
   */
  static drawGrid(
    renderer: Renderer,
    cellSize: number,
    options: RenderOptions = { strokeColor: '#333333', lineWidth: 1 }
  ): void {
    const viewport = renderer.getViewport();
    const startX = Math.floor(viewport.x / cellSize) * cellSize;
    const startY = Math.floor(viewport.y / cellSize) * cellSize;
    const endX = viewport.x + viewport.width / viewport.scale;
    const endY = viewport.y + viewport.height / viewport.scale;

    // Draw vertical lines
    for (let x = startX; x <= endX; x += cellSize) {
      renderer.drawLine(
        { x, y: viewport.y },
        { x, y: viewport.y + viewport.height / viewport.scale },
        options
      );
    }

    // Draw horizontal lines
    for (let y = startY; y <= endY; y += cellSize) {
      renderer.drawLine(
        { x: viewport.x, y },
        { x: viewport.x + viewport.width / viewport.scale, y },
        options
      );
    }
  }

  /**
   * Draw a crosshair at a position
   */
  static drawCrosshair(
    renderer: Renderer,
    position: Vector2D,
    size: number = 10,
    options: RenderOptions = { strokeColor: '#ff0000', lineWidth: 2 }
  ): void {
    const halfSize = size / 2;
    
    // Horizontal line
    renderer.drawLine(
      { x: position.x - halfSize, y: position.y },
      { x: position.x + halfSize, y: position.y },
      options
    );

    // Vertical line
    renderer.drawLine(
      { x: position.x, y: position.y - halfSize },
      { x: position.x, y: position.y + halfSize },
      options
    );
  }

  /**
   * Draw an arrow from start to end position
   */
  static drawArrow(
    renderer: Renderer,
    start: Vector2D,
    end: Vector2D,
    arrowHeadSize: number = 10,
    options: RenderOptions = { strokeColor: '#000000', lineWidth: 2 }
  ): void {
    // Draw the main line
    renderer.drawLine(start, end, options);

    // Calculate arrow head
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const arrowAngle = Math.PI / 6; // 30 degrees

    const arrowPoint1: Vector2D = {
      x: end.x - arrowHeadSize * Math.cos(angle - arrowAngle),
      y: end.y - arrowHeadSize * Math.sin(angle - arrowAngle)
    };

    const arrowPoint2: Vector2D = {
      x: end.x - arrowHeadSize * Math.cos(angle + arrowAngle),
      y: end.y - arrowHeadSize * Math.sin(angle + arrowAngle)
    };

    // Draw arrow head
    renderer.drawLine(end, arrowPoint1, options);
    renderer.drawLine(end, arrowPoint2, options);
  }

  /**
   * Draw a dashed line between two points
   */
  static drawDashedLine(
    renderer: Renderer,
    start: Vector2D,
    end: Vector2D,
    dashLength: number = 5,
    gapLength: number = 5,
    options: RenderOptions = { strokeColor: '#000000', lineWidth: 1 }
  ): void {
    const totalLength = Math.sqrt(
      Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2)
    );
    
    const dashCount = Math.floor(totalLength / (dashLength + gapLength));
    const dx = (end.x - start.x) / totalLength;
    const dy = (end.y - start.y) / totalLength;

    for (let i = 0; i < dashCount; i++) {
      const dashStart: Vector2D = {
        x: start.x + dx * i * (dashLength + gapLength),
        y: start.y + dy * i * (dashLength + gapLength)
      };

      const dashEnd: Vector2D = {
        x: dashStart.x + dx * dashLength,
        y: dashStart.y + dy * dashLength
      };

      renderer.drawLine(dashStart, dashEnd, options);
    }
  }

  /**
   * Draw a rounded rectangle
   */
  static drawRoundedRect(
    renderer: Renderer,
    position: Vector2D,
    width: number,
    height: number,
    radius: number,
    options: RenderOptions = {}
  ): void {
    const screenPos = renderer.worldToScreen(position);
    const scaledWidth = width * renderer.getViewport().scale;
    const scaledHeight = height * renderer.getViewport().scale;
    const scaledRadius = radius * renderer.getViewport().scale;

    const ctx = renderer.getContext();
    
    ctx.beginPath();
    ctx.moveTo(screenPos.x + scaledRadius, screenPos.y);
    ctx.lineTo(screenPos.x + scaledWidth - scaledRadius, screenPos.y);
    ctx.quadraticCurveTo(screenPos.x + scaledWidth, screenPos.y, screenPos.x + scaledWidth, screenPos.y + scaledRadius);
    ctx.lineTo(screenPos.x + scaledWidth, screenPos.y + scaledHeight - scaledRadius);
    ctx.quadraticCurveTo(screenPos.x + scaledWidth, screenPos.y + scaledHeight, screenPos.x + scaledWidth - scaledRadius, screenPos.y + scaledHeight);
    ctx.lineTo(screenPos.x + scaledRadius, screenPos.y + scaledHeight);
    ctx.quadraticCurveTo(screenPos.x, screenPos.y + scaledHeight, screenPos.x, screenPos.y + scaledHeight - scaledRadius);
    ctx.lineTo(screenPos.x, screenPos.y + scaledRadius);
    ctx.quadraticCurveTo(screenPos.x, screenPos.y, screenPos.x + scaledRadius, screenPos.y);
    ctx.closePath();

    if (options.fillColor) {
      ctx.fillStyle = options.fillColor;
      ctx.fill();
    }

    if (options.strokeColor) {
      ctx.strokeStyle = options.strokeColor;
      if (options.lineWidth) ctx.lineWidth = options.lineWidth;
      ctx.stroke();
    }
  }

  /**
   * Draw a health bar
   */
  static drawHealthBar(
    renderer: Renderer,
    position: Vector2D,
    width: number,
    height: number,
    currentHealth: number,
    maxHealth: number,
    options: {
      backgroundColor?: string;
      healthColor?: string;
      borderColor?: string;
      borderWidth?: number;
    } = {}
  ): void {
    const {
      backgroundColor = '#ff0000',
      healthColor = '#00ff00',
      borderColor = '#000000',
      borderWidth = 1
    } = options;

    // Draw background (empty health)
    renderer.drawRect(position, width, height, {
      fillColor: backgroundColor
    });

    // Draw current health
    const healthPercentage = Math.max(0, Math.min(1, currentHealth / maxHealth));
    if (healthPercentage > 0) {
      renderer.drawRect(position, width * healthPercentage, height, {
        fillColor: healthColor
      });
    }

    // Draw border
    if (borderColor && borderWidth > 0) {
      renderer.drawRect(position, width, height, {
        strokeColor: borderColor,
        lineWidth: borderWidth
      });
    }
  }
}