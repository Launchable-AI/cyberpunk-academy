# Procedural Map Generation System Design

## Overview

A procedural map generation system for Hacker Academy that:
- Uses Replicate AI to generate tileset images and textures
- Derives individual tiles from generated images
- Creates infinite, walkable worlds using chunk-based streaming
- Maintains visual consistency and gameplay quality
- Can be extended to procedurally generate characters

---

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                    Procedural Map System                     │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────┐    ┌──────────────────┐              │
│  │ Image Generation │───▶│ Tile Extraction  │              │
│  │  (Replicate)     │    │   & Processing   │              │
│  └──────────────────┘    └──────────────────┘              │
│           │                       │                          │
│           ▼                       ▼                          │
│  ┌──────────────────┐    ┌──────────────────┐              │
│  │  Tileset Cache   │◀──▶│  Chunk Manager   │              │
│  │   & Registry     │    │  (Infinite Grid) │              │
│  └──────────────────┘    └──────────────────┘              │
│                                   │                          │
│                                   ▼                          │
│                          ┌──────────────────┐               │
│                          │ World Renderer   │               │
│                          │  (Phaser.js)     │               │
│                          └──────────────────┘               │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## Component Details

### 1. Image Generation (Replicate)

**Purpose**: Generate AI-based tileset images, textures, and terrain patterns

**Replicate Models to Consider**:

| Model | Use Case | Strengths |
|-------|----------|-----------|
| **Ideogram v3 Turbo** | Tileset generation | Fast, good at pixel art, already integrated |
| **Flux 1.1 Pro** | High-quality textures | Excellent detail, consistent style |
| **SDXL** | Versatile generation | Good balance of speed/quality |
| **Stable Diffusion 1.5** | Retro pixel art | Better for low-res pixel art styles |

**Recommended Approach**: Use **Ideogram v3 Turbo** (already integrated) with pixel art prompts

**Generation Strategies**:

#### Strategy A: Generate Complete Tilesets
```javascript
// Generate a full tileset image (e.g., 256x256px with 16x16 tiles in a grid)
const prompt = `
pixel art tileset, cyberpunk city, top-down view,
16x16 pixel tiles arranged in a grid,
including: asphalt road, concrete sidewalk, neon lights, buildings,
dark colors, purple and blue neon accents,
clean pixel art style, no blurring
`;
```

**Output**: Single image containing multiple tile variations in a grid layout

#### Strategy B: Generate Texture Sheets
```javascript
// Generate seamless textures that can be tiled
const prompt = `
seamless tileable texture, cyberpunk asphalt road, top-down view,
dark grey with white lane markings, subtle cracks and wear,
pixel art style, 64x64 pixels, perfectly tileable on all edges
`;
```

**Output**: Seamless texture that can be repeated infinitely

#### Strategy C: Generate Tile Variations
```javascript
// Generate variations of specific tile types for variety
const prompt = `
pixel art tile variations, cyberpunk street decorations,
top-down view, 32x32 pixels each,
4 variations: trash pile, oil stain, manhole cover, grate,
dark cyberpunk style, purple neon accents
`;
```

**Output**: Multiple tile variations for a single terrain type

**Script Structure** (based on existing `generate-portraits.js`):

```javascript
// scripts/generate-tilesets.js
import Replicate from 'replicate';

const tilesetDefinitions = [
  {
    name: 'cyberpunk-streets',
    type: 'tileset', // 'tileset' | 'texture' | 'variations'
    size: { width: 256, height: 256 },
    tileSize: 16,
    prompt: '...',
    outputPath: 'public/assets/tilesets/generated/'
  },
  // ... more definitions
];

async function generateTileset(definition) {
  const output = await replicate.run("ideogram-ai/ideogram-v3-turbo", {
    input: {
      prompt: definition.prompt,
      aspect_ratio: "1:1",
      resolution: `${definition.size.width}x${definition.size.height}`,
      style_type: "general"
    }
  });

  // Download and save
  await downloadImage(output[0], definition.outputPath);

  // Generate metadata
  await saveMetadata(definition);
}
```

---

### 2. Tile Extraction & Processing

**Purpose**: Convert generated images into usable tile data for the game engine

**Processing Pipeline**:

