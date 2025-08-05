import { UIComponent, UIComponentOptions } from './UIComponent';
import { Tower, TowerInfo, TowerUpgradePreview } from '../entities/Tower';
import { ResourceCost, Resources } from '../resources/Resources';
import { Vector2D } from '../utils/Vector2D';
import { Renderer } from '../rendering/Renderer';

/**
 * Tower interaction UI component for displaying tower information and upgrade options
 */
export interface TowerInteractionUIOptions extends UIComponentOptions {
  fontSize?: number;
  textColor?: string;
  headerColor?: string;
  upgradeButtonColor?: string;
  upgradeButtonHoverColor?: string;
  upgradeButtonDisabledColor?: string;
  sellButtonColor?: string;
  sellButtonHoverColor?: string;
  rangeIndicatorColor?: string;
}

/**
 * Tower interaction state
 */
export interface TowerInteractionState {
  selectedTower: Tower | null;
  upgradePreview: TowerUpgradePreview | null;
  canAffordUpgrade: boolean;
  hoveredButton: string | null;
  showRangeIndicator: boolean;
}

/**
 * UI component for tower selection, information display, and upgrade interface
 */
export class TowerInteractionUI extends UIComponent {
  private fontSize: number;
  private textColor: string;
  private headerColor: string;
  private upgradeButtonColor: string;
  private upgradeButtonHoverColor: string;
  private upgradeButtonDisabledColor: string;
  private sellButtonColor: string;
  private sellButtonHoverColor: string;
  private rangeIndicatorColor: string;

  private state: TowerInteractionState;
  private onUpgradeCallback?: (towerId: string) => void;
  private onSellCallback?: (towerId: string) => void;
  private onCloseCallback?: () => void;

  // Layout constants
  private static readonly BUTTON_HEIGHT = 30;
  private static readonly BUTTON_MARGIN = 10;
  private static readonly SECTION_SPACING = 15;

  constructor(options: TowerInteractionUIOptions) {
    super(options);

    this.fontSize = options.fontSize ?? 14;
    this.textColor = options.textColor ?? '#ffffff';
    this.headerColor = options.headerColor ?? '#FFD700';
    this.upgradeButtonColor = options.upgradeButtonColor ?? '#4CAF50';
    this.upgradeButtonHoverColor = options.upgradeButtonHoverColor ?? '#66BB6A';
    this.upgradeButtonDisabledColor = options.upgradeButtonDisabledColor ?? '#666666';
    this.sellButtonColor = options.sellButtonColor ?? '#f44336';
    this.sellButtonHoverColor = options.sellButtonHoverColor ?? '#ef5350';
    this.rangeIndicatorColor = options.rangeIndicatorColor ?? 'rgba(255, 255, 0, 0.3)';

    this.state = {
      selectedTower: null,
      upgradePreview: null,
      canAffordUpgrade: false,
      hoveredButton: null,
      showRangeIndicator: false
    };
  }

  /**
   * Set the selected tower and its upgrade information
   */
  public setSelectedTower(
    tower: Tower | null, 
    upgradePreview: TowerUpgradePreview | null = null,
    canAffordUpgrade: boolean = false
  ): void {
    this.state.selectedTower = tower;
    this.state.upgradePreview = upgradePreview;
    this.state.canAffordUpgrade = canAffordUpgrade;
    this.state.showRangeIndicator = tower !== null;
    
    // Show/hide the component based on tower selection
    this.setVisible(tower !== null);
  }

  /**
   * Get current tower interaction state
   */
  public getState(): TowerInteractionState {
    return { ...this.state };
  }

