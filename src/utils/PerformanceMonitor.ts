/**
 * Performance monitoring system for tracking FPS, frame times, and system metrics
 */
export interface PerformanceMetrics {
    fps: number;
    frameTime: number;
    averageFrameTime: number;
    minFrameTime: number;
    maxFrameTime: number;
    memoryUsage?: number;
    entityCount: number;
    renderCalls: number;
    updateCalls: number;
}

export interface SystemMetrics {
    projectiles: { active: number; pooled: number };
    effects: { active: number; pooled: number };
    enemies: number;
    towers: number;
    dirtyRectangles: number;
}

/**
 * Performance monitor class
 */
export class PerformanceMonitor {
    private frameCount = 0;
    private lastTime = 0;
    private frameStartTime = 0;
    private frameTimes: number[] = [];
    private maxFrameTimeHistory = 60; // Keep last 60 frame times
    
    private currentMetrics: PerformanceMetrics = {
        fps: 0,
        frameTime: 0,
        averageFrameTime: 0,
        minFrameTime: 0,
        maxFrameTime: 0,
        entityCount: 0,
        renderCalls: 0,
        updateCalls: 0
    };

    private systemMetrics: SystemMetrics = {
        projectiles: { active: 0, pooled: 0 },
        effects: { active: 0, pooled: 0 },
        enemies: 0,
        towers: 0,
        dirtyRectangles: 0
    };

    private renderCallCount = 0;
    private updateCallCount = 0;
    private isEnabled = true;

    /**
     * Start frame timing
     */
    startFrame(): void {
        if (!this.isEnabled) return;
        this.frameStartTime = performance.now();
    }

    /**
     * End frame timing and update metrics
     */
    endFrame(): void {
        if (!this.isEnabled) return;
        
        const currentTime = performance.now();
        const frameTime = currentTime - this.frameStartTime;
        
        // Update frame times history
        this.frameTimes.push(frameTime);
        if (this.frameTimes.length > this.maxFrameTimeHistory) {
            this.frameTimes.shift();
        }

        // Calculate FPS
        this.frameCount++;
        const deltaTime = currentTime - this.lastTime;
        
        if (deltaTime >= 1000) { // Update every second
            this.currentMetrics.fps = Math.round((this.frameCount * 1000) / deltaTime);
            this.frameCount = 0;
            this.lastTime = currentTime;
        }

        // Update frame time metrics
        this.currentMetrics.frameTime = frameTime;
        this.currentMetrics.averageFrameTime = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
        this.currentMetrics.minFrameTime = Math.min(...this.frameTimes);
        this.currentMetrics.maxFrameTime = Math.max(...this.frameTimes);

        // Update memory usage if available
        if ((performance as any).memory) {
            this.currentMetrics.memoryUsage = (performance as any).memory.usedJSHeapSize / 1024 / 1024; // MB
        }

        // Update call counts
        this.currentMetrics.renderCalls = this.renderCallCount;
        this.currentMetrics.updateCalls = this.updateCallCount;

        // Reset call counters
        this.renderCallCount = 0;
        this.updateCallCount = 0;
    }

    /**
     * Record a render call
     */
    recordRenderCall(): void {
        if (this.isEnabled) {
            this.renderCallCount++;
        }
    }

    /**
     * Record an update call
     */
    recordUpdateCall(): void {
        if (this.isEnabled) {
            this.updateCallCount++;
        }
    }

    /**
     * Update system metrics
     */
    updateSystemMetrics(metrics: Partial<SystemMetrics>): void {
        if (!this.isEnabled) return;
        
        Object.assign(this.systemMetrics, metrics);
        
        // Update entity count
        this.currentMetrics.entityCount = 
            this.systemMetrics.projectiles.active +
            this.systemMetrics.effects.active +
            this.systemMetrics.enemies +
            this.systemMetrics.towers;
    }

    /**
     * Get current performance metrics
     */
    getMetrics(): PerformanceMetrics {
        return { ...this.currentMetrics };
    }

    /**
     * Get system metrics
     */
    getSystemMetrics(): SystemMetrics {
        return { ...this.systemMetrics };
    }

    /**
     * Check if performance is good
     */
    isPerformanceGood(): boolean {
        return this.currentMetrics.fps >= 55 && this.currentMetrics.averageFrameTime <= 18;
    }

    /**
     * Check if performance is poor
     */
    isPerformancePoor(): boolean {
        return this.currentMetrics.fps <= 30 || this.currentMetrics.averageFrameTime >= 33;
    }

    /**
     * Get performance status
     */
    getPerformanceStatus(): 'good' | 'fair' | 'poor' {
        if (this.isPerformanceGood()) return 'good';
        if (this.isPerformancePoor()) return 'poor';
        return 'fair';
    }

    /**
     * Enable or disable monitoring
     */
    setEnabled(enabled: boolean): void {
        this.isEnabled = enabled;
        if (!enabled) {
            this.reset();
        }
    }

    /**
     * Reset all metrics
     */
    reset(): void {
        this.frameCount = 0;
        this.lastTime = 0;
        this.frameStartTime = 0;
        this.frameTimes = [];
        this.renderCallCount = 0;
        this.updateCallCount = 0;
        
        this.currentMetrics = {
            fps: 0,
            frameTime: 0,
            averageFrameTime: 0,
            minFrameTime: 0,
            maxFrameTime: 0,
            entityCount: 0,
            renderCalls: 0,
            updateCalls: 0
        };
    }

    /**
     * Get detailed performance report
     */
    getDetailedReport(): string {
        const metrics = this.getMetrics();
        const systemMetrics = this.getSystemMetrics();
        const status = this.getPerformanceStatus();
        
        return `
Performance Report:
Status: ${status.toUpperCase()}
FPS: ${metrics.fps}
Frame Time: ${metrics.frameTime.toFixed(2)}ms (avg: ${metrics.averageFrameTime.toFixed(2)}ms)
Frame Time Range: ${metrics.minFrameTime.toFixed(2)}ms - ${metrics.maxFrameTime.toFixed(2)}ms
Memory Usage: ${metrics.memoryUsage ? metrics.memoryUsage.toFixed(2) + 'MB' : 'N/A'}

Entity Counts:
Total Entities: ${metrics.entityCount}
Projectiles: ${systemMetrics.projectiles.active} active, ${systemMetrics.projectiles.pooled} pooled
Effects: ${systemMetrics.effects.active} active, ${systemMetrics.effects.pooled} pooled
Enemies: ${systemMetrics.enemies}
Towers: ${systemMetrics.towers}

Render Stats:
Render Calls: ${metrics.renderCalls}
Update Calls: ${metrics.updateCalls}
Dirty Rectangles: ${systemMetrics.dirtyRectangles}
        `.trim();
    }

    /**
     * Start monitoring (for GameController integration)
     */
    startMonitoring(): void {
        this.setEnabled(true);
        this.lastTime = performance.now();
    }

    /**
     * Stop monitoring (for GameController integration)
     */
    stopMonitoring(): void {
        this.setEnabled(false);
    }

    /**
     * Get stats (alias for getMetrics for GameController integration)
     */
    getStats(): PerformanceMetrics & { averageFPS: number } {
        const metrics = this.getMetrics();
        return {
            ...metrics,
            averageFPS: metrics.fps
        };
    }

    /**
     * Update method for GameController integration
     */
    update(deltaTime: number): void {
        this.recordUpdateCall();
        // The actual frame timing is handled by startFrame/endFrame
        // This method is here for compatibility with GameController
    }
}

/**
 * FPS display component for showing performance metrics on screen
 */
export class FPSDisplay {
    private canvas: HTMLCanvasElement;
    private context: CanvasRenderingContext2D;
    private monitor: PerformanceMonitor;
    private isVisible = false;
    private position: { x: number; y: number } = { x: 10, y: 10 };
    private showDetailed = false;

    constructor(canvas: HTMLCanvasElement, monitor: PerformanceMonitor) {
        this.canvas = canvas;
        this.context = canvas.getContext('2d')!;
        this.monitor = monitor;
    }

    /**
     * Toggle FPS display visibility
     */
    toggle(): void {
        this.isVisible = !this.isVisible;
    }

    /**
     * Set visibility
     */
    setVisible(visible: boolean): void {
        this.isVisible = visible;
    }

    /**
     * Toggle detailed view
     */
    toggleDetailed(): void {
        this.showDetailed = !this.showDetailed;
    }

    /**
     * Set position of the display
     */
    setPosition(x: number, y: number): void {
        this.position = { x, y };
    }

    /**
     * Render the FPS display
     */
    render(): void {
        if (!this.isVisible) return;

        const metrics = this.monitor.getMetrics();
        const systemMetrics = this.monitor.getSystemMetrics();
        const status = this.monitor.getPerformanceStatus();

        // Save context state
        this.context.save();

        // Set font and style
        this.context.font = '12px monospace';
        this.context.textAlign = 'left';
        this.context.textBaseline = 'top';

        // Background
        const bgWidth = this.showDetailed ? 200 : 120;
        const bgHeight = this.showDetailed ? 160 : 60;
        
        this.context.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.context.fillRect(this.position.x - 5, this.position.y - 5, bgWidth, bgHeight);

        // Border
        this.context.strokeStyle = this.getStatusColor(status);
        this.context.lineWidth = 2;
        this.context.strokeRect(this.position.x - 5, this.position.y - 5, bgWidth, bgHeight);

        // Text color based on performance
        this.context.fillStyle = this.getStatusColor(status);

        let y = this.position.y;
        const lineHeight = 14;

        // Basic metrics
        this.context.fillText(`FPS: ${metrics.fps}`, this.position.x, y);
        y += lineHeight;
        
        this.context.fillText(`Frame: ${metrics.frameTime.toFixed(1)}ms`, this.position.x, y);
        y += lineHeight;
        
        this.context.fillText(`Entities: ${metrics.entityCount}`, this.position.x, y);
        y += lineHeight;

        if (this.showDetailed) {
            this.context.fillText(`Status: ${status.toUpperCase()}`, this.position.x, y);
            y += lineHeight;
            
            this.context.fillText(`Avg Frame: ${metrics.averageFrameTime.toFixed(1)}ms`, this.position.x, y);
            y += lineHeight;
            
            this.context.fillText(`Range: ${metrics.minFrameTime.toFixed(1)}-${metrics.maxFrameTime.toFixed(1)}ms`, this.position.x, y);
            y += lineHeight;
            
            if (metrics.memoryUsage) {
                this.context.fillText(`Memory: ${metrics.memoryUsage.toFixed(1)}MB`, this.position.x, y);
                y += lineHeight;
            }
            
            this.context.fillText(`Projectiles: ${systemMetrics.projectiles.active}/${systemMetrics.projectiles.pooled}`, this.position.x, y);
            y += lineHeight;
            
            this.context.fillText(`Effects: ${systemMetrics.effects.active}/${systemMetrics.effects.pooled}`, this.position.x, y);
            y += lineHeight;
            
            this.context.fillText(`Dirty Rects: ${systemMetrics.dirtyRectangles}`, this.position.x, y);
            y += lineHeight;
            
            this.context.fillText(`Render Calls: ${metrics.renderCalls}`, this.position.x, y);
        }

        // Restore context state
        this.context.restore();
    }

    /**
     * Get color based on performance status
     */
    private getStatusColor(status: string): string {
        switch (status) {
            case 'good': return '#00ff00';
            case 'fair': return '#ffff00';
            case 'poor': return '#ff0000';
            default: return '#ffffff';
        }
    }
}