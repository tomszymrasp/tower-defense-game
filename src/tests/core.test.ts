import { describe, it, expect } from 'vitest';
import { Vector2D, Vector2DUtils } from '../utils/Vector2D';
import { BaseGameEntity, GameEntity } from '../entities/GameEntity';
import { ComponentType } from '../components/Component';

describe('Core Interfaces', () => {
  describe('Vector2D', () => {
    it('should create a vector with x and y coordinates', () => {
      const vector: Vector2D = { x: 10, y: 20 };
      expect(vector.x).toBe(10);
      expect(vector.y).toBe(20);
    });

    it('should calculate distance between two vectors', () => {
      const a: Vector2D = { x: 0, y: 0 };
      const b: Vector2D = { x: 3, y: 4 };
      const distance = Vector2DUtils.distance(a, b);
      expect(distance).toBe(5);
    });

    it('should add two vectors', () => {
      const a: Vector2D = { x: 1, y: 2 };
      const b: Vector2D = { x: 3, y: 4 };
      const result = Vector2DUtils.add(a, b);
      expect(result).toEqual({ x: 4, y: 6 });
    });
  });

  describe('GameEntity', () => {
    it('should create a game entity with id and position', () => {
      const position: Vector2D = { x: 100, y: 200 };
      const entity = new BaseGameEntity('test-entity', position);
      
      expect(entity.id).toBe('test-entity');
      expect(entity.position).toEqual(position);
      expect(entity.components).toEqual([]);
    });

    it('should implement GameEntity interface', () => {
      const position: Vector2D = { x: 50, y: 75 };
      const entity: GameEntity = new BaseGameEntity('interface-test', position);
      
      expect(entity.id).toBe('interface-test');
      expect(entity.position).toEqual(position);
      expect(Array.isArray(entity.components)).toBe(true);
    });
  });

  describe('ComponentType', () => {
    it('should have all required component types', () => {
      expect(ComponentType.POSITION).toBe('position');
      expect(ComponentType.HEALTH).toBe('health');
      expect(ComponentType.MOVEMENT).toBe('movement');
      expect(ComponentType.COMBAT).toBe('combat');
      expect(ComponentType.RENDER).toBe('render');
      expect(ComponentType.AI).toBe('ai');
      expect(ComponentType.PHYSICS).toBe('physics');
    });
  });
});