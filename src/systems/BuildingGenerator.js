/**
 * BuildingGenerator - Generate coherent building structures
 *
 * Creates buildings with proper dimensions, doors, windows, and structure
 */

export class BuildingGenerator {
    constructor(noise2D) {
        this.noise2D = noise2D;
        this.buildings = new Map(); // Cache generated buildings
    }

    /**
     * Check if position should have a building
     * @param {number} worldTileX - World tile X
     * @param {number} worldTileY - World tile Y
     * @param {boolean} isRoad - Is this position a road?
     * @returns {Object|null} Building data or null
     */
    getBuildingAt(worldTileX, worldTileY, isRoad) {
        if (isRoad) return null;

        // Use noise to determine building density
        const densityNoise = this.noise2D(worldTileX * 0.03, worldTileY * 0.03);

        // 50% chance of building in non-road areas (reduced from 70% for more variety)
        if (densityNoise < 0.5) {
            return null; // Empty space / plaza / sidewalk
        }

        // Check if we're inside an existing building
        const building = this.findBuildingAt(worldTileX, worldTileY);

        if (building) {
            return building;
        }

        // Generate new building if we're at a potential building origin
        if (this.isBuildingOrigin(worldTileX, worldTileY)) {
            return this.generateBuilding(worldTileX, worldTileY);
        }

        return null;
    }

    /**
     * Check if this position is a building origin point
     * @param {number} x - Tile X
     * @param {number} y - Tile Y
     * @returns {boolean}
     */
    isBuildingOrigin(x, y) {
        // Buildings start on grid points
        const gridSize = 6; // Building origins every 6 tiles
        return (x % gridSize === 0) && (y % gridSize === 0);
    }

    /**
     * Generate a new building
     * @param {number} originX - Origin tile X
     * @param {number} originY - Origin tile Y
     * @returns {Object} Building data
     */
    generateBuilding(originX, originY) {
        // Use noise to determine building size
        const sizeNoise = this.noise2D(originX * 0.1, originY * 0.1);

        // Building dimensions (in tiles) - smaller, more coherent buildings
        const minSize = 4;
        const maxSize = 7;
        const width = Math.floor(minSize + (Math.abs(sizeNoise) * (maxSize - minSize)));
        const height = Math.floor(minSize + (Math.abs(this.noise2D(originY * 0.1, originX * 0.1)) * (maxSize - minSize)));

        const building = {
            originX,
            originY,
            width,
            height,
            type: this.getBuildingType(originX, originY)
        };

        // Cache building
        const key = `${originX},${originY}`;
        this.buildings.set(key, building);

        return building;
    }

    /**
     * Find building at position
     * @param {number} x - Tile X
     * @param {number} y - Tile Y
     * @returns {Object|null} Building data or null
     */
    findBuildingAt(x, y) {
        // Check nearby grid points for building origins
        const gridSize = 6;
        const checkRadius = 2;

        for (let dx = -checkRadius; dx <= checkRadius; dx++) {
            for (let dy = -checkRadius; dy <= checkRadius; dy++) {
                const checkX = Math.floor(x / gridSize) * gridSize + (dx * gridSize);
                const checkY = Math.floor(y / gridSize) * gridSize + (dy * gridSize);

                const key = `${checkX},${checkY}`;
                const building = this.buildings.get(key);

                if (building && this.isInsideBuilding(x, y, building)) {
                    return building;
                }
            }
        }

        return null;
    }

    /**
     * Check if position is inside building bounds
     * @param {number} x - Tile X
     * @param {number} y - Tile Y
     * @param {Object} building - Building data
     * @returns {boolean}
     */
    isInsideBuilding(x, y, building) {
        return x >= building.originX &&
               x < building.originX + building.width &&
               y >= building.originY &&
               y < building.originY + building.height;
    }

    /**
     * Get building tile type for position
     * @param {number} x - Tile X
     * @param {number} y - Tile Y
     * @param {Object} building - Building data
     * @returns {Object} Tile position info
     */
    getBuildingTilePosition(x, y, building) {
        const localX = x - building.originX;
        const localY = y - building.originY;

        const isLeftEdge = localX === 0;
        const isRightEdge = localX === building.width - 1;
        const isTopEdge = localY === 0;
        const isBottomEdge = localY === building.height - 1;

        const isEdge = isLeftEdge || isRightEdge || isTopEdge || isBottomEdge;
        const isCorner = (isLeftEdge || isRightEdge) && (isTopEdge || isBottomEdge);

        // Door on bottom edge, centered
        const doorX = Math.floor(building.width / 2);
        const isDoor = isBottomEdge && localX === doorX;

        // Windows on edges (not corners or doors)
        const isWindow = isEdge && !isCorner && !isDoor && (localX % 2 === 1 || localY % 2 === 1);

        return {
            isWall: isEdge && !isWindow && !isDoor,
            isWindow,
            isDoor,
            isCorner,
            isRoof: !isEdge,
            isEdge,
            localX,
            localY
        };
    }

    /**
     * Get building type based on position
     * @param {number} x - Origin X
     * @param {number} y - Origin Y
     * @returns {string} Building type
     */
    getBuildingType(x, y) {
        const types = ['residential', 'commercial', 'industrial'];
        const typeNoise = this.noise2D(x * 0.05, y * 0.05);
        const index = Math.floor((Math.abs(typeNoise) * types.length));
        return types[Math.min(index, types.length - 1)];
    }

    /**
     * Clear building cache (useful for regeneration)
     */
    clearCache() {
        this.buildings.clear();
    }
}
