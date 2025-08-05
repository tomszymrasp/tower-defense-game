/**
 * Pause menu overlay component
 */

import { UIComponent, UIComponentOptions } from './UIComponent';
import { Renderer } from '../rendering/Renderer';
import { Vector2D } from '../utils/Vector2D';

export interface PauseMenuOptions extends UIComponentOptions {
  fontSize?: number;
  titleFontSize?: number;
  textColor?: string;
  titleColor?: string;
  buttonColor?: string;
  buttonHoverColor?: string;
  buttonTextColor?: string;
  overlayColor?: string;
}

export interface PauseMenuButton {
  id: string;
  text: string;
  bounds: { x: number; y: number; width: number; height: number };
  hovered: boolean;
}

/**
 * Pause menu overlay component
 */
export class PauseMenu extends UIComponent {
  private fontSize: number;
  private titleFontSize: number;
  private textColor: string;
  private titleColor: string;
  private buttonColor: string;
  private buttonHoverColor: string;
  private buttonTextColor: string;
  private overlayColor: string;
  
  private buttons: PauseMenuButton[] = [];
  private hoveredButtonId: string | null = null;
  private onButtonClick?: (buttonId: string) => void;

  // Layout constants
  private static readonly BUTTON_WIDTH = 200;
  private static readonly BUTTON_HEIGHT = 50;
  private static readonly BUTTON_SPACING = 20;
  private static readonly MENU_PADDING = 40;

  constructor(options: PauseMenuOptions) {
    super(options);
    
    this.fontSize = options.fontSize ?? 16;
    this.titleFontSize = options.titleFontSize ?? 32;
    this.textColor = options.textColor ?? '#ffffff';
    this.titleColor = options.titleColor ?? '#FFD700';
    this.buttonColor = options.buttonColor ?? '#4CAF50';
    this.buttonHoverColor = options.buttonHoverColor ?? '#66BB6A';
    this.buttonTextColor = options.buttonTextColor ?? '#ffffff';
    this.overlayColor = options.overlayColor ?? 'rgba(0, 0, 0, 0.8)';
    
    this.initializeButtons();
  }

  /**
   * Initialize menu buttons
   */
  private initializeButtons(): void {
    this.buttons = [
      {
        id: 'resume',
        text: 'Resume Game',
        bounds: { x: 0, y: 0, width: 0, height: 0 },
        hovered: false
      },
      {
        id: 'restart',
        text: 'Restart Wave',
        bounds: { x: 0, y: 0, width: 0, height: 0 },
        hovered: false
      },
      {
        id: 'menu',
        text: 'Main Menu',
        bounds: { x: 0, y: 0, width: 0, height: 0 },
        hovered: false
      }
    ];

    this.updateButtonBounds();
  }

  /**
   * Update button bounds based on current component size
   */
  private updateButtonBounds(): void {
    const centerX = this.position.x + this.width / 2;
    const startY = this.position.y + this.height / 2 - 
                   ((this.buttons.length * PauseMenu.BUTTON_HEIGHT + 
                     (this.buttons.length - 1) * PauseMenu.BUTTON_SPACING) / 2) + 50; // Offset for title

    this.buttons.forEach((button, index) => {
      button.bounds = {
        x: centerX - PauseMenu.BUTTON_WIDTH / 2,
        y: startY + index * (PauseMenu.BUTTON_HEIGHT + PauseMenu.BUTTON_SPACING),
        width: PauseMenu.BUTTON_WIDTH,
        height: PauseMenu.BUTTON_HEIGHT
      };
    });
  }

  /**
   * Set button click callback
   */
  public onButtonClicked(callback: (buttonId: string) => void): void {
    this.onButtonClick = callback;
  }

  /**
   * Handle mouse click
   */
  public handleClick(position: Vector2D): boolean {
    if (!this.visible) return false;

    // Check if click is on a button
    for (const button of this.buttons) {
      if (this.pointInBounds(position, button.bounds)) {
        if (this.onButtonClick) {
          this.onButtonClick(button.id);
        }
        return true;
      }
    }

    // Click on overlay but not on button - consume the click
    return true;
  }

