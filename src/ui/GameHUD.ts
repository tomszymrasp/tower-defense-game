/**
 * Main game HUD component that displays health, resources, wave info, and controls
 */

import { UIComponent, UIComponentOptions } from './UIComponent';
import { Renderer } from '../rendering/Renderer';
import { Resources } from '../resources/Resources';
import { Vector2D } from '../utils/Vector2D';

export interface GameHUDState {
  playerHealth: number;
  maxHealth: number;
  resources: Resources;
  currentWave: number;
  totalWaves: number;
  waveProgress: number;
  activeEnemies: number;
  isPaused: boolean;
}

export interface GameHUDOptions extends UIComponentOptions {
  fontSize?: number;
  textColor?: string;
  healthColor?: string;
  lowHealthColor?: string;
  waveColor?: string;
  progressBarColor?: string;
  progressBarBgColor?: string;
}

/**
 * Main HUD component for displaying game status information
 */
export class GameHUD extends UIComponent {
  private fontSize: number;
  private textColor: string;
  private healthColor: string;
  private lowHealthColor: string;
  private waveColor: string;
  private progressBarColor: string;
  private progressBarBgColor: string;
  private state: GameHUDState;

  // Layout constants
  private static readonly SECTION_SPACING = 20;
  private static readonly PROGRESS_BAR_HEIGHT = 8;
  private static readonly HEALTH_BAR_HEIGHT = 12;

  constructor(options: GameHUDOptions) {
    super(options);
    
    this.fontSize = options.fontSize ?? 16;
    this.textColor = options.textColor ?? '#ffffff';
    this.healthColor = options.healthColor ?? '#4CAF50';
    this.lowHealthColor = options.lowHealthColor ?? '#f44336';
    this.waveColor = options.waveColor ?? '#2196F3';
    this.progressBarColor = options.progressBarColor ?? '#FFC107';
    this.progressBarBgColor = options.progressBarBgColor ?? '#333333';
    
    // Initialize with default state
    this.state = {
      playerHealth: 100,
      maxHealth: 100,
      resources: { gold: 100, wood: 50, stone: 25 },
      currentWave: 1,
      totalWaves: 5,
      waveProgress: 0,
      activeEnemies: 0,
      isPaused: false
    };
  }

  /**
   * Update the HUD state
   */
  public updateState(newState: Partial<GameHUDState>): void {
    this.state = { ...this.state, ...newState };
  }

  /**
   * Get current HUD state
   */
  public getState(): GameHUDState {
    return { ...this.state };
  }

  /**
   * Render the HUD content
   */
  protected renderContent(renderer: Renderer): void {
    const contentArea = this.getContentArea();
    let currentY = contentArea.y;

    // Render health section
    currentY = this.renderHealthSection(renderer, contentArea.x, currentY, contentArea.width);
    currentY += GameHUD.SECTION_SPACING;

    // Render resources section
    currentY = this.renderResourcesSection(renderer, contentArea.x, currentY, contentArea.width);
    currentY += GameHUD.SECTION_SPACING;

    // Render wave information section
    currentY = this.renderWaveSection(renderer, contentArea.x, currentY, contentArea.width);

    // Render pause indicator if paused
    if (this.state.isPaused) {
      this.renderPauseIndicator(renderer, contentArea);
    }
  }

  /**
   * Render player health section
   */
  private renderHealthSection(renderer: Renderer, x: number, y: number, width: number): number {
    const healthPercent = this.state.playerHealth / this.state.maxHealth;
    const isLowHealth = healthPercent < 0.3;
    const healthColor = isLowHealth ? this.lowHealthColor : this.healthColor;

    // Health label
    renderer.drawText('Health:', { x, y: y + this.fontSize }, {
      font: `${this.fontSize}px Arial`,
      fillColor: this.textColor,
      textAlign: 'left'
    });

    // Health value
    const healthText = `${this.state.playerHealth}/${this.state.maxHealth}`;
    const healthTextX = x + 80;
    renderer.drawText(healthText, { x: healthTextX, y: y + this.fontSize }, {
      font: `${this.fontSize}px Arial`,
      fillColor: healthColor,
      textAlign: 'left'
    });

    // Health bar
    const barY = y + this.fontSize + 4;
    const barWidth = Math.min(200, width - 20);
    
    // Background
    renderer.drawRect({ x, y: barY }, barWidth, GameHUD.HEALTH_BAR_HEIGHT, {
      fillColor: this.progressBarBgColor
    });

    // Health fill
    const fillWidth = barWidth * healthPercent;
    if (fillWidth > 0) {
      renderer.drawRect({ x, y: barY }, fillWidth, GameHUD.HEALTH_BAR_HEIGHT, {
        fillColor: healthColor
      });
    }

    // Border
    renderer.drawRect({ x, y: barY }, barWidth, GameHUD.HEALTH_BAR_HEIGHT, {
      strokeColor: this.textColor,
      lineWidth: 1
    });

    return barY + GameHUD.HEALTH_BAR_HEIGHT;
  }

  /**
   * Render resources section
   */
  private renderResourcesSection(renderer: Renderer, x: number, y: number, width: number): number {
    // Resources label
    renderer.drawText('Resources:', { x, y: y + this.fontSize }, {
      font: `${this.fontSize}px Arial`,
      fillColor: this.textColor,
      textAlign: 'left'
    });

    // Resource values
    const resourceY = y + this.fontSize + 4;
    let currentX = x;

    // Gold
    renderer.drawText('🪙', { x: currentX, y: resourceY + this.fontSize }, {
      font: `${this.fontSize}px Arial`,
      fillColor: '#FFD700',
      textAlign: 'left'
    });
    currentX += 25;
    
    renderer.drawText(this.state.resources.gold.toString(), { x: currentX, y: resourceY + this.fontSize }, {
      font: `${this.fontSize}px Arial`,
      fillColor: '#FFD700',
      textAlign: 'left'
    });
    currentX += 60;

    // Wood
    renderer.drawText('🪵', { x: currentX, y: resourceY + this.fontSize }, {
      font: `${this.fontSize}px Arial`,
      fillColor: '#8B4513',
      textAlign: 'left'
    });
    currentX += 25;
    
    renderer.drawText(this.state.resources.wood.toString(), { x: currentX, y: resourceY + this.fontSize }, {
      font: `${this.fontSize}px Arial`,
      fillColor: '#8B4513',
      textAlign: 'left'
    });
    currentX += 60;

    // Stone
    renderer.drawText('🪨', { x: currentX, y: resourceY + this.fontSize }, {
      font: `${this.fontSize}px Arial`,
      fillColor: '#808080',
      textAlign: 'left'
    });
    currentX += 25;
    
    renderer.drawText(this.state.resources.stone.toString(), { x: currentX, y: resourceY + this.fontSize }, {
      font: `${this.fontSize}px Arial`,
      fillColor: '#808080',
      textAlign: 'left'
    });

    return resourceY + this.fontSize;
  }

  /**
   * Render wave information section
   */
  private renderWaveSection(renderer: Renderer, x: number, y: number, width: number): number {
    // Wave label
    const waveText = `Wave ${this.state.currentWave}/${this.state.totalWaves}`;
    renderer.drawText(waveText, { x, y: y + this.fontSize }, {
      font: `${this.fontSize}px Arial`,
      fillColor: this.waveColor,
      textAlign: 'left'
    });

    // Enemies remaining
    const enemiesText = `Enemies: ${this.state.activeEnemies}`;
    const enemiesX = x + 120;
    renderer.drawText(enemiesText, { x: enemiesX, y: y + this.fontSize }, {
      font: `${this.fontSize}px Arial`,
      fillColor: this.textColor,
      textAlign: 'left'
    });

    // Wave progress bar
    const progressY = y + this.fontSize + 4;
    const progressWidth = Math.min(250, width - 20);
    
    // Background
    renderer.drawRect({ x, y: progressY }, progressWidth, GameHUD.PROGRESS_BAR_HEIGHT, {
      fillColor: this.progressBarBgColor
    });

    // Progress fill
    const fillWidth = progressWidth * this.state.waveProgress;
    if (fillWidth > 0) {
      renderer.drawRect({ x, y: progressY }, fillWidth, GameHUD.PROGRESS_BAR_HEIGHT, {
        fillColor: this.progressBarColor
      });
    }

    // Border
    renderer.drawRect({ x, y: progressY }, progressWidth, GameHUD.PROGRESS_BAR_HEIGHT, {
      strokeColor: this.textColor,
      lineWidth: 1
    });

    return progressY + GameHUD.PROGRESS_BAR_HEIGHT;
  }

  /**
   * Render pause indicator
   */
  private renderPauseIndicator(renderer: Renderer, contentArea: { x: number; y: number; width: number; height: number }): void {
    const pauseText = 'PAUSED';
    const pauseX = contentArea.x + contentArea.width - 80;
    const pauseY = contentArea.y + this.fontSize;

    // Background for pause text
    renderer.drawRect({ x: pauseX - 10, y: pauseY - this.fontSize }, 80, this.fontSize + 8, {
      fillColor: 'rgba(255, 0, 0, 0.8)'
    });

    renderer.drawText(pauseText, { x: pauseX, y: pauseY }, {
      font: `bold ${this.fontSize}px Arial`,
      fillColor: '#ffffff',
      textAlign: 'left'
    });
  }

  /**
   * Calculate required height for the HUD
   */
  public static calculateRequiredHeight(fontSize: number = 16): number {
    const sectionHeight = fontSize + 16; // Text + spacing/bars
    const numSections = 3; // Health, Resources, Wave
    const sectionSpacing = GameHUD.SECTION_SPACING;
    const padding = 16; // Top and bottom padding

    return (sectionHeight * numSections) + (sectionSpacing * (numSections - 1)) + padding;
  }
}