```javascript
// src/systems/TileExtractor.js

class TileExtractor {
  /**
   * Extract individual tiles from a tileset image
   * @param {Image} tilesetImage - Generated tileset image
   * @param {Object} config - { tileWidth, tileHeight, columns, rows }
   * @returns {Array<TileData>} Array of extracted tiles with metadata
   */
  extractTiles(tilesetImage, config) {
    const tiles = [];

    for (let row = 0; row < config.rows; row++) {
      for (let col = 0; col < config.columns; col++) {
        const tile = {
          id: `tile_${row}_${col}`,
          x: col * config.tileWidth,
          y: row * config.tileHeight,
          width: config.tileWidth,
          height: config.tileHeight,
          // Analyze tile properties
          walkable: this.isWalkable(tilesetImage, col, row, config),
          terrainType: this.detectTerrainType(tilesetImage, col, row, config),
          edgeData: this.extractEdgeData(tilesetImage, col, row, config)
        };

        tiles.push(tile);
      }
    }

    return tiles;
  }

  /**
   * Detect if tile is walkable by analyzing pixel data
   */
  isWalkable(image, col, row, config) {
    // Analyze color patterns, alpha channel, or use predefined rules
    // E.g., road tiles = walkable, building tiles = blocked
    const averageColor = this.getAverageColor(image, col, row, config);

    // Dark tiles (roads) are walkable, bright tiles (buildings) are not
    const brightness = (averageColor.r + averageColor.g + averageColor.b) / 3;
    return brightness < 128; // Threshold for walkability
  }

  /**
   * Detect terrain type for autotiling and transitions
   */
  detectTerrainType(image, col, row, config) {
    // Analyze color, pattern, or use position in tileset
    const color = this.getAverageColor(image, col, row, config);

    // Color-based classification
    if (color.b > 150 && color.r < 100) return 'neon-blue';
    if (color.r < 80 && color.g < 80 && color.b < 80) return 'asphalt';
    if (color.r > 120 && color.g > 120) return 'concrete';

    return 'unknown';
  }

  /**
   * Extract edge pixel data for seamless tiling
   */
  extractEdgeData(image, col, row, config) {
    // Get edge pixels for matching adjacent tiles
    const edges = {
      top: [],
      right: [],
      bottom: [],
      left: []
    };

    // Sample edge pixels for later matching/blending
    // Useful for procedural tile selection

    return edges;
  }
}
```

**Auto-Classification Strategy**:

1. **Position-Based**: Tiles in certain grid positions have predefined types
2. **Color-Based**: Analyze average color to determine terrain type
3. **Pattern-Based**: Use computer vision to detect features (edges, corners, centers)
4. **Manual Metadata**: Provide JSON metadata alongside generated images

**Example Metadata**:

```json
{
  "tileset": "cyberpunk-streets-v1",
  "generatedAt": "2025-11-17T10:30:00Z",
  "replicateModel": "ideogram-ai/ideogram-v3-turbo",
  "tileSize": 16,
  "gridSize": { "columns": 16, "rows": 16 },
  "tiles": [
    {
      "id": "tile_0_0",
      "position": { "x": 0, "y": 0 },
      "type": "asphalt-road",
      "walkable": true,
      "properties": {
        "speedModifier": 1.0,
        "soundType": "asphalt"
      }
    },
    {
      "id": "tile_0_1",
      "type": "concrete-sidewalk",
      "walkable": true,
      "properties": {
        "speedModifier": 1.0,
        "soundType": "concrete"
      }
    }
  ]
}
```

---

### 3. Tileset Cache & Registry

**Purpose**: Manage generated tilesets, enable reuse, and track versions

