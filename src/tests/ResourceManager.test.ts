import { describe, it, expect, beforeEach } from 'vitest';
import { ResourceManager, Resources, ResourceCost, ResourceReward } from '../resources/Resources';

describe('ResourceManager', () => {
  let resourceManager: ResourceManager;
  const defaultResources: Resources = { gold: 100, wood: 50, stone: 25 };

  beforeEach(() => {
    resourceManager = new ResourceManager(defaultResources);
  });

  describe('initialization', () => {
    it('should initialize with default resources', () => {
      const manager = new ResourceManager();
      const resources = manager.getResources();
      
      expect(resources.gold).toBe(100);
      expect(resources.wood).toBe(50);
      expect(resources.stone).toBe(25);
    });

    it('should initialize with custom resources', () => {
      const customResources: Resources = { gold: 200, wood: 100, stone: 75 };
      const manager = new ResourceManager(customResources);
      const resources = manager.getResources();
      
      expect(resources).toEqual(customResources);
    });
  });

  describe('getResources', () => {
    it('should return a copy of current resources', () => {
      const resources = resourceManager.getResources();
      
      expect(resources).toEqual(defaultResources);
      
      // Modifying returned object should not affect internal state
      resources.gold = 999;
      expect(resourceManager.getResource('gold')).toBe(100);
    });
  });

  describe('getResource', () => {
    it('should return specific resource amounts', () => {
      expect(resourceManager.getResource('gold')).toBe(100);
      expect(resourceManager.getResource('wood')).toBe(50);
      expect(resourceManager.getResource('stone')).toBe(25);
    });
  });

  describe('addResources', () => {
    it('should add gold resources', () => {
      const reward: ResourceReward = { gold: 50 };
      resourceManager.addResources(reward);
      
      expect(resourceManager.getResource('gold')).toBe(150);
      expect(resourceManager.getResource('wood')).toBe(50);
      expect(resourceManager.getResource('stone')).toBe(25);
    });

    it('should add multiple resource types', () => {
      const reward: ResourceReward = { gold: 30, wood: 20, stone: 10 };
      resourceManager.addResources(reward);
      
      expect(resourceManager.getResource('gold')).toBe(130);
      expect(resourceManager.getResource('wood')).toBe(70);
      expect(resourceManager.getResource('stone')).toBe(35);
    });

    it('should handle partial resource rewards', () => {
      const reward: ResourceReward = { wood: 25 };
      resourceManager.addResources(reward);
      
      expect(resourceManager.getResource('gold')).toBe(100);
      expect(resourceManager.getResource('wood')).toBe(75);
      expect(resourceManager.getResource('stone')).toBe(25);
    });

    it('should handle empty reward', () => {
      const reward: ResourceReward = {};
      resourceManager.addResources(reward);
      
      expect(resourceManager.getResources()).toEqual(defaultResources);
    });
  });

  describe('subtractResources', () => {
    it('should subtract resources when sufficient funds available', () => {
      const cost: ResourceCost = { gold: 50, wood: 25, stone: 10 };
      const result = resourceManager.subtractResources(cost);
      
      expect(result).toBe(true);
      expect(resourceManager.getResource('gold')).toBe(50);
      expect(resourceManager.getResource('wood')).toBe(25);
      expect(resourceManager.getResource('stone')).toBe(15);
    });

    it('should not subtract resources when insufficient funds', () => {
      const cost: ResourceCost = { gold: 150 }; // More than available
      const result = resourceManager.subtractResources(cost);
      
      expect(result).toBe(false);
      expect(resourceManager.getResources()).toEqual(defaultResources);
    });

    it('should handle partial resource costs', () => {
      const cost: ResourceCost = { gold: 25 };
      const result = resourceManager.subtractResources(cost);
      
      expect(result).toBe(true);
      expect(resourceManager.getResource('gold')).toBe(75);
      expect(resourceManager.getResource('wood')).toBe(50);
      expect(resourceManager.getResource('stone')).toBe(25);
    });

    it('should fail if any resource is insufficient', () => {
      const cost: ResourceCost = { gold: 50, wood: 25, stone: 30 }; // Stone insufficient
      const result = resourceManager.subtractResources(cost);
      
      expect(result).toBe(false);
      expect(resourceManager.getResources()).toEqual(defaultResources);
    });

    it('should handle empty cost', () => {
      const cost: ResourceCost = {};
      const result = resourceManager.subtractResources(cost);
      
      expect(result).toBe(true);
      expect(resourceManager.getResources()).toEqual(defaultResources);
    });
  });

  describe('canAfford', () => {
    it('should return true when resources are sufficient', () => {
      const cost: ResourceCost = { gold: 50, wood: 25, stone: 10 };
      
      expect(resourceManager.canAfford(cost)).toBe(true);
    });

    it('should return false when resources are insufficient', () => {
      const cost: ResourceCost = { gold: 150 };
      
      expect(resourceManager.canAfford(cost)).toBe(false);
    });

    it('should return true for empty cost', () => {
      const cost: ResourceCost = {};
      
      expect(resourceManager.canAfford(cost)).toBe(true);
    });
  });

  describe('validateResourceCost', () => {
    it('should return valid result when resources are sufficient', () => {
      const cost: ResourceCost = { gold: 50, wood: 25, stone: 10 };
      const result = resourceManager.validateResourceCost(cost);
      
      expect(result.valid).toBe(true);
      expect(result.missingResources).toBeUndefined();
    });

    it('should return invalid result with missing resources', () => {
      const cost: ResourceCost = { gold: 150, wood: 75, stone: 10 };
      const result = resourceManager.validateResourceCost(cost);
      
      expect(result.valid).toBe(false);
      expect(result.missingResources).toEqual({
        gold: 50, // 150 - 100
        wood: 25  // 75 - 50
      });
    });

    it('should handle single resource shortage', () => {
      const cost: ResourceCost = { stone: 30 };
      const result = resourceManager.validateResourceCost(cost);
      
      expect(result.valid).toBe(false);
      expect(result.missingResources).toEqual({
        stone: 5 // 30 - 25
      });
    });

    it('should return valid for empty cost', () => {
      const cost: ResourceCost = {};
      const result = resourceManager.validateResourceCost(cost);
      
      expect(result.valid).toBe(true);
      expect(result.missingResources).toBeUndefined();
    });
  });

  describe('setResources', () => {
    it('should set resources to specific values', () => {
      const newResources: Resources = { gold: 500, wood: 200, stone: 100 };
      resourceManager.setResources(newResources);
      
      expect(resourceManager.getResources()).toEqual(newResources);
    });

    it('should not affect original object when setting resources', () => {
      const newResources: Resources = { gold: 500, wood: 200, stone: 100 };
      resourceManager.setResources(newResources);
      
      // Modify original object
      newResources.gold = 999;
      
      expect(resourceManager.getResource('gold')).toBe(500);
    });
  });

  describe('reset', () => {
    it('should reset to default values', () => {
      // Modify resources first
      resourceManager.addResources({ gold: 100, wood: 100, stone: 100 });
      
      resourceManager.reset();
      
      expect(resourceManager.getResources()).toEqual({ gold: 100, wood: 50, stone: 25 });
    });

    it('should reset to custom values', () => {
      const customReset: Resources = { gold: 300, wood: 150, stone: 75 };
      
      resourceManager.reset(customReset);
      
      expect(resourceManager.getResources()).toEqual(customReset);
    });
  });

  describe('integration scenarios', () => {
    it('should handle complex resource transactions', () => {
      // Add some resources
      resourceManager.addResources({ gold: 50, wood: 25 });
      expect(resourceManager.getResource('gold')).toBe(150);
      expect(resourceManager.getResource('wood')).toBe(75);
      
      // Try to spend resources
      const cost: ResourceCost = { gold: 100, wood: 50, stone: 20 };
      expect(resourceManager.canAfford(cost)).toBe(true);
      
      const success = resourceManager.subtractResources(cost);
      expect(success).toBe(true);
      expect(resourceManager.getResource('gold')).toBe(50);
      expect(resourceManager.getResource('wood')).toBe(25);
      expect(resourceManager.getResource('stone')).toBe(5);
    });

    it('should maintain resource integrity during failed transactions', () => {
      const originalResources = resourceManager.getResources();
      
      // Try to spend more than available
      const cost: ResourceCost = { gold: 200, wood: 100, stone: 50 };
      const success = resourceManager.subtractResources(cost);
      
      expect(success).toBe(false);
      expect(resourceManager.getResources()).toEqual(originalResources);
    });

    it('should handle zero and negative values correctly', () => {
      // Set resources to zero
      resourceManager.setResources({ gold: 0, wood: 0, stone: 0 });
      
      // Should not be able to afford anything
      expect(resourceManager.canAfford({ gold: 1 })).toBe(false);
      
      // Adding resources should work
      resourceManager.addResources({ gold: 10 });
      expect(resourceManager.getResource('gold')).toBe(10);
    });
  });
});