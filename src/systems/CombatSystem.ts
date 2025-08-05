import { Tower } from '../entities/Tower';
import { Enemy } from '../entities/Enemy';
import { Projectile, ProjectileFactory } from '../entities/Projectile';
import { Vector2D } from '../utils/Vector2D';
import { EffectsManager } from '../effects/EffectsManager';

/**
 * Target acquisition strategies
 */
export enum TargetingStrategy {
  FIRST = 'first',      // Target first enemy in path
  LAST = 'last',        // Target last enemy in path
  CLOSEST = 'closest',  // Target closest enemy
  STRONGEST = 'strongest', // Target enemy with most health
  WEAKEST = 'weakest'   // Target enemy with least health
}

/**
 * Combat result for damage calculations
 */
export interface CombatResult {
  damageDealt: number;
  enemyKilled: boolean;
  actualDamage: number; // After armor reduction
}

/**
 * Target acquisition result
 */
export interface TargetAcquisitionResult {
  target: Enemy | null;
  distance: number;
}

/**
 * Combat system for handling tower targeting and combat mechanics
 */
export class CombatSystem {
  private projectiles: Map<string, Projectile> = new Map();
  private effectsManager: EffectsManager;

  constructor(effectsManager: EffectsManager) {
    this.effectsManager = effectsManager;
  }

  /**
   * Find target for a tower based on strategy
   */
  findTarget(
    tower: Tower, 
    enemies: Enemy[], 
    strategy: TargetingStrategy = TargetingStrategy.FIRST
  ): TargetAcquisitionResult {
    // Filter enemies in range and alive
    const enemiesInRange = enemies.filter(enemy => 
      enemy.isAlive && tower.isInRange(enemy)
    );

    if (enemiesInRange.length === 0) {
      return { target: null, distance: 0 };
    }

    let target: Enemy;
    
    switch (strategy) {
      case TargetingStrategy.FIRST:
        target = this.findFirstEnemy(enemiesInRange);
        break;
      case TargetingStrategy.LAST:
        target = this.findLastEnemy(enemiesInRange);
        break;
      case TargetingStrategy.CLOSEST:
        target = this.findClosestEnemy(tower.position, enemiesInRange);
        break;
      case TargetingStrategy.STRONGEST:
        target = this.findStrongestEnemy(enemiesInRange);
        break;
      case TargetingStrategy.WEAKEST:
        target = this.findWeakestEnemy(enemiesInRange);
        break;
      default:
        target = enemiesInRange[0];
    }

    const distance = this.calculateDistance(tower.position, target.position);
    return { target, distance };
  }

  /**
   * Find enemy that is furthest along the path (first to reach end)
   */
  private findFirstEnemy(enemies: Enemy[]): Enemy {
    return enemies.reduce((first, current) => {
      const firstProgress = first.getPathProgress();
      const currentProgress = current.getPathProgress();
      return currentProgress > firstProgress ? current : first;
    });
  }

  /**
   * Find enemy that is least far along the path (last to reach end)
   */
  private findLastEnemy(enemies: Enemy[]): Enemy {
    return enemies.reduce((last, current) => {
      const lastProgress = last.getPathProgress();
      const currentProgress = current.getPathProgress();
      return currentProgress < lastProgress ? current : last;
    });
  }

  /**
   * Find closest enemy to tower
   */
  private findClosestEnemy(towerPosition: Vector2D, enemies: Enemy[]): Enemy {
    return enemies.reduce((closest, current) => {
      const closestDistance = this.calculateDistance(towerPosition, closest.position);
      const currentDistance = this.calculateDistance(towerPosition, current.position);
      return currentDistance < closestDistance ? current : closest;
    });
  }

  /**
   * Find enemy with most health
   */
  private findStrongestEnemy(enemies: Enemy[]): Enemy {
    return enemies.reduce((strongest, current) => {
      return current.health > strongest.health ? current : strongest;
    });
  }

  /**
   * Find enemy with least health
   */
  private findWeakestEnemy(enemies: Enemy[]): Enemy {
    return enemies.reduce((weakest, current) => {
      return current.health < weakest.health ? current : weakest;
    });
  }

