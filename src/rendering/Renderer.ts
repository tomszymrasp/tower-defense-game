/**
 * Canvas renderer for Medieval Tower Defense
 * Handles all rendering operations including shapes, sprites, and coordinate transformations
 */

import { Vector2D } from '../utils/Vector2D';

export interface RenderContext {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

export interface Viewport {
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
}

export interface RenderOptions {
  fillColor?: string;
  strokeColor?: string;
  lineWidth?: number;
  alpha?: number;
}

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private viewport: Viewport;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to get 2D rendering context');
    }
    this.ctx = context;
    
    // Initialize viewport to match canvas size
    this.viewport = {
      x: 0,
      y: 0,
      width: canvas.width,
      height: canvas.height,
      scale: 1
    };
  }

  /**
   * Clear the entire canvas
   */
  public clear(color: string = '#000000'): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Set viewport for coordinate system management
   */
  public setViewport(viewport: Partial<Viewport>): void {
    this.viewport = { ...this.viewport, ...viewport };
  }

  /**
   * Get current viewport
   */
  public getViewport(): Viewport {
    return { ...this.viewport };
  }

  /**
   * Transform world coordinates to screen coordinates
   */
  public worldToScreen(worldPos: Vector2D): Vector2D {
    return {
      x: (worldPos.x - this.viewport.x) * this.viewport.scale,
      y: (worldPos.y - this.viewport.y) * this.viewport.scale
    };
  }

  /**
   * Transform screen coordinates to world coordinates
   */
  public screenToWorld(screenPos: Vector2D): Vector2D {
    return {
      x: screenPos.x / this.viewport.scale + this.viewport.x,
      y: screenPos.y / this.viewport.scale + this.viewport.y
    };
  }

  /**
   * Draw a rectangle at world coordinates
   */
  public drawRect(position: Vector2D, width: number, height: number, options: RenderOptions = {}): void {
    const screenPos = this.worldToScreen(position);
    const scaledWidth = width * this.viewport.scale;
    const scaledHeight = height * this.viewport.scale;

    this.applyRenderOptions(options);

    if (options.fillColor) {
      this.ctx.fillStyle = options.fillColor;
      this.ctx.fillRect(screenPos.x, screenPos.y, scaledWidth, scaledHeight);
    }

    if (options.strokeColor) {
      this.ctx.strokeStyle = options.strokeColor;
      this.ctx.strokeRect(screenPos.x, screenPos.y, scaledWidth, scaledHeight);
    }
  }

  /**
   * Draw a circle at world coordinates
   */
  public drawCircle(center: Vector2D, radius: number, options: RenderOptions = {}): void {
    const screenPos = this.worldToScreen(center);
    const scaledRadius = radius * this.viewport.scale;

    this.applyRenderOptions(options);

    this.ctx.beginPath();
    this.ctx.arc(screenPos.x, screenPos.y, scaledRadius, 0, 2 * Math.PI);

    if (options.fillColor) {
      this.ctx.fillStyle = options.fillColor;
      this.ctx.fill();
    }

    if (options.strokeColor) {
      this.ctx.strokeStyle = options.strokeColor;
      this.ctx.stroke();
    }
  }

  /**
   * Draw a line between two world coordinates
   */
  public drawLine(start: Vector2D, end: Vector2D, options: RenderOptions = {}): void {
    const screenStart = this.worldToScreen(start);
    const screenEnd = this.worldToScreen(end);

    this.applyRenderOptions(options);

    this.ctx.beginPath();
    this.ctx.moveTo(screenStart.x, screenStart.y);
    this.ctx.lineTo(screenEnd.x, screenEnd.y);

    if (options.strokeColor) {
      this.ctx.strokeStyle = options.strokeColor;
      this.ctx.stroke();
    }
  }

  /**
   * Draw text at world coordinates
   */
  public drawText(text: string, position: Vector2D, options: RenderOptions & { font?: string; textAlign?: CanvasTextAlign } = {}): void {
    const screenPos = this.worldToScreen(position);

    this.applyRenderOptions(options);

    if (options.font) {
      this.ctx.font = options.font;
    }

    if (options.textAlign) {
      this.ctx.textAlign = options.textAlign;
    }

    if (options.fillColor) {
      this.ctx.fillStyle = options.fillColor;
      this.ctx.fillText(text, screenPos.x, screenPos.y);
    }

    if (options.strokeColor) {
      this.ctx.strokeStyle = options.strokeColor;
      this.ctx.strokeText(text, screenPos.x, screenPos.y);
    }
  }

  /**
   * Draw a sprite/image at world coordinates
   */
  public drawSprite(
    image: HTMLImageElement | HTMLCanvasElement,
    position: Vector2D,
    width?: number,
    height?: number,
    options: RenderOptions = {}
  ): void {
    const screenPos = this.worldToScreen(position);
    
    this.applyRenderOptions(options);

    if (width !== undefined && height !== undefined) {
      const scaledWidth = width * this.viewport.scale;
      const scaledHeight = height * this.viewport.scale;
      this.ctx.drawImage(image, screenPos.x, screenPos.y, scaledWidth, scaledHeight);
    } else {
      this.ctx.drawImage(image, screenPos.x, screenPos.y);
    }
  }

  /**
   * Draw a polygon from world coordinates
   */
  public drawPolygon(points: Vector2D[], options: RenderOptions = {}): void {
    if (points.length < 3) return;

    this.applyRenderOptions(options);

    this.ctx.beginPath();
    const firstPoint = this.worldToScreen(points[0]);
    this.ctx.moveTo(firstPoint.x, firstPoint.y);

    for (let i = 1; i < points.length; i++) {
      const screenPoint = this.worldToScreen(points[i]);
      this.ctx.lineTo(screenPoint.x, screenPoint.y);
    }

    this.ctx.closePath();

    if (options.fillColor) {
      this.ctx.fillStyle = options.fillColor;
      this.ctx.fill();
    }

    if (options.strokeColor) {
      this.ctx.strokeStyle = options.strokeColor;
      this.ctx.stroke();
    }
  }

  /**
   * Apply rendering options to the context
   */
  private applyRenderOptions(options: RenderOptions): void {
    if (options.lineWidth !== undefined) {
      this.ctx.lineWidth = options.lineWidth;
    }

    if (options.alpha !== undefined) {
      this.ctx.globalAlpha = options.alpha;
    } else {
      this.ctx.globalAlpha = 1.0;
    }
  }

  /**
   * Save the current rendering state
   */
  public save(): void {
    this.ctx.save();
  }

  /**
   * Restore the previous rendering state
   */
  public restore(): void {
    this.ctx.restore();
  }

  /**
   * Get the canvas element
   */
  public getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  /**
   * Get the rendering context
   */
  public getContext(): CanvasRenderingContext2D {
    return this.ctx;
  }

  /**
   * Resize the canvas and update viewport
   */
  public resize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
    this.viewport.width = width;
    this.viewport.height = height;
  }
}