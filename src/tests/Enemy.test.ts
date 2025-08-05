import { Enemy, EnemyType, EnemyStats } from '../entities/Enemy';
import { Vector2D } from '../utils/Vector2D';
import { PathFollower } from '../pathfinding/PathfindingSystem';

describe('Enemy', () => {
  const mockPosition: Vector2D = { x: 100, y: 100 };
  const mockStats: EnemyStats = {
    maxHealth: 100,
    speed: 50,
    armor: 20,
    reward: { gold: 15, wood: 2 }
  };

  let enemy: Enemy;

  beforeEach(() => {
    enemy = new Enemy('test-enemy', mockPosition, EnemyType.KNIGHT, mockStats);
  });

  describe('constructor', () => {
    it('should initialize enemy with correct properties', () => {
      expect(enemy.id).toBe('test-enemy');
      expect(enemy.position).toEqual(mockPosition);
      expect(enemy.type).toBe(EnemyType.KNIGHT);
      expect(enemy.health).toBe(100);
      expect(enemy.maxHealth).toBe(100);
      expect(enemy.speed).toBe(50);
      expect(enemy.armor).toBe(20);
      expect(enemy.reward).toEqual({ gold: 15, wood: 2 });
      expect(enemy.isAlive).toBe(true);
      expect(enemy.pathFollower).toBeNull();
    });

    it('should create a copy of reward object', () => {
      expect(enemy.reward).not.toBe(mockStats.reward);
      expect(enemy.reward).toEqual(mockStats.reward);
    });
  });

  describe('takeDamage', () => {
    it('should apply damage correctly without armor', () => {
      const noArmorEnemy = new Enemy('test', mockPosition, EnemyType.PEASANT, {
        ...mockStats,
        armor: 0
      });

      const actualDamage = noArmorEnemy.takeDamage(30);
      
      expect(actualDamage).toBe(30);
      expect(noArmorEnemy.health).toBe(70);
      expect(noArmorEnemy.isAlive).toBe(true);
    });

    it('should apply armor reduction correctly', () => {
      // 20% armor should reduce damage by 20%
      const actualDamage = enemy.takeDamage(100);
      
      expect(actualDamage).toBe(80); // 100 * (1 - 0.20) = 80
      expect(enemy.health).toBe(20); // 100 - 80 = 20
      expect(enemy.isAlive).toBe(true);
    });

    it('should ensure minimum damage of 1', () => {
      const highArmorEnemy = new Enemy('test', mockPosition, EnemyType.KNIGHT, {
        ...mockStats,
        armor: 90 // 90% reduction
      });

      const actualDamage = highArmorEnemy.takeDamage(5);
      
      expect(actualDamage).toBe(1); // Minimum damage
      expect(highArmorEnemy.health).toBe(99);
    });

    it('should cap armor reduction at 75%', () => {
      const maxArmorEnemy = new Enemy('test', mockPosition, EnemyType.KNIGHT, {
        ...mockStats,
        armor: 100 // Should be capped at 75% reduction
      });

      const actualDamage = maxArmorEnemy.takeDamage(100);
      
      expect(actualDamage).toBe(25); // 100 * (1 - 0.75) = 25
      expect(maxArmorEnemy.health).toBe(75);
    });

    it('should kill enemy when health reaches zero', () => {
      enemy.takeDamage(200); // More than max health
      
      expect(enemy.health).toBe(0);
      expect(enemy.isAlive).toBe(false);
    });

    it('should not apply damage to dead enemy', () => {
      enemy.takeDamage(200); // Kill enemy
      const initialHealth = enemy.health;
      
      const actualDamage = enemy.takeDamage(50);
      
      expect(actualDamage).toBe(0);
      expect(enemy.health).toBe(initialHealth);
    });
  });

  describe('heal', () => {
    it('should heal enemy correctly', () => {
      enemy.takeDamage(50); // With 20% armor, actual damage is 40, so health becomes 60
      enemy.heal(20);
      
      expect(enemy.health).toBe(80); // 60 + 20 = 80
    });

    it('should not heal above max health', () => {
      enemy.heal(50); // Try to heal above max
      
      expect(enemy.health).toBe(100); // Should stay at max
    });

    it('should not heal dead enemy', () => {
      enemy.takeDamage(200); // Kill enemy
      enemy.heal(50);
      
      expect(enemy.health).toBe(0);
      expect(enemy.isAlive).toBe(false);
    });
  });

  describe('getHealthPercentage', () => {
    it('should return correct health percentage', () => {
      expect(enemy.getHealthPercentage()).toBe(1.0);
      
      // With 20% armor, 50 damage becomes 40 actual damage
      enemy.takeDamage(50);
      expect(enemy.getHealthPercentage()).toBe(0.6); // 60/100 = 0.6
      
      // Another 50 damage becomes 40 actual damage, total 80 damage
      enemy.takeDamage(50);
      expect(enemy.getHealthPercentage()).toBe(0.2); // 20/100 = 0.2
    });

    it('should handle zero max health', () => {
      const zeroHealthEnemy = new Enemy('test', mockPosition, EnemyType.PEASANT, {
        ...mockStats,
        maxHealth: 0
      });
      
      expect(zeroHealthEnemy.getHealthPercentage()).toBe(0);
    });
  });

  describe('path following', () => {
    const mockPath: Vector2D[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 }
    ];

    let mockPathFollower: PathFollower;

    beforeEach(() => {
      mockPathFollower = {
        currentPath: mockPath,
        currentWaypointIndex: 0,
        targetPosition: mockPath[0],
        isFollowingPath: true
      };
    });

    describe('setPath', () => {
      it('should set path follower correctly', () => {
        enemy.setPath(mockPathFollower);
        
        expect(enemy.pathFollower).toBe(mockPathFollower);
      });
    });

    describe('hasReachedEnd', () => {
      it('should return false when following path', () => {
        enemy.setPath(mockPathFollower);
        
        expect(enemy.hasReachedEnd()).toBe(false);
      });

      it('should return true when path is complete', () => {
        mockPathFollower.isFollowingPath = false;
        enemy.setPath(mockPathFollower);
        
        expect(enemy.hasReachedEnd()).toBe(true);
      });

      it('should return false when no path is set', () => {
        expect(enemy.hasReachedEnd()).toBe(false);
      });
    });

    describe('getCurrentTarget', () => {
      it('should return current target position', () => {
        enemy.setPath(mockPathFollower);
        
        expect(enemy.getCurrentTarget()).toEqual(mockPath[0]);
      });

      it('should return null when no path is set', () => {
        expect(enemy.getCurrentTarget()).toBeNull();
      });
    });

    describe('getPathProgress', () => {
      it('should return correct progress', () => {
        enemy.setPath(mockPathFollower);
        
        expect(enemy.getPathProgress()).toBe(0); // 0 / 3
        
        mockPathFollower.currentWaypointIndex = 1;
        expect(enemy.getPathProgress()).toBe(1/3);
        
        mockPathFollower.currentWaypointIndex = 2;
        expect(enemy.getPathProgress()).toBe(2/3);
      });

      it('should return 0 when no path is set', () => {
        expect(enemy.getPathProgress()).toBe(0);
      });

      it('should return 0 when path is empty', () => {
        const emptyPathFollower: PathFollower = {
          currentPath: [],
          currentWaypointIndex: 0,
          targetPosition: null,
          isFollowingPath: false
        };
        enemy.setPath(emptyPathFollower);
        
        expect(enemy.getPathProgress()).toBe(0);
      });
    });
  });

  describe('update', () => {
    it('should update without errors', () => {
      // Test that update method can be called without throwing errors
      expect(() => enemy.update(16.67)).not.toThrow();
    });
  });
});