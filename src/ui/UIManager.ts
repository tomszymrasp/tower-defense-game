/**
 * UI Manager for handling all UI components and their interactions
 */

import { UIComponent } from './UIComponent';
import { ResourceDisplay } from './ResourceDisplay';
import { GameHUD, GameHUDState } from './GameHUD';
import { TowerSelectionMenu } from './TowerSelectionMenu';
import { PauseMenu } from './PauseMenu';
import { TowerInteractionUI } from './TowerInteractionUI';
import { Renderer } from '../rendering/Renderer';
import { Resources, ResourceCost, ResourceManager } from '../resources/Resources';
import { TowerType, Tower, TowerUpgradePreview } from '../entities/Tower';
import { Vector2D } from '../utils/Vector2D';

export interface UIManagerOptions {
  canvasWidth: number;
  canvasHeight: number;
}

/**
 * Manages all UI components and their rendering/updates
 */
export class UIManager {
  private components: Map<string, UIComponent>;
  private resourceDisplay: ResourceDisplay | null;
  private gameHUD: GameHUD | null;
  private towerSelectionMenu: TowerSelectionMenu | null;
  private pauseMenu: PauseMenu | null;
  private towerInteractionUI: TowerInteractionUI | null;
  private canvasWidth: number;
  private canvasHeight: number;

  // Callbacks
  private onTowerSelected?: (towerType: TowerType) => void;
  private onPauseMenuAction?: (action: string) => void;
  private onTowerUpgrade?: (towerId: string) => void;
  private onTowerSell?: (towerId: string) => void;

  constructor(options: UIManagerOptions) {
    this.components = new Map();
    this.resourceDisplay = null;
    this.gameHUD = null;
    this.towerSelectionMenu = null;
    this.pauseMenu = null;
    this.towerInteractionUI = null;
    this.canvasWidth = options.canvasWidth;
    this.canvasHeight = options.canvasHeight;
  }

  /**
   * Initialize the UI with default components
   */
  public initialize(resourceManager: ResourceManager): void {
    this.createResourceDisplay(resourceManager.getResources());
    this.createGameHUD();
    this.createPauseMenu();
  }

  /**
   * Create and add the resource display component
   */
  private createResourceDisplay(initialResources: Resources): void {
    const displayWidth = ResourceDisplay.calculateRequiredWidth(initialResources, {
      fontSize: 18,
      showIcons: true,
      spacing: 15
    });

    this.resourceDisplay = new ResourceDisplay({
      position: { x: 10, y: 10 },
      width: displayWidth,
      height: 40,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      borderColor: '#8B4513',
      borderWidth: 2,
      padding: 8,
      fontSize: 18,
      textColor: '#FFD700',
      spacing: 15,
      showIcons: true
    });

    this.resourceDisplay.updateResources(initialResources);
    this.addComponent('resourceDisplay', this.resourceDisplay);
  }

  /**
   * Create and add the main game HUD
   */
  private createGameHUD(): void {
    const hudHeight = GameHUD.calculateRequiredHeight(16);
    
    this.gameHUD = new GameHUD({
      position: { x: 10, y: 60 }, // Below resource display
      width: 400,
      height: hudHeight,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      borderColor: '#8B4513',
      borderWidth: 2,
      padding: 8,
      fontSize: 16,
      textColor: '#ffffff',
      healthColor: '#4CAF50',
      lowHealthColor: '#f44336',
      waveColor: '#2196F3',
      progressBarColor: '#FFC107',
      progressBarBgColor: '#333333'
    });

    this.addComponent('gameHUD', this.gameHUD);
  }

  /**
   * Create and add the pause menu
   */
  private createPauseMenu(): void {
    this.pauseMenu = new PauseMenu({
      position: { x: 0, y: 0 },
      width: this.canvasWidth,
      height: this.canvasHeight,
      visible: false,
      fontSize: 16,
      titleFontSize: 32,
      textColor: '#ffffff',
      titleColor: '#FFD700',
      buttonColor: '#4CAF50',
      buttonHoverColor: '#66BB6A',
      buttonTextColor: '#ffffff',
      overlayColor: 'rgba(0, 0, 0, 0.8)'
    });

    // Set up pause menu callbacks
    this.pauseMenu.onButtonClicked((buttonId: string) => {
      if (this.onPauseMenuAction) {
        this.onPauseMenuAction(buttonId);
      }
    });

    this.addComponent('pauseMenu', this.pauseMenu);
  }

