# Hacker Academy

A cyberpunk-themed 2D top-down RPG built with Phaser.js and powered by PixelLab AI for asset generation.

## Overview

Hacker Academy is a retro-styled, cyberpunk web-based game featuring:
- **Top-down perspective** with 8-directional character movement
- **Procedurally generated pixel art** using PixelLab AI
- **Wang tileset system** for seamless terrain transitions
- **Dynamic NPCs** with basic AI behaviors
- **Atmospheric cyberpunk night setting**

## Tech Stack

- **Game Engine**: Phaser.js 3.90
- **Build Tool**: Vite 6.4
- **Asset Generation**: PixelLab AI (MCP Server)
- **Language**: JavaScript (ES6 modules)

## Project Structure

```
hacker_academy/
├── src/
│   ├── assets/
│   │   ├── characters/         # Character sprites (8 directions each)
│   │   │   ├── player/
│   │   │   ├── corporate-worker/
│   │   │   └── street-vendor/
│   │   ├── tilesets/          # Wang tileset for streets
│   │   │   ├── street-tileset.png
│   │   │   └── street-tileset.json
│   │   └── objects/           # Map objects (signs, cars, etc.)
│   ├── scenes/
│   │   └── GameScene.js       # Main game scene
│   ├── AssetManager.js        # Asset loading & management
│   ├── WangTilesetLoader.js   # Wang tileset rendering
│   └── main.js                # Game initialization
├── index.html                  # Entry point
├── package.json
├── ASSETS.md                   # Asset tracking document
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The game will be available at `http://localhost:5174/`

### Building for Production

```bash
npm run build
npm run preview
```

## Controls

- **WASD** or **Arrow Keys**: Move player character
- The player character automatically faces the direction of movement with 8-directional sprites

## Game World

The initial world features:
- **Bustling cyberpunk street** at night time
- **Wet asphalt streets** with glowing reflections
- **Concrete sidewalks** with neon puddles
- **NPCs**: Corporate workers, street vendors
- **Environmental objects**: Neon signs, hovering cars

## Asset Generation

All visual assets were generated using **PixelLab AI**:

### Tileset
- 16-tile Wang tileset (16×16px per tile)
- Seamless terrain transitions between street and sidewalk
- Cyberpunk aesthetic with neon puddles and glowing effects

### Characters
- 8 directional views per character
- 48×48px canvas size
- Characters include:
  - Player: Cyberpunk hacker with neon blue hoodie
  - NPCs: Corporate worker, street vendor

### Map Objects
- Transparent PNG objects for easy compositing
- Neon RAMEN sign (64×64px)
- Cyberpunk hovering car (96×64px)

See `ASSETS.md` for complete asset tracking and IDs.

## Wang Tileset System

The game uses Wang tilesets for terrain rendering:
- **Corner-based autotiling** for seamless transitions
- **16 unique tiles** covering all terrain combinations
- Efficient rendering with Phaser's texture system

## Future Enhancements

- [ ] Add walking animations for characters
- [ ] Implement dialogue system
- [ ] Add interactive objects and NPCs
- [ ] Create interior scenes (buildings, shops)
- [ ] Add quest system
- [ ] Implement inventory and items
- [ ] Add sound effects and cyberpunk soundtrack
- [ ] Create more diverse map objects
- [ ] Implement day/night cycle
- [ ] Add particle effects (rain, neon glow, etc.)

## Development Notes

### Character System
- Characters use individual PNG files for each of 8 directions
- Direction is calculated based on movement angle
- Texture swapping happens dynamically during movement

### NPC AI
- Simple wandering behavior with random direction changes
- Future: Pathfinding, dialogue triggers, schedules

### Performance
- Wang tileset rendered as static container
- Character sprites update only when direction changes
- Optimized for 60 FPS on modern browsers

## License

ISC

## Credits

- **Asset Generation**: PixelLab AI (https://pixellab.ai)
- **Game Engine**: Phaser.js (https://phaser.io)
- **Build Tool**: Vite (https://vitejs.dev)
