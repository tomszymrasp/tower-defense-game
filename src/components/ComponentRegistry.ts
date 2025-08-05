import { Component, ComponentType } from './Component';

/**
 * Component factory function type
 */
export type ComponentFactory<T extends Component = Component> = (...args: any[]) => T;

/**
 * ComponentRegistry manages component types and their factories
 * Provides a centralized way to register and create components
 */
export class ComponentRegistry {
  private static instance: ComponentRegistry;
  private factories: Map<ComponentType, ComponentFactory> = new Map();
  private componentCounts: Map<ComponentType, number> = new Map();

  private constructor() {}

  /**
   * Get the singleton instance of ComponentRegistry
   */
  static getInstance(): ComponentRegistry {
    if (!ComponentRegistry.instance) {
      ComponentRegistry.instance = new ComponentRegistry();
    }
    return ComponentRegistry.instance;
  }

  /**
   * Register a component factory
   */
  registerComponent<T extends Component>(
    type: ComponentType, 
    factory: ComponentFactory<T>
  ): void {
    if (this.factories.has(type)) {
      throw new Error(`Component type '${type}' is already registered`);
    }
    
    this.factories.set(type, factory);
    this.componentCounts.set(type, 0);
  }

  /**
   * Create a component instance
   */
  createComponent<T extends Component>(type: ComponentType, ...args: any[]): T {
    const factory = this.factories.get(type);
    if (!factory) {
      throw new Error(`Component type '${type}' is not registered`);
    }

    const component = factory(...args) as T;
    
    // Increment component count
    const currentCount = this.componentCounts.get(type) || 0;
    this.componentCounts.set(type, currentCount + 1);
    
    return component;
  }

  /**
   * Check if a component type is registered
   */
  isRegistered(type: ComponentType): boolean {
    return this.factories.has(type);
  }

  /**
   * Get all registered component types
   */
  getRegisteredTypes(): ComponentType[] {
    return Array.from(this.factories.keys());
  }

  /**
   * Get component creation count for a type
   */
  getComponentCount(type: ComponentType): number {
    return this.componentCounts.get(type) || 0;
  }

  /**
   * Get total component creation count
   */
  getTotalComponentCount(): number {
    return Array.from(this.componentCounts.values()).reduce((sum, count) => sum + count, 0);
  }

  /**
   * Clear all registered components (mainly for testing)
   */
  clear(): void {
    this.factories.clear();
    this.componentCounts.clear();
  }

  /**
   * Unregister a component type
   */
  unregisterComponent(type: ComponentType): boolean {
    const hadFactory = this.factories.delete(type);
    this.componentCounts.delete(type);
    return hadFactory;
  }
}