import { BaseGameEntity, GameEntity } from './GameEntity';
import { Vector2D } from '../utils/Vector2D';
import { ResourceCost } from '../resources/Resources';
import { Enemy } from './Enemy';

/**
 * Tower types available in the game
 */
export enum TowerType {
  ARCHER_TOWER = 'archer',
  CANNON_TOWER = 'cannon',
  MAGIC_TOWER = 'magic',
  BALLISTA_TOWER = 'ballista'
}

/**
 * Tower statistics interface
 */
export interface TowerStats {
  damage: number;
  range: number;
  attackSpeed: number; // attacks per second
  cost: ResourceCost;
  maxLevel: number;
}

/**
 * Tower configuration for different types
 */
export interface TowerConfig {
  [TowerType.ARCHER_TOWER]: TowerStats;
  [TowerType.CANNON_TOWER]: TowerStats;
  [TowerType.MAGIC_TOWER]: TowerStats;
  [TowerType.BALLISTA_TOWER]: TowerStats;
}

/**
 * Default tower configurations
 */
export const TOWER_CONFIGS: TowerConfig = {
  [TowerType.ARCHER_TOWER]: {
    damage: 15,
    range: 80,
    attackSpeed: 2.0,
    cost: { gold: 20, wood: 10 },
    maxLevel: 3
  },
  [TowerType.CANNON_TOWER]: {
    damage: 40,
    range: 100,
    attackSpeed: 0.8,
    cost: { gold: 50, stone: 20 },
    maxLevel: 3
  },
  [TowerType.MAGIC_TOWER]: {
    damage: 25,
    range: 90,
    attackSpeed: 1.5,
    cost: { gold: 40, wood: 15, stone: 10 },
    maxLevel: 3
  },
  [TowerType.BALLISTA_TOWER]: {
    damage: 60,
    range: 120,
    attackSpeed: 0.5,
    cost: { gold: 80, wood: 30, stone: 15 },
    maxLevel: 3
  }
};

/**
 * Tower placement validation result
 */
export interface TowerPlacementResult {
  valid: boolean;
  reason?: string;
}

/**
 * Tower entity class
 */
export class Tower extends BaseGameEntity {
  public readonly type: TowerType;
  public level: number;
  public damage: number;
  public range: number;
  public attackSpeed: number;
  public cost: ResourceCost;
  public maxLevel: number;
  public target: Enemy | null;
  public lastAttackTime: number;
  
  // Store base stats for scaling calculations
  private readonly baseDamage: number;
  private readonly baseRange: number;
  private readonly baseAttackSpeed: number;

  constructor(id: string, position: Vector2D, type: TowerType, level: number = 1) {
    super(id, position);
    
    this.type = type;
    this.level = level;
    this.target = null;
    this.lastAttackTime = 0;

    // Initialize stats from configuration
    const config = TOWER_CONFIGS[type];
    this.baseDamage = config.damage;
    this.baseRange = config.range;
    this.baseAttackSpeed = config.attackSpeed;
    this.cost = { ...config.cost };
    this.maxLevel = config.maxLevel;

    // Initialize current stats and apply level scaling
    this.damage = this.baseDamage;
    this.range = this.baseRange;
    this.attackSpeed = this.baseAttackSpeed;
    this.applyLevelScaling();
  }

  /**
   * Apply level-based stat scaling
   */
  private applyLevelScaling(): void {
    if (this.level > 1) {
      const scaleFactor = 1 + (this.level - 1) * 0.5; // 50% increase per level
      const rangeFactor = 1 + (this.level - 1) * 0.2; // 20% range increase per level
      const speedFactor = 1 + (this.level - 1) * 0.3; // 30% speed increase per level
      
      this.damage = Math.floor(this.baseDamage * scaleFactor);
      this.range = Math.floor(this.baseRange * rangeFactor);
      this.attackSpeed = this.baseAttackSpeed * speedFactor;
    }
  }

  /**
   * Check if tower can attack (cooldown check)
   */
  canAttack(currentTime: number): boolean {
    // If tower has never attacked, it can attack immediately
    if (this.lastAttackTime === 0) {
      return true;
    }
    
    const attackCooldown = 1000 / this.attackSpeed; // Convert to milliseconds
    return currentTime - this.lastAttackTime >= attackCooldown;
  }

  /**
   * Set the last attack time
   */
  setLastAttackTime(time: number): void {
    this.lastAttackTime = time;
  }

  /**
   * Check if enemy is in range
   */
  isInRange(enemy: Enemy): boolean {
    const distance = this.getDistanceTo(enemy.position);
    return distance <= this.range;
  }

