import { EnemyFactory, EnemyType } from '../entities/EnemyFactory';
import { MovementComponent } from '../components/MovementComponent';
import { PathfindingSystem } from '../pathfinding/PathfindingSystem';
import { GameMap, MapConfig } from '../map/GameMap';
import { TileType } from '../map/Tile';
import { Enemy } from '../entities/Enemy';

/**
 * Demo showing enemy movement along predefined paths
 * This demonstrates the integration of Enemy, MovementComponent, and PathfindingSystem
 */
export class EnemyMovementDemo {
  private gameMap: GameMap;
  private pathfindingSystem: PathfindingSystem;

  constructor() {
    // Create a simple map for demonstration
    const mapConfig: MapConfig = {
      width: 10,
      height: 6,
      tileSize: 64,
      layout: [
        [TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS],
        [TileType.GRASS, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.GRASS],
        [TileType.GRASS, TileType.STONE_PATH, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.STONE_PATH, TileType.GRASS],
        [TileType.GRASS, TileType.STONE_PATH, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.STONE_PATH, TileType.GRASS],
        [TileType.GRASS, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.STONE_PATH, TileType.GRASS],
        [TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS, TileType.GRASS]
      ],
      paths: [
        {
          waypoints: [
            { x: 64, y: 96 },   // Start at (1,1) in world coordinates
            { x: 512, y: 96 },  // Move right to (8,1)
            { x: 512, y: 288 }, // Move down to (8,4)
            { x: 64, y: 288 }   // Move left to (1,4)
          ],
          difficulty: 1
        }
      ],
      spawnPoints: [{ x: 64, y: 96 }],
      endPoints: [{ x: 64, y: 288 }]
    };

    this.gameMap = GameMap.fromConfig(mapConfig);
    this.pathfindingSystem = new PathfindingSystem(this.gameMap);
  }

  /**
   * Create and demonstrate different enemy types with movement
   */
  demonstrateEnemyMovement(): void {
    console.log('=== Enemy Movement Demo ===\n');

    // Create different enemy types
    const enemies = [
      EnemyFactory.createEnemy(EnemyType.PEASANT, { x: 64, y: 96 }),
      EnemyFactory.createEnemy(EnemyType.KNIGHT, { x: 64, y: 96 }),
      EnemyFactory.createEnemy(EnemyType.CAVALRY, { x: 64, y: 96 }),
      EnemyFactory.createEnemy(EnemyType.SIEGE_ENGINE, { x: 64, y: 96 })
    ];

    // Get the predefined path
    const paths = this.pathfindingSystem.getPredefinedPaths();
    const mainPath = paths[0];

    console.log('Path waypoints:');
    mainPath.waypoints.forEach((waypoint, index) => {
      console.log(`  ${index + 1}. (${waypoint.x}, ${waypoint.y})`);
    });
    console.log();

    // Set up movement for each enemy
    enemies.forEach((enemy) => {
      console.log(`${EnemyFactory.getEnemyTypeName(enemy.type)}:`);
      console.log(`  Health: ${enemy.health}/${enemy.maxHealth}`);
      console.log(`  Speed: ${enemy.speed} pixels/second`);
      console.log(`  Armor: ${enemy.armor}%`);
      console.log(`  Reward: ${JSON.stringify(enemy.reward)}`);

      // Create movement component
      const movementComponent = new MovementComponent(
        enemy.position,
        enemy.speed,
        this.pathfindingSystem
      );

      // Set the path
      movementComponent.setPath(mainPath.waypoints);
      enemy.addComponent(movementComponent);

      // Simulate movement for a few seconds
      console.log('  Movement simulation:');
      this.simulateMovement(enemy, movementComponent, 10); // 10 seconds
      console.log();
    });
  }

  /**
   * Simulate enemy movement for a given duration
   */
  private simulateMovement(enemy: Enemy, movementComponent: MovementComponent, duration: number): void {
    const deltaTime = 1.0; // 1 second per update
    let currentTime = 0;

    while (currentTime < duration && movementComponent.isFollowingPath()) {
      const oldPosition = { ...enemy.position };
      
      // Update movement
      movementComponent.update(deltaTime);
      
      const distance = Math.sqrt(
        Math.pow(enemy.position.x - oldPosition.x, 2) + 
        Math.pow(enemy.position.y - oldPosition.y, 2)
      );

      console.log(`    t=${currentTime}s: Position (${Math.round(enemy.position.x)}, ${Math.round(enemy.position.y)}), moved ${Math.round(distance)} pixels`);
      
      currentTime += deltaTime;
    }

    if (!movementComponent.isFollowingPath()) {
      console.log(`    Enemy reached the end of the path!`);
    } else {
      console.log(`    Simulation ended, enemy still moving...`);
    }
  }

  /**
   * Demonstrate enemy combat mechanics
   */
  demonstrateCombat(): void {
    console.log('\n=== Enemy Combat Demo ===\n');

    const knight = EnemyFactory.createEnemy(EnemyType.KNIGHT, { x: 100, y: 100 });
    
    console.log(`${EnemyFactory.getEnemyTypeName(knight.type)} Combat Test:`);
    console.log(`Initial Health: ${knight.health}/${knight.maxHealth} (${Math.round(knight.getHealthPercentage() * 100)}%)`);
    console.log(`Armor: ${knight.armor}%\n`);

    // Simulate taking damage
    const damages = [30, 50, 40, 60];
    damages.forEach((damage, index) => {
      if (knight.isAlive) {
        const actualDamage = knight.takeDamage(damage);
        console.log(`Attack ${index + 1}: ${damage} damage → ${actualDamage} actual damage (armor reduction)`);
        console.log(`  Health: ${knight.health}/${knight.maxHealth} (${Math.round(knight.getHealthPercentage() * 100)}%)`);
        console.log(`  Status: ${knight.isAlive ? 'Alive' : 'Dead'}\n`);
      }
    });

    if (!knight.isAlive) {
      console.log(`Knight defeated! Reward: ${JSON.stringify(knight.reward)}`);
    }
  }

  /**
   * Demonstrate wave scaling with multipliers
   */
  demonstrateWaveScaling(): void {
    console.log('\n=== Wave Scaling Demo ===\n');

    const waves = [
      { wave: 1, healthMult: 1.0, speedMult: 1.0, rewardMult: 1.0 },
      { wave: 5, healthMult: 2.0, speedMult: 1.2, rewardMult: 1.5 },
      { wave: 10, healthMult: 4.0, speedMult: 1.5, rewardMult: 2.0 }
    ];

    waves.forEach(({ wave, healthMult, speedMult, rewardMult }) => {
      console.log(`Wave ${wave} Enemies:`);
      
      const enemyTypes = [EnemyType.PEASANT, EnemyType.KNIGHT, EnemyType.CAVALRY, EnemyType.SIEGE_ENGINE];
      enemyTypes.forEach(enemyType => {
        const enemy = EnemyFactory.createEnemyWithMultipliers(
          enemyType,
          { x: 0, y: 0 },
          healthMult,
          speedMult,
          rewardMult
        );

        console.log(`  ${EnemyFactory.getEnemyTypeName(enemyType)}:`);
        console.log(`    Health: ${enemy.maxHealth} (${healthMult}x)`);
        console.log(`    Speed: ${enemy.speed} (${speedMult}x)`);
        console.log(`    Reward: ${JSON.stringify(enemy.reward)} (${rewardMult}x)`);
      });
      console.log();
    });
  }

  /**
   * Run all demonstrations
   */
  runDemo(): void {
    this.demonstrateEnemyMovement();
    this.demonstrateCombat();
    this.demonstrateWaveScaling();
  }
}

// Export for use in other files
export function runEnemyDemo(): void {
  const demo = new EnemyMovementDemo();
  demo.runDemo();
}