  /**
   * Handle mouse hover
   */
  public handleHover(position: Vector2D): void {
    if (!this.visible) return;

    this.hoveredButtonId = null;

    for (const button of this.buttons) {
      button.hovered = this.pointInBounds(position, button.bounds);
      if (button.hovered) {
        this.hoveredButtonId = button.id;
      }
    }
  }

  /**
   * Check if point is within bounds
   */
  private pointInBounds(point: Vector2D, bounds: { x: number; y: number; width: number; height: number }): boolean {
    return point.x >= bounds.x &&
           point.x <= bounds.x + bounds.width &&
           point.y >= bounds.y &&
           point.y <= bounds.y + bounds.height;
  }

  /**
   * Override setPosition to update button bounds
   */
  public setPosition(position: Vector2D): void {
    super.setPosition(position);
    this.updateButtonBounds();
  }

  /**
   * Show the pause menu
   */
  public show(): void {
    this.setVisible(true);
    this.updateButtonBounds();
  }

  /**
   * Hide the pause menu
   */
  public hide(): void {
    this.setVisible(false);
    this.hoveredButtonId = null;
    this.buttons.forEach(button => button.hovered = false);
  }

  /**
   * Render the pause menu content
   */
  protected renderContent(renderer: Renderer): void {
    if (!this.visible) return;

    // Draw full-screen overlay
    renderer.drawRect({ x: 0, y: 0 }, this.width, this.height, {
      fillColor: this.overlayColor
    });

    // Draw menu background
    const menuWidth = PauseMenu.BUTTON_WIDTH + PauseMenu.MENU_PADDING * 2;
    const menuHeight = this.buttons.length * PauseMenu.BUTTON_HEIGHT + 
                       (this.buttons.length - 1) * PauseMenu.BUTTON_SPACING + 
                       PauseMenu.MENU_PADDING * 2 + 80; // Extra space for title

    const menuX = this.position.x + this.width / 2 - menuWidth / 2;
    const menuY = this.position.y + this.height / 2 - menuHeight / 2;

    renderer.drawRect({ x: menuX, y: menuY }, menuWidth, menuHeight, {
      fillColor: 'rgba(0, 0, 0, 0.9)',
      strokeColor: this.titleColor,
      lineWidth: 2
    });

    // Draw title
    const titleX = this.position.x + this.width / 2;
    const titleY = menuY + PauseMenu.MENU_PADDING + this.titleFontSize;

    renderer.drawText('GAME PAUSED', { x: titleX, y: titleY }, {
      font: `bold ${this.titleFontSize}px Arial`,
      fillColor: this.titleColor,
      textAlign: 'center'
    });

    // Draw buttons
    this.buttons.forEach(button => {
      this.renderButton(renderer, button);
    });
  }

  /**
   * Render a single button
   */
  private renderButton(renderer: Renderer, button: PauseMenuButton): void {
    const color = button.hovered ? this.buttonHoverColor : this.buttonColor;

    // Draw button background
    renderer.drawRect(
      { x: button.bounds.x, y: button.bounds.y }, 
      button.bounds.width, 
      button.bounds.height, 
      {
        fillColor: color,
        strokeColor: this.textColor,
        lineWidth: 2
      }
    );

    // Draw button text
    const textX = button.bounds.x + button.bounds.width / 2;
    const textY = button.bounds.y + button.bounds.height / 2 + this.fontSize / 3;

    renderer.drawText(button.text, { x: textX, y: textY }, {
      font: `bold ${this.fontSize}px Arial`,
      fillColor: this.buttonTextColor,
      textAlign: 'center'
    });
  }

  /**
   * Update component size (for full-screen overlay)
   */
  public updateSize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.updateButtonBounds();
  }

  /**
   * Get button by ID
   */
  public getButton(id: string): PauseMenuButton | null {
    return this.buttons.find(button => button.id === id) || null;
  }

  /**
   * Check if any button is currently hovered
   */
  public isAnyButtonHovered(): boolean {
    return this.hoveredButtonId !== null;
  }

  /**
   * Get currently hovered button ID
   */
  public getHoveredButtonId(): string | null {
    return this.hoveredButtonId;
  }
}