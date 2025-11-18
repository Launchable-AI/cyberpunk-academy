# Tileset Generation Guide with Replicate

## Overview

This guide explains how to generate game tilesets using Replicate AI for the procedural map generation system.

---

## Replicate Models for Tileset Generation

### Recommended Models

Based on research and existing integration, here are the best Replicate models for pixel art tileset generation:

| Model | ID | Best For | Cost | Speed |
|-------|----|---------| ------| ------|
| **Ideogram v3 Turbo** ✅ | `ideogram-ai/ideogram-v3-turbo` | Pixel art, consistent style, text rendering | ~$0.03/img | Fast (~3s) |
| **Flux Schnell** | `black-forest-labs/flux-schnell` | Rapid iteration, testing prompts | ~$0.003/img | Very Fast (~1s) |
| **SDXL** | `stability-ai/stable-diffusion-3.5-medium` | Detailed textures, variety | ~$0.007/img | Medium (~5s) |

**Current Integration**: ✅ **Ideogram v3 Turbo** (already used for portraits in `scripts/generate-portraits.js`)

**Recommendation**: Continue using **Ideogram v3 Turbo** for consistency with existing assets.

---

## Alternative: Non-Replicate Options

If you need models specifically trained for pixel art/tilesets (not currently on Replicate):

### External Platforms with Pixel Art Models

| Platform | Model | Features |
|----------|-------|----------|
| **Civitai** | Pixel Art Diffusion XL | Dedicated pixel art model, free to download |
| **Stable Diffusion API** | Pixel Game Assets [FLUX] | Specifically trained for game assets |
| **PixelLab** | Native API | Built for game tilesets (MCP available) |

**Note**: These would require different integration than Replicate.

---

## Prompting Strategy for Tilesets

### Prompt Engineering for Pixel Art

Replicate's general-purpose models (like Ideogram) can generate pixel art with proper prompting:

#### Key Prompt Elements

1. **Style Declaration**: Explicitly state "pixel art"
2. **Resolution Specification**: Mention pixel dimensions (e.g., "16x16 pixels")
3. **View Angle**: Specify "top-down view" or "isometric"
4. **Grid Layout**: For multiple tiles, specify "arranged in a grid"
5. **Clean Edges**: Use "clean pixel art", "no anti-aliasing", "sharp edges"
6. **Color Palette**: Limit colors for authentic pixel art feel

### Example Prompts

#### Single Tileset Image (Grid of Tiles)

```
pixel art tileset, cyberpunk city street, top-down view,
16x16 pixel tiles arranged in a 4x4 grid,
includes: dark asphalt road, grey concrete sidewalk, neon street lights, manhole cover,
limited color palette, dark background with purple and blue neon accents,
clean sharp pixels, no anti-aliasing, no blurring,
retro game art style
```

**Output**: 64x64px image containing 16 different 16x16 tiles

#### Seamless Texture

```
seamless tileable texture, cyberpunk asphalt road, top-down view,
pixel art style, dark grey with white lane markings and subtle cracks,
32x32 pixels, perfectly tileable on all edges, repeating pattern,
clean pixel art, no anti-aliasing, dark urban atmosphere
```

**Output**: 32x32px seamless texture that can repeat infinitely

#### Tile Variations

```
pixel art sprite sheet, cyberpunk street objects, top-down view,
4 variations in a row: neon sign, trash can, street lamp, vending machine,
each 32x32 pixels with transparent background,
clean pixel art style, purple and blue neon glow,
no anti-aliasing, game asset style
```

**Output**: 128x32px sprite sheet with 4 objects

---

## Generation Script

### Based on Existing `generate-portraits.js`

Create `scripts/generate-tilesets.js`:

```javascript
import Replicate from 'replicate';
import fs from 'fs/promises';
import path from 'path';
import https from 'https';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_KEY,
});

// Tileset definitions
const tilesetDefinitions = [
  {
    id: 'cyberpunk-streets-v1',
    name: 'Cyberpunk Streets',
    type: 'grid', // 'grid' | 'seamless' | 'sprites'
    tileSize: 16,
    gridSize: { columns: 4, rows: 4 }, // Total: 64x64px image
    resolution: '64x64',
    prompt: `pixel art tileset, cyberpunk city street, top-down view,
