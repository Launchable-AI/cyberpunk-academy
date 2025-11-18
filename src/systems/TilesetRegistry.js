/**
 * TilesetRegistry - Manage loaded tilesets and provide tile lookup
 *
 * Central registry for all loaded tilesets, provides fast tile lookup
 * by terrain type, tileset ID, and tile ID.
 */

export class TilesetRegistry {
    constructor() {
        this.tilesets = new Map();
        this.tilesByTerrainType = new Map();
        this.allTiles = [];
    }

    /**
     * Register a processed tileset
     * @param {Object} tilesetData - Processed tileset from TileExtractor
     */
    registerTileset(tilesetData) {
        const { id, metadata, tiles } = tilesetData;

        // Store tileset
        this.tilesets.set(id, {
            id,
            metadata,
            tiles,
            tileSize: metadata.tileSize,
            type: metadata.type
        });

        // Index tiles by terrain type
        tiles.forEach(tile => {
            const terrainType = tile.terrainType;

            if (!this.tilesByTerrainType.has(terrainType)) {
                this.tilesByTerrainType.set(terrainType, []);
            }

            this.tilesByTerrainType.get(terrainType).push({
                ...tile,
                tilesetId: id
            });
        });

        // Add to all tiles
        this.allTiles.push(...tiles);

        console.log(`✓ Registered tileset: ${id} (${tiles.length} tiles)`);
    }

    /**
     * Get tileset by ID
     * @param {string} tilesetId - Tileset ID
     * @returns {Object} Tileset data
     */
    getTileset(tilesetId) {
        return this.tilesets.get(tilesetId);
    }

    /**
     * Get all tilesets
     * @returns {Array} Array of all tilesets
     */
    getAllTilesets() {
        return Array.from(this.tilesets.values());
    }

    /**
     * Get tiles by terrain type
     * @param {string} terrainType - Terrain type
     * @returns {Array} Matching tiles
     */
    getTilesByTerrainType(terrainType) {
        return this.tilesByTerrainType.get(terrainType) || [];
    }

    /**
     * Get random tile by terrain type
     * @param {string} terrainType - Terrain type
     * @returns {Object} Random tile or null
     */
    getRandomTileByType(terrainType) {
        const tiles = this.getTilesByTerrainType(terrainType);
        if (tiles.length === 0) return null;
        return tiles[Math.floor(Math.random() * tiles.length)];
    }

    /**
     * Get specific tile by tileset and tile ID
     * @param {string} tilesetId - Tileset ID
     * @param {string} tileId - Tile ID
     * @returns {Object} Tile data or null
     */
    getTile(tilesetId, tileId) {
        const tileset = this.getTileset(tilesetId);
        if (!tileset) return null;

        return tileset.tiles.find(t => t.id === tileId);
    }

    /**
     * Check if tileset is registered
     * @param {string} tilesetId - Tileset ID
     * @returns {boolean}
     */
    hasTileset(tilesetId) {
        return this.tilesets.has(tilesetId);
    }

    /**
     * Get all available terrain types
     * @returns {Array} Array of terrain type strings
     */
    getTerrainTypes() {
        return Array.from(this.tilesByTerrainType.keys());
    }

    /**
     * Get statistics about registered tilesets
     * @returns {Object} Registry statistics
     */
    getStats() {
        return {
            tilesetCount: this.tilesets.size,
            totalTiles: this.allTiles.length,
            terrainTypes: this.getTerrainTypes(),
            tilesets: this.getAllTilesets().map(ts => ({
                id: ts.id,
                tileCount: ts.tiles.length,
                tileSize: ts.tileSize,
                type: ts.type
            }))
        };
    }
}