  /**
   * Calculate distance between two positions
   */
  private calculateDistance(pos1: Vector2D, pos2: Vector2D): number {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Normalize a vector to unit length
   */
  private normalizeVector(vector: Vector2D): Vector2D {
    const length = Math.sqrt(vector.x * vector.x + vector.y * vector.y);
    if (length === 0) {
      return { x: 0, y: 0 };
    }
    return {
      x: vector.x / length,
      y: vector.y / length
    };
  }

  /**
   * Attempt tower attack on target
   */
  attemptAttack(tower: Tower, target: Enemy, currentTime: number): boolean {
    if (!tower.canAttack(currentTime)) {
      return false;
    }

    if (!tower.isInRange(target) || !target.isAlive) {
      tower.target = null;
      return false;
    }

    // Create projectile
    const projectile = ProjectileFactory.createProjectileForTower(
      { ...tower.position },
      tower.type,
      tower.damage,
      target
    );

    // Create muzzle flash effect
    const direction = this.normalizeVector({
      x: target.position.x - tower.position.x,
      y: target.position.y - tower.position.y
    });
    this.effectsManager.createMuzzleFlash(tower.position, direction, tower.type);

    // Create projectile trail effect
    const trailId = this.effectsManager.createProjectileTrail(projectile.position, projectile.type);
    projectile.trailEffectId = trailId;

    this.projectiles.set(projectile.id, projectile);
    tower.setLastAttackTime(currentTime);
    
    return true;
  }

  /**
   * Update all projectiles and handle collisions
   */
  updateProjectiles(deltaTime: number, enemies: Enemy[]): CombatResult[] {
    const results: CombatResult[] = [];
    const projectilesToRemove: string[] = [];

    for (const [id, projectile] of this.projectiles) {
      projectile.update(deltaTime);

      // Update trail effect position if it exists
      if (projectile.trailEffectId) {
        this.effectsManager.updateProjectileTrail(projectile.trailEffectId, projectile.position);
      }

      // Check for collision with target (when projectile becomes inactive due to reaching target)
      if (!projectile.isActive) {
        const result = this.handleProjectileHit(projectile, enemies);
        if (result) {
          results.push(result);
        }
        projectilesToRemove.push(id);
        continue;
      }

      // Check if projectile should be removed (traveled too far)
      if (projectile.shouldBeRemoved()) {
        projectilesToRemove.push(id);
        continue;
      }
    }

    // Remove inactive projectiles
    projectilesToRemove.forEach(id => this.projectiles.delete(id));

    return results;
  }

  /**
   * Handle projectile hitting target
   */
  private handleProjectileHit(projectile: Projectile, enemies: Enemy[]): CombatResult | null {
    const target = projectile.target;
    
    if (!target.isAlive) {
      return null;
    }

    // Handle splash damage for area effect projectiles
    if (projectile.splashRadius) {
      return this.handleSplashDamage(projectile, enemies);
    } else {
      return this.handleDirectDamage(projectile, target);
    }
  }

  /**
   * Handle direct damage to single target
   */
  private handleDirectDamage(projectile: Projectile, target: Enemy): CombatResult {
    // Create impact effect
    this.effectsManager.createImpactEffect(projectile.position, projectile.type);
    
    const actualDamage = target.takeDamage(projectile.damage);
    const enemyKilled = !target.isAlive;

    // Create damage number effect
    this.effectsManager.createDamageNumber(target.position, actualDamage);

    return {
      damageDealt: projectile.damage,
      actualDamage,
      enemyKilled
    };
  }

  /**
   * Handle splash damage to multiple targets
   */
  private handleSplashDamage(projectile: Projectile, enemies: Enemy[]): CombatResult {
    const splashCenter = projectile.position;
    const splashRadius = projectile.splashRadius!;
    
    // Create explosion effect for splash damage
    this.effectsManager.createExplosion(splashCenter, splashRadius);
    
    let totalDamageDealt = 0;
    let totalActualDamage = 0;
    let enemiesKilled = 0;

    // Find all enemies within splash radius
    const affectedEnemies = enemies.filter(enemy => {
      if (!enemy.isAlive) return false;
      
      const distance = this.calculateDistance(splashCenter, enemy.position);
      return distance <= splashRadius;
    });

    // Apply damage to all affected enemies
    affectedEnemies.forEach(enemy => {
      const distance = this.calculateDistance(splashCenter, enemy.position);
      
      // Damage falloff based on distance (full damage at center, 50% at edge)
      const damageMultiplier = Math.max(0.5, 1 - (distance / splashRadius) * 0.5);
      const adjustedDamage = Math.floor(projectile.damage * damageMultiplier);
      
      const actualDamage = enemy.takeDamage(adjustedDamage);
      totalDamageDealt += adjustedDamage;
      totalActualDamage += actualDamage;
      
      // Create damage number for each affected enemy
      this.effectsManager.createDamageNumber(enemy.position, actualDamage);
      
      if (!enemy.isAlive) {
        enemiesKilled++;
      }
    });

    return {
      damageDealt: totalDamageDealt,
      actualDamage: totalActualDamage,
      enemyKilled: enemiesKilled > 0
    };
  }

  /**
   * Get all active projectiles
   */
  getActiveProjectiles(): Projectile[] {
    return Array.from(this.projectiles.values());
  }

  /**
   * Clear all projectiles
   */
  clearProjectiles(): void {
    this.projectiles.clear();
  }

  /**
   * Get projectile count
   */
  getProjectileCount(): number {
    return this.projectiles.size;
  }

  /**
   * Update tower targeting
   */
  updateTowerTargeting(
    tower: Tower, 
    enemies: Enemy[], 
    strategy: TargetingStrategy = TargetingStrategy.FIRST
  ): void {
    // If tower has no target or current target is invalid, find new target
    if (!tower.target || !tower.target.isAlive || !tower.isInRange(tower.target)) {
      const targetResult = this.findTarget(tower, enemies, strategy);
      tower.target = targetResult.target;
    }
  }

  /**
   * Process tower combat for a single tower
   */
  processTowerCombat(
    tower: Tower, 
    enemies: Enemy[], 
    currentTime: number,
    strategy: TargetingStrategy = TargetingStrategy.FIRST
  ): boolean {
    // Update targeting
    this.updateTowerTargeting(tower, enemies, strategy);
    
    // Attempt attack if tower has target
    if (tower.target) {
      return this.attemptAttack(tower, tower.target, currentTime);
    }
    
    return false;
  }

  private enemiesKilled: number = 0;
  private enemyKilledCallbacks: Array<(enemy: Enemy, reward: any) => void> = [];

  /**
   * Get total number of enemies killed
   */
  public getEnemiesKilled(): number {
    return this.enemiesKilled;
  }

  /**
   * Register callback for enemy killed events
   */
  public onEnemyKilled(callback: (enemy: Enemy, reward: any) => void): void {
    this.enemyKilledCallbacks.push(callback);
  }

  /**
   * Reset combat system statistics
   */
  public reset(): void {
    this.enemiesKilled = 0;
    this.clearProjectiles();
  }

  /**
   * Update combat system
   */
  public update(deltaTime: number): void {
    // This would be called by the game controller to update combat
    // For now, it's a placeholder
  }
}