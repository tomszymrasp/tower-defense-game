import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PerformanceMonitor, FPSDisplay } from '../utils/PerformanceMonitor';

// Mock performance.now
const mockPerformanceNow = vi.fn();
Object.defineProperty(global, 'performance', {
    value: {
        now: mockPerformanceNow,
        memory: {
            usedJSHeapSize: 1024 * 1024 * 50 // 50MB
        }
    }
});

describe('PerformanceMonitor', () => {
    let monitor: PerformanceMonitor;

    beforeEach(() => {
        monitor = new PerformanceMonitor();
        mockPerformanceNow.mockClear();
    });

    describe('Frame Timing', () => {
        it('should track frame times correctly', () => {
            mockPerformanceNow
                .mockReturnValueOnce(0)    // startFrame
                .mockReturnValueOnce(16.67); // endFrame (60 FPS)

            monitor.startFrame();
            monitor.endFrame();

            const metrics = monitor.getMetrics();
            expect(metrics.frameTime).toBeCloseTo(16.67, 1);
        });

        it('should calculate average frame time', () => {
            const frameTimes = [16, 17, 15, 18, 16];
            
            frameTimes.forEach((time, index) => {
                mockPerformanceNow
                    .mockReturnValueOnce(index * 20)
                    .mockReturnValueOnce(index * 20 + time);
                
                monitor.startFrame();
                monitor.endFrame();
            });

            const metrics = monitor.getMetrics();
            const expectedAverage = frameTimes.reduce((a, b) => a + b) / frameTimes.length;
            expect(metrics.averageFrameTime).toBeCloseTo(expectedAverage, 1);
        });

        it('should track min and max frame times', () => {
            const frameTimes = [10, 25, 15, 30, 12];
            
            frameTimes.forEach((time, index) => {
                mockPerformanceNow
                    .mockReturnValueOnce(index * 50)
                    .mockReturnValueOnce(index * 50 + time);
                
                monitor.startFrame();
                monitor.endFrame();
            });

            const metrics = monitor.getMetrics();
            expect(metrics.minFrameTime).toBe(10);
            expect(metrics.maxFrameTime).toBe(30);
        });
    });

    describe('FPS Calculation', () => {
        it('should calculate FPS correctly', () => {
            // Simulate 60 frames over 1 second
            for (let i = 0; i < 60; i++) {
                mockPerformanceNow
                    .mockReturnValueOnce(i * 16.67)      // startFrame
                    .mockReturnValueOnce((i + 1) * 16.67); // endFrame
                
                monitor.startFrame();
                monitor.endFrame();
            }

            // Trigger FPS calculation (happens every 1000ms)
            mockPerformanceNow.mockReturnValue(1000);
            monitor.startFrame();
            monitor.endFrame();

            const metrics = monitor.getMetrics();
            expect(metrics.fps).toBe(60);
        });
    });

    describe('System Metrics', () => {
        it('should update system metrics correctly', () => {
            const systemMetrics = {
                projectiles: { active: 50, pooled: 20 },
                effects: { active: 30, pooled: 15 },
                enemies: 25,
                towers: 10,
                dirtyRectangles: 5
            };

            monitor.updateSystemMetrics(systemMetrics);

            const metrics = monitor.getMetrics();
            const retrievedSystemMetrics = monitor.getSystemMetrics();

            expect(retrievedSystemMetrics).toEqual(systemMetrics);
            expect(metrics.entityCount).toBe(50 + 30 + 25 + 10); // active projectiles + effects + enemies + towers
        });

        it('should update partial system metrics', () => {
            monitor.updateSystemMetrics({
                projectiles: { active: 10, pooled: 5 },
                enemies: 15
            });

            monitor.updateSystemMetrics({
                effects: { active: 8, pooled: 3 }
            });

            const systemMetrics = monitor.getSystemMetrics();
            expect(systemMetrics.projectiles).toEqual({ active: 10, pooled: 5 });
            expect(systemMetrics.effects).toEqual({ active: 8, pooled: 3 });
            expect(systemMetrics.enemies).toBe(15);
        });
    });

    describe('Performance Status', () => {
        it('should return good performance status', () => {
            // Simulate good performance (60 FPS, 16ms frame time)
            mockPerformanceNow
                .mockReturnValueOnce(0)
                .mockReturnValueOnce(16);

            monitor.startFrame();
            monitor.endFrame();

            // Set FPS manually for testing
            (monitor as any).currentMetrics.fps = 60;

            expect(monitor.isPerformanceGood()).toBe(true);
            expect(monitor.getPerformanceStatus()).toBe('good');
        });

        it('should return poor performance status', () => {
            // Simulate poor performance (25 FPS, 40ms frame time)
            mockPerformanceNow
                .mockReturnValueOnce(0)
                .mockReturnValueOnce(40);

            monitor.startFrame();
            monitor.endFrame();

            // Set FPS manually for testing
            (monitor as any).currentMetrics.fps = 25;

            expect(monitor.isPerformancePoor()).toBe(true);
            expect(monitor.getPerformanceStatus()).toBe('poor');
        });

        it('should return fair performance status', () => {
            // Simulate fair performance (45 FPS, 22ms frame time)
            mockPerformanceNow
                .mockReturnValueOnce(0)
                .mockReturnValueOnce(22);

            monitor.startFrame();
            monitor.endFrame();

            // Set FPS manually for testing
            (monitor as any).currentMetrics.fps = 45;

            expect(monitor.getPerformanceStatus()).toBe('fair');
        });
    });

    describe('Call Tracking', () => {
        it('should track render and update calls', () => {
            monitor.recordRenderCall();
            monitor.recordRenderCall();
            monitor.recordUpdateCall();

            mockPerformanceNow
                .mockReturnValueOnce(0)
                .mockReturnValueOnce(16);

            monitor.startFrame();
            monitor.endFrame();

            const metrics = monitor.getMetrics();
            expect(metrics.renderCalls).toBe(2);
            expect(metrics.updateCalls).toBe(1);
        });

        it('should reset call counters after each frame', () => {
            monitor.recordRenderCall();
            monitor.recordUpdateCall();

            mockPerformanceNow
                .mockReturnValueOnce(0)
                .mockReturnValueOnce(16);

            monitor.startFrame();
            monitor.endFrame();

            // Record more calls
            monitor.recordRenderCall();

            mockPerformanceNow
                .mockReturnValueOnce(16)
                .mockReturnValueOnce(32);

            monitor.startFrame();
            monitor.endFrame();

            const metrics = monitor.getMetrics();
            expect(metrics.renderCalls).toBe(1); // Only the new call
            expect(metrics.updateCalls).toBe(0);
        });
    });

    describe('Enable/Disable', () => {
        it('should not track when disabled', () => {
            monitor.setEnabled(false);

            mockPerformanceNow
                .mockReturnValueOnce(0)
                .mockReturnValueOnce(16);

            monitor.startFrame();
            monitor.endFrame();
            monitor.recordRenderCall();

            const metrics = monitor.getMetrics();
            expect(metrics.frameTime).toBe(0);
            expect(metrics.renderCalls).toBe(0);
        });

        it('should reset metrics when disabled', () => {
            // Record some data first
            mockPerformanceNow
                .mockReturnValueOnce(0)
                .mockReturnValueOnce(16);

            monitor.startFrame();
            monitor.endFrame();

            // Disable and check reset
            monitor.setEnabled(false);

            const metrics = monitor.getMetrics();
            expect(metrics.frameTime).toBe(0);
            expect(metrics.fps).toBe(0);
        });
    });

    describe('Memory Usage', () => {
        it('should track memory usage when available', () => {
            mockPerformanceNow
                .mockReturnValueOnce(0)
                .mockReturnValueOnce(16);

            monitor.startFrame();
            monitor.endFrame();

            const metrics = monitor.getMetrics();
            expect(metrics.memoryUsage).toBe(50); // 50MB as set in mock
        });
    });

    describe('Detailed Report', () => {
        it('should generate detailed performance report', () => {
            // Set up some metrics
            monitor.updateSystemMetrics({
                projectiles: { active: 25, pooled: 10 },
                effects: { active: 15, pooled: 5 },
                enemies: 20,
                towers: 8,
                dirtyRectangles: 3
            });

            mockPerformanceNow
                .mockReturnValueOnce(0)
                .mockReturnValueOnce(16);

            monitor.startFrame();
            monitor.endFrame();

            const report = monitor.getDetailedReport();
            
            expect(report).toContain('Performance Report:');
            expect(report).toContain('FPS:');
            expect(report).toContain('Frame Time:');
            expect(report).toContain('Entity Counts:');
            expect(report).toContain('Projectiles: 25 active, 10 pooled');
            expect(report).toContain('Effects: 15 active, 5 pooled');
            expect(report).toContain('Enemies: 20');
            expect(report).toContain('Towers: 8');
        });
    });
});

