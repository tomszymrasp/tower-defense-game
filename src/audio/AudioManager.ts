/**
 * Audio Manager for Medieval Tower Defense
 * Handles sound effects, background music, and audio settings
 */

export interface AudioConfig {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  enabled: boolean;
}

export enum SoundEffect {
  // Tower sounds
  ARCHER_SHOOT = 'archer_shoot',
  CANNON_FIRE = 'cannon_fire',
  MAGIC_CAST = 'magic_cast',
  BALLISTA_SHOOT = 'ballista_shoot',
  
  // Enemy sounds
  ENEMY_HIT = 'enemy_hit',
  ENEMY_DEATH = 'enemy_death',
  ENEMY_SPAWN = 'enemy_spawn',
  
  // UI sounds
  BUTTON_CLICK = 'button_click',
  TOWER_PLACE = 'tower_place',
  TOWER_UPGRADE = 'tower_upgrade',
  RESOURCE_GAIN = 'resource_gain',
  
  // Game events
  WAVE_START = 'wave_start',
  WAVE_COMPLETE = 'wave_complete',
  GAME_OVER = 'game_over',
  VICTORY = 'victory',
  
  // Environmental
  EXPLOSION = 'explosion',
  MAGIC_IMPACT = 'magic_impact',
  ARROW_HIT = 'arrow_hit'
}

export enum BackgroundMusic {
  MENU = 'menu_theme',
  GAMEPLAY = 'battle_theme',
  VICTORY = 'victory_theme',
  DEFEAT = 'defeat_theme'
}

interface AudioSource {
  buffer: AudioBuffer | null;
  url: string;
  loaded: boolean;
  loading: boolean;
}

/**
 * Medieval-themed audio manager
 */
export class AudioManager {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  
  private soundEffects: Map<SoundEffect, AudioSource> = new Map();
  private musicTracks: Map<BackgroundMusic, AudioSource> = new Map();
  private currentMusic: AudioBufferSourceNode | null = null;
  private currentMusicTrack: BackgroundMusic | null = null;
  
  private config: AudioConfig = {
    masterVolume: 0.7,
    musicVolume: 0.5,
    sfxVolume: 0.8,
    enabled: true
  };

  constructor() {
    this.initializeAudioContext();
    this.initializeAudioSources();
  }

  /**
   * Initialize Web Audio API context
   */
  private initializeAudioContext(): void {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Create gain nodes for volume control
      this.masterGain = this.audioContext.createGain();
      this.musicGain = this.audioContext.createGain();
      this.sfxGain = this.audioContext.createGain();
      
      // Connect gain nodes
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.audioContext.destination);
      
      // Set initial volumes
      this.updateVolumes();
      