```javascript
// src/systems/TilesetRegistry.js

class TilesetRegistry {
  constructor() {
    this.tilesets = new Map();
    this.loadFromStorage();
  }

  /**
   * Register a generated tileset
   */
  async registerTileset(tilesetData) {
    const id = this.generateId(tilesetData);

    const entry = {
      id,
      name: tilesetData.name,
      imagePath: tilesetData.imagePath,
      metadata: tilesetData.metadata,
      tiles: tilesetData.tiles,
      createdAt: Date.now(),
      version: tilesetData.version || 1,
      // For reproducibility
      seed: tilesetData.seed,
      replicatePrompt: tilesetData.prompt,
      replicateModel: tilesetData.model
    };

    this.tilesets.set(id, entry);
    await this.saveToStorage();

    return id;
  }

  /**
   * Get tileset by ID
   */
  getTileset(id) {
    return this.tilesets.get(id);
  }

  /**
   * Get tileset by terrain type (for procedural selection)
   */
  getTilesetsByType(terrainType) {
    return Array.from(this.tilesets.values())
      .filter(ts => ts.metadata.terrainType === terrainType);
  }

  /**
   * Cache management
   */
  async loadFromStorage() {
    // Load from localStorage or IndexedDB for persistence
    const cached = localStorage.getItem('tileset-registry');
    if (cached) {
      const data = JSON.parse(cached);
      this.tilesets = new Map(Object.entries(data));
    }
  }

  async saveToStorage() {
    const data = Object.fromEntries(this.tilesets);
    localStorage.setItem('tileset-registry', JSON.stringify(data));
  }
}
```

**Storage Strategy**:

- **In-Memory**: Fast access for active game session
- **LocalStorage**: Persist tileset metadata between sessions
- **IndexedDB**: Store actual image data for offline use (optional)
- **CDN/Server**: Host generated tilesets for production deployment

---

### 4. Chunk Manager (Infinite Grid)

**Purpose**: Generate and manage world chunks dynamically as player moves

**Chunk System Architecture**:

```
World divided into chunks (e.g., 32x32 tiles per chunk)

  Chunk (-1, -1)  │  Chunk (0, -1)  │  Chunk (1, -1)
──────────────────┼──────────────────┼─────────────────
  Chunk (-1, 0)   │  Chunk (0, 0)    │  Chunk (1, 0)
                  │   [PLAYER]       │
──────────────────┼──────────────────┼─────────────────
  Chunk (-1, 1)   │  Chunk (0, 1)    │  Chunk (1, 1)
```

**Chunk Generation**:

