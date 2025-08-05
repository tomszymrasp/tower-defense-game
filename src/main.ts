// Main entry point for the Medieval Tower Defense game
import { GameController, DifficultyLevel } from './game/GameController';
import { ConfigurationManager } from './game/ConfigurationManager';
import { GameState } from './engine/GameEngine';
import { runEnemyDemo } from './examples/EnemyMovementDemo';
import { runAudioDemo } from './examples/AudioDemo';

console.log('Medieval Tower Defense - Comprehensive Game Integration');

// Initialize configuration manager
const configManager = new ConfigurationManager();
const preferences = configManager.getPreferences();

// Initialize canvas
const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
if (!canvas) {
    throw new Error('Game canvas not found! Make sure there is a canvas element with id "gameCanvas"');
}

// Initialize game controller with configuration
const gameController = new GameController(canvas, configManager.toGameConfig());

// Error handling
function showErrorMessage(message: string) {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: #8b0000;
        color: white;
        padding: 20px;
        border-radius: 10px;
        font-family: serif;
        text-align: center;
        z-index: 1000;
    `;
    errorDiv.innerHTML = `
        <h3>Game Error</h3>
        <p>${message}</p>
        <button onclick="location.reload()">Reload Game</button>
    `;
    document.body.appendChild(errorDiv);
}

// Initialize the complete game system
async function initializeGame() {
    try {
        await gameController.initialize();
        gameController.start();
        console.log('Medieval Tower Defense initialized successfully!');
        
        // Show initial game stats
        console.log('Game Configuration:', gameController.getConfig());
        console.log('Available save slots:', gameController.getSaveSlots());
    } catch (error) {
        console.error('Failed to initialize game:', error);
        showErrorMessage('Failed to initialize game. Please refresh the page.');
    }
}

// Setup comprehensive keyboard input handling
document.addEventListener('keydown', (event) => {
    const gameEngine = gameController.getGameEngine();
    const currentState = gameEngine.getState();
    
    switch (event.code) {
        case 'Space':
            if (currentState === GameState.MENU) {
                gameController.startNewGame();
            }
            break;
            
        case 'KeyP':
            if (currentState === GameState.PLAYING || currentState === GameState.PAUSED) {
                gameEngine.togglePause();
            }
            break;
            
        case 'Escape':
            if (currentState !== GameState.MENU) {
                gameEngine.setState(GameState.MENU);
            }
            break;
            
        case 'KeyR':
            if (currentState === GameState.GAME_OVER || currentState === GameState.VICTORY) {
                gameController.startNewGame();
            }
            break;
            
        case 'KeyS':
            if (currentState === GameState.PAUSED) {
                const saved = gameController.saveGame('quicksave');
                console.log(saved ? 'Game saved!' : 'Failed to save game');
            }
            break;
            
        case 'KeyL':
            if (currentState === GameState.MENU) {
                const loaded = gameController.loadGame('quicksave');
                if (loaded) {
                    gameEngine.setState(GameState.PLAYING);
                    console.log('Game loaded!');
                } else {
                    console.log('No save game found');
                }
            }
            break;
            
        case 'KeyC':
            if (currentState === GameState.MENU) {
                console.log('Configuration menu would open here');
                // Future: Open configuration UI
            }
            break;
            
        case 'KeyE':
            if (currentState === GameState.MENU) {
                console.log('Running Enemy Movement Demo...');
                runEnemyDemo();
            }
            break;
            
        case 'KeyA':
            if (currentState === GameState.MENU) {
                console.log('Running Audio Demo...');
                runAudioDemo();
            }
            break;
            
        case 'Digit1':
        case 'Digit2':
        case 'Digit3':
        case 'Digit4':
            if (currentState === GameState.MENU) {
                const difficulties = [DifficultyLevel.EASY, DifficultyLevel.NORMAL, DifficultyLevel.HARD, DifficultyLevel.NIGHTMARE];
                const difficultyIndex = parseInt(event.code.slice(-1)) - 1;
                if (difficultyIndex >= 0 && difficultyIndex < difficulties.length) {
                    gameController.updateConfig({ difficulty: difficulties[difficultyIndex] });
                    console.log(`Difficulty set to: ${difficulties[difficultyIndex]}`);
                }
            }
            break;
            
        case 'KeyM':
            // Toggle audio
            const currentConfig = gameController.getConfig();
            gameController.updateConfig({ audioEnabled: !currentConfig.audioEnabled });
            console.log(`Audio ${currentConfig.audioEnabled ? 'disabled' : 'enabled'}`);
            break;
            
        case 'Equal':
        case 'NumpadAdd':
            // Volume up
            const configUp = gameController.getConfig();
            gameController.updateConfig({ 
                masterVolume: Math.min(1.0, configUp.masterVolume + 0.1) 
            });
            break;
            
        case 'Minus':
        case 'NumpadSubtract':
            // Volume down
            const configDown = gameController.getConfig();
            gameController.updateConfig({ 
                masterVolume: Math.max(0.0, configDown.masterVolume - 0.1) 
            });
            break;
            
        case 'Enter':
            // Start wave when in playing state
            if (currentState === GameState.PLAYING) {
                const waveManager = gameController.getWaveManager();
                if (waveManager) {
                    const waveState = waveManager.getState();
                    if (waveState === 'waiting') {
                        waveManager.startWave();
                        console.log('Wave started!');
                    } else if (waveState === 'completed') {
                        if (waveManager.nextWave()) {
                            waveManager.startWave();
                            console.log('Next wave started!');
                        } else {
                            console.log('All waves completed!');
                        }
                    }
                }
            }
            break;
            
        case 'F1':
            // Show help/controls
            console.log('Game Controls:');
            console.log('SPACE - Start Game | P - Pause | ESC - Menu');
            console.log('S - Save (when paused) | L - Load | R - Restart');
            console.log('ENTER - Start Wave (in game) | 1-4 - Set Difficulty');
            console.log('M - Toggle Audio | E - Enemy Demo | A - Audio Demo');
            break;
    }
});

// Initialize audio on first user interaction
document.addEventListener('click', () => {
    // Audio initialization is handled by GameController
}, { once: true });

document.addEventListener('keydown', () => {
    // Audio initialization is handled by GameController
}, { once: true });

// Auto-save functionality
let autoSaveInterval: number | null = null;

function setupAutoSave() {
    if (preferences.autoSave && preferences.autoSaveInterval > 0) {
        autoSaveInterval = window.setInterval(() => {
            const gameEngine = gameController.getGameEngine();
            if (gameEngine.getState() === GameState.PLAYING) {
                gameController.saveGame('autosave');
                console.log('Auto-saved game');
            }
        }, preferences.autoSaveInterval * 60 * 1000); // Convert minutes to milliseconds
    }
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (autoSaveInterval) {
        clearInterval(autoSaveInterval);
    }
    gameController.stop();
});

// Start the game
initializeGame().then(() => {
    setupAutoSave();
    console.log('Game ready! Press F1 for controls.');
});