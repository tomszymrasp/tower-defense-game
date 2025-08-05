import { UIComponent, UIComponentOptions } from './UIComponent';
import { Renderer } from '../rendering/Renderer';
import { Vector2D } from '../utils/Vector2D';

/**
 * Game over screen statistics
 */
export interface GameOverStats {
  wavesCompleted: number;
  totalWaves: number;
  enemiesDefeated: number;
  towersBuilt: number;
  finalScore: number;
  playTime: string;
}

/**
 * Game over screen events
 */
export interface GameOverScreenEvents {
  onRestartGame: () => void;
  onReturnToMenu: () => void;
}

export interface GameOverScreenOptions extends UIComponentOptions {
  stats: GameOverStats;
  fontSize?: number;
  titleColor?: string;
  textColor?: string;
  buttonColor?: string;
  buttonHoverColor?: string;
}

/**
 * GameOverScreen displays game over information and options
 */
export class GameOverScreen extends UIComponent {
  private stats: GameOverStats;
  private events: Partial<GameOverScreenEvents> = {};
  private fontSize: number;
  private titleColor: string;
  private textColor: string;
  private buttonColor: string;
  private buttonHoverColor: string;
  private restartButtonBounds: { x: number; y: number; width: number; height: number } | null = null;
  private menuButtonBounds: { x: number; y: number; width: number; height: number } | null = null;
  private hoveredButton: 'restart' | 'menu' | null = null;

  constructor(options: GameOverScreenOptions) {
    super(options);
    this.stats = options.stats;
    this.fontSize = options.fontSize ?? 16;
    this.titleColor = options.titleColor ?? '#cc3333';
    this.textColor = options.textColor ?? '#f4e4bc';
    this.buttonColor = options.buttonColor ?? '#228b22';
    this.buttonHoverColor = options.buttonHoverColor ?? '#32cd32';
  }

  /**
   * Register event listeners
   */
  on<K extends keyof GameOverScreenEvents>(event: K, callback: GameOverScreenEvents[K]): void {
    this.events[event] = callback;
  }

  /**
   * Update game over statistics
   */
  updateStats(stats: GameOverStats): void {
    this.stats = stats;
  }

  /**
   * Handle mouse move for button hover effects
   */
  onMouseMove(point: Vector2D): void {
    this.hoveredButton = null;
    
    if (this.restartButtonBounds && this.pointInBounds(point, this.restartButtonBounds)) {
      this.hoveredButton = 'restart';
    } else if (this.menuButtonBounds && this.pointInBounds(point, this.menuButtonBounds)) {
      this.hoveredButton = 'menu';
    }
  }

  /**
   * Handle mouse click for button interactions
   */
  onMouseClick(point: Vector2D): void {
    if (this.restartButtonBounds && this.pointInBounds(point, this.restartButtonBounds)) {
      if (this.events.onRestartGame) {
        this.events.onRestartGame();
      }
    } else if (this.menuButtonBounds && this.pointInBounds(point, this.menuButtonBounds)) {
      if (this.events.onReturnToMenu) {
        this.events.onReturnToMenu();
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
   * Render the game over screen content
   */
  protected renderContent(renderer: Renderer): void {
    const contentArea = this.getContentArea();
    const centerX = contentArea.x + contentArea.width / 2;
    let currentY = contentArea.y + 20;

    // Title
    const titleSize = this.fontSize * 2;
    renderer.drawText('Game Over', { x: centerX, y: currentY + titleSize }, {
      font: `bold ${titleSize}px Arial`,
      fillColor: this.titleColor,
      textAlign: 'center'
    });
    currentY += titleSize + 20;

    // Message
    renderer.drawText('Your castle has fallen to the enemy forces!', { x: centerX, y: currentY + this.fontSize }, {
      font: `italic ${this.fontSize}px Arial`,
      fillColor: this.textColor,
      textAlign: 'center'
    });
    currentY += this.fontSize + 30;

    // Statistics section
    renderer.drawText('Final Statistics', { x: centerX, y: currentY + this.fontSize }, {
      font: `bold ${this.fontSize + 2}px Arial`,
      fillColor: this.textColor,
      textAlign: 'center'
    });
    currentY += this.fontSize + 20;

    // Stats
    const stats = [
      { label: 'Waves Completed:', value: `${this.stats.wavesCompleted}/${this.stats.totalWaves}` },
      { label: 'Enemies Defeated:', value: this.stats.enemiesDefeated.toString() },
      { label: 'Towers Built:', value: this.stats.towersBuilt.toString() },
      { label: 'Final Score:', value: this.stats.finalScore.toString() },
      { label: 'Play Time:', value: this.stats.playTime }
    ];

    for (const stat of stats) {
      const labelX = centerX - 100;
      const valueX = centerX + 100;
      
      renderer.drawText(stat.label, { x: labelX, y: currentY + this.fontSize }, {
        font: `${this.fontSize}px Arial`,
        fillColor: this.textColor,
        textAlign: 'left'
      });
      
      renderer.drawText(stat.value, { x: valueX, y: currentY + this.fontSize }, {
        font: `bold ${this.fontSize}px Arial`,
        fillColor: this.textColor,
        textAlign: 'right'
      });
      
      currentY += this.fontSize + 8;
    }

    currentY += 30;

    // Buttons
    const buttonWidth = 120;
    const buttonHeight = 40;
    const buttonSpacing = 20;
    const totalButtonWidth = (buttonWidth * 2) + buttonSpacing;
    const buttonsStartX = centerX - (totalButtonWidth / 2);

    // Restart button
    const restartX = buttonsStartX;
    const restartColor = this.hoveredButton === 'restart' ? this.buttonHoverColor : this.buttonColor;
    
    this.restartButtonBounds = { x: restartX, y: currentY, width: buttonWidth, height: buttonHeight };
    
    renderer.drawRect({ x: restartX, y: currentY }, buttonWidth, buttonHeight, {
      fillColor: restartColor,
      strokeColor: '#ffffff',
      lineWidth: 2
    });
    
    renderer.drawText('Try Again', { x: restartX + buttonWidth / 2, y: currentY + buttonHeight / 2 + this.fontSize / 3 }, {
      font: `bold ${this.fontSize}px Arial`,
      fillColor: '#ffffff',
      textAlign: 'center'
    });

    // Menu button
    const menuX = buttonsStartX + buttonWidth + buttonSpacing;
    const menuColor = this.hoveredButton === 'menu' ? '#6a6a6a' : '#4a4a4a';
    
    this.menuButtonBounds = { x: menuX, y: currentY, width: buttonWidth, height: buttonHeight };
    
    renderer.drawRect({ x: menuX, y: currentY }, buttonWidth, buttonHeight, {
      fillColor: menuColor,
      strokeColor: '#ffffff',
      lineWidth: 2
    });
    
    renderer.drawText('Main Menu', { x: menuX + buttonWidth / 2, y: currentY + buttonHeight / 2 + this.fontSize / 3 }, {
      font: `bold ${this.fontSize}px Arial`,
      fillColor: '#ffffff',
      textAlign: 'center'
    });
  }

  /**
   * Calculate final score based on stats
   */
  static calculateScore(stats: Omit<GameOverStats, 'finalScore'>): number {
    const waveBonus = stats.wavesCompleted * 1000;
    const enemyBonus = stats.enemiesDefeated * 10;
    const towerBonus = stats.towersBuilt * 50;
    
    return waveBonus + enemyBonus + towerBonus;
  }

  /**
   * Format play time from milliseconds to readable string
   */
  static formatPlayTime(milliseconds: number): string {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }
}