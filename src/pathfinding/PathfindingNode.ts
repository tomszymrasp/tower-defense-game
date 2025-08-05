import { Vector2D } from '../utils/Vector2D';

/**
 * Node used in A* pathfinding algorithm
 */
export class PathfindingNode {
  public gCost: number = 0; // Distance from start node
  public hCost: number = 0; // Heuristic distance to target
  public parent: PathfindingNode | null = null;

  constructor(
    public readonly position: Vector2D,
    public readonly walkable: boolean = true
  ) {}

  /**
   * Total cost (f = g + h)
   */
  get fCost(): number {
    return this.gCost + this.hCost;
  }

  /**
   * Reset node for new pathfinding calculation
   */
  reset(): void {
    this.gCost = 0;
    this.hCost = 0;
    this.parent = null;
  }

  /**
   * Check if this node equals another node
   */
  equals(other: PathfindingNode): boolean {
    return this.position.x === other.position.x && this.position.y === other.position.y;
  }
}