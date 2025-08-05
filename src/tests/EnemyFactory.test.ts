import { EnemyFactory } from '../entities/EnemyFactory';
import { EnemyType } from '../entities/Enemy';
import { Vector2D } from '../utils/Vector2D';

describe('EnemyFactory', () => {
  const mockPosition: Vector2D = { x: 100, y: 100 };

  beforeEach(() => {
    EnemyFactory.resetIdCounter();
  });

  describe('createEnemy', () => {
    it('should create peasant with correct default stats', () => {
      const enemy = EnemyFactory.createEnemy(EnemyType.PEASANT, mockPosition);
      
      expect(enemy.type).toBe(EnemyType.PEASANT);
      expect(enemy.position).toEqual(mockPosition);
      expect(enemy.maxHealth).toBe(50);
      expect(enemy.health).toBe(50);
      expect(enemy.speed).toBe(60);
      expect(enemy.armor).toBe(0);
      expect(enemy.reward).toEqual({ gold: 10 });
      expect(enemy.id).toBe('enemy_1');
    });

    it('should create knight with correct default stats', () => {
      const enemy = EnemyFactory.createEnemy(EnemyType.KNIGHT, mockPosition);
      
      expect(enemy.type).toBe(EnemyType.KNIGHT);
      expect(enemy.maxHealth).toBe(120);
      expect(enemy.health).toBe(120);
      expect(enemy.speed).toBe(40);
      expect(enemy.armor).toBe(25);
      expect(enemy.reward).toEqual({ gold: 25, stone: 2 });
    });

    it('should create cavalry with correct default stats', () => {
      const enemy = EnemyFactory.createEnemy(EnemyType.CAVALRY, mockPosition);
      
      expect(enemy.type).toBe(EnemyType.CAVALRY);
      expect(enemy.maxHealth).toBe(80);
      expect(enemy.health).toBe(80);
      expect(enemy.speed).toBe(100);
      expect(enemy.armor).toBe(10);
      expect(enemy.reward).toEqual({ gold: 20, wood: 3 });
    });

    it('should create siege engine with correct default stats', () => {
      const enemy = EnemyFactory.createEnemy(EnemyType.SIEGE_ENGINE, mockPosition);
      
      expect(enemy.type).toBe(EnemyType.SIEGE_ENGINE);
      expect(enemy.maxHealth).toBe(300);
      expect(enemy.health).toBe(300);
      expect(enemy.speed).toBe(20);
      expect(enemy.armor).toBe(50);
      expect(enemy.reward).toEqual({ gold: 50, wood: 5, stone: 5 });
    });

    it('should generate unique IDs for each enemy', () => {
      const enemy1 = EnemyFactory.createEnemy(EnemyType.PEASANT, mockPosition);
      const enemy2 = EnemyFactory.createEnemy(EnemyType.PEASANT, mockPosition);
      
      expect(enemy1.id).toBe('enemy_1');
      expect(enemy2.id).toBe('enemy_2');
    });

    it('should apply custom stats correctly', () => {
      const customStats = {
        maxHealth: 200,
        speed: 75,
        reward: { gold: 50, wood: 10 }
      };
      
      const enemy = EnemyFactory.createEnemy(EnemyType.PEASANT, mockPosition, customStats);
      
      expect(enemy.maxHealth).toBe(200);
      expect(enemy.health).toBe(200);
      expect(enemy.speed).toBe(75);
      expect(enemy.armor).toBe(0); // Should keep default
      expect(enemy.reward).toEqual({ gold: 50, wood: 10 });
    });

    it('should merge custom reward with default reward', () => {
      const customStats = {
        reward: { gold: 100 } // Only override gold
      };
      
      const enemy = EnemyFactory.createEnemy(EnemyType.KNIGHT, mockPosition, customStats);
      
      expect(enemy.reward).toEqual({ gold: 100, stone: 2 }); // Gold overridden, stone kept
    });

    it('should throw error for unknown enemy type', () => {
      expect(() => {
        EnemyFactory.createEnemy('unknown' as EnemyType, mockPosition);
      }).toThrow('Unknown enemy type: unknown');
    });
  });

  describe('createEnemyWithMultipliers', () => {
    it('should apply health multiplier correctly', () => {
      const enemy = EnemyFactory.createEnemyWithMultipliers(
        EnemyType.PEASANT,
        mockPosition,
        2.0 // 2x health
      );
      
      expect(enemy.maxHealth).toBe(100); // 50 * 2
      expect(enemy.health).toBe(100);
      expect(enemy.speed).toBe(60); // Unchanged
      expect(enemy.reward.gold).toBe(10); // Unchanged
    });

    it('should apply speed multiplier correctly', () => {
      const enemy = EnemyFactory.createEnemyWithMultipliers(
        EnemyType.PEASANT,
        mockPosition,
        1.0, // No health change
        1.5  // 1.5x speed
      );
      
      expect(enemy.maxHealth).toBe(50); // Unchanged
      expect(enemy.speed).toBe(90); // 60 * 1.5
      expect(enemy.reward.gold).toBe(10); // Unchanged
    });

    it('should apply reward multiplier correctly', () => {
      const enemy = EnemyFactory.createEnemyWithMultipliers(
        EnemyType.KNIGHT,
        mockPosition,
        1.0, // No health change
        1.0, // No speed change
        2.0  // 2x rewards
      );
      
      expect(enemy.maxHealth).toBe(120); // Unchanged
      expect(enemy.speed).toBe(40); // Unchanged
      expect(enemy.reward).toEqual({ gold: 50, stone: 4 }); // Both doubled
    });

    it('should apply all multipliers together', () => {
      const enemy = EnemyFactory.createEnemyWithMultipliers(
        EnemyType.CAVALRY,
        mockPosition,
        1.5, // 1.5x health
        0.8, // 0.8x speed
        3.0  // 3x rewards
      );
      
      expect(enemy.maxHealth).toBe(120); // 80 * 1.5
      expect(enemy.health).toBe(120);
      expect(enemy.speed).toBe(80); // 100 * 0.8
      expect(enemy.reward).toEqual({ gold: 60, wood: 9 }); // Both tripled
    });

    it('should not scale armor', () => {
      const enemy = EnemyFactory.createEnemyWithMultipliers(
        EnemyType.KNIGHT,
        mockPosition,
        2.0, // 2x health
        2.0, // 2x speed
        2.0  // 2x rewards
      );
      
      expect(enemy.armor).toBe(25); // Unchanged
    });

    it('should floor health and reward values', () => {
      const enemy = EnemyFactory.createEnemyWithMultipliers(
        EnemyType.PEASANT,
        mockPosition,
        1.7, // Should floor 50 * 1.7 = 85
        1.0,
        1.3  // Should floor 10 * 1.3 = 13
      );
      
      expect(enemy.maxHealth).toBe(85);
      expect(enemy.reward.gold).toBe(13);
    });

    it('should handle undefined reward properties', () => {
      const enemy = EnemyFactory.createEnemyWithMultipliers(
        EnemyType.PEASANT, // Only has gold reward
        mockPosition,
        1.0,
        1.0,
        2.0
      );
      
      expect(enemy.reward.gold).toBe(20); // 10 * 2
      expect(enemy.reward.wood).toBeUndefined();
      expect(enemy.reward.stone).toBeUndefined();
    });
  });

  describe('getEnemyTypeName', () => {
    it('should return correct display names', () => {
      expect(EnemyFactory.getEnemyTypeName(EnemyType.PEASANT)).toBe('Peasant');
      expect(EnemyFactory.getEnemyTypeName(EnemyType.KNIGHT)).toBe('Knight');
      expect(EnemyFactory.getEnemyTypeName(EnemyType.CAVALRY)).toBe('Cavalry');
      expect(EnemyFactory.getEnemyTypeName(EnemyType.SIEGE_ENGINE)).toBe('Siege Engine');
    });

    it('should return Unknown for invalid type', () => {
      expect(EnemyFactory.getEnemyTypeName('invalid' as EnemyType)).toBe('Unknown');
    });
  });

  describe('getEnemyTypeDescription', () => {
    it('should return correct descriptions', () => {
      expect(EnemyFactory.getEnemyTypeDescription(EnemyType.PEASANT))
        .toBe('Fast but weak infantry unit');
      expect(EnemyFactory.getEnemyTypeDescription(EnemyType.KNIGHT))
        .toBe('Heavily armored but slow unit');
      expect(EnemyFactory.getEnemyTypeDescription(EnemyType.CAVALRY))
        .toBe('Fast mounted unit with moderate armor');
      expect(EnemyFactory.getEnemyTypeDescription(EnemyType.SIEGE_ENGINE))
        .toBe('Extremely tough but very slow siege weapon');
    });

    it('should return Unknown for invalid type', () => {
      expect(EnemyFactory.getEnemyTypeDescription('invalid' as EnemyType))
        .toBe('Unknown enemy type');
    });
  });

  describe('resetIdCounter', () => {
    it('should reset ID counter to 1', () => {
      // Create some enemies to increment counter
      EnemyFactory.createEnemy(EnemyType.PEASANT, mockPosition);
      EnemyFactory.createEnemy(EnemyType.PEASANT, mockPosition);
      
      EnemyFactory.resetIdCounter();
      
      const enemy = EnemyFactory.createEnemy(EnemyType.PEASANT, mockPosition);
      expect(enemy.id).toBe('enemy_1');
    });
  });
});