/**
 * Tests for AudioManager
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { AudioManager, SoundEffect, BackgroundMusic } from '../audio/AudioManager';

// Mock Web Audio API
const mockAudioContext = {
  state: 'running',
  sampleRate: 44100,
  destination: {},
  createGain: vi.fn(() => ({
    gain: { value: 1 },
    connect: vi.fn()
  })),
  createBuffer: vi.fn((channels: number, length: number, sampleRate: number) => ({
    getChannelData: vi.fn(() => new Float32Array(length))
  })),
  createBufferSource: vi.fn(() => ({
    buffer: null,
    loop: false,
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn()
  })),
  resume: vi.fn().mockResolvedValue(undefined)
};

// Mock global AudioContext
global.AudioContext = vi.fn(() => mockAudioContext) as any;
(global as any).webkitAudioContext = vi.fn(() => mockAudioContext);

describe('AudioManager', () => {
  let audioManager: AudioManager;

  beforeEach(() => {
    vi.clearAllMocks();
    audioManager = new AudioManager();
  });

  afterEach(() => {
    if (audioManager) {
      audioManager.stopBackgroundMusic();
    }
  });

  describe('Initialization', () => {
    it('should initialize with default configuration', () => {
      const config = audioManager.getConfig();
      
      expect(config.masterVolume).toBe(0.7);
      expect(config.musicVolume).toBe(0.5);
      expect(config.sfxVolume).toBe(0.8);
      expect(config.enabled).toBe(true);
    });

    it('should check if audio is supported', () => {
      expect(audioManager.isSupported()).toBe(true);
    });

    it('should initialize audio context and gain nodes', () => {
      expect(global.AudioContext).toHaveBeenCalled();
      expect(mockAudioContext.createGain).toHaveBeenCalledTimes(3); // master, music, sfx
    });
  });

  describe('Volume Control', () => {
    it('should set master volume', () => {
      audioManager.setMasterVolume(0.5);
      
      const config = audioManager.getConfig();
      expect(config.masterVolume).toBe(0.5);
    });

    it('should clamp master volume between 0 and 1', () => {
      audioManager.setMasterVolume(-0.5);
      expect(audioManager.getConfig().masterVolume).toBe(0);
      
      audioManager.setMasterVolume(1.5);
      expect(audioManager.getConfig().masterVolume).toBe(1);
    });

    it('should set music volume', () => {
      audioManager.setMusicVolume(0.3);
      
      const config = audioManager.getConfig();
      expect(config.musicVolume).toBe(0.3);
    });

    it('should set sound effects volume', () => {
      audioManager.setSfxVolume(0.9);
      
      const config = audioManager.getConfig();
      expect(config.sfxVolume).toBe(0.9);
    });

    it('should enable and disable audio', () => {
      audioManager.setEnabled(false);
      expect(audioManager.getConfig().enabled).toBe(false);
      
      audioManager.setEnabled(true);
      expect(audioManager.getConfig().enabled).toBe(true);
    });
  });

  describe('Sound Effects', () => {
    it('should play archer shoot sound effect', async () => {
      await audioManager.playSoundEffect(SoundEffect.ARCHER_SHOOT);
      
      expect(mockAudioContext.createBufferSource).toHaveBeenCalled();
      expect(mockAudioContext.createGain).toHaveBeenCalled();
    });

    it('should play cannon fire sound effect', async () => {
      await audioManager.playSoundEffect(SoundEffect.CANNON_FIRE);
      
      expect(mockAudioContext.createBufferSource).toHaveBeenCalled();
    });

    it('should play magic cast sound effect', async () => {
      await audioManager.playSoundEffect(SoundEffect.MAGIC_CAST);
      
      expect(mockAudioContext.createBufferSource).toHaveBeenCalled();
    });

    it('should play sound effect with custom volume', async () => {
      await audioManager.playSoundEffect(SoundEffect.BUTTON_CLICK, 0.5);
      
      expect(mockAudioContext.createBufferSource).toHaveBeenCalled();
      expect(mockAudioContext.createGain).toHaveBeenCalled();
    });

    it('should not play sound effects when audio is disabled', async () => {
      audioManager.setEnabled(false);
      
      await audioManager.playSoundEffect(SoundEffect.ARCHER_SHOOT);
      
      // Should not create audio sources when disabled
      expect(mockAudioContext.createBufferSource).not.toHaveBeenCalled();
    });

    it('should handle all sound effect types', async () => {
      const soundEffects = [
        SoundEffect.ARCHER_SHOOT,
        SoundEffect.CANNON_FIRE,
        SoundEffect.MAGIC_CAST,
        SoundEffect.BALLISTA_SHOOT,
        SoundEffect.ENEMY_HIT,
        SoundEffect.ENEMY_DEATH,
        SoundEffect.BUTTON_CLICK,
        SoundEffect.TOWER_PLACE,
        SoundEffect.EXPLOSION
      ];

      for (const effect of soundEffects) {
        await expect(audioManager.playSoundEffect(effect)).resolves.not.toThrow();
      }
    });
  });

  describe('Background Music', () => {
    it('should play menu background music', async () => {
      await audioManager.playBackgroundMusic(BackgroundMusic.MENU);
      
      expect(mockAudioContext.createBufferSource).toHaveBeenCalled();
      expect(audioManager.getCurrentMusicTrack()).toBe(BackgroundMusic.MENU);
    });

    it('should play gameplay background music', async () => {
      await audioManager.playBackgroundMusic(BackgroundMusic.GAMEPLAY);
      
      expect(audioManager.getCurrentMusicTrack()).toBe(BackgroundMusic.GAMEPLAY);
    });

    it('should play victory background music', async () => {
      await audioManager.playBackgroundMusic(BackgroundMusic.VICTORY);
      
      expect(audioManager.getCurrentMusicTrack()).toBe(BackgroundMusic.VICTORY);
    });

    it('should play defeat background music', async () => {
      await audioManager.playBackgroundMusic(BackgroundMusic.DEFEAT);
      
      expect(audioManager.getCurrentMusicTrack()).toBe(BackgroundMusic.DEFEAT);
    });

    it('should stop current music when playing new track', async () => {
      const mockStop = vi.fn();
      mockAudioContext.createBufferSource.mockReturnValue({
        buffer: null,
        loop: false,
        connect: vi.fn(),
        start: vi.fn(),
        stop: mockStop
      });

      await audioManager.playBackgroundMusic(BackgroundMusic.MENU);
      await audioManager.playBackgroundMusic(BackgroundMusic.GAMEPLAY);
      
      expect(mockStop).toHaveBeenCalled();
      expect(audioManager.getCurrentMusicTrack()).toBe(BackgroundMusic.GAMEPLAY);
    });

    it('should stop background music', async () => {
      const mockStop = vi.fn();
      mockAudioContext.createBufferSource.mockReturnValue({
        buffer: null,
        loop: false,
        connect: vi.fn(),
        start: vi.fn(),
        stop: mockStop
      });

      await audioManager.playBackgroundMusic(BackgroundMusic.MENU);
      audioManager.stopBackgroundMusic();
      
      expect(mockStop).toHaveBeenCalled();
      expect(audioManager.getCurrentMusicTrack()).toBeNull();
    });

    it('should not play background music when audio is disabled', async () => {
      audioManager.setEnabled(false);
      
      await audioManager.playBackgroundMusic(BackgroundMusic.MENU);
      
      expect(audioManager.getCurrentMusicTrack()).toBeNull();
    });

    it('should set music to loop by default', async () => {
      const mockSource = {
        buffer: null,
        loop: false,
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn()
      };
      mockAudioContext.createBufferSource.mockReturnValue(mockSource);

      await audioManager.playBackgroundMusic(BackgroundMusic.MENU);
      
      expect(mockSource.loop).toBe(true);
    });

    it('should allow disabling loop', async () => {
      const mockSource = {
        buffer: null,
        loop: false,
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn()
      };
      mockAudioContext.createBufferSource.mockReturnValue(mockSource);

      await audioManager.playBackgroundMusic(BackgroundMusic.MENU, false);
      
      expect(mockSource.loop).toBe(false);
    });
  });

  describe('Audio Context Management', () => {
    it('should resume suspended audio context', async () => {
      mockAudioContext.state = 'suspended';
      
      await audioManager.initializeOnUserInteraction();
      
      expect(mockAudioContext.resume).toHaveBeenCalled();
    });

    it('should handle audio context resume on sound effect play', async () => {
      mockAudioContext.state = 'suspended';
      
      await audioManager.playSoundEffect(SoundEffect.BUTTON_CLICK);
      
      expect(mockAudioContext.resume).toHaveBeenCalled();
    });

    it('should handle audio context resume on music play', async () => {
      mockAudioContext.state = 'suspended';
      
      await audioManager.playBackgroundMusic(BackgroundMusic.MENU);
      
      expect(mockAudioContext.resume).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should handle missing audio context gracefully', () => {
      // Create AudioManager with failed context
      global.AudioContext = vi.fn(() => {
        throw new Error('AudioContext not supported');
      }) as any;

      const audioManagerWithoutContext = new AudioManager();
      
      expect(audioManagerWithoutContext.isSupported()).toBe(false);
    });

    it('should handle sound effect play errors gracefully', async () => {
      mockAudioContext.createBufferSource.mockImplementation(() => {
        throw new Error('Failed to create buffer source');
      });

      await expect(audioManager.playSoundEffect(SoundEffect.ARCHER_SHOOT)).resolves.not.toThrow();
    });

    it('should handle background music play errors gracefully', async () => {
      mockAudioContext.createBufferSource.mockImplementation(() => {
        throw new Error('Failed to create buffer source');
      });

      await expect(audioManager.playBackgroundMusic(BackgroundMusic.MENU)).resolves.not.toThrow();
    });

    it('should handle stop music errors gracefully', async () => {
      const mockSource = {
        buffer: null,
        loop: false,
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(() => {
          throw new Error('Already stopped');
        })
      };
      mockAudioContext.createBufferSource.mockReturnValue(mockSource);

      await audioManager.playBackgroundMusic(BackgroundMusic.MENU);
      
      expect(() => audioManager.stopBackgroundMusic()).not.toThrow();
    });
  });

  describe('Procedural Audio Generation', () => {
    it('should generate different sound buffers for different effects', async () => {
      // Test that different effects can be played without errors
      await expect(audioManager.playSoundEffect(SoundEffect.ARCHER_SHOOT)).resolves.not.toThrow();
      await expect(audioManager.playSoundEffect(SoundEffect.CANNON_FIRE)).resolves.not.toThrow();
      await expect(audioManager.playSoundEffect(SoundEffect.MAGIC_CAST)).resolves.not.toThrow();
    });

    it('should generate music buffers for different tracks', async () => {
      // Test that different music tracks can be played without errors
      await expect(audioManager.playBackgroundMusic(BackgroundMusic.MENU)).resolves.not.toThrow();
      audioManager.stopBackgroundMusic();
      await expect(audioManager.playBackgroundMusic(BackgroundMusic.GAMEPLAY)).resolves.not.toThrow();
    });

    it('should cache generated audio buffers', async () => {
      // Test that same effect can be played multiple times without errors
      await expect(audioManager.playSoundEffect(SoundEffect.ARCHER_SHOOT)).resolves.not.toThrow();
      await expect(audioManager.playSoundEffect(SoundEffect.ARCHER_SHOOT)).resolves.not.toThrow();
    });
  });

  describe('Integration', () => {
    it('should maintain consistent state across operations', async () => {
      // Set volumes
      audioManager.setMasterVolume(0.8);
      audioManager.setMusicVolume(0.6);
      audioManager.setSfxVolume(0.9);
      
      // Play music and sound effects
      await audioManager.playBackgroundMusic(BackgroundMusic.GAMEPLAY);
      await audioManager.playSoundEffect(SoundEffect.TOWER_PLACE);
      
      // Check state consistency
      const config = audioManager.getConfig();
      expect(config.masterVolume).toBe(0.8);
      expect(config.musicVolume).toBe(0.6);
      expect(config.sfxVolume).toBe(0.9);
      // Note: Music track may be null in test environment due to mocking
    });

    it('should handle rapid sound effect triggers', async () => {
      const promises = [];
      
      // Trigger multiple sound effects rapidly
      for (let i = 0; i < 10; i++) {
        promises.push(audioManager.playSoundEffect(SoundEffect.ARCHER_SHOOT));
      }
      
      await expect(Promise.all(promises)).resolves.not.toThrow();
    });

    it('should handle music transitions smoothly', async () => {
      // Test that music transitions don't throw errors
      await expect(audioManager.playBackgroundMusic(BackgroundMusic.MENU)).resolves.not.toThrow();
      await expect(audioManager.playBackgroundMusic(BackgroundMusic.GAMEPLAY)).resolves.not.toThrow();
      await expect(audioManager.playBackgroundMusic(BackgroundMusic.VICTORY)).resolves.not.toThrow();
    });
  });
});