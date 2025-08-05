import { describe, it, expect } from 'vitest';
import { TileType, TileFactory } from '../map/Tile';

describe('TileFactory', () => {
  describe('createTile', () => {
    it('should create grass tile with correct properties', () => {
      const tile = TileFactory.createTile(TileType.GRASS, 5, 3);
      
      expect(tile.type).toBe(TileType.GRASS);
      expect(tile.x).toBe(5);
      expect(tile.y).toBe(3);
      expect(tile.walkable).toBe(false);
      expect(tile.buildable).toBe(true);
    });

    it('should create stone path tile with correct properties', () => {
      const tile = TileFactory.createTile(TileType.STONE_PATH, 2, 7);
      
      expect(tile.type).toBe(TileType.STONE_PATH);
      expect(tile.x).toBe(2);
      expect(tile.y).toBe(7);
      expect(tile.walkable).toBe(true);
      expect(tile.buildable).toBe(false);
    });

    it('should create castle wall tile with correct properties', () => {
      const tile = TileFactory.createTile(TileType.CASTLE_WALL, 0, 0);
      
      expect(tile.type).toBe(TileType.CASTLE_WALL);
      expect(tile.x).toBe(0);
      expect(tile.y).toBe(0);
      expect(tile.walkable).toBe(false);
      expect(tile.buildable).toBe(false);
    });

    it('should create water tile with correct properties', () => {
      const tile = TileFactory.createTile(TileType.WATER, 10, 15);
      
      expect(tile.type).toBe(TileType.WATER);
      expect(tile.x).toBe(10);
      expect(tile.y).toBe(15);
      expect(tile.walkable).toBe(false);
      expect(tile.buildable).toBe(false);
    });

    it('should create forest tile with correct properties', () => {
      const tile = TileFactory.createTile(TileType.FOREST, 8, 12);
      
      expect(tile.type).toBe(TileType.FOREST);
      expect(tile.x).toBe(8);
      expect(tile.y).toBe(12);
      expect(tile.walkable).toBe(false);
      expect(tile.buildable).toBe(false);
    });
  });

  describe('Tile Properties Consistency', () => {
    it('should ensure only grass tiles are buildable', () => {
      const allTileTypes = Object.values(TileType);
      
      for (const tileType of allTileTypes) {
        const tile = TileFactory.createTile(tileType, 0, 0);
        
        if (tileType === TileType.GRASS) {
          expect(tile.buildable).toBe(true);
        } else {
          expect(tile.buildable).toBe(false);
        }
      }
    });

    it('should ensure only stone path tiles are walkable', () => {
      const allTileTypes = Object.values(TileType);
      
      for (const tileType of allTileTypes) {
        const tile = TileFactory.createTile(tileType, 0, 0);
        
        if (tileType === TileType.STONE_PATH) {
          expect(tile.walkable).toBe(true);
        } else {
          expect(tile.walkable).toBe(false);
        }
      }
    });

    it('should ensure no tile is both walkable and buildable', () => {
      const allTileTypes = Object.values(TileType);
      
      for (const tileType of allTileTypes) {
        const tile = TileFactory.createTile(tileType, 0, 0);
        expect(tile.walkable && tile.buildable).toBe(false);
      }
    });
  });

  describe('Coordinate Assignment', () => {
    it('should correctly assign coordinates to tiles', () => {
      const testCases = [
        { x: 0, y: 0 },
        { x: 5, y: 10 },
        { x: -1, y: -1 },
        { x: 100, y: 200 }
      ];

      for (const coords of testCases) {
        const tile = TileFactory.createTile(TileType.GRASS, coords.x, coords.y);
        expect(tile.x).toBe(coords.x);
        expect(tile.y).toBe(coords.y);
      }
    });
  });
});