# Design Document - Medieval Tower Defense

## Overview

Medieval Tower Defense to webowa gra strategiczna w czasie rzeczywistym zbudowana przy użyciu HTML5 Canvas, TypeScript i modularnej architektury. Gra wykorzystuje wzorzec Entity-Component-System (ECS) dla elastycznego zarządzania obiektami gry oraz implementuje zaawansowane algorytmy pathfinding i collision detection dla płynnej rozgrywki.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[Game Engine] --> B[Render System]
    A --> C[Game Logic]
    A --> D[Input Handler]
    A --> E[Audio Manager]
    
    C --> F[Entity Manager]
    C --> G[Wave Manager]
    C --> H[Resource Manager]
    C --> I[Tower Manager]
    
    F --> J[Enemies]
    F --> K[Towers]
    F --> L[Projectiles]
    
    B --> M[Canvas Renderer]
    B --> N[UI Renderer]
```

### Core Systems

1. **Game Engine**: Główna pętla gry zarządzająca wszystkimi systemami
2. **Entity Component System**: Elastyczne zarządzanie obiektami gry
3. **Render System**: Odpowiedzialny za rysowanie wszystkich elementów
4. **Physics System**: Obsługa kolizji i ruchu
5. **Audio System**: Zarządzanie dźwiękami i muzyką

## Components and Interfaces

### Core Interfaces

```typescript
interface GameEntity {
  id: string;
  position: Vector2D;
  components: Component[];
}

interface Component {
  type: ComponentType;
  update(deltaTime: number): void;
}

interface Vector2D {
  x: number;
  y: number;
}
```

### Game Entities

#### Tower System
```typescript
interface Tower extends GameEntity {
  type: TowerType;
  level: number;
  damage: number;
  range: number;
  attackSpeed: number;
  cost: ResourceCost;
  target: Enemy | null;
}

enum TowerType {
  ARCHER_TOWER = 'archer',
  CANNON_TOWER = 'cannon',
  MAGIC_TOWER = 'magic',
  BALLISTA_TOWER = 'ballista'
}
```

#### Enemy System
```typescript
interface Enemy extends GameEntity {
  type: EnemyType;
  health: number;
  maxHealth: number;
  speed: number;
  armor: number;
  reward: ResourceReward;
  pathIndex: number;
}

enum EnemyType {
  PEASANT = 'peasant',
  KNIGHT = 'knight',
  CAVALRY = 'cavalry',
  SIEGE_ENGINE = 'siege'
}
```

#### Resource System
```typescript
interface Resources {
  gold: number;
  wood: number;
  stone: number;
}

interface ResourceCost {
  gold?: number;
  wood?: number;
  stone?: number;
}
```

### Game State Management

```typescript
interface GameState {
  currentWave: number;
  playerHealth: number;
  resources: Resources;
  towers: Tower[];
  enemies: Enemy[];
  projectiles: Projectile[];
  gameStatus: GameStatus;
}

enum GameStatus {
  MENU = 'menu',
  PLAYING = 'playing',
  PAUSED = 'paused',
  GAME_OVER = 'game_over',
  VICTORY = 'victory'
}
```

## Data Models

### Map and Pathfinding

```typescript
interface GameMap {
  width: number;
  height: number;
  tileSize: number;
  tiles: Tile[][];
  paths: Path[];
  spawnPoints: Vector2D[];
  endPoints: Vector2D[];
}

interface Tile {
  type: TileType;
  walkable: boolean;
  buildable: boolean;
}

interface Path {
  waypoints: Vector2D[];
  difficulty: number;
}
```

### Wave Configuration

```typescript
interface Wave {
  number: number;
  enemies: WaveEnemy[];
  spawnDelay: number;
  reward: Resources;
}

interface WaveEnemy {
  type: EnemyType;
  count: number;
  spawnInterval: number;
  healthMultiplier: number;
  speedMultiplier: number;
}
```

## Error Handling

### Error Types
1. **Resource Errors**: Niewystarczające zasoby, nieprawidłowe koszty
2. **Placement Errors**: Nieprawidłowe umieszczenie wież
3. **Game State Errors**: Nieprawidłowe przejścia stanów gry
4. **Loading Errors**: Błędy ładowania zasobów graficznych/audio

### Error Handling Strategy
```typescript
interface GameError {
  type: ErrorType;
  message: string;
  recoverable: boolean;
}

class ErrorHandler {
  handleError(error: GameError): void;
  showUserMessage(message: string): void;
  logError(error: GameError): void;
}
```

## Testing Strategy

### Unit Testing
- **Entity Components**: Testowanie logiki komponentów
- **Game Logic**: Testowanie mechanik gry (damage calculation, resource management)
- **Pathfinding**: Testowanie algorytmów znajdowania ścieżki
- **Collision Detection**: Testowanie wykrywania kolizji

### Integration Testing
- **Game Loop**: Testowanie głównej pętli gry
- **Wave Management**: Testowanie spawning i zarządzania falami
- **Tower-Enemy Interactions**: Testowanie interakcji między wieżami a wrogami

### Performance Testing
- **Frame Rate**: Zapewnienie 60 FPS przy dużej liczbie jednostek
- **Memory Usage**: Monitoring zużycia pamięci
- **Load Testing**: Testowanie z maksymalną liczbą jednostek

### User Experience Testing
- **Responsiveness**: Testowanie responsywności interfejsu
- **Visual Feedback**: Testowanie animacji i efektów wizualnych
- **Audio Integration**: Testowanie synchronizacji dźwięków z akcjami

## Technical Implementation Details

### Rendering Pipeline
1. **Clear Canvas**: Wyczyszczenie poprzedniej klatki
2. **Background Rendering**: Rysowanie mapy i tła
3. **Entity Rendering**: Rysowanie wszystkich jednostek
4. **UI Rendering**: Rysowanie interfejsu użytkownika
5. **Effect Rendering**: Rysowanie efektów specjalnych

### Game Loop Structure
```typescript
class GameLoop {
  private lastTime: number = 0;
  
  update(currentTime: number): void {
    const deltaTime = currentTime - this.lastTime;
    
    // Update game logic
    this.updateEntities(deltaTime);
    this.updatePhysics(deltaTime);
    this.updateAI(deltaTime);
    
    // Render frame
    this.render();
    
    this.lastTime = currentTime;
    requestAnimationFrame(this.update.bind(this));
  }
}
```

### Performance Optimizations
- **Object Pooling**: Ponowne wykorzystanie obiektów pocisków i efektów
- **Spatial Partitioning**: Optymalizacja collision detection
- **Level of Detail**: Uproszczone renderowanie dla odległych obiektów
- **Batch Rendering**: Grupowanie podobnych operacji renderowania