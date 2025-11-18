#!/usr/bin/env node

/**
 * Generate pixel art tilesets using multiple backends
 * Run: node scripts/generate-tilesets.js [tileset-id]
 *
 * Backends:
 * - openrouter: OpenRouter API (nano_banana, flux, etc.)
 * - replicate: Replicate API (ideogram, flux, etc.)
 *
 * Set via: TILESET_BACKEND=openrouter or TILESET_BACKEND=replicate
 */

import dotenv from 'dotenv';
import Replicate from 'replicate';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pipeline } from 'stream/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from .env.local
dotenv.config({ path: path.join(__dirname, '../.env.local') });

// Backend configuration
const BACKEND = process.env.TILESET_BACKEND || 'openrouter'; // 'openrouter' or 'replicate'

// Initialize Replicate (if using that backend)
const replicate = BACKEND === 'replicate' ? new Replicate({
    auth: process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN,
}) : null;

// Tileset definitions
const tilesetDefinitions = [
    {
        id: 'cyberpunk-streets-v1',
        name: 'Cyberpunk Streets',
        type: 'grid',
        tileSize: 16,
        gridSize: { columns: 4, rows: 4 },
        prompt: `pixel art tileset, cyberpunk city street tiles, top-down view,
16x16 pixel tiles arranged in a 4x4 grid,
includes: dark asphalt road with white lane markings, grey concrete sidewalk, metal manhole cover, neon street glow,
limited color palette, dark greys and blacks with purple and blue neon accents,
clean sharp pixels, no anti-aliasing, no blur, retro game art style`,
        terrainTypes: ['road', 'sidewalk', 'grate', 'neon-accent']
    },
    {
        id: 'cyberpunk-buildings-v1',
        name: 'Cyberpunk Buildings',
        type: 'grid',
        tileSize: 16,
        gridSize: { columns: 4, rows: 4 },
        prompt: `pixel art tileset, cyberpunk building walls and rooftops, top-down view,
16x16 pixel tiles arranged in a 4x4 grid,
includes: dark building facades, windows with cyan neon glow, air vents, rooftop details,
limited color palette, dark greys and blacks with cyan and purple accents,
clean sharp pixels, no anti-aliasing, no blur, retro game art style`,
        terrainTypes: ['building', 'window', 'roof', 'vent']
    },
    {
        id: 'seamless-asphalt-v1',
        name: 'Seamless Asphalt Road',
        type: 'seamless',
        tileSize: 32,
        gridSize: null,
        prompt: `seamless tileable texture, cyberpunk asphalt road surface, top-down view,
pixel art style, dark grey asphalt with white dashed center lane marking,
32x32 pixels total, perfectly tileable on all edges, repeating pattern,
clean sharp pixels, no anti-aliasing, subtle texture variations, dark urban atmosphere`,
        terrainTypes: ['road']
    },
    {
        id: 'street-objects-v1',
        name: 'Street Objects',
        type: 'sprites',
        tileSize: 32,
        gridSize: { columns: 4, rows: 1 },
        prompt: `pixel art sprite sheet, cyberpunk street objects, top-down view,
4 objects in a horizontal row: glowing neon sign, metal trash can, street lamp post, vending machine,
each object 32x32 pixels with dark background,
clean pixel art style, purple and blue neon glow effects,
no anti-aliasing, no blur, game asset style`,
        terrainTypes: ['object']
    },
    {
        id: 'neon-alley-v1',
        name: 'Neon Alleyway',
        type: 'grid',
        tileSize: 16,
        gridSize: { columns: 4, rows: 4 },
        prompt: `pixel art tileset, dark cyberpunk alley tiles, top-down view,
16x16 pixel tiles arranged in a 4x4 grid,
includes: wet dark pavement, puddles reflecting neon, brick walls, metal grates, graffiti,
limited color palette, very dark greys with vibrant pink and cyan neon reflections,
clean sharp pixels, no anti-aliasing, gritty urban atmosphere`,
        terrainTypes: ['alley-ground', 'puddle', 'brick-wall', 'grate']
    },
    {
        id: 'tech-interior-v1',
        name: 'Tech Interior',
        type: 'grid',
        tileSize: 16,
        gridSize: { columns: 4, rows: 4 },
        prompt: `pixel art tileset, cyberpunk tech room interior floor tiles, top-down view,
16x16 pixel tiles arranged in a 4x4 grid,
includes: metallic floor panels, server rack bases, cable conduits, glowing circuit patterns,
limited color palette, dark metals with cyan and green tech glow,
clean sharp pixels, no anti-aliasing, high-tech atmosphere`,
        terrainTypes: ['metal-floor', 'server-base', 'conduit', 'circuit']
    },
    {
        id: 'market-stalls-v1',
        name: 'Market Stalls',
        type: 'grid',
        tileSize: 16,
        gridSize: { columns: 4, rows: 4 },
        prompt: `pixel art tileset, cyberpunk street market tiles, top-down view,
16x16 pixel tiles arranged in a 4x4 grid,
includes: market stall bases, vendor tables, food cart tops, display counters,
limited color palette, worn metals and plastics with yellow and red neon accents,
clean sharp pixels, no anti-aliasing, bustling market feel`,
        terrainTypes: ['stall-base', 'vendor-table', 'cart', 'counter']
    },
    {
        id: 'industrial-v1',
        name: 'Industrial Zone',
        type: 'grid',
        tileSize: 16,
        gridSize: { columns: 4, rows: 4 },
        prompt: `pixel art tileset, cyberpunk industrial warehouse tiles, top-down view,
16x16 pixel tiles arranged in a 4x4 grid,
includes: rusted metal plates, oil stains, warning stripes, industrial grating,
limited color palette, dark rusted browns and greys with orange hazard markings,
clean sharp pixels, no anti-aliasing, gritty industrial atmosphere`,
        terrainTypes: ['metal-plate', 'oil-stain', 'hazard-stripe', 'industrial-grate']
    },
    {
        id: 'rooftop-v1',
        name: 'Rooftop Details',
        type: 'grid',
        tileSize: 16,
        gridSize: { columns: 4, rows: 4 },
        prompt: `pixel art tileset, cyberpunk rooftop tiles, top-down view,
16x16 pixel tiles arranged in a 4x4 grid,
includes: tar roofing, AC units, vents, satellite dishes, solar panels with neon glow,
limited color palette, dark roof materials with cyan tech accents,
clean sharp pixels, no anti-aliasing, urban rooftop atmosphere`,
        terrainTypes: ['tar-roof', 'ac-unit', 'vent', 'dish']
    },
    {
        id: 'neon-signs-v1',
        name: 'Neon Signs Collection',
        type: 'sprites',
        tileSize: 32,
        gridSize: { columns: 4, rows: 2 },
        prompt: `pixel art sprite sheet, cyberpunk neon signs, top-down and side view,
8 signs in a 4x2 grid, each 32x32 pixels with dark background,
includes: ramen shop, tech repair, bar, nightclub, data broker, cyber clinic, weapon shop, arcade,
vibrant neon colors: pink, cyan, purple, yellow,
clean pixel art style, glowing neon tube effects,
no anti-aliasing, no blur, game asset style`,
        terrainTypes: ['neon-sign']
    }
];

