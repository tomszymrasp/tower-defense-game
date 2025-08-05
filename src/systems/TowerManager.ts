import { Tower, TowerType, TowerFactory, TowerPlacementResult, TowerUpgradeResult, TowerUpgradePreview } from '../entities/Tower';
import { GameMap } from '../map/GameMap';
import { ResourceManager, ResourceCost } from '../resources/Resources';
import { Vector2D } from '../utils/Vector2D';
import { CombatSystem, TargetingStrategy, CombatResult } from './CombatSystem';
import { Enemy } from '../entities/Enemy';

/**
 * Tower placement validation reasons
 */
export enum PlacementError {
  INVALID_POSITION = 'Invalid position',
  NOT_BUILDABLE = 'Tile is not buildable',
  INSUFFICIENT_RESOURCES = 'Insufficient resources',
  TOWER_EXISTS = 'Tower already exists at this position',
  OUT_OF_BOUNDS = 'Position is out of map bounds'
}

/**
 * Tower manager for handling tower placement, validation, and management
 */
export class TowerManager {
  private towers: Map<string, Tower>;
  private towerPositions: Map<string, string>; // position key -> tower id
  private combatSystem: CombatSystem;

  constructor(
    private gameMap: GameMap,
    private resourceManager: ResourceManager,
    effectsManager?: any
  ) {
    this.towers = new Map();
    this.towerPositions = new Map();
    
    // Use provided EffectsManager or create a basic mock
    const effects = effectsManager || {
      createMuzzleFlash: () => 'muzzle-flash-id',
      createProjectileTrail: () => 'trail-id',
      updateProjectileTrail: () => {},
      createImpactEffect: () => 'impact-effect-id',
      createDamageNumber: () => 'damage-number-id',
      createExplosion: () => 'explosion-id'
    };
    
    this.combatSystem = new CombatSystem(effects);
  }

  /**
   * Attempt to place a tower at the specified position
   */
  placeTower(worldPosition: Vector2D, towerType: TowerType): TowerPlacementResult {
    // Convert world position to tile coordinates
    const tilePos = this.gameMap.worldToTile(worldPosition);
    
    // Validate placement
    const validation = this.validateTowerPlacement(tilePos, towerType);
    if (!validation.valid) {
      return validation;
    }

    // Get tower cost and check resources
    const towerConfig = TowerFactory.getTowerConfig(towerType);
    if (!this.resourceManager.canAfford(towerConfig.cost)) {
      return {
        valid: false,
        reason: PlacementError.INSUFFICIENT_RESOURCES
      };
    }

    // Create and place tower
    const towerWorldPos = this.gameMap.tileToWorld(tilePos);
    const tower = TowerFactory.createTower(towerWorldPos, towerType);
    
    // Deduct resources
    this.resourceManager.subtractResources(towerConfig.cost);
    
    // Add tower to management
    this.addTower(tower, tilePos);

    return { valid: true };
  }

  /**
   * Validate if a tower can be placed at the specified tile position
   */
  validateTowerPlacement(tilePosition: Vector2D, towerType: TowerType): TowerPlacementResult {
    // Check if position is within map bounds
    if (!this.gameMap.isValidCoordinate(tilePosition.x, tilePosition.y)) {
      return {
        valid: false,
        reason: PlacementError.OUT_OF_BOUNDS
      };
    }

    // Check if tile is buildable
    if (!this.gameMap.isBuildable(tilePosition.x, tilePosition.y)) {
      return {
        valid: false,
        reason: PlacementError.NOT_BUILDABLE
      };
    }

    // Check if tower already exists at this position
    const positionKey = this.getPositionKey(tilePosition);
    if (this.towerPositions.has(positionKey)) {
      return {
        valid: false,
        reason: PlacementError.TOWER_EXISTS
      };
    }

    return { valid: true };
  }

  /**
   * Add tower to the management system
   */
  private addTower(tower: Tower, tilePosition: Vector2D): void {
    const positionKey = this.getPositionKey(tilePosition);
    this.towers.set(tower.id, tower);
    this.towerPositions.set(positionKey, tower.id);
  }

  /**
   * Remove tower from the management system
   */
  removeTower(towerId: string): boolean {
    const tower = this.towers.get(towerId);
    if (!tower) {
      return false;
    }

    // Find and remove position mapping
    const tilePos = this.gameMap.worldToTile(tower.position);
    const positionKey = this.getPositionKey(tilePos);
    
    this.towers.delete(towerId);
    this.towerPositions.delete(positionKey);
    
    return true;
  }

