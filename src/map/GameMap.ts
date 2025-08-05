import { Vector2D } from '../utils/Vector2D';
import { Tile, TileType, TileFactory } from './Tile';

/**
 * Path configuration for enemy movement
 */
export interface Path {
  waypoints: Vector2D[];
  difficulty: number;
}

/**
 * Map configuration data structure
 */
export interface MapConfig {
  width: number;
  height: number;
  tileSize: number;
  layout: TileType[][];
  paths: Path[];
  spawnPoints: Vector2D[];
  endPoints: Vector2D[];
}

/**
 * Main game map class managing the tile grid and pathfinding data
 */
export class GameMap {
  private tiles: Tile[][];
  private paths: Path[];
  private spawnPoints: Vector2D[];
  private endPoints: Vector2D[];

  constructor(
    public readonly width: number,
    public readonly height: number,
    public readonly tileSize: number
  ) {
    this.tiles = [];
    this.paths = [];
    this.spawnPoints = [];
    this.endPoints = [];
    this.initializeEmptyMap();
  }

  /**
   * Load map from configuration data
   */
  static fromConfig(config: MapConfig): GameMap {
    const map = new GameMap(config.width, config.height, config.tileSize);
    
    // Validate configuration
    if (config.layout.length !== config.height) {
      throw new Error(`Map layout height (${config.layout.length}) doesn't match config height (${config.height})`);
    }
    
    for (let row = 0; row < config.layout.length; row++) {
      if (config.layout[row].length !== config.width) {
        throw new Error(`Map layout row ${row} width (${config.layout[row].length}) doesn't match config width (${config.width})`);
      }
    }

    // Load tiles from layout
    for (let y = 0; y < config.height; y++) {
      for (let x = 0; x < config.width; x++) {
        const tileType = config.layout[y][x];
        map.setTile(x, y, TileFactory.createTile(tileType, x, y));
      }
    }

    // Set paths and spawn points
    map.paths = [...config.paths];
    map.spawnPoints = [...config.spawnPoints];
    map.endPoints = [...config.endPoints];

    return map;
  }

  /**
   * Initialize empty map with grass tiles
   */
  private initializeEmptyMap(): void {
    this.tiles = [];
    for (let y = 0; y < this.height; y++) {
      this.tiles[y] = [];
      for (let x = 0; x < this.width; x++) {
        this.tiles[y][x] = TileFactory.createTile(TileType.GRASS, x, y);
      }
    }
  }

  /**
   * Get tile at specific coordinates
   */
  getTile(x: number, y: number): Tile | null {
    if (!this.isValidCoordinate(x, y)) {
      return null;
    }
    return this.tiles[y][x];
  }

  /**
   * Set tile at specific coordinates
   */
  setTile(x: number, y: number, tile: Tile): boolean {
    if (!this.isValidCoordinate(x, y)) {
      return false;
    }
    this.tiles[y][x] = tile;
    return true;
  }

  /**
   * Check if coordinates are within map bounds
   */
  isValidCoordinate(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  /**
   * Check if a tile is buildable (can place towers)
   */
  isBuildable(x: number, y: number): boolean {
    const tile = this.getTile(x, y);
    return tile ? tile.buildable : false;
  }

  /**
   * Check if a tile is walkable (enemies can move through)
   */
  isWalkable(x: number, y: number): boolean {
    const tile = this.getTile(x, y);
    return tile ? tile.walkable : false;
  }

  /**
   * Convert world coordinates to tile coordinates
   */
  worldToTile(worldPos: Vector2D): Vector2D {
    return {
      x: Math.floor(worldPos.x / this.tileSize),
      y: Math.floor(worldPos.y / this.tileSize)
    };
  }

  /**
   * Convert tile coordinates to world coordinates (center of tile)
   */
  tileToWorld(tilePos: Vector2D): Vector2D {
    return {
      x: tilePos.x * this.tileSize + this.tileSize / 2,
      y: tilePos.y * this.tileSize + this.tileSize / 2
    };
  }

  /**
   * Get all paths for enemy movement
   */
  getPaths(): Path[] {
    return [...this.paths];
  }

  /**
   * Get spawn points for enemies
   */
  getSpawnPoints(): Vector2D[] {
    return [...this.spawnPoints];
  }

  /**
   * Get end points where enemies exit
   */
  getEndPoints(): Vector2D[] {
    return [...this.endPoints];
  }

  /**
   * Get all tiles in the map
   */
  getAllTiles(): Tile[][] {
    return this.tiles.map(row => [...row]);
  }

  /**
   * Get tiles of a specific type
   */
  getTilesByType(type: TileType): Tile[] {
    const result: Tile[] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.tiles[y][x].type === type) {
          result.push(this.tiles[y][x]);
        }
      }
    }
    return result;
  }

  /**
   * Get neighboring tiles (4-directional)
   */
  getNeighbors(x: number, y: number): Tile[] {
    const neighbors: Tile[] = [];
    const directions = [
      { x: 0, y: -1 }, // North
      { x: 1, y: 0 },  // East
      { x: 0, y: 1 },  // South
      { x: -1, y: 0 }  // West
    ];

    for (const dir of directions) {
      const nx = x + dir.x;
      const ny = y + dir.y;
      const tile = this.getTile(nx, ny);
      if (tile) {
        neighbors.push(tile);
      }
    }

    return neighbors;
  }

  /**
   * Render the game map
   */
  render(renderer: any): void {
    // Simple map rendering - draw a grid of tiles
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const tile = this.tiles[y][x];
        const worldPos = this.tileToWorld({ x, y });
        
        // Check if this tile is marked as a path
        const isPath = (tile as any).isPath;
        const isBuildable = (tile as any).buildable !== false; // Default to buildable
        
        // Draw tile based on type and properties
        let color = '#228b22'; // Default grass green (buildable)
        let strokeColor = '#1a5c1a'; // Dark green border
        
        if (isPath) {
          color = '#8b7355'; // Brown path color
          strokeColor = '#654321'; // Darker brown border
        } else if (isBuildable) {
          color = '#32cd32'; // Bright green for buildable areas
          strokeColor = '#228b22'; // Green border
        }
        
        // Draw tile rectangle
        if (renderer && typeof renderer.drawRect === 'function') {
          renderer.drawRect(
            { x: worldPos.x - this.tileSize / 2, y: worldPos.y - this.tileSize / 2 },
            this.tileSize,
            this.tileSize,
            { fillColor: color, strokeColor: strokeColor, lineWidth: 1 }
          );
        }
        
        // Draw spawn point marker
        if (x === 0 && y === 9) {
          renderer.drawCircle(
            worldPos,
            8,
            { fillColor: '#ff0000', strokeColor: '#8b0000', lineWidth: 2 }
          );
          renderer.drawText('START', 
            { x: worldPos.x, y: worldPos.y - 20 }, 
            { fillColor: '#ff0000', font: '12px serif', textAlign: 'center' }
          );
        }
        
        // Draw end point marker
        if (x === 24 && y === 8) {
          renderer.drawCircle(
            worldPos,
            8,
            { fillColor: '#0000ff', strokeColor: '#000080', lineWidth: 2 }
          );
          renderer.drawText('END', 
            { x: worldPos.x, y: worldPos.y - 20 }, 
            { fillColor: '#0000ff', font: '12px serif', textAlign: 'center' }
          );
        }
      }
    }
  }
}