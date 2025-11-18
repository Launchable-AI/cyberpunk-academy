/**
 * TileExtractor - Extract and analyze tiles from AI-generated tileset images
 *
 * Processes generated tilesets to extract individual tiles, detect terrain types,
 * analyze walkability, and prepare tiles for use in procedural map generation.
 */

export class TileExtractor {
    constructor(scene) {
        this.scene = scene;
    }

    /**
     * Load tileset metadata from JSON
     * @param {string} tilesetId - ID of the tileset to load
     * @returns {Object} Tileset metadata
     */
    async loadTilesetMetadata(tilesetId) {
        const metadataKey = `tileset-meta-${tilesetId}`;

        // Check if already loaded
        if (this.scene.cache.json.exists(metadataKey)) {
            return this.scene.cache.json.get(metadataKey);
        }

        // Load if not in cache
        return new Promise((resolve) => {
            this.scene.load.json(
                metadataKey,
                `assets/tilesets/generated/${tilesetId}.json`
            );

            this.scene.load.once('complete', () => {
                resolve(this.scene.cache.json.get(metadataKey));
            });

            this.scene.load.start();
        });
    }

    /**
     * Extract individual tiles from a tileset image
     * @param {string} tilesetId - ID of the tileset
     * @param {Object} metadata - Tileset metadata
     * @returns {Array} Array of tile data with Phaser texture frames
     */
    extractTiles(tilesetId, metadata) {
        const textureKey = `tileset-${tilesetId}`;

        if (!this.scene.textures.exists(textureKey)) {
            console.error(`Texture not found: ${textureKey}`);
            return [];
        }

        const texture = this.scene.textures.get(textureKey);
        const tiles = [];

        // Extract each tile according to metadata
        if (metadata.tiles) {
            metadata.tiles.forEach(tileInfo => {
                const frameKey = `${tilesetId}_${tileInfo.id}`;

                // Add frame to texture if not exists
                if (!texture.has(frameKey)) {
                    texture.add(
                        frameKey,
                        0, // source index
                        tileInfo.position.x,
                        tileInfo.position.y,
                        tileInfo.size.width,
                        tileInfo.size.height
                    );
                }

                tiles.push({
                    ...tileInfo,
                    tilesetId,
                    frameKey,
                    textureKey
                });
            });
        }

        return tiles;
    }

    /**
     * Analyze tile walkability based on pixel data
     * @param {string} textureKey - Texture key
     * @param {string} frameKey - Frame key within texture
     * @returns {boolean} Whether tile is walkable
     */
    analyzeTileWalkability(textureKey, frameKey) {
        // Get pixel data from texture
        const texture = this.scene.textures.get(textureKey);
        const frame = texture.get(frameKey);

        if (!frame) {
            return true; // Default to walkable
        }

        // For now, use metadata-based walkability
        // In the future, could analyze pixel brightness/colors
        return true;
    }

    /**
     * Detect terrain type from tile appearance
     * @param {string} textureKey - Texture key
     * @param {string} frameKey - Frame key within texture
     * @returns {string} Detected terrain type
     */
    detectTerrainType(textureKey, frameKey) {
        // This could analyze pixel colors to detect terrain
        // For now, rely on metadata
        return 'unknown';
    }

    /**
     * Get average color of a tile (for terrain classification)
     * @param {string} textureKey - Texture key
     * @param {string} frameKey - Frame key within texture
     * @returns {Object} Average RGB color
     */
    getAverageColor(textureKey, frameKey) {
        const texture = this.scene.textures.get(textureKey);
        const frame = texture.get(frameKey);

        if (!frame) {
            return { r: 0, g: 0, b: 0 };
        }

        // Would need to read pixel data from canvas
        // This is a placeholder - actual implementation would use getImageData
        return { r: 128, g: 128, b: 128 };
    }

    /**
     * Process a tileset and return usable tile data
     * @param {string} tilesetId - ID of the tileset to process
     * @returns {Promise<Object>} Processed tileset with tile data
     */
    async processTileset(tilesetId) {
        console.log(`Processing tileset: ${tilesetId}`);

        // Load metadata
        const metadata = await this.loadTilesetMetadata(tilesetId);

        // Extract tiles
        const tiles = this.extractTiles(tilesetId, metadata);

        console.log(`✓ Extracted ${tiles.length} tiles from ${tilesetId}`);

        return {
            id: tilesetId,
            metadata,
            tiles,
            tileSize: metadata.tileSize,
            type: metadata.type
        };
    }

    /**
     * Get a specific tile by ID
     * @param {string} tilesetId - Tileset ID
     * @param {string} tileId - Tile ID
     * @param {Array} tiles - Array of tile data
     * @returns {Object} Tile data
     */
    getTileById(tilesetId, tileId, tiles) {
        return tiles.find(t => t.id === tileId && t.tilesetId === tilesetId);
    }

    /**
     * Get tiles by terrain type
     * @param {string} terrainType - Terrain type to filter
     * @param {Array} tiles - Array of tile data
     * @returns {Array} Matching tiles
     */
    getTilesByTerrainType(terrainType, tiles) {
        return tiles.filter(t => t.terrainType === terrainType);
    }

    /**
     * Get random tile of a specific terrain type
     * @param {string} terrainType - Terrain type
     * @param {Array} tiles - Array of tile data
     * @returns {Object} Random tile
     */
    getRandomTileByType(terrainType, tiles) {
        const matching = this.getTilesByTerrainType(terrainType, tiles);
        if (matching.length === 0) return null;
        return matching[Math.floor(Math.random() * matching.length)];
    }
}
