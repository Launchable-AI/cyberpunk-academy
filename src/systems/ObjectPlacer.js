/**
 * ObjectPlacer - Place objects in the procedurally generated world
 *
 * Intelligently places cars, street lamps, signs, trash cans, and other
 * objects based on context (roads, sidewalks, buildings)
 */

export class ObjectPlacer {
    constructor(scene, noise2D) {
        this.scene = scene;
        this.noise2D = noise2D;
        this.placedObjects = new Map(); // Track placed objects by chunk
    }

    /**
     * Get objects that should be placed at a tile position
     * @param {number} worldTileX - World tile X
     * @param {number} worldTileY - World tile Y
     * @param {string} terrainType - Terrain type at this position
     * @param {Object} context - Additional context (isRoad, isBuilding, etc.)
     * @returns {Array} Array of object definitions to place
     */
    getObjectsAt(worldTileX, worldTileY, terrainType, context = {}) {
        const objects = [];

        // Neon signs near buildings (very sparse - only 2% chance)
        if (context.nearBuilding && this.shouldPlaceObject(worldTileX, worldTileY, 0.02)) {
            objects.push(this.createNeonSign(worldTileX, worldTileY));
        }

        return objects;
    }

    /**
     * Determine if object should be placed at position
     * @param {number} x - Tile X
     * @param {number} y - Tile Y
     * @param {number} probability - Placement probability (0-1)
     * @returns {boolean}
     */
    shouldPlaceObject(x, y, probability) {
        const noise = this.noise2D(x * 0.3 + 1000, y * 0.3 + 1000);
        return Math.abs(noise) < probability;
    }



    /**
     * Create neon sign object
     * @param {number} x - Tile X
     * @param {number} y - Tile Y
     * @returns {Object} Object definition
     */
    createNeonSign(x, y) {
        const signs = ['obj-ramen-sign', 'obj-neon-billboard'];
        const signIndex = Math.abs(this.noise2D(x * 0.7, y * 0.7)) > 0.5 ? 1 : 0;

        return {
            type: 'neon-sign',
            key: signs[signIndex],
            x,
            y,
            width: 2,
            height: 2,
            depth: 20,
            walkable: true // Can walk under signs
        };
    }


    /**
     * Place objects in a Phaser scene
     * @param {Array} objects - Array of object definitions
     * @param {number} tileSize - Tile size in pixels
     * @param {Phaser.GameObjects.Container} container - Container to add objects to
     */
    placeObjects(objects, tileSize, container) {
        objects.forEach(obj => {
            // Check if texture exists
            if (!this.scene.textures.exists(obj.key)) {
                console.warn(`Object texture not found: ${obj.key}`);
                return;
            }

            // Calculate pixel position (center of tile)
            const pixelX = obj.x * tileSize + (tileSize / 2);
            const pixelY = obj.y * tileSize + (tileSize / 2);

            // Create sprite
            const sprite = this.scene.add.sprite(pixelX, pixelY, obj.key);
            sprite.setOrigin(0.5, 0.5);
            sprite.setDepth(obj.depth || 10);

            // Add to container
            container.add(sprite);

            // Add physics body if not walkable
            if (!obj.walkable && this.scene.physics) {
                this.scene.physics.add.existing(sprite, true);
                sprite.body.setSize(obj.width * tileSize, obj.height * tileSize);
            }
        });
    }

    /**
     * Clear object cache for a chunk
     * @param {string} chunkKey - Chunk key
     */
    clearChunk(chunkKey) {
        this.placedObjects.delete(chunkKey);
    }

    /**
     * Clear all placed objects
     */
    clearAll() {
        this.placedObjects.clear();
    }
}
