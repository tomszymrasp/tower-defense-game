/**
 * Medieval-themed sprite rendering system
 * Handles sprite loading, caching, and rendering for towers, enemies, and tiles
 */

import { Vector2D } from '../utils/Vector2D';
import { Renderer, RenderOptions } from './Renderer';
import { TowerType } from '../entities/Tower';
import { EnemyType } from '../entities/Enemy';
import { TileType } from '../map/Tile';

export interface SpriteInfo {
  width: number;
  height: number;
  offsetX?: number;
  offsetY?: number;
}

export interface AnimationFrame {
  x: number;
  y: number;
  width: number;
  height: number;
  duration: number;
}

export interface Animation {
  frames: AnimationFrame[];
  loop: boolean;
  totalDuration: number;
}

/**
 * Medieval sprite renderer with asset management
 */
export class SpriteRenderer {
  private spriteCache: Map<string, HTMLImageElement> = new Map();
  private spriteSheets: Map<string, HTMLCanvasElement> = new Map();
  private animations: Map<string, Animation> = new Map();
  private loadingPromises: Map<string, Promise<HTMLImageElement>> = new Map();

  constructor() {
    this.initializeMedievalAssets();
  }

  /**
   * Initialize medieval-themed sprite definitions
   */
  private initializeMedievalAssets(): void {
    // Define tower animations
    this.animations.set('archer_tower_idle', {
      frames: [
        { x: 0, y: 0, width: 32, height: 48, duration: 1000 }
      ],
      loop: true,
      totalDuration: 1000
    });

    this.animations.set('archer_tower_attack', {
      frames: [
        { x: 32, y: 0, width: 32, height: 48, duration: 100 },
        { x: 64, y: 0, width: 32, height: 48, duration: 100 },
        { x: 96, y: 0, width: 32, height: 48, duration: 100 },
        { x: 0, y: 0, width: 32, height: 48, duration: 200 }
      ],
      loop: false,
      totalDuration: 500
    });

    this.animations.set('cannon_tower_idle', {
      frames: [
        { x: 0, y: 48, width: 40, height: 56, duration: 1000 }
      ],
      loop: true,
      totalDuration: 1000
    });

    this.animations.set('cannon_tower_attack', {
      frames: [
        { x: 40, y: 48, width: 40, height: 56, duration: 150 },
        { x: 80, y: 48, width: 40, height: 56, duration: 150 },
        { x: 0, y: 48, width: 40, height: 56, duration: 200 }
      ],
      loop: false,
      totalDuration: 500
    });

    // Define enemy animations
    this.animations.set('peasant_walk', {
      frames: [
        { x: 0, y: 104, width: 24, height: 32, duration: 200 },
        { x: 24, y: 104, width: 24, height: 32, duration: 200 },
        { x: 48, y: 104, width: 24, height: 32, duration: 200 },
        { x: 72, y: 104, width: 24, height: 32, duration: 200 }
      ],
      loop: true,
      totalDuration: 800
    });

    this.animations.set('knight_walk', {
      frames: [
        { x: 0, y: 136, width: 28, height: 36, duration: 150 },
        { x: 28, y: 136, width: 28, height: 36, duration: 150 },
        { x: 56, y: 136, width: 28, height: 36, duration: 150 },
        { x: 84, y: 136, width: 28, height: 36, duration: 150 }
      ],
      loop: true,
      totalDuration: 600
    });
  }

  /**
   * Create procedural medieval sprites
   */
  private createMedievalSprites(): void {
    // Create tower sprites
    this.createTowerSprites();
    this.createEnemySprites();
    this.createTileTextures();
  }

  /**
   * Create medieval tower sprites
   */
  private createTowerSprites(): void {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Archer Tower
    this.drawArcherTower(ctx, 16, 24, 0, 0);
    this.drawArcherTower(ctx, 16, 24, 32, 0, true); // Attack frame

    // Cannon Tower
    this.drawCannonTower(ctx, 20, 28, 0, 48);
    this.drawCannonTower(ctx, 20, 28, 40, 48, true); // Attack frame

    // Magic Tower
    this.drawMagicTower(ctx, 18, 32, 0, 104);

    // Ballista Tower
    this.drawBallistaTower(ctx, 24, 28, 0, 136);

    this.spriteSheets.set('towers', canvas);
  }