16x16 pixel tiles arranged in a 4x4 grid,
includes: dark asphalt road, grey concrete sidewalk, neon accents, manhole cover,
limited color palette, dark background with purple and blue neon,
clean sharp pixels, no anti-aliasing, retro game style`,
    terrainTypes: ['road', 'sidewalk', 'grate', 'neon-accent']
  },
  {
    id: 'cyberpunk-buildings-v1',
    name: 'Cyberpunk Buildings',
    type: 'grid',
    tileSize: 16,
    gridSize: { columns: 4, rows: 4 },
    resolution: '64x64',
    prompt: `pixel art tileset, cyberpunk building walls, top-down view,
16x16 pixel tiles arranged in a 4x4 grid,
includes: dark building facades, windows with neon glow, ventilation, rooftop details,
limited color palette, dark greys with purple and cyan accents,
clean sharp pixels, no anti-aliasing, retro game style`,
    terrainTypes: ['building', 'window', 'roof', 'vent']
  },
  {
    id: 'seamless-asphalt-v1',
    name: 'Seamless Asphalt',
    type: 'seamless',
    tileSize: 32,
    resolution: '32x32',
    prompt: `seamless tileable texture, cyberpunk asphalt road, top-down view,
pixel art style, dark grey with white dashed lane markings,
32x32 pixels, perfectly tileable on all edges,
clean pixel art, no anti-aliasing, subtle texture variations`,
    terrainTypes: ['road']
  },
  {
    id: 'street-objects-v1',
    name: 'Street Objects',
    type: 'sprites',
    tileSize: 32,
    gridSize: { columns: 4, rows: 1 }, // 128x32px sprite sheet
    resolution: '128x32',
    prompt: `pixel art sprite sheet, cyberpunk street objects, top-down view,
4 objects in a row: neon sign, metal trash can, street lamp, vending machine,
each 32x32 pixels with dark background,
clean pixel art style, purple and blue neon glow,
no anti-aliasing, game asset style`,
    terrainTypes: ['object']
  }
];

/**
 * Download image from URL
 */
async function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    https.get(url, (response) => {
      const fileStream = fs.createWriteStream(filepath);
      response.pipe(fileStream);

      fileStream.on('finish', () => {
        fileStream.close();
        resolve();
      });

      fileStream.on('error', (err) => {
        fs.unlink(filepath);
        reject(err);
      });
    });
  });
}

/**
 * Generate tileset using Replicate
 */
async function generateTileset(definition) {
  console.log(`\n🎨 Generating: ${definition.name}`);
  console.log(`   Type: ${definition.type}`);
  console.log(`   Resolution: ${definition.resolution}`);
  console.log(`   Prompt: ${definition.prompt.substring(0, 100)}...`);

  try {
    const output = await replicate.run("ideogram-ai/ideogram-v3-turbo", {
      input: {
        prompt: definition.prompt,
        aspect_ratio: "1:1",
        style_type: "general",
        // For pixel art, we want sharp, non-realistic output
        magic_prompt_option: "off" // Disable magic prompt for precise control
      }
    });

    if (!output || output.length === 0) {
      throw new Error('No output received from Replicate');
    }

    const imageUrl = output[0];
    console.log(`   ✓ Generated: ${imageUrl}`);

    // Create output directory
    const outputDir = path.join(__dirname, '..', 'public', 'assets', 'tilesets', 'generated');
    await fs.mkdir(outputDir, { recursive: true });

    // Download image
    const imagePath = path.join(outputDir, `${definition.id}.png`);
    await downloadImage(imageUrl, imagePath);
    console.log(`   ✓ Saved: ${imagePath}`);

    // Generate metadata
    const metadata = {
      id: definition.id,
      name: definition.name,
      type: definition.type,
      tileSize: definition.tileSize,
      gridSize: definition.gridSize,
      imagePath: `assets/tilesets/generated/${definition.id}.png`,
      generatedAt: new Date().toISOString(),
      replicateModel: 'ideogram-ai/ideogram-v3-turbo',
      prompt: definition.prompt,
      terrainTypes: definition.terrainTypes,
      // Auto-generate tile metadata based on grid
      tiles: definition.gridSize ? generateTileMetadata(definition) : null
    };

    const metadataPath = path.join(outputDir, `${definition.id}.json`);
    await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2));
    console.log(`   ✓ Metadata: ${metadataPath}`);

    return metadata;

  } catch (error) {
    console.error(`   ✗ Error generating ${definition.name}:`, error.message);
    throw error;
  }
}

/**
 * Generate tile metadata based on grid layout
 */
function generateTileMetadata(definition) {
  if (!definition.gridSize) return null;

  const tiles = [];
  const { columns, rows } = definition.gridSize;
  const { tileSize, terrainTypes } = definition;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const tileIndex = row * columns + col;

      tiles.push({
        id: `tile_${row}_${col}`,
        index: tileIndex,
        position: { x: col * tileSize, y: row * tileSize },
        size: { width: tileSize, height: tileSize },
        // Auto-assign terrain type (can be manually refined later)
        terrainType: terrainTypes[tileIndex % terrainTypes.length],
        // Default properties (can be customized)
        walkable: true, // Manually set to false for obstacles
        properties: {}
      });
    }
  }

  return tiles;
}

/**
 * Generate all tilesets
 */
async function generateAllTilesets() {
  console.log('🚀 Starting tileset generation...\n');

  const results = [];

  for (const definition of tilesetDefinitions) {
    try {
      const metadata = await generateTileset(definition);
      results.push({ success: true, metadata });

      // Rate limiting - wait between requests
      await new Promise(resolve => setTimeout(resolve, 1000));

    } catch (error) {
      results.push({ success: false, error: error.message, id: definition.id });
    }
  }

  // Summary
  console.log('\n📊 Generation Summary:');
  console.log(`   Total: ${results.length}`);
  console.log(`   Success: ${results.filter(r => r.success).length}`);
  console.log(`   Failed: ${results.filter(r => !r.success).length}`);

  const totalCost = results.filter(r => r.success).length * 0.03;
  console.log(`   Estimated cost: $${totalCost.toFixed(2)}`);

  return results;
}

/**
 * Generate single tileset by ID
 */
async function generateSingleTileset(id) {
  const definition = tilesetDefinitions.find(def => def.id === id);

  if (!definition) {
    console.error(`❌ Tileset not found: ${id}`);
    console.log('Available tilesets:');
    tilesetDefinitions.forEach(def => console.log(`  - ${def.id}`));
    return;
  }

  await generateTileset(definition);
}

// CLI Usage
const args = process.argv.slice(2);

if (args.length === 0) {
  // Generate all
  generateAllTilesets();
} else {
  // Generate specific tileset
  generateSingleTileset(args[0]);
}
```

