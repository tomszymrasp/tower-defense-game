import { Vector2D } from '../utils/Vector2D';
import { GameMap } from '../map/GameMap';
import { PathfindingNode } from './PathfindingNode';

/**
 * A* pathfinding algorithm implementation
 */
export class AStar {
  private nodes: Map<string, PathfindingNode> = new Map();

  constructor(private gameMap: GameMap) {
    this.initializeNodes();
  }

  /**
   * Initialize pathfinding nodes from game map
   */
  private initializeNodes(): void {
    this.nodes.clear();
    
    for (let y = 0; y < this.gameMap.height; y++) {
      for (let x = 0; x < this.gameMap.width; x++) {
        const position = { x, y };
        const walkable = this.gameMap.isWalkable(x, y);
        const node = new PathfindingNode(position, walkable);
        this.nodes.set(this.getNodeKey(x, y), node);
      }
    }
  }

  /**
   * Find path from start to end using A* algorithm
   */
  findPath(start: Vector2D, end: Vector2D): Vector2D[] {
    // Convert world coordinates to tile coordinates if needed
    const startTile = this.gameMap.worldToTile(start);
    const endTile = this.gameMap.worldToTile(end);

    // Validate coordinates
    if (!this.gameMap.isValidCoordinate(startTile.x, startTile.y) ||
        !this.gameMap.isValidCoordinate(endTile.x, endTile.y)) {
      return [];
    }

    const startNode = this.getNode(startTile.x, startTile.y);
    const endNode = this.getNode(endTile.x, endTile.y);

    if (!startNode || !endNode || !endNode.walkable) {
      return [];
    }

    // Reset all nodes
    this.resetNodes();

    const openSet: PathfindingNode[] = [startNode];
    const closedSet: Set<PathfindingNode> = new Set();

    startNode.gCost = 0;
    startNode.hCost = this.calculateHeuristic(startNode.position, endNode.position);

    while (openSet.length > 0) {
      // Find node with lowest fCost
      let currentNode = openSet[0];
      for (let i = 1; i < openSet.length; i++) {
        if (openSet[i].fCost < currentNode.fCost || 
            (openSet[i].fCost === currentNode.fCost && openSet[i].hCost < currentNode.hCost)) {
          currentNode = openSet[i];
        }
      }

      // Remove current node from open set and add to closed set
      const currentIndex = openSet.indexOf(currentNode);
      openSet.splice(currentIndex, 1);
      closedSet.add(currentNode);

      // Check if we reached the target
      if (currentNode.equals(endNode)) {
        return this.reconstructPath(currentNode);
      }

      // Check all neighbors
      const neighbors = this.getNeighbors(currentNode);
      for (const neighbor of neighbors) {
        if (!neighbor.walkable || closedSet.has(neighbor)) {
          continue;
        }

        const tentativeGCost = currentNode.gCost + this.getDistance(currentNode, neighbor);

        if (!openSet.includes(neighbor)) {
          openSet.push(neighbor);
        } else if (tentativeGCost >= neighbor.gCost) {
          continue;
        }

        neighbor.parent = currentNode;
        neighbor.gCost = tentativeGCost;
        neighbor.hCost = this.calculateHeuristic(neighbor.position, endNode.position);
      }
    }

    // No path found
    return [];
  }

  /**
   * Get neighboring nodes (4-directional movement)
   */
  private getNeighbors(node: PathfindingNode): PathfindingNode[] {
    const neighbors: PathfindingNode[] = [];
    const directions = [
      { x: 0, y: -1 }, // North
      { x: 1, y: 0 },  // East
      { x: 0, y: 1 },  // South
      { x: -1, y: 0 }  // West
    ];

    for (const dir of directions) {
      const x = node.position.x + dir.x;
      const y = node.position.y + dir.y;
      const neighbor = this.getNode(x, y);
      if (neighbor) {
        neighbors.push(neighbor);
      }
    }

    return neighbors;
  }

  /**
   * Calculate heuristic distance (Manhattan distance)
   */
  private calculateHeuristic(a: Vector2D, b: Vector2D): number {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  /**
   * Get distance between two nodes
   */
  private getDistance(a: PathfindingNode, b: PathfindingNode): number {
    const dx = Math.abs(a.position.x - b.position.x);
    const dy = Math.abs(a.position.y - b.position.y);
    
    // Diagonal movement costs more
    if (dx === 1 && dy === 1) {
      return 14; // Approximation of sqrt(2) * 10
    }
    return 10; // Straight movement
  }

  /**
   * Reconstruct path from end node to start
   */
  private reconstructPath(endNode: PathfindingNode): Vector2D[] {
    const path: Vector2D[] = [];
    let currentNode: PathfindingNode | null = endNode;

    while (currentNode !== null) {
      // Convert tile coordinates back to world coordinates
      const worldPos = this.gameMap.tileToWorld(currentNode.position);
      path.unshift(worldPos);
      currentNode = currentNode.parent;
    }

    return path;
  }

  /**
   * Get node by coordinates
   */
  private getNode(x: number, y: number): PathfindingNode | null {
    if (!this.gameMap.isValidCoordinate(x, y)) {
      return null;
    }
    return this.nodes.get(this.getNodeKey(x, y)) || null;
  }

  /**
   * Generate unique key for node coordinates
   */
  private getNodeKey(x: number, y: number): string {
    return `${x},${y}`;
  }

  /**
   * Reset all nodes for new pathfinding calculation
   */
  private resetNodes(): void {
    this.nodes.forEach(node => node.reset());
  }

  /**
   * Update pathfinding grid when map changes
   */
  updateGrid(): void {
    this.initializeNodes();
  }
}