  /**
   * Handle mouse hover events
   */
  public handleHover(position: Vector2D): boolean {
    if (!this.visible || !this.state.selectedTower) {
      return false;
    }

    const upgradeButtonBounds = this.getUpgradeButtonBounds();
    const sellButtonBounds = this.getSellButtonBounds();
    const closeButtonBounds = this.getCloseButtonBounds();

    this.state.hoveredButton = null;

    if (upgradeButtonBounds && this.isPointInBounds(position, upgradeButtonBounds)) {
      this.state.hoveredButton = 'upgrade';
      return true;
    }

    if (sellButtonBounds && this.isPointInBounds(position, sellButtonBounds)) {
      this.state.hoveredButton = 'sell';
      return true;
    }

    if (closeButtonBounds && this.isPointInBounds(position, closeButtonBounds)) {
      this.state.hoveredButton = 'close';
      return true;
    }

    if (this.containsPoint(position)) {
      return true;
    }

    return false;
  }

  /**
   * Handle mouse click events
   */
  public handleClick(position: Vector2D): boolean {
    if (!this.visible || !this.state.selectedTower) {
      return false;
    }

    const upgradeButtonBounds = this.getUpgradeButtonBounds();
    const sellButtonBounds = this.getSellButtonBounds();
    const closeButtonBounds = this.getCloseButtonBounds();

    if (upgradeButtonBounds && this.isPointInBounds(position, upgradeButtonBounds)) {
      if (this.state.upgradePreview && this.state.canAffordUpgrade && this.onUpgradeCallback) {
        this.onUpgradeCallback(this.state.selectedTower.id);
      }
      return true;
    }

    if (sellButtonBounds && this.isPointInBounds(position, sellButtonBounds)) {
      if (this.onSellCallback) {
        this.onSellCallback(this.state.selectedTower.id);
      }
      return true;
    }

    if (closeButtonBounds && this.isPointInBounds(position, closeButtonBounds)) {
      if (this.onCloseCallback) {
        this.onCloseCallback();
      }
      return true;
    }

    // If clicked within the panel but not on a button, consume the event
    if (this.containsPoint(position)) {
      return true;
    }

    return false;
  }

  /**
   * Render the tower interaction UI content
   */
  protected renderContent(renderer: Renderer): void {
    if (!this.state.selectedTower) {
      return;
    }

    const contentArea = this.getContentArea();
    let currentY = contentArea.y;

    // Render tower header
    currentY = this.renderTowerHeader(renderer, contentArea.x, currentY, contentArea.width);
    currentY += TowerInteractionUI.SECTION_SPACING;

    // Render tower stats
    currentY = this.renderTowerStats(renderer, contentArea.x, currentY, contentArea.width);
    currentY += TowerInteractionUI.SECTION_SPACING;

    // Render upgrade section if available
    if (this.state.upgradePreview) {
      currentY = this.renderUpgradeSection(renderer, contentArea.x, currentY, contentArea.width);
      currentY += TowerInteractionUI.SECTION_SPACING;
    }

    // Render action buttons
    this.renderActionButtons(renderer, contentArea.x, currentY, contentArea.width);
  }

  /**
   * Render tower header with name and level
   */
  private renderTowerHeader(renderer: Renderer, x: number, y: number, width: number): number {
    const tower = this.state.selectedTower!;
    const towerName = tower.type.replace('_', ' ').toUpperCase();
    
    // Tower name
    renderer.drawText(towerName, { x: x + width / 2, y: y + this.fontSize }, {
      font: `bold ${this.fontSize + 2}px Arial`,
      fillColor: this.headerColor,
      textAlign: 'center'
    });

    // Tower level
    const levelText = `Level ${tower.level}/${tower.maxLevel}`;
    renderer.drawText(levelText, { x: x + width / 2, y: y + this.fontSize * 2 + 5 }, {
      font: `${this.fontSize}px Arial`,
      fillColor: this.textColor,
      textAlign: 'center'
    });

    return y + this.fontSize * 2 + 5;
  }

  /**
   * Render current tower stats
   */
  private renderTowerStats(renderer: Renderer, x: number, y: number, width: number): number {
    const tower = this.state.selectedTower!;
    let currentY = y;

    // Stats header
    renderer.drawText('Current Stats:', { x, y: currentY + this.fontSize }, {
      font: `bold ${this.fontSize}px Arial`,
      fillColor: this.headerColor,
      textAlign: 'left'
    });
    currentY += this.fontSize + 5;

    // Individual stats
    const stats = [
      { label: 'Damage', value: tower.damage.toString() },
      { label: 'Range', value: tower.range.toString() },
      { label: 'Attack Speed', value: tower.attackSpeed.toFixed(1) + '/s' }
    ];

    stats.forEach(stat => {
      renderer.drawText(`${stat.label}:`, { x: x + 10, y: currentY + this.fontSize }, {
        font: `${this.fontSize}px Arial`,
        fillColor: this.textColor,
        textAlign: 'left'
      });

      renderer.drawText(stat.value, { x: x + 120, y: currentY + this.fontSize }, {
        font: `${this.fontSize}px Arial`,
        fillColor: '#ffffff',
        textAlign: 'left'
      });

      currentY += this.fontSize + 3;
    });

    return currentY;
  }

  /**
   * Render upgrade section with preview
   */
  private renderUpgradeSection(renderer: Renderer, x: number, y: number, width: number): number {
    const preview = this.state.upgradePreview!;
    let currentY = y;

    // Upgrade header
    renderer.drawText(`Upgrade to Level ${preview.nextLevel}:`, { x, y: currentY + this.fontSize }, {
      font: `bold ${this.fontSize}px Arial`,
      fillColor: this.headerColor,
      textAlign: 'left'
    });
    currentY += this.fontSize + 5;

    // Stat improvements
    const improvements = [
      { label: 'Damage', current: preview.currentStats.damage, improved: preview.upgradedStats.damage, change: preview.improvements.damage },
      { label: 'Range', current: preview.currentStats.range, improved: preview.upgradedStats.range, change: preview.improvements.range },
      { label: 'Attack Speed', current: preview.currentStats.attackSpeed.toFixed(1), improved: preview.upgradedStats.attackSpeed.toFixed(1), change: preview.improvements.attackSpeed.toFixed(1) }
    ];

    improvements.forEach(stat => {
      renderer.drawText(`${stat.label}:`, { x: x + 10, y: currentY + this.fontSize }, {
        font: `${this.fontSize}px Arial`,
        fillColor: this.textColor,
        textAlign: 'left'
      });

      renderer.drawText(`${stat.current} → ${stat.improved}`, { x: x + 120, y: currentY + this.fontSize }, {
        font: `${this.fontSize}px Arial`,
        fillColor: '#00ff00',
        textAlign: 'left'
      });

      renderer.drawText(`(+${stat.change})`, { x: x + 200, y: currentY + this.fontSize }, {
        font: `${this.fontSize - 2}px Arial`,
        fillColor: '#ffff00',
        textAlign: 'left'
      });

      currentY += this.fontSize + 3;
    });

    // Upgrade cost
    currentY += 5;
    renderer.drawText('Cost:', { x: x + 10, y: currentY + this.fontSize }, {
      font: `bold ${this.fontSize}px Arial`,
      fillColor: this.headerColor,
      textAlign: 'left'
    });
    currentY += this.fontSize + 3;

    const cost = preview.cost;
    if (cost.gold) {
      renderer.drawText(`Gold: ${cost.gold}`, { x: x + 20, y: currentY + this.fontSize }, {
        font: `${this.fontSize}px Arial`,
        fillColor: '#FFD700',
        textAlign: 'left'
      });
      currentY += this.fontSize + 2;
    }
    if (cost.wood) {
      renderer.drawText(`Wood: ${cost.wood}`, { x: x + 20, y: currentY + this.fontSize }, {
        font: `${this.fontSize}px Arial`,
        fillColor: '#8B4513',
        textAlign: 'left'
      });
      currentY += this.fontSize + 2;
    }
    if (cost.stone) {
      renderer.drawText(`Stone: ${cost.stone}`, { x: x + 20, y: currentY + this.fontSize }, {
        font: `${this.fontSize}px Arial`,
        fillColor: '#808080',
        textAlign: 'left'
      });
      currentY += this.fontSize + 2;
    }

    return currentY;
  }

  /**
   * Render action buttons
   */
  private renderActionButtons(renderer: Renderer, x: number, y: number, width: number): void {
    const buttonWidth = (width - TowerInteractionUI.BUTTON_MARGIN) / 2;
    
    // Upgrade button
    if (this.state.upgradePreview) {
      const upgradeButtonBounds = this.getUpgradeButtonBounds();
      if (upgradeButtonBounds) {
        const isHovered = this.state.hoveredButton === 'upgrade';
        const canUpgrade = this.state.canAffordUpgrade;
        
        let buttonColor = this.upgradeButtonDisabledColor;
        if (canUpgrade) {
          buttonColor = isHovered ? this.upgradeButtonHoverColor : this.upgradeButtonColor;
        }

        // Button background
        renderer.drawRect(
          { x: upgradeButtonBounds.x, y: upgradeButtonBounds.y },
          upgradeButtonBounds.width,
          upgradeButtonBounds.height,
          { fillColor: buttonColor }
        );

        // Button border
        renderer.drawRect(
          { x: upgradeButtonBounds.x, y: upgradeButtonBounds.y },
          upgradeButtonBounds.width,
          upgradeButtonBounds.height,
          { strokeColor: '#ffffff', lineWidth: 1 }
        );

        // Button text
        const buttonText = canUpgrade ? 'UPGRADE' : 'INSUFFICIENT RESOURCES';
        renderer.drawText(buttonText, {
          x: upgradeButtonBounds.x + upgradeButtonBounds.width / 2,
          y: upgradeButtonBounds.y + upgradeButtonBounds.height / 2 + 4
        }, {
          font: `${this.fontSize - 2}px Arial`,
          fillColor: '#ffffff',
          textAlign: 'center'
        });
      }
    }

    // Sell button
    const sellButtonBounds = this.getSellButtonBounds();
    if (sellButtonBounds) {
      const isHovered = this.state.hoveredButton === 'sell';
      const buttonColor = isHovered ? this.sellButtonHoverColor : this.sellButtonColor;

      // Button background
      renderer.drawRect(
        { x: sellButtonBounds.x, y: sellButtonBounds.y },
        sellButtonBounds.width,
        sellButtonBounds.height,
        { fillColor: buttonColor }
      );

      // Button border
      renderer.drawRect(
        { x: sellButtonBounds.x, y: sellButtonBounds.y },
        sellButtonBounds.width,
        sellButtonBounds.height,
        { strokeColor: '#ffffff', lineWidth: 1 }
      );

      // Button text
      renderer.drawText('SELL', {
        x: sellButtonBounds.x + sellButtonBounds.width / 2,
        y: sellButtonBounds.y + sellButtonBounds.height / 2 + 4
      }, {
        font: `${this.fontSize - 2}px Arial`,
        fillColor: '#ffffff',
        textAlign: 'center'
      });
    }

    // Close button (X in top right)
    const closeButtonBounds = this.getCloseButtonBounds();
    if (closeButtonBounds) {
      const isHovered = this.state.hoveredButton === 'close';
      const buttonColor = isHovered ? '#ff6666' : '#ff4444';

      // Button background
      renderer.drawRect(
        { x: closeButtonBounds.x, y: closeButtonBounds.y },
        closeButtonBounds.width,
        closeButtonBounds.height,
        { fillColor: buttonColor }
      );

      // Button border
      renderer.drawRect(
        { x: closeButtonBounds.x, y: closeButtonBounds.y },
        closeButtonBounds.width,
        closeButtonBounds.height,
        { strokeColor: '#ffffff', lineWidth: 1 }
      );

      // X symbol
      renderer.drawText('×', {
        x: closeButtonBounds.x + closeButtonBounds.width / 2,
        y: closeButtonBounds.y + closeButtonBounds.height / 2 + 4
      }, {
        font: `bold ${this.fontSize}px Arial`,
        fillColor: '#ffffff',
        textAlign: 'center'
      });
    }
  }

  /**
   * Render range indicator for the selected tower
   */
  public renderRangeIndicator(renderer: Renderer): void {
    if (!this.state.selectedTower || !this.state.showRangeIndicator) {
      return;
    }

    const tower = this.state.selectedTower;
    const range = tower.range;

    // Draw range circle
    renderer.drawCircle(tower.position, range, {
      strokeColor: this.rangeIndicatorColor,
      lineWidth: 2,
      fillColor: this.rangeIndicatorColor
    });

    // Draw range circle border for better visibility
    renderer.drawCircle(tower.position, range, {
      strokeColor: '#ffffff',
      lineWidth: 1
    });
  }

  /**
   * Set range indicator visibility
   */
  public setRangeIndicatorVisible(visible: boolean): void {
    this.state.showRangeIndicator = visible;
  }

  /**
   * Get upgrade button bounds
   */
  private getUpgradeButtonBounds(): { x: number; y: number; width: number; height: number } | null {
    if (!this.state.upgradePreview) {
      return null;
    }

    const contentArea = this.getContentArea();
    const buttonWidth = (contentArea.width - TowerInteractionUI.BUTTON_MARGIN) / 2;
    const buttonY = this.position.y + this.height - TowerInteractionUI.BUTTON_HEIGHT - this.padding;

    return {
      x: contentArea.x,
      y: buttonY,
      width: buttonWidth,
      height: TowerInteractionUI.BUTTON_HEIGHT
    };
  }

  /**
   * Get sell button bounds
   */
  private getSellButtonBounds(): { x: number; y: number; width: number; height: number } {
    const contentArea = this.getContentArea();
    const buttonWidth = (contentArea.width - TowerInteractionUI.BUTTON_MARGIN) / 2;
    const buttonY = this.position.y + this.height - TowerInteractionUI.BUTTON_HEIGHT - this.padding;
    const buttonX = this.state.upgradePreview 
      ? contentArea.x + buttonWidth + TowerInteractionUI.BUTTON_MARGIN
      : contentArea.x + (contentArea.width - buttonWidth) / 2;

    return {
      x: buttonX,
      y: buttonY,
      width: buttonWidth,
      height: TowerInteractionUI.BUTTON_HEIGHT
    };
  }

  /**
   * Get close button bounds
   */
  private getCloseButtonBounds(): { x: number; y: number; width: number; height: number } {
    const closeButtonSize = 20;
    return {
      x: this.position.x + this.width - closeButtonSize - 5,
      y: this.position.y + 5,
      width: closeButtonSize,
      height: closeButtonSize
    };
  }

  /**
   * Check if point is within bounds
   */
  private isPointInBounds(point: Vector2D, bounds: { x: number; y: number; width: number; height: number }): boolean {
    return point.x >= bounds.x &&
           point.x <= bounds.x + bounds.width &&
           point.y >= bounds.y &&
           point.y <= bounds.y + bounds.height;
  }

  /**
   * Set upgrade callback
   */
  public onUpgrade(callback: (towerId: string) => void): void {
    this.onUpgradeCallback = callback;
  }

  /**
   * Set sell callback
   */
  public onSell(callback: (towerId: string) => void): void {
    this.onSellCallback = callback;
  }

  /**
   * Set close callback
   */
  public onClose(callback: () => void): void {
    this.onCloseCallback = callback;
  }

  /**
   * Calculate required dimensions for the tower interaction UI
   */
  public static calculateRequiredDimensions(hasUpgrade: boolean = true): { width: number; height: number } {
    const baseHeight = 200; // Header + stats + buttons
    const upgradeHeight = hasUpgrade ? 120 : 0; // Upgrade preview section
    
    return {
      width: 280,
      height: baseHeight + upgradeHeight
    };
  }
}