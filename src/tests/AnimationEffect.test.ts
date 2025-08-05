/**
 * Tests for animation effects system
 */

import { 
  ProjectileTrailEffect, 
  ImpactEffect, 
  DamageNumberEffect, 
  MuzzleFlashEffect, 
  ExplosionEffect,
  EffectType 
} from '../effects/AnimationEffect';
import { Vector2D } from '../utils/Vector2D';
import { Renderer } from '../rendering/Renderer';

// Mock renderer for testing
class MockRenderer {
  drawLine = vi.fn();
  drawCircle = vi.fn();
  drawText = vi.fn();
}

describe('ProjectileTrailEffect', () => {
  let mockRenderer: MockRenderer;
  let startTime: number;

  beforeEach(() => {
    mockRenderer = new MockRenderer();
    startTime = Date.now();
  });

  test('should create trail effect with correct properties', () => {
    const position: Vector2D = { x: 100, y: 100 };
    const trail = new ProjectileTrailEffect('trail1', position, 10, 2, '#ffff00', 500, startTime);

    expect(trail.id).toBe('trail1');
    expect(trail.type).toBe(EffectType.PROJECTILE_TRAIL);
    expect(trail.position).toEqual(position);
    expect(trail.duration).toBe(500);
    expect(trail.isActive).toBe(true);
  });

  test('should add positions to trail', () => {
    const trail = new ProjectileTrailEffect('trail1', { x: 0, y: 0 }, 5, 2, '#ffff00', 500, startTime);
    
    trail.addPosition({ x: 10, y: 10 });
    trail.addPosition({ x: 20, y: 20 });
    
    expect(trail.position).toEqual({ x: 20, y: 20 });
  });

  test('should limit trail length', () => {
    const trail = new ProjectileTrailEffect('trail1', { x: 0, y: 0 }, 3, 2, '#ffff00', 500, startTime);
    
    // Add more positions than max length
    for (let i = 0; i < 5; i++) {
      trail.addPosition({ x: i * 10, y: i * 10 });
    }
    
    // Trail should be limited to max length, with lines between positions
    trail.render(mockRenderer as any);
    expect(mockRenderer.drawLine).toHaveBeenCalledTimes(2); // maxLength - 1 lines between positions
  });

  test('should become inactive after duration', () => {
    const trail = new ProjectileTrailEffect('trail1', { x: 0, y: 0 }, 5, 2, '#ffff00', 100, startTime);
    
    // Should be active initially
    expect(trail.isActive).toBe(true);
    expect(trail.shouldRemove(startTime + 50)).toBe(false);
    
    // Should become inactive after duration
    trail.update(16, startTime + 150);
    expect(trail.isActive).toBe(false);
    expect(trail.shouldRemove(startTime + 150)).toBe(true);
  });

  test('should render trail with decreasing alpha', () => {
    const trail = new ProjectileTrailEffect('trail1', { x: 0, y: 0 }, 5, 2, '#ffff00', 1000, startTime);
    
    trail.addPosition({ x: 10, y: 10 });
    trail.addPosition({ x: 20, y: 20 });
    
    trail.render(mockRenderer as any);
    
    expect(mockRenderer.drawLine).toHaveBeenCalled();
    // Verify that alpha values are applied (would need to check call arguments)
  });
});

describe('ImpactEffect', () => {
  let mockRenderer: MockRenderer;
  let startTime: number;

  beforeEach(() => {
    mockRenderer = new MockRenderer();
    startTime = Date.now();
  });

  test('should create impact effect with correct properties', () => {
    const position: Vector2D = { x: 100, y: 100 };
    const impact = new ImpactEffect('impact1', position, 20, '#ff6600', 300, startTime);

    expect(impact.id).toBe('impact1');
    expect(impact.type).toBe(EffectType.IMPACT_EFFECT);
    expect(impact.position).toEqual(position);
    expect(impact.duration).toBe(300);
    expect(impact.isActive).toBe(true);
  });

  test('should create particles on initialization', () => {
    const impact = new ImpactEffect('impact1', { x: 100, y: 100 }, 20, '#ff6600', 300, startTime);
    
    impact.render(mockRenderer as any);
    
    // Should render main circle and particles
    expect(mockRenderer.drawCircle).toHaveBeenCalled();
  });

  test('should update particles over time', () => {
    const impact = new ImpactEffect('impact1', { x: 100, y: 100 }, 20, '#ff6600', 300, startTime);
    
    // Update particles
    impact.update(16, startTime + 100);
    
    expect(impact.isActive).toBe(true);
    
    // Should become inactive after duration
    impact.update(16, startTime + 350);
    expect(impact.isActive).toBe(false);
  });

  test('should render expanding circle and particles', () => {
    const impact = new ImpactEffect('impact1', { x: 100, y: 100 }, 20, '#ff6600', 300, startTime);
    
    impact.render(mockRenderer as any);
    
    // Should render main expanding circle and particle circles
    expect(mockRenderer.drawCircle).toHaveBeenCalled();
  });
});