```javascript
// src/systems/ChunkManager.js

class ChunkManager {
  constructor(scene, config) {
    this.scene = scene;
    this.chunkSize = config.chunkSize || 32; // tiles per chunk
    this.tileSize = config.tileSize || 16; // pixels per tile
    this.viewDistance = config.viewDistance || 2; // chunks around player

    this.chunks = new Map(); // Map<chunkKey, ChunkData>
    this.tilesetRegistry = new TilesetRegistry();
    this.noiseGenerator = new SimplexNoise(config.seed || 12345);
  }

  /**
   * Generate chunk key from world position
   */
  getChunkKey(chunkX, chunkY) {
    return `${chunkX},${chunkY}`;
  }

  /**
   * Get chunk coordinates from world position
   */
  worldToChunk(worldX, worldY) {
    return {
      chunkX: Math.floor(worldX / (this.chunkSize * this.tileSize)),
      chunkY: Math.floor(worldY / (this.chunkSize * this.tileSize))
    };
  }

  /**
   * Update visible chunks based on player position
   */
  update(playerX, playerY) {
    const playerChunk = this.worldToChunk(playerX, playerY);
    const chunksToLoad = new Set();
    const chunksToUnload = new Set();

    // Determine which chunks should be loaded
    for (let dx = -this.viewDistance; dx <= this.viewDistance; dx++) {
      for (let dy = -this.viewDistance; dy <= this.viewDistance; dy++) {
        const chunkX = playerChunk.chunkX + dx;
        const chunkY = playerChunk.chunkY + dy;
        const key = this.getChunkKey(chunkX, chunkY);

        chunksToLoad.add(key);
      }
    }

    // Unload distant chunks
    for (const [key, chunk] of this.chunks) {
      if (!chunksToLoad.has(key)) {
        chunksToUnload.add(key);
      }
    }

    // Load new chunks
    for (const key of chunksToLoad) {
      if (!this.chunks.has(key)) {
        const [chunkX, chunkY] = key.split(',').map(Number);
        this.loadChunk(chunkX, chunkY);
      }
    }

    // Unload old chunks
    for (const key of chunksToUnload) {
      this.unloadChunk(key);
    }
  }

  /**
   * Generate and load a chunk
   */
  async loadChunk(chunkX, chunkY) {
    const key = this.getChunkKey(chunkX, chunkY);

    // Check if chunk exists in storage (for persistence)
    const saved = await this.loadChunkFromStorage(key);
    if (saved) {
      this.chunks.set(key, saved);
      this.renderChunk(saved);
      return;
    }

    // Generate new chunk procedurally
    const chunkData = this.generateChunk(chunkX, chunkY);
    this.chunks.set(key, chunkData);

    // Save for future sessions
    await this.saveChunkToStorage(key, chunkData);

    // Render in Phaser
    this.renderChunk(chunkData);
  }

  /**
   * Procedurally generate chunk terrain
   */
  generateChunk(chunkX, chunkY) {
    const tiles = [];

    for (let y = 0; y < this.chunkSize; y++) {
      for (let x = 0; x < this.chunkSize; x++) {
        // World coordinates
        const worldX = chunkX * this.chunkSize + x;
        const worldY = chunkY * this.chunkSize + y;

        // Use noise to determine terrain type
        const noiseValue = this.noiseGenerator.noise2D(
          worldX * 0.05,  // Scale for variation
          worldY * 0.05
        );

        // Map noise to terrain types
        const tile = this.selectTileFromNoise(noiseValue, worldX, worldY);

        tiles.push({
          x: worldX,
          y: worldY,
          localX: x,
          localY: y,
          ...tile
        });
      }
    }

    return {
      chunkX,
      chunkY,
      key: this.getChunkKey(chunkX, chunkY),
      tiles,
      container: null, // Phaser container for rendering
      generated: Date.now()
    };
  }

  /**
   * Select appropriate tile based on noise value
   */
  selectTileFromNoise(noiseValue, worldX, worldY) {
    // Noise ranges: -1 to 1

    // Create road grid pattern
    const gridSize = 10;
    const isRoadX = Math.abs(worldX % gridSize) < 2;
    const isRoadY = Math.abs(worldY % gridSize) < 2;

    if (isRoadX || isRoadY) {
      // Road tile
      return {
        tilesetId: 'cyberpunk-streets',
        tileId: 'asphalt-road',
        walkable: true,
        terrainType: 'road'
      };
    } else {
      // Building/sidewalk
      if (noiseValue > 0.3) {
        // Building
        return {
          tilesetId: 'cyberpunk-buildings',
          tileId: 'building-dark',
          walkable: false,
          terrainType: 'building'
        };
      } else {
        // Sidewalk
        return {
          tilesetId: 'cyberpunk-streets',
          tileId: 'concrete-sidewalk',
          walkable: true,
          terrainType: 'sidewalk'
        };
      }
    }
  }

  /**
   * Render chunk in Phaser scene
   */
  renderChunk(chunkData) {
    const container = this.scene.add.container();

    chunkData.tiles.forEach(tile => {
      const tileset = this.tilesetRegistry.getTileset(tile.tilesetId);
      const tileInfo = tileset.tiles.find(t => t.id === tile.tileId);

      // Create sprite for this tile
      const sprite = this.scene.add.sprite(
        tile.x * this.tileSize,
        tile.y * this.tileSize,
        tileset.name
      );

      // Crop to specific tile if needed
      if (tileInfo) {
        sprite.setCrop(
          tileInfo.x,
          tileInfo.y,
          tileInfo.width,
          tileInfo.height
        );
      }

      sprite.setOrigin(0, 0);
      container.add(sprite);

      // Add collision if not walkable
      if (!tile.walkable) {
        // Create collision body (depends on your physics system)
        // this.scene.physics.add.existing(sprite, true); // static body
      }
    });

    chunkData.container = container;
  }

  /**
   * Unload and clean up chunk
   */
  unloadChunk(key) {
    const chunk = this.chunks.get(key);
    if (!chunk) return;

    // Destroy Phaser container and all sprites
    if (chunk.container) {
      chunk.container.destroy(true);
    }

    this.chunks.delete(key);
  }

  /**
   * Persistence (optional - for saved worlds)
   */
  async saveChunkToStorage(key, chunkData) {
    // Save to IndexedDB for persistent worlds
    // Or skip for fully procedural (regenerate on demand)
    const compressed = {
      key: chunkData.key,
      chunkX: chunkData.chunkX,
      chunkY: chunkData.chunkY,
      tiles: chunkData.tiles.map(t => ({
        x: t.localX,
        y: t.localY,
        tilesetId: t.tilesetId,
        tileId: t.tileId
      }))
    };

    localStorage.setItem(`chunk_${key}`, JSON.stringify(compressed));
  }

  async loadChunkFromStorage(key) {
    const data = localStorage.getItem(`chunk_${key}`);
    if (!data) return null;

    const compressed = JSON.parse(data);

    // Reconstruct chunk data
    const tiles = compressed.tiles.map(t => {
      const worldX = compressed.chunkX * this.chunkSize + t.x;
      const worldY = compressed.chunkY * this.chunkSize + t.y;

      const tileset = this.tilesetRegistry.getTileset(t.tilesetId);
      const tileInfo = tileset.tiles.find(tile => tile.id === t.tileId);

      return {
        x: worldX,
        y: worldY,
        localX: t.x,
        localY: t.y,
        tilesetId: t.tilesetId,
        tileId: t.tileId,
        walkable: tileInfo?.walkable ?? true,
        terrainType: tileInfo?.terrainType ?? 'unknown'
      };
    });

    return {
      chunkX: compressed.chunkX,
      chunkY: compressed.chunkY,
      key: compressed.key,
      tiles,
      container: null
    };
  }
}
```