### Usage

```bash
# Generate all tilesets
node scripts/generate-tilesets.js

# Generate specific tileset
node scripts/generate-tilesets.js cyberpunk-streets-v1

# Cost estimate: ~$0.12 for 4 tilesets
```

---

## Post-Processing

### Refining Generated Images

Since Ideogram may not always produce perfect pixel art, you may need to:

1. **Manual Touch-up**: Use Aseprite, GIMP, or Photoshop to clean up pixels
2. **Resize/Downscale**: If generated at higher res, downscale with nearest-neighbor
3. **Color Reduction**: Reduce to indexed color palette for authentic pixel art
4. **Grid Extraction**: Use image processing to extract individual tiles

### Automated Processing (Optional)

```javascript
// scripts/process-tileset.js
import sharp from 'sharp';

/**
 * Process generated image to enforce pixel art standards
 */
async function processTileset(inputPath, outputPath, targetSize) {
  await sharp(inputPath)
    .resize(targetSize, targetSize, {
      kernel: 'nearest', // Preserve hard edges
      fit: 'fill'
    })
    .toFile(outputPath);

  console.log(`✓ Processed: ${outputPath}`);
}

// Example usage
await processTileset(
  'public/assets/tilesets/generated/cyberpunk-streets-v1.png',
  'public/assets/tilesets/generated/cyberpunk-streets-v1-processed.png',
  64 // 4x4 grid of 16px tiles
);
```

---

## Metadata Format

### Tileset Metadata JSON

```json
{
  "id": "cyberpunk-streets-v1",
  "name": "Cyberpunk Streets",
  "type": "grid",
  "tileSize": 16,
  "gridSize": {
    "columns": 4,
    "rows": 4
  },
  "imagePath": "assets/tilesets/generated/cyberpunk-streets-v1.png",
  "generatedAt": "2025-11-17T12:00:00Z",
  "replicateModel": "ideogram-ai/ideogram-v3-turbo",
  "prompt": "pixel art tileset, cyberpunk city street...",
  "terrainTypes": ["road", "sidewalk", "grate", "neon-accent"],
  "tiles": [
    {
      "id": "tile_0_0",
      "index": 0,
      "position": { "x": 0, "y": 0 },
      "size": { "width": 16, "height": 16 },
      "terrainType": "road",
      "walkable": true,
      "properties": {
        "speedModifier": 1.0,
        "soundType": "asphalt"
      }
    },
    {
      "id": "tile_0_1",
      "index": 1,
      "position": { "x": 16, "y": 0 },
      "size": { "width": 16, "height": 16 },
      "terrainType": "sidewalk",
      "walkable": true,
      "properties": {
        "speedModifier": 1.0,
        "soundType": "concrete"
      }
    }
    // ... 14 more tiles
  ]
}
```

