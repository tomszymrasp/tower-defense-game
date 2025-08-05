import { BaseComponent, ComponentType } from './Component';

/**
 * Health component for entities that can take damage
 */
export class HealthComponent extends BaseComponent {
  public readonly type = ComponentType.HEALTH;
  
  private currentHealth: number;
  private maxHealth: number;
  private armor: number;
  private isAlive: boolean = true;

  constructor(maxHealth: number, armor: number = 0) {
    super();
    this.maxHealth = Math.max(1, maxHealth);
    this.currentHealth = this.maxHealth;
    this.armor = Math.max(0, armor);
  }

  /**
   * Take damage and apply armor reduction
   */
  takeDamage(damage: number): number {
    if (!this.isAlive || damage <= 0) return 0;

    // Apply armor reduction (armor reduces damage by percentage)
    const armorReduction = Math.min(this.armor * 0.01, 0.75); // Max 75% reduction
    const actualDamage = Math.max(1, Math.floor(damage * (1 - armorReduction)));
    
    this.currentHealth = Math.max(0, this.currentHealth - actualDamage);
    
    if (this.currentHealth <= 0) {
      this.isAlive = false;
    }

    return actualDamage;
  }

  /**
   * Heal the entity
   */
  heal(amount: number): void {
    if (!this.isAlive || amount <= 0) return;
    
    this.currentHealth = Math.min(this.maxHealth, this.currentHealth + amount);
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
   * Get armor value
   */
  getArmor(): number {
    return this.armor;
  }

  /**
   * Set armor value
   */
  setArmor(armor: number): void {
    this.armor = Math.max(0, armor);
  }

  /**
   * Check if entity is alive
   */
  isEntityAlive(): boolean {
    return this.isAlive;
  }

  /**
   * Set maximum health (also heals to full if current health is higher)
   */
  setMaxHealth(maxHealth: number): void {
    this.maxHealth = Math.max(1, maxHealth);
    if (this.currentHealth > this.maxHealth) {
      this.currentHealth = this.maxHealth;
    }
  }

  /**
   * Revive entity with specified health
   */
  revive(health?: number): void {
    this.isAlive = true;
    this.currentHealth = health !== undefined ? Math.min(health, this.maxHealth) : this.maxHealth;
  }

  /**
   * Kill entity instantly
   */
  kill(): void {
    this.currentHealth = 0;
    this.isAlive = false;
  }

  /**
   * Update health component (can be used for regeneration effects)
   */
  update(_deltaTime: number): void {
    // Base implementation does nothing
    // Can be extended for regeneration or other time-based health effects
  }
}