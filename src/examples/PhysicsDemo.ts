import { PhysicsSystem, CollisionEvent } from '../systems/PhysicsSystem';
import { CollisionBodyFactory, CollisionResponseHandler } from '../systems/CollisionHelpers';
import { Enemy, EnemyType } from '../entities/Enemy';
import { Projectile, ProjectileType } from '../entities/Projectile';
import { Tower, TowerType } from '../entities/Tower';

/**
 * Demo showing physics system integration with game entities
 */
export class PhysicsDemo {
  private physicsSystem: PhysicsSystem;
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private towers: Tower[] = [];

  constructor() {
    this.physicsSystem = new PhysicsSystem();
    this.setupDemo();
  }

  /**
   * Set up demo scenario
   */
  private setupDemo(): void {
    // Create some enemies
    const enemy1 = new Enemy('enemy1', { x: 100, y: 100 }, EnemyType.PEASANT, {
      maxHealth: 50,
      speed: 30,
      armor: 0,
      reward: { gold: 5 }
    });

    const enemy2 = new Enemy('enemy2', { x: 200, y: 150 }, EnemyType.KNIGHT, {
      maxHealth: 100,
      speed: 25,
      armor: 10,
      reward: { gold: 15 }
    });

    this.enemies.push(enemy1, enemy2);

    // Create a tower
    const tower = new Tower('tower1', { x: 150, y: 125 }, TowerType.ARCHER_TOWER, {
      damage: 25,
      range: 80,
      attackSpeed: 1.0,
      cost: { gold: 50 }
    });

    this.towers.push(tower);

    // Create a projectile targeting enemy1
    const projectile = new Projectile('proj1', { x: 150, y: 125 }, ProjectileType.ARROW, 25, enemy1);
    this.projectiles.push(projectile);

    // Add collision bodies to physics system
    this.enemies.forEach(enemy => {
      const body = CollisionBodyFactory.createEnemyBody(enemy);
      this.physicsSystem.addBody(body);
    });

    this.towers.forEach(tower => {
      const body = CollisionBodyFactory.createTowerBody(tower);
      this.physicsSystem.addBody(body);
    });

    this.projectiles.forEach(projectile => {
      const body = CollisionBodyFactory.createProjectileBody(projectile);
      this.physicsSystem.addBody(body);
    });
  }

  /**
   * Update demo simulation
   */
  update(deltaTime: number): void {
    // Update projectiles
    this.projectiles.forEach(projectile => {
      projectile.update(deltaTime);
    });

    // Update physics system and get collision events
    const collisions = this.physicsSystem.update(deltaTime);

    // Handle collision events
    this.handleCollisions(collisions);

    // Remove inactive projectiles
    this.projectiles = this.projectiles.filter(projectile => {
      if (projectile.shouldBeRemoved()) {
        this.physicsSystem.removeBody(projectile.id);
        return false;
      }
      return true;
    });

    // Remove dead enemies
    this.enemies = this.enemies.filter(enemy => {
      if (!enemy.isAlive) {
        this.physicsSystem.removeBody(enemy.id);
        return false;
      }
      return true;
    });
  }

  /**
   * Handle collision events
   */
  private handleCollisions(collisions: CollisionEvent[]): void {
    collisions.forEach(collision => {
      const { bodyA, bodyB } = collision;

      // Find the actual entities
      const entityA = bodyA.entity;
      const entityB = bodyB.entity;

      // Handle projectile-enemy collisions
      if (this.isProjectile(entityA) && this.isEnemy(entityB)) {
        this.handleProjectileEnemyCollision(entityA as Projectile, entityB as Enemy);
      } else if (this.isEnemy(entityA) && this.isProjectile(entityB)) {
        this.handleProjectileEnemyCollision(entityB as Projectile, entityA as Enemy);
      }

      // Handle enemy-tower collisions (for pathfinding obstacles)
      if (this.isEnemy(entityA) && this.isTower(entityB)) {
        console.log(`Enemy ${entityA.id} collided with tower ${entityB.id}`);
      } else if (this.isTower(entityA) && this.isEnemy(entityB)) {
        console.log(`Enemy ${entityB.id} collided with tower ${entityA.id}`);
      }
    });
  }

  /**
   * Handle projectile hitting enemy
   */
  private handleProjectileEnemyCollision(projectile: Projectile, enemy: Enemy): void {
    if (!enemy.isAlive || !projectile.isActive) return;

    console.log(`Projectile ${projectile.id} hit enemy ${enemy.id} for ${projectile.damage} damage`);
    
    // Apply damage
    const actualDamage = enemy.takeDamage(projectile.damage);
    console.log(`Enemy ${enemy.id} took ${actualDamage} damage, health: ${enemy.health}/${enemy.maxHealth}`);

    // Handle splash damage if projectile has splash radius
    if (projectile.splashRadius) {
      this.handleSplashDamage(projectile, enemy);
    }

    // Deactivate projectile
    CollisionResponseHandler.handleProjectileEnemyCollision(projectile, enemy);

    if (!enemy.isAlive) {
      console.log(`Enemy ${enemy.id} was killed!`);
    }
  }

  /**
   * Handle splash damage from area effect projectiles
   */
  private handleSplashDamage(projectile: Projectile, primaryTarget: Enemy): void {
    const splashRadius = projectile.splashRadius!;
    const splashCenter = projectile.position;

    this.enemies.forEach(enemy => {
      if (enemy === primaryTarget || !enemy.isAlive) return;

      const distance = Math.sqrt(
        Math.pow(enemy.position.x - splashCenter.x, 2) + 
        Math.pow(enemy.position.y - splashCenter.y, 2)
      );

      if (distance <= splashRadius) {
        // Damage falloff based on distance
        const damageMultiplier = Math.max(0.3, 1 - (distance / splashRadius) * 0.7);
        const splashDamage = Math.floor(projectile.damage * damageMultiplier);
        
        const actualDamage = enemy.takeDamage(splashDamage);
        console.log(`Enemy ${enemy.id} took ${actualDamage} splash damage from ${projectile.id}`);
      }
    });
  }

  /**
   * Type guards for entity identification
   */
  private isProjectile(entity: any): boolean {
    return entity instanceof Projectile;
  }

  private isEnemy(entity: any): boolean {
    return entity instanceof Enemy;
  }

  private isTower(entity: any): boolean {
    return entity instanceof Tower;
  }

  /**
   * Get current state for debugging
   */
  getState() {
    return {
      enemies: this.enemies.map(e => ({
        id: e.id,
        position: e.position,
        health: e.health,
        maxHealth: e.maxHealth,
        isAlive: e.isAlive
      })),
      projectiles: this.projectiles.map(p => ({
        id: p.id,
        position: p.position,
        isActive: p.isActive,
        target: p.target.id
      })),
      towers: this.towers.map(t => ({
        id: t.id,
        position: t.position
      }))
    };
  }

  /**
   * Run demo simulation for specified duration
   */
  runDemo(durationMs: number = 5000, stepMs: number = 16): void {
    console.log('Starting Physics Demo...');
    console.log('Initial state:', this.getState());

    let elapsed = 0;
    const interval = setInterval(() => {
      this.update(stepMs);
      elapsed += stepMs;

      if (elapsed >= durationMs || this.projectiles.length === 0) {
        clearInterval(interval);
        console.log('Demo completed!');
        console.log('Final state:', this.getState());
      }
    }, stepMs);
  }
}