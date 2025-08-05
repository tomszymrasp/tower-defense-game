import { ObjectPool } from '../utils/ObjectPool';
import { 
    AnimationEffect, 
    EffectType, 
    ProjectileTrailEffect, 
    ImpactEffect, 
    DamageNumberEffect, 
    MuzzleFlashEffect, 
    ExplosionEffect 
} from './AnimationEffect';
import { Vector2D } from '../utils/Vector2D';
import { Renderer } from '../rendering/Renderer';

/**
 * Pooled effect wrapper for reuse
 */
class PooledEffect {
    private effect: AnimationEffect | null = null;
    private isInUse = false;

    setEffect(effect: AnimationEffect): void {
        this.effect = effect;
        this.isInUse = true;
    }

    getEffect(): AnimationEffect | null {
        return this.effect;
    }

    reset(): void {
        this.effect = null;
        this.isInUse = false;
    }

    isActive(): boolean {
        return this.isInUse && this.effect !== null && this.effect.isActive;
    }

    shouldRemove(currentTime: number): boolean {
        return !this.isInUse || !this.effect || this.effect.shouldRemove(currentTime);
    }

    update(deltaTime: number, currentTime: number): void {
        if (this.effect && this.isInUse) {
            this.effect.update(deltaTime, currentTime);
        }
    }

    render(renderer: Renderer): void {
        if (this.effect && this.isInUse) {
            this.effect.render(renderer);
        }
    }
}

/**
 * Pooled effects manager to reduce garbage collection from effect creation
 */
export class PooledEffectsManager {
    private effectPools: Map<EffectType, ObjectPool<PooledEffect>> = new Map();
    private activeEffects: Set<PooledEffect> = new Set();
    private idCounter = 0;

    constructor() {
        this.initializePools();
    }

    private initializePools(): void {
        // Initialize pools for each effect type
        const effectTypes = Object.values(EffectType);
        
        effectTypes.forEach(type => {
            const pool = new ObjectPool<PooledEffect>(
                () => new PooledEffect(),
                (effect) => effect.reset(),
                10, // Initial size
                50  // Max size
            );
            this.effectPools.set(type, pool);
        });
    }

    /**
     * Create a projectile trail effect
     */
    createProjectileTrail(
        position: Vector2D,
        maxTrailLength: number = 10,
        trailWidth: number = 2,
        color: string = '#ffff00',
        duration: number = 500
    ): string {
        const id = `trail_${++this.idCounter}`;
        const effect = new ProjectileTrailEffect(
            id, position, maxTrailLength, trailWidth, color, duration, Date.now()
        );
        
        return this.addEffect(EffectType.PROJECTILE_TRAIL, effect);
    }

    /**
     * Create an impact effect
     */
    createImpactEffect(
        position: Vector2D,
        radius: number = 20,
        color: string = '#ff6600',
        duration: number = 300
    ): string {
        const id = `impact_${++this.idCounter}`;
        const effect = new ImpactEffect(id, position, radius, color, duration, Date.now());
        
        return this.addEffect(EffectType.IMPACT_EFFECT, effect);
    }

    /**
     * Create a damage number effect
     */
    createDamageNumber(
        position: Vector2D,
        damage: number,
        color: string = '#ffff00',
        fontSize: number = 16,
        duration: number = 1000
    ): string {
        const id = `damage_${++this.idCounter}`;
        const effect = new DamageNumberEffect(
            id, position, damage, color, fontSize, duration, Date.now()
        );
        
        return this.addEffect(EffectType.DAMAGE_NUMBER, effect);
    }

    /**
     * Create a muzzle flash effect
     */
    createMuzzleFlash(
        position: Vector2D,
        direction: Vector2D,
        length: number = 15,
        color: string = '#ffff00',
        duration: number = 100
    ): string {
        const id = `muzzle_${++this.idCounter}`;
        const effect = new MuzzleFlashEffect(
            id, position, direction, length, color, duration, Date.now()
        );
        
        return this.addEffect(EffectType.MUZZLE_FLASH, effect);
    }

    /**
     * Create an explosion effect
     */
    createExplosion(
        position: Vector2D,
        maxRadius: number = 40,
        color: string = '#ff4400',
        duration: number = 400
    ): string {
        const id = `explosion_${++this.idCounter}`;
        const effect = new ExplosionEffect(id, position, maxRadius, color, duration, Date.now());
        
        return this.addEffect(EffectType.EXPLOSION, effect);
    }

    /**
     * Add effect to pool
     */
    private addEffect(type: EffectType, effect: AnimationEffect): string {
        const pool = this.effectPools.get(type);
        if (!pool) {
            console.warn(`No pool found for effect type: ${type}`);
            return '';
        }

        const pooledEffect = pool.acquire();
        pooledEffect.setEffect(effect);
        this.activeEffects.add(pooledEffect);
        
        return effect.id;
    }

    /**
     * Update all active effects
     */
    update(deltaTime: number): void {
        const currentTime = Date.now();
        const effectsToRemove: PooledEffect[] = [];

        for (const pooledEffect of this.activeEffects) {
            pooledEffect.update(deltaTime, currentTime);
            
            if (pooledEffect.shouldRemove(currentTime)) {
                effectsToRemove.push(pooledEffect);
            }
        }

        // Remove expired effects and return to pools
        for (const pooledEffect of effectsToRemove) {
            this.removeEffect(pooledEffect);
        }
    }

    /**
     * Render all active effects
     */
    render(renderer: Renderer): void {
        for (const pooledEffect of this.activeEffects) {
            if (pooledEffect.isActive()) {
                pooledEffect.render(renderer);
            }
        }
    }

    /**
     * Remove effect and return to pool
     */
    private removeEffect(pooledEffect: PooledEffect): void {
        if (this.activeEffects.has(pooledEffect)) {
            this.activeEffects.delete(pooledEffect);
            
            // Find the appropriate pool and return the effect
            const effect = pooledEffect.getEffect();
            if (effect) {
                const pool = this.effectPools.get(effect.type);
                if (pool) {
                    pool.release(pooledEffect);
                }
            }
        }
    }

    /**
     * Update projectile trail position
     */
    updateProjectileTrail(effectId: string, position: Vector2D): void {
        for (const pooledEffect of this.activeEffects) {
            const effect = pooledEffect.getEffect();
            if (effect && effect.id === effectId && effect.type === EffectType.PROJECTILE_TRAIL) {
                (effect as ProjectileTrailEffect).addPosition(position);
                break;
            }
        }
    }

    /**
     * Clear all effects
     */
    clear(): void {
        for (const pooledEffect of this.activeEffects) {
            const effect = pooledEffect.getEffect();
            if (effect) {
                const pool = this.effectPools.get(effect.type);
                if (pool) {
                    pool.release(pooledEffect);
                }
            }
        }
        this.activeEffects.clear();
    }

    /**
     * Get pool statistics
     */
    getPoolStats(): Record<EffectType, { active: number; pooled: number; total: number }> {
        const stats: Record<string, { active: number; pooled: number; total: number }> = {};
        
        for (const [type, pool] of this.effectPools) {
            const activeCount = Array.from(this.activeEffects)
                .filter(pe => pe.getEffect()?.type === type).length;
            const pooledCount = pool.getPoolSize();
            
            stats[type] = {
                active: activeCount,
                pooled: pooledCount,
                total: activeCount + pooledCount
            };
        }
        
        return stats as Record<EffectType, { active: number; pooled: number; total: number }>;
    }
}