  /**
   * Add a UI component
   */
  public addComponent(id: string, component: UIComponent): void {
    this.components.set(id, component);
  }

  /**
   * Remove a UI component
   */
  public removeComponent(id: string): void {
    this.components.delete(id);
    
    // Clear references to specific components when they are removed
    if (id === 'gameHUD') {
      this.gameHUD = null;
    }
    if (id === 'resourceDisplay') {
      this.resourceDisplay = null;
    }
    if (id === 'pauseMenu') {
      this.pauseMenu = null;
    }
    if (id === 'towerSelectionMenu') {
      this.towerSelectionMenu = null;
    }
    if (id === 'towerInteractionUI') {
      this.towerInteractionUI = null;
    }
  }

  /**
   * Get a UI component by ID
   */
  public getComponent<T extends UIComponent>(id: string): T | null {
    return (this.components.get(id) as T) || null;
  }

  /**
   * Update all UI components
   */
  public update(deltaTime: number): void {
    for (const component of this.components.values()) {
      if (component.isVisible()) {
        component.update(deltaTime);
      }
    }
  }

  /**
   * Render all UI components
   */
  public render(renderer: Renderer): void {
    // Save renderer state
    renderer.save();

    // Render UI components in screen space (not world space)
    const viewport = renderer.getViewport();
    renderer.setViewport({ x: 0, y: 0, scale: 1 });

    for (const component of this.components.values()) {
      if (component.isVisible()) {
        component.render(renderer);
      }
    }

    // Restore renderer state
    renderer.setViewport(viewport);
    renderer.restore();
  }

  /**
   * Update resource display with current resources
   */
  public updateResourceDisplay(resources: Resources): void {
    if (this.resourceDisplay) {
      this.resourceDisplay.updateResources(resources);
      
      // Recalculate width if needed
      const newWidth = ResourceDisplay.calculateRequiredWidth(resources, {
        fontSize: 18,
        showIcons: true,
        spacing: 15
      });
      
      // Update component width if it changed significantly
      const currentBounds = this.resourceDisplay.getBounds();
      if (Math.abs(newWidth - currentBounds.width) > 10) {
        this.resourceDisplay.setPosition({ x: 10, y: 10 });
        // Note: We would need to add a setWidth method to UIComponent for this to work
        // For now, we'll recreate the component if width changes significantly
        this.createResourceDisplay(resources);
      }
    }
  }

  /**
   * Show insufficient resources feedback
   */
  public showInsufficientResources(cost: ResourceCost, currentResources: Resources): void {
    if (this.resourceDisplay) {
      this.resourceDisplay.highlightInsufficientResources(cost, currentResources);
    }
  }

  /**
   * Clear insufficient resources feedback
   */
  public clearInsufficientResourcesFeedback(): void {
    if (this.resourceDisplay) {
      this.resourceDisplay.clearInsufficientHighlight();
    }
  }

  /**
   * Handle mouse click events
   */
  public handleClick(position: Vector2D): boolean {
    // Check components in reverse order (top to bottom)
    const components = Array.from(this.components.values()).reverse();
    
    for (const component of components) {
      if (component.isVisible() && component.containsPoint(position)) {
        // Component was clicked - handle it here or return true to indicate handled
        return true;
      }
    }
    
    return false;
  }

  /**
   * Handle mouse hover events
   */
  public handleHover(position: Vector2D): boolean {
    for (const component of this.components.values()) {
      if (component.isVisible() && component.containsPoint(position)) {
        // Component is being hovered - handle it here or return true to indicate handled
        return true;
      }
    }
    
    return false;
  }

  /**
   * Resize UI components when canvas size changes
   */
  public resize(width: number, height: number): void {
    this.canvasWidth = width;
    this.canvasHeight = height;
    
    // Reposition components if needed
    // For now, resource display stays in top-left corner
  }

  /**
   * Get all visible components
   */
  public getVisibleComponents(): UIComponent[] {
    return Array.from(this.components.values()).filter(component => component.isVisible());
  }

  /**
   * Show or hide all UI components
   */
  public setVisible(visible: boolean): void {
    for (const component of this.components.values()) {
      component.setVisible(visible);
    }
  }

  /**
   * Update game HUD state
   */
  public updateGameHUD(state: Partial<GameHUDState>): void {
    if (this.gameHUD) {
      this.gameHUD.updateState(state);
    }
  }