---

### 5. World Renderer (Phaser Integration)

**Purpose**: Integrate chunk system with existing Phaser.js game scene

**Integration with GameScene.js**:

```javascript
// src/scenes/GameScene.js

import { ChunkManager } from '../systems/ChunkManager.js';

class GameScene extends Phaser.Scene {
  create() {
    // Initialize chunk manager
    this.chunkManager = new ChunkManager(this, {
      chunkSize: 32,        // 32x32 tiles per chunk
      tileSize: 16,         // 16x16 pixels per tile
      viewDistance: 2,      // Load 2 chunks in each direction
      seed: 12345           // Reproducible world seed
    });

    // Initial load around spawn point
    this.chunkManager.update(this.player.x, this.player.y);
  }

  update(time, delta) {
    // Update chunks based on player position
    this.chunkManager.update(this.player.x, this.player.y);

    // ... rest of game update logic
  }
}
```

**Performance Optimization**:

1. **Spatial Hashing**: Only check nearby chunks for collisions
2. **Render Culling**: Phaser automatically culls off-screen sprites
3. **Chunk Pooling**: Reuse Phaser containers instead of destroying/creating
4. **Lazy Loading**: Load chunk data asynchronously without blocking gameplay
5. **Level of Detail**: Use simpler tiles for distant chunks (optional)

---

## Procedural Generation Strategies

### Noise-Based Generation

**Libraries**:
- `simplex-noise` - Smooth, organic patterns
- `noisejs` - Perlin/simplex noise
- Custom cellular automata

**Use Cases**:
- Terrain elevation (buildings vs roads)
- Biome distribution (tech district, slums, corporate zone)
- Object placement density
- Road network generation

**Example**:

```javascript
import { createNoise2D } from 'simplex-noise';

const noise2D = createNoise2D();

// Generate terrain
const terrainValue = noise2D(x * 0.1, y * 0.1); // -1 to 1

if (terrainValue > 0.5) {
  return 'building';
} else if (terrainValue > 0) {
  return 'sidewalk';
} else {
  return 'road';
}
```

### Grid-Based Generation

**Use Cases**:
- City street grids
- Building placement
- District boundaries

**Example**:

```javascript
// Create regular grid with variations
const blockSize = 10;
const isRoadX = (x % blockSize) < 2;
const isRoadY = (y % blockSize) < 2;

if (isRoadX || isRoadY) {
  return 'road';
} else {
  return 'building';
}
```

### Wave Function Collapse (Advanced)

**Use Cases**:
- Complex tile adjacency rules
- Realistic city layouts
- Interior room generation

**Library**: `wavefunctioncollapse` or custom implementation

**Example**:

```javascript
// Define tile adjacency rules
const rules = {
  'road-horizontal': {
    north: ['sidewalk', 'building'],
    south: ['sidewalk', 'building'],
    east: ['road-horizontal', 'road-intersection'],
    west: ['road-horizontal', 'road-intersection']
  },
  // ... more rules
};

// WFC algorithm generates valid tile placements
```

---

## Walkability & Collision System

### Collision Detection

**Approach**: Use tile metadata to determine walkable areas

```javascript
// In ChunkManager.renderChunk()

if (!tile.walkable) {
  // Add static collision body
  const body = this.scene.physics.add.staticGroup();
  body.create(
    tile.x * this.tileSize,
    tile.y * this.tileSize,
    null // No texture, invisible collision box
  ).setSize(this.tileSize, this.tileSize);

  this.scene.physics.add.collider(this.player, body);
}
```

### Pathfinding (for NPCs)

**Library**: `pathfinding` or `easystarjs`

**Integration**:

```javascript
import PF from 'pathfinding';

class ChunkManager {
  // Generate walkability grid for pathfinding
  getWalkabilityGrid(chunkX, chunkY) {
    const grid = new PF.Grid(this.chunkSize, this.chunkSize);

    const chunk = this.chunks.get(this.getChunkKey(chunkX, chunkY));

    chunk.tiles.forEach(tile => {
      if (!tile.walkable) {
        grid.setWalkableAt(tile.localX, tile.localY, false);
      }
    });

    return grid;
  }
}

// NPC pathfinding
const finder = new PF.AStarFinder();
const path = finder.findPath(startX, startY, endX, endY, grid);
```

---

## Infinite World Strategies

### Strategy 1: Fully Procedural (Recommended for Start)

**Characteristics**:
- No persistence - regenerate chunks on demand
- Use seed for reproducibility
- Lightweight, no storage required
- Same world every time with same seed

**Pros**:
- Simple implementation
- No storage/bandwidth costs
- Infinite worlds without data storage

**Cons**:
- Can't modify world (no player building/destruction)
- Must regenerate chunks every session

### Strategy 2: Hybrid (Procedural + Persistence)

**Characteristics**:
- Generate procedurally on first visit
- Save modifications to storage
- Load saved chunks, generate new ones

**Pros**:
- Supports player modifications
- Maintains world state
- Still infinite

**Cons**:
- Requires storage (IndexedDB, backend)
- More complex state management

### Strategy 3: Server-Side Generation

**Characteristics**:
- Server generates and stores world
- Client requests chunks via API
- Shared world for multiplayer

**Pros**:
- Shared persistent world
- Can use more powerful generation algorithms
- Easier to update/modify

**Cons**:
- Requires backend infrastructure
- Network latency
- Storage costs

**Recommendation**: Start with **Strategy 1** (Fully Procedural), migrate to **Strategy 2** if player building is needed.

---

## Integration with Existing System

### Migration Path

**Phase 1: Prototype** (Current → Procedural)
1. Create `generate-tilesets.js` script (based on `generate-portraits.js`)
2. Generate initial tileset using Replicate
3. Build `TileExtractor` to process generated image
4. Test with single static chunk

**Phase 2: Chunk System**
1. Implement `ChunkManager` with 3x3 chunk grid (27 chunks)
2. Replace `CityGenerator` with chunk-based generation
3. Add chunk loading/unloading based on player position
4. Test performance with movement

**Phase 3: Infinite World**
1. Expand to dynamic chunk distance
2. Add noise-based procedural generation
3. Implement persistence (optional)
4. Optimize rendering and memory

**Phase 4: Content Variety**
1. Generate multiple tileset variations
2. Add biome/district system
3. Procedural object placement (cars, signs, NPCs)
4. Interior generation

---

## File Structure

