/**
 * WangTilesetLoader - Handles loading and rendering Wang tilesets from PixelLab
 * Wang tiles use corner-based autotiling for seamless terrain transitions
 */
export default class WangTilesetLoader {
    constructor(scene, tilesetKey, metadataKey) {
        this.scene = scene;
        this.tilesetKey = tilesetKey;
        this.metadataKey = metadataKey;
        this.metadata = null;
        this.tileSize = 16; // Default 16x16 tiles
    }

    /**
     * Load and parse the tileset metadata
     */
    loadMetadata() {
        const rawMetadata = this.scene.cache.json.get(this.metadataKey);

        // Extract tiles from nested structure
        if (rawMetadata && rawMetadata.tileset_data && rawMetadata.tileset_data.tiles) {
            this.metadata = {
                tiles: rawMetadata.tileset_data.tiles,
                tile_size: rawMetadata.tileset_data.tile_size || rawMetadata.tile_size
            };
            this.tileSize = this.metadata.tile_size.width;
        }

        return this.metadata;
    }

    /**
     * Find a tile that matches the given corner configuration
     * @param {Object} corners - { NW, NE, SW, SE } with 'upper' or 'lower' values
     * @returns {Object|null} Tile metadata or null if not found
     */
    findTile(corners) {
        if (!this.metadata || !this.metadata.tiles) return null;

        return this.metadata.tiles.find(tile => {
            return tile.corners.NW === corners.NW &&
                   tile.corners.NE === corners.NE &&
                   tile.corners.SW === corners.SW &&
                   tile.corners.SE === corners.SE;
        });
    }

    /**
     * Create a simple terrain map for testing
     * @param {number} width - Map width in tiles
     * @param {number} height - Map height in tiles
     * @returns {Array} 2D array of terrain (0=lower, 1=upper)
     */
    createTestTerrainMap(width, height) {
        const terrain = [];

        for (let y = 0; y <= height; y++) {
            terrain[y] = [];
            for (let x = 0; x <= width; x++) {
                // Create a pattern: street (lower) with sidewalk islands (upper)
                const isIsland = (x >= 5 && x <= 10 && y >= 5 && y <= 10) ||
                                (x >= 15 && x <= 20 && y >= 15 && y <= 20);
                terrain[y][x] = isIsland ? 'upper' : 'lower';
            }
        }

        return terrain;
    }

    /**
     * Render the tileset onto a container
     * @param {number} mapWidth - Map width in tiles
     * @param {number} mapHeight - Map height in tiles
     * @param {Array} terrainMap - Optional 2D terrain array (vertices)
     * @returns {Phaser.GameObjects.Container} Container with all tiles
     */
    renderTilemap(mapWidth, mapHeight, terrainMap = null) {
        this.loadMetadata();

        if (!terrainMap) {
            terrainMap = this.createTestTerrainMap(mapWidth, mapHeight);
        }

        const container = this.scene.add.container(0, 0);
        const tilesetTexture = this.scene.textures.get(this.tilesetKey);

        // For each cell in the map
        for (let y = 0; y < mapHeight; y++) {
            for (let x = 0; x < mapWidth; x++) {
                // Sample the 4 corners of this cell from terrain vertices
                const corners = {
                    NW: terrainMap[y][x],
                    NE: terrainMap[y][x + 1],
                    SW: terrainMap[y + 1][x],
                    SE: terrainMap[y + 1][x + 1]
                };

                // Find matching tile
                const tile = this.findTile(corners);

                if (tile) {
                    const bbox = tile.bounding_box;

                    // Create a sprite using the tileset texture
                    const sprite = this.scene.add.image(
                        x * this.tileSize,
                        y * this.tileSize,
                        this.tilesetKey
                    );

                    // Crop to the specific tile in the tileset
                    sprite.setCrop(bbox.x, bbox.y, bbox.width, bbox.height);
                    sprite.setOrigin(0, 0);
                    sprite.setDisplaySize(this.tileSize, this.tileSize);

                    container.add(sprite);
                }
            }
        }

        return container;
    }
}