  /**
   * Get tower by ID
   */
  getTower(towerId: string): Tower | undefined {
    return this.towers.get(towerId);
  }

  /**
   * Get tower at specific tile position
   */
  getTowerAtPosition(tilePosition: Vector2D): Tower | undefined {
    const positionKey = this.getPositionKey(tilePosition);
    const towerId = this.towerPositions.get(positionKey);
    return towerId ? this.towers.get(towerId) : undefined;
  }

  /**
   * Get tower at world position
   */
  getTowerAtWorldPosition(worldPosition: Vector2D): Tower | undefined {
    const tilePos = this.gameMap.worldToTile(worldPosition);
    return this.getTowerAtPosition(tilePos);
  }

  /**
   * Get all towers
   */
  getAllTowers(): Tower[] {
    return Array.from(this.towers.values());
  }

  /**
   * Get towers within a specific range of a position
   */
  getTowersInRange(position: Vector2D, range: number): Tower[] {
    return this.getAllTowers().filter(tower => {
      const distance = this.getDistance(tower.position, position);
      return distance <= range;
    });
  }

  /**
   * Update all towers and handle combat
   */
  update(deltaTime: number, enemies: Enemy[] = [], currentTime: number = Date.now()): void {
    for (const tower of this.towers.values()) {
      tower.update(deltaTime);
      
      // Process tower combat
      this.combatSystem.processTowerCombat(tower, enemies, currentTime);
    }
    
    // Update projectiles and get combat results
    const combatResults = this.combatSystem.updateProjectiles(deltaTime, enemies);
    
    // Handle combat results (could be used for UI feedback, scoring, etc.)
    this.handleCombatResults(combatResults);
  }

  /**
   * Check if position is valid for tower placement (without resource check)
   */
  isValidPlacementPosition(worldPosition: Vector2D): boolean {
    const tilePos = this.gameMap.worldToTile(worldPosition);
    const validation = this.validateTowerPlacement(tilePos, TowerType.ARCHER_TOWER); // Use any type for validation
    return validation.valid;
  }

  /**
   * Get placement cost for a tower type
   */
  getPlacementCost(towerType: TowerType): ResourceCost {
    return TowerFactory.getTowerConfig(towerType).cost;
  }

  /**
   * Check if player can afford a tower type
   */
  canAffordTower(towerType: TowerType): boolean {
    const cost = this.getPlacementCost(towerType);
    return this.resourceManager.canAfford(cost);
  }

  /**
   * Get buildable positions around a world position
   */
  getBuildablePositionsAround(worldPosition: Vector2D, radius: number = 2): Vector2D[] {
    const centerTile = this.gameMap.worldToTile(worldPosition);
    const buildablePositions: Vector2D[] = [];

    for (let x = centerTile.x - radius; x <= centerTile.x + radius; x++) {
      for (let y = centerTile.y - radius; y <= centerTile.y + radius; y++) {
        const tilePos = { x, y };
        if (this.validateTowerPlacement(tilePos, TowerType.ARCHER_TOWER).valid) {
          buildablePositions.push(this.gameMap.tileToWorld(tilePos));
        }
      }
    }

    return buildablePositions;
  }

  /**
   * Clear all towers (useful for testing or game reset)
   */
  clear(): void {
    this.towers.clear();
    this.towerPositions.clear();
  }

  /**
   * Get tower count
   */
  getTowerCount(): number {
    return this.towers.size;
  }

  /**
   * Get tower count by type
   */
  getTowerCountByType(towerType: TowerType): number {
    return this.getAllTowers().filter(tower => tower.type === towerType).length;
  }

  /**
   * Generate position key for tile coordinates
   */
  private getPositionKey(position: Vector2D): string {
    return `${position.x},${position.y}`;
  }

  /**
   * Calculate distance between two positions
   */
  private getDistance(pos1: Vector2D, pos2: Vector2D): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Handle combat results from projectile hits
   */
  private handleCombatResults(results: CombatResult[]): void {
    // This method can be extended to handle UI feedback, scoring, etc.
    // For now, it's a placeholder for future enhancements
    results.forEach(result => {
      if (result.enemyKilled) {
        // Could trigger UI effects, sound effects, etc.
      }
    });
  }

