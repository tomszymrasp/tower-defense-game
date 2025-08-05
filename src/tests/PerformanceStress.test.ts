import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PerformanceMonitor } from '../utils/PerformanceMonitor';
import { PooledProjectileManager } from '../systems/PooledProjectileManager';
import { PooledEffectsManager } from '../effects/PooledEffectsManager';
import { DirtyRectangleRenderer } from '../rendering/DirtyRectangleRenderer';
import { ObjectPool } from '../utils/ObjectPool';
import { Enemy, EnemyType } from '../entities/Enemy';
import { Tower, TowerType } from '../entities/Tower';
import { Vector2D } from '../utils/Vector2D';

// Mock canvas for testing
const createMockCanvas = () => ({
    width: 800,
    height: 600,
    getContext: vi.fn().mockReturnValue({
        save: vi.fn(),
        restore: vi.fn(),
        clearRect: vi.fn(),
        fillRect: vi.fn(),
        strokeRect: vi.fn(),
        beginPath: vi.fn(),
        rect: vi.fn(),
        clip: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        stroke: vi.fn(),
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 0,
        globalAlpha: 1
    })
});

describe('Performance Stress Tests', () => {
    let monitor: PerformanceMonitor;
    let mockCanvas: any;

    beforeEach(() => {
        monitor = new PerformanceMonitor();
        mockCanvas = createMockCanvas();
        
        // Mock performance.now for consistent timing
        vi.spyOn(performance, 'now').mockImplementation(() => Date.now());
    });

    describe('Object Pool Performance', () => {
        it('should handle large numbers of pooled objects efficiently', () => {
            const createFn = () => ({ id: Math.random(), active: false });
            const resetFn = (obj: any) => { obj.active = false; };
            
            const pool = new ObjectPool(createFn, resetFn, 100, 1000);
            
            const startTime = performance.now();
            
            // Acquire and release 10,000 objects
            const objects = [];
            for (let i = 0; i < 10000; i++) {
                objects.push(pool.acquire());
            }
            
            for (const obj of objects) {
                pool.release(obj);
            }
            
            const endTime = performance.now();
            const duration = endTime - startTime;
            
            // Should complete in reasonable time (less than 100ms)
            expect(duration).toBeLessThan(100);
            expect(pool.getPoolSize()).toBeGreaterThan(0);
        });

        it('should maintain performance with rapid acquire/release cycles', () => {
            const createFn = () => ({ value: 0 });
            const resetFn = (obj: any) => { obj.value = 0; };
            
            const pool = new ObjectPool(createFn, resetFn, 50, 200);
            
            const startTime = performance.now();
            
            // Simulate rapid acquire/release cycles
            for (let cycle = 0; cycle < 1000; cycle++) {
                const objects = [];
                
                // Acquire random number of objects
                const count = Math.floor(Math.random() * 20) + 1;
                for (let i = 0; i < count; i++) {
                    objects.push(pool.acquire());
                }
                
                // Release them immediately
                for (const obj of objects) {
                    pool.release(obj);
                }
            }
            
            const endTime = performance.now();
            const duration = endTime - startTime;
            
            // Should handle rapid cycles efficiently
            expect(duration).toBeLessThan(200);
        });
    });

    describe('Projectile System Performance', () => {
        it('should handle maximum projectile count efficiently', () => {
            const projectileManager = new PooledProjectileManager(100, 500);
            
            // Create mock enemies for targeting
            const enemies: Enemy[] = [];
            for (let i = 0; i < 100; i++) {
                enemies.push(new Enemy(
                    `enemy_${i}`,
                    { x: Math.random() * 800, y: Math.random() * 600 },
                    EnemyType.PEASANT,
                    100,
                    50,
                    10,
                    { gold: 10, wood: 0, stone: 0 }
                ));
            }
            
            monitor.startFrame();
            
            const startTime = performance.now();
            
            // Create maximum projectiles
            const projectiles = [];
            for (let i = 0; i < 500; i++) {
                const target = enemies[Math.floor(Math.random() * enemies.length)];
                const projectile = projectileManager.createProjectile(
                    { x: Math.random() * 800, y: Math.random() * 600 },
                    TowerType.ARCHER_TOWER,
                    25,
                    target
                );
                projectiles.push(projectile);
            }
            
            // Update all projectiles
            projectileManager.update(16.67); // 60 FPS frame time
            
            const endTime = performance.now();
            monitor.endFrame();
            
            const duration = endTime - startTime;
            const stats = projectileManager.getPoolStats();
            
            // Should handle 500 projectiles in reasonable time
            expect(duration).toBeLessThan(50);
            expect(stats.active).toBeGreaterThan(300); // Some may be removed during update
            
            // Performance should still be acceptable
            const metrics = monitor.getMetrics();
            expect(metrics.frameTime).toBeLessThan(33); // Should be better than 30 FPS
        });

        it('should maintain performance during projectile lifecycle', () => {
            const projectileManager = new PooledProjectileManager(50, 200);
            const enemy = new Enemy(
                'target',
                { x: 400, y: 300 },
                EnemyType.PEASANT,
                100,
                50,
                10,
                { gold: 10, wood: 0, stone: 0 }
            );
            
            const frameTimes: number[] = [];
            
            // Simulate 60 frames of projectile creation and updates
            for (let frame = 0; frame < 60; frame++) {
                monitor.startFrame();
                const frameStart = performance.now();
                
                // Create some projectiles each frame
                for (let i = 0; i < 5; i++) {
                    projectileManager.createProjectile(
                        { x: Math.random() * 800, y: Math.random() * 600 },
                        TowerType.ARCHER_TOWER,
                        25,
                        enemy
                    );
                }
                
                // Update all projectiles
                projectileManager.update(16.67);
                
                const frameEnd = performance.now();
                frameTimes.push(frameEnd - frameStart);
                
                monitor.endFrame();
            }
            
            // Average frame time should be reasonable
            const avgFrameTime = frameTimes.reduce((a, b) => a + b) / frameTimes.length;
            expect(avgFrameTime).toBeLessThan(16.67); // Should maintain 60 FPS
            
            // No frame should be excessively slow
            const maxFrameTime = Math.max(...frameTimes);
            expect(maxFrameTime).toBeLessThan(33); // No frame slower than 30 FPS
        });
    });

    describe('Effects System Performance', () => {
        it('should handle maximum effect count efficiently', () => {
            const effectsManager = new PooledEffectsManager();
            
            monitor.startFrame();
            const startTime = performance.now();
            
            // Create many effects of different types
            const effectIds = [];
            for (let i = 0; i < 200; i++) {
                const position = { x: Math.random() * 800, y: Math.random() * 600 };
                
                switch (i % 5) {
                    case 0:
                        effectIds.push(effectsManager.createProjectileTrail(position));
                        break;
                    case 1:
                        effectIds.push(effectsManager.createImpactEffect(position));
                        break;
                    case 2:
                        effectIds.push(effectsManager.createDamageNumber(position, Math.floor(Math.random() * 100)));
                        break;
                    case 3:
                        effectIds.push(effectsManager.createMuzzleFlash(position, { x: 1, y: 0 }));
                        break;
                    case 4:
                        effectIds.push(effectsManager.createExplosion(position));
                        break;
                }
            }
            
            // Update all effects
            effectsManager.update(16.67);
            
            const endTime = performance.now();
            monitor.endFrame();
            
            const duration = endTime - startTime;
            
            // Should handle 200 effects efficiently
            expect(duration).toBeLessThan(50);
            expect(effectIds.length).toBe(200);
            
            const metrics = monitor.getMetrics();
            expect(metrics.frameTime).toBeLessThan(33);
        });

        it('should maintain performance during effect lifecycle', () => {
            const effectsManager = new PooledEffectsManager();
            const frameTimes: number[] = [];
            
            // Simulate effect creation and expiration over time
            for (let frame = 0; frame < 120; frame++) { // 2 seconds at 60 FPS
                monitor.startFrame();
                const frameStart = performance.now();
                
                // Create effects each frame
                for (let i = 0; i < 3; i++) {
                    const position = { x: Math.random() * 800, y: Math.random() * 600 };
                    effectsManager.createImpactEffect(position, 20, '#ff6600', 300);
                }
                
                // Update effects (some will expire)
                effectsManager.update(16.67);
                
                const frameEnd = performance.now();
                frameTimes.push(frameEnd - frameStart);
                
                monitor.endFrame();
            }
            
            const avgFrameTime = frameTimes.reduce((a, b) => a + b) / frameTimes.length;
            expect(avgFrameTime).toBeLessThan(16.67);
            
            // Performance should be consistent
            const maxFrameTime = Math.max(...frameTimes);
            expect(maxFrameTime).toBeLessThan(25);
        });
    });

    describe('Dirty Rectangle Rendering Performance', () => {
        it('should handle many dirty rectangles efficiently', () => {
            const renderer = new DirtyRectangleRenderer(mockCanvas);
            
            // Create many renderable objects
            const objects = [];
            for (let i = 0; i < 100; i++) {
                const obj = {
                    id: `obj_${i}`,
                    position: { x: Math.random() * 800, y: Math.random() * 600 },
                    changed: true,
                    getBounds: () => ({
                        x: Math.random() * 800,
                        y: Math.random() * 600,
                        width: 32,
                        height: 32
                    }),
                    hasChanged: () => obj.changed,
                    markClean: () => { obj.changed = false; },
                    render: vi.fn()
                };
                objects.push(obj);
                renderer.addRenderableObject(obj);
            }
            
            monitor.startFrame();
            const startTime = performance.now();
            
            // Render with many dirty rectangles
            renderer.render();
            
            const endTime = performance.now();
            monitor.endFrame();
            
            const duration = endTime - startTime;
            
            // Should handle many objects efficiently
            expect(duration).toBeLessThan(50);
            
            const stats = renderer.getStats();
            expect(stats.renderableObjects).toBe(100);
        });

        it('should optimize overlapping dirty rectangles', () => {
            const renderer = new DirtyRectangleRenderer(mockCanvas);
            
            // Create overlapping dirty rectangles
            for (let i = 0; i < 50; i++) {
                renderer.markDirty({
                    x: 100 + i * 2, // Overlapping rectangles
                    y: 100 + i * 2,
                    width: 50,
                    height: 50
                });
            }
            
            const startTime = performance.now();
            renderer.render();
            const endTime = performance.now();
            
            const duration = endTime - startTime;
            
            // Should merge overlapping rectangles for efficiency
            expect(duration).toBeLessThan(20);
        });
    });

    describe('Integrated System Performance', () => {
        it('should maintain performance with all systems active', () => {
            const projectileManager = new PooledProjectileManager(100, 300);
            const effectsManager = new PooledEffectsManager();
            const renderer = new DirtyRectangleRenderer(mockCanvas);
            
            // Create game entities
            const enemies: Enemy[] = [];
            const towers: Tower[] = [];
            
            for (let i = 0; i < 50; i++) {
                enemies.push(new Enemy(
                    `enemy_${i}`,
                    { x: Math.random() * 800, y: Math.random() * 600 },
                    EnemyType.PEASANT,
                    100,
                    50,
                    10,
                    { gold: 10, wood: 0, stone: 0 }
                ));
            }
            
            for (let i = 0; i < 20; i++) {
                towers.push(new Tower(
                    `tower_${i}`,
                    { x: Math.random() * 800, y: Math.random() * 600 },
                    TowerType.ARCHER_TOWER,
                    { gold: 100, wood: 50, stone: 0 }
                ));
            }
            
            const frameTimes: number[] = [];
            
            // Simulate full game loop for 60 frames
            for (let frame = 0; frame < 60; frame++) {
                monitor.startFrame();
                const frameStart = performance.now();
                
                // Update enemies
                enemies.forEach(enemy => enemy.update(16.67));
                
                // Create projectiles from towers
                if (frame % 10 === 0) { // Every 10 frames
                    towers.forEach(tower => {
                        if (enemies.length > 0) {
                            const target = enemies[Math.floor(Math.random() * enemies.length)];
                            projectileManager.createProjectile(
                                tower.position,
                                tower.type,
                                tower.damage,
                                target
                            );
                        }
                    });
                }
                
                // Update projectiles
                projectileManager.update(16.67);
                
                // Create effects
                if (frame % 5 === 0) { // Every 5 frames
                    for (let i = 0; i < 3; i++) {
                        effectsManager.createImpactEffect({
                            x: Math.random() * 800,
                            y: Math.random() * 600
                        });
                    }
                }
                
                // Update effects
                effectsManager.update(16.67);
                
                // Update performance metrics
                const projectileStats = projectileManager.getPoolStats();
                const effectStats = effectsManager.getPoolStats();
                
                monitor.updateSystemMetrics({
                    projectiles: projectileStats,
                    effects: {
                        active: Object.values(effectStats).reduce((sum, stat) => sum + stat.active, 0),
                        pooled: Object.values(effectStats).reduce((sum, stat) => sum + stat.pooled, 0)
                    },
                    enemies: enemies.length,
                    towers: towers.length,
                    dirtyRectangles: renderer.getStats().dirtyRectangles
                });
                
                const frameEnd = performance.now();
                frameTimes.push(frameEnd - frameStart);
                
                monitor.endFrame();
            }
            
            // Analyze performance
            const avgFrameTime = frameTimes.reduce((a, b) => a + b) / frameTimes.length;
            const maxFrameTime = Math.max(...frameTimes);
            const metrics = monitor.getMetrics();
            
            // Should maintain good performance with all systems
            expect(avgFrameTime).toBeLessThan(16.67); // 60 FPS average
            expect(maxFrameTime).toBeLessThan(33); // No frame slower than 30 FPS
            expect(metrics.entityCount).toBeGreaterThan(0);
            
            // Performance status should be at least fair (or poor under stress)
            const status = monitor.getPerformanceStatus();
            expect(['good', 'fair', 'poor']).toContain(status);
        });

        it('should handle stress conditions gracefully', () => {
            const projectileManager = new PooledProjectileManager(50, 200);
            const effectsManager = new PooledEffectsManager();
            
            // Create stress conditions
            const enemy = new Enemy(
                'stress_target',
                { x: 400, y: 300 },
                EnemyType.PEASANT,
                1000,
                50,
                10,
                { gold: 10, wood: 0, stone: 0 }
            );
            
            monitor.startFrame();
            const startTime = performance.now();
            
            // Create maximum entities in single frame
            for (let i = 0; i < 200; i++) {
                projectileManager.createProjectile(
                    { x: Math.random() * 800, y: Math.random() * 600 },
                    TowerType.ARCHER_TOWER,
                    25,
                    enemy
                );
            }
            
            for (let i = 0; i < 100; i++) {
                effectsManager.createExplosion({
                    x: Math.random() * 800,
                    y: Math.random() * 600
                });
            }
            
            // Update all systems
            projectileManager.update(16.67);
            effectsManager.update(16.67);
            
            // Update performance metrics
            const projectileStats = projectileManager.getPoolStats();
            const effectStats = effectsManager.getPoolStats();
            
            monitor.updateSystemMetrics({
                projectiles: projectileStats,
                effects: {
                    active: Object.values(effectStats).reduce((sum, stat) => sum + stat.active, 0),
                    pooled: Object.values(effectStats).reduce((sum, stat) => sum + stat.pooled, 0)
                },
                enemies: 1, // The stress target enemy
                towers: 0,
                dirtyRectangles: 0
            });
            
            const endTime = performance.now();
            monitor.endFrame();
            
            const duration = endTime - startTime;
            const metrics = monitor.getMetrics();
            
            // Should handle stress without crashing
            expect(duration).toBeLessThan(100); // Should complete within 100ms
            expect(metrics.entityCount).toBeGreaterThan(50); // Should have some entities
            
            // System should remain stable
            const finalProjectileStats = projectileManager.getPoolStats();
            expect(finalProjectileStats.active).toBeLessThanOrEqual(200);
        });
    });
});