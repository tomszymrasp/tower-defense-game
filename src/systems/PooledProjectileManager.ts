import { ObjectPool } from '../utils/ObjectPool';
import { Projectile, ProjectileType, ProjectileFactory } from '../entities/Projectile';
import { Vector2D } from '../utils/Vector2D';
import { Enemy } from '../entities/Enemy';
import { TowerType } from '../entities/Tower';

/**
 * Pooled projectile for reuse
 */
class PooledProjectile extends Projectile {
    constructor() {
        // Initialize with dummy values - will be reset when acquired
        const dummyEnemy = {
            position: { x: 0, y: 0 }
        } as Enemy;
        super('', { x: 0, y: 0 }, ProjectileType.ARROW, 0, dummyEnemy);
    }

    /**
     * Reset projectile for reuse
     */
    reset(id: string, position: Vector2D, type: ProjectileType, damage: number, target: Enemy): void {
        this.id = id;
        this.position = { ...position };
        (this as any).type = type;
        (this as any).damage = damage;
        (this as any).target = target;
        this.isActive = true;
        this.trailEffectId = undefined;
        
        // Recalculate velocity
        this.velocity = this.calculateVelocity();
    }

    private calculateVelocity(): Vector2D {
        if (!this.target || !this.target.position) {
            return { x: 0, y: 0 };
        }
        
        const dx = this.target.position.x - this.position.x;
        const dy = this.target.position.y - this.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance === 0) {
            return { x: 0, y: 0 };
        }
        
        return {
            x: (dx / distance) * this.speed,
            y: (dy / distance) * this.speed
        };
    }
}

/**
 * Manager for pooled projectiles to reduce garbage collection
 */
export class PooledProjectileManager {
    private projectilePool: ObjectPool<PooledProjectile>;
    private activeProjectiles: Set<PooledProjectile> = new Set();
    private idCounter = 0;

    constructor(initialPoolSize: number = 50, maxPoolSize: number = 200) {
        this.projectilePool = new ObjectPool<PooledProjectile>(
            () => new PooledProjectile(),
            (projectile) => this.resetProjectile(projectile),
            initialPoolSize,
            maxPoolSize
        );
    }

    /**
     * Create a new projectile from the pool
     */
    createProjectile(position: Vector2D, towerType: TowerType, damage: number, target: Enemy): PooledProjectile {
        const projectile = this.projectilePool.acquire();
        const id = `pooled_projectile_${++this.idCounter}`;
        const projectileType = this.getProjectileTypeForTower(towerType);
        
        projectile.reset(id, position, projectileType, damage, target);
        this.activeProjectiles.add(projectile);
        
        return projectile;
    }

    /**
     * Update all active projectiles
     */
    update(deltaTime: number): void {
        const projectilesToRemove: PooledProjectile[] = [];

        for (const projectile of this.activeProjectiles) {
            projectile.update(deltaTime);
            
            if (projectile.shouldBeRemoved()) {
                projectilesToRemove.push(projectile);
            }
        }

        // Remove and return projectiles to pool
        for (const projectile of projectilesToRemove) {
            this.removeProjectile(projectile);
        }
    }

    /**
     * Remove projectile and return to pool
     */
    removeProjectile(projectile: PooledProjectile): void {
        if (this.activeProjectiles.has(projectile)) {
            this.activeProjectiles.delete(projectile);
            this.projectilePool.release(projectile);
        }
    }

    /**
     * Get all active projectiles
     */
    getActiveProjectiles(): PooledProjectile[] {
        return Array.from(this.activeProjectiles);
    }

    /**
     * Clear all projectiles
     */
    clear(): void {
        for (const projectile of this.activeProjectiles) {
            this.projectilePool.release(projectile);
        }
        this.activeProjectiles.clear();
    }

    /**
     * Get pool statistics
     */
    getPoolStats(): { active: number; pooled: number; total: number } {
        return {
            active: this.activeProjectiles.size,
            pooled: this.projectilePool.getPoolSize(),
            total: this.activeProjectiles.size + this.projectilePool.getPoolSize()
        };
    }

    private resetProjectile(projectile: PooledProjectile): void {
        projectile.isActive = false;
        projectile.trailEffectId = undefined;
        projectile.position = { x: 0, y: 0 };
        projectile.velocity = { x: 0, y: 0 };
    }

    private getProjectileTypeForTower(towerType: TowerType): ProjectileType {
        switch (towerType) {
            case TowerType.ARCHER_TOWER:
                return ProjectileType.ARROW;
            case TowerType.CANNON_TOWER:
                return ProjectileType.CANNONBALL;
            case TowerType.MAGIC_TOWER:
                return ProjectileType.MAGIC_BOLT;
            case TowerType.BALLISTA_TOWER:
                return ProjectileType.BALLISTA_BOLT;
            default:
                return ProjectileType.ARROW;
        }
    }
}