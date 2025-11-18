/**
 * ChunkManager - Manage infinite procedural world chunks
 *
 * Generates, loads, and unloads world chunks dynamically based on player position.
 * Uses noise-based procedural generation for infinite worlds.
 */

import { createNoise2D } from 'simplex-noise';
import { TilesetRegistry } from './TilesetRegistry.js';
import { TileSemantics } from './TileSemantics.js';
import { BuildingGenerator } from './BuildingGenerator.js';
import { ObjectPlacer } from './ObjectPlacer.js';

export class ChunkManager {
    constructor(scene, config = {}) {
        this.scene = scene;

        // Configuration
        this.chunkSize = config.chunkSize || 32; // tiles per chunk
        this.tileSize = config.tileSize || 16; // pixels per tile
        this.viewDistance = config.viewDistance || 2; // chunks around player
        this.seed = config.seed || 12345;

        // State
        this.chunks = new Map(); // Map<chunkKey, ChunkData>
        this.tilesetRegistry = config.tilesetRegistry || new TilesetRegistry();

        // Noise generator for procedural generation
        this.noise2D = createNoise2D(() => this.seed);

        // Semantic systems
        this.tileSemantics = new TileSemantics(this.tilesetRegistry);
        this.buildingGenerator = new BuildingGenerator(this.noise2D);
        this.objectPlacer = new ObjectPlacer(scene, this.noise2D);

        // Track player chunk for updates
        this.lastPlayerChunk = { chunkX: null, chunkY: null };

        console.log('ChunkManager initialized:', {
            chunkSize: this.chunkSize,
            tileSize: this.tileSize,
            viewDistance: this.viewDistance,
            seed: this.seed,
            systems: ['TileSemantics', 'BuildingGenerator', 'ObjectPlacer']
        });
    }

    /**
     * Generate chunk key from chunk coordinates
     * @param {number} chunkX - Chunk X coordinate
     * @param {number} chunkY - Chunk Y coordinate
     * @returns {string} Chunk key
     */
    getChunkKey(chunkX, chunkY) {
        return `${chunkX},${chunkY}`;
    }

    /**
     * Convert world position to chunk coordinates
     * @param {number} worldX - World X position (pixels)
     * @param {number} worldY - World Y position (pixels)
     * @returns {Object} Chunk coordinates {chunkX, chunkY}
     */
    worldToChunk(worldX, worldY) {
        const chunkPixelSize = this.chunkSize * this.tileSize;
        return {
            chunkX: Math.floor(worldX / chunkPixelSize),
            chunkY: Math.floor(worldY / chunkPixelSize)
        };
    }

    /**
     * Convert chunk coordinates to world position
     * @param {number} chunkX - Chunk X coordinate
     * @param {number} chunkY - Chunk Y coordinate
     * @returns {Object} World position {x, y}
     */
    chunkToWorld(chunkX, chunkY) {
        const chunkPixelSize = this.chunkSize * this.tileSize;
        return {
            x: chunkX * chunkPixelSize,
            y: chunkY * chunkPixelSize
        };
    }

    /**
     * Pre-generate entire world on initialization
     * @param {number} worldChunkWidth - Number of chunks wide
     * @param {number} worldChunkHeight - Number of chunks tall
     */
    generateWorld(worldChunkWidth = 10, worldChunkHeight = 10) {
        console.log(`Pre-generating world: ${worldChunkWidth}x${worldChunkHeight} chunks`);

        const startTime = Date.now();

        // Generate all chunks
        for (let chunkY = 0; chunkY < worldChunkHeight; chunkY++) {
            for (let chunkX = 0; chunkX < worldChunkWidth; chunkX++) {
                this.loadChunk(chunkX, chunkY);
            }
        }

        const elapsed = Date.now() - startTime;
        console.log(`✓ World generated in ${elapsed}ms`);
        console.log(`  Total chunks: ${this.chunks.size}`);
        console.log(`  Total tiles: ${this.chunks.size * (this.chunkSize * this.chunkSize)}`);
    }