  /**
   * Draw archer tower sprite
   */
  private drawArcherTower(ctx: CanvasRenderingContext2D, width: number, height: number, x: number, y: number, attacking: boolean = false): void {
    // Base structure
    ctx.fillStyle = '#8B4513'; // Brown
    ctx.fillRect(x + 4, y + height - 8, width - 8, 8);

    // Tower body
    ctx.fillStyle = '#A0522D';
    ctx.fillRect(x + 2, y + 8, width - 4, height - 16);

    // Roof
    ctx.fillStyle = '#654321';
    ctx.beginPath();
    ctx.moveTo(x + width / 2, y);
    ctx.lineTo(x, y + 12);
    ctx.lineTo(x + width, y + 12);
    ctx.closePath();
    ctx.fill();

    // Windows
    ctx.fillStyle = '#2F4F4F';
    ctx.fillRect(x + 4, y + 12, 4, 4);
    ctx.fillRect(x + width - 8, y + 12, 4, 4);

    // Archer (if attacking)
    if (attacking) {
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(x + width / 2 - 2, y + 16, 4, 6);

      // Bow
      ctx.strokeStyle = '#654321';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + width / 2 + 4, y + 18, 3, 0, Math.PI);
      ctx.stroke();
    }
  }

  /**
   * Draw cannon tower sprite
   */
  private drawCannonTower(ctx: CanvasRenderingContext2D, width: number, height: number, x: number, y: number, attacking: boolean = false): void {
    // Base
    ctx.fillStyle = '#696969';
    ctx.fillRect(x + 2, y + height - 12, width - 4, 12);

    // Tower body
    ctx.fillStyle = '#808080';
    ctx.fillRect(x + 4, y + 8, width - 8, height - 20);

    // Cannon
    ctx.fillStyle = '#2F2F2F';
    ctx.fillRect(x + width - 4, y + height / 2 - 2, 8, 4);

    // Muzzle flash (if attacking)
    if (attacking) {
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(x + width + 4, y + height / 2, 6, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#FF4500';
      ctx.beginPath();
      ctx.arc(x + width + 4, y + height / 2, 3, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Battlements
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#A0A0A0';
      ctx.fillRect(x + 4 + i * 4, y + 4, 2, 6);
    }
  }

  /**
   * Draw magic tower sprite
   */
  private drawMagicTower(ctx: CanvasRenderingContext2D, width: number, height: number, x: number, y: number): void {
    // Base
    ctx.fillStyle = '#4B0082';
    ctx.fillRect(x + 3, y + height - 8, width - 6, 8);

    // Tower body
    ctx.fillStyle = '#6A5ACD';
    ctx.fillRect(x + 2, y + 8, width - 4, height - 16);

    // Crystal top
    ctx.fillStyle = '#00FFFF';
    ctx.beginPath();
    ctx.moveTo(x + width / 2, y);
    ctx.lineTo(x + 2, y + 10);
    ctx.lineTo(x + width - 2, y + 10);
    ctx.closePath();
    ctx.fill();

    // Magical runes
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(x + 4, y + 12, 2, 2);
    ctx.fillRect(x + width - 6, y + 16, 2, 2);
    ctx.fillRect(x + width / 2 - 1, y + 20, 2, 2);
  }

  /**
   * Draw ballista tower sprite
   */
  private drawBallistaTower(ctx: CanvasRenderingContext2D, width: number, height: number, x: number, y: number): void {
    // Base platform
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x, y + height - 8, width, 8);

    // Support posts
    ctx.fillStyle = '#654321';
    ctx.fillRect(x + 2, y + 8, 3, height - 16);
    ctx.fillRect(x + width - 5, y + 8, 3, height - 16);

    // Ballista frame
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x + 4, y + 12, width - 8, 4);

    // Bolt
    ctx.fillStyle = '#2F2F2F';
    ctx.fillRect(x + 6, y + 13, 8, 2);

    // String
    ctx.strokeStyle = '#654321';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 14);
    ctx.lineTo(x + width - 4, y + 14);
    ctx.stroke();
  }

  /**
   * Create medieval enemy sprites
   */
  private createEnemySprites(): void {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Peasant walking animation
    for (let frame = 0; frame < 4; frame++) {
      this.drawPeasant(ctx, 12, 16, frame * 24, 104, frame);
    }

    // Knight walking animation
    for (let frame = 0; frame < 4; frame++) {
      this.drawKnight(ctx, 14, 18, frame * 28, 136, frame);
    }

    // Cavalry
    this.drawCavalry(ctx, 20, 24, 0, 172);

    // Siege Engine
    this.drawSiegeEngine(ctx, 32, 20, 0, 200);

    this.spriteSheets.set('enemies', canvas);
  }

  /**
   * Draw peasant sprite
   */
  private drawPeasant(ctx: CanvasRenderingContext2D, width: number, height: number, x: number, y: number, frame: number): void {
    // Body
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x + 4, y + 8, width - 8, height - 12);

    // Head
    ctx.fillStyle = '#FDBCB4';
    ctx.beginPath();
    ctx.arc(x + width / 2, y + 4, 3, 0, 2 * Math.PI);
    ctx.fill();

    // Legs (animated)
    ctx.fillStyle = '#654321';
    const legOffset = Math.sin(frame * Math.PI / 2) * 2;
    ctx.fillRect(x + 3, y + height - 6, 2, 4 + legOffset);
    ctx.fillRect(x + width - 5, y + height - 6, 2, 4 - legOffset);

    // Simple tunic
    ctx.fillStyle = '#228B22';
    ctx.fillRect(x + 3, y + 6, width - 6, 6);
  }

  /**
   * Draw knight sprite
   */
  private drawKnight(ctx: CanvasRenderingContext2D, width: number, height: number, x: number, y: number, frame: number): void {
    // Armor body
    ctx.fillStyle = '#C0C0C0';
    ctx.fillRect(x + 3, y + 6, width - 6, height - 10);

    // Helmet
    ctx.fillStyle = '#A0A0A0';
    ctx.beginPath();
    ctx.arc(x + width / 2, y + 4, 4, 0, 2 * Math.PI);
    ctx.fill();

    // Visor
    ctx.fillStyle = '#2F2F2F';
    ctx.fillRect(x + width / 2 - 2, y + 2, 4, 2);

    // Shield
    ctx.fillStyle = '#8B0000';
    ctx.fillRect(x + 1, y + 8, 3, 6);

    // Sword
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(x + width - 2, y + 6, 2, 8);

    // Legs (animated)
    ctx.fillStyle = '#A0A0A0';
    const legOffset = Math.sin(frame * Math.PI / 2) * 1;
    ctx.fillRect(x + 4, y + height - 6, 2, 4 + legOffset);
    ctx.fillRect(x + width - 6, y + height - 6, 2, 4 - legOffset);
  }

  /**
   * Draw cavalry sprite
   */
  private drawCavalry(ctx: CanvasRenderingContext2D, width: number, height: number, x: number, y: number): void {
    // Horse body
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x + 2, y + 12, width - 4, height - 16);

    // Horse head
    ctx.fillStyle = '#654321';
    ctx.fillRect(x, y + 8, 6, 8);

    // Rider
    ctx.fillStyle = '#C0C0C0';
    ctx.fillRect(x + 8, y + 4, 6, 10);

    // Lance
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x + 14, y, 2, 12);

    // Legs
    ctx.fillStyle = '#654321';
    ctx.fillRect(x + 2, y + height - 4, 3, 4);
    ctx.fillRect(x + 6, y + height - 4, 3, 4);
    ctx.fillRect(x + width - 9, y + height - 4, 3, 4);
    ctx.fillRect(x + width - 5, y + height - 4, 3, 4);
  }

  /**
   * Draw siege engine sprite
   */
  private drawSiegeEngine(ctx: CanvasRenderingContext2D, width: number, height: number, x: number, y: number): void {
    // Base platform
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x + 4, y + height - 6, width - 8, 6);

    // Wheels
    ctx.fillStyle = '#654321';
    ctx.beginPath();
    ctx.arc(x + 6, y + height - 2, 4, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + width - 6, y + height - 2, 4, 0, 2 * Math.PI);
    ctx.fill();

    // Catapult arm
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x + width / 2 - 1, y + 4, 2, 12);

    // Bucket
    ctx.fillStyle = '#654321';
    ctx.fillRect(x + width / 2 - 3, y + 2, 6, 4);

    // Support frame
    ctx.fillStyle = '#A0522D';
    ctx.fillRect(x + 8, y + 8, width - 16, 4);
  }

  /**
   * Create medieval tile textures
   */
  private createTileTextures(): void {
    const tileSize = 32;
    const canvas = document.createElement('canvas');
    canvas.width = tileSize * 5; // 5 different tile types
    canvas.height = tileSize;
    const ctx = canvas.getContext('2d')!;

    // Grass tile
    this.drawGrassTile(ctx, tileSize, 0, 0);

    // Stone path tile
    this.drawStonePathTile(ctx, tileSize, tileSize, 0);

    // Castle wall tile
    this.drawCastleWallTile(ctx, tileSize, tileSize * 2, 0);

    // Water tile
    this.drawWaterTile(ctx, tileSize, tileSize * 3, 0);

    // Forest tile
    this.drawForestTile(ctx, tileSize, tileSize * 4, 0);

    this.spriteSheets.set('tiles', canvas);
  }

  /**
   * Draw grass tile texture
   */
  private drawGrassTile(ctx: CanvasRenderingContext2D, size: number, x: number, y: number): void {
    // Base grass color
    ctx.fillStyle = '#228B22';
    ctx.fillRect(x, y, size, size);

    // Grass texture
    ctx.fillStyle = '#32CD32';
    for (let i = 0; i < 20; i++) {
      const grassX = x + Math.random() * size;
      const grassY = y + Math.random() * size;
      ctx.fillRect(grassX, grassY, 1, 2);
    }

    // Darker grass patches
    ctx.fillStyle = '#006400';
    for (let i = 0; i < 8; i++) {
      const patchX = x + Math.random() * (size - 4);
      const patchY = y + Math.random() * (size - 4);
      ctx.fillRect(patchX, patchY, 3, 3);
    }
  }

  /**
   * Draw stone path tile texture
   */
  private drawStonePathTile(ctx: CanvasRenderingContext2D, size: number, x: number, y: number): void {
    // Base stone color
    ctx.fillStyle = '#696969';
    ctx.fillRect(x, y, size, size);

    // Stone blocks
    const blockSize = size / 4;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const blockX = x + col * blockSize;
        const blockY = y + row * blockSize;

        // Slight color variation
        const shade = 0x60 + Math.floor(Math.random() * 0x30);
        ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
        ctx.fillRect(blockX + 1, blockY + 1, blockSize - 2, blockSize - 2);

        // Block borders
        ctx.strokeStyle = '#2F2F2F';
        ctx.lineWidth = 1;
        ctx.strokeRect(blockX, blockY, blockSize, blockSize);
      }
    }
  }

  /**
   * Draw castle wall tile texture
   */
  private drawCastleWallTile(ctx: CanvasRenderingContext2D, size: number, x: number, y: number): void {
    // Base wall color
    ctx.fillStyle = '#A0522D';
    ctx.fillRect(x, y, size, size);

    // Stone blocks
    const blockWidth = size / 3;
    const blockHeight = size / 4;

    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        const blockX = x + col * blockWidth + (row % 2) * (blockWidth / 2);
        const blockY = y + row * blockHeight;

        if (blockX + blockWidth <= x + size) {
          ctx.fillStyle = '#8B4513';
          ctx.fillRect(blockX + 1, blockY + 1, blockWidth - 2, blockHeight - 2);

          ctx.strokeStyle = '#654321';
          ctx.lineWidth = 1;
          ctx.strokeRect(blockX, blockY, blockWidth, blockHeight);
        }
      }
    }

    // Battlements on top
    ctx.fillStyle = '#654321';
    for (let i = 0; i < 4; i++) {
      if (i % 2 === 0) {
        ctx.fillRect(x + i * (size / 4), y, size / 4, 4);
      }
    }
  }

  /**
   * Draw water tile texture
   */
  private drawWaterTile(ctx: CanvasRenderingContext2D, size: number, x: number, y: number): void {
    // Base water color
    ctx.fillStyle = '#4682B4';
    ctx.fillRect(x, y, size, size);

    // Water ripples
    ctx.fillStyle = '#87CEEB';
    for (let i = 0; i < 3; i++) {
      const rippleY = y + (i + 1) * (size / 4);
      ctx.beginPath();
      ctx.moveTo(x, rippleY);
      for (let j = 0; j < size; j += 4) {
        ctx.lineTo(x + j, rippleY + Math.sin(j * 0.2) * 2);
      }
      ctx.lineTo(x + size, rippleY);
      ctx.stroke();
    }

    // Darker water areas
    ctx.fillStyle = '#2F4F4F';
    for (let i = 0; i < 5; i++) {
      const darkX = x + Math.random() * (size - 6);
      const darkY = y + Math.random() * (size - 6);
      ctx.beginPath();
      ctx.arc(darkX, darkY, 3, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  /**
   * Draw forest tile texture
   */
  private drawForestTile(ctx: CanvasRenderingContext2D, size: number, x: number, y: number): void {
    // Base ground
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x, y, size, size);

    // Trees
    const treePositions = [
      { x: size * 0.2, y: size * 0.3 },
      { x: size * 0.7, y: size * 0.2 },
      { x: size * 0.5, y: size * 0.7 },
      { x: size * 0.1, y: size * 0.8 }
    ];

    treePositions.forEach(pos => {
      // Tree trunk
      ctx.fillStyle = '#654321';
      ctx.fillRect(x + pos.x - 1, y + pos.y, 2, 8);

      // Tree foliage
      ctx.fillStyle = '#228B22';
      ctx.beginPath();
      ctx.arc(x + pos.x, y + pos.y - 2, 4, 0, 2 * Math.PI);
      ctx.fill();
    });
  }

  /**
   * Load and cache a sprite image
   */
  async loadSprite(key: string, url: string): Promise<HTMLImageElement> {
    if (this.spriteCache.has(key)) {
      return this.spriteCache.get(key)!;
    }

    if (this.loadingPromises.has(key)) {
      return this.loadingPromises.get(key)!;
    }

    const promise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.spriteCache.set(key, img);
        this.loadingPromises.delete(key);
        resolve(img);
      };
      img.onerror = () => {
        this.loadingPromises.delete(key);
        reject(new Error(`Failed to load sprite: ${url}`));
      };
      img.src = url;
    });

    this.loadingPromises.set(key, promise);
    return promise;
  }

  /**
   * Initialize procedural sprites
   */
  async initialize(): Promise<void> {
    this.createMedievalSprites();
  }

  /**
   * Render a tower sprite
   */
  renderTower(renderer: Renderer, towerType: TowerType, position: Vector2D, level: number, isAttacking: boolean = false): void {
    const spriteSheet = this.spriteSheets.get('towers');
    if (!spriteSheet) return;

    const animationKey = `${towerType}_${isAttacking ? 'attack' : 'idle'}`;
    const animation = this.animations.get(animationKey);

    if (animation) {
      const frame = animation.frames[0]; // Use first frame for now
      renderer.drawSprite(spriteSheet,
        { x: position.x - frame.width / 2, y: position.y - frame.height / 2 },
        frame.width, frame.height);

      // Level indicator
      if (level > 1) {
        renderer.drawText(`${level}`,
          { x: position.x + 12, y: position.y - 12 },
          { fillColor: '#FFD700', font: '12px Arial', textAlign: 'center' });
      }
    }
  }

  /**
   * Render an enemy sprite
   */
  renderEnemy(renderer: Renderer, enemyType: EnemyType, position: Vector2D, animationTime: number): void {
    const spriteSheet = this.spriteSheets.get('enemies');
    if (!spriteSheet) return;

    const animationKey = `${enemyType}_walk`;
    const animation = this.animations.get(animationKey);

    if (animation) {
      const frameIndex = Math.floor((animationTime % animation.totalDuration) / (animation.totalDuration / animation.frames.length));
      const frame = animation.frames[frameIndex];

      renderer.drawSprite(spriteSheet,
        { x: position.x - frame.width / 2, y: position.y - frame.height / 2 },
        frame.width, frame.height);
    }
  }

  /**
   * Render a tile texture
   */
  renderTile(renderer: Renderer, tileType: TileType, position: Vector2D, size: number): void {
    const spriteSheet = this.spriteSheets.get('tiles');
    if (!spriteSheet) return;

    let sourceX = 0;
    switch (tileType) {
      case TileType.GRASS: sourceX = 0; break;
      case TileType.STONE_PATH: sourceX = 32; break;
      case TileType.CASTLE_WALL: sourceX = 64; break;
      case TileType.WATER: sourceX = 96; break;
      case TileType.FOREST: sourceX = 128; break;
    }

    const ctx = renderer.getContext();
    ctx.drawImage(spriteSheet, sourceX, 0, 32, 32,
      position.x, position.y, size, size);
  }

  /**
   * Get sprite sheet for debugging
   */
  getSpriteSheet(name: string): HTMLCanvasElement | undefined {
    return this.spriteSheets.get(name);
  }
}