      console.log('Audio context initialized successfully');
    } catch (error) {
      console.warn('Failed to initialize audio context:', error);
    }
  }

  /**
   * Initialize audio source mappings (procedural audio generation)
   */
  private initializeAudioSources(): void {
    // Initialize sound effects with procedural generation
    Object.values(SoundEffect).forEach(effect => {
      this.soundEffects.set(effect, {
        buffer: null,
        url: '', // Will be generated procedurally
        loaded: false,
        loading: false
      });
    });

    // Initialize music tracks
    Object.values(BackgroundMusic).forEach(track => {
      this.musicTracks.set(track, {
        buffer: null,
        url: '', // Will be generated procedurally
        loaded: false,
        loading: false
      });
    });
  }

  /**
   * Generate procedural sound effect
   */
  private generateSoundEffect(effect: SoundEffect): AudioBuffer | null {
    if (!this.audioContext) return null;

    const sampleRate = this.audioContext.sampleRate;
    let duration: number;
    let buffer: AudioBuffer;

    switch (effect) {
      case SoundEffect.ARCHER_SHOOT:
        duration = 0.3;
        buffer = this.audioContext.createBuffer(1, duration * sampleRate, sampleRate);
        this.generateBowString(buffer, sampleRate);
        break;

      case SoundEffect.CANNON_FIRE:
        duration = 0.8;
        buffer = this.audioContext.createBuffer(1, duration * sampleRate, sampleRate);
        this.generateCannonBlast(buffer, sampleRate);
        break;

      case SoundEffect.MAGIC_CAST:
        duration = 0.6;
        buffer = this.audioContext.createBuffer(1, duration * sampleRate, sampleRate);
        this.generateMagicSpell(buffer, sampleRate);
        break;

      case SoundEffect.BALLISTA_SHOOT:
        duration = 0.4;
        buffer = this.audioContext.createBuffer(1, duration * sampleRate, sampleRate);
        this.generateBallistaShot(buffer, sampleRate);
        break;

      case SoundEffect.ENEMY_HIT:
        duration = 0.2;
        buffer = this.audioContext.createBuffer(1, duration * sampleRate, sampleRate);
        this.generateImpactSound(buffer, sampleRate);
        break;

      case SoundEffect.ENEMY_DEATH:
        duration = 0.5;
        buffer = this.audioContext.createBuffer(1, duration * sampleRate, sampleRate);
        this.generateDeathSound(buffer, sampleRate);
        break;

      case SoundEffect.BUTTON_CLICK:
        duration = 0.1;
        buffer = this.audioContext.createBuffer(1, duration * sampleRate, sampleRate);
        this.generateClickSound(buffer, sampleRate);
        break;

      case SoundEffect.TOWER_PLACE:
        duration = 0.3;
        buffer = this.audioContext.createBuffer(1, duration * sampleRate, sampleRate);
        this.generateBuildingSound(buffer, sampleRate);
        break;

      case SoundEffect.EXPLOSION:
        duration = 1.0;
        buffer = this.audioContext.createBuffer(1, duration * sampleRate, sampleRate);
        this.generateExplosion(buffer, sampleRate);
        break;

      default:
        duration = 0.2;
        buffer = this.audioContext.createBuffer(1, duration * sampleRate, sampleRate);
        this.generateGenericSound(buffer, sampleRate);
        break;
    }

    return buffer;
  }

  /**
   * Generate bow string sound
   */
  private generateBowString(buffer: AudioBuffer, sampleRate: number): void {
    const data = buffer.getChannelData(0);
    const length = data.length;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 8);
      
      // High frequency twang
      const twang = Math.sin(2 * Math.PI * 800 * t) * envelope;
      // Lower frequency resonance
      const resonance = Math.sin(2 * Math.PI * 200 * t) * envelope * 0.3;
      
      data[i] = (twang + resonance) * 0.3;
    }
  }

  /**
   * Generate cannon blast sound
   */
  private generateCannonBlast(buffer: AudioBuffer, sampleRate: number): void {
    const data = buffer.getChannelData(0);
    const length = data.length;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 3);
      
      // Low frequency boom
      const boom = Math.sin(2 * Math.PI * 60 * t) * envelope;
      // Mid frequency crack
      const crack = Math.sin(2 * Math.PI * 300 * t) * envelope * 0.5;
      // High frequency sizzle
      const sizzle = (Math.random() - 0.5) * envelope * 0.2;
      
      data[i] = (boom + crack + sizzle) * 0.6;
    }
  }

  /**
   * Generate magic spell sound
   */
  private generateMagicSpell(buffer: AudioBuffer, sampleRate: number): void {
    const data = buffer.getChannelData(0);
    const length = data.length;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = 1 - Math.pow(t / 0.6, 2);
      
      // Mystical frequencies
      const freq1 = Math.sin(2 * Math.PI * 440 * t);
      const freq2 = Math.sin(2 * Math.PI * 660 * t);
      const freq3 = Math.sin(2 * Math.PI * 880 * t);
      
      // Modulation for magical effect
      const modulation = Math.sin(2 * Math.PI * 5 * t);
      
      data[i] = (freq1 + freq2 * 0.7 + freq3 * 0.5) * envelope * (0.8 + modulation * 0.2) * 0.3;
    }
  }

  /**
   * Generate ballista shot sound
   */
  private generateBallistaShot(buffer: AudioBuffer, sampleRate: number): void {
    const data = buffer.getChannelData(0);
    const length = data.length;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 6);
      
      // Mechanical tension release
      const tension = Math.sin(2 * Math.PI * 150 * t) * envelope;
      // Wood creaking
      const creak = Math.sin(2 * Math.PI * 400 * t) * envelope * 0.4;
      
      data[i] = (tension + creak) * 0.4;
    }
  }

  /**
   * Generate impact sound
   */
  private generateImpactSound(buffer: AudioBuffer, sampleRate: number): void {
    const data = buffer.getChannelData(0);
    const length = data.length;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 15);
      
      // Sharp impact
      const impact = (Math.random() - 0.5) * envelope;
      
      data[i] = impact * 0.5;
    }
  }

  /**
   * Generate death sound
   */
  private generateDeathSound(buffer: AudioBuffer, sampleRate: number): void {
    const data = buffer.getChannelData(0);
    const length = data.length;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 4);
      
      // Descending tone
      const frequency = 200 * (1 - t / 0.5);
      const tone = Math.sin(2 * Math.PI * frequency * t) * envelope;
      
      data[i] = tone * 0.3;
    }
  }

  /**
   * Generate click sound
   */
  private generateClickSound(buffer: AudioBuffer, sampleRate: number): void {
    const data = buffer.getChannelData(0);
    const length = data.length;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 30);
      
      // Sharp click
      const click = Math.sin(2 * Math.PI * 1000 * t) * envelope;
      
      data[i] = click * 0.2;
    }
  }

  /**
   * Generate building sound
   */
  private generateBuildingSound(buffer: AudioBuffer, sampleRate: number): void {
    const data = buffer.getChannelData(0);
    const length = data.length;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 5);
      
      // Construction sounds
      const hammer = Math.sin(2 * Math.PI * 300 * t) * envelope;
      const wood = Math.sin(2 * Math.PI * 150 * t) * envelope * 0.5;
      
      data[i] = (hammer + wood) * 0.4;
    }
  }

  /**
   * Generate explosion sound
   */
  private generateExplosion(buffer: AudioBuffer, sampleRate: number): void {
    const data = buffer.getChannelData(0);
    const length = data.length;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 2);
      
      // Low frequency boom
      const boom = Math.sin(2 * Math.PI * 40 * t) * envelope;
      // Crackling
      const crackle = (Math.random() - 0.5) * envelope * 0.3;
      
      data[i] = (boom + crackle) * 0.7;
    }
  }

  /**
   * Generate generic sound
   */
  private generateGenericSound(buffer: AudioBuffer, sampleRate: number): void {
    const data = buffer.getChannelData(0);
    const length = data.length;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 10);
      
      const tone = Math.sin(2 * Math.PI * 440 * t) * envelope;
      data[i] = tone * 0.2;
    }
  }

  /**
   * Generate procedural background music
   */
  private generateBackgroundMusic(track: BackgroundMusic): AudioBuffer | null {
    if (!this.audioContext) return null;

    const sampleRate = this.audioContext.sampleRate;
    const duration = 30; // 30 seconds loop
    const buffer = this.audioContext.createBuffer(2, duration * sampleRate, sampleRate);

    switch (track) {
      case BackgroundMusic.MENU:
        this.generateMenuTheme(buffer, sampleRate, duration);
        break;
      case BackgroundMusic.GAMEPLAY:
        this.generateBattleTheme(buffer, sampleRate, duration);
        break;
      case BackgroundMusic.VICTORY:
        this.generateVictoryTheme(buffer, sampleRate, duration);
        break;
      case BackgroundMusic.DEFEAT:
        this.generateDefeatTheme(buffer, sampleRate, duration);
        break;
    }

    return buffer;
  }

  /**
   * Generate menu theme
   */
  private generateMenuTheme(buffer: AudioBuffer, sampleRate: number, duration: number): void {
    const leftChannel = buffer.getChannelData(0);
    const rightChannel = buffer.getChannelData(1);
    const length = leftChannel.length;

    // Medieval pentatonic scale frequencies
    const scale = [261.63, 293.66, 329.63, 392.00, 440.00]; // C, D, E, G, A

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const progress = (t % 8) / 8; // 8-second phrase
      
      // Simple melody
      const noteIndex = Math.floor(progress * scale.length);
      const frequency = scale[noteIndex];
      
      const envelope = 0.5 + 0.3 * Math.sin(2 * Math.PI * t / 4);
      const melody = Math.sin(2 * Math.PI * frequency * t) * envelope * 0.2;
      
      // Add harmony
      const harmony = Math.sin(2 * Math.PI * frequency * 0.75 * t) * envelope * 0.1;
      
      leftChannel[i] = melody + harmony;
      rightChannel[i] = melody * 0.8 + harmony * 1.2;
    }
  }

  /**
   * Generate battle theme
   */
  private generateBattleTheme(buffer: AudioBuffer, sampleRate: number, duration: number): void {
    const leftChannel = buffer.getChannelData(0);
    const rightChannel = buffer.getChannelData(1);
    const length = leftChannel.length;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      
      // Driving rhythm
      const rhythm = Math.sin(2 * Math.PI * 2 * t); // 2 Hz rhythm
      const envelope = 0.6 + 0.4 * Math.abs(rhythm);
      
      // Battle melody in minor key
      const freq1 = 220 * Math.pow(2, Math.floor((t * 2) % 8) / 12); // A minor scale
      const melody = Math.sin(2 * Math.PI * freq1 * t) * envelope * 0.3;
      
      // Percussion-like bass
      const bass = Math.sin(2 * Math.PI * 55 * t) * Math.abs(rhythm) * 0.2;
      
      leftChannel[i] = melody + bass;
      rightChannel[i] = melody * 0.9 + bass * 1.1;
    }
  }

  /**
   * Generate victory theme
   */
  private generateVictoryTheme(buffer: AudioBuffer, sampleRate: number, duration: number): void {
    const leftChannel = buffer.getChannelData(0);
    const rightChannel = buffer.getChannelData(1);
    const length = leftChannel.length;

    // Major scale for triumphant sound
    const scale = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88]; // C major

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const progress = (t % 4) / 4; // 4-second phrase
      
      const noteIndex = Math.floor(progress * scale.length);
      const frequency = scale[noteIndex];
      
      const envelope = 0.7 + 0.3 * Math.sin(2 * Math.PI * t / 2);
      const melody = Math.sin(2 * Math.PI * frequency * t) * envelope * 0.4;
      
      // Triumphant harmony
      const harmony = Math.sin(2 * Math.PI * frequency * 1.25 * t) * envelope * 0.2;
      
      leftChannel[i] = melody + harmony;
      rightChannel[i] = melody * 0.9 + harmony * 1.1;
    }
  }

  /**
   * Generate defeat theme
   */
  private generateDefeatTheme(buffer: AudioBuffer, sampleRate: number, duration: number): void {
    const leftChannel = buffer.getChannelData(0);
    const rightChannel = buffer.getChannelData(1);
    const length = leftChannel.length;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      
      // Descending, somber melody
      const frequency = 220 * Math.pow(2, -t / 10); // Descending frequency
      const envelope = Math.exp(-t / 5) * 0.5;
      
      const melody = Math.sin(2 * Math.PI * frequency * t) * envelope;
      
      leftChannel[i] = melody;
      rightChannel[i] = melody * 0.8;
    }
  }

  /**
   * Play sound effect
   */
  async playSoundEffect(effect: SoundEffect, volume: number = 1.0): Promise<void> {
    if (!this.config.enabled || !this.audioContext || !this.sfxGain) return;

    try {
      // Resume audio context if suspended
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      let audioSource = this.soundEffects.get(effect);
      if (!audioSource) return;

      // Generate sound if not loaded
      if (!audioSource.buffer && !audioSource.loading) {
        audioSource.loading = true;
        audioSource.buffer = this.generateSoundEffect(effect);
        audioSource.loaded = true;
        audioSource.loading = false;
      }

      if (!audioSource.buffer) return;

      // Create and play audio source
      const source = this.audioContext.createBufferSource();
      const gainNode = this.audioContext.createGain();
      
      source.buffer = audioSource.buffer;
      gainNode.gain.value = volume;
      
      source.connect(gainNode);
      gainNode.connect(this.sfxGain);
      
      source.start();
    } catch (error) {
      console.warn('Failed to play sound effect:', effect, error);
    }
  }

  /**
   * Play background music
   */
  async playBackgroundMusic(track: BackgroundMusic, loop: boolean = true): Promise<void> {
    if (!this.config.enabled || !this.audioContext || !this.musicGain) return;

    try {
      // Stop current music
      this.stopBackgroundMusic();

      // Resume audio context if suspended
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      let musicSource = this.musicTracks.get(track);
      if (!musicSource) return;

      // Generate music if not loaded
      if (!musicSource.buffer && !musicSource.loading) {
        musicSource.loading = true;
        musicSource.buffer = this.generateBackgroundMusic(track);
        musicSource.loaded = true;
        musicSource.loading = false;
      }

      if (!musicSource.buffer) return;

      // Create and play music source
      this.currentMusic = this.audioContext.createBufferSource();
      this.currentMusic.buffer = musicSource.buffer;
      this.currentMusic.loop = loop;
      
      this.currentMusic.connect(this.musicGain);
      this.currentMusic.start();
      
      this.currentMusicTrack = track;
    } catch (error) {
      console.warn('Failed to play background music:', track, error);
    }
  }

  /**
   * Stop background music
   */
  stopBackgroundMusic(): void {
    if (this.currentMusic) {
      try {
        this.currentMusic.stop();
      } catch (error) {
        // Ignore errors when stopping already stopped sources
      }
      this.currentMusic = null;
      this.currentMusicTrack = null;
    }
  }

  /**
   * Update volume settings
   */
  private updateVolumes(): void {
    if (!this.masterGain || !this.musicGain || !this.sfxGain) return;

    this.masterGain.gain.value = this.config.enabled ? this.config.masterVolume : 0;
    this.musicGain.gain.value = this.config.musicVolume;
    this.sfxGain.gain.value = this.config.sfxVolume;
  }

  /**
   * Set master volume
   */
  setMasterVolume(volume: number): void {
    this.config.masterVolume = Math.max(0, Math.min(1, volume));
    this.updateVolumes();
  }

  /**
   * Set music volume
   */
  setMusicVolume(volume: number): void {
    this.config.musicVolume = Math.max(0, Math.min(1, volume));
    this.updateVolumes();
  }

  /**
   * Set sound effects volume
   */
  setSfxVolume(volume: number): void {
    this.config.sfxVolume = Math.max(0, Math.min(1, volume));
    this.updateVolumes();
  }

  /**
   * Enable or disable audio
   */
  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
    if (!enabled) {
      this.stopBackgroundMusic();
    }
    this.updateVolumes();
  }

  /**
   * Get current audio configuration
   */
  getConfig(): AudioConfig {
    return { ...this.config };
  }

  /**
   * Get current music track
   */
  getCurrentMusicTrack(): BackgroundMusic | null {
    return this.currentMusicTrack;
  }

  /**
   * Check if audio is supported
   */
  isSupported(): boolean {
    return this.audioContext !== null;
  }

  /**
   * Initialize audio context (call this on user interaction)
   */
  async initializeOnUserInteraction(): Promise<void> {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      try {
        await this.audioContext.resume();
        console.log('Audio context resumed');
      } catch (error) {
        console.warn('Failed to resume audio context:', error);
      }
    }
  }
}