  /**
   * Show tower selection menu at position
   */
  public showTowerSelectionMenu(position: Vector2D, resources: Resources): void {
    if (this.towerSelectionMenu) {
      this.removeComponent('towerSelectionMenu');
    }

    const menuDimensions = TowerSelectionMenu.calculateRequiredDimensions();
    
    // Adjust position to keep menu on screen
    const adjustedX = Math.min(position.x, this.canvasWidth - menuDimensions.width - 10);
    const adjustedY = Math.min(position.y, this.canvasHeight - menuDimensions.height - 10);

    this.towerSelectionMenu = new TowerSelectionMenu({
      position: { x: adjustedX, y: adjustedY },
      width: menuDimensions.width,
      height: menuDimensions.height,
      backgroundColor: 'rgba(0, 0, 0, 0.9)',
      borderColor: '#8B4513',
      borderWidth: 2,
      padding: 10,
      fontSize: 14,
      textColor: '#ffffff',
      headerColor: '#FFD700',
      affordableColor: '#4CAF50',
      unaffordableColor: '#f44336',
      selectedColor: '#2196F3',
      hoverColor: '#FFC107'
    });

    this.towerSelectionMenu.updateResources(resources);
    
    // Set up callbacks
    this.towerSelectionMenu.onTowerSelect((towerType: TowerType) => {
      if (this.onTowerSelected) {
        this.onTowerSelected(towerType);
      }
      this.hideTowerSelectionMenu();
    });

    this.towerSelectionMenu.onClose(() => {
      this.hideTowerSelectionMenu();
    });

    this.addComponent('towerSelectionMenu', this.towerSelectionMenu);
  }

  /**
   * Hide tower selection menu
   */
  public hideTowerSelectionMenu(): void {
    if (this.towerSelectionMenu) {
      this.removeComponent('towerSelectionMenu');
      this.towerSelectionMenu = null;
    }
  }

  /**
   * Show pause menu
   */
  public showPauseMenu(): void {
    if (this.pauseMenu) {
      this.pauseMenu.updateSize(this.canvasWidth, this.canvasHeight);
      this.pauseMenu.show();
    }
  }

  /**
   * Hide pause menu
   */
  public hidePauseMenu(): void {
    if (this.pauseMenu) {
      this.pauseMenu.hide();
    }
  }

  /**
   * Check if pause menu is visible
   */
  public isPauseMenuVisible(): boolean {
    return this.pauseMenu ? this.pauseMenu.isVisible() : false;
  }

  /**
   * Set tower selection callback
   */
  public onTowerSelect(callback: (towerType: TowerType) => void): void {
    this.onTowerSelected = callback;
  }

  /**
   * Set pause menu action callback
   */
  public onPauseMenuActionCallback(callback: (action: string) => void): void {
    this.onPauseMenuAction = callback;
  }

  /**
   * Enhanced click handling with specific component interactions
   */
  public handleClickEnhanced(position: Vector2D): boolean {
    // Handle pause menu clicks first (highest priority)
    if (this.pauseMenu && this.pauseMenu.isVisible()) {
      return this.pauseMenu.handleClick(position);
    }

    // Handle tower interaction UI clicks
    if (this.towerInteractionUI && this.towerInteractionUI.isVisible()) {
      return this.towerInteractionUI.handleClick(position);
    }

    // Handle tower selection menu clicks
    if (this.towerSelectionMenu && this.towerSelectionMenu.isVisible()) {
      return this.towerSelectionMenu.handleClick(position);
    }

    // Handle other UI component clicks
    return this.handleClick(position);
  }

  /**
   * Enhanced hover handling with specific component interactions
   */
  public handleHoverEnhanced(position: Vector2D): boolean {
    // Handle pause menu hover
    if (this.pauseMenu && this.pauseMenu.isVisible()) {
      this.pauseMenu.handleHover(position);
      return true;
    }

    // Handle tower interaction UI hover
    if (this.towerInteractionUI && this.towerInteractionUI.isVisible()) {
      return this.towerInteractionUI.handleHover(position);
    }

    // Handle tower selection menu hover
    if (this.towerSelectionMenu && this.towerSelectionMenu.isVisible()) {
      this.towerSelectionMenu.handleHover(position);
      return true;
    }

    // Handle other UI component hover
    return this.handleHover(position);
  }

