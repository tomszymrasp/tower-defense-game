/**
 * Base animation effect system for Medieval Tower Defense
 * Handles various visual effects like projectile trails, impact effects, and damage numbers
 */

import { Vector2D } from '../utils/Vector2D';
import { Renderer, RenderOptions } from '../rendering/Renderer';

/**
 * Animation effect types
 */
export enum EffectType {
  PROJECTILE_TRAIL = 'projectile_trail',
  IMPACT_EFFECT = 'impact_effect',
  DAMAGE_NUMBER = 'damage_number',
  MUZZLE_FLASH = 'muzzle_flash',
  EXPLOSION = 'explosion'
}

/**
 * Base animation effect interface
 */
export interface AnimationEffect {
  id: string;
  type: EffectType;
  position: Vector2D;
  startTime: number;
  duration: number;
  isActive: boolean;
  
  update(deltaTime: number, currentTime: number): void;
  render(renderer: Renderer): void;
  shouldRemove(currentTime: number): boolean;
}

/**
 * Base animation effect class
 */
export abstract class BaseAnimationEffect implements AnimationEffect {
  public readonly id: string;
  public readonly type: EffectType;
  public position: Vector2D;
  public readonly startTime: number;
  public readonly duration: number;
  public isActive: boolean = true;

  constructor(id: string, type: EffectType, position: Vector2D, duration: number, startTime: number) {
    this.id = id;
    this.type = type;
    this.position = { ...position };
    this.duration = duration;
    this.startTime = startTime;
  }

  /**
   * Get progress of animation (0 to 1)
   */
  protected getProgress(currentTime: number): number {
    const elapsed = currentTime - this.startTime;
    return Math.min(1, Math.max(0, elapsed / this.duration));
  }

  /**
   * Check if effect should be removed
   */
  shouldRemove(currentTime: number): boolean {
    return !this.isActive || (currentTime - this.startTime) >= this.duration;
  }

  /**
   * Deactivate the effect
   */
  deactivate(): void {
    this.isActive = false;
  }

  abstract update(deltaTime: number, currentTime: number): void;
  abstract render(renderer: Renderer): void;
}

/**
 * Projectile trail effect
 */
export class ProjectileTrailEffect extends BaseAnimationEffect {
  private trail: Vector2D[] = [];
  private readonly maxTrailLength: number;
  private readonly trailWidth: number;
  private readonly color: string;

  constructor(
    id: string,
    position: Vector2D,
    maxTrailLength: number = 10,
    trailWidth: number = 2,
    color: string = '#ffff00',
    duration: number = 500,
    startTime: number
  ) {
    super(id, EffectType.PROJECTILE_TRAIL, position, duration, startTime);
    this.maxTrailLength = maxTrailLength;
    this.trailWidth = trailWidth;
    this.color = color;
    this.trail.push({ ...position });
  }

  /**
   * Add new position to trail
   */
  addPosition(position: Vector2D): void {
    this.trail.push({ ...position });
    this.position = { ...position };
    
    // Limit trail length
    if (this.trail.length > this.maxTrailLength) {
      this.trail.shift();
    }
  }

  update(deltaTime: number, currentTime: number): void {
    // Trail fades over time
    const progress = this.getProgress(currentTime);
    if (progress >= 1) {
      this.isActive = false;
    }
  }

  render(renderer: Renderer): void {
    if (this.trail.length < 2) return;

    const progress = this.getProgress(Date.now());
    const alpha = 1 - progress;

    // Draw trail segments with decreasing opacity
    for (let i = 1; i < this.trail.length; i++) {
      const segmentAlpha = alpha * (i / this.trail.length);
      const segmentWidth = this.trailWidth * (i / this.trail.length);
      
      renderer.drawLine(this.trail[i - 1], this.trail[i], {
        strokeColor: this.color,
        lineWidth: segmentWidth,
        alpha: segmentAlpha
      });
    }
  }
}

/**
 * Impact effect for when projectiles hit targets
 */
export class ImpactEffect extends BaseAnimationEffect {
  private readonly radius: number;
  private readonly color: string;
  private readonly particles: Array<{
    position: Vector2D;
    velocity: Vector2D;
    life: number;
  }> = [];

  constructor(
    id: string,
    position: Vector2D,
    radius: number = 20,
    color: string = '#ff6600',
    duration: number = 300,
    startTime: number
  ) {
    super(id, EffectType.IMPACT_EFFECT, position, duration, startTime);
    this.radius = radius;
    this.color = color;
    
    // Create particles
    this.createParticles();
  }

  private createParticles(): void {
    const particleCount = 8;
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const speed = 50 + Math.random() * 50;
      
      this.particles.push({
        position: { ...this.position },
        velocity: {
          x: Math.cos(angle) * speed,
          y: Math.sin(angle) * speed
        },
        life: 1.0
      });
    }
  }

  update(deltaTime: number, currentTime: number): void {
    const progress = this.getProgress(currentTime);
    const deltaSeconds = deltaTime / 1000;
    
    // Update particles
    this.particles.forEach(particle => {
      particle.position.x += particle.velocity.x * deltaSeconds;
      particle.position.y += particle.velocity.y * deltaSeconds;
      particle.life = 1 - progress;
      
      // Apply gravity/deceleration
      particle.velocity.x *= 0.95;
      particle.velocity.y *= 0.95;
    });

    if (progress >= 1) {
      this.isActive = false;
    }
  }

  render(renderer: Renderer): void {
    const progress = this.getProgress(Date.now());
    
    // Draw expanding circle
    const currentRadius = this.radius * (1 + progress * 0.5);
    const alpha = 1 - progress;
    
    renderer.drawCircle(this.position, currentRadius, {
      strokeColor: this.color,
      lineWidth: 3,
      alpha: alpha
    });

    // Draw particles
    this.particles.forEach(particle => {
      if (particle.life > 0) {
        renderer.drawCircle(particle.position, 2, {
          fillColor: this.color,
          alpha: particle.life
        });
      }
    });
  }
}

/**
 * Damage number effect that floats upward and fades
 */
export class DamageNumberEffect extends BaseAnimationEffect {
  private readonly damage: number;
  private readonly color: string;
  private readonly fontSize: number;
  private readonly velocity: Vector2D;

  constructor(
    id: string,
    position: Vector2D,
    damage: number,
    color: string = '#ffff00',
    fontSize: number = 16,
    duration: number = 1000,
    startTime: number
  ) {
    super(id, EffectType.DAMAGE_NUMBER, position, duration, startTime);
    this.damage = damage;
    this.color = color;
    this.fontSize = fontSize;
    this.velocity = { x: 0, y: -30 }; // Float upward
  }

  update(deltaTime: number, currentTime: number): void {
    const deltaSeconds = deltaTime / 1000;
    
    // Move upward
    this.position.x += this.velocity.x * deltaSeconds;
    this.position.y += this.velocity.y * deltaSeconds;
    
    // Slow down over time
    this.velocity.y *= 0.98;

    const progress = this.getProgress(currentTime);
    if (progress >= 1) {
      this.isActive = false;
    }
  }

  render(renderer: Renderer): void {
    const progress = this.getProgress(Date.now());
    const alpha = 1 - progress;
    const scale = 1 + progress * 0.2; // Slight scale increase
    
    renderer.drawText(this.damage.toString(), this.position, {
      fillColor: this.color,
      font: `bold ${Math.floor(this.fontSize * scale)}px Arial`,
      textAlign: 'center',
      alpha: alpha
    });
  }
}

/**
 * Muzzle flash effect for tower attacks
 */
export class MuzzleFlashEffect extends BaseAnimationEffect {
  private readonly direction: Vector2D;
  private readonly length: number;
  private readonly color: string;

  constructor(
    id: string,
    position: Vector2D,
    direction: Vector2D,
    length: number = 15,
    color: string = '#ffff00',
    duration: number = 100,
    startTime: number
  ) {
    super(id, EffectType.MUZZLE_FLASH, position, duration, startTime);
    this.direction = { ...direction };
    this.length = length;
    this.color = color;
  }

  update(deltaTime: number, currentTime: number): void {
    const progress = this.getProgress(currentTime);
    if (progress >= 1) {
      this.isActive = false;
    }
  }

  render(renderer: Renderer): void {
    const progress = this.getProgress(Date.now());
    const alpha = 1 - progress;
    const currentLength = this.length * (1 - progress * 0.5);
    
    // Calculate end position
    const endPosition: Vector2D = {
      x: this.position.x + this.direction.x * currentLength,
      y: this.position.y + this.direction.y * currentLength
    };

    // Draw flash line
    renderer.drawLine(this.position, endPosition, {
      strokeColor: this.color,
      lineWidth: 4,
      alpha: alpha
    });

    // Draw flash circle at base
    renderer.drawCircle(this.position, 3, {
      fillColor: this.color,
      alpha: alpha
    });
  }
}

/**
 * Explosion effect for area damage
 */
export class ExplosionEffect extends BaseAnimationEffect {
  private readonly maxRadius: number;
  private readonly color: string;

  constructor(
    id: string,
    position: Vector2D,
    maxRadius: number = 40,
    color: string = '#ff4400',
    duration: number = 400,
    startTime: number
  ) {
    super(id, EffectType.EXPLOSION, position, duration, startTime);
    this.maxRadius = maxRadius;
    this.color = color;
  }

  update(deltaTime: number, currentTime: number): void {
    const progress = this.getProgress(currentTime);
    if (progress >= 1) {
      this.isActive = false;
    }
  }

  render(renderer: Renderer): void {
    const progress = this.getProgress(Date.now());
    const radius = this.maxRadius * progress;
    const alpha = 1 - progress;
    
    // Draw expanding explosion circle
    renderer.drawCircle(this.position, radius, {
      fillColor: this.color,
      alpha: alpha * 0.6
    });
    
    renderer.drawCircle(this.position, radius, {
      strokeColor: '#ffaa00',
      lineWidth: 2,
      alpha: alpha
    });
  }
}