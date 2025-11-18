# Tileset Generation Backends

The tileset generator now supports multiple AI backends for flexibility and reliability.

## Available Backends

### 1. **OpenRouter** (Default)
- **Model**: `google/gemini-2.5-flash-image-preview`
- **API Key**: `OPENROUTER_API_KEY` in `.env.local`
- **Pros**: More reliable, supports multiple models
- **Cons**: Returns base64 images (larger bandwidth)
- **Cost**: Varies by model

### 2. **Replicate**
- **Model**: `ideogram-ai/ideogram-v3-turbo`
- **API Key**: `REPLICATE_API_KEY` in `.env.local`
- **Pros**: Good for pixel art, direct image URLs
- **Cons**: Sometimes has downtime
- **Cost**: ~$0.03 per image

## Usage

### Set Backend via Environment Variable

```bash
# Use OpenRouter (default)
TILESET_BACKEND=openrouter node scripts/generate-tilesets.js

# Use Replicate
TILESET_BACKEND=replicate node scripts/generate-tilesets.js

# Generate specific tileset
TILESET_BACKEND=openrouter node scripts/generate-tilesets.js neon-alley-v1
```

### Or Set in .env.local

```env
# Add to .env.local
TILESET_BACKEND=openrouter
```

## Generated Tilesets

Run the script to generate all 10 tilesets:

```bash
node scripts/generate-tilesets.js
```

### Available Tilesets

1. **cyberpunk-streets-v1** - Roads, sidewalks, manholes
2. **cyberpunk-buildings-v1** - Building facades, windows, vents
3. **seamless-asphalt-v1** - Seamless road texture
4. **street-objects-v1** - Neon signs, trash cans, lamps
5. **neon-alley-v1** - Dark alleys, puddles, graffiti
6. **tech-interior-v1** - Server rooms, circuit floors
7. **market-stalls-v1** - Vendor tables, carts
8. **industrial-v1** - Metal plates, hazard stripes
9. **rooftop-v1** - Rooftop tiles, AC units
10. **neon-signs-v1** - Collection of neon shop signs

## Map Editor Integration

The map editor will automatically load all generated tilesets from:
```
public/assets/tilesets/generated/
```

Once generated, reload the map editor to see new tiles in the palette.

## Troubleshooting

**OpenRouter returns no images?**
- Check that `OPENROUTER_API_KEY` is set
- Verify the model supports image generation

**Replicate returns 500 errors?**
- Replicate may be down temporarily
- Switch to OpenRouter: `TILESET_BACKEND=openrouter`

**Can't find generated images?**
- Check `public/assets/tilesets/generated/` directory
- Verify generation completed without errors
