/**
 * Core game engine for Medieval Tower Defense
 * Manages the main game loop, state transitions, and delta time calculations
 */

export enum GameState {
  MENU = 'menu',
  PLAYING = 'playing',
  PAUSED = 'paused',
  GAME_OVER = 'game_over',
  VICTORY = 'victory'
}

export interface GameEngineConfig {
  targetFPS?: number;
  maxDeltaTime?: number;
}

export class GameEngine {
  private currentState: GameState = GameState.MENU;
  private isRunning: boolean = false;
  private lastTime: number = 0;
  private deltaTime: number = 0;
  private animationFrameId: number | null = null;
  
  // Configuration
  private readonly maxDeltaTime: number;
  
  // Callbacks for different game states
  private updateCallbacks: Map<GameState, (deltaTime: number) => void> = new Map();
  private renderCallbacks: Map<GameState, () => void> = new Map();
  private stateChangeCallbacks: Array<(oldState: GameState, newState: GameState) => void> = [];

  constructor(config: GameEngineConfig = {}) {
    this.maxDeltaTime = config.maxDeltaTime || 1000 / 30; // Cap at 30 FPS minimum
  }

  /**
   * Start the game engine
   */
  public start(): void {
    if (this.isRunning) {
      console.warn('GameEngine is already running');
      return;
    }

    this.isRunning = true;
    this.lastTime = performance.now();
    this.gameLoop();
  }

  /**
   * Stop the game engine
   */
  public stop(): void {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Main game loop using requestAnimationFrame
   */
  private gameLoop = (currentTime: number = performance.now()): void => {
    if (!this.isRunning) {
      return;
    }

    // Calculate delta time in milliseconds
    this.deltaTime = currentTime - this.lastTime;
    
    // Cap delta time to prevent large jumps (e.g., when tab is inactive)
    this.deltaTime = Math.min(this.deltaTime, this.maxDeltaTime);
    
    this.lastTime = currentTime;

    // Update game logic (only if not paused)
    if (this.currentState !== GameState.PAUSED) {
      this.update(this.deltaTime);
    }

    // Always render (to show pause menu, etc.)
    this.render();

    // Schedule next frame
    this.animationFrameId = requestAnimationFrame(this.gameLoop);
  };

  /**
   * Update game logic based on current state
   */
  private update(deltaTime: number): void {
    const updateCallback = this.updateCallbacks.get(this.currentState);
    if (updateCallback) {
      updateCallback(deltaTime);
    }
  }

  /**
   * Render the current game state
   */
  private render(): void {
    const renderCallback = this.renderCallbacks.get(this.currentState);
    if (renderCallback) {
      renderCallback();
    }
  }

  /**
   * Change the current game state
   */
  public setState(newState: GameState): void {
    if (newState === this.currentState) {
      return;
    }

    const oldState = this.currentState;
    this.currentState = newState;

    // Notify state change callbacks
    this.stateChangeCallbacks.forEach(callback => {
      callback(oldState, newState);
    });
  }

  /**
   * Get the current game state
   */
  public getState(): GameState {
    return this.currentState;
  }

  /**
   * Get the current delta time in milliseconds
   */
  public getDeltaTime(): number {
    return this.deltaTime;
  }

  /**
   * Get delta time in seconds (useful for physics calculations)
   */
  public getDeltaTimeSeconds(): number {
    return this.deltaTime / 1000;
  }

  /**
   * Check if the engine is currently running
   */
  public isEngineRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Register an update callback for a specific game state
   */
  public onUpdate(state: GameState, callback: (deltaTime: number) => void): void {
    this.updateCallbacks.set(state, callback);
  }

  /**
   * Register a render callback for a specific game state
   */
  public onRender(state: GameState, callback: () => void): void {
    this.renderCallbacks.set(state, callback);
  }

  /**
   * Register a callback for state changes
   */
  public onStateChange(callback: (oldState: GameState, newState: GameState) => void): void {
    this.stateChangeCallbacks.push(callback);
  }

  /**
   * Toggle pause state (only works when playing)
   */
  public togglePause(): boolean {
    if (this.currentState === GameState.PLAYING) {
      this.setState(GameState.PAUSED);
      return true;
    } else if (this.currentState === GameState.PAUSED) {
      this.setState(GameState.PLAYING);
      return true;
    }
    return false;
  }

  /**
   * Get current FPS (calculated from delta time)
   */
  public getCurrentFPS(): number {
    return this.deltaTime > 0 ? 1000 / this.deltaTime : 0;
  }
}