# Hacker Academy

A cyberpunk-themed 2D top-down RPG built with Phaser.js that combines game development with cybersecurity education. Players take on the role of a hacktavist learning to fight corporate surveillance in a dystopian future.

![Screenshot](public/assets/screenshot.png)

## Features

- **Dialogue System** - Dynamic NPC conversations powered by LLM (OpenRouter)
- **Quest System** - Multi-stage missions with objectives and rewards
- **Terminal Emulator** - In-game terminal for hacking challenges
- **Skill Tree** - Character progression and ability unlocks
- **AI Asset Generation** - Character sprites and scenes generated via Replicate/PixelLab
- **Scene Builder Tools** - Web-based tools for creating game content

## Tech Stack

- **Game Engine**: Phaser.js 3.90
- **Build Tool**: Vite 6.4
- **Backend**: Express.js 5
- **LLM Integration**: OpenRouter API
- **Asset Generation**: Replicate API, PixelLab MCP
- **Terminal**: xterm.js

## Getting Started

### Prerequisites

- Node.js v18+
- npm

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/hacker-academy.git
cd hacker-academy

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local
```

### API Keys

You'll need API keys for full functionality:

1. **OpenRouter** (required for NPC dialogue)
   - Sign up at [openrouter.ai](https://openrouter.ai)
   - Add credits and create an API key
   - Add to `.env.local`: `OPENROUTER_API_KEY=sk-or-v1-...`

2. **Replicate** (optional, for asset generation)
   - Sign up at [replicate.com](https://replicate.com)
   - Create an API token
   - Add to `.env.local`: `REPLICATE_API_KEY=r8_...`

### Running the Game

```bash
# Development (frontend + backend)
npm run dev:all

# Or run separately:
npm run dev        # Frontend only (port 5173)
npm run server     # Backend only (port 3001)
```

Open `http://localhost:5173` in your browser.

### Building for Production

```bash
npm run build
npm run preview
```

## Project Structure

```
hacker_academy/
├── src/
│   ├── scenes/          # Phaser game scenes
│   ├── systems/         # Game logic (quests, dialogue, story)
│   ├── ui/              # UI components (dialogue box, terminal, menus)
│   ├── services/        # API integrations
│   └── data/            # Static game data (characters, quests)
├── server/              # Express backend
├── public/assets/       # Game assets (sprites, tilesets, scenes)
├── scripts/             # Character creation pipeline
├── config/              # Prompt templates
└── *.html               # Builder tools (scene, character, world)
```

## Controls

- **WASD / Arrow Keys** - Move character
- **E** - Interact with NPCs
- **Enter** - Advance dialogue
- **Escape** - Close menus

## Builder Tools

The project includes web-based tools for content creation:

- `build.html` - Main build hub
- `character-creator.html` - Generate character sprites
- `scene-generator.html` - Create game scenes
- `world-builder.html` - Design world layouts

## Configuration

Environment variables (`.env.local`):

| Variable | Description | Required |
|----------|-------------|----------|
| `OPENROUTER_API_KEY` | OpenRouter API key for LLM | Yes |
| `REPLICATE_API_KEY` | Replicate API key for image gen | No |
| `OPENROUTER_MODEL` | LLM model (default: nemotron) | No |
| `PORT` | Backend port (default: 3001) | No |
| `VITE_API_URL` | API endpoint for frontend | No |

## Development

This is an educational demo project. The codebase demonstrates:

- Phaser.js game architecture
- LLM integration for dynamic dialogue
- Procedural asset generation
- Quest and progression systems

## License

ISC

## Credits

- **Game Engine**: [Phaser.js](https://phaser.io)
- **LLM API**: [OpenRouter](https://openrouter.ai)
- **Asset Generation**: [Replicate](https://replicate.com), [PixelLab](https://pixellab.ai)
- **Terminal**: [xterm.js](https://xtermjs.org)
