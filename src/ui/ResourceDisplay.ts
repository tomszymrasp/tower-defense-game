/**
 * Resource display UI component for showing player resources
 */

import { UIComponent, UIComponentOptions } from './UIComponent';
import { Renderer } from '../rendering/Renderer';
import { Resources, ResourceCost } from '../resources/Resources';
import { Vector2D } from '../utils/Vector2D';

export interface ResourceDisplayOptions extends UIComponentOptions {
  fontSize?: number;
  textColor?: string;
  iconSize?: number;
  spacing?: number;
  showIcons?: boolean;
}

export interface ResourceDisplayState {
  resources: Resources;
  insufficientResources?: Partial<Resources>;
  highlightInsufficient: boolean;
}

/**
 * UI component for displaying player resources with visual feedback
 */
export class ResourceDisplay extends UIComponent {
  private fontSize: number;
  private textColor: string;
  private iconSize: number;
  private spacing: number;
  private showIcons: boolean;
  private state: ResourceDisplayState;

  // Resource icons (simple text representations for now)
  private static readonly RESOURCE_ICONS = {
    gold: '🪙',
    wood: '🪵',
    stone: '🪨'
  };

  private static readonly INSUFFICIENT_COLOR = '#ff4444';
  private static readonly NORMAL_COLOR = '#ffffff';

  constructor(options: ResourceDisplayOptions) {
    super(options);
    
    this.fontSize = options.fontSize ?? 16;
    this.textColor = options.textColor ?? ResourceDisplay.NORMAL_COLOR;
    this.iconSize = options.iconSize ?? 20;
    this.spacing = options.spacing ?? 10;
    this.showIcons = options.showIcons ?? true;
    
    this.state = {
      resources: { gold: 0, wood: 0, stone: 0 },
      highlightInsufficient: false
    };
  }

  /**
   * Update the displayed resources
   */
  public updateResources(resources: Resources): void {
    this.state.resources = { ...resources };
  }

  /**
   * Highlight insufficient resources for a specific cost
   */
  public highlightInsufficientResources(cost: ResourceCost, currentResources: Resources): void {
    const insufficient: Partial<Resources> = {};
    let hasInsufficient = false;

    if (cost.gold && currentResources.gold < cost.gold) {
      insufficient.gold = cost.gold - currentResources.gold;
      hasInsufficient = true;
    }

    if (cost.wood && currentResources.wood < cost.wood) {
      insufficient.wood = cost.wood - currentResources.wood;
      hasInsufficient = true;
    }

    if (cost.stone && currentResources.stone < cost.stone) {
      insufficient.stone = cost.stone - currentResources.stone;
      hasInsufficient = true;
    }

    this.state.insufficientResources = hasInsufficient ? insufficient : undefined;
    this.state.highlightInsufficient = hasInsufficient;
  }

  /**
   * Clear insufficient resource highlighting
   */
  public clearInsufficientHighlight(): void {
    this.state.insufficientResources = undefined;
    this.state.highlightInsufficient = false;
  }

  /**
   * Render the resource display content
   */
  protected renderContent(renderer: Renderer): void {
    const contentArea = this.getContentArea();
    const resourceTypes: (keyof Resources)[] = ['gold', 'wood', 'stone'];
    
    let currentX = contentArea.x;
    const textY = contentArea.y + contentArea.height / 2 + this.fontSize / 3;

    for (const resourceType of resourceTypes) {
      const amount = this.state.resources[resourceType];
      const isInsufficient = this.state.highlightInsufficient && 
                            this.state.insufficientResources?.[resourceType] !== undefined;
      
      const color = isInsufficient ? ResourceDisplay.INSUFFICIENT_COLOR : this.textColor;

      // Draw icon if enabled
      if (this.showIcons) {
        const icon = ResourceDisplay.RESOURCE_ICONS[resourceType];
        renderer.drawText(icon, { x: currentX, y: textY }, {
          font: `${this.iconSize}px Arial`,
          fillColor: color,
          textAlign: 'left'
        });
        currentX += this.iconSize + 4;
      }

      // Draw resource amount
      const text = amount.toString();
      renderer.drawText(text, { x: currentX, y: textY }, {
        font: `${this.fontSize}px Arial`,
        fillColor: color,
        textAlign: 'left'
      });

      // Calculate text width for spacing (approximate)
      const textWidth = text.length * (this.fontSize * 0.6);
      currentX += textWidth + this.spacing;

      // Show insufficient amount if highlighted
      if (isInsufficient && this.state.insufficientResources?.[resourceType]) {
        const insufficientText = `(-${this.state.insufficientResources[resourceType]})`;
        renderer.drawText(insufficientText, { x: currentX, y: textY }, {
          font: `${this.fontSize - 2}px Arial`,
          fillColor: ResourceDisplay.INSUFFICIENT_COLOR,
          textAlign: 'left'
        });
        currentX += insufficientText.length * ((this.fontSize - 2) * 0.6) + this.spacing;
      }
    }
  }

  /**
   * Get the current resource state
   */
  public getResourceState(): ResourceDisplayState {
    return { ...this.state };
  }

  /**
   * Calculate required width for the component based on content
   */
  public static calculateRequiredWidth(
    resources: Resources,
    options: Partial<ResourceDisplayOptions> = {}
  ): number {
    const fontSize = options.fontSize ?? 16;
    const iconSize = options.iconSize ?? 20;
    const spacing = options.spacing ?? 10;
    const showIcons = options.showIcons ?? true;
    const padding = options.padding ?? 4;

    let totalWidth = padding * 2;
    const resourceTypes: (keyof Resources)[] = ['gold', 'wood', 'stone'];

    for (let i = 0; i < resourceTypes.length; i++) {
      const resourceType = resourceTypes[i];
      const amount = resources[resourceType];

      // Icon width
      if (showIcons) {
        totalWidth += iconSize + 4;
      }

      // Text width (approximate)
      const textWidth = amount.toString().length * (fontSize * 0.6);
      totalWidth += textWidth;

      // Spacing between resources (except for the last one)
      if (i < resourceTypes.length - 1) {
        totalWidth += spacing;
      }
    }

    return Math.ceil(totalWidth);
  }
}