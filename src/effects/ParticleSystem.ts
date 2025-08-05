/**
 * Medieval-themed particle effects system
 * Handles magic attacks, explosions, and other visual effects
 */

import { Vector2D } from '../utils/Vector2D';
import { Renderer, RenderOptions } from '../rendering/Renderer';

export interface Particle {
  id: string;
  position: Vector2D;
  velocity: Vector2D;
  acceleration: Vector2D;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
  rotation: number;
  rotationSpeed: number;
  type: ParticleType;
}

export enum ParticleType {
  MAGIC_SPARK = 'magic_spark',
  EXPLOSION_FRAGMENT = 'explosion_fragment',
  SMOKE = 'smoke',
  FIRE = 'fire',
  BLOOD = 'blood',
  DUST = 'dust',
  ARROW_TRAIL = 'arrow_trail',
  MAGIC_CIRCLE = 'magic_circle'
}

export interface ParticleEmitterConfig {
  position: Vector2D;
  particleCount: number;
  particleType: ParticleType;
  duration: number;
  spread: number;
  speed: { min: number; max: number };
  life: { min: number; max: number };
  size: { min: number; max: number };
  colors: string[];
}

/**
 * Medieval particle system for visual effects
 */
export class ParticleSystem {
  private particles: Map<string, Particle> = new Map();
  private emitters: Map<string, ParticleEmitter> = new Map();
  private particleIdCounter = 0;
  private emitterIdCounter = 0;

  /**
   * Update all particles and emitters
   */
  update(deltaTime: number): void {
    // Update particles
    for (const [id, particle] of this.particles) {
      this.updateParticle(particle, deltaTime);
      
      // Remove dead particles
      if (particle.life <= 0) {
        this.particles.delete(id);
      }
    }

    // Update emitters
    for (const [id, emitter] of this.emitters) {
      emitter.update(deltaTime);
      
      // Generate new particles
      const newParticles = emitter.emit();
      newParticles.forEach(particle => {
        this.particles.set(particle.id, particle);
      });
      
      // Remove finished emitters
      if (emitter.isFinished()) {
        this.emitters.delete(id);
      }
    }
  }

  /**
   * Update individual particle
   */
  private updateParticle(particle: Particle, deltaTime: number): void {
    const dt = deltaTime / 1000; // Convert to seconds

    // Update physics
    particle.velocity.x += particle.acceleration.x * dt;
    particle.velocity.y += particle.acceleration.y * dt;
    particle.position.x += particle.velocity.x * dt;
    particle.position.y += particle.velocity.y * dt;

    // Update life
    particle.life -= deltaTime;
    
    // Update alpha based on life
    particle.alpha = Math.max(0, particle.life / particle.maxLife);
    
    // Update rotation
    particle.rotation += particle.rotationSpeed * dt;
    
    // Type-specific updates
    this.updateParticleByType(particle, dt);
  }

  /**
   * Update particle based on its type
   */
  private updateParticleByType(particle: Particle, deltaTime: number): void {
    switch (particle.type) {
      case ParticleType.MAGIC_SPARK:
        // Sparkles fade and shrink
        particle.size *= 0.995;
        break;
        
      case ParticleType.EXPLOSION_FRAGMENT:
        // Fragments slow down due to air resistance
        particle.velocity.x *= 0.98;
        particle.velocity.y *= 0.98;
        break;
        
      case ParticleType.SMOKE:
        // Smoke rises and expands
        particle.velocity.y -= 20 * deltaTime;
        particle.size *= 1.01;
        break;
        
      case ParticleType.FIRE:
        // Fire flickers and rises
        particle.velocity.y -= 30 * deltaTime;
        particle.size += Math.sin(Date.now() * 0.01) * 0.5;
        break;
        
      case ParticleType.BLOOD:
        // Blood drops fall with gravity
        particle.acceleration.y = 200;
        break;
        
      case ParticleType.DUST:
        // Dust settles slowly
        particle.velocity.x *= 0.99;
        particle.velocity.y += 10 * deltaTime;
        break;
        
      case ParticleType.ARROW_TRAIL:
        // Arrow trails fade quickly
        particle.alpha *= 0.95;
        break;
        
      case ParticleType.MAGIC_CIRCLE:
        // Magic circles expand and fade
        particle.size *= 1.02;
        break;
    }
  }

  /**
   * Render all particles
   */
  render(renderer: Renderer): void {
    for (const particle of this.particles.values()) {
      this.renderParticle(renderer, particle);
    }
  }

  /**
   * Render individual particle
   */
  private renderParticle(renderer: Renderer, particle: Particle): void {
    const options: RenderOptions = {
      alpha: particle.alpha
    };

    renderer.save();
    
    switch (particle.type) {
      case ParticleType.MAGIC_SPARK:
        this.renderMagicSpark(renderer, particle, options);
        break;
        
      case ParticleType.EXPLOSION_FRAGMENT:
        this.renderExplosionFragment(renderer, particle, options);
        break;
        
      case ParticleType.SMOKE:
        this.renderSmoke(renderer, particle, options);
        break;
        
      case ParticleType.FIRE:
        this.renderFire(renderer, particle, options);
        break;
        
      case ParticleType.BLOOD:
        this.renderBlood(renderer, particle, options);
        break;
        
      case ParticleType.DUST:
        this.renderDust(renderer, particle, options);
        break;
        
      case ParticleType.ARROW_TRAIL:
        this.renderArrowTrail(renderer, particle, options);
        break;
        
      case ParticleType.MAGIC_CIRCLE:
        this.renderMagicCircle(renderer, particle, options);
        break;
    }
    
    renderer.restore();
  }

  /**
   * Render magic spark particle
   */
  private renderMagicSpark(renderer: Renderer, particle: Particle, options: RenderOptions): void {
    // Draw star-like spark
    const ctx = renderer.getContext();
    const screenPos = renderer.worldToScreen(particle.position);
    
    ctx.globalAlpha = options.alpha || 1;
    ctx.fillStyle = particle.color;
    
    ctx.save();
    ctx.translate(screenPos.x, screenPos.y);
    ctx.rotate(particle.rotation);
    
    // Draw 4-pointed star
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const radius = (i % 2 === 0) ? particle.size : particle.size / 3;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.closePath();
    ctx.fill();
    
    ctx.restore();
  }

  /**
   * Render explosion fragment particle
   */
  private renderExplosionFragment(renderer: Renderer, particle: Particle, options: RenderOptions): void {
    options.fillColor = particle.color;
    renderer.drawRect(
      { x: particle.position.x - particle.size/2, y: particle.position.y - particle.size/2 },
      particle.size, particle.size, options
    );
  }

  /**
   * Render smoke particle
   */
  private renderSmoke(renderer: Renderer, particle: Particle, options: RenderOptions): void {
    options.fillColor = particle.color;
    renderer.drawCircle(particle.position, particle.size, options);
  }

  /**
   * Render fire particle
   */
  private renderFire(renderer: Renderer, particle: Particle, options: RenderOptions): void {
    // Draw flame shape
    const ctx = renderer.getContext();
    const screenPos = renderer.worldToScreen(particle.position);
    
    ctx.globalAlpha = options.alpha || 1;
    ctx.fillStyle = particle.color;
    
    ctx.beginPath();
    ctx.ellipse(screenPos.x, screenPos.y + particle.size/2, 
                particle.size/2, particle.size, 0, 0, 2 * Math.PI);
    ctx.fill();
    
    // Flame tip
    ctx.beginPath();
    ctx.moveTo(screenPos.x, screenPos.y - particle.size);
    ctx.lineTo(screenPos.x - particle.size/3, screenPos.y);
    ctx.lineTo(screenPos.x + particle.size/3, screenPos.y);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Render blood particle
   */
  private renderBlood(renderer: Renderer, particle: Particle, options: RenderOptions): void {
    options.fillColor = particle.color;
    renderer.drawCircle(particle.position, particle.size, options);
  }

  /**
   * Render dust particle
   */
  private renderDust(renderer: Renderer, particle: Particle, options: RenderOptions): void {
    options.fillColor = particle.color;
    renderer.drawCircle(particle.position, particle.size, options);
  }

  /**
   * Render arrow trail particle
   */
  private renderArrowTrail(renderer: Renderer, particle: Particle, options: RenderOptions): void {
    options.fillColor = particle.color;
    renderer.drawCircle(particle.position, particle.size, options);
  }

  /**
   * Render magic circle particle
   */
  private renderMagicCircle(renderer: Renderer, particle: Particle, options: RenderOptions): void {
    options.strokeColor = particle.color;
    options.lineWidth = 2;
    renderer.drawCircle(particle.position, particle.size, options);
    
    // Inner circle
    options.lineWidth = 1;
    renderer.drawCircle(particle.position, particle.size * 0.7, options);
  }

  /**
   * Create magic attack effect
   */
  createMagicAttack(position: Vector2D): string {
    const config: ParticleEmitterConfig = {
      position: { ...position },
      particleCount: 15,
      particleType: ParticleType.MAGIC_SPARK,
      duration: 500,
      spread: Math.PI * 2,
      speed: { min: 50, max: 150 },
      life: { min: 300, max: 800 },
      size: { min: 3, max: 8 },
      colors: ['#00FFFF', '#FF00FF', '#FFFF00', '#FFFFFF']
    };

    return this.createEmitter(config);
  }

  /**
   * Create explosion effect
   */
  createExplosion(position: Vector2D, intensity: number = 1): string {
    const config: ParticleEmitterConfig = {
      position: { ...position },
      particleCount: Math.floor(20 * intensity),
      particleType: ParticleType.EXPLOSION_FRAGMENT,
      duration: 200,
      spread: Math.PI * 2,
      speed: { min: 100 * intensity, max: 300 * intensity },
      life: { min: 500, max: 1200 },
      size: { min: 2, max: 6 },
      colors: ['#FF4500', '#FF6347', '#FFD700', '#FFA500']
    };

    return this.createEmitter(config);
  }

  /**
   * Create blood splatter effect
   */
  createBloodSplatter(position: Vector2D): string {
    const config: ParticleEmitterConfig = {
      position: { ...position },
      particleCount: 8,
      particleType: ParticleType.BLOOD,
      duration: 100,
      spread: Math.PI,
      speed: { min: 30, max: 80 },
      life: { min: 800, max: 1500 },
      size: { min: 2, max: 5 },
      colors: ['#8B0000', '#DC143C', '#B22222']
    };

    return this.createEmitter(config);
  }

  /**
   * Create arrow trail effect
   */
  createArrowTrail(position: Vector2D): string {
    const config: ParticleEmitterConfig = {
      position: { ...position },
      particleCount: 3,
      particleType: ParticleType.ARROW_TRAIL,
      duration: 50,
      spread: 0.2,
      speed: { min: 10, max: 30 },
      life: { min: 200, max: 400 },
      size: { min: 1, max: 3 },
      colors: ['#8B4513', '#A0522D']
    };

    return this.createEmitter(config);
  }

  /**
   * Create dust cloud effect
   */
  createDustCloud(position: Vector2D): string {
    const config: ParticleEmitterConfig = {
      position: { ...position },
      particleCount: 12,
      particleType: ParticleType.DUST,
      duration: 300,
      spread: Math.PI * 2,
      speed: { min: 20, max: 60 },
      life: { min: 1000, max: 2000 },
      size: { min: 3, max: 8 },
      colors: ['#D2B48C', '#DEB887', '#F5DEB3']
    };

    return this.createEmitter(config);
  }

  /**
   * Create particle emitter
   */
  private createEmitter(config: ParticleEmitterConfig): string {
    const id = `emitter_${++this.emitterIdCounter}`;
    const emitter = new ParticleEmitter(id, config, () => this.generateParticleId());
    this.emitters.set(id, emitter);
    return id;
  }

  /**
   * Generate unique particle ID
   */
  private generateParticleId(): string {
    return `particle_${++this.particleIdCounter}`;
  }

  /**
   * Clear all particles and emitters
   */
  clear(): void {
    this.particles.clear();
    this.emitters.clear();
  }

  /**
   * Get particle count for performance monitoring
   */
  getParticleCount(): number {
    return this.particles.size;
  }

  /**
   * Get emitter count for performance monitoring
   */
  getEmitterCount(): number {
    return this.emitters.size;
  }
}

/**
 * Particle emitter class
 */
class ParticleEmitter {
  private timeAlive = 0;
  private lastEmitTime = 0;
  private emitInterval: number;

  constructor(
    public readonly id: string,
    private config: ParticleEmitterConfig,
    private generateParticleId: () => string
  ) {
    this.emitInterval = config.duration / config.particleCount;
  }

  /**
   * Update emitter
   */
  update(deltaTime: number): void {
    this.timeAlive += deltaTime;
    this.lastEmitTime += deltaTime;
  }

  /**
   * Emit particles
   */
  emit(): Particle[] {
    const particles: Particle[] = [];
    
    while (this.lastEmitTime >= this.emitInterval && !this.isFinished()) {
      particles.push(this.createParticle());
      this.lastEmitTime -= this.emitInterval;
    }
    
    return particles;
  }

  /**
   * Create a single particle
   */
  private createParticle(): Particle {
    const angle = Math.random() * this.config.spread - this.config.spread / 2;
    const speed = this.config.speed.min + Math.random() * (this.config.speed.max - this.config.speed.min);
    const life = this.config.life.min + Math.random() * (this.config.life.max - this.config.life.min);
    const size = this.config.size.min + Math.random() * (this.config.size.max - this.config.size.min);
    const color = this.config.colors[Math.floor(Math.random() * this.config.colors.length)];

    return {
      id: this.generateParticleId(),
      position: { ...this.config.position },
      velocity: {
        x: Math.cos(angle) * speed,
        y: Math.sin(angle) * speed
      },
      acceleration: { x: 0, y: 0 },
      life,
      maxLife: life,
      size,
      color,
      alpha: 1,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 4,
      type: this.config.particleType
    };
  }

  /**
   * Check if emitter is finished
   */
  isFinished(): boolean {
    return this.timeAlive >= this.config.duration;
  }
}