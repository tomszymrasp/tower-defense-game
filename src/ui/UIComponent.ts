/**
 * Base UI component interface and classes for the game UI system
 */

import { Vector2D } from '../utils/Vector2D';
import { Renderer, RenderOptions } from '../rendering/Renderer';

export interface UIBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface UIComponentOptions {
  position: Vector2D;
  width: number;
  height: number;
  visible?: boolean;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  padding?: number;
}

/**
 * Base UI component class
 */
export abstract class UIComponent {
  protected position: Vector2D;
  protected width: number;
  protected height: number;
  protected visible: boolean;
  protected backgroundColor?: string;
  protected borderColor?: string;
  protected borderWidth: number;
  protected padding: number;

  constructor(options: UIComponentOptions) {
    this.position = { ...options.position };
    this.width = options.width;
    this.height = options.height;
    this.visible = options.visible ?? true;
    this.backgroundColor = options.backgroundColor;
    this.borderColor = options.borderColor;
    this.borderWidth = options.borderWidth ?? 0;
    this.padding = options.padding ?? 4;
  }

  /**
   * Render the UI component
   */
  public render(renderer: Renderer): void {
    if (!this.visible) return;

    // Draw background
    if (this.backgroundColor) {
      renderer.drawRect(this.position, this.width, this.height, {
        fillColor: this.backgroundColor
      });
    }

    // Draw border
    if (this.borderColor && this.borderWidth > 0) {
      renderer.drawRect(this.position, this.width, this.height, {
        strokeColor: this.borderColor,
        lineWidth: this.borderWidth
      });
    }

    // Render component-specific content
    this.renderContent(renderer);
  }

  /**
   * Abstract method for rendering component-specific content
   */
  protected abstract renderContent(renderer: Renderer): void;

  /**
   * Update component logic
   */
  public update(deltaTime: number): void {
    // Override in subclasses if needed
  }

  /**
   * Check if a point is within the component bounds
   */
  public containsPoint(point: Vector2D): boolean {
    return point.x >= this.position.x &&
           point.x <= this.position.x + this.width &&
           point.y >= this.position.y &&
           point.y <= this.position.y + this.height;
  }

  /**
   * Get component bounds
   */
  public getBounds(): UIBounds {
    return {
      x: this.position.x,
      y: this.position.y,
      width: this.width,
      height: this.height
    };
  }

  /**
   * Set component visibility
   */
  public setVisible(visible: boolean): void {
    this.visible = visible;
  }

  /**
   * Check if component is visible
   */
  public isVisible(): boolean {
    return this.visible;
  }

  /**
   * Set component position
   */
  public setPosition(position: Vector2D): void {
    this.position = { ...position };
  }

  /**
   * Get component position
   */
  public getPosition(): Vector2D {
    return { ...this.position };
  }

  /**
   * Get content area (position + padding)
   */
  protected getContentArea(): UIBounds {
    return {
      x: this.position.x + this.padding,
      y: this.position.y + this.padding,
      width: this.width - (this.padding * 2),
      height: this.height - (this.padding * 2)
    };
  }
}