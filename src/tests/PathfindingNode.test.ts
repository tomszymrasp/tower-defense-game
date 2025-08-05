import { PathfindingNode } from '../pathfinding/PathfindingNode';

describe('PathfindingNode', () => {
  describe('constructor', () => {
    it('should create a node with position and walkable status', () => {
      const position = { x: 5, y: 10 };
      const node = new PathfindingNode(position, true);

      expect(node.position).toEqual(position);
      expect(node.walkable).toBe(true);
      expect(node.gCost).toBe(0);
      expect(node.hCost).toBe(0);
      expect(node.parent).toBeNull();
    });

    it('should default to walkable when not specified', () => {
      const position = { x: 0, y: 0 };
      const node = new PathfindingNode(position);

      expect(node.walkable).toBe(true);
    });
  });

  describe('fCost', () => {
    it('should calculate total cost as sum of gCost and hCost', () => {
      const node = new PathfindingNode({ x: 0, y: 0 });
      node.gCost = 10;
      node.hCost = 15;

      expect(node.fCost).toBe(25);
    });

    it('should update when gCost or hCost changes', () => {
      const node = new PathfindingNode({ x: 0, y: 0 });
      node.gCost = 5;
      node.hCost = 8;

      expect(node.fCost).toBe(13);

      node.gCost = 12;
      expect(node.fCost).toBe(20);
    });
  });

  describe('reset', () => {
    it('should reset all pathfinding properties', () => {
      const node = new PathfindingNode({ x: 0, y: 0 });
      const parentNode = new PathfindingNode({ x: 1, y: 1 });
      
      node.gCost = 10;
      node.hCost = 15;
      node.parent = parentNode;

      node.reset();

      expect(node.gCost).toBe(0);
      expect(node.hCost).toBe(0);
      expect(node.parent).toBeNull();
    });

    it('should not affect position or walkable status', () => {
      const position = { x: 5, y: 10 };
      const node = new PathfindingNode(position, false);
      
      node.gCost = 10;
      node.hCost = 15;
      node.reset();

      expect(node.position).toEqual(position);
      expect(node.walkable).toBe(false);
    });
  });

  describe('equals', () => {
    it('should return true for nodes with same position', () => {
      const node1 = new PathfindingNode({ x: 5, y: 10 });
      const node2 = new PathfindingNode({ x: 5, y: 10 });

      expect(node1.equals(node2)).toBe(true);
    });

    it('should return false for nodes with different positions', () => {
      const node1 = new PathfindingNode({ x: 5, y: 10 });
      const node2 = new PathfindingNode({ x: 5, y: 11 });
      const node3 = new PathfindingNode({ x: 6, y: 10 });

      expect(node1.equals(node2)).toBe(false);
      expect(node1.equals(node3)).toBe(false);
    });

    it('should ignore other properties when comparing', () => {
      const node1 = new PathfindingNode({ x: 5, y: 10 }, true);
      const node2 = new PathfindingNode({ x: 5, y: 10 }, false);
      
      node1.gCost = 10;
      node2.gCost = 20;

      expect(node1.equals(node2)).toBe(true);
    });
  });
});