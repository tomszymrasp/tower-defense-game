/**
 * Tower selection menu for placing towers on the map
 */

import { UIComponent, UIComponentOptions } from './UIComponent';
import { Renderer } from '../rendering/Renderer';
import { TowerType, TOWER_CONFIGS } from '../entities/Tower';
import { Resources, ResourceCost } from '../resources/Resources';
import { Vector2D } from '../utils/Vector2D';

export interface TowerSelectionMenuOptions extends UIComponentOptions {
  fontSize?: number;
  textColor?: string;
  headerColor?: string;
  affordableColor?: string;
  unaffordableColor?: string;
  selectedColor?: string;
  hoverColor?: string;
}

export interface TowerMenuItem {
  type: TowerType;
  name: string;
  cost: ResourceCost;
  description: string;
  affordable: boolean;
  bounds: { x: number; y: number; width: number; height: number };
}

/**
 * Tower selection menu component
 */
export class TowerSelectionMenu extends UIComponent {
  private fontSize: number;
  private textColor: string;
  private headerColor: string;
  private affordableColor: string;
  private unaffordableColor: string;
  private selectedColor: string;
  private hoverColor: string;
  
  private menuItems: TowerMenuItem[] = [];
  private selectedTowerType: TowerType | null = null;
  private hoveredTowerType: TowerType | null = null;
  private currentResources: Resources;
  private onTowerSelected?: (towerType: TowerType) => void;
  private onMenuClosed?: () => void;

  // Layout constants
  private static readonly ITEM_HEIGHT = 60;
  private static readonly ITEM_SPACING = 8;
  private static readonly HEADER_HEIGHT = 30;

  constructor(options: TowerSelectionMenuOptions) {
    super(options);
    
    this.fontSize = options.fontSize ?? 14;
    this.textColor = options.textColor ?? '#ffffff';
    this.headerColor = options.headerColor ?? '#FFD700';
    this.affordableColor = options.affordableColor ?? '#4CAF50';
    this.unaffordableColor = options.unaffordableColor ?? '#f44336';
    this.selectedColor = options.selectedColor ?? '#2196F3';
    this.hoverColor = options.hoverColor ?? '#FFC107';
    
    this.currentResources = { gold: 0, wood: 0, stone: 0 };
    this.initializeMenuItems();
  }

  /**
   * Initialize tower menu items
   */
  private initializeMenuItems(): void {
    const towerNames: Record<TowerType, string> = {
      [TowerType.ARCHER_TOWER]: 'Archer Tower',
      [TowerType.CANNON_TOWER]: 'Cannon Tower',
      [TowerType.MAGIC_TOWER]: 'Magic Tower',
      [TowerType.BALLISTA_TOWER]: 'Ballista Tower'
    };

    const towerDescriptions: Record<TowerType, string> = {
      [TowerType.ARCHER_TOWER]: 'Fast, light damage',
      [TowerType.CANNON_TOWER]: 'Slow, heavy damage',
      [TowerType.MAGIC_TOWER]: 'Balanced magical damage',
      [TowerType.BALLISTA_TOWER]: 'Long range, piercing'
    };

    this.menuItems = Object.values(TowerType).map((type, index) => ({
      type,
      name: towerNames[type],
      cost: TOWER_CONFIGS[type].cost,
      description: towerDescriptions[type],
      affordable: false,
      bounds: this.calculateItemBounds(index)
    }));
  }

  /**
   * Calculate bounds for a menu item
   */
  private calculateItemBounds(index: number): { x: number; y: number; width: number; height: number } {
    const contentArea = this.getContentArea();
    const y = contentArea.y + TowerSelectionMenu.HEADER_HEIGHT + 
              (index * (TowerSelectionMenu.ITEM_HEIGHT + TowerSelectionMenu.ITEM_SPACING));
    
    return {
      x: contentArea.x,
      y,
      width: contentArea.width,
      height: TowerSelectionMenu.ITEM_HEIGHT
    };
  }

  /**
   * Update current resources and affordability
   */
  public updateResources(resources: Resources): void {
    this.currentResources = { ...resources };
    this.updateAffordability();
  }

  /**
   * Update affordability for all menu items
   */
  private updateAffordability(): void {
    this.menuItems.forEach(item => {
      item.affordable = this.canAfford(item.cost);
    });
  }

  /**
   * Check if player can afford a cost
   */
  private canAfford(cost: ResourceCost): boolean {
    return (!cost.gold || this.currentResources.gold >= cost.gold) &&
           (!cost.wood || this.currentResources.wood >= cost.wood) &&
           (!cost.stone || this.currentResources.stone >= cost.stone);
  }

  /**
   * Set tower selection callback
   */
  public onTowerSelect(callback: (towerType: TowerType) => void): void {
    this.onTowerSelected = callback;
  }

  /**
   * Set menu close callback
   */
  public onClose(callback: () => void): void {
    this.onMenuClosed = callback;
  }