```
hacker_academy/
├── scripts/
│   ├── generate-portraits.js         # Existing
│   └── generate-tilesets.js          # NEW - Replicate tileset generation
├── src/
│   ├── systems/
│   │   ├── ChunkManager.js           # NEW - Infinite world chunks
│   │   ├── TileExtractor.js          # NEW - Process generated images
│   │   ├── TilesetRegistry.js        # NEW - Manage tilesets
│   │   └── ProceduralGenerator.js    # NEW - Noise/algorithm generation
│   ├── scenes/
│   │   └── GameScene.js              # MODIFY - Integrate ChunkManager
│   └── utils/
│       └── NoiseGenerator.js         # NEW - Simplex/Perlin noise wrapper
├── public/
│   └── assets/
│       └── tilesets/
│           └── generated/            # NEW - AI-generated tilesets
│               ├── cyberpunk-streets-v1.png
│               ├── cyberpunk-streets-v1.json
│               ├── cyberpunk-buildings-v1.png
│               └── cyberpunk-buildings-v1.json
└── Documentation/
    ├── PROCEDURAL_MAP_DESIGN.md      # This document
    └── TILESET_GENERATION_GUIDE.md   # NEW - How to generate tilesets
```

---

## Technical Requirements

### Dependencies

```json
{
  "dependencies": {
    "replicate": "^0.25.0",        // Already installed
    "simplex-noise": "^4.0.0",     // Noise generation
    "pathfinding": "^0.4.18"       // NPC pathfinding
  }
}
```

### Performance Targets

| Metric | Target | Notes |
|--------|--------|-------|
| Chunk Load Time | < 16ms | 60 FPS, non-blocking |
| Visible Chunks | 9-25 | 3x3 to 5x5 grid |
| Tiles per Chunk | 1024 | 32x32 tiles |
| Memory per Chunk | < 1MB | Sprites + metadata |
| Chunk Cache Size | 50-100 chunks | ~50-100 MB total |

---

## Future Extensions

### Character Generation

Use similar pipeline for procedural character generation:

1. **Replicate Generation**: Generate character sprite sheets
2. **Animation Extraction**: Extract directional frames
3. **NPC Spawning**: Place NPCs in chunks based on rules
4. **Variation System**: Multiple character types per archetype

**Example**:

```javascript
// Generate NPC character
const npcSpriteSheet = await replicate.run("ideogram-ai/ideogram-v3-turbo", {
  input: {
    prompt: "pixel art character sprite sheet, cyberpunk street vendor, 8 directions, walking animation, 48x48 pixels per frame, purple neon vest",
    aspect_ratio: "1:1"
  }
});

// Extract frames and add to NPC pool
```

### Biome/District System

Add different city zones with unique styles:

- **Corporate District**: Clean, bright, modern buildings
- **Tech Slums**: Dark, cluttered, neon signs
- **Industrial Zone**: Warehouses, pipes, smoke
- **Market District**: Stalls, crowds, colorful

Use noise octaves to blend biomes smoothly.

### Interior Spaces

Generate building interiors when player enters:

1. Detect door collision
2. Generate interior chunk (room layout)
3. Transition to interior scene
4. Use room-based procedural generation

---

## Cost Estimation

### Replicate API Costs

**Ideogram v3 Turbo**: ~$0.03 per image

**Initial Tileset Generation**:
- 5 terrain tilesets × $0.03 = $0.15
- 10 object variations × $0.03 = $0.30
- 5 building tilesets × $0.03 = $0.15
- **Total**: ~$0.60 for initial asset library

**Ongoing**: Minimal cost after initial generation (assets reused infinitely)

**Alternative**: Generate once, host assets, regenerate only when needed

---

## Open Questions

1. **Tileset Format**: Should we use Wang tiles, autotile rules, or simple tile grid?
2. **Persistence**: Save generated chunks or fully regenerate each session?
3. **Multiplayer**: Will this need to support shared worlds?
4. **Customization**: Allow players to modify terrain (dig, build)?
5. **Seed Control**: Let players input custom world seeds?

---

## Next Steps

1. ✅ Create this design document
2. Research Replicate models for pixel art tileset generation
3. Build `generate-tilesets.js` script
4. Implement `TileExtractor` for image processing
5. Create `ChunkManager` prototype with 3x3 grid
6. Test integration with existing `GameScene.js`
7. Optimize performance and add infinite expansion

---

## References

- [Replicate API Docs](https://replicate.com/docs)
- [Phaser 3 Tilemap Guide](https://phaser.io/tutorials/making-your-first-phaser-3-game/part9)
- [Simplex Noise](https://github.com/jwagner/simplex-noise.js)
- [Wave Function Collapse](https://github.com/mxgmn/WaveFunctionCollapse)
- [Procedural Content Generation Wiki](http://pcg.wikidot.com/)
