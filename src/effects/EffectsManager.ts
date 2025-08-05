/**
 * Effects Manager for handling all visual effects in Medieval Tower Defense
 */

import { Vector2D } from '../utils/Vector2D';
import { Renderer } from '../rendering/Renderer';
import { 
  AnimationEffect, 
  EffectType,
  ProjectileTrailEffect,
  ImpactEffect,
  DamageNumberEffect,
  MuzzleFlashEffect,
  ExplosionEffect
} from './AnimationEffect';
import { ParticleSystem } from './ParticleSystem';
import { ProjectileType } from '../entities/Projectile';
import { TowerType } from '../entities/Tower';

/**
 * Effect configuration for different projectile types
 */
interface ProjectileEffectConfig {
  trailColor: string;
  trailWidth: number;
  impactColor: string;
  impactRadius: number;
}

/**
 * Effect configurations for different projectile types
 */
const PROJECTILE_EFFECT_CONFIGS: Record<ProjectileType, ProjectileEffectConfig> = {
  [ProjectileType.ARROW]: {
    trailColor: '#8B4513',
    trailWidth: 1,
    impactColor: '#654321',
    impactRadius: 10
  },
  [ProjectileType.CANNONBALL]: {
    trailColor: '#696969',
    trailWidth: 3,
    impactColor: '#FF4500',
    impactRadius: 25
  },
  [ProjectileType.MAGIC_BOLT]: {
    trailColor: '#9370DB',
    trailWidth: 2,
    impactColor: '#8A2BE2',
    impactRadius: 15
  },
  [ProjectileType.BALLISTA_BOLT]: {
    trailColor: '#2F4F4F',
    trailWidth: 2,
    impactColor: '#556B2F',
    impactRadius: 18
  }
};

/**
 * Muzzle flash configuration for different tower types
 */
interface MuzzleFlashConfig {
  color: string;
  length: number;
  duration: number;
}

const MUZZLE_FLASH_CONFIGS: Record<TowerType, MuzzleFlashConfig> = {
  [TowerType.ARCHER_TOWER]: {
    color: '#FFD700',
    length: 12,
    duration: 80
  },
  [TowerType.CANNON_TOWER]: {
    color: '#FF6347',
    length: 20,
    duration: 150
  },
  [TowerType.MAGIC_TOWER]: {
    color: '#9370DB',
    length: 15,
    duration: 120
  },
  [TowerType.BALLISTA_TOWER]: {
    color: '#4682B4',
    length: 18,
    duration: 100
  }
};

/**
 * Effects Manager class
 */
export class EffectsManager {
  private effects: Map<string, AnimationEffect> = new Map();
  private particleSystem: ParticleSystem;
  private effectIdCounter: number = 0;

  constructor() {
    this.particleSystem = new ParticleSystem();
  }

  /**
   * Create a projectile trail effect
   */
  createProjectileTrail(
    position: Vector2D,
    projectileType: ProjectileType,
    duration: number = 500
  ): string {
    const config = PROJECTILE_EFFECT_CONFIGS[projectileType];
    const id = this.generateEffectId();
    
    const trail = new ProjectileTrailEffect(
      id,
      position,
      10, // maxTrailLength
      config.trailWidth,
      config.trailColor,
      duration,
      Date.now()
    );
    
    this.effects.set(id, trail);
    return id;
  }

  /**
   * Update projectile trail position
   */
  updateProjectileTrail(trailId: string, position: Vector2D): void {
    const effect = this.effects.get(trailId);
    if (effect && effect.type === EffectType.PROJECTILE_TRAIL) {
      (effect as ProjectileTrailEffect).addPosition(position);
    }
  }

  /**
   * Create an impact effect
   */
  createImpactEffect(
    position: Vector2D,
    projectileType: ProjectileType,
    duration: number = 300
  ): string {
    const config = PROJECTILE_EFFECT_CONFIGS[projectileType];
    const id = this.generateEffectId();
    
    const impact = new ImpactEffect(
      id,
      position,
      config.impactRadius,
      config.impactColor,
      duration,
      Date.now()
    );
    
    this.effects.set(id, impact);
    return id;
  }

