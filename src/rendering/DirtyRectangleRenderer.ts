import { Vector2D } from '../utils/Vector2D';
import { Renderer, RenderOptions } from './Renderer';

/**
 * Rectangle representing a dirty area that needs rerendering
 */
export interface DirtyRectangle {
    x: number;
    y: number;
    width: number;
    height: number;
}

/**
 * Renderable object interface for dirty rectangle tracking
 */
export interface RenderableObject {
    id: string;
    position: Vector2D;
    getBounds(): DirtyRectangle;
    hasChanged(): boolean;
    markClean(): void;
    render(renderer: Renderer): void;
}

/**
 * Efficient renderer that only redraws dirty rectangles
 */
export class DirtyRectangleRenderer {
    private canvas: HTMLCanvasElement;
    private context: CanvasRenderingContext2D;
    private renderer: Renderer;
    private dirtyRectangles: Set<DirtyRectangle> = new Set();
    private renderableObjects: Map<string, RenderableObject> = new Map();
    private lastFrameObjects: Map<string, DirtyRectangle> = new Map();
    private fullRedrawRequested = false;

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
        this.context = canvas.getContext('2d')!;
        this.renderer = new Renderer(canvas);
    }

    /**
     * Add a renderable object to track
     */
    addRenderableObject(obj: RenderableObject): void {
        this.renderableObjects.set(obj.id, obj);
        this.markDirty(obj.getBounds());
    }

    /**
     * Remove a renderable object
     */
    removeRenderableObject(id: string): void {
        const obj = this.renderableObjects.get(id);
        if (obj) {
            this.markDirty(obj.getBounds());
            this.renderableObjects.delete(id);
            this.lastFrameObjects.delete(id);
        }
    }

    /**
     * Mark a rectangle as dirty (needs redrawing)
     */
    markDirty(rect: DirtyRectangle): void {
        // Expand rectangle slightly to avoid edge artifacts
        const expandedRect: DirtyRectangle = {
            x: Math.max(0, rect.x - 2),
            y: Math.max(0, rect.y - 2),
            width: Math.min(this.canvas.width - rect.x + 2, rect.width + 4),
            height: Math.min(this.canvas.height - rect.y + 2, rect.height + 4)
        };

        this.dirtyRectangles.add(expandedRect);
    }

    /**
     * Request a full screen redraw
     */
    requestFullRedraw(): void {
        this.fullRedrawRequested = true;
        this.dirtyRectangles.clear();
        this.markDirty({
            x: 0,
            y: 0,
            width: this.canvas.width,
            height: this.canvas.height
        });
    }

    /**
     * Render only dirty rectangles
     */
    render(): void {
        // Check for changed objects and mark their areas dirty
        this.updateDirtyRectangles();

        if (this.dirtyRectangles.size === 0 && !this.fullRedrawRequested) {
            return; // Nothing to redraw
        }

        // Merge overlapping dirty rectangles for efficiency
        const mergedRectangles = this.mergeDirtyRectangles();

        // Clear and redraw each dirty rectangle
        for (const rect of mergedRectangles) {
            this.renderDirtyRectangle(rect);
        }

        // Clear dirty rectangles for next frame
        this.dirtyRectangles.clear();
        this.fullRedrawRequested = false;

        // Update last frame object positions
        this.updateLastFrameObjects();
    }

    /**
     * Update dirty rectangles based on object changes
     */
    private updateDirtyRectangles(): void {
        for (const [id, obj] of this.renderableObjects) {
            const currentBounds = obj.getBounds();
            const lastBounds = this.lastFrameObjects.get(id);

            // Mark dirty if object changed or moved
            if (obj.hasChanged() || !lastBounds || !this.rectanglesEqual(currentBounds, lastBounds)) {
                // Mark both old and new positions as dirty
                if (lastBounds) {
                    this.markDirty(lastBounds);
                }
                this.markDirty(currentBounds);
            }
        }
    }

    /**
     * Render a specific dirty rectangle
     */
    private renderDirtyRectangle(rect: DirtyRectangle): void {
        // Save context state
        this.context.save();

        // Clip to dirty rectangle
        this.context.beginPath();
        this.context.rect(rect.x, rect.y, rect.width, rect.height);
        this.context.clip();

        // Clear the dirty area
        this.context.clearRect(rect.x, rect.y, rect.width, rect.height);

        // Render background/static elements in this area
        this.renderBackground(rect);

        // Render all objects that intersect with this dirty rectangle
        for (const obj of this.renderableObjects.values()) {
            if (this.rectanglesIntersect(rect, obj.getBounds())) {
                obj.render(this.renderer);
                obj.markClean();
            }
        }

        // Restore context state
        this.context.restore();
    }

    /**
     * Render background elements in the dirty rectangle
     */
    private renderBackground(rect: DirtyRectangle): void {
        // Fill with background color
        this.context.fillStyle = '#2d5016'; // Dark green background
        this.context.fillRect(rect.x, rect.y, rect.width, rect.height);

        // Render grid or tile background if needed
        this.renderGridInRect(rect);
    }

    /**
     * Render grid lines in the specified rectangle
     */
    private renderGridInRect(rect: DirtyRectangle): void {
        const gridSize = 32; // Tile size
        this.context.strokeStyle = '#3d6026';
        this.context.lineWidth = 1;
        this.context.globalAlpha = 0.3;

        // Vertical lines
        const startX = Math.floor(rect.x / gridSize) * gridSize;
        const endX = rect.x + rect.width;
        for (let x = startX; x <= endX; x += gridSize) {
            this.context.beginPath();
            this.context.moveTo(x, rect.y);
            this.context.lineTo(x, rect.y + rect.height);
            this.context.stroke();
        }

        // Horizontal lines
        const startY = Math.floor(rect.y / gridSize) * gridSize;
        const endY = rect.y + rect.height;
        for (let y = startY; y <= endY; y += gridSize) {
            this.context.beginPath();
            this.context.moveTo(rect.x, y);
            this.context.lineTo(rect.x + rect.width, y);
            this.context.stroke();
        }

        this.context.globalAlpha = 1;
    }

    /**
     * Merge overlapping dirty rectangles for efficiency
     */
    private mergeDirtyRectangles(): DirtyRectangle[] {
        const rectangles = Array.from(this.dirtyRectangles);
        const merged: DirtyRectangle[] = [];

        for (const rect of rectangles) {
            let wasMerged = false;

            for (let i = 0; i < merged.length; i++) {
                if (this.rectanglesOverlap(rect, merged[i])) {
                    merged[i] = this.mergeRectangles(rect, merged[i]);
                    wasMerged = true;
                    break;
                }
            }

            if (!wasMerged) {
                merged.push(rect);
            }
        }

        return merged;
    }

    /**
     * Check if two rectangles overlap
     */
    private rectanglesOverlap(a: DirtyRectangle, b: DirtyRectangle): boolean {
        return !(a.x + a.width < b.x || 
                b.x + b.width < a.x || 
                a.y + a.height < b.y || 
                b.y + b.height < a.y);
    }

    /**
     * Check if two rectangles intersect
     */
    private rectanglesIntersect(a: DirtyRectangle, b: DirtyRectangle): boolean {
        return !(a.x >= b.x + b.width || 
                b.x >= a.x + a.width || 
                a.y >= b.y + b.height || 
                b.y >= a.y + a.height);
    }

    /**
     * Check if two rectangles are equal
     */
    private rectanglesEqual(a: DirtyRectangle, b: DirtyRectangle): boolean {
        return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
    }

    /**
     * Merge two rectangles into one that contains both
     */
    private mergeRectangles(a: DirtyRectangle, b: DirtyRectangle): DirtyRectangle {
        const x = Math.min(a.x, b.x);
        const y = Math.min(a.y, b.y);
        const width = Math.max(a.x + a.width, b.x + b.width) - x;
        const height = Math.max(a.y + a.height, b.y + b.height) - y;

        return { x, y, width, height };
    }

    /**
     * Update last frame object positions
     */
    private updateLastFrameObjects(): void {
        for (const [id, obj] of this.renderableObjects) {
            this.lastFrameObjects.set(id, obj.getBounds());
        }
    }

    /**
     * Get rendering statistics
     */
    getStats(): { dirtyRectangles: number; renderableObjects: number; fullRedraw: boolean } {
        return {
            dirtyRectangles: this.dirtyRectangles.size,
            renderableObjects: this.renderableObjects.size,
            fullRedraw: this.fullRedrawRequested
        };
    }

    /**
     * Resize canvas and request full redraw
     */
    resize(width: number, height: number): void {
        this.canvas.width = width;
        this.canvas.height = height;
        this.requestFullRedraw();
    }
}