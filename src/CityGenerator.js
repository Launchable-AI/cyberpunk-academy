/**
 * CityGenerator - Procedurally generates cyberpunk city layouts
 */
export default class CityGenerator {
    /**
     * Generate a clean city street grid
     * @param {number} width - Map width in tiles
     * @param {number} height - Map height in tiles
     * @returns {Array} 2D vertex array for Wang tiling
     */
    static generateCyberpunkStreet(width, height) {
        const terrain = [];

        // Initialize all as 'upper' (sidewalk/building areas)
        for (let y = 0; y <= height; y++) {
            terrain[y] = [];
            for (let x = 0; x <= width; x++) {
                terrain[y][x] = 'upper';
            }
        }

        // Create ONE main horizontal street (clean and continuous)
        const mainStreetY = Math.floor(height * 0.5);
        const streetWidth = 10;
        this.createHorizontalStreet(terrain, mainStreetY - streetWidth/2, streetWidth, width);

        // Create ONE main vertical street (clean and continuous)
        const mainStreetX = Math.floor(width * 0.5);
        this.createVerticalStreet(terrain, mainStreetX - streetWidth/2, streetWidth, height);

        return terrain;
    }

    /**
     * Create a horizontal street
     */
    static createHorizontalStreet(terrain, startY, width, mapWidth) {
        for (let y = startY; y < startY + width && y < terrain.length; y++) {
            if (y < 0) continue;
            for (let x = 0; x < mapWidth && x < terrain[0].length; x++) {
                terrain[y][x] = 'lower';
            }
        }
    }

    /**
     * Create a vertical street
     */
    static createVerticalStreet(terrain, startX, width, mapHeight) {
        for (let x = startX; x < startX + width && x < terrain[0].length; x++) {
            if (x < 0) continue;
            for (let y = 0; y < mapHeight && y < terrain.length; y++) {
                terrain[y][x] = 'lower';
            }
        }
    }

    /**
     * Create a simple intersection pattern
     */
    static generateSimpleIntersection(width, height) {
        const terrain = [];

        for (let y = 0; y <= height; y++) {
            terrain[y] = [];
            for (let x = 0; x <= width; x++) {
                // Create a large cross of streets
                const isHorizontalStreet = (y >= height * 0.45 && y <= height * 0.55);
                const isVerticalStreet = (x >= width * 0.45 && x <= width * 0.55);

                terrain[y][x] = (isHorizontalStreet || isVerticalStreet) ? 'lower' : 'upper';
            }
        }

        return terrain;
    }

    /**
     * Generate a more organic city block layout
     */
    static generateOrganicCity(width, height) {
        const terrain = [];

        // Initialize
        for (let y = 0; y <= height; y++) {
            terrain[y] = [];
            for (let x = 0; x <= width; x++) {
                terrain[y][x] = 'upper';
            }
        }

        // Create organic street network using noise
        const blockSize = 12;

        for (let by = 0; by < height / blockSize; by++) {
            for (let bx = 0; bx < width / blockSize; bx++) {
                // Randomly decide if this should be a street
                if (Math.random() > 0.6) {
                    const x = bx * blockSize;
                    const y = by * blockSize;
                    const w = blockSize;
                    const h = blockSize;

                    // Create street block
                    for (let py = y; py < y + h && py <= height; py++) {
                        for (let px = x; px < x + w && px <= width; px++) {
                            if (Math.random() > 0.1) { // Add some noise
                                terrain[py][px] = 'lower';
                            }
                        }
                    }
                }
            }
        }

        return terrain;
    }

    /**
     * Generate a dense downtown area
     */
    static generateDowntown(width, height) {
        const terrain = [];

        // Initialize all as upper (buildings)
        for (let y = 0; y <= height; y++) {
            terrain[y] = [];
            for (let x = 0; x <= width; x++) {
                terrain[y][x] = 'upper';
            }
        }

        // Create grid street pattern
        const blockWidth = 10;
        const blockHeight = 10;
        const streetWidth = 4;

        // Vertical streets
        for (let x = 0; x <= width; x += blockWidth + streetWidth) {
            for (let sw = 0; sw < streetWidth; sw++) {
                const streetX = x + sw;
                if (streetX > width) continue;

                for (let y = 0; y <= height; y++) {
                    terrain[y][streetX] = 'lower';
                }
            }
        }

        // Horizontal streets
        for (let y = 0; y <= height; y += blockHeight + streetWidth) {
            for (let sh = 0; sh < streetWidth; sh++) {
                const streetY = y + sh;
                if (streetY > height) continue;

                for (let x = 0; x <= width; x++) {
                    terrain[streetY][x] = 'lower';
                }
            }
        }

        return terrain;
    }
}