    /**
     * Update chunks based on player position (DISABLED - using static world)
     * @param {number} playerX - Player X position (pixels)
     * @param {number} playerY - Player Y position (pixels)
     */
    update(playerX, playerY) {
        // No-op: World is pre-generated, no dynamic loading
    }

    /**
     * Generate and load a chunk
     * @param {number} chunkX - Chunk X coordinate
     * @param {number} chunkY - Chunk Y coordinate
     */
    loadChunk(chunkX, chunkY) {
        const key = this.getChunkKey(chunkX, chunkY);

        // Check if already loaded
        if (this.chunks.has(key)) {
            return;
        }

        // Generate chunk data
        const chunkData = this.generateChunk(chunkX, chunkY);

        // Store chunk
        this.chunks.set(key, chunkData);

        // Render chunk in Phaser
        this.renderChunk(chunkData);

        console.log(`Loaded chunk: ${key}`);
    }

    /**
     * Procedurally generate chunk terrain
     * @param {number} chunkX - Chunk X coordinate
     * @param {number} chunkY - Chunk Y coordinate
     * @returns {Object} Chunk data
     */
    generateChunk(chunkX, chunkY) {
        const tiles = [];
        const worldOffset = this.chunkToWorld(chunkX, chunkY);

        for (let localY = 0; localY < this.chunkSize; localY++) {
            for (let localX = 0; localX < this.chunkSize; localX++) {
                // World tile coordinates
                const worldTileX = chunkX * this.chunkSize + localX;
                const worldTileY = chunkY * this.chunkSize + localY;

                // World pixel coordinates
                const worldPixelX = worldOffset.x + (localX * this.tileSize);
                const worldPixelY = worldOffset.y + (localY * this.tileSize);

                // Generate tile using noise
                const tile = this.generateTile(worldTileX, worldTileY, worldPixelX, worldPixelY);

                tiles.push({
                    ...tile,
                    localX,
                    localY,
                    worldTileX,
                    worldTileY,
                    worldPixelX,
                    worldPixelY
                });
            }
        }

        return {
            chunkX,
            chunkY,
            key: this.getChunkKey(chunkX, chunkY),
            tiles,
            container: null, // Will be set by renderChunk
            generated: Date.now()
        };
    }

    /**
     * Generate a single tile using semantic procedural generation
     * @param {number} worldTileX - World tile X
     * @param {number} worldTileY - World tile Y
     * @param {number} worldPixelX - World pixel X
     * @param {number} worldPixelY - World pixel Y
     * @returns {Object} Tile data
     */
    generateTile(worldTileX, worldTileY, worldPixelX, worldPixelY) {
        // Road grid pattern (wider roads, less frequent)
        const gridSize = 12;
        const roadWidth = 3;

        const isRoadX = Math.abs(worldTileX % gridSize) < roadWidth;
        const isRoadY = Math.abs(worldTileY % gridSize) < roadWidth;
        const isRoad = isRoadX || isRoadY;

        // Check for buildings first
        const building = this.buildingGenerator.getBuildingAt(worldTileX, worldTileY, isRoad);

        if (building) {
            // Inside a building
            const position = this.buildingGenerator.getBuildingTilePosition(worldTileX, worldTileY, building);
            const tile = this.tileSemantics.getBuildingTile(position);

            return {
                ...tile,
                building: true,
                buildingId: `${building.originX},${building.originY}`
            };
        }

        if (isRoad) {
            // Road tile - use semantic road selection
            const neighbors = {
                north: Math.abs((worldTileY - 1) % gridSize) < roadWidth,
                south: Math.abs((worldTileY + 1) % gridSize) < roadWidth,
                east: Math.abs((worldTileX + 1) % gridSize) < roadWidth,
                west: Math.abs((worldTileX - 1) % gridSize) < roadWidth
            };

            const tile = this.tileSemantics.getRoadTile(neighbors);

            return {
                ...tile,
                isRoadEdge: (worldTileX % gridSize === 0 || worldTileX % gridSize === roadWidth - 1) ||
                           (worldTileY % gridSize === 0 || worldTileY % gridSize === roadWidth - 1)
            };
        } else {
            // Sidewalk area
            const tile = this.tileSemantics.getTile('sidewalk-plain');

            // Add variety with occasional detail tiles
            const detailNoise = this.noise2D(worldTileX * 0.15, worldTileY * 0.15);
            if (Math.abs(detailNoise) < 0.05) {
                return this.tileSemantics.getDetailTile(worldTileX + worldTileY);
            }

            return {
                ...tile,
                nearBuilding: building !== null
            };
        }
    }

