import { MovementComponent } from '../components/MovementComponent';
import { ComponentType } from '../components/Component';
import { Vector2D } from '../utils/Vector2D';
import { PathfindingSystem, PathFollower } from '../pathfinding/PathfindingSystem';
import { vi } from 'vitest';

describe('MovementComponent', () => {
  let entityPosition: Vector2D;
  let movementComponent: MovementComponent;
  let mockPathfindingSystem: any;

  beforeEach(() => {
    entityPosition = { x: 0, y: 0 };
    movementComponent = new MovementComponent(entityPosition, 100);
    
    // Create mock pathfinding system
    mockPathfindingSystem = {
      createPathFollower: vi.fn(),
      updatePathFollower: vi.fn()
    } as any;
  });

  describe('constructor', () => {
    it('should initialize with correct properties', () => {
      expect(movementComponent.type).toBe(ComponentType.MOVEMENT);
      expect(movementComponent.getSpeed()).toBe(100);
      expect(movementComponent.isFollowingPath()).toBe(false);
      expect(movementComponent.getCurrentTarget()).toBeNull();
    });

    it('should accept pathfinding system in constructor', () => {
      const componentWithPathfinding = new MovementComponent(
        entityPosition,
        50,
        mockPathfindingSystem
      );
      
      expect(componentWithPathfinding.getSpeed()).toBe(50);
    });
  });

  describe('setPath', () => {
    const mockWaypoints: Vector2D[] = [
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 200, y: 100 }
    ];

    it('should create path follower with pathfinding system', () => {
      const mockPathFollower: PathFollower = {
        currentPath: mockWaypoints,
        currentWaypointIndex: 0,
        targetPosition: mockWaypoints[0],
        isFollowingPath: true
      };

      mockPathfindingSystem.createPathFollower.mockReturnValue(mockPathFollower);
      movementComponent.setPathfindingSystem(mockPathfindingSystem);
      
      movementComponent.setPath(mockWaypoints);
      
      expect(mockPathfindingSystem.createPathFollower).toHaveBeenCalledWith(mockWaypoints);
      expect(movementComponent.getPathFollower()).toBe(mockPathFollower);
      expect(movementComponent.isFollowingPath()).toBe(true);
      expect(movementComponent.getCurrentTarget()).toEqual(mockWaypoints[0]);
    });

    it('should create basic path follower without pathfinding system', () => {
      movementComponent.setPath(mockWaypoints);
      
      const pathFollower = movementComponent.getPathFollower();
      expect(pathFollower).not.toBeNull();
      expect(pathFollower!.currentPath).toEqual(mockWaypoints);
      expect(pathFollower!.currentWaypointIndex).toBe(0);
      expect(pathFollower!.targetPosition).toEqual(mockWaypoints[0]);
      expect(pathFollower!.isFollowingPath).toBe(true);
    });

    it('should handle empty waypoints array', () => {
      movementComponent.setPath([]);
      
      const pathFollower = movementComponent.getPathFollower();
      expect(pathFollower).not.toBeNull();
      expect(pathFollower!.currentPath).toEqual([]);
      expect(pathFollower!.currentWaypointIndex).toBe(0);
      expect(pathFollower!.targetPosition).toBeNull();
      expect(pathFollower!.isFollowingPath).toBe(false);
    });
  });

  describe('path following properties', () => {
    const mockWaypoints: Vector2D[] = [
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 200, y: 100 }
    ];

    beforeEach(() => {
      movementComponent.setPath(mockWaypoints);
    });

    describe('getPathProgress', () => {
      it('should return correct progress', () => {
        expect(movementComponent.getPathProgress()).toBe(0); // 0/3
        
        const pathFollower = movementComponent.getPathFollower()!;
        pathFollower.currentWaypointIndex = 1;
        expect(movementComponent.getPathProgress()).toBe(1/3);
        
        pathFollower.currentWaypointIndex = 2;
        expect(movementComponent.getPathProgress()).toBe(2/3);
      });

      it('should return 0 when no path is set', () => {
        const noPathComponent = new MovementComponent(entityPosition, 100);
        expect(noPathComponent.getPathProgress()).toBe(0);
      });
    });

    describe('stopMovement and resumeMovement', () => {
      it('should stop movement correctly', () => {
        expect(movementComponent.isFollowingPath()).toBe(true);
        
        movementComponent.stopMovement();
        
        expect(movementComponent.isFollowingPath()).toBe(false);
        expect(movementComponent.getCurrentTarget()).toBeNull();
      });

      it('should resume movement correctly', () => {
        movementComponent.stopMovement();
        expect(movementComponent.isFollowingPath()).toBe(false);
        
        movementComponent.resumeMovement();
        
        expect(movementComponent.isFollowingPath()).toBe(true);
        expect(movementComponent.getCurrentTarget()).toEqual(mockWaypoints[0]);
      });

      it('should not resume if at end of path', () => {
        const pathFollower = movementComponent.getPathFollower()!;
        pathFollower.currentWaypointIndex = mockWaypoints.length;
        
        movementComponent.stopMovement();
        movementComponent.resumeMovement();
        
        expect(movementComponent.isFollowingPath()).toBe(false);
      });
    });
  });

  describe('speed management', () => {
    it('should set speed correctly', () => {
      movementComponent.setSpeed(75);
      expect(movementComponent.getSpeed()).toBe(75);
    });

    it('should not allow negative speed', () => {
      movementComponent.setSpeed(-50);
      expect(movementComponent.getSpeed()).toBe(0);
    });
  });

  describe('update', () => {
    const mockWaypoints: Vector2D[] = [
      { x: 100, y: 0 },
      { x: 200, y: 0 }
    ];

    it('should use pathfinding system when available', () => {
      const mockPathFollower: PathFollower = {
        currentPath: mockWaypoints,
        currentWaypointIndex: 0,
        targetPosition: mockWaypoints[0],
        isFollowingPath: true
      };

      mockPathfindingSystem.createPathFollower.mockReturnValue(mockPathFollower);
      mockPathfindingSystem.updatePathFollower.mockReturnValue({ x: 50, y: 0 });

      movementComponent.setPathfindingSystem(mockPathfindingSystem);
      movementComponent.setPath(mockWaypoints);
      
      movementComponent.update(1.0); // 1 second
      
      expect(mockPathfindingSystem.updatePathFollower).toHaveBeenCalledWith(
        mockPathFollower,
        entityPosition,
        100, // speed
        1.0  // deltaTime
      );
      expect(entityPosition).toEqual({ x: 50, y: 0 });
    });

    describe('basic movement without pathfinding system', () => {
      beforeEach(() => {
        movementComponent.setPath(mockWaypoints);
      });

      it('should move towards target', () => {
        movementComponent.update(0.5); // 0.5 seconds at 100 speed = 50 units
        
        expect(entityPosition.x).toBe(50);
        expect(entityPosition.y).toBe(0);
      });

      it('should reach waypoint and advance to next', () => {
        movementComponent.update(1.0); // 1 second at 100 speed = 100 units
        
        // Should reach first waypoint and move to second
        expect(entityPosition).toEqual({ x: 100, y: 0 });
        expect(movementComponent.getCurrentTarget()).toEqual({ x: 200, y: 0 });
      });

      it('should complete path when reaching final waypoint', () => {
        // First update: move to first waypoint (100, 0)
        movementComponent.update(1.0); // 1 second at 100 speed = 100 units
        expect(entityPosition).toEqual({ x: 100, y: 0 });
        
        // Second update: move to second waypoint (200, 0)
        movementComponent.update(1.0); // 1 second at 100 speed = 100 units
        expect(entityPosition).toEqual({ x: 200, y: 0 });
        expect(movementComponent.isFollowingPath()).toBe(false);
        expect(movementComponent.getCurrentTarget()).toBeNull();
      });

      it('should not move when not following path', () => {
        movementComponent.stopMovement();
        const initialPosition = { ...entityPosition };
        
        movementComponent.update(1.0);
        
        expect(entityPosition).toEqual(initialPosition);
      });

      it('should handle diagonal movement correctly', () => {
        const diagonalWaypoints: Vector2D[] = [{ x: 100, y: 100 }];
        movementComponent.setPath(diagonalWaypoints);
        
        movementComponent.update(1.0); // Should move towards diagonal target
        
        // Should move in normalized direction
        const expectedDistance = 100; // 1 second * 100 speed
        const actualDistance = Math.sqrt(entityPosition.x ** 2 + entityPosition.y ** 2);
        expect(actualDistance).toBeCloseTo(expectedDistance, 1);
        
        // Should be moving towards target
        expect(entityPosition.x).toBeGreaterThan(0);
        expect(entityPosition.y).toBeGreaterThan(0);
      });
    });
  });
});