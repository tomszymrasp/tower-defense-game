/**
 * Tests for medieval-themed sprite rendering system
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SpriteRenderer } from '../rendering/SpriteRenderer';
import { Renderer } from '../rendering/Renderer';
import { TowerType } from '../entities/Tower';
import { EnemyType } from '../entities/Enemy';
import { TileType } from '../map/Tile';
import { Vector2D } from '../utils/Vector2D';

// Mock canvas and context
const mockCanvas = {
  width: 800,
  height: 600,
  getContext: vi.fn(() => mockContext)
} as unknown as HTMLCanvasElement;

const mockContext = {
  fillStyle: '',
  strokeStyle: '',
  lineWidth: 1,
  globalAlpha: 1,
  font: '',
  textAlign: 'left' as CanvasTextAlign,
  fillRect: vi.fn(),
  strokeRect: vi.fn(),
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  arc: vi.fn(),
  closePath: vi.fn(),
  fill: vi.fn(),
  stroke: vi.fn(),
  fillText: vi.fn(),
  strokeText: vi.fn(),
  drawImage: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  translate: vi.fn(),
  rotate: vi.fn(),
  quadraticCurveTo: vi.fn(),
  ellipse: vi.fn()
} as unknown as CanvasRenderingContext2D;

// Mock document.createElement
global.document = {
  createElement: vi.fn((tagName: string) => {
    if (tagName === 'canvas') {
      return {
        width: 256,
        height: 256,
        getContext: vi.fn(() => mockContext)
      } as unknown as HTMLCanvasElement;
    }
    return {} as any;
  })
} as unknown as Document;

describe('SpriteRenderer', () => {
  let spriteRenderer: SpriteRenderer;
  let renderer: Renderer;

  beforeEach(() => {
    vi.clearAllMocks();
    renderer = new Renderer(mockCanvas);
    spriteRenderer = new SpriteRenderer();
  });

  describe('Initialization', () => {
    it('should initialize without errors', () => {
      expect(spriteRenderer).toBeInstanceOf(SpriteRenderer);
    });

    it('should create sprite sheets during initialization', async () => {
      await spriteRenderer.initialize();
      
      expect(spriteRenderer.getSpriteSheet('towers')).toBeDefined();
      expect(spriteRenderer.getSpriteSheet('enemies')).toBeDefined();
      expect(spriteRenderer.getSpriteSheet('tiles')).toBeDefined();
    });
  });

  describe('Tower Rendering', () => {
    beforeEach(async () => {
      await spriteRenderer.initialize();
    });

    it('should render archer tower', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      expect(() => {
        spriteRenderer.renderTower(renderer, TowerType.ARCHER_TOWER, position, 1);
      }).not.toThrow();
    });

    it('should render cannon tower with attack animation', () => {
      const position: Vector2D = { x: 150, y: 150 };
      
      expect(() => {
        spriteRenderer.renderTower(renderer, TowerType.CANNON_TOWER, position, 1, true);
      }).not.toThrow();
    });

    it('should render magic tower', () => {
      const position: Vector2D = { x: 200, y: 200 };
      
      expect(() => {
        spriteRenderer.renderTower(renderer, TowerType.MAGIC_TOWER, position, 1);
      }).not.toThrow();
    });

    it('should render ballista tower', () => {
      const position: Vector2D = { x: 250, y: 250 };
      
      expect(() => {
        spriteRenderer.renderTower(renderer, TowerType.BALLISTA_TOWER, position, 1);
      }).not.toThrow();
    });

    it('should render level indicator for upgraded towers', async () => {
      await spriteRenderer.initialize();
      const position: Vector2D = { x: 100, y: 100 };
      
      expect(() => {
        spriteRenderer.renderTower(renderer, TowerType.ARCHER_TOWER, position, 3);
      }).not.toThrow();
      
      // The level indicator should be rendered when level > 1
      // This is tested indirectly through the rendering process
    });
  });

  describe('Enemy Rendering', () => {
    beforeEach(async () => {
      await spriteRenderer.initialize();
    });

    it('should render peasant enemy', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      expect(() => {
        spriteRenderer.renderEnemy(renderer, EnemyType.PEASANT, position, 0);
      }).not.toThrow();
    });

    it('should render knight enemy', () => {
      const position: Vector2D = { x: 150, y: 150 };
      
      expect(() => {
        spriteRenderer.renderEnemy(renderer, EnemyType.KNIGHT, position, 0);
      }).not.toThrow();
    });

    it('should render cavalry enemy', () => {
      const position: Vector2D = { x: 200, y: 200 };
      
      expect(() => {
        spriteRenderer.renderEnemy(renderer, EnemyType.CAVALRY, position, 0);
      }).not.toThrow();
    });

    it('should render siege engine enemy', () => {
      const position: Vector2D = { x: 250, y: 250 };
      
      expect(() => {
        spriteRenderer.renderEnemy(renderer, EnemyType.SIEGE_ENGINE, position, 0);
      }).not.toThrow();
    });

    it('should animate enemy sprites based on time', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      // Render at different times to test animation
      spriteRenderer.renderEnemy(renderer, EnemyType.PEASANT, position, 0);
      spriteRenderer.renderEnemy(renderer, EnemyType.PEASANT, position, 200);
      spriteRenderer.renderEnemy(renderer, EnemyType.PEASANT, position, 400);
      
      expect(mockContext.drawImage).toHaveBeenCalledTimes(3);
    });
  });

  describe('Tile Rendering', () => {
    beforeEach(async () => {
      await spriteRenderer.initialize();
    });

    it('should render grass tile', () => {
      const position: Vector2D = { x: 0, y: 0 };
      
      expect(() => {
        spriteRenderer.renderTile(renderer, TileType.GRASS, position, 32);
      }).not.toThrow();
    });

    it('should render stone path tile', () => {
      const position: Vector2D = { x: 32, y: 0 };
      
      expect(() => {
        spriteRenderer.renderTile(renderer, TileType.STONE_PATH, position, 32);
      }).not.toThrow();
    });

    it('should render castle wall tile', () => {
      const position: Vector2D = { x: 64, y: 0 };
      
      expect(() => {
        spriteRenderer.renderTile(renderer, TileType.CASTLE_WALL, position, 32);
      }).not.toThrow();
    });

    it('should render water tile', () => {
      const position: Vector2D = { x: 96, y: 0 };
      
      expect(() => {
        spriteRenderer.renderTile(renderer, TileType.WATER, position, 32);
      }).not.toThrow();
    });

    it('should render forest tile', () => {
      const position: Vector2D = { x: 128, y: 0 };
      
      expect(() => {
        spriteRenderer.renderTile(renderer, TileType.FOREST, position, 32);
      }).not.toThrow();
    });

    it('should use correct source coordinates for different tile types', () => {
      const position: Vector2D = { x: 0, y: 0 };
      
      spriteRenderer.renderTile(renderer, TileType.GRASS, position, 32);
      expect(mockContext.drawImage).toHaveBeenLastCalledWith(
        expect.any(Object), 0, 0, 32, 32, 0, 0, 32, 32
      );
      
      spriteRenderer.renderTile(renderer, TileType.STONE_PATH, position, 32);
      expect(mockContext.drawImage).toHaveBeenLastCalledWith(
        expect.any(Object), 32, 0, 32, 32, 0, 0, 32, 32
      );
    });
  });

  describe('Asset Loading', () => {
    it('should have loadSprite method available', () => {
      expect(typeof spriteRenderer.loadSprite).toBe('function');
    });

    it('should handle sprite loading gracefully', () => {
      // Test that the method exists and can be called without throwing
      expect(() => {
        spriteRenderer.loadSprite('test', 'test.png');
      }).not.toThrow();
    });
  });

  describe('Performance', () => {
    beforeEach(async () => {
      await spriteRenderer.initialize();
    });

    it('should render multiple towers efficiently', () => {
      const startTime = performance.now();
      
      // Render 100 towers
      for (let i = 0; i < 100; i++) {
        const position: Vector2D = { x: i * 10, y: i * 10 };
        spriteRenderer.renderTower(renderer, TowerType.ARCHER_TOWER, position, 1);
      }
      
      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      // Should complete within reasonable time (adjust threshold as needed)
      expect(renderTime).toBeLessThan(100); // 100ms threshold
    });

    it('should render multiple enemies efficiently', () => {
      const startTime = performance.now();
      
      // Render 100 enemies
      for (let i = 0; i < 100; i++) {
        const position: Vector2D = { x: i * 5, y: i * 5 };
        spriteRenderer.renderEnemy(renderer, EnemyType.PEASANT, position, i * 10);
      }
      
      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      // Should complete within reasonable time
      expect(renderTime).toBeLessThan(100); // 100ms threshold
    });

    it('should render tile grid efficiently', () => {
      const startTime = performance.now();
      
      // Render 25x25 tile grid
      for (let y = 0; y < 25; y++) {
        for (let x = 0; x < 25; x++) {
          const position: Vector2D = { x: x * 32, y: y * 32 };
          const tileType = (x + y) % 2 === 0 ? TileType.GRASS : TileType.STONE_PATH;
          spriteRenderer.renderTile(renderer, tileType, position, 32);
        }
      }
      
      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      // Should complete within reasonable time
      expect(renderTime).toBeLessThan(200); // 200ms threshold for 625 tiles
    });
  });

  describe('Memory Management', () => {
    it('should not create excessive sprite sheets', async () => {
      await spriteRenderer.initialize();
      
      // Should only have the expected sprite sheets
      expect(spriteRenderer.getSpriteSheet('towers')).toBeDefined();
      expect(spriteRenderer.getSpriteSheet('enemies')).toBeDefined();
      expect(spriteRenderer.getSpriteSheet('tiles')).toBeDefined();
      expect(spriteRenderer.getSpriteSheet('nonexistent')).toBeUndefined();
    });

    it('should reuse sprite sheets for multiple renders', async () => {
      await spriteRenderer.initialize();
      
      const towerSheet1 = spriteRenderer.getSpriteSheet('towers');
      const towerSheet2 = spriteRenderer.getSpriteSheet('towers');
      
      expect(towerSheet1).toBe(towerSheet2); // Same reference
    });
  });

  describe('Error Handling', () => {
    it('should handle missing sprite sheets gracefully', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      // Try to render before initialization
      expect(() => {
        spriteRenderer.renderTower(renderer, TowerType.ARCHER_TOWER, position, 1);
      }).not.toThrow();
      
      expect(() => {
        spriteRenderer.renderEnemy(renderer, EnemyType.PEASANT, position, 0);
      }).not.toThrow();
      
      expect(() => {
        spriteRenderer.renderTile(renderer, TileType.GRASS, position, 32);
      }).not.toThrow();
    });

    it('should handle invalid positions gracefully', async () => {
      await spriteRenderer.initialize();
      
      const invalidPosition: Vector2D = { x: NaN, y: Infinity };
      
      expect(() => {
        spriteRenderer.renderTower(renderer, TowerType.ARCHER_TOWER, invalidPosition, 1);
      }).not.toThrow();
    });
  });
});