/**
 * Audio Demo for Medieval Tower Defense
 * Demonstrates all audio features including sound effects and background music
 */

import { AudioManager, SoundEffect, BackgroundMusic } from '../audio/AudioManager';

export class AudioDemo {
  private audioManager: AudioManager;
  private demoContainer: HTMLElement | null = null;
  private currentDemo: string = '';

  constructor() {
    this.audioManager = new AudioManager();
  }

  /**
   * Initialize and show the audio demo
   */
  async initialize(): Promise<void> {
    await this.audioManager.initializeOnUserInteraction();
    this.createDemoInterface();
  }

  /**
   * Create the demo interface
   */
  private createDemoInterface(): void {
    // Create demo container
    this.demoContainer = document.createElement('div');
    this.demoContainer.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: linear-gradient(135deg, #8B4513, #A0522D);
      border: 3px solid #654321;
      border-radius: 15px;
      padding: 30px;
      font-family: 'Courier New', monospace;
      color: #FFFFFF;
      box-shadow: 0 10px 30px rgba(0,0,0,0.5);
      z-index: 1000;
      max-width: 600px;
      text-align: center;
    `;

    // Title
    const title = document.createElement('h2');
    title.textContent = '🏰 Medieval Audio System Demo 🎵';
    title.style.cssText = `
      color: #FFD700;
      margin-bottom: 20px;
      text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
    `;

    // Audio status
    const statusDiv = document.createElement('div');
    statusDiv.id = 'audioStatus';
    statusDiv.style.cssText = `
      background: rgba(0,0,0,0.3);
      padding: 10px;
      border-radius: 5px;
      margin-bottom: 20px;
    `;
    this.updateAudioStatus(statusDiv);

    // Volume controls
    const volumeControls = this.createVolumeControls();

    // Sound effects section
    const sfxSection = this.createSoundEffectsSection();

    // Background music section
    const musicSection = this.createBackgroundMusicSection();

    // Close button
    const closeButton = document.createElement('button');
    closeButton.textContent = 'Close Demo';
    closeButton.style.cssText = `
      background: #8B0000;
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 5px;
      cursor: pointer;
      font-family: 'Courier New', monospace;
      margin-top: 20px;
    `;
    closeButton.onclick = () => this.destroy();

    // Assemble interface
    this.demoContainer.appendChild(title);
    this.demoContainer.appendChild(statusDiv);
    this.demoContainer.appendChild(volumeControls);
    this.demoContainer.appendChild(sfxSection);
    this.demoContainer.appendChild(musicSection);
    this.demoContainer.appendChild(closeButton);

    document.body.appendChild(this.demoContainer);

    // Update status periodically
    setInterval(() => {
      const statusElement = document.getElementById('audioStatus');
      if (statusElement) {
        this.updateAudioStatus(statusElement);
      }
    }, 1000);
  }

  /**
   * Update audio status display
   */
  private updateAudioStatus(element: HTMLElement): void {
    const config = this.audioManager.getConfig();
    const currentTrack = this.audioManager.getCurrentMusicTrack();
    
    element.innerHTML = `
      <strong>Audio Status:</strong><br>
      Enabled: ${config.enabled ? '✅' : '❌'}<br>
      Master Volume: ${Math.round(config.masterVolume * 100)}%<br>
      Music Volume: ${Math.round(config.musicVolume * 100)}%<br>
      SFX Volume: ${Math.round(config.sfxVolume * 100)}%<br>
      Current Track: ${currentTrack || 'None'}<br>
      Audio Support: ${this.audioManager.isSupported() ? '✅' : '❌'}
    `;
  }

  /**
   * Create volume controls
   */
  private createVolumeControls(): HTMLElement {
    const section = document.createElement('div');
    section.style.cssText = `
      background: rgba(0,0,0,0.2);
      padding: 15px;
      border-radius: 8px;
      margin-bottom: 20px;
    `;

    const title = document.createElement('h3');
    title.textContent = '🔊 Volume Controls';
    title.style.color = '#FFD700';

    const controls = document.createElement('div');
    controls.style.cssText = `
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 10px;
      margin-top: 10px;
    `;

    // Master volume
    const masterControl = this.createVolumeSlider('Master', 
      () => this.audioManager.getConfig().masterVolume,
      (value) => this.audioManager.setMasterVolume(value)
    );

    // Music volume
    const musicControl = this.createVolumeSlider('Music', 
      () => this.audioManager.getConfig().musicVolume,
      (value) => this.audioManager.setMusicVolume(value)
    );

    // SFX volume
    const sfxControl = this.createVolumeSlider('SFX', 
      () => this.audioManager.getConfig().sfxVolume,
      (value) => this.audioManager.setSfxVolume(value)
    );

    // Mute toggle
    const muteButton = document.createElement('button');
    muteButton.textContent = '🔇 Toggle Mute';
    muteButton.style.cssText = `
      background: #654321;
      color: white;
      border: none;
      padding: 8px 12px;
      border-radius: 4px;
      cursor: pointer;
      font-family: 'Courier New', monospace;
    `;
    muteButton.onclick = () => {
      const config = this.audioManager.getConfig();
      this.audioManager.setEnabled(!config.enabled);
    };

    controls.appendChild(masterControl);
    controls.appendChild(musicControl);
    controls.appendChild(sfxControl);
    controls.appendChild(muteButton);

    section.appendChild(title);
    section.appendChild(controls);
    return section;
  }

  /**
   * Create volume slider
   */
  private createVolumeSlider(label: string, getter: () => number, setter: (value: number) => void): HTMLElement {
    const container = document.createElement('div');
    
    const labelElement = document.createElement('label');
    labelElement.textContent = label;
    labelElement.style.cssText = `
      display: block;
      margin-bottom: 5px;
      font-size: 12px;
    `;

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '1';
    slider.step = '0.1';
    slider.value = getter().toString();
    slider.style.cssText = `
      width: 100%;
      margin-bottom: 5px;
    `;

    const valueDisplay = document.createElement('span');
    valueDisplay.textContent = `${Math.round(getter() * 100)}%`;
    valueDisplay.style.fontSize = '11px';

    slider.oninput = () => {
      const value = parseFloat(slider.value);
      setter(value);
      valueDisplay.textContent = `${Math.round(value * 100)}%`;
    };

    container.appendChild(labelElement);
    container.appendChild(slider);
    container.appendChild(valueDisplay);
    return container;
  }

  /**
   * Create sound effects section
   */
  private createSoundEffectsSection(): HTMLElement {
    const section = document.createElement('div');
    section.style.cssText = `
      background: rgba(0,0,0,0.2);
      padding: 15px;
      border-radius: 8px;
      margin-bottom: 20px;
    `;

    const title = document.createElement('h3');
    title.textContent = '⚔️ Medieval Sound Effects';
    title.style.color = '#FFD700';

    const grid = document.createElement('div');
    grid.style.cssText = `
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
      gap: 8px;
      margin-top: 10px;
    `;

    // Sound effect categories
    const soundEffects = [
      { effect: SoundEffect.ARCHER_SHOOT, label: '🏹 Archer', category: 'Tower' },
      { effect: SoundEffect.CANNON_FIRE, label: '💥 Cannon', category: 'Tower' },
      { effect: SoundEffect.MAGIC_CAST, label: '✨ Magic', category: 'Tower' },
      { effect: SoundEffect.BALLISTA_SHOOT, label: '🎯 Ballista', category: 'Tower' },
      { effect: SoundEffect.ENEMY_HIT, label: '🎯 Hit', category: 'Combat' },
      { effect: SoundEffect.ENEMY_DEATH, label: '💀 Death', category: 'Combat' },
      { effect: SoundEffect.EXPLOSION, label: '💥 Explosion', category: 'Combat' },
      { effect: SoundEffect.TOWER_PLACE, label: '🏗️ Build', category: 'UI' },
      { effect: SoundEffect.TOWER_UPGRADE, label: '⬆️ Upgrade', category: 'UI' },
      { effect: SoundEffect.BUTTON_CLICK, label: '🖱️ Click', category: 'UI' }
    ];

    soundEffects.forEach(({ effect, label }) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.style.cssText = `
        background: #654321;
        color: white;
        border: none;
        padding: 8px 4px;
        border-radius: 4px;
        cursor: pointer;
        font-family: 'Courier New', monospace;
        font-size: 10px;
        transition: background 0.2s;
      `;
      
      button.onmouseenter = () => button.style.background = '#8B4513';
      button.onmouseleave = () => button.style.background = '#654321';
      
      button.onclick = () => {
        this.audioManager.playSoundEffect(effect);
        this.flashButton(button);
      };

      grid.appendChild(button);
    });

    section.appendChild(title);
    section.appendChild(grid);
    return section;
  }

  /**
   * Create background music section
   */
  private createBackgroundMusicSection(): HTMLElement {
    const section = document.createElement('div');
    section.style.cssText = `
      background: rgba(0,0,0,0.2);
      padding: 15px;
      border-radius: 8px;
      margin-bottom: 20px;
    `;

    const title = document.createElement('h3');
    title.textContent = '🎵 Medieval Background Music';
    title.style.color = '#FFD700';

    const grid = document.createElement('div');
    grid.style.cssText = `
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 10px;
      margin-top: 10px;
    `;

    const musicTracks = [
      { track: BackgroundMusic.MENU, label: '🏰 Menu Theme', description: 'Peaceful castle theme' },
      { track: BackgroundMusic.GAMEPLAY, label: '⚔️ Battle Theme', description: 'Intense combat music' },
      { track: BackgroundMusic.VICTORY, label: '🏆 Victory Theme', description: 'Triumphant fanfare' },
      { track: BackgroundMusic.DEFEAT, label: '💀 Defeat Theme', description: 'Somber defeat music' }
    ];

    musicTracks.forEach(({ track, label, description }) => {
      const container = document.createElement('div');
      container.style.cssText = `
        text-align: center;
        padding: 5px;
      `;

      const button = document.createElement('button');
      button.textContent = label;
      button.style.cssText = `
        background: #654321;
        color: white;
        border: none;
        padding: 10px 8px;
        border-radius: 4px;
        cursor: pointer;
        font-family: 'Courier New', monospace;
        font-size: 11px;
        width: 100%;
        margin-bottom: 5px;
        transition: background 0.2s;
      `;

      button.onmouseenter = () => button.style.background = '#8B4513';
      button.onmouseleave = () => button.style.background = '#654321';

      button.onclick = () => {
        this.audioManager.playBackgroundMusic(track);
        this.flashButton(button);
      };

      const desc = document.createElement('div');
      desc.textContent = description;
      desc.style.cssText = `
        font-size: 9px;
        color: #CCCCCC;
        font-style: italic;
      `;

      container.appendChild(button);
      container.appendChild(desc);
      grid.appendChild(container);
    });

    // Stop music button
    const stopButton = document.createElement('button');
    stopButton.textContent = '⏹️ Stop Music';
    stopButton.style.cssText = `
      background: #8B0000;
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 4px;
      cursor: pointer;
      font-family: 'Courier New', monospace;
      margin-top: 10px;
      width: 100%;
    `;
    stopButton.onclick = () => {
      this.audioManager.stopBackgroundMusic();
      this.flashButton(stopButton);
    };

    section.appendChild(title);
    section.appendChild(grid);
    section.appendChild(stopButton);
    return section;
  }

  /**
   * Flash button effect
   */
  private flashButton(button: HTMLElement): void {
    const originalBg = button.style.background;
    button.style.background = '#FFD700';
    setTimeout(() => {
      button.style.background = originalBg;
    }, 150);
  }

  /**
   * Destroy the demo
   */
  destroy(): void {
    if (this.demoContainer && this.demoContainer.parentNode) {
      this.demoContainer.parentNode.removeChild(this.demoContainer);
      this.demoContainer = null;
    }
    this.audioManager.stopBackgroundMusic();
  }
}

/**
 * Run the audio demo
 */
export async function runAudioDemo(): Promise<void> {
  const demo = new AudioDemo();
  await demo.initialize();
}