describe('FPSDisplay', () => {
    let canvas: HTMLCanvasElement;
    let monitor: PerformanceMonitor;
    let display: FPSDisplay;
    let mockContext: any;

    beforeEach(() => {
        // Create mock canvas and context
        mockContext = {
            save: vi.fn(),
            restore: vi.fn(),
            fillRect: vi.fn(),
            strokeRect: vi.fn(),
            fillText: vi.fn(),
            font: '',
            textAlign: '',
            textBaseline: '',
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 0
        };

        canvas = {
            getContext: vi.fn().mockReturnValue(mockContext)
        } as any;

        monitor = new PerformanceMonitor();
        display = new FPSDisplay(canvas, monitor);
    });

    describe('Visibility', () => {
        it('should not render when invisible', () => {
            display.setVisible(false);
            display.render();

            expect(mockContext.save).not.toHaveBeenCalled();
        });

        it('should render when visible', () => {
            display.setVisible(true);
            display.render();

            expect(mockContext.save).toHaveBeenCalled();
            expect(mockContext.restore).toHaveBeenCalled();
        });

        it('should toggle visibility', () => {
            expect(display['isVisible']).toBe(false);
            
            display.toggle();
            expect(display['isVisible']).toBe(true);
            
            display.toggle();
            expect(display['isVisible']).toBe(false);
        });
    });

    describe('Rendering', () => {
        beforeEach(() => {
            display.setVisible(true);
        });

        it('should render basic metrics', () => {
            display.render();

            expect(mockContext.fillText).toHaveBeenCalledWith(
                expect.stringContaining('FPS:'),
                expect.any(Number),
                expect.any(Number)
            );
            expect(mockContext.fillText).toHaveBeenCalledWith(
                expect.stringContaining('Frame:'),
                expect.any(Number),
                expect.any(Number)
            );
            expect(mockContext.fillText).toHaveBeenCalledWith(
                expect.stringContaining('Entities:'),
                expect.any(Number),
                expect.any(Number)
            );
        });

        it('should render detailed metrics when enabled', () => {
            display.toggleDetailed();
            display.render();

            expect(mockContext.fillText).toHaveBeenCalledWith(
                expect.stringContaining('Status:'),
                expect.any(Number),
                expect.any(Number)
            );
            expect(mockContext.fillText).toHaveBeenCalledWith(
                expect.stringContaining('Avg Frame:'),
                expect.any(Number),
                expect.any(Number)
            );
        });

        it('should use different colors based on performance status', () => {
            // Mock different performance statuses
            vi.spyOn(monitor, 'getPerformanceStatus')
                .mockReturnValueOnce('good')
                .mockReturnValueOnce('fair')
                .mockReturnValueOnce('poor');

            display.render();
            expect(mockContext.strokeStyle).toBe('#00ff00'); // good = green

            display.render();
            expect(mockContext.strokeStyle).toBe('#ffff00'); // fair = yellow

            display.render();
            expect(mockContext.strokeStyle).toBe('#ff0000'); // poor = red
        });
    });

    describe('Position', () => {
        it('should set custom position', () => {
            display.setPosition(100, 200);
            expect(display['position']).toEqual({ x: 100, y: 200 });
        });
    });
});