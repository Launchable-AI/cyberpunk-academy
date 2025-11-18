import Phaser from 'phaser';
import { TileExtractor } from '../systems/TileExtractor.js';
import { TilesetRegistry } from '../systems/TilesetRegistry.js';

/**
 * MapEditorScene - Visual map editor with AI-powered generation
 *
 * Features:
 * - Visual tileset palette
 * - Click to place tiles
 * - AI commands: "add a street", "create a building", etc.
 * - Export/import maps
 */
export default class MapEditorScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MapEditorScene' });

        // Editor state
        this.tileExtractor = null;
        this.tilesetRegistry = null;
        this.selectedTile = null;
        this.gridSize = 16; // pixels per tile
        this.mapWidth = 64; // tiles
        this.mapHeight = 48; // tiles
        this.mapData = []; // 2D array of placed tiles
        this.tileSprites = []; // Rendered tile sprites

        // UI state
        this.isPaletteOpen = true;
        this.isAIInputOpen = false;
    }

    preload() {
        // Load generated tilesets
        const tilesetIds = [
            'cyberpunk-streets-v1',
            'cyberpunk-buildings-v1',
            'seamless-asphalt-v1',
            'street-objects-v1'
        ];

        tilesetIds.forEach(id => {
            this.load.image(`tileset-${id}`, `assets/tilesets/generated/${id}.png`);
            this.load.json(`tileset-meta-${id}`, `assets/tilesets/generated/${id}.json`);
        });

        console.log('Loading tilesets for map editor...');
    }

    async create() {
        console.log('🎨 Map Editor initialized');

        // Initialize tileset system
        await this.initializeTilesets();

        // Initialize empty map
        this.initializeMap();

        // Create UI
        this.createGrid();
        this.createTilePalette();
        this.createToolbar();
        this.createAICommandInput();
        this.createInstructions();

        // Setup input
        this.setupInput();
    }

    async initializeTilesets() {
        this.tileExtractor = new TileExtractor(this);
        this.tilesetRegistry = new TilesetRegistry();

        const tilesetIds = ['cyberpunk-streets-v1', 'cyberpunk-buildings-v1'];

        for (const id of tilesetIds) {
            try {
                const tileset = await this.tileExtractor.processTileset(id);
                this.tilesetRegistry.registerTileset(tileset);
            } catch (error) {
                console.error(`Failed to process tileset ${id}:`, error);
            }
        }

        console.log('✓ Tilesets loaded:', this.tilesetRegistry.getStats());
    }

    initializeMap() {
        // Create empty 2D array
        this.mapData = [];
        for (let y = 0; y < this.mapHeight; y++) {
            this.mapData[y] = [];
            for (let x = 0; x < this.mapWidth; x++) {
                this.mapData[y][x] = null;
            }
        }

        // Create sprite grid
        this.tileSprites = [];
        for (let y = 0; y < this.mapHeight; y++) {
            this.tileSprites[y] = [];
            for (let x = 0; x < this.mapWidth; x++) {
                this.tileSprites[y][x] = null;
            }
        }
    }

    createGrid() {
        // Draw grid lines
        const graphics = this.add.graphics();
        graphics.lineStyle(1, 0x333333, 0.3);

        // Vertical lines
        for (let x = 0; x <= this.mapWidth; x++) {
            graphics.lineBetween(
                x * this.gridSize,
                0,
                x * this.gridSize,
                this.mapHeight * this.gridSize
            );
        }

        // Horizontal lines
        for (let y = 0; y <= this.mapHeight; y++) {
            graphics.lineBetween(
                0,
                y * this.gridSize,
                this.mapWidth * this.gridSize,
                y * this.gridSize
            );
        }

        graphics.setDepth(-10);
    }

    createTilePalette() {
        const paletteX = this.mapWidth * this.gridSize + 20;
        const paletteY = 20;
        const paletteWidth = 300;

        // Palette background
        const bg = this.add.rectangle(
            paletteX,
            paletteY,
            paletteWidth,
            600,
            0x1a1a1a,
            0.95
        );
        bg.setOrigin(0, 0);
        bg.setDepth(1000);
        bg.setScrollFactor(0);

        // Title
        const title = this.add.text(paletteX + 10, paletteY + 10, 'Tile Palette', {
            font: 'bold 18px Arial',
            fill: '#00ffff'
        });
        title.setDepth(1001);
        title.setScrollFactor(0);

        // Get all tiles and display them
        const allTiles = this.tilesetRegistry.allTiles;
        let offsetY = 50;
        let offsetX = 10;
        const tileDisplaySize = 32;
        const tilesPerRow = Math.floor((paletteWidth - 20) / (tileDisplaySize + 5));

        allTiles.forEach((tile, index) => {
            if (!this.textures.exists(tile.textureKey)) return;

            const row = Math.floor(index / tilesPerRow);
            const col = index % tilesPerRow;

            const x = paletteX + offsetX + (col * (tileDisplaySize + 5));
            const y = paletteY + offsetY + (row * (tileDisplaySize + 5));

            // Create tile preview
            const sprite = this.add.sprite(x, y, tile.textureKey, tile.frameKey);
            sprite.setOrigin(0, 0);
            sprite.setDisplaySize(tileDisplaySize, tileDisplaySize);
            sprite.setDepth(1001);
            sprite.setScrollFactor(0);
            sprite.setInteractive();

            // Click to select
            sprite.on('pointerdown', () => {
                this.selectTile(tile, sprite);
            });

            // Hover effect
            sprite.on('pointerover', () => {
                sprite.setTint(0xffff00);
            });

            sprite.on('pointerout', () => {
                if (this.selectedTile !== tile) {
                    sprite.clearTint();
                }
            });

            // Store reference
            sprite.tileData = tile;
        });
    }

    selectTile(tile, sprite) {
        // Clear previous selection
        this.children.list.forEach(child => {
            if (child.tileData && child !== sprite) {
                child.clearTint();
            }
        });

        // Highlight selected
        sprite.setTint(0x00ff00);
        this.selectedTile = tile;

        console.log('Selected tile:', tile.id, 'from', tile.tilesetId);
    }

    createToolbar() {
        const toolbarY = this.cameras.main.height - 60;

        // Toolbar background
        const bg = this.add.rectangle(
            0,
            toolbarY,
            this.cameras.main.width,
            60,
            0x1a1a1a,
            0.95
        );
        bg.setOrigin(0, 0);
        bg.setDepth(1000);
        bg.setScrollFactor(0);

        // Buttons
        const buttonData = [
            { text: 'Clear Map', x: 20, action: () => this.clearMap() },
            { text: 'Export', x: 150, action: () => this.exportMap() },
            { text: 'Import', x: 250, action: () => this.importMap() },
            { text: 'AI Generate', x: 350, action: () => this.toggleAIInput() },
            { text: 'Return to Game', x: 500, action: () => this.returnToGame() }
        ];

        buttonData.forEach(btn => {
            const button = this.add.text(btn.x, toolbarY + 20, btn.text, {
                font: '16px Arial',
                fill: '#ffffff',
                backgroundColor: '#333333',
                padding: { x: 10, y: 5 }
            });
            button.setDepth(1001);
            button.setScrollFactor(0);
            button.setInteractive();
            button.on('pointerdown', btn.action);
            button.on('pointerover', () => button.setStyle({ backgroundColor: '#555555' }));
            button.on('pointerout', () => button.setStyle({ backgroundColor: '#333333' }));
        });
    }

    createAICommandInput() {
        const inputY = this.cameras.main.height - 150;

        // Input container (initially hidden)
        this.aiInputContainer = this.add.container(0, inputY);
        this.aiInputContainer.setDepth(2000);
        this.aiInputContainer.setScrollFactor(0);
        this.aiInputContainer.setVisible(false);

        // Background
        const bg = this.add.rectangle(0, 0, this.cameras.main.width, 80, 0x000000, 0.9);
        bg.setOrigin(0, 0);

        // Label
        const label = this.add.text(20, 10, 'AI Command (e.g., "add a street", "create a 5x5 building"):', {
            font: '14px Arial',
            fill: '#00ffff'
        });

        // Input field (using HTML DOM element)
        this.aiInputField = document.createElement('input');
        this.aiInputField.type = 'text';
        this.aiInputField.style.position = 'absolute';
        this.aiInputField.style.left = '20px';
        this.aiInputField.style.top = `${inputY + 35}px`;
        this.aiInputField.style.width = '600px';
        this.aiInputField.style.padding = '8px';
        this.aiInputField.style.fontSize = '16px';
        this.aiInputField.style.backgroundColor = '#222';
        this.aiInputField.style.color = '#fff';
        this.aiInputField.style.border = '1px solid #00ffff';
        this.aiInputField.style.display = 'none';
        document.body.appendChild(this.aiInputField);

        // Generate button
        const generateBtn = this.add.text(650, 35, 'Generate', {
            font: '16px Arial',
            fill: '#ffffff',
            backgroundColor: '#00ff00',
            padding: { x: 15, y: 8 }
        });
        generateBtn.setInteractive();
        generateBtn.on('pointerdown', () => this.executeAICommand());

        this.aiInputContainer.add([bg, label, generateBtn]);

        // Enter key to submit
        this.aiInputField.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                this.executeAICommand();
            }
        });
    }

    toggleAIInput() {
        this.isAIInputOpen = !this.isAIInputOpen;
        this.aiInputContainer.setVisible(this.isAIInputOpen);
        this.aiInputField.style.display = this.isAIInputOpen ? 'block' : 'none';

        if (this.isAIInputOpen) {
            this.aiInputField.focus();
        }
    }

    async executeAICommand() {
        const command = this.aiInputField.value.trim();
        if (!command) return;

        console.log('Executing AI command:', command);

        // Show loading
        const loadingText = this.add.text(
            this.cameras.main.width / 2,
            this.cameras.main.height / 2,
            'AI is generating...',
            {
                font: 'bold 24px Arial',
                fill: '#00ffff',
                backgroundColor: '#000000',
                padding: { x: 20, y: 10 }
            }
        );
        loadingText.setOrigin(0.5);
        loadingText.setDepth(3000);
        loadingText.setScrollFactor(0);

        try {
            // Call AI service to interpret command and generate tiles
            const result = await this.generateWithAI(command);

            // Apply generated tiles to map
            this.applyAIGeneration(result);

            this.aiInputField.value = '';
            this.toggleAIInput();
        } catch (error) {
            console.error('AI generation failed:', error);
            alert('AI generation failed: ' + error.message);
        }

        loadingText.destroy();
    }

    async generateWithAI(command) {
        // Call OpenRouter API to interpret command
        const response = await fetch('/.netlify/functions/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: [{
                    role: 'user',
                    content: `You are a map generation assistant. The user wants to modify a ${this.mapWidth}x${this.mapHeight} tile grid.

Available tile types: road, sidewalk, building, grate, neon-accent, window, roof, vent

User command: "${command}"

Generate a JSON response with tile placements. Format:
{
  "tiles": [
    {"x": 0, "y": 0, "type": "road"},
    {"x": 1, "y": 0, "type": "road"}
  ],
  "description": "Brief description of what was generated"
}

Only return valid JSON, no other text.`
                }],
                stream: false
            })
        });

        const data = await response.json();
        const content = data.choices[0].message.content;

        // Parse JSON from response
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('AI did not return valid JSON');
        }

        return JSON.parse(jsonMatch[0]);
    }

    applyAIGeneration(result) {
        console.log('Applying AI generation:', result.description);

        result.tiles.forEach(({ x, y, type }) => {
            if (x >= 0 && x < this.mapWidth && y >= 0 && y < this.mapHeight) {
                const tile = this.tilesetRegistry.getRandomTileByType(type);
                if (tile) {
                    this.placeTileAt(x, y, tile);
                }
            }
        });
    }

    createInstructions() {
        const instructions = this.add.text(20, 20, [
            'Map Editor - Instructions:',
            '• Click tiles in palette (right) to select',
            '• Click on grid to place tiles',
            '• Use AI Generate for smart commands',
            '• Export/Import to save your work'
        ], {
            font: '12px Arial',
            fill: '#ffff00',
            backgroundColor: '#000000',
            padding: { x: 10, y: 5 }
        });
        instructions.setDepth(1002);
        instructions.setScrollFactor(0);
    }

    setupInput() {
        // Click on grid to place tiles
        this.input.on('pointerdown', (pointer) => {
            if (!this.selectedTile) return;

            // Convert pointer to grid coordinates
            const gridX = Math.floor((pointer.x + this.cameras.main.scrollX) / this.gridSize);
            const gridY = Math.floor((pointer.y + this.cameras.main.scrollY) / this.gridSize);

            if (gridX >= 0 && gridX < this.mapWidth && gridY >= 0 && gridY < this.mapHeight) {
                this.placeTileAt(gridX, gridY, this.selectedTile);
            }
        });

        // Camera controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.cameras.main.setZoom(1.5);
    }

    placeTileAt(gridX, gridY, tile) {
        // Remove existing tile if any
        if (this.tileSprites[gridY][gridX]) {
            this.tileSprites[gridY][gridX].destroy();
        }

        // Create new tile sprite
        if (this.textures.exists(tile.textureKey)) {
            const sprite = this.add.sprite(
                gridX * this.gridSize,
                gridY * this.gridSize,
                tile.textureKey,
                tile.frameKey
            );
            sprite.setOrigin(0, 0);
            sprite.setDisplaySize(this.gridSize, this.gridSize);
            sprite.setDepth(0);

            this.tileSprites[gridY][gridX] = sprite;
            this.mapData[gridY][gridX] = {
                tilesetId: tile.tilesetId,
                tileId: tile.id,
                terrainType: tile.terrainType
            };
        }
    }

    update() {
        // Camera panning with arrow keys
        const speed = 5;
        if (this.cursors.left.isDown) {
            this.cameras.main.scrollX -= speed;
        }
        if (this.cursors.right.isDown) {
            this.cameras.main.scrollX += speed;
        }
        if (this.cursors.up.isDown) {
            this.cameras.main.scrollY -= speed;
        }
        if (this.cursors.down.isDown) {
            this.cameras.main.scrollY += speed;
        }
    }

    clearMap() {
        if (!confirm('Clear entire map?')) return;

        // Destroy all tile sprites
        this.tileSprites.forEach(row => {
            row.forEach(sprite => {
                if (sprite) sprite.destroy();
            });
        });

        // Reset data
        this.initializeMap();
        console.log('Map cleared');
    }

    exportMap() {
        const mapJson = {
            width: this.mapWidth,
            height: this.mapHeight,
            tiles: []
        };

        for (let y = 0; y < this.mapHeight; y++) {
            for (let x = 0; x < this.mapWidth; x++) {
                if (this.mapData[y][x]) {
                    mapJson.tiles.push({
                        x,
                        y,
                        ...this.mapData[y][x]
                    });
                }
            }
        }

        const json = JSON.stringify(mapJson, null, 2);

        // Download as file
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `map_${Date.now()}.json`;
        a.click();

        console.log('Map exported');
    }

    importMap() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const mapJson = JSON.parse(event.target.result);
                    this.loadMapFromJson(mapJson);
                } catch (error) {
                    alert('Failed to import map: ' + error.message);
                }
            };
            reader.readAsText(file);
        };
        input.click();
    }

    loadMapFromJson(mapJson) {
        this.clearMap();

        mapJson.tiles.forEach(({ x, y, tilesetId, tileId, terrainType }) => {
            const tile = this.tilesetRegistry.getTile(tilesetId, tileId);
            if (tile) {
                this.placeTileAt(x, y, tile);
            }
        });

        console.log('Map imported:', mapJson.tiles.length, 'tiles');
    }

    returnToGame() {
        // Clean up DOM element
        if (this.aiInputField) {
            this.aiInputField.remove();
        }

        // Return to game scene
        this.scene.start('GameScene');
    }
}