    /**
     * Render chunk in Phaser scene
     * @param {Object} chunkData - Chunk data to render
     */
    renderChunk(chunkData) {
        // Create container for chunk
        const container = this.scene.add.container(0, 0);
        container.setDepth(-1); // Behind everything else

        // Collect objects to place
        const objectsToPlace = [];

        // Render each tile
        chunkData.tiles.forEach(tile => {
            // Skip if texture/frame doesn't exist
            if (!this.scene.textures.exists(tile.textureKey)) {
                return;
            }

            const texture = this.scene.textures.get(tile.textureKey);
            if (!texture.has(tile.frameKey)) {
                return;
            }

            // Create sprite for tile
            const sprite = this.scene.add.sprite(
                tile.worldPixelX,
                tile.worldPixelY,
                tile.textureKey,
                tile.frameKey
            );

            sprite.setOrigin(0, 0);
            sprite.setDisplaySize(this.tileSize, this.tileSize);

            container.add(sprite);

            // Add collision for non-walkable tiles
            if (!tile.walkable && this.scene.physics) {
                // Create static physics body
                this.scene.physics.add.existing(sprite, true);
                sprite.body.setSize(this.tileSize, this.tileSize);
            }

            // Get objects for this tile
            const objects = this.objectPlacer.getObjectsAt(
                tile.worldTileX,
                tile.worldTileY,
                tile.terrainType,
                {
                    isRoad: tile.terrainType === 'road',
                    isRoadEdge: tile.isRoadEdge,
                    isBuilding: tile.building,
                    nearBuilding: tile.nearBuilding
                }
            );

            objectsToPlace.push(...objects);
        });

        // Place objects
        this.objectPlacer.placeObjects(objectsToPlace, this.tileSize, container);

        chunkData.container = container;
    }

    /**
     * Unload and clean up chunk
     * @param {string} key - Chunk key
     */
    unloadChunk(key) {
        const chunk = this.chunks.get(key);
        if (!chunk) return;

        // Destroy Phaser container and all sprites
        if (chunk.container) {
            chunk.container.destroy(true);
        }

        this.chunks.delete(key);
        console.log(`Unloaded chunk: ${key}`);
    }

    /**
     * Get chunk at specific coordinates
     * @param {number} chunkX - Chunk X coordinate
     * @param {number} chunkY - Chunk Y coordinate
     * @returns {Object|null} Chunk data or null
     */
    getChunk(chunkX, chunkY) {
        return this.chunks.get(this.getChunkKey(chunkX, chunkY));
    }

    /**
     * Get all loaded chunks
     * @returns {Array} Array of chunk data
     */
    getLoadedChunks() {
        return Array.from(this.chunks.values());
    }

    /**
     * Get statistics about chunk manager
     * @returns {Object} Statistics
     */
    getStats() {
        return {
            loadedChunks: this.chunks.size,
            chunkSize: this.chunkSize,
            tileSize: this.tileSize,
            viewDistance: this.viewDistance,
            totalTiles: this.chunks.size * (this.chunkSize * this.chunkSize)
        };
    }

    /**
     * Clear all chunks (useful for testing/debugging)
     */
    clearAllChunks() {
        for (const key of this.chunks.keys()) {
            this.unloadChunk(key);
        }
    }
}