describe('DamageNumberEffect', () => {
  let mockRenderer: MockRenderer;
  let startTime: number;

  beforeEach(() => {
    mockRenderer = new MockRenderer();
    startTime = Date.now();
  });

  test('should create damage number effect with correct properties', () => {
    const position: Vector2D = { x: 100, y: 100 };
    const damageNumber = new DamageNumberEffect('damage1', position, 25, '#ffff00', 16, 1000, startTime);

    expect(damageNumber.id).toBe('damage1');
    expect(damageNumber.type).toBe(EffectType.DAMAGE_NUMBER);
    expect(damageNumber.position).toEqual(position);
    expect(damageNumber.duration).toBe(1000);
    expect(damageNumber.isActive).toBe(true);
  });

  test('should move upward over time', () => {
    const initialPosition: Vector2D = { x: 100, y: 100 };
    const damageNumber = new DamageNumberEffect('damage1', initialPosition, 25, '#ffff00', 16, 1000, startTime);
    
    const initialY = damageNumber.position.y;
    
    // Update position
    damageNumber.update(16, startTime + 16);
    
    // Should move upward (y should decrease)
    expect(damageNumber.position.y).toBeLessThan(initialY);
  });

  test('should render damage text with scaling and fading', () => {
    const damageNumber = new DamageNumberEffect('damage1', { x: 100, y: 100 }, 42, '#ffff00', 16, 1000, startTime);
    
    damageNumber.render(mockRenderer as any);
    
    expect(mockRenderer.drawText).toHaveBeenCalledWith(
      '42',
      expect.any(Object),
      expect.objectContaining({
        fillColor: '#ffff00',
        textAlign: 'center'
      })
    );
  });

  test('should become inactive after duration', () => {
    const damageNumber = new DamageNumberEffect('damage1', { x: 100, y: 100 }, 25, '#ffff00', 16, 500, startTime);
    
    expect(damageNumber.shouldRemove(startTime + 250)).toBe(false);
    
    damageNumber.update(16, startTime + 550);
    expect(damageNumber.isActive).toBe(false);
    expect(damageNumber.shouldRemove(startTime + 550)).toBe(true);
  });
});

describe('MuzzleFlashEffect', () => {
  let mockRenderer: MockRenderer;
  let startTime: number;

  beforeEach(() => {
    mockRenderer = new MockRenderer();
    startTime = Date.now();
  });

  test('should create muzzle flash effect with correct properties', () => {
    const position: Vector2D = { x: 100, y: 100 };
    const direction: Vector2D = { x: 1, y: 0 };
    const muzzleFlash = new MuzzleFlashEffect('flash1', position, direction, 15, '#ffff00', 100, startTime);

    expect(muzzleFlash.id).toBe('flash1');
    expect(muzzleFlash.type).toBe(EffectType.MUZZLE_FLASH);
    expect(muzzleFlash.position).toEqual(position);
    expect(muzzleFlash.duration).toBe(100);
    expect(muzzleFlash.isActive).toBe(true);
  });

  test('should render flash line and circle', () => {
    const position: Vector2D = { x: 100, y: 100 };
    const direction: Vector2D = { x: 1, y: 0 };
    const muzzleFlash = new MuzzleFlashEffect('flash1', position, direction, 15, '#ffff00', 100, startTime);
    
    muzzleFlash.render(mockRenderer as any);
    
    expect(mockRenderer.drawLine).toHaveBeenCalled();
    expect(mockRenderer.drawCircle).toHaveBeenCalled();
  });

  test('should have short duration and quick fade', () => {
    const muzzleFlash = new MuzzleFlashEffect('flash1', { x: 100, y: 100 }, { x: 1, y: 0 }, 15, '#ffff00', 100, startTime);
    
    expect(muzzleFlash.shouldRemove(startTime + 50)).toBe(false);
    
    muzzleFlash.update(16, startTime + 120);
    expect(muzzleFlash.isActive).toBe(false);
    expect(muzzleFlash.shouldRemove(startTime + 120)).toBe(true);
  });
});

describe('ExplosionEffect', () => {
  let mockRenderer: MockRenderer;
  let startTime: number;

  beforeEach(() => {
    mockRenderer = new MockRenderer();
    startTime = Date.now();
  });

  test('should create explosion effect with correct properties', () => {
    const position: Vector2D = { x: 100, y: 100 };
    const explosion = new ExplosionEffect('explosion1', position, 40, '#ff4400', 400, startTime);

    expect(explosion.id).toBe('explosion1');
    expect(explosion.type).toBe(EffectType.EXPLOSION);
    expect(explosion.position).toEqual(position);
    expect(explosion.duration).toBe(400);
    expect(explosion.isActive).toBe(true);
  });

  test('should render expanding explosion circles', () => {
    const explosion = new ExplosionEffect('explosion1', { x: 100, y: 100 }, 40, '#ff4400', 400, startTime);
    
    explosion.render(mockRenderer as any);
    
    // Should render filled circle and stroke circle
    expect(mockRenderer.drawCircle).toHaveBeenCalledTimes(2);
  });

  test('should expand over time', () => {
    const explosion = new ExplosionEffect('explosion1', { x: 100, y: 100 }, 40, '#ff4400', 400, startTime);
    
    // Test at different progress points
    explosion.update(16, startTime + 200); // 50% progress
    expect(explosion.isActive).toBe(true);
    
    explosion.update(16, startTime + 450); // Past duration
    expect(explosion.isActive).toBe(false);
  });
});

describe('Animation Effect Timing', () => {
  test('should calculate progress correctly', () => {
    const startTime = 1000;
    const duration = 500;
    const effect = new DamageNumberEffect('test', { x: 0, y: 0 }, 10, '#fff', 16, duration, startTime);
    
    // Test progress calculation through protected method access
    expect((effect as any).getProgress(startTime)).toBe(0);
    expect((effect as any).getProgress(startTime + 250)).toBe(0.5);
    expect((effect as any).getProgress(startTime + 500)).toBe(1);
    expect((effect as any).getProgress(startTime + 750)).toBe(1); // Clamped to 1
  });

  test('should handle deactivation correctly', () => {
    const effect = new DamageNumberEffect('test', { x: 0, y: 0 }, 10, '#fff', 16, 1000, Date.now());
    
    expect(effect.isActive).toBe(true);
    expect(effect.shouldRemove(Date.now())).toBe(false);
    
    effect.deactivate();
    
    expect(effect.isActive).toBe(false);
    expect(effect.shouldRemove(Date.now())).toBe(true);
  });
});