---

## Loading Tilesets in Phaser

### AssetManager Integration

```javascript
// src/AssetManager.js - Add tileset loading

class AssetManager {
  static async loadGeneratedTilesets(scene) {
    const tilesetIds = [
      'cyberpunk-streets-v1',
      'cyberpunk-buildings-v1',
      'seamless-asphalt-v1',
      'street-objects-v1'
    ];

    for (const id of tilesetIds) {
      // Load metadata
      const metadataPath = `assets/tilesets/generated/${id}.json`;
      scene.load.json(`tileset-meta-${id}`, metadataPath);

      // Load image
      const imagePath = `assets/tilesets/generated/${id}.png`;
      scene.load.image(`tileset-${id}`, imagePath);
    }
  }
}

// In GameScene.js preload()
AssetManager.loadGeneratedTilesets(this);
```

---

## Testing Strategy

### Iteration Process

1. **Generate Initial Tileset**: Run script with first prompt
2. **Review Output**: Check if pixel art style matches expectations
3. **Refine Prompt**: Adjust prompt based on results
4. **Regenerate**: Run script again with updated prompt
5. **Manual Touch-up**: Use pixel art editor if needed
6. **Test in Game**: Load tileset in Phaser and verify appearance

### Quality Checklist

- [ ] Images are sharp, not blurry
- [ ] Pixel grid is clean (no anti-aliasing artifacts)
- [ ] Colors match game's cyberpunk palette
- [ ] Tiles are distinguishable from each other
- [ ] Seamless textures tile correctly (no visible seams)
- [ ] Objects have appropriate size (32x32 for props)
- [ ] Metadata correctly maps tile positions

---

## Cost Management

### Replicate Pricing (Ideogram v3 Turbo)

- **Per Image**: ~$0.03
- **Initial Setup**: 4-6 tilesets × $0.03 = $0.12-$0.18
- **Iterations**: 2-3 attempts per tileset = $0.36-$0.54 total

### Cost Optimization

1. **Test with Flux Schnell First**: Use cheaper/faster model for prompt testing
2. **Batch Generation**: Generate all tilesets in one session
3. **Cache Results**: Save successful generations, don't regenerate
4. **Incremental Expansion**: Start with 2-3 core tilesets, expand as needed

---

## Alternative Workflows

### Hybrid Approach: AI + Manual

1. Generate base tilesets with Replicate
2. Extract individual tiles
3. Manually edit/refine in Aseprite or Photoshop
4. Create additional variations manually
5. Export final tileset + metadata

### Using Pre-Made Tilesets with AI Variations

1. Start with existing pixel art tileset (e.g., from itch.io)
2. Use Replicate to generate variations matching the style
3. Use `background_image` parameter (if supported) for style consistency

---

## Troubleshooting

### Issue: Generated images are blurry

**Solution**: Add to prompt:
- "clean sharp pixels"
- "no anti-aliasing"
- "no blur"
- "retro game art style"

### Issue: Images are too high resolution

**Solution**:
- Specify exact pixel dimensions in prompt (e.g., "64x64 pixels total")
- Use post-processing script to downscale with nearest-neighbor

### Issue: Tiles don't look like pixel art

**Solution**:
- Try different model (Flux Schnell, SDXL with pixel art LoRA)
- Add reference images (if model supports)
- Use external pixel art model (Civitai) instead

### Issue: Inconsistent style across tilesets

**Solution**:
- Use same base prompt structure for all generations
- Generate all tilesets in same session
- Add detailed style description (color palette, shading style)

---

## Next Steps

1. ✅ Create generation script
2. Run script to generate initial tilesets
3. Review and refine prompts
4. Integrate with TileExtractor (see PROCEDURAL_MAP_DESIGN.md)
5. Load in Phaser and test rendering
6. Iterate on quality and style

---

## Resources

- [Replicate Ideogram Docs](https://replicate.com/ideogram-ai/ideogram-v3-turbo)
- [Pixel Art Prompting Guide](https://prompthero.com/stable-diffusion-pixel-art-prompts)
- [Phaser Tilemap Tutorial](https://phaser.io/tutorials/making-your-first-phaser-3-game/part9)
- [Aseprite](https://www.aseprite.org/) - Pixel art editor for touch-ups