  /**
   * Check if any modal UI is currently active
   */
  public isModalActive(): boolean {
    return this.isPauseMenuVisible() || 
           (this.towerSelectionMenu?.isVisible() ?? false) ||
           (this.towerInteractionUI?.isVisible() ?? false);
  }

  /**
   * Get current game HUD state
   */
  public getGameHUDState(): GameHUDState | null {
    return this.gameHUD ? this.gameHUD.getState() : null;
  }

  /**
   * Show tower interaction UI for selected tower
   */
  public showTowerInteractionUI(
    tower: Tower, 
    upgradePreview: TowerUpgradePreview | null = null,
    canAffordUpgrade: boolean = false
  ): void {
    if (this.towerInteractionUI) {
      this.removeComponent('towerInteractionUI');
    }

    const dimensions = TowerInteractionUI.calculateRequiredDimensions(upgradePreview !== null);
    
    // Position the UI to the right side of the screen
    const uiX = this.canvasWidth - dimensions.width - 20;
    const uiY = Math.max(20, Math.min(tower.position.y - dimensions.height / 2, this.canvasHeight - dimensions.height - 20));

    this.towerInteractionUI = new TowerInteractionUI({
      position: { x: uiX, y: uiY },
      width: dimensions.width,
      height: dimensions.height,
      backgroundColor: 'rgba(0, 0, 0, 0.9)',
      borderColor: '#8B4513',
      borderWidth: 2,
      padding: 10,
      fontSize: 14,
      textColor: '#ffffff',
      headerColor: '#FFD700',
      upgradeButtonColor: '#4CAF50',
      upgradeButtonHoverColor: '#66BB6A',
      upgradeButtonDisabledColor: '#666666',
      sellButtonColor: '#f44336',
      sellButtonHoverColor: '#ef5350',
      rangeIndicatorColor: 'rgba(255, 255, 0, 0.3)'
    });

    this.towerInteractionUI.setSelectedTower(tower, upgradePreview, canAffordUpgrade);

    // Set up callbacks
    this.towerInteractionUI.onUpgrade((towerId: string) => {
      if (this.onTowerUpgrade) {
        this.onTowerUpgrade(towerId);
      }
    });

    this.towerInteractionUI.onSell((towerId: string) => {
      if (this.onTowerSell) {
        this.onTowerSell(towerId);
      }
      this.hideTowerInteractionUI();
    });

    this.towerInteractionUI.onClose(() => {
      this.hideTowerInteractionUI();
    });

    this.addComponent('towerInteractionUI', this.towerInteractionUI);
  }

  /**
   * Hide tower interaction UI
   */
  public hideTowerInteractionUI(): void {
    if (this.towerInteractionUI) {
      this.removeComponent('towerInteractionUI');
      this.towerInteractionUI = null;
    }
  }

  /**
   * Update tower interaction UI with new data
   */
  public updateTowerInteractionUI(
    tower: Tower,
    upgradePreview: TowerUpgradePreview | null = null,
    canAffordUpgrade: boolean = false
  ): void {
    if (this.towerInteractionUI) {
      this.towerInteractionUI.setSelectedTower(tower, upgradePreview, canAffordUpgrade);
    }
  }

  /**
   * Check if tower interaction UI is visible
   */
  public isTowerInteractionUIVisible(): boolean {
    return this.towerInteractionUI ? this.towerInteractionUI.isVisible() : false;
  }

  /**
   * Get selected tower from interaction UI
   */
  public getSelectedTower(): Tower | null {
    if (this.towerInteractionUI) {
      const state = this.towerInteractionUI.getState();
      return state.selectedTower;
    }
    return null;
  }

  /**
   * Render tower range indicator
   */
  public renderTowerRangeIndicator(renderer: Renderer): void {
    if (this.towerInteractionUI && this.towerInteractionUI.isVisible()) {
      // Save renderer state
      renderer.save();
      
      // Render range indicator in world space
      this.towerInteractionUI.renderRangeIndicator(renderer);
      
      // Restore renderer state
      renderer.restore();
    }
  }

  /**
   * Set tower upgrade callback
   */
  public onTowerUpgradeCallback(callback: (towerId: string) => void): void {
    this.onTowerUpgrade = callback;
  }

  /**
   * Set tower sell callback
   */
  public onTowerSellCallback(callback: (towerId: string) => void): void {
    this.onTowerSell = callback;
  }
}