/**
 * Resource types available in the game
 */
export interface Resources {
  gold: number;
  wood: number;
  stone: number;
}

/**
 * Resource cost interface for actions like building towers or upgrades
 */
export interface ResourceCost {
  gold?: number;
  wood?: number;
  stone?: number;
}

/**
 * Resource reward interface for defeating enemies or completing waves
 */
export interface ResourceReward {
  gold?: number;
  wood?: number;
  stone?: number;
}

/**
 * Result of resource validation operations
 */
export interface ResourceValidationResult {
  valid: boolean;
  missingResources?: Partial<Resources>;
}
/**
 * Re
sourceManager class for managing game resources
 */
export class ResourceManager {
  private resources: Resources;

  constructor(initialResources: Resources = { gold: 100, wood: 50, stone: 25 }) {
    this.resources = { ...initialResources };
  }

  /**
   * Get current resources
   */
  getResources(): Resources {
    return { ...this.resources };
  }

  /**
   * Get specific resource amount
   */
  getResource(type: keyof Resources): number {
    return this.resources[type];
  }

  /**
   * Add resources to the current pool
   */
  addResources(reward: ResourceReward): void {
    if (reward.gold) this.resources.gold += reward.gold;
    if (reward.wood) this.resources.wood += reward.wood;
    if (reward.stone) this.resources.stone += reward.stone;
  }

  /**
   * Subtract resources from the current pool
   * Returns true if successful, false if insufficient resources
   */
  subtractResources(cost: ResourceCost): boolean {
    if (!this.canAfford(cost)) {
      return false;
    }

    if (cost.gold) this.resources.gold -= cost.gold;
    if (cost.wood) this.resources.wood -= cost.wood;
    if (cost.stone) this.resources.stone -= cost.stone;

    return true;
  }

  /**
   * Check if player can afford a specific cost
   */
  canAfford(cost: ResourceCost): boolean {
    const validation = this.validateResourceCost(cost);
    return validation.valid;
  }

  /**
   * Validate resource cost and return detailed information
   */
  validateResourceCost(cost: ResourceCost): ResourceValidationResult {
    const missingResources: Partial<Resources> = {};
    let valid = true;

    if (cost.gold && this.resources.gold < cost.gold) {
      missingResources.gold = cost.gold - this.resources.gold;
      valid = false;
    }

    if (cost.wood && this.resources.wood < cost.wood) {
      missingResources.wood = cost.wood - this.resources.wood;
      valid = false;
    }

    if (cost.stone && this.resources.stone < cost.stone) {
      missingResources.stone = cost.stone - this.resources.stone;
      valid = false;
    }

    return {
      valid,
      missingResources: valid ? undefined : missingResources
    };
  }

  /**
   * Set resources to specific values (useful for testing or cheats)
   */
  setResources(resources: Resources): void {
    this.resources = { ...resources };
  }

  /**
   * Reset resources to initial values
   */
  reset(initialResources: Resources = { gold: 100, wood: 50, stone: 25 }): void {
    this.resources = { ...initialResources };
  }
}