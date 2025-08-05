/**
 * Unit tests for PlayerHealthSystem
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PlayerHealthSystem } from '../systems/PlayerHealthSystem';

describe('PlayerHealthSystem', () => {
  let healthSystem: PlayerHealthSystem;
  let mockEvents: {
    onHealthChanged: ReturnType<typeof vi.fn>;
    onGameOver: ReturnType<typeof vi.fn>;
    onHealthCritical: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    healthSystem = new PlayerHealthSystem({ maxHealth: 20, healthPerEscapedEnemy: 1 });
    
    mockEvents = {
      onHealthChanged: vi.fn(),
      onGameOver: vi.fn(),
      onHealthCritical: vi.fn()
    };

    healthSystem.on('onHealthChanged', mockEvents.onHealthChanged);
    healthSystem.on('onGameOver', mockEvents.onGameOver);
    healthSystem.on('onHealthCritical', mockEvents.onHealthCritical);
  });

  describe('initialization', () => {
    it('should initialize with default values', () => {
      const defaultSystem = new PlayerHealthSystem();
      expect(defaultSystem.getCurrentHealth()).toBe(20);
      expect(defaultSystem.getMaxHealth()).toBe(20);
      expect(defaultSystem.getHealthPercentage()).toBe(1.0);
      expect(defaultSystem.isGameOverState()).toBe(false);
    });

    it('should initialize with custom values', () => {
      const customSystem = new PlayerHealthSystem({ maxHealth: 50, healthPerEscapedEnemy: 2 });
      expect(customSystem.getCurrentHealth()).toBe(50);
      expect(customSystem.getMaxHealth()).toBe(50);
    });
  });

  describe('enemy escape handling', () => {
    it('should reduce health when enemy escapes', () => {
      const initialHealth = healthSystem.getCurrentHealth();
      
      healthSystem.onEnemyEscaped();
      
      expect(healthSystem.getCurrentHealth()).toBe(initialHealth - 1);
      expect(mockEvents.onHealthChanged).toHaveBeenCalledWith(19, 20);
    });

    it('should not reduce health below zero', () => {
      // Reduce health to 1
      for (let i = 0; i < 19; i++) {
        healthSystem.onEnemyEscaped();
      }
      
      expect(healthSystem.getCurrentHealth()).toBe(1);
      
      // One more escape should trigger game over
      healthSystem.onEnemyEscaped();
      
      expect(healthSystem.getCurrentHealth()).toBe(0);
      expect(healthSystem.isGameOverState()).toBe(true);
      expect(mockEvents.onGameOver).toHaveBeenCalled();
    });

    it('should trigger critical health warning', () => {
      // Reduce health to 25% (5 out of 20)
      for (let i = 0; i < 15; i++) {
        healthSystem.onEnemyEscaped();
      }
      
      expect(mockEvents.onHealthCritical).toHaveBeenCalledWith(0.25);
    });

    it('should not process escapes after game over', () => {
      // Trigger game over
      for (let i = 0; i < 20; i++) {
        healthSystem.onEnemyEscaped();
      }
      
      expect(healthSystem.isGameOverState()).toBe(true);
      const healthAfterGameOver = healthSystem.getCurrentHealth();
      
      // Try to process another escape
      healthSystem.onEnemyEscaped();
      
      expect(healthSystem.getCurrentHealth()).toBe(healthAfterGameOver);
    });
  });

  describe('healing', () => {
    it('should heal player health', () => {
      healthSystem.onEnemyEscaped(); // Reduce to 19
      
      healthSystem.heal(5);
      
      expect(healthSystem.getCurrentHealth()).toBe(20); // Capped at max
      expect(mockEvents.onHealthChanged).toHaveBeenCalledWith(20, 20);
    });

    it('should not heal above maximum health', () => {
      healthSystem.heal(10);
      
      expect(healthSystem.getCurrentHealth()).toBe(20);
    });

    it('should not heal after game over', () => {
      // Trigger game over
      for (let i = 0; i < 20; i++) {
        healthSystem.onEnemyEscaped();
      }
      
      healthSystem.heal(10);
      
      expect(healthSystem.getCurrentHealth()).toBe(0);
    });
  });

  describe('health percentage calculation', () => {
    it('should calculate correct health percentage', () => {
      expect(healthSystem.getHealthPercentage()).toBe(1.0);
      
      healthSystem.onEnemyEscaped(); // 19/20
      expect(healthSystem.getHealthPercentage()).toBe(0.95);
      
      for (let i = 0; i < 9; i++) {
        healthSystem.onEnemyEscaped(); // 10/20
      }
      expect(healthSystem.getHealthPercentage()).toBe(0.5);
    });
  });

  describe('health status', () => {
    it('should return correct health status', () => {
      const status = healthSystem.getHealthStatus();
      
      expect(status.current).toBe(20);
      expect(status.max).toBe(20);
      expect(status.percentage).toBe(1.0);
      expect(status.isGameOver).toBe(false);
      expect(status.isCritical).toBe(false);
    });

    it('should indicate critical health status', () => {
      // Reduce to critical health (5/20 = 25%)
      for (let i = 0; i < 15; i++) {
        healthSystem.onEnemyEscaped();
      }
      
      const status = healthSystem.getHealthStatus();
      expect(status.isCritical).toBe(true);
      expect(status.percentage).toBe(0.25);
    });

    it('should indicate game over status', () => {
      // Trigger game over
      for (let i = 0; i < 20; i++) {
        healthSystem.onEnemyEscaped();
      }
      
      const status = healthSystem.getHealthStatus();
      expect(status.isGameOver).toBe(true);
      expect(status.current).toBe(0);
    });
  });

  describe('reset functionality', () => {
    it('should reset to initial state', () => {
      // Damage health and trigger some events
      for (let i = 0; i < 10; i++) {
        healthSystem.onEnemyEscaped();
      }
      
      healthSystem.reset({ maxHealth: 30, healthPerEscapedEnemy: 2 });
      
      expect(healthSystem.getCurrentHealth()).toBe(30);
      expect(healthSystem.getMaxHealth()).toBe(30);
      expect(healthSystem.isGameOverState()).toBe(false);
      expect(mockEvents.onHealthChanged).toHaveBeenCalledWith(30, 30);
    });

    it('should reset with default values if no config provided', () => {
      healthSystem.onEnemyEscaped();
      
      healthSystem.reset();
      
      expect(healthSystem.getCurrentHealth()).toBe(20);
      expect(healthSystem.getMaxHealth()).toBe(20);
      expect(healthSystem.isGameOverState()).toBe(false);
    });
  });

  describe('set health functionality', () => {
    it('should set health to specific value', () => {
      healthSystem.setHealth(15);
      
      expect(healthSystem.getCurrentHealth()).toBe(15);
      expect(mockEvents.onHealthChanged).toHaveBeenCalledWith(15, 20);
    });

    it('should trigger game over when setting health to zero', () => {
      healthSystem.setHealth(0);
      
      expect(healthSystem.getCurrentHealth()).toBe(0);
      expect(healthSystem.isGameOverState()).toBe(true);
      expect(mockEvents.onGameOver).toHaveBeenCalled();
    });

    it('should not exceed maximum health when setting', () => {
      healthSystem.setHealth(25);
      
      expect(healthSystem.getCurrentHealth()).toBe(20);
    });

    it('should not go below zero when setting', () => {
      healthSystem.setHealth(-5);
      
      expect(healthSystem.getCurrentHealth()).toBe(0);
      expect(healthSystem.isGameOverState()).toBe(true);
    });
  });
});