  /**
   * Create a damage number effect
   */
  createDamageNumber(
    position: Vector2D,
    damage: number,
    isCritical: boolean = false,
    duration: number = 1000
  ): string {
    const id = this.generateEffectId();
    const color = isCritical ? '#FF0000' : '#FFFF00';
    const fontSize = isCritical ? 20 : 16;
    
    // Offset position slightly to avoid overlap
    const offsetPosition: Vector2D = {
      x: position.x + (Math.random() - 0.5) * 20,
      y: position.y - 10
    };
    
    const damageNumber = new DamageNumberEffect(
      id,
      offsetPosition,
      damage,
      color,
      fontSize,
      duration,
      Date.now()
    );
    
    this.effects.set(id, damageNumber);
    return id;
  }

  /**
   * Create a muzzle flash effect
   */
  createMuzzleFlash(
    position: Vector2D,
    direction: Vector2D,
    towerType: TowerType
  ): string {
    const config = MUZZLE_FLASH_CONFIGS[towerType];
    const id = this.generateEffectId();
    
    const muzzleFlash = new MuzzleFlashEffect(
      id,
      position,
      direction,
      config.length,
      config.color,
      config.duration,
      Date.now()
    );
    
    this.effects.set(id, muzzleFlash);
    return id;
  }

  /**
   * Create an explosion effect
   */
  createExplosion(
    position: Vector2D,
    radius: number = 40,
    duration: number = 400
  ): string {
    const id = this.generateEffectId();
    
    const explosion = new ExplosionEffect(
      id,
      position,
      radius,
      '#FF4400',
      duration,
      Date.now()
    );
    
    this.effects.set(id, explosion);
    
    // Also create particle explosion effect
    this.particleSystem.createExplosion(position, radius / 40);
    
    return id;
  }

  /**
   * Create medieval-themed particle effects
   */
  createMagicAttackParticles(position: Vector2D): string {
    return this.particleSystem.createMagicAttack(position);
  }

  createBloodSplatterParticles(position: Vector2D): string {
    return this.particleSystem.createBloodSplatter(position);
  }

  createArrowTrailParticles(position: Vector2D): string {
    return this.particleSystem.createArrowTrail(position);
  }

  createDustCloudParticles(position: Vector2D): string {
    return this.particleSystem.createDustCloud(position);
  }

  /**
   * Update all effects
   */
  update(deltaTime: number): void {
    const currentTime = Date.now();
    const effectsToRemove: string[] = [];

    // Update animation effects
    for (const [id, effect] of this.effects) {
      effect.update(deltaTime, currentTime);
      
      if (effect.shouldRemove(currentTime)) {
        effectsToRemove.push(id);
      }
    }

    // Remove expired effects
    effectsToRemove.forEach(id => this.effects.delete(id));

    // Update particle system
    this.particleSystem.update(deltaTime);
  }

  /**
   * Render all effects
   */
  render(renderer: Renderer): void {
    // Render effects in order of type for proper layering
    const effectTypes = [
      EffectType.PROJECTILE_TRAIL,
      EffectType.MUZZLE_FLASH,
      EffectType.IMPACT_EFFECT,
      EffectType.EXPLOSION,
      EffectType.DAMAGE_NUMBER
    ];

    effectTypes.forEach(type => {
      for (const effect of this.effects.values()) {
        if (effect.type === type && effect.isActive) {
          effect.render(renderer);
        }
      }
    });

    // Render particle effects
    this.particleSystem.render(renderer);
  }

  /**
   * Remove a specific effect
   */
  removeEffect(effectId: string): void {
    this.effects.delete(effectId);
  }

  /**
   * Clear all effects
   */
  clearAllEffects(): void {
    this.effects.clear();
    this.particleSystem.clear();
  }

  /**
   * Get active effect count
   */
  getActiveEffectCount(): number {
    return this.effects.size;
  }

  /**
   * Get particle count for performance monitoring
   */
  getParticleCount(): number {
    return this.particleSystem.getParticleCount();
  }

  /**
   * Get emitter count for performance monitoring
   */
  getEmitterCount(): number {
    return this.particleSystem.getEmitterCount();
  }

  /**
   * Get effects by type
   */
  getEffectsByType(type: EffectType): AnimationEffect[] {
    return Array.from(this.effects.values()).filter(effect => effect.type === type);
  }

  /**
   * Generate unique effect ID
   */
  private generateEffectId(): string {
    return `effect_${++this.effectIdCounter}_${Date.now()}`;
  }

  /**
   * Check if effect exists
   */
  hasEffect(effectId: string): boolean {
    return this.effects.has(effectId);
  }

  /**
   * Get effect by ID
   */
  getEffect(effectId: string): AnimationEffect | undefined {
    return this.effects.get(effectId);
  }
}