/**
 * Download image from URL or save base64 data
 */
async function downloadImage(url, filepath) {
    // Check if it's a base64 data URL
    if (url.startsWith('data:image/')) {
        // Extract base64 data
        const matches = url.match(/^data:image\/\w+;base64,(.+)$/);
        if (!matches) {
            throw new Error('Invalid base64 data URL');
        }

        const base64Data = matches[1];
        const buffer = Buffer.from(base64Data, 'base64');
        fs.writeFileSync(filepath, buffer);
    } else {
        // Regular HTTP URL
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Failed to download: ${response.statusText}`);
        }
        const fileStream = fs.createWriteStream(filepath);
        await pipeline(response.body, fileStream);
    }
}

/**
 * Generate image using OpenRouter (Gemini Image Generation)
 */
async function generateWithOpenRouter(prompt) {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
        throw new Error('OPENROUTER_API_KEY not found');
    }

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'google/gemini-2.5-flash-image-preview',
            messages: [{
                role: 'user',
                content: prompt
            }],
            modalities: ['image', 'text'],
            image_config: {
                aspect_ratio: '1:1'
            }
        })
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`OpenRouter error: ${error}`);
    }

    const data = await response.json();

    // Extract image from response
    const message = data.choices[0].message;

    if (!message.images || message.images.length === 0) {
        throw new Error('No images in OpenRouter response');
    }

    // Return base64 data URL
    return message.images[0].image_url.url;
}

/**
 * Generate image using Replicate
 */
async function generateWithReplicate(prompt) {
    const output = await replicate.run("ideogram-ai/ideogram-v3-turbo", {
        input: {
            prompt: prompt,
            aspect_ratio: "1:1",
            style_type: "General",
            magic_prompt_option: "Off"
        }
    });

    return output; // URL string
}

/**
 * Generate tile metadata based on grid layout
 * Note: Gemini generates 1024x1024 images, so for 4x4 grid, each tile is 256x256
 */
function generateTileMetadata(definition) {
    if (!definition.gridSize) return null;

    const tiles = [];
    const { columns, rows } = definition.gridSize;
    const { terrainTypes } = definition;

    // Gemini generates 1024x1024 images by default
    const actualImageSize = 1024;
    const actualTileSize = Math.floor(actualImageSize / columns);

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
            const tileIndex = row * columns + col;

            tiles.push({
                id: `tile_${row}_${col}`,
                index: tileIndex,
                position: { x: col * actualTileSize, y: row * actualTileSize },
                size: { width: actualTileSize, height: actualTileSize },
                terrainType: terrainTypes[tileIndex % terrainTypes.length],
                // Default to walkable, manually adjust later if needed
                walkable: true,
                properties: {}
            });
        }
    }

    return tiles;
}

/**
 * Generate tileset using selected backend
 */
async function generateTileset(definition) {
    console.log(`\nGenerating: ${definition.name}`);
    console.log(`Backend: ${BACKEND}`);
    console.log(`Type: ${definition.type}`);
    console.log(`Tile Size: ${definition.tileSize}px`);
    if (definition.gridSize) {
        console.log(`Grid: ${definition.gridSize.columns}x${definition.gridSize.rows}`);
    }
    console.log(`Prompt: ${definition.prompt.substring(0, 100)}...`);

    try {
        let imageUrl;

        // Generate based on backend
        if (BACKEND === 'openrouter') {
            imageUrl = await generateWithOpenRouter(definition.prompt);
        } else if (BACKEND === 'replicate') {
            imageUrl = await generateWithReplicate(definition.prompt);
        } else {
            throw new Error(`Unknown backend: ${BACKEND}`);
        }

        if (!imageUrl) {
            throw new Error(`No output received from ${BACKEND}`);
        }

        console.log(`✓ Generated image URL: ${imageUrl}`);

        // Create output directory
        const outputDir = path.join(__dirname, '..', 'public', 'assets', 'tilesets', 'generated');
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        // Download image
        const imagePath = path.join(outputDir, `${definition.id}.png`);
        await downloadImage(imageUrl, imagePath);
        console.log(`✓ Saved image: ${imagePath}`);

        // Generate metadata
        const metadata = {
            id: definition.id,
            name: definition.name,
            type: definition.type,
            tileSize: definition.tileSize,
            gridSize: definition.gridSize,
            imagePath: `assets/tilesets/generated/${definition.id}.png`,
            generatedAt: new Date().toISOString(),
            backend: BACKEND,
            model: BACKEND === 'replicate' ? 'ideogram-ai/ideogram-v3-turbo' : 'openrouter/nano-banana',
            prompt: definition.prompt,
            terrainTypes: definition.terrainTypes,
            tiles: generateTileMetadata(definition)
        };

        const metadataPath = path.join(outputDir, `${definition.id}.json`);
        fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));
        console.log(`✓ Saved metadata: ${metadataPath}`);

        return { success: true, metadata };

    } catch (error) {
        console.error(`✗ Error generating ${definition.name}:`, error.message);
        return { success: false, error: error.message, id: definition.id };
    }
}

/**
 * Generate all tilesets
 */
async function generateAllTilesets() {
    console.log('═══════════════════════════════════════');
    console.log('  Tileset Generator');
    console.log(`  Backend: ${BACKEND.toUpperCase()}`);
    console.log('═══════════════════════════════════════\n');

    const results = [];

    for (const definition of tilesetDefinitions) {
        try {
            const result = await generateTileset(definition);
            results.push(result);

            // Rate limiting - wait between requests
            await new Promise(resolve => setTimeout(resolve, 2000));

        } catch (error) {
            results.push({ success: false, error: error.message, id: definition.id });
        }
    }

    // Summary
    console.log('\n═══════════════════════════════════════');
    console.log('  Generation Complete!');
    console.log('═══════════════════════════════════════\n');
    console.log(`Total: ${results.length}`);
    console.log(`Success: ${results.filter(r => r.success).length}`);
    console.log(`Failed: ${results.filter(r => !r.success).length}`);

    const totalCost = results.filter(r => r.success).length * 0.03;
    console.log(`\nEstimated cost: $${totalCost.toFixed(2)}`);

    console.log('\nTilesets saved to: public/assets/tilesets/generated/');
    console.log('\nNext steps:');
    console.log('1. Review generated tilesets in public/assets/tilesets/generated/');
    console.log('2. Check metadata JSON files for tile mapping');
    console.log('3. Implement TileExtractor to load these in the game');

    return results;
}

/**
 * Generate single tileset by ID
 */
async function generateSingleTileset(id) {
    console.log('═══════════════════════════════════════');
    console.log('  Tileset Generator');
    console.log(`  Backend: ${BACKEND.toUpperCase()}`);
    console.log('═══════════════════════════════════════\n');

    const definition = tilesetDefinitions.find(def => def.id === id);

    if (!definition) {
        console.error(`❌ Tileset not found: ${id}`);
        console.log('\nAvailable tilesets:');
        tilesetDefinitions.forEach(def => console.log(`  - ${def.id}`));
        return;
    }

    await generateTileset(definition);

    console.log('\n✓ Generation complete!');
    console.log(`Estimated cost: $0.03`);
}

/**
 * Main function
 */
async function main() {
    // Check for API token based on backend
    if (BACKEND === 'replicate') {
        const apiKey = process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;
        if (!apiKey) {
            console.error('❌ REPLICATE_API_KEY environment variable not set!');
            console.log('\nSet it in .env.local:');
            console.log('REPLICATE_API_KEY=your_token_here');
            process.exit(1);
        }
    } else if (BACKEND === 'openrouter') {
        const apiKey = process.env.OPENROUTER_API_KEY;
        if (!apiKey) {
            console.error('❌ OPENROUTER_API_KEY environment variable not set!');
            console.log('\nSet it in .env.local:');
            console.log('OPENROUTER_API_KEY=your_token_here');
            process.exit(1);
        }
    }

    console.log(`✓ API key found for ${BACKEND}\n`);

    // CLI Usage
    const args = process.argv.slice(2);

    if (args.length === 0) {
        // Generate all
        await generateAllTilesets();
    } else {
        // Generate specific tileset
        await generateSingleTileset(args[0]);
    }
}

// Run
main().catch(console.error);
