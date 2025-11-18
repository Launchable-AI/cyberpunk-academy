#!/usr/bin/env node

/**
 * Update tileset metadata to match actual generated image sizes
 * Run after images are generated to fix tile positions
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const tilesetsDir = path.join(__dirname, '..', 'public', 'assets', 'tilesets', 'generated');

// Tileset definitions (same as in generate-tilesets.js)
const tilesetInfo = {
    // Tiling textures - each cell is a tile to be repeated
    'cyberpunk-streets-v1': { gridSize: { columns: 4, rows: 4 }, terrainTypes: ['road', 'sidewalk', 'grate', 'neon-accent'], type: 'tiles' },
    'cyberpunk-buildings-v1': { gridSize: { columns: 4, rows: 4 }, terrainTypes: ['building', 'window', 'roof', 'vent'], type: 'tiles' },
    'neon-alley-v1': { gridSize: { columns: 4, rows: 4 }, terrainTypes: ['alley-ground', 'puddle', 'brick-wall', 'grate'], type: 'tiles' },
    'tech-interior-v1': { gridSize: { columns: 4, rows: 4 }, terrainTypes: ['metal-floor', 'server-base', 'conduit', 'circuit'], type: 'tiles' },
    'industrial-v1': { gridSize: { columns: 4, rows: 4 }, terrainTypes: ['metal-plate', 'oil-stain', 'hazard-stripe', 'industrial-grate'], type: 'tiles' },
    'rooftop-v1': { gridSize: { columns: 4, rows: 4 }, terrainTypes: ['tar-roof', 'ac-unit', 'vent', 'dish'], type: 'tiles' },
    'seamless-asphalt-v1': { gridSize: { columns: 1, rows: 1 }, terrainTypes: ['road'], type: 'seamless' },

    // Object sprites - each cell is a complete object
    'market-stalls-v1': { gridSize: { columns: 4, rows: 4 }, terrainTypes: ['market-stall'], type: 'objects', objectSize: { width: 5, height: 5 } },
    'neon-signs-v1': { gridSize: { columns: 4, rows: 2 }, terrainTypes: ['neon-sign'], type: 'objects', objectSize: { width: 3, height: 3 } },
    'street-objects-v1': { gridSize: { columns: 4, rows: 1 }, terrainTypes: ['street-object'], type: 'objects', objectSize: { width: 3, height: 3 } }
};

function generateTileMetadata(info) {
    if (!info.gridSize) return null;

    const tiles = [];
    const { columns, rows } = info.gridSize;
    const { terrainTypes } = info;

    // Gemini generates 1024x1024 images
    const actualImageSize = 1024;
    const tileWidth = Math.floor(actualImageSize / columns);
    const tileHeight = Math.floor(actualImageSize / rows);

    // For horizontal sprite sheets (4x1), objects are in lower half
    const isHorizontalSprite = rows === 1 && columns > 1;
    const yStart = isHorizontalSprite ? 384 : 0; // Objects start around y=384
    const extractHeight = isHorizontalSprite ? 512 : tileHeight;

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
            const tileIndex = row * columns + col;

            tiles.push({
                id: `tile_${row}_${col}`,
                index: tileIndex,
                position: {
                    x: col * tileWidth,
                    y: yStart + (row * tileHeight)
                },
                size: {
                    width: tileWidth,
                    height: extractHeight
                },
                terrainType: terrainTypes[tileIndex % terrainTypes.length],
                walkable: true,
                properties: {}
            });
        }
    }

    return tiles;
}

console.log('Updating tileset metadata...\n');

for (const [id, info] of Object.entries(tilesetInfo)) {
    const metadataPath = path.join(tilesetsDir, `${id}.json`);

    if (!fs.existsSync(metadataPath)) {
        console.log(`⊘ Skipping ${id} (not found)`);
        continue;
    }

    try {
        // Read existing metadata
        const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));

        // Update tiles with correct positions
        metadata.tiles = generateTileMetadata(info);
        metadata.tileSize = 16; // Game tile size (tiles will be scaled)
        metadata.actualTileSize = info.gridSize ? Math.floor(1024 / info.gridSize.columns) : 1024;

        // Mark tileset type
        metadata.tilesetType = info.type || 'tiles'; // 'tiles', 'objects', 'seamless'

        // Add object size for object tilesets
        if (info.objectSize) {
            metadata.objectPlacementSize = info.objectSize;
        }

        // Write updated metadata
        fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

        console.log(`✓ Updated ${id} (${metadata.tiles?.length || 0} tiles, type: ${metadata.tilesetType})`);
    } catch (error) {
        console.error(`✗ Error updating ${id}:`, error.message);
    }
}

console.log('\n✓ Metadata update complete!');
console.log('Reload the map editor to see correct tiles.');
