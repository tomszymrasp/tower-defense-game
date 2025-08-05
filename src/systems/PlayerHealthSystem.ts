/**
 * Player health system for Medieval Tower Defense
 * Manages player health, damage from escaped enemies, and game over conditions
 */

export interface PlayerHealthConfig {
  maxHealth?: number;
  healthPerEscapedEnemy?: number;
}

export interface PlayerHealthEvents {
  onHealthChanged: (currentHealth: number, maxHealth: number) => void;
  onGameOver: () => void;
  onHealthCritical: (healthPercentage: number) => void;
}

/**
 * PlayerHealthSystem manages the player's health and game over conditions
 */
export class PlayerHealthSystem {
  private maxHealth: number;
  private currentHealth: number;
  private healthPerEscapedEnemy: number;
  private events: Partial<PlayerHealthEvents> = {};
  private isGameOver: boolean = false;

  constructor(config: PlayerHealthConfig = {}) {
    this.maxHealth = config.maxHealth || 20;
    this.currentHealth = this.maxHealth;
    this.healthPerEscapedEnemy = config.healthPerEscapedEnemy || 1;
  }

  /**
   * Register event listeners
   */
  on<K extends keyof PlayerHealthEvents>(event: K, callback: PlayerHealthEvents[K]): void {
    this.events[event] = callback;
  }

  /**
   * Get current health
   */
  getCurrentHealth(): number {
    return this.currentHealth;
  }

  /**
   * Get maximum health
   */
  getMaxHealth(): number {
    return this.maxHealth;
  }

  /**
   * Get health percentage (0-1)
   */
  getHealthPercentage(): number {
    return this.maxHealth > 0 ? this.currentHealth / this.maxHealth : 0;
  }

  /**
   * Check if game is over
   */
  isGameOverState(): boolean {
    return this.isGameOver;
  }

  /**
   * Damage player health when an enemy escapes
   */
  onEnemyEscaped(): void {
    if (this.isGameOver) {
      return;
    }

    this.currentHealth = Math.max(0, this.currentHealth - this.healthPerEscapedEnemy);

    // Emit health changed event
    if (this.events.onHealthChanged) {
      this.events.onHealthChanged(this.currentHealth, this.maxHealth);
    }

    // Check for critical health (below 25%)
    const healthPercentage = this.getHealthPercentage();
    if (healthPercentage <= 0.25 && healthPercentage > 0 && this.events.onHealthCritical) {
      this.events.onHealthCritical(healthPercentage);
    }

    // Check for game over
    if (this.currentHealth <= 0) {
      this.triggerGameOver();
    }
  }

  /**
   * Heal player (for special abilities or wave completion bonuses)
   */
  heal(amount: number): void {
    if (this.isGameOver) {
      return;
    }

    const oldHealth = this.currentHealth;
    this.currentHealth = Math.min(this.maxHealth, this.currentHealth + amount);

    // Only emit event if health actually changed
    if (this.currentHealth !== oldHealth && this.events.onHealthChanged) {
      this.events.onHealthChanged(this.currentHealth, this.maxHealth);
    }
  }

  /**
   * Set health to specific value (useful for testing)
   */
  setHealth(health: number): void {
    const oldHealth = this.currentHealth;
    this.currentHealth = Math.max(0, Math.min(this.maxHealth, health));

    if (this.currentHealth !== oldHealth && this.events.onHealthChanged) {
      this.events.onHealthChanged(this.currentHealth, this.maxHealth);
    }

    if (this.currentHealth <= 0 && !this.isGameOver) {
      this.triggerGameOver();
    }
  }

  /**
   * Trigger game over state
   */
  private triggerGameOver(): void {
    if (this.isGameOver) {
      return;
    }

    this.isGameOver = true;
    if (this.events.onGameOver) {
      this.events.onGameOver();
    }
  }

  /**
   * Reset health system to initial state
   */
  reset(config: PlayerHealthConfig = {}): void {
    this.maxHealth = config.maxHealth || 20;
    this.currentHealth = this.maxHealth;
    this.healthPerEscapedEnemy = config.healthPerEscapedEnemy || 1;
    this.isGameOver = false;

    // Emit health changed event
    if (this.events.onHealthChanged) {
      this.events.onHealthChanged(this.currentHealth, this.maxHealth);
    }
  }

  /**
   * Get health status information
   */
  getHealthStatus(): {
    current: number;
    max: number;
    percentage: number;
    isGameOver: boolean;
    isCritical: boolean;
  } {
    const percentage = this.getHealthPercentage();
    return {
      current: this.currentHealth,
      max: this.maxHealth,
      percentage,
      isGameOver: this.isGameOver,
      isCritical: percentage <= 0.25 && percentage > 0
    };
  }

  /**
   * Register callback for health changed events (for GameController integration)
   */
  public onHealthChanged(callback: (health: number) => void): void {
    this.on('onHealthChanged', (currentHealth: number) => {
      callback(currentHealth);
    });
  }
}