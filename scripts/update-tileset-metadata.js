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
    'cyberpunk-streets-v1': { gridSize: { columns: 4, rows: 4 }, terrainTypes: ['road', 'sidewalk', 'grate', 'neon-accent'] },
    'cyberpunk-buildings-v1': { gridSize: { columns: 4, rows: 4 }, terrainTypes: ['building', 'window', 'roof', 'vent'] },
    'neon-alley-v1': { gridSize: { columns: 4, rows: 4 }, terrainTypes: ['alley-ground', 'puddle', 'brick-wall', 'grate'] },
    'tech-interior-v1': { gridSize: { columns: 4, rows: 4 }, terrainTypes: ['metal-floor', 'server-base', 'conduit', 'circuit'] },
    'market-stalls-v1': { gridSize: { columns: 5, rows: 5 }, terrainTypes: ['stall-base', 'vendor-table', 'cart', 'counter', 'display'] },
    'industrial-v1': { gridSize: { columns: 4, rows: 4 }, terrainTypes: ['metal-plate', 'oil-stain', 'hazard-stripe', 'industrial-grate'] },
    'rooftop-v1': { gridSize: { columns: 4, rows: 4 }, terrainTypes: ['tar-roof', 'ac-unit', 'vent', 'dish'] },
    'neon-signs-v1': { gridSize: { columns: 4, rows: 2 }, terrainTypes: ['neon-sign'] },
    'seamless-asphalt-v1': { gridSize: { columns: 1, rows: 1 }, terrainTypes: ['road'], seamless: true },
    'street-objects-v1': { gridSize: { columns: 4, rows: 1 }, terrainTypes: ['neon-sign', 'trash-can', 'street-lamp', 'vending-machine'] }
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

        // Write updated metadata
        fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

        console.log(`✓ Updated ${id} (${metadata.tiles?.length || 0} tiles)`);
    } catch (error) {
        console.error(`✗ Error updating ${id}:`, error.message);
    }
}

console.log('\n✓ Metadata update complete!');
console.log('Reload the map editor to see correct tiles.');
