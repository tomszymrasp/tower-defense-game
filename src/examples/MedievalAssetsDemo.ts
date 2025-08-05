/**
 * Demo showcasing medieval-themed visual assets
 * Demonstrates sprite rendering, tile textures, and particle effects
 */

import { Renderer } from '../rendering/Renderer';
import { SpriteRenderer } from '../rendering/SpriteRenderer';
import { ParticleSystem } from '../effects/ParticleSystem';
import { TowerType } from '../entities/Tower';
import { EnemyType } from '../entities/Enemy';
import { TileType } from '../map/Tile';
import { Vector2D } from '../utils/Vector2D';

export class MedievalAssetsDemo {
  private renderer: Renderer;
  private spriteRenderer: SpriteRenderer;
  private particleSystem: ParticleSystem;
  private canvas: HTMLCanvasElement;
  private animationTime: number = 0;
  private isRunning: boolean = false;

  constructor() {
    // Create canvas
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024;
    this.canvas.height = 768;
    this.canvas.style.border = '2px solid #8B4513';
    this.canvas.style.backgroundColor = '#2F4F2F';

    // Initialize systems
    this.renderer = new Renderer(this.canvas);
    this.spriteRenderer = new SpriteRenderer();
    this.particleSystem = new ParticleSystem();
  }

  /**
   * Initialize the demo
   */
  async initialize(): Promise<void> {
    await this.spriteRenderer.initialize();
    
    // Add canvas to document
    document.body.appendChild(this.canvas);
    
    // Add title
    const title = document.createElement('h2');
    title.textContent = 'Medieval Tower Defense - Visual Assets Demo';
    title.style.color = '#8B4513';
    title.style.fontFamily = 'serif';
    title.style.textAlign = 'center';
    document.body.insertBefore(title, this.canvas);

    // Add controls
    this.createControls();
  }

  /**
   * Create demo controls
   */
  private createControls(): void {
    const controlsDiv = document.createElement('div');
    controlsDiv.style.textAlign = 'center';
    controlsDiv.style.margin = '10px';
    controlsDiv.style.fontFamily = 'serif';

    const startButton = document.createElement('button');
    startButton.textContent = 'Start Demo';
    startButton.style.padding = '10px 20px';
    startButton.style.margin = '5px';
    startButton.style.backgroundColor = '#8B4513';
    startButton.style.color = 'white';
    startButton.style.border = 'none';
    startButton.style.borderRadius = '5px';
    startButton.style.cursor = 'pointer';
    startButton.onclick = () => this.start();

    const stopButton = document.createElement('button');
    stopButton.textContent = 'Stop Demo';
    stopButton.style.padding = '10px 20px';
    stopButton.style.margin = '5px';
    stopButton.style.backgroundColor = '#654321';
    stopButton.style.color = 'white';
    stopButton.style.border = 'none';
    stopButton.style.borderRadius = '5px';
    stopButton.style.cursor = 'pointer';
    stopButton.onclick = () => this.stop();

    const effectsButton = document.createElement('button');
    effectsButton.textContent = 'Trigger Effects';
    effectsButton.style.padding = '10px 20px';
    effectsButton.style.margin = '5px';
    effectsButton.style.backgroundColor = '#9370DB';
    effectsButton.style.color = 'white';
    effectsButton.style.border = 'none';
    effectsButton.style.borderRadius = '5px';
    effectsButton.style.cursor = 'pointer';
    effectsButton.onclick = () => this.triggerEffects();

    controlsDiv.appendChild(startButton);
    controlsDiv.appendChild(stopButton);
    controlsDiv.appendChild(effectsButton);

    document.body.appendChild(controlsDiv);

    // Add description
    const description = document.createElement('div');
    description.innerHTML = `
      <h3 style="color: #8B4513; font-family: serif;">Features Demonstrated:</h3>
      <ul style="font-family: serif; color: #654321;">
        <li><strong>Medieval Towers:</strong> Archer, Cannon, Magic, and Ballista towers with attack animations</li>
        <li><strong>Enemy Units:</strong> Peasants, Knights, Cavalry, and Siege Engines with walking animations</li>
        <li><strong>Tile Textures:</strong> Grass, Stone paths, Castle walls, Water, and Forest tiles</li>
        <li><strong>Particle Effects:</strong> Magic attacks, explosions, blood splatters, and dust clouds</li>
      </ul>
    `;
    document.body.appendChild(description);
  }

  /**
   * Start the demo animation
   */
  start(): void {
    if (this.isRunning) return;
    
    this.isRunning = true;
    this.animationTime = 0;
    this.animate();
  }

  /**
   * Stop the demo animation
   */
  stop(): void {
    this.isRunning = false;
  }

