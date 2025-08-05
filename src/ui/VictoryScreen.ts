import { UIComponent, UIComponentOptions } from './UIComponent';
import { Renderer } from '../rendering/Renderer';
import { Vector2D } from '../utils/Vector2D';
import { GameOverStats } from './GameOverScreen';

/**
 * Victory screen events
 */
export interface VictoryScreenEvents {
  onPlayAgain: () => void;
  onReturnToMenu: () => void;
}

export interface VictoryScreenOptions extends UIComponentOptions {
  stats: GameOverStats;
  fontSize?: number;
  titleColor?: string;
  textColor?: string;
  buttonColor?: string;
  buttonHoverColor?: string;
}

/**
 * VictoryScreen displays victory information and celebration
 */
export class VictoryScreen extends UIComponent {
  private stats: GameOverStats;
  private events: Partial<VictoryScreenEvents> = {};
  private fontSize: number;
  private titleColor: string;
  private textColor: string;
  private buttonColor: string;
  private buttonHoverColor: string;
  private playAgainButtonBounds: { x: number; y: number; width: number; height: number } | null = null;
  private menuButtonBounds: { x: number; y: number; width: number; height: number } | null = null;
  private hoveredButton: 'playAgain' | 'menu' | null = null;

  constructor(options: VictoryScreenOptions) {
    super(options);
    this.stats = options.stats;
    this.fontSize = options.fontSize ?? 16;
    this.titleColor = options.titleColor ?? '#ffd700';
    this.textColor = options.textColor ?? '#f4e4bc';
    this.buttonColor = options.buttonColor ?? '#228b22';
    this.buttonHoverColor = options.buttonHoverColor ?? '#32cd32';
  }

  /**
   * Register event listeners
   */
  on<K extends keyof VictoryScreenEvents>(event: K, callback: VictoryScreenEvents[K]): void {
    this.events[event] = callback;
  }

  /**
   * Update victory statistics
   */
  updateStats(stats: GameOverStats): void {
    this.stats = stats;
  }

  /**
   * Handle mouse move for button hover effects
   */
  onMouseMove(point: Vector2D): void {
    this.hoveredButton = null;
    
    if (this.playAgainButtonBounds && this.pointInBounds(point, this.playAgainButtonBounds)) {
      this.hoveredButton = 'playAgain';
    } else if (this.menuButtonBounds && this.pointInBounds(point, this.menuButtonBounds)) {
      this.hoveredButton = 'menu';
    }
  }

  /**
   * Handle mouse click for button interactions
   */
  onMouseClick(point: Vector2D): void {
    if (this.playAgainButtonBounds && this.pointInBounds(point, this.playAgainButtonBounds)) {
      if (this.events.onPlayAgain) {
        this.events.onPlayAgain();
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
   * Render the victory screen content
   */
  protected renderContent(renderer: Renderer): void {
    const contentArea = this.getContentArea();
    const centerX = contentArea.x + contentArea.width / 2;
    let currentY = contentArea.y + 20;

    // Victory title with celebration
    const titleSize = this.fontSize * 2.5;
    renderer.drawText('🏆 VICTORY! 🏆', { x: centerX, y: currentY + titleSize }, {
      font: `bold ${titleSize}px Arial`,
      fillColor: this.titleColor,
      textAlign: 'center'
    });
    currentY += titleSize + 20;

    // Celebration message
    renderer.drawText('Your castle stands strong! The realm is safe!', { x: centerX, y: currentY + this.fontSize }, {
      font: `italic ${this.fontSize + 2}px Arial`,
      fillColor: this.textColor,
      textAlign: 'center'
    });
    currentY += this.fontSize + 30;

    // Victory statistics section
    renderer.drawText('Victory Statistics', { x: centerX, y: currentY + this.fontSize }, {
      font: `bold ${this.fontSize + 2}px Arial`,
      fillColor: this.textColor,
      textAlign: 'center'
    });
    currentY += this.fontSize + 20;

    // Stats with special victory formatting
    const stats = [
      { label: 'Waves Defended:', value: `${this.stats.wavesCompleted}/${this.stats.totalWaves}`, highlight: true },
      { label: 'Enemies Defeated:', value: this.stats.enemiesDefeated.toString() },
      { label: 'Towers Built:', value: this.stats.towersBuilt.toString() },
      { label: 'Final Score:', value: this.stats.finalScore.toString(), highlight: true },
      { label: 'Total Time:', value: this.stats.playTime }
    ];

    for (const stat of stats) {
      const labelX = centerX - 120;
      const valueX = centerX + 120;
      const color = stat.highlight ? this.titleColor : this.textColor;
      
      renderer.drawText(stat.label, { x: labelX, y: currentY + this.fontSize }, {
        font: `${this.fontSize}px Arial`,
        fillColor: this.textColor,
        textAlign: 'left'
      });
      
      renderer.drawText(stat.value, { x: valueX, y: currentY + this.fontSize }, {
        font: `bold ${this.fontSize}px Arial`,
        fillColor: color,
        textAlign: 'right'
      });
      
      currentY += this.fontSize + 8;
    }

    currentY += 30;

    // Victory bonus information
    renderer.drawText('🎉 Victory Bonus: +5000 points! 🎉', { x: centerX, y: currentY + this.fontSize }, {
      font: `bold ${this.fontSize}px Arial`,
      fillColor: this.titleColor,
      textAlign: 'center'
    });
    currentY += this.fontSize + 30;

    // Buttons
    const buttonWidth = 140;
    const buttonHeight = 40;
    const buttonSpacing = 20;
    const totalButtonWidth = (buttonWidth * 2) + buttonSpacing;
    const buttonsStartX = centerX - (totalButtonWidth / 2);

    // Play Again button
    const playAgainX = buttonsStartX;
    const playAgainColor = this.hoveredButton === 'playAgain' ? this.buttonHoverColor : this.buttonColor;
    
    this.playAgainButtonBounds = { x: playAgainX, y: currentY, width: buttonWidth, height: buttonHeight };
    
    renderer.drawRect({ x: playAgainX, y: currentY }, buttonWidth, buttonHeight, {
      fillColor: playAgainColor,
      strokeColor: '#ffffff',
      lineWidth: 2
    });
    
    renderer.drawText('Play Again', { x: playAgainX + buttonWidth / 2, y: currentY + buttonHeight / 2 + this.fontSize / 3 }, {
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
}