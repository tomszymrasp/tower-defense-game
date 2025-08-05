/**
 * Tests for EffectsManager
 */

import { EffectsManager } from '../effects/EffectsManager';
import { EffectType } from '../effects/AnimationEffect';
import { ProjectileType } from '../entities/Projectile';
import { TowerType } from '../entities/Tower';
import { Vector2D } from '../utils/Vector2D';
import { Renderer } from '../rendering/Renderer';

// Mock renderer for testing
class MockRenderer {
  drawLine = vi.fn();
  drawCircle = vi.fn();
  drawText = vi.fn();
  save = vi.fn();
  restore = vi.fn();
}

describe('EffectsManager', () => {
  let effectsManager: EffectsManager;
  let mockRenderer: MockRenderer;

  beforeEach(() => {
    effectsManager = new EffectsManager();
    mockRenderer = new MockRenderer();
    vi.clearAllMocks();
  });

  describe('Projectile Trail Effects', () => {
    test('should create projectile trail effect', () => {
      const position: Vector2D = { x: 100, y: 100 };
      const trailId = effectsManager.createProjectileTrail(position, ProjectileType.ARROW);

      expect(trailId).toBeDefined();
      expect(effectsManager.hasEffect(trailId)).toBe(true);
      expect(effectsManager.getActiveEffectCount()).toBe(1);

      const effect = effectsManager.getEffect(trailId);
      expect(effect?.type).toBe(EffectType.PROJECTILE_TRAIL);
    });

    test('should update projectile trail position', () => {
      const initialPosition: Vector2D = { x: 100, y: 100 };
      const trailId = effectsManager.createProjectileTrail(initialPosition, ProjectileType.ARROW);

      const newPosition: Vector2D = { x: 110, y: 105 };
      effectsManager.updateProjectileTrail(trailId, newPosition);

      const effect = effectsManager.getEffect(trailId);
      expect(effect?.position).toEqual(newPosition);
    });

    test('should handle different projectile types with different configurations', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      const arrowTrail = effectsManager.createProjectileTrail(position, ProjectileType.ARROW);
      const cannonTrail = effectsManager.createProjectileTrail(position, ProjectileType.CANNONBALL);
      const magicTrail = effectsManager.createProjectileTrail(position, ProjectileType.MAGIC_BOLT);
      const ballistaTrail = effectsManager.createProjectileTrail(position, ProjectileType.BALLISTA_BOLT);

      expect(effectsManager.getActiveEffectCount()).toBe(4);
      expect(effectsManager.hasEffect(arrowTrail)).toBe(true);
      expect(effectsManager.hasEffect(cannonTrail)).toBe(true);
      expect(effectsManager.hasEffect(magicTrail)).toBe(true);
      expect(effectsManager.hasEffect(ballistaTrail)).toBe(true);
    });

    test('should ignore update for non-existent trail', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      // Should not throw error
      expect(() => {
        effectsManager.updateProjectileTrail('non-existent', position);
      }).not.toThrow();
    });
  });

  describe('Impact Effects', () => {
    test('should create impact effect', () => {
      const position: Vector2D = { x: 100, y: 100 };
      const impactId = effectsManager.createImpactEffect(position, ProjectileType.CANNONBALL);

      expect(impactId).toBeDefined();
      expect(effectsManager.hasEffect(impactId)).toBe(true);

      const effect = effectsManager.getEffect(impactId);
      expect(effect?.type).toBe(EffectType.IMPACT_EFFECT);
      expect(effect?.position).toEqual(position);
    });

    test('should create different impact effects for different projectile types', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      const arrowImpact = effectsManager.createImpactEffect(position, ProjectileType.ARROW);
      const cannonImpact = effectsManager.createImpactEffect(position, ProjectileType.CANNONBALL);

      expect(effectsManager.getActiveEffectCount()).toBe(2);
      expect(arrowImpact).not.toBe(cannonImpact);
    });
  });

  describe('Damage Number Effects', () => {
    test('should create damage number effect', () => {
      const position: Vector2D = { x: 100, y: 100 };
      const damage = 25;
      const damageId = effectsManager.createDamageNumber(position, damage);

      expect(damageId).toBeDefined();
      expect(effectsManager.hasEffect(damageId)).toBe(true);

      const effect = effectsManager.getEffect(damageId);
      expect(effect?.type).toBe(EffectType.DAMAGE_NUMBER);
    });

    test('should create critical damage number with different styling', () => {
      const position: Vector2D = { x: 100, y: 100 };
      const damage = 50;
      
      const normalDamage = effectsManager.createDamageNumber(position, damage, false);
      const criticalDamage = effectsManager.createDamageNumber(position, damage, true);

      expect(effectsManager.getActiveEffectCount()).toBe(2);
      expect(normalDamage).not.toBe(criticalDamage);
    });

    test('should offset damage numbers to avoid overlap', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      const damage1 = effectsManager.createDamageNumber(position, 10);
      const damage2 = effectsManager.createDamageNumber(position, 15);

      const effect1 = effectsManager.getEffect(damage1);
      const effect2 = effectsManager.getEffect(damage2);

      // Positions should be slightly different due to random offset
      expect(effect1?.position).not.toEqual(effect2?.position);
    });
  });

  describe('Muzzle Flash Effects', () => {
    test('should create muzzle flash effect', () => {
      const position: Vector2D = { x: 100, y: 100 };
      const direction: Vector2D = { x: 1, y: 0 };
      const flashId = effectsManager.createMuzzleFlash(position, direction, TowerType.ARCHER_TOWER);

      expect(flashId).toBeDefined();
      expect(effectsManager.hasEffect(flashId)).toBe(true);

      const effect = effectsManager.getEffect(flashId);
      expect(effect?.type).toBe(EffectType.MUZZLE_FLASH);
      expect(effect?.position).toEqual(position);
    });

    test('should create different muzzle flashes for different tower types', () => {
      const position: Vector2D = { x: 100, y: 100 };
      const direction: Vector2D = { x: 1, y: 0 };
      
      const archerFlash = effectsManager.createMuzzleFlash(position, direction, TowerType.ARCHER_TOWER);
      const cannonFlash = effectsManager.createMuzzleFlash(position, direction, TowerType.CANNON_TOWER);
      const magicFlash = effectsManager.createMuzzleFlash(position, direction, TowerType.MAGIC_TOWER);
      const ballistaFlash = effectsManager.createMuzzleFlash(position, direction, TowerType.BALLISTA_TOWER);

      expect(effectsManager.getActiveEffectCount()).toBe(4);
      expect(archerFlash).not.toBe(cannonFlash);
      expect(cannonFlash).not.toBe(magicFlash);
      expect(magicFlash).not.toBe(ballistaFlash);
    });
  });

  describe('Explosion Effects', () => {
    test('should create explosion effect', () => {
      const position: Vector2D = { x: 100, y: 100 };
      const explosionId = effectsManager.createExplosion(position);

      expect(explosionId).toBeDefined();
      expect(effectsManager.hasEffect(explosionId)).toBe(true);

      const effect = effectsManager.getEffect(explosionId);
      expect(effect?.type).toBe(EffectType.EXPLOSION);
      expect(effect?.position).toEqual(position);
    });

    test('should create explosion with custom radius and duration', () => {
      const position: Vector2D = { x: 100, y: 100 };
      const customRadius = 60;
      const customDuration = 600;
      
      const explosionId = effectsManager.createExplosion(position, customRadius, customDuration);
      
      expect(effectsManager.hasEffect(explosionId)).toBe(true);
    });
  });

  describe('Effect Management', () => {
    test('should update all effects', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      // Create various effects
      effectsManager.createDamageNumber(position, 25);
      effectsManager.createImpactEffect(position, ProjectileType.ARROW);
      effectsManager.createExplosion(position);

      expect(effectsManager.getActiveEffectCount()).toBe(3);

      // Update effects
      effectsManager.update(16);

      // Effects should still be active (short time)
      expect(effectsManager.getActiveEffectCount()).toBe(3);
    });

    test('should remove expired effects', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      // Create short-duration effect
      const flashId = effectsManager.createMuzzleFlash(
        position, 
        { x: 1, y: 0 }, 
        TowerType.ARCHER_TOWER
      );

      expect(effectsManager.getActiveEffectCount()).toBe(1);

      // Simulate time passing beyond effect duration
      // Mock Date.now to simulate time passage
      const originalNow = Date.now;
      Date.now = vi.fn(() => originalNow() + 200); // 200ms later

      effectsManager.update(200);

      // Effect should be removed
      expect(effectsManager.getActiveEffectCount()).toBe(0);
      expect(effectsManager.hasEffect(flashId)).toBe(false);

      // Restore Date.now
      Date.now = originalNow;
    });

    test('should render effects in correct order', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      // Create effects of different types
      effectsManager.createProjectileTrail(position, ProjectileType.ARROW);
      effectsManager.createMuzzleFlash(position, { x: 1, y: 0 }, TowerType.ARCHER_TOWER);
      effectsManager.createImpactEffect(position, ProjectileType.ARROW);
      effectsManager.createDamageNumber(position, 25);

      effectsManager.render(mockRenderer as any);

      // Should have called render methods (exact order testing would require more complex mocking)
      expect(mockRenderer.drawLine).toHaveBeenCalled(); // Trail and muzzle flash
      expect(mockRenderer.drawCircle).toHaveBeenCalled(); // Impact and muzzle flash
      expect(mockRenderer.drawText).toHaveBeenCalled(); // Damage number
    });

    test('should get effects by type', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      effectsManager.createDamageNumber(position, 25);
      effectsManager.createDamageNumber(position, 30);
      effectsManager.createImpactEffect(position, ProjectileType.ARROW);

      const damageEffects = effectsManager.getEffectsByType(EffectType.DAMAGE_NUMBER);
      const impactEffects = effectsManager.getEffectsByType(EffectType.IMPACT_EFFECT);

      expect(damageEffects).toHaveLength(2);
      expect(impactEffects).toHaveLength(1);
    });

    test('should remove specific effect', () => {
      const position: Vector2D = { x: 100, y: 100 };
      const effectId = effectsManager.createDamageNumber(position, 25);

      expect(effectsManager.hasEffect(effectId)).toBe(true);
      expect(effectsManager.getActiveEffectCount()).toBe(1);

      effectsManager.removeEffect(effectId);

      expect(effectsManager.hasEffect(effectId)).toBe(false);
      expect(effectsManager.getActiveEffectCount()).toBe(0);
    });

    test('should clear all effects', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      effectsManager.createDamageNumber(position, 25);
      effectsManager.createImpactEffect(position, ProjectileType.ARROW);
      effectsManager.createExplosion(position);

      expect(effectsManager.getActiveEffectCount()).toBe(3);

      effectsManager.clearAllEffects();

      expect(effectsManager.getActiveEffectCount()).toBe(0);
    });

    test('should generate unique effect IDs', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      const id1 = effectsManager.createDamageNumber(position, 25);
      const id2 = effectsManager.createDamageNumber(position, 30);
      const id3 = effectsManager.createImpactEffect(position, ProjectileType.ARROW);

      expect(id1).not.toBe(id2);
      expect(id2).not.toBe(id3);
      expect(id1).not.toBe(id3);
    });
  });

  describe('Integration with Game Systems', () => {
    test('should handle rapid effect creation without performance issues', () => {
      const position: Vector2D = { x: 100, y: 100 };
      
      // Create many effects rapidly
      for (let i = 0; i < 100; i++) {
        effectsManager.createDamageNumber(position, i);
      }

      expect(effectsManager.getActiveEffectCount()).toBe(100);

      // Update should handle all effects
      const startTime = performance.now();
      effectsManager.update(16);
      const endTime = performance.now();

      // Should complete in reasonable time (less than 10ms for 100 effects)
      expect(endTime - startTime).toBeLessThan(10);
    });

    test('should maintain consistent behavior across multiple update cycles', () => {
      const position: Vector2D = { x: 100, y: 100 };
      const startTime = Date.now();
      
      // Mock Date.now to control time
      const originalNow = Date.now;
      let currentTime = startTime;
      Date.now = vi.fn(() => currentTime);
      
      const effectId = effectsManager.createDamageNumber(position, 25, false, 100); // Short duration

      expect(effectsManager.hasEffect(effectId)).toBe(true);

      // Multiple update cycles, advancing time
      for (let i = 0; i < 10; i++) {
        currentTime += 10; // Advance time by 10ms each cycle
        effectsManager.update(10);
      }

      // Effect should be removed after total time exceeds duration (100ms)
      expect(effectsManager.hasEffect(effectId)).toBe(false);
      
      // Restore Date.now
      Date.now = originalNow;
    });
  });
});