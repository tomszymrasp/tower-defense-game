/**
 * Tests for configuration management and user preferences
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ConfigurationManager, UserPreferences } from '../game/ConfigurationManager';
import { DifficultyLevel } from '../game/GameController';

// Mock localStorage
const mockLocalStorage = {
  store: new Map<string, string>(),
  getItem: vi.fn((key: string) => mockLocalStorage.store.get(key) || null),
  setItem: vi.fn((key: string, value: string) => mockLocalStorage.store.set(key, value)),
  removeItem: vi.fn((key: string) => mockLocalStorage.store.delete(key)),
  clear: vi.fn(() => mockLocalStorage.store.clear()),
  get length() { return mockLocalStorage.store.size; },
  key: vi.fn((index: number) => Array.from(mockLocalStorage.store.keys())[index] || null)
};

describe('ConfigurationManager', () => {
  let configManager: ConfigurationManager;

  beforeEach(() => {
    // Setup localStorage mock
    Object.defineProperty(global, 'localStorage', { value: mockLocalStorage });
    mockLocalStorage.clear();
    vi.clearAllMocks();
    
    configManager = new ConfigurationManager();
  });

  describe('Initialization', () => {
    it('should initialize with default preferences', () => {
      const preferences = configManager.getPreferences();
      
      expect(preferences.audioEnabled).toBe(true);
      expect(preferences.masterVolume).toBe(0.7);
      expect(preferences.defaultDifficulty).toBe(DifficultyLevel.NORMAL);
      expect(preferences.enablePerformanceMonitoring).toBe(true);
      expect(preferences.autoSave).toBe(true);
    });

    it('should load saved preferences from localStorage', () => {
      const savedPrefs: Partial<UserPreferences> = {
        audioEnabled: false,
        masterVolume: 0.5,
        defaultDifficulty: DifficultyLevel.HARD
      };
      
      mockLocalStorage.setItem('medievalTD_config', JSON.stringify(savedPrefs));
      
      const newConfigManager = new ConfigurationManager();
      const preferences = newConfigManager.getPreferences();
      
      expect(preferences.audioEnabled).toBe(false);
      expect(preferences.masterVolume).toBe(0.5);
      expect(preferences.defaultDifficulty).toBe(DifficultyLevel.HARD);
    });

    it('should handle corrupted localStorage data gracefully', () => {
      mockLocalStorage.setItem('medievalTD_config', 'invalid json');
      
      const newConfigManager = new ConfigurationManager();
      const preferences = newConfigManager.getPreferences();
      
      // Should fall back to defaults
      expect(preferences.audioEnabled).toBe(true);
      expect(preferences.masterVolume).toBe(0.7);
    });
  });

  describe('Preference Updates', () => {
    it('should update preferences correctly', () => {
      const updates: Partial<UserPreferences> = {
        audioEnabled: false,
        masterVolume: 0.3,
        defaultDifficulty: DifficultyLevel.EASY
      };
      
      configManager.updatePreferences(updates);
      
      const preferences = configManager.getPreferences();
      expect(preferences.audioEnabled).toBe(false);
      expect(preferences.masterVolume).toBe(0.3);
      expect(preferences.defaultDifficulty).toBe(DifficultyLevel.EASY);
    });

    it('should save preferences to localStorage when updated', () => {
      configManager.updatePreferences({ audioEnabled: false });
      
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'medievalTD_config',
        expect.stringContaining('"audioEnabled":false')
      );
    });

    it('should notify change callbacks when preferences are updated', () => {
      const callback = vi.fn();
      configManager.onPreferencesChanged(callback);
      
      configManager.updatePreferences({ audioEnabled: false });
      
      expect(callback).toHaveBeenCalledWith(
        expect.objectContaining({ audioEnabled: false })
      );
    });

    it('should update key bindings correctly', () => {
      configManager.updateKeyBindings({ pause: 'Space', quickSave: 'F1' });
      
      const preferences = configManager.getPreferences();
      expect(preferences.keyBindings.pause).toBe('Space');
      expect(preferences.keyBindings.quickSave).toBe('F1');
    });

    it('should update graphics settings correctly', () => {
      configManager.updateGraphicsSettings({ 
        enableParticles: false, 
        renderQuality: 'low' 
      });
      
      const preferences = configManager.getPreferences();
      expect(preferences.graphics.enableParticles).toBe(false);
      expect(preferences.graphics.renderQuality).toBe('low');
    });
  });

  describe('Configuration Conversion', () => {
    it('should convert preferences to GameConfig correctly', () => {
      configManager.updatePreferences({
        defaultDifficulty: DifficultyLevel.HARD,
        audioEnabled: false,
        masterVolume: 0.8,
        enablePerformanceMonitoring: false
      });
      
      configManager.updateGraphicsSettings({ maxFPS: 30 });
      
      const gameConfig = configManager.toGameConfig();
      
      expect(gameConfig.difficulty).toBe(DifficultyLevel.HARD);
      expect(gameConfig.audioEnabled).toBe(false);
      expect(gameConfig.masterVolume).toBe(0.8);
      expect(gameConfig.targetFPS).toBe(30);
      expect(gameConfig.enablePerformanceMonitoring).toBe(false);
    });
  });

  describe('Difficulty Settings', () => {
    it('should provide correct settings for easy difficulty', () => {
      const settings = configManager.getDifficultySettings(DifficultyLevel.EASY);
      
      expect(settings.playerHealth).toBe(25);
      expect(settings.startingGold).toBe(200);
      expect(settings.enemyHealthMultiplier).toBe(0.8);
      expect(settings.resourceRewardMultiplier).toBe(1.2);
    });

    it('should provide correct settings for normal difficulty', () => {
      const settings = configManager.getDifficultySettings(DifficultyLevel.NORMAL);
      
      expect(settings.playerHealth).toBe(20);
      expect(settings.startingGold).toBe(150);
      expect(settings.enemyHealthMultiplier).toBe(1.0);
      expect(settings.resourceRewardMultiplier).toBe(1.0);
    });

    it('should provide correct settings for hard difficulty', () => {
      const settings = configManager.getDifficultySettings(DifficultyLevel.HARD);
      
      expect(settings.playerHealth).toBe(15);
      expect(settings.startingGold).toBe(100);
      expect(settings.enemyHealthMultiplier).toBe(1.3);
      expect(settings.resourceRewardMultiplier).toBe(0.8);
    });

    it('should provide correct settings for nightmare difficulty', () => {
      const settings = configManager.getDifficultySettings(DifficultyLevel.NIGHTMARE);
      
      expect(settings.playerHealth).toBe(10);
      expect(settings.startingGold).toBe(75);
      expect(settings.enemyHealthMultiplier).toBe(1.6);
      expect(settings.resourceRewardMultiplier).toBe(0.6);
    });
  });

  describe('Key Binding Management', () => {
    it('should detect key binding conflicts', () => {
      configManager.updateKeyBindings({
        pause: 'KeyP',
        quickSave: 'KeyP' // Conflict!
      });
      
      const conflicts = configManager.hasKeyBindingConflicts();
      expect(conflicts).toContain('KeyP');
    });

    it('should return empty array when no conflicts exist', () => {
      configManager.updateKeyBindings({
        pause: 'KeyP',
        quickSave: 'F5',
        quickLoad: 'F9'
      });
      
      const conflicts = configManager.hasKeyBindingConflicts();
      expect(conflicts).toHaveLength(0);
    });
  });

  describe('Performance Recommendations', () => {
    it('should provide low-end recommendations for mobile devices', () => {
      // Mock mobile user agent
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)',
        configurable: true
      });
      
      const recommendations = configManager.getPerformanceRecommendations();
      
      expect(recommendations.enableParticles).toBe(false);
      expect(recommendations.renderQuality).toBe('low');
      expect(recommendations.maxFPS).toBe(30);
    });

    it('should provide high-end recommendations for desktop', () => {
      // Mock desktop user agent
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        configurable: true
      });
      
      const recommendations = configManager.getPerformanceRecommendations();
      
      expect(recommendations.enableParticles).toBe(true);
      expect(recommendations.renderQuality).toBe('high');
      expect(recommendations.maxFPS).toBe(60);
    });
  });

  describe('Import/Export', () => {
    it('should export preferences to JSON string', () => {
      configManager.updatePreferences({ audioEnabled: false });
      
      const exported = configManager.exportPreferences();
      const parsed = JSON.parse(exported);
      
      expect(parsed.audioEnabled).toBe(false);
    });

    it('should import preferences from JSON string', () => {
      const importData = {
        audioEnabled: false,
        masterVolume: 0.3,
        defaultDifficulty: DifficultyLevel.HARD
      };
      
      const success = configManager.importPreferences(JSON.stringify(importData));
      expect(success).toBe(true);
      
      const preferences = configManager.getPreferences();
      expect(preferences.audioEnabled).toBe(false);
      expect(preferences.masterVolume).toBe(0.3);
      expect(preferences.defaultDifficulty).toBe(DifficultyLevel.HARD);
    });

    it('should handle invalid import data gracefully', () => {
      const success = configManager.importPreferences('invalid json');
      expect(success).toBe(false);
    });

    it('should validate imported preferences', () => {
      const invalidData = {
        audioEnabled: 'not a boolean',
        masterVolume: 2.0, // Out of range
        defaultDifficulty: 'invalid_difficulty'
      };
      
      const success = configManager.importPreferences(JSON.stringify(invalidData));
      expect(success).toBe(false);
    });
  });

  describe('Reset Functionality', () => {
    it('should reset preferences to defaults', () => {
      // Change some preferences
      configManager.updatePreferences({
        audioEnabled: false,
        masterVolume: 0.1,
        defaultDifficulty: DifficultyLevel.NIGHTMARE
      });
      
      // Reset to defaults
      configManager.resetToDefaults();
      
      const preferences = configManager.getPreferences();
      expect(preferences.audioEnabled).toBe(true);
      expect(preferences.masterVolume).toBe(0.7);
      expect(preferences.defaultDifficulty).toBe(DifficultyLevel.NORMAL);
    });

    it('should save defaults to localStorage after reset', () => {
      configManager.resetToDefaults();
      
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'medievalTD_config',
        expect.stringContaining('"audioEnabled":true')
      );
    });

    it('should notify callbacks after reset', () => {
      const callback = vi.fn();
      configManager.onPreferencesChanged(callback);
      
      configManager.resetToDefaults();
      
      expect(callback).toHaveBeenCalled();
    });
  });
});