  /**
   * Get combat system for external access
   */
  getCombatSystem(): CombatSystem {
    return this.combatSystem;
  }

  /**
   * Set targeting strategy for a specific tower
   */
  setTowerTargetingStrategy(towerId: string, strategy: TargetingStrategy): boolean {
    const tower = this.getTower(towerId);
    if (!tower) {
      return false;
    }
    
    // Store strategy on tower (we'll need to extend Tower class for this)
    // For now, this is a placeholder
    return true;
  }

  /**
   * Get all active projectiles
   */
  getActiveProjectiles() {
    return this.combatSystem.getActiveProjectiles();
  }

  /**
   * Clear all projectiles (useful for testing or game reset)
   */
  clearProjectiles(): void {
    this.combatSystem.clearProjectiles();
  }

  /**
   * Upgrade a tower to the next level
   */
  upgradeTower(towerId: string): TowerUpgradeResult {
    const tower = this.getTower(towerId);
    if (!tower) {
      return {
        success: false,
        reason: 'Tower not found'
      };
    }

    // Check if tower can be upgraded
    if (!tower.canUpgrade()) {
      return {
        success: false,
        reason: tower.level >= tower.maxLevel ? 'Tower is already at maximum level' : 'Tower cannot be upgraded'
      };
    }

    // Get upgrade cost
    const upgradeCost = tower.getUpgradeCost();
    if (!upgradeCost) {
      return {
        success: false,
        reason: 'Unable to calculate upgrade cost'
      };
    }

    // Check if player can afford the upgrade
    if (!this.resourceManager.canAfford(upgradeCost)) {
      return {
        success: false,
        reason: 'Insufficient resources for upgrade'
      };
    }

    // Deduct resources and upgrade tower
    if (this.resourceManager.subtractResources(upgradeCost)) {
      if (tower.upgrade()) {
        return {
          success: true,
          newLevel: tower.level
        };
      } else {
        // Refund resources if upgrade failed
        this.resourceManager.addResources(upgradeCost);
        return {
          success: false,
          reason: 'Tower upgrade failed'
        };
      }
    }

    return {
      success: false,
      reason: 'Failed to deduct resources'
    };
  }

  /**
   * Get upgrade preview for a tower
   */
  getTowerUpgradePreview(towerId: string): TowerUpgradePreview | null {
    const tower = this.getTower(towerId);
    if (!tower) {
      return null;
    }

    return tower.getUpgradePreview();
  }

  /**
   * Check if a tower can be upgraded (considering resources)
   */
  canUpgradeTower(towerId: string): boolean {
    const tower = this.getTower(towerId);
    if (!tower || !tower.canUpgrade()) {
      return false;
    }

    const upgradeCost = tower.getUpgradeCost();
    if (!upgradeCost) {
      return false;
    }

    return this.resourceManager.canAfford(upgradeCost);
  }

  /**
   * Get upgrade cost for a tower
   */
  getTowerUpgradeCost(towerId: string): ResourceCost | null {
    const tower = this.getTower(towerId);
    if (!tower) {
      return null;
    }

    return tower.getUpgradeCost();
  }

  /**
   * Get all upgradeable towers
   */
  getUpgradeableTowers(): Tower[] {
    return this.getAllTowers().filter(tower => tower.canUpgrade());
  }

  /**
   * Get all towers that can be upgraded with current resources
   */
  getAffordableUpgradeTowers(): Tower[] {
    return this.getUpgradeableTowers().filter(tower => {
      const cost = tower.getUpgradeCost();
      return cost && this.resourceManager.canAfford(cost);
    });
  }

  /**
   * Clear all towers (for GameController integration)
   */
  public clearAllTowers(): void {
    this.clear();
  }

  /**
   * Place tower with specific level (for save/load functionality)
   */
  public placeTowerFromSave(towerType: string, position: Vector2D, level: number = 1): boolean {
    try {
      // Convert string to TowerType enum
      const type = towerType as TowerType;
      
      // Place tower at level 1 first
      const result = this.placeTower(position, type);
      
      if (result.valid) {
        // Find the placed tower and upgrade it to the desired level
        const tower = this.getTowerAtWorldPosition(position);
        if (tower && level > 1) {
          for (let i = 1; i < level; i++) {
            if (tower.canUpgrade()) {
              tower.upgrade();
            }
          }
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to place tower:', error);
      return false;
    }
  }
}