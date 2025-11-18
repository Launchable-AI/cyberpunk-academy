/**
 * TileSemantics - Semantic tile mapping and intelligent tile selection
 *
 * Maps generated tiles to semantic categories and provides context-aware
 * tile selection for coherent world generation.
 */

export class TileSemantics {
    constructor(tilesetRegistry) {
        this.registry = tilesetRegistry;
        this.tileMap = new Map();
        this.initializeTileMapping();
    }

    /**
     * Initialize semantic tile mapping based on available tiles
     */
    initializeTileMapping() {
        // Get all tiles from registry
        const streets = this.registry.getTilesByTerrainType('road');
        const sidewalks = this.registry.getTilesByTerrainType('sidewalk');
        const buildings = this.registry.getTilesByTerrainType('building');
        const grates = this.registry.getTilesByTerrainType('grate');
        const neonAccents = this.registry.getTilesByTerrainType('neon-accent');
        const windows = this.registry.getTilesByTerrainType('window');
        const roofs = this.registry.getTilesByTerrainType('roof');
        const vents = this.registry.getTilesByTerrainType('vent');

        // Map tiles to semantic categories
        this.tileMap.set('road-horizontal', streets.slice(0, 4) || []);
        this.tileMap.set('road-vertical', streets.slice(0, 4) || []);
        this.tileMap.set('road-intersection', streets.slice(0, 4) || []);
        this.tileMap.set('road-corner', streets.slice(0, 4) || []);

        this.tileMap.set('sidewalk-plain', sidewalks.slice(0, 4) || []);
        this.tileMap.set('sidewalk-edge', sidewalks.slice(0, 4) || []);
        this.tileMap.set('sidewalk-corner', sidewalks.slice(0, 4) || []);

        this.tileMap.set('building-wall', buildings.slice(0, 4) || []);
        this.tileMap.set('building-window', windows.length > 0 ? windows : buildings.slice(4, 8) || []);
        this.tileMap.set('building-door', buildings.slice(0, 2) || []);
        this.tileMap.set('building-roof', roofs.length > 0 ? roofs : buildings.slice(8, 12) || []);
        this.tileMap.set('building-corner', buildings.slice(0, 4) || []);

        this.tileMap.set('detail-grate', grates.length > 0 ? grates : sidewalks);
        this.tileMap.set('detail-neon', neonAccents.length > 0 ? neonAccents : buildings.slice(0, 2));
        this.tileMap.set('detail-vent', vents.length > 0 ? vents : buildings.slice(0, 2));

        console.log('TileSemantics initialized:', {
            categories: Array.from(this.tileMap.keys()),
            totalMapped: Array.from(this.tileMap.values()).reduce((sum, arr) => sum + arr.length, 0)
        });
    }

    /**
     * Get tile for a specific semantic category
     * @param {string} category - Semantic category
     * @param {Object} context - Context for selection (position, neighbors, etc.)
     * @returns {Object} Tile data
     */
    getTile(category, context = {}) {
        const tiles = this.tileMap.get(category);

        if (!tiles || tiles.length === 0) {
            // Fallback to basic terrain types
            const fallbackMap = {
                'road-horizontal': 'road',
                'road-vertical': 'road',
                'road-intersection': 'road',
                'road-corner': 'road',
                'sidewalk-plain': 'sidewalk',
                'sidewalk-edge': 'sidewalk',
                'sidewalk-corner': 'sidewalk',
                'building-wall': 'building',
                'building-window': 'building',
                'building-door': 'building',
                'building-roof': 'building',
                'building-corner': 'building'
            };

            const fallbackType = fallbackMap[category] || 'road';
            const fallbackTile = this.registry.getRandomTileByType(fallbackType);

            if (fallbackTile) {
                return this.formatTile(fallbackTile);
            }

            // Ultimate fallback
            return this.getDefaultTile();
        }

        // Select tile based on context or randomly
        const index = context.seed !== undefined
            ? Math.abs(context.seed) % tiles.length
            : Math.floor(Math.random() * tiles.length);

        return this.formatTile(tiles[index]);
    }

    /**
     * Format tile data for use in chunk generation
     * @param {Object} tile - Raw tile data
     * @returns {Object} Formatted tile data
     */
    formatTile(tile) {
        return {
            tilesetId: tile.tilesetId,
            tileId: tile.id,
            frameKey: tile.frameKey,
            textureKey: tile.textureKey,
            terrainType: tile.terrainType,
            walkable: tile.walkable !== false
        };
    }

    /**
     * Get default fallback tile
     * @returns {Object} Default tile
     */
    getDefaultTile() {
        return {
            tilesetId: 'cyberpunk-streets-v1',
            tileId: 'tile_0_0',
            frameKey: 'cyberpunk-streets-v1_tile_0_0',
            textureKey: 'tileset-cyberpunk-streets-v1',
            terrainType: 'road',
            walkable: true
        };
    }

    /**
     * Get road tile based on neighbors
     * @param {Object} neighbors - {north, south, east, west} boolean flags
     * @returns {Object} Appropriate road tile
     */
    getRoadTile(neighbors) {
        const { north, south, east, west } = neighbors;
        const connections = [north, south, east, west].filter(Boolean).length;

        if (connections >= 3) {
            return this.getTile('road-intersection');
        } else if (connections === 2) {
            if ((north && south) || (east && west)) {
                // Straight road
                return (north && south)
                    ? this.getTile('road-vertical')
                    : this.getTile('road-horizontal');
            } else {
                // Corner
                return this.getTile('road-corner');
            }
        } else {
            // Dead end or single connection
            return (north || south)
                ? this.getTile('road-vertical')
                : this.getTile('road-horizontal');
        }
    }

    /**
     * Get building tile based on position in building
     * @param {Object} position - {isWall, isWindow, isRoof, isCorner}
     * @returns {Object} Appropriate building tile
     */
    getBuildingTile(position) {
        if (position.isCorner) {
            return this.getTile('building-corner');
        } else if (position.isRoof) {
            return this.getTile('building-roof');
        } else if (position.isWindow) {
            return this.getTile('building-window');
        } else if (position.isWall) {
            return this.getTile('building-wall');
        } else {
            return this.getTile('building-wall');
        }
    }

    /**
     * Get random detail tile
     * @param {number} seed - Random seed
     * @returns {Object} Detail tile
     */
    getDetailTile(seed) {
        const details = ['detail-grate', 'detail-neon', 'detail-vent'];
        const category = details[Math.abs(seed) % details.length];
        return this.getTile(category, { seed });
    }
}
