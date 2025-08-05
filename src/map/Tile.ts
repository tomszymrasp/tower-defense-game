/**
 * Tile types for the game map
 */
export enum TileType {
  GRASS = 'grass',
  STONE_PATH = 'stone_path',
  CASTLE_WALL = 'castle_wall',
  WATER = 'water',
  FOREST = 'forest'
}

/**
 * Individual tile in the game map
 */
export interface Tile {
  type: TileType;
  walkable: boolean;
  buildable: boolean;
  x: number;
  y: number;
}

/**
 * Factory for creating different tile types
 */
export class TileFactory {
  static createTile(type: TileType, x: number, y: number): Tile {
    const baseProperties = this.getTileProperties(type);
    return {
      type,
      x,
      y,
      ...baseProperties
    };
  }

  private static getTileProperties(type: TileType): { walkable: boolean; buildable: boolean } {
    switch (type) {
      case TileType.GRASS:
        return { walkable: false, buildable: true };
      case TileType.STONE_PATH:
        return { walkable: true, buildable: false };
      case TileType.CASTLE_WALL:
        return { walkable: false, buildable: false };
      case TileType.WATER:
        return { walkable: false, buildable: false };
      case TileType.FOREST:
        return { walkable: false, buildable: false };
      default:
        return { walkable: false, buildable: false };
    }
  }
}