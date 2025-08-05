/**
 * Configuration manager for game settings and preferences
 * Handles saving/loading of user preferences and game configuration
 */

import { DifficultyLevel, GameConfig } from './GameController';

export interface UserPreferences {
  audioEnabled: boolean;
  masterVolume: number;
  soundEffectsVolume: number;
  musicVolume: number;
  defaultDifficulty: DifficultyLevel;
  enablePerformanceMonitoring: boolean;
  showFPS: boolean;
  autoSave: boolean;
  autoSaveInterval: number; // in minutes
  keyBindings: KeyBindings;
  graphics: GraphicsSettings;
}

export interface KeyBindings {
  pause: string;
  quickSave: string;
  quickLoad: string;
  toggleUI: string;
  speedUp: string;
  slowDown: string;
  sellTower: string;
  upgradeTower: string;
}

export interface GraphicsSettings {
  enableParticles: boolean;
  particleDensity: number; // 0.1 to 1.0
  enableShadows: boolean;
  enableAnimations: boolean;
  renderQuality: 'low' | 'medium' | 'high';
  maxFPS: number;
}

export class ConfigurationManager {
  private static readonly STORAGE_KEY = 'medievalTD_config';
  private static readonly DEFAULT_PREFERENCES: UserPreferences = {
    audioEnabled: true,
    masterVolume: 0.7,
    soundEffectsVolume: 0.8,
    musicVolume: 0.6,
    defaultDifficulty: DifficultyLevel.NORMAL,
    enablePerformanceMonitoring: true,
    showFPS: false,
    autoSave: true,
    autoSaveInterval: 5,
    keyBindings: {
      pause: 'KeyP',
      quickSave: 'F5',
      quickLoad: 'F9',
      toggleUI: 'KeyH',
      speedUp: 'Equal',
      slowDown: 'Minus',
      sellTower: 'KeyX',
      upgradeTower: 'KeyU'
    },
    graphics: {
      enableParticles: true,
      particleDensity: 0.8,
      enableShadows: true,
      enableAnimations: true,
      renderQuality: 'high',
      maxFPS: 60
    }
  };

  private preferences: UserPreferences;
  private changeCallbacks: Array<(preferences: UserPreferences) => void> = [];

  constructor() {
    this.preferences = this.loadPreferences();
  }

  /**
   * Get current user preferences
   */
  public getPreferences(): UserPreferences {
    return { ...this.preferences };
  }

  /**
   * Update user preferences
   */
  public updatePreferences(updates: Partial<UserPreferences>): void {
    this.preferences = { ...this.preferences, ...updates };
    this.savePreferences();
    this.notifyChanges();
  }

  /**
   * Update specific preference category
   */
  public updateKeyBindings(keyBindings: Partial<KeyBindings>): void {
    this.preferences.keyBindings = { ...this.preferences.keyBindings, ...keyBindings };
    this.savePreferences();
    this.notifyChanges();
  }

  public updateGraphicsSettings(graphics: Partial<GraphicsSettings>): void {
    this.preferences.graphics = { ...this.preferences.graphics, ...graphics };
    this.savePreferences();
    this.notifyChanges();
  }

  /**
   * Reset preferences to defaults
   */
  public resetToDefaults(): void {
    this.preferences = { ...ConfigurationManager.DEFAULT_PREFERENCES };
    this.savePreferences();
    this.notifyChanges();
  }

  /**
   * Convert preferences to GameConfig
   */
  public toGameConfig(): GameConfig {
    return {
      difficulty: this.preferences.defaultDifficulty,
      audioEnabled: this.preferences.audioEnabled,
      masterVolume: this.preferences.masterVolume,
      targetFPS: this.preferences.graphics.maxFPS,
      enablePerformanceMonitoring: this.preferences.enablePerformanceMonitoring
    };
  }

  /**
   * Register callback for preference changes
   */
  public onPreferencesChanged(callback: (preferences: UserPreferences) => void): void {
    this.changeCallbacks.push(callback);
  }

  /**
   * Export preferences to JSON string
   */
  public exportPreferences(): string {
    return JSON.stringify(this.preferences, null, 2);
  }

