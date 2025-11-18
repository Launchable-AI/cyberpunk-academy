/**
 * MapLibrary - Manage saved maps in localStorage
 *
 * Allows saving, loading, listing, and deleting maps
 */

export class MapLibrary {
    constructor() {
        this.storageKey = 'hacker-academy-maps';
    }

    /**
     * Get all saved maps
     * @returns {Array} Array of map metadata
     */
    getAllMaps() {
        const data = localStorage.getItem(this.storageKey);
        if (!data) return [];

        try {
            return JSON.parse(data);
        } catch (e) {
            console.error('Failed to parse map library:', e);
            return [];
        }
    }

    /**
     * Save a map to the library
     * @param {string} name - Map name
     * @param {Object} mapData - Map data (tiles, characters, etc.)
     * @param {Object} metadata - Additional metadata (description, tags, etc.)
     * @returns {string} Map ID
     */
    saveMap(name, mapData, metadata = {}) {
        const maps = this.getAllMaps();

        const mapEntry = {
            id: this.generateId(),
            name,
            width: mapData.width,
            height: mapData.height,
            tileSize: mapData.tileSize || 16,
            tileCount: mapData.tiles?.length || 0,
            characterCount: mapData.characters?.length || 0,
            data: mapData,
            metadata: {
                ...metadata,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        };

        maps.push(mapEntry);
        this.saveMaps(maps);

        console.log(`✓ Saved map: ${name} (ID: ${mapEntry.id})`);
        return mapEntry.id;
    }

    /**
     * Update an existing map
     * @param {string} id - Map ID
     * @param {Object} mapData - Updated map data
     * @returns {boolean} Success
     */
    updateMap(id, mapData) {
        const maps = this.getAllMaps();
        const index = maps.findIndex(m => m.id === id);

        if (index === -1) {
            console.error(`Map not found: ${id}`);
            return false;
        }

        maps[index].data = mapData;
        maps[index].tileCount = mapData.tiles?.length || 0;
        maps[index].characterCount = mapData.characters?.length || 0;
        maps[index].metadata.updatedAt = new Date().toISOString();

        this.saveMaps(maps);
        console.log(`✓ Updated map: ${maps[index].name}`);
        return true;
    }

    /**
     * Load a map by ID
     * @param {string} id - Map ID
     * @returns {Object|null} Map data or null
     */
    loadMap(id) {
        const maps = this.getAllMaps();
        const map = maps.find(m => m.id === id);

        if (!map) {
            console.error(`Map not found: ${id}`);
            return null;
        }

        console.log(`✓ Loaded map: ${map.name}`);
        return map.data;
    }

    /**
     * Delete a map
     * @param {string} id - Map ID
     * @returns {boolean} Success
     */
    deleteMap(id) {
        const maps = this.getAllMaps();
        const filtered = maps.filter(m => m.id !== id);

        if (filtered.length === maps.length) {
            console.error(`Map not found: ${id}`);
            return false;
        }

        this.saveMaps(filtered);
        console.log(`✓ Deleted map: ${id}`);
        return true;
    }

    /**
     * Get map metadata by ID
     * @param {string} id - Map ID
     * @returns {Object|null} Map metadata
     */
    getMapInfo(id) {
        const maps = this.getAllMaps();
        const map = maps.find(m => m.id === id);
        if (!map) return null;

        // Return everything except the full data
        const { data, ...info } = map;
        return info;
    }

    /**
     * Save maps array to localStorage
     * @param {Array} maps - Maps array
     */
    saveMaps(maps) {
        localStorage.setItem(this.storageKey, JSON.stringify(maps));
    }

    /**
     * Generate unique ID
     * @returns {string} Unique ID
     */
    generateId() {
        return `map_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Clear all saved maps
     */
    clearAll() {
        if (confirm('Delete ALL saved maps? This cannot be undone.')) {
            localStorage.removeItem(this.storageKey);
            console.log('✓ All maps cleared');
            return true;
        }
        return false;
    }
}