  /**
   * Handle mouse click
   */
  public handleClick(position: Vector2D): boolean {
    if (!this.containsPoint(position)) {
      // Click outside menu - close it
      if (this.onMenuClosed) {
        this.onMenuClosed();
      }
      return false;
    }

    // Check if click is on a menu item
    for (const item of this.menuItems) {
      if (this.pointInBounds(position, item.bounds)) {
        if (item.affordable && this.onTowerSelected) {
          this.selectedTowerType = item.type;
          this.onTowerSelected(item.type);
          return true;
        }
        break;
      }
    }

    return true; // Consume click even if no item was selected
  }

  /**
   * Handle mouse hover
   */
  public handleHover(position: Vector2D): void {
    this.hoveredTowerType = null;

    if (this.containsPoint(position)) {
      for (const item of this.menuItems) {
        if (this.pointInBounds(position, item.bounds)) {
          this.hoveredTowerType = item.type;
          break;
        }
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
   * Get selected tower type
   */
  public getSelectedTowerType(): TowerType | null {
    return this.selectedTowerType;
  }

  /**
   * Clear selection
   */
  public clearSelection(): void {
    this.selectedTowerType = null;
  }

  /**
   * Render the menu content
   */
  protected renderContent(renderer: Renderer): void {
    const contentArea = this.getContentArea();

    // Render header
    renderer.drawText('Select Tower', { x: contentArea.x + 10, y: contentArea.y + 20 }, {
      font: `bold ${this.fontSize + 2}px Arial`,
      fillColor: this.headerColor,
      textAlign: 'left'
    });

    // Render menu items
    this.menuItems.forEach((item, index) => {
      this.renderMenuItem(renderer, item, index);
    });
  }

  /**
   * Render a single menu item
   */
  private renderMenuItem(renderer: Renderer, item: TowerMenuItem, index: number): void {
    const bounds = this.calculateItemBounds(index);
    item.bounds = bounds; // Update bounds

    // Determine background color
    let backgroundColor = 'rgba(0, 0, 0, 0.3)';
    if (item.type === this.selectedTowerType) {
      backgroundColor = this.selectedColor + '40'; // Add transparency
    } else if (item.type === this.hoveredTowerType) {
      backgroundColor = this.hoverColor + '40';
    }

    // Draw background
    renderer.drawRect({ x: bounds.x, y: bounds.y }, bounds.width, bounds.height, {
      fillColor: backgroundColor
    });

    // Draw border
    const borderColor = item.affordable ? this.affordableColor : this.unaffordableColor;
    renderer.drawRect({ x: bounds.x, y: bounds.y }, bounds.width, bounds.height, {
      strokeColor: borderColor,
      lineWidth: 2
    });

    // Draw tower name
    const nameColor = item.affordable ? this.textColor : this.unaffordableColor;
    renderer.drawText(item.name, { x: bounds.x + 10, y: bounds.y + 18 }, {
      font: `bold ${this.fontSize}px Arial`,
      fillColor: nameColor,
      textAlign: 'left'
    });

    // Draw description
    renderer.drawText(item.description, { x: bounds.x + 10, y: bounds.y + 35 }, {
      font: `${this.fontSize - 2}px Arial`,
      fillColor: this.textColor,
      textAlign: 'left'
    });

    // Draw cost
    this.renderCost(renderer, item.cost, bounds.x + 10, bounds.y + 50, item.affordable);
  }

  /**
   * Render resource cost
   */
  private renderCost(renderer: Renderer, cost: ResourceCost, x: number, y: number, affordable: boolean): void {
    let currentX = x;
    const costColor = affordable ? this.textColor : this.unaffordableColor;

    if (cost.gold) {
      renderer.drawText('🪙', { x: currentX, y }, {
        font: `${this.fontSize - 2}px Arial`,
        fillColor: '#FFD700',
        textAlign: 'left'
      });
      currentX += 15;
      
      renderer.drawText(cost.gold.toString(), { x: currentX, y }, {
        font: `${this.fontSize - 2}px Arial`,
        fillColor: costColor,
        textAlign: 'left'
      });
      currentX += 30;
    }

    if (cost.wood) {
      renderer.drawText('🪵', { x: currentX, y }, {
        font: `${this.fontSize - 2}px Arial`,
        fillColor: '#8B4513',
        textAlign: 'left'
      });
      currentX += 15;
      
      renderer.drawText(cost.wood.toString(), { x: currentX, y }, {
        font: `${this.fontSize - 2}px Arial`,
        fillColor: costColor,
        textAlign: 'left'
      });
      currentX += 30;
    }

    if (cost.stone) {
      renderer.drawText('🪨', { x: currentX, y }, {
        font: `${this.fontSize - 2}px Arial`,
        fillColor: '#808080',
        textAlign: 'left'
      });
      currentX += 15;
      
      renderer.drawText(cost.stone.toString(), { x: currentX, y }, {
        font: `${this.fontSize - 2}px Arial`,
        fillColor: costColor,
        textAlign: 'left'
      });
    }
  }

  /**
   * Calculate required dimensions for the menu
   */
  public static calculateRequiredDimensions(): { width: number; height: number } {
    const itemCount = Object.values(TowerType).length;
    const width = 200;
    const height = TowerSelectionMenu.HEADER_HEIGHT + 
                   (itemCount * TowerSelectionMenu.ITEM_HEIGHT) + 
                   ((itemCount - 1) * TowerSelectionMenu.ITEM_SPACING) + 
                   20; // Padding

    return { width, height };
  }
}