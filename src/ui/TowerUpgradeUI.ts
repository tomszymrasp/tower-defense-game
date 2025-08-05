import { UIComponent } from './UIComponent';
import { Tower, TowerUpgradePreview } from '../entities/Tower';
import { ResourceCost } from '../resources/Resources';
import { Vector2D } from '../utils/Vector2D';

/**
 * Visual upgrade indicator types
 */
export enum UpgradeIndicatorType {
  AVAILABLE = 'available',
  AFFORDABLE = 'affordable',
  MAX_LEVEL = 'max_level',
  INSUFFICIENT_RESOURCES = 'insufficient_resources'
}

/**
 * Upgrade indicator visual configuration
 */
export interface UpgradeIndicatorConfig {
  type: UpgradeIndicatorType;
  color: string;
  size: number;
  opacity: number;
  animated: boolean;
}

/**
 * Default upgrade indicator configurations
 */
export const UPGRADE_INDICATOR_CONFIGS: Record<UpgradeIndicatorType, UpgradeIndicatorConfig> = {
  [UpgradeIndicatorType.AVAILABLE]: {
    type: UpgradeIndicatorType.AVAILABLE,
    color: '#00ff00',
    size: 8,
    opacity: 0.8,
    animated: true
  },
  [UpgradeIndicatorType.AFFORDABLE]: {
    type: UpgradeIndicatorType.AFFORDABLE,
    color: '#ffff00',
    size: 6,
    opacity: 0.9,
    animated: true
  },
  [UpgradeIndicatorType.MAX_LEVEL]: {
    type: UpgradeIndicatorType.MAX_LEVEL,
    color: '#ff6600',
    size: 4,
    opacity: 0.6,
    animated: false
  },
  [UpgradeIndicatorType.INSUFFICIENT_RESOURCES]: {
    type: UpgradeIndicatorType.INSUFFICIENT_RESOURCES,
    color: '#ff0000',
    size: 6,
    opacity: 0.5,
    animated: false
  }
};

/**
 * Tower upgrade UI component for visual indicators and upgrade interface
 */
export class TowerUpgradeUI extends UIComponent {
  private animationTime: number = 0;
  private selectedTower: Tower | null = null;
  private upgradePreview: TowerUpgradePreview | null = null;

  constructor(canvas: HTMLCanvasElement) {
    super(canvas);
  }

  /**
   * Set the currently selected tower for upgrade UI
   */
  setSelectedTower(tower: Tower | null, preview: TowerUpgradePreview | null = null): void {
    this.selectedTower = tower;
    this.upgradePreview = preview;
  }

  /**
   * Update animation time for animated indicators
   */
  update(deltaTime: number): void {
    this.animationTime += deltaTime;
  }

  /**
   * Render upgrade indicator for a tower
   */
  renderUpgradeIndicator(
    ctx: CanvasRenderingContext2D,
    tower: Tower,
    indicatorType: UpgradeIndicatorType,
    canAfford: boolean = false
  ): void {
    const config = UPGRADE_INDICATOR_CONFIGS[indicatorType];
    const position = tower.position;

    ctx.save();

    // Set up indicator style
    ctx.fillStyle = config.color;
    ctx.globalAlpha = config.opacity;

    // Apply animation if enabled
    let size = config.size;
    if (config.animated) {
      const pulseScale = 1 + 0.3 * Math.sin(this.animationTime * 0.003);
      size *= pulseScale;
    }

    // Draw indicator based on type
    switch (indicatorType) {
      case UpgradeIndicatorType.AVAILABLE:
      case UpgradeIndicatorType.AFFORDABLE:
        this.drawUpgradeArrow(ctx, position, size, canAfford);
        break;
      case UpgradeIndicatorType.MAX_LEVEL:
        this.drawMaxLevelIndicator(ctx, position, size);
        break;
      case UpgradeIndicatorType.INSUFFICIENT_RESOURCES:
        this.drawInsufficientResourcesIndicator(ctx, position, size);
        break;
    }

    ctx.restore();
  }

  /**
   * Draw upgrade arrow indicator
   */
  private drawUpgradeArrow(ctx: CanvasRenderingContext2D, position: Vector2D, size: number, canAfford: boolean): void {
    const x = position.x;
    const y = position.y - 25; // Position above tower

    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x - size * 0.6, y + size * 0.4);
    ctx.lineTo(x - size * 0.3, y + size * 0.4);
    ctx.lineTo(x - size * 0.3, y + size);
    ctx.lineTo(x + size * 0.3, y + size);
    ctx.lineTo(x + size * 0.3, y + size * 0.4);
    ctx.lineTo(x + size * 0.6, y + size * 0.4);
    ctx.closePath();
    ctx.fill();

    // Add border for better visibility
    ctx.strokeStyle = canAfford ? '#ffffff' : '#000000';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  /**
   * Draw max level indicator (crown-like symbol)
   */
  private drawMaxLevelIndicator(ctx: CanvasRenderingContext2D, position: Vector2D, size: number): void {
    const x = position.x;
    const y = position.y - 25;

    ctx.beginPath();
    // Draw crown shape
    ctx.moveTo(x - size, y + size * 0.5);
    ctx.lineTo(x - size * 0.5, y - size * 0.5);
    ctx.lineTo(x, y);
    ctx.lineTo(x + size * 0.5, y - size * 0.5);
    ctx.lineTo(x + size, y + size * 0.5);
    ctx.lineTo(x - size, y + size * 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  /**
   * Draw insufficient resources indicator (X symbol)
   */
  private drawInsufficientResourcesIndicator(ctx: CanvasRenderingContext2D, position: Vector2D, size: number): void {
    const x = position.x;
    const y = position.y - 25;

    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 2;

    // Draw X
    ctx.beginPath();
    ctx.moveTo(x - size * 0.7, y - size * 0.7);
    ctx.lineTo(x + size * 0.7, y + size * 0.7);
    ctx.moveTo(x + size * 0.7, y - size * 0.7);
    ctx.lineTo(x - size * 0.7, y + size * 0.7);
    ctx.stroke();
  }

  /**
   * Render upgrade panel for selected tower
   */
  renderUpgradePanel(ctx: CanvasRenderingContext2D): void {
    if (!this.selectedTower || !this.upgradePreview) {
      return;
    }

    const panelWidth = 300;
    const panelHeight = 200;
    const panelX = this.canvas.width - panelWidth - 20;
    const panelY = 20;

    // Draw panel background
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(panelX, panelY, panelWidth, panelHeight);

    // Draw panel border
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);

    // Draw title
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${this.selectedTower.type.toUpperCase()} TOWER`,
      panelX + panelWidth / 2,
      panelY + 25
    );

    // Draw current level
    ctx.font = '14px Arial';
    ctx.fillText(
      `Level ${this.selectedTower.level} → ${this.upgradePreview.nextLevel}`,
      panelX + panelWidth / 2,
      panelY + 45
    );

    // Draw stat improvements
    ctx.textAlign = 'left';
    ctx.font = '12px Arial';
    let yOffset = 70;

    const improvements = [
      { label: 'Damage', current: this.upgradePreview.currentStats.damage, improved: this.upgradePreview.upgradedStats.damage },
      { label: 'Range', current: this.upgradePreview.currentStats.range, improved: this.upgradePreview.upgradedStats.range },
      { label: 'Attack Speed', current: this.upgradePreview.currentStats.attackSpeed.toFixed(1), improved: this.upgradePreview.upgradedStats.attackSpeed.toFixed(1) }
    ];

    improvements.forEach(stat => {
      ctx.fillStyle = '#cccccc';
      ctx.fillText(`${stat.label}:`, panelX + 10, panelY + yOffset);
      
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${stat.current}`, panelX + 80, panelY + yOffset);
      
      ctx.fillStyle = '#00ff00';
      ctx.fillText(`→ ${stat.improved}`, panelX + 120, panelY + yOffset);
      
      yOffset += 20;
    });

    // Draw upgrade cost
    yOffset += 10;
    ctx.fillStyle = '#ffff00';
    ctx.fillText('Upgrade Cost:', panelX + 10, panelY + yOffset);
    yOffset += 15;

    const cost = this.upgradePreview.cost;
    if (cost.gold) {
      ctx.fillStyle = '#ffd700';
      ctx.fillText(`Gold: ${cost.gold}`, panelX + 10, panelY + yOffset);
      yOffset += 15;
    }
    if (cost.wood) {
      ctx.fillStyle = '#8b4513';
      ctx.fillText(`Wood: ${cost.wood}`, panelX + 10, panelY + yOffset);
      yOffset += 15;
    }
    if (cost.stone) {
      ctx.fillStyle = '#808080';
      ctx.fillText(`Stone: ${cost.stone}`, panelX + 10, panelY + yOffset);
    }

    ctx.restore();
  }

  /**
   * Render level indicator on tower
   */
  renderTowerLevel(ctx: CanvasRenderingContext2D, tower: Tower): void {
    const x = tower.position.x;
    const y = tower.position.y + 20; // Position below tower

    ctx.save();
    
    // Draw level background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();

    // Draw level border
    ctx.strokeStyle = tower.level >= tower.maxLevel ? '#ff6600' : '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw level text
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(tower.level.toString(), x, y + 3);

    ctx.restore();
  }

  /**
   * Check if a point is within the upgrade panel
   */
  isPointInUpgradePanel(point: Vector2D): boolean {
    if (!this.selectedTower || !this.upgradePreview) {
      return false;
    }

    const panelWidth = 300;
    const panelHeight = 200;
    const panelX = this.canvas.width - panelWidth - 20;
    const panelY = 20;

    return point.x >= panelX && point.x <= panelX + panelWidth &&
           point.y >= panelY && point.y <= panelY + panelHeight;
  }

  /**
   * Get upgrade button bounds for click detection
   */
  getUpgradeButtonBounds(): { x: number; y: number; width: number; height: number } | null {
    if (!this.selectedTower || !this.upgradePreview) {
      return null;
    }

    const panelWidth = 300;
    const panelHeight = 200;
    const panelX = this.canvas.width - panelWidth - 20;
    const panelY = 20;

    return {
      x: panelX + 10,
      y: panelY + panelHeight - 40,
      width: panelWidth - 20,
      height: 30
    };
  }

  /**
   * Render upgrade button
   */
  renderUpgradeButton(ctx: CanvasRenderingContext2D, canAfford: boolean): void {
    const buttonBounds = this.getUpgradeButtonBounds();
    if (!buttonBounds) {
      return;
    }

    ctx.save();

    // Draw button background
    ctx.fillStyle = canAfford ? 'rgba(0, 255, 0, 0.3)' : 'rgba(255, 0, 0, 0.3)';
    ctx.fillRect(buttonBounds.x, buttonBounds.y, buttonBounds.width, buttonBounds.height);

    // Draw button border
    ctx.strokeStyle = canAfford ? '#00ff00' : '#ff0000';
    ctx.lineWidth = 2;
    ctx.strokeRect(buttonBounds.x, buttonBounds.y, buttonBounds.width, buttonBounds.height);

    // Draw button text
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    const text = canAfford ? 'UPGRADE' : 'INSUFFICIENT RESOURCES';
    ctx.fillText(
      text,
      buttonBounds.x + buttonBounds.width / 2,
      buttonBounds.y + buttonBounds.height / 2 + 5
    );

    ctx.restore();
  }
}