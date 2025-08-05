import { UIComponent, UIComponentOptions } from './UIComponent';
import { Renderer } from '../rendering/Renderer';
import { WaveManagerState } from '../systems/WaveManager';

export interface WaveProgressState {
  currentWave: number;
  totalWaves: number;
  waveProgress: number;
  activeEnemies: number;
  waveState: WaveManagerState;
  nextWaveReward?: {
    gold?: number;
    wood?: number;
    stone?: number;
  };
}

export interface WaveProgressIndicatorOptions extends UIComponentOptions {
  fontSize?: number;
  textColor?: string;
  progressBarColor?: string;
  progressBarBgColor?: string;
  completedColor?: string;
  waitingColor?: string;
}

/**
 * WaveProgressIndicator displays current wave status and progress
 */
export class WaveProgressIndicator extends UIComponent {
  private state: WaveProgressState;
  private fontSize: number;
  private textColor: string;
  private progressBarColor: string;
  private progressBarBgColor: string;
  private completedColor: string;
  private waitingColor: string;

  private static readonly PROGRESS_BAR_HEIGHT = 8;
  private static readonly SECTION_SPACING = 15;

  constructor(options: WaveProgressIndicatorOptions) {
    super(options);
    
    this.fontSize = options.fontSize ?? 14;
    this.textColor = options.textColor ?? '#ffffff';
    this.progressBarColor = options.progressBarColor ?? '#FFC107';
    this.progressBarBgColor = options.progressBarBgColor ?? '#333333';
    this.completedColor = options.completedColor ?? '#4CAF50';
    this.waitingColor = options.waitingColor ?? '#2196F3';
    
    // Initialize with default state
    this.state = {
      currentWave: 1,
      totalWaves: 5,
      waveProgress: 0,
      activeEnemies: 0,
      waveState: WaveManagerState.WAITING
    };
  }

  /**
   * Update the wave progress state
   */
  public updateState(newState: Partial<WaveProgressState>): void {
    this.state = { ...this.state, ...newState };
  }

  /**
   * Get current wave progress state
   */
  public getState(): WaveProgressState {
    return { ...this.state };
  }

  /**
   * Render the wave progress indicator content
   */
  protected renderContent(renderer: Renderer): void {
    const contentArea = this.getContentArea();
    let currentY = contentArea.y;

    // Wave title and status
    currentY = this.renderWaveTitle(renderer, contentArea.x, currentY, contentArea.width);
    currentY += WaveProgressIndicator.SECTION_SPACING;

    // Wave progress bar
    currentY = this.renderProgressBar(renderer, contentArea.x, currentY, contentArea.width);
    currentY += WaveProgressIndicator.SECTION_SPACING;

    // Wave status information
    currentY = this.renderWaveStatus(renderer, contentArea.x, currentY, contentArea.width);

    // Next wave reward (if applicable)
    if (this.state.nextWaveReward && this.state.waveState === WaveManagerState.COMPLETED) {
      currentY += WaveProgressIndicator.SECTION_SPACING;
      this.renderNextWaveReward(renderer, contentArea.x, currentY, contentArea.width);
    }
  }

  /**
   * Render wave title and current status
   */
  private renderWaveTitle(renderer: Renderer, x: number, y: number, width: number): number {
    const waveText = `Wave ${this.state.currentWave} of ${this.state.totalWaves}`;
    const statusColor = this.getStatusColor();
    
    renderer.drawText(waveText, { x, y: y + this.fontSize }, {
      font: `bold ${this.fontSize + 2}px Arial`,
      fillColor: statusColor,
      textAlign: 'left'
    });

    // Status text
    const statusText = this.getStatusText();
    const statusX = x + 150;
    renderer.drawText(statusText, { x: statusX, y: y + this.fontSize }, {
      font: `${this.fontSize}px Arial`,
      fillColor: this.textColor,
      textAlign: 'left'
    });

    return y + this.fontSize;
  }

  /**
   * Render wave progress bar
   */
  private renderProgressBar(renderer: Renderer, x: number, y: number, width: number): number {
    const barWidth = Math.min(300, width - 20);
    const barY = y + 4;
    
    // Background
    renderer.drawRect({ x, y: barY }, barWidth, WaveProgressIndicator.PROGRESS_BAR_HEIGHT, {
      fillColor: this.progressBarBgColor
    });

    // Progress fill
    const fillWidth = barWidth * this.state.waveProgress;
    if (fillWidth > 0) {
      const fillColor = this.state.waveState === WaveManagerState.COMPLETED 
        ? this.completedColor 
        : this.progressBarColor;
        
      renderer.drawRect({ x, y: barY }, fillWidth, WaveProgressIndicator.PROGRESS_BAR_HEIGHT, {
        fillColor: fillColor
      });
    }

    // Border
    renderer.drawRect({ x, y: barY }, barWidth, WaveProgressIndicator.PROGRESS_BAR_HEIGHT, {
      strokeColor: this.textColor,
      lineWidth: 1
    });

    // Progress percentage
    const progressPercent = Math.round(this.state.waveProgress * 100);
    const percentText = `${progressPercent}%`;
    const percentX = x + barWidth + 10;
    
    renderer.drawText(percentText, { x: percentX, y: barY + this.fontSize / 2 + 2 }, {
      font: `${this.fontSize - 2}px Arial`,
      fillColor: this.textColor,
      textAlign: 'left'
    });

    return barY + WaveProgressIndicator.PROGRESS_BAR_HEIGHT;
  }

  /**
   * Render wave status information
   */
  private renderWaveStatus(renderer: Renderer, x: number, y: number, width: number): number {
    const statusY = y + this.fontSize;
    
    // Active enemies count
    if (this.state.waveState === WaveManagerState.SPAWNING) {
      const enemiesText = `Enemies Remaining: ${this.state.activeEnemies}`;
      renderer.drawText(enemiesText, { x, y: statusY }, {
        font: `${this.fontSize}px Arial`,
        fillColor: this.textColor,
        textAlign: 'left'
      });
    }

    // Wave completion message
    if (this.state.waveState === WaveManagerState.COMPLETED) {
      const completedText = '✓ Wave Completed!';
      renderer.drawText(completedText, { x, y: statusY }, {
        font: `bold ${this.fontSize}px Arial`,
        fillColor: this.completedColor,
        textAlign: 'left'
      });

      // Next wave preparation
      if (this.state.currentWave < this.state.totalWaves) {
        const nextWaveText = 'Preparing next wave...';
        renderer.drawText(nextWaveText, { x: x + 150, y: statusY }, {
          font: `italic ${this.fontSize - 1}px Arial`,
          fillColor: this.waitingColor,
          textAlign: 'left'
        });
      } else {
        const victoryText = 'All waves completed! Victory!';
        renderer.drawText(victoryText, { x: x + 150, y: statusY }, {
          font: `bold ${this.fontSize}px Arial`,
          fillColor: '#ffd700',
          textAlign: 'left'
        });
      }
    }

    // Waiting for wave start
    if (this.state.waveState === WaveManagerState.WAITING) {
      const waitingText = 'Ready to start wave';
      renderer.drawText(waitingText, { x, y: statusY }, {
        font: `${this.fontSize}px Arial`,
        fillColor: this.waitingColor,
        textAlign: 'left'
      });
    }

    return statusY;
  }

  /**
   * Render next wave reward information
   */
  private renderNextWaveReward(renderer: Renderer, x: number, y: number, width: number): number {
    if (!this.state.nextWaveReward) return y;

    const rewardY = y + this.fontSize;
    
    renderer.drawText('Wave Completion Bonus:', { x, y: rewardY }, {
      font: `${this.fontSize - 1}px Arial`,
      fillColor: this.textColor,
      textAlign: 'left'
    });

    let rewardX = x + 140;
    const reward = this.state.nextWaveReward;

    // Gold reward
    if (reward.gold) {
      renderer.drawText('🪙', { x: rewardX, y: rewardY }, {
        font: `${this.fontSize - 1}px Arial`,
        fillColor: '#FFD700',
        textAlign: 'left'
      });
      rewardX += 15;
      
      renderer.drawText(`+${reward.gold}`, { x: rewardX, y: rewardY }, {
        font: `${this.fontSize - 1}px Arial`,
        fillColor: '#FFD700',
        textAlign: 'left'
      });
      rewardX += 40;
    }

    // Wood reward
    if (reward.wood) {
      renderer.drawText('🪵', { x: rewardX, y: rewardY }, {
        font: `${this.fontSize - 1}px Arial`,
        fillColor: '#8B4513',
        textAlign: 'left'
      });
      rewardX += 15;
      
      renderer.drawText(`+${reward.wood}`, { x: rewardX, y: rewardY }, {
        font: `${this.fontSize - 1}px Arial`,
        fillColor: '#8B4513',
        textAlign: 'left'
      });
      rewardX += 40;
    }

    // Stone reward
    if (reward.stone) {
      renderer.drawText('🪨', { x: rewardX, y: rewardY }, {
        font: `${this.fontSize - 1}px Arial`,
        fillColor: '#808080',
        textAlign: 'left'
      });
      rewardX += 15;
      
      renderer.drawText(`+${reward.stone}`, { x: rewardX, y: rewardY }, {
        font: `${this.fontSize - 1}px Arial`,
        fillColor: '#808080',
        textAlign: 'left'
      });
    }

    return rewardY;
  }

  /**
   * Get status color based on wave state
   */
  private getStatusColor(): string {
    switch (this.state.waveState) {
      case WaveManagerState.WAITING:
        return this.waitingColor;
      case WaveManagerState.SPAWNING:
        return this.progressBarColor;
      case WaveManagerState.COMPLETED:
        return this.completedColor;
      default:
        return this.textColor;
    }
  }

  /**
   * Get status text based on wave state
   */
  private getStatusText(): string {
    switch (this.state.waveState) {
      case WaveManagerState.WAITING:
        return 'Waiting';
      case WaveManagerState.SPAWNING:
        return 'In Progress';
      case WaveManagerState.COMPLETED:
        return 'Completed';
      default:
        return 'Unknown';
    }
  }

  /**
   * Calculate required height for the wave progress indicator
   */
  public static calculateRequiredHeight(fontSize: number = 14): number {
    const titleHeight = fontSize + 2;
    const progressBarHeight = WaveProgressIndicator.PROGRESS_BAR_HEIGHT + 4;
    const statusHeight = fontSize;
    const rewardHeight = fontSize - 1;
    const spacing = WaveProgressIndicator.SECTION_SPACING * 3;
    const padding = 16;

    return titleHeight + progressBarHeight + statusHeight + rewardHeight + spacing + padding;
  }
}