  /**
   * Import preferences from JSON string
   */
  public importPreferences(jsonString: string): boolean {
    try {
      const imported = JSON.parse(jsonString);
      
      // Validate imported preferences
      if (this.validatePreferences(imported)) {
        this.preferences = { ...ConfigurationManager.DEFAULT_PREFERENCES, ...imported };
        this.savePreferences();
        this.notifyChanges();
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Failed to import preferences:', error);
      return false;
    }
  }

  /**
   * Get difficulty-specific settings
   */
  public getDifficultySettings(difficulty: DifficultyLevel) {
    const baseSettings = {
      playerHealth: 20,
      startingGold: 150,
      startingWood: 75,
      startingStone: 25,
      enemyHealthMultiplier: 1.0,
      enemySpeedMultiplier: 1.0,
      waveSpawnRateMultiplier: 1.0,
      resourceRewardMultiplier: 1.0
    };

    switch (difficulty) {
      case DifficultyLevel.EASY:
        return {
          ...baseSettings,
          playerHealth: 25,
          startingGold: 200,
          startingWood: 100,
          startingStone: 50,
          enemyHealthMultiplier: 0.8,
          enemySpeedMultiplier: 0.9,
          waveSpawnRateMultiplier: 0.8,
          resourceRewardMultiplier: 1.2
        };

      case DifficultyLevel.HARD:
        return {
          ...baseSettings,
          playerHealth: 15,
          startingGold: 100,
          startingWood: 50,
          startingStone: 15,
          enemyHealthMultiplier: 1.3,
          enemySpeedMultiplier: 1.2,
          waveSpawnRateMultiplier: 1.3,
          resourceRewardMultiplier: 0.8
        };

      case DifficultyLevel.NIGHTMARE:
        return {
          ...baseSettings,
          playerHealth: 10,
          startingGold: 75,
          startingWood: 25,
          startingStone: 10,
          enemyHealthMultiplier: 1.6,
          enemySpeedMultiplier: 1.4,
          waveSpawnRateMultiplier: 1.5,
          resourceRewardMultiplier: 0.6
        };

      default:
        return baseSettings;
    }
  }

  /**
   * Check if key binding conflicts exist
   */
  public hasKeyBindingConflicts(): string[] {
    const conflicts: string[] = [];
    const bindings = this.preferences.keyBindings;
    const keys = Object.values(bindings);
    const duplicates = keys.filter((key, index) => keys.indexOf(key) !== index);
    
    if (duplicates.length > 0) {
      conflicts.push(...duplicates);
    }
    
    return conflicts;
  }

  /**
   * Get recommended settings for performance
   */
  public getPerformanceRecommendations(): Partial<GraphicsSettings> {
    // Simple performance detection based on user agent
    const isLowEnd = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    if (isLowEnd) {
      return {
        enableParticles: false,
        particleDensity: 0.3,
        enableShadows: false,
        renderQuality: 'low',
        maxFPS: 30
      };
    }
    
    return {
      enableParticles: true,
      particleDensity: 0.8,
      enableShadows: true,
      renderQuality: 'high',
      maxFPS: 60
    };
  }

  private loadPreferences(): UserPreferences {
    try {
      const stored = localStorage.getItem(ConfigurationManager.STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (this.validatePreferences(parsed)) {
          return { ...ConfigurationManager.DEFAULT_PREFERENCES, ...parsed };
        }
      }
    } catch (error) {
      console.warn('Failed to load preferences, using defaults:', error);
    }
    
    return { ...ConfigurationManager.DEFAULT_PREFERENCES };
  }

  private savePreferences(): void {
    try {
      localStorage.setItem(ConfigurationManager.STORAGE_KEY, JSON.stringify(this.preferences));
    } catch (error) {
      console.error('Failed to save preferences:', error);
    }
  }

  private validatePreferences(preferences: any): boolean {
    if (!preferences || typeof preferences !== 'object') {
      return false;
    }

    // Basic validation - check if required properties exist and have correct types
    const requiredProps = ['audioEnabled', 'masterVolume', 'defaultDifficulty'];
    
    for (const prop of requiredProps) {
      if (!(prop in preferences)) {
        return false;
      }
    }

    // Validate difficulty level
    if (!Object.values(DifficultyLevel).includes(preferences.defaultDifficulty)) {
      return false;
    }

    // Validate volume ranges
    if (preferences.masterVolume < 0 || preferences.masterVolume > 1) {
      return false;
    }

    return true;
  }

  private notifyChanges(): void {
    this.changeCallbacks.forEach(callback => {
      try {
        callback(this.preferences);
      } catch (error) {
        console.error('Error in preference change callback:', error);
      }
    });
  }
}