  /**
   * Calculate distance to a position
   */
  private getDistanceTo(position: Vector2D): number {
    const dx = this.position.x - position.x;
    const dy = this.position.y - position.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Get tower information for UI display
   */
  getInfo(): TowerInfo {
    return {
      id: this.id,
      type: this.type,
      level: this.level,
      maxLevel: this.maxLevel,
      damage: this.damage,
      range: this.range,
      attackSpeed: this.attackSpeed,
      position: { ...this.position },
      hasTarget: this.target !== null
    };
  }

  /**
   * Check if tower can be upgraded
   */
  canUpgrade(): boolean {
    return this.level < this.maxLevel;
  }

  /**
   * Get upgrade cost for next level
   */
  getUpgradeCost(): ResourceCost | null {
    if (!this.canUpgrade()) {
      return null;
    }

    const baseCost = TOWER_CONFIGS[this.type].cost;
    const multiplier = Math.pow(1.5, this.level); // Cost increases by 50% per level

    return {
      gold: baseCost.gold ? Math.floor(baseCost.gold * multiplier) : undefined,
      wood: baseCost.wood ? Math.floor(baseCost.wood * multiplier) : undefined,
      stone: baseCost.stone ? Math.floor(baseCost.stone * multiplier) : undefined
    };
  }

  /**
   * Upgrade the tower to the next level
   * Returns true if upgrade was successful, false otherwise
   */
  upgrade(): boolean {
    if (!this.canUpgrade()) {
      return false;
    }

    this.level++;
    this.applyLevelScaling();
    return true;
  }

  /**
   * Get upgrade preview - shows what stats would be after upgrade
   */
  getUpgradePreview(): TowerUpgradePreview | null {
    if (!this.canUpgrade()) {
      return null;
    }

    const nextLevel = this.level + 1;
    const config = TOWER_CONFIGS[this.type];
    
    // Calculate stats for next level
    const scaleFactor = 1 + (nextLevel - 1) * 0.5;
    const rangeFactor = 1 + (nextLevel - 1) * 0.2;
    const speedFactor = 1 + (nextLevel - 1) * 0.3;

    const previewDamage = Math.floor(config.damage * scaleFactor);
    const previewRange = Math.floor(config.range * rangeFactor);
    const previewAttackSpeed = config.attackSpeed * speedFactor;

    return {
      nextLevel,
      currentStats: {
        damage: this.damage,
        range: this.range,
        attackSpeed: this.attackSpeed
      },
      upgradedStats: {
        damage: previewDamage,
        range: previewRange,
        attackSpeed: previewAttackSpeed
      },
      improvements: {
        damage: previewDamage - this.damage,
        range: previewRange - this.range,
        attackSpeed: previewAttackSpeed - this.attackSpeed
      },
      cost: this.getUpgradeCost()!
    };
  }
}

/**
 * Tower information interface for UI
 */
export interface TowerInfo {
  id: string;
  type: TowerType;
  level: number;
  maxLevel: number;
  damage: number;
  range: number;
  attackSpeed: number;
  position: Vector2D;
  hasTarget: boolean;
}

/**
 * Tower upgrade preview interface
 */
export interface TowerUpgradePreview {
  nextLevel: number;
  currentStats: {
    damage: number;
    range: number;
    attackSpeed: number;
  };
  upgradedStats: {
    damage: number;
    range: number;
    attackSpeed: number;
  };
  improvements: {
    damage: number;
    range: number;
    attackSpeed: number;
  };
  cost: ResourceCost;
}

/**
 * Tower upgrade result interface
 */
export interface TowerUpgradeResult {
  success: boolean;
  reason?: string;
  newLevel?: number;
}

/**
 * Tower factory for creating different tower types
 */
export class TowerFactory {
  private static idCounter = 0;

  /**
   * Create a new tower of specified type
   */
  static createTower(position: Vector2D, type: TowerType, level: number = 1): Tower {
    const id = `tower_${++this.idCounter}`;
    return new Tower(id, position, type, level);
  }

  /**
   * Get tower configuration for a specific type
   */
  static getTowerConfig(type: TowerType): TowerStats {
    return { ...TOWER_CONFIGS[type] };
  }

  /**
   * Get all available tower types
   */
  static getAvailableTowerTypes(): TowerType[] {
    return Object.values(TowerType);
  }

  /**
   * Validate tower type
   */
  static isValidTowerType(type: string): type is TowerType {
    return Object.values(TowerType).includes(type as TowerType);
  }
}