  /**
   * Trigger particle effects
   */
  triggerEffects(): void {
    // Magic attack at random position
    const magicPos: Vector2D = {
      x: 200 + Math.random() * 600,
      y: 200 + Math.random() * 400
    };
    this.particleSystem.createMagicAttack(magicPos);

    // Explosion at random position
    const explosionPos: Vector2D = {
      x: 200 + Math.random() * 600,
      y: 200 + Math.random() * 400
    };
    this.particleSystem.createExplosion(explosionPos);

    // Blood splatter at random position
    const bloodPos: Vector2D = {
      x: 200 + Math.random() * 600,
      y: 200 + Math.random() * 400
    };
    this.particleSystem.createBloodSplatter(bloodPos);

    // Dust cloud at random position
    const dustPos: Vector2D = {
      x: 200 + Math.random() * 600,
      y: 200 + Math.random() * 400
    };
    this.particleSystem.createDustCloud(dustPos);
  }

  /**
   * Main animation loop
   */
  private animate(): void {
    if (!this.isRunning) return;

    const deltaTime = 16; // ~60 FPS
    this.animationTime += deltaTime;

    // Clear canvas
    this.renderer.clear('#2F4F2F');

    // Render tile background
    this.renderTileBackground();

    // Render towers
    this.renderTowers();

    // Render enemies
    this.renderEnemies();

    // Update and render particles
    this.particleSystem.update(deltaTime);
    this.particleSystem.render(this.renderer);

    // Add some automatic effects
    if (this.animationTime % 2000 < deltaTime) {
      this.triggerEffects();
    }

    requestAnimationFrame(() => this.animate());
  }

  /**
   * Render tile background
   */
  private renderTileBackground(): void {
    const tileSize = 64;
    const tilesX = Math.ceil(this.canvas.width / tileSize);
    const tilesY = Math.ceil(this.canvas.height / tileSize);

    for (let y = 0; y < tilesY; y++) {
      for (let x = 0; x < tilesX; x++) {
        const position: Vector2D = { x: x * tileSize, y: y * tileSize };
        
        // Create a pattern with different tile types
        let tileType: TileType;
        if (y < 2 || y > tilesY - 3) {
          tileType = TileType.FOREST;
        } else if (x < 2 || x > tilesX - 3) {
          tileType = TileType.CASTLE_WALL;
        } else if (Math.abs(x - tilesX/2) < 2) {
          tileType = TileType.STONE_PATH;
        } else if ((x + y) % 8 === 0) {
          tileType = TileType.WATER;
        } else {
          tileType = TileType.GRASS;
        }

        this.spriteRenderer.renderTile(this.renderer, tileType, position, tileSize);
      }
    }
  }

  /**
   * Render towers
   */
  private renderTowers(): void {
    const towers = [
      { type: TowerType.ARCHER_TOWER, pos: { x: 200, y: 200 }, level: 1 },
      { type: TowerType.CANNON_TOWER, pos: { x: 400, y: 200 }, level: 2 },
      { type: TowerType.MAGIC_TOWER, pos: { x: 600, y: 200 }, level: 3 },
      { type: TowerType.BALLISTA_TOWER, pos: { x: 800, y: 200 }, level: 1 },
    ];

    towers.forEach((tower, index) => {
      const isAttacking = Math.floor(this.animationTime / 1000) % 4 === index;
      this.spriteRenderer.renderTower(
        this.renderer, 
        tower.type, 
        tower.pos, 
        tower.level, 
        isAttacking
      );
    });
  }

  /**
   * Render enemies
   */
  private renderEnemies(): void {
    const enemies = [
      { type: EnemyType.PEASANT, basePos: { x: 150, y: 400 } },
      { type: EnemyType.KNIGHT, basePos: { x: 350, y: 400 } },
      { type: EnemyType.CAVALRY, basePos: { x: 550, y: 400 } },
      { type: EnemyType.SIEGE_ENGINE, basePos: { x: 750, y: 400 } },
    ];

    enemies.forEach((enemy, index) => {
      // Animate movement
      const offset = Math.sin((this.animationTime + index * 500) / 1000) * 50;
      const position: Vector2D = {
        x: enemy.basePos.x + offset,
        y: enemy.basePos.y
      };

      this.spriteRenderer.renderEnemy(
        this.renderer,
        enemy.type,
        position,
        this.animationTime + index * 200
      );
    });
  }

  /**
   * Clean up the demo
   */
  destroy(): void {
    this.stop();
    if (this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
  }
}

// Auto-start demo if this file is loaded directly
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', async () => {
    const demo = new MedievalAssetsDemo();
    await demo.initialize();
    
    // Auto-start after a short delay
    setTimeout(() => {
      demo.start();
    }, 1000);
  });
}