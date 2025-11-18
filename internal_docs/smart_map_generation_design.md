# Smart Map Generation System Design

## Problem
Current AI generation places tiles randomly without understanding spatial relationships, zoning, or playability. Maps are incoherent messes.

## Solution: Multi-Stage Intelligent Generation

### Architecture

```
User Prompt
    ↓
Stage 1: Strategic Planning (Claude/GPT-4)
    - Define zones (roads, buildings, markets, etc.)
    - Create high-level layout
    - Output: Zone map with boundaries
    ↓
Stage 2: Tactical Placement (Claude/GPT-4)
    - Fill each zone with appropriate tiles
    - Follow tileset rules
    - Output: Detailed tile placements
    ↓
Stage 3: Validation & Refinement (Optional)
    - Check connectivity
    - Ensure playability
    - Fill gaps
    ↓
Final Map
```

## Stage 1: Strategic Planning

### Input
- User prompt: "create a cyberpunk market district"
- Map dimensions: 64×48
- Available zones: streets, buildings, markets, alleys, tech-labs, industrial

### LLM Task
Generate high-level zone layout using structured output:

```json
{
  "zones": [
    {
      "id": "main-street",
      "type": "street",
      "bounds": {"x": 0, "y": 20, "width": 64, "height": 5},
      "direction": "horizontal"
    },
    {
      "id": "market-area-1",
      "type": "market",
      "bounds": {"x": 10, "y": 5, "width": 20, "height": 12},
      "density": "high"
    },
    {
      "id": "building-block-1",
      "type": "building",
      "bounds": {"x": 35, "y": 5, "width": 15, "height": 15},
      "buildingCount": 2
    }
  ],
  "roads": [
    {"from": {"x": 0, "y": 20}, "to": {"x": 64, "y": 20}, "width": 5}
  ],
  "coherenceNotes": "Market areas accessible from main street, buildings create city blocks"
}
```

### Model Configuration
```javascript
{
  model: "anthropic/claude-3.5-sonnet",
  temperature: 0.3,
  response_format: {
    type: "json_schema",
    schema: zoneLayoutSchema
  }
}
```

## Stage 2: Tactical Tile Placement

### Input
- Zone layout from Stage 1
- Detailed tileset rules
- Tile type catalog

### Tileset Metadata Enhancement

Create comprehensive tile guide with:

```json
{
  "tilesets": {
    "cyberpunk-streets": {
      "tiles": {
        "road": {
          "description": "Dark asphalt road surface",
          "usage": "Main roads, should be 3-5 tiles wide",
          "connectsWith": ["road", "sidewalk"],
          "blockMovement": false,
          "visualFeatures": ["lane markings", "dark surface"]
        },
        "sidewalk": {
          "description": "Concrete pedestrian walkway",
          "usage": "Borders roads, connects walkable areas",
          "connectsWith": ["road", "sidewalk", "building"],
          "blockMovement": false,
          "typicalWidth": "1-2 tiles"
        }
      }
    },
    "market-stalls": {
      "tiles": {
        "market-stall": {
          "description": "Complete market vendor booth",
          "usage": "Place in market zones, 2×2 spacing",
          "blockMovement": true,
          "placementRules": ["clusters of 4-8", "accessible from all sides", "2×2 footprint"],
          "visualFeatures": ["vendor tables", "display cases", "storage"]
        }
      }
    }
  }
}
```

### LLM Task
Fill each zone with tiles following rules:

```json
{
  "tilePlacements": [
    {
      "zoneId": "main-street",
      "tiles": [
        {"x": 0, "y": 20, "type": "road"},
        {"x": 1, "y": 20, "type": "road"},
        // ... all road tiles
      ]
    },
    {
      "zoneId": "market-area-1",
      "pattern": "grid",
      "tiles": [
        {"x": 10, "y": 5, "type": "stall-base"},
        {"x": 12, "y": 5, "type": "vendor-table"},
        // ... market tiles in organized grid
      ]
    }
  ]
}
```

## Structured Output Schema

### Zone Layout Schema
```javascript
const zoneLayoutSchema = {
  type: "object",
  properties: {
    zones: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          type: { enum: ["street", "building", "market", "alley", "tech-lab", "industrial", "rooftop"] },
          bounds: {
            type: "object",
            properties: {
              x: { type: "integer", minimum: 0, maximum: 63 },
              y: { type: "integer", minimum: 0, maximum: 47 },
              width: { type: "integer", minimum: 3 },
              height: { type: "integer", minimum: 3 }
            },
            required: ["x", "y", "width", "height"]
          }
        },
        required: ["id", "type", "bounds"]
      }
    },
    roads: {
      type: "array",
      items: {
        type: "object",
        properties: {
          from: { type: "object", properties: { x: { type: "integer" }, y: { type: "integer" } } },
          to: { type: "object", properties: { x: { type: "integer" }, y: { type: "integer" } } },
          width: { type: "integer", minimum: 3, maximum: 7 }
        }
      }
    }
  },
  required: ["zones", "roads"]
};
```

### Tile Placement Schema
```javascript
const tilePlacementSchema = {
  type: "object",
  properties: {
    tiles: {
      type: "array",
      items: {
        type: "object",
        properties: {
          x: { type: "integer", minimum: 0, maximum: 63 },
          y: { type: "integer", minimum: 0, maximum: 47 },
          type: { type: "string" }
        },
        required: ["x", "y", "type"]
      },
      minItems: 50,
      maxItems: 2000
    },
    description: { type: "string" }
  },
  required: ["tiles", "description"]
};
```

## Implementation Plan

### File Structure
```
scripts/
  generate-smart-map.js          # Main orchestrator

src/systems/
  SmartMapGenerator.js           # Multi-stage generation
  TilesetSemantics.js            # Enhanced metadata
  ZonePlanner.js                 # Stage 1: Planning
  TilePlacer.js                  # Stage 2: Placement
  MapValidator.js                # Stage 3: Validation
```

### SmartMapGenerator.js

```javascript
export class SmartMapGenerator {
  constructor(apiKey, model = 'anthropic/claude-3.5-sonnet') {
    this.apiKey = apiKey;
    this.model = model;
    this.tilesetMetadata = this.loadTilesetMetadata();
  }

  async generateMap(prompt, dimensions = {width: 64, height: 48}) {
    console.log('🎨 Starting smart map generation...');

    // Stage 1: Strategic Planning
    const zones = await this.planZones(prompt, dimensions);
    console.log('✓ Stage 1: Zones planned:', zones.zones.length);

    // Stage 2: Tactical Placement
    const tiles = await this.placeTiles(zones, dimensions);
    console.log('✓ Stage 2: Tiles placed:', tiles.length);

    // Stage 3: Validation (optional)
    const validated = await this.validateMap(tiles, zones, dimensions);
    console.log('✓ Stage 3: Map validated');

    return {
      width: dimensions.width,
      height: dimensions.height,
      tiles: validated.tiles,
      zones: zones.zones,
      metadata: {
        prompt,
        generatedAt: new Date().toISOString(),
        stages: ['planning', 'placement', 'validation']
      }
    };
  }

  async planZones(prompt, dimensions) {
    const response = await fetch('http://localhost:3002/api/map-generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        messages: [{
          role: 'user',
          content: `You are a city planner creating zone layouts for a ${dimensions.width}×${dimensions.height} tile cyberpunk city.

User wants: "${prompt}"

Create a strategic zone layout with:
- Road network (main roads 5 tiles wide, side streets 3 tiles)
- Building blocks (rectangular, 8-15 tiles per side)
- Special zones (markets, tech labs, industrial areas)
- Alleys between buildings (2-3 tiles wide)

RULES:
- Zones must not overlap
- Roads must connect
- Buildings need road access
- Leave space between zones

Return ONLY valid JSON (no markdown):
{
  "zones": [
    {"id": "main-road-1", "type": "street", "bounds": {"x": 0, "y": 20, "width": 64, "height": 5}},
    {"id": "market-1", "type": "market", "bounds": {"x": 10, "y": 5, "width": 20, "height": 12}}
  ],
  "roads": [
    {"from": {"x": 0, "y": 22}, "to": {"x": 64, "y": 22}, "width": 5}
  ],
  "description": "Layout description"
}`
        }],
        temperature: 0.3
      })
    });

    const data = await response.json();
    return JSON.parse(this.extractJSON(data.choices[0].message.content));
  }

  async placeTiles(zones, dimensions) {
    const allTiles = [];

    // Process each zone
    for (const zone of zones.zones) {
      const zoneTiles = await this.fillZone(zone, dimensions);
      allTiles.push(...zoneTiles);
    }

    // Add roads
    for (const road of zones.roads) {
      const roadTiles = this.generateRoad(road);
      allTiles.push(...roadTiles);
    }

    return allTiles;
  }

  async fillZone(zone, dimensions) {
    const zoneGuide = this.getZoneGuide(zone.type);

    const response = await fetch('http://localhost:3002/api/map-generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        messages: [{
          role: 'user',
          content: `Fill zone "${zone.id}" (type: ${zone.type}) with appropriate tiles.

Zone bounds: x=${zone.bounds.x} to ${zone.bounds.x + zone.bounds.width}, y=${zone.bounds.y} to ${zone.bounds.y + zone.bounds.height}

${zoneGuide}

Return ONLY valid JSON:
{
  "tiles": [
    {"x": 10, "y": 5, "type": "stall-base"},
    {"x": 11, "y": 5, "type": "vendor-table"}
  ],
  "pattern": "grid|organic|scattered"
}`
        }],
        temperature: 0.4
      })
    });

    const data = await response.json();
    const result = JSON.parse(this.extractJSON(data.choices[0].message.content));
    return result.tiles;
  }

  getZoneGuide(zoneType) {
    const guides = {
      market: `
MARKET ZONE GUIDE:
- Use: stall-base, vendor-table, cart, counter
- Pattern: Regular grid, 2×2 per stall, 1 tile spacing between
- Layout: Rows of 3-5 stalls
- Ground: Use market-stalls tileset
- Example: Place stalls at (x, y), (x+3, y), (x+6, y) for a row
`,
      building: `
BUILDING ZONE GUIDE:
- Use: building, window, roof, vent
- Pattern: Rectangular blocks, minimum 4×4
- Layout: Solid blocks with windows on edges
- Separate buildings by 2-3 tile alleys
- Use building tileset, add variety with window/vent tiles
`,
      street: `
STREET ZONE GUIDE:
- Use: road, sidewalk
- Pattern: Linear, consistent width
- Main roads: 5 tiles wide (2 road + 1 sidewalk each side)
- Side streets: 3 tiles wide
- Intersections: Where roads cross
`,
      'tech-lab': `
TECH LAB ZONE GUIDE:
- Use: metal-floor, server-base, conduit, circuit
- Pattern: Grid of server racks, circuit pathways
- Layout: Rows of server-base, circuit accents
- Interior space, typically rectangular
`,
      alley: `
ALLEY ZONE GUIDE:
- Use: alley-ground, puddle, brick-wall, grate
- Pattern: Narrow corridor (2-3 tiles wide)
- Layout: Connect between buildings
- Add puddles sporadically for atmosphere
`,
      industrial: `
INDUSTRIAL ZONE GUIDE:
- Use: metal-plate, oil-stain, hazard-stripe, industrial-grate
- Pattern: Large open areas with hazard markings
- Layout: Warehouse floors, loading zones
- Add oil stains and grates for detail
`
    };

    return guides[zoneType] || 'Use appropriate tiles for this zone type.';
  }

  generateRoad(road) {
    // Generate road tiles connecting from → to
    const tiles = [];
    const { from, to, width } = road;

    // Horizontal road
    if (from.y === to.y) {
      const y = from.y;
      for (let x = from.x; x <= to.x; x++) {
        for (let dy = 0; dy < width; dy++) {
          const tileY = y + dy - Math.floor(width / 2);
          tiles.push({
            x,
            y: tileY,
            type: dy === 0 || dy === width - 1 ? 'sidewalk' : 'road'
          });
        }
      }
    }
    // Vertical road
    else if (from.x === to.x) {
      const x = from.x;
      for (let y = from.y; y <= to.y; y++) {
        for (let dx = 0; dx < width; dx++) {
          const tileX = x + dx - Math.floor(width / 2);
          tiles.push({
            x: tileX,
            y,
            type: dx === 0 || dx === width - 1 ? 'sidewalk' : 'road'
          });
        }
      }
    }

    return tiles;
  }

  async validateMap(tiles, zones, dimensions) {
    // Check for issues
    const issues = this.findMapIssues(tiles, zones, dimensions);

    if (issues.length === 0) {
      return { tiles, valid: true };
    }

    console.log('⚠ Found issues:', issues);

    // Optional: Ask LLM to fix issues
    // For now, just return as-is
    return { tiles, valid: false, issues };
  }

  findMapIssues(tiles, zones, dimensions) {
    const issues = [];

    // Check for isolated zones
    // Check for disconnected roads
    // Check for overlapping tiles
    // etc.

    return issues;
  }

  extractJSON(content) {
    // Extract JSON from markdown code blocks or plain text
    const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/) ||
                     content.match(/```\s*([\s\S]*?)\s*```/) ||
                     content.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }

    return jsonMatch[1] || jsonMatch[0];
  }

  loadTilesetMetadata() {
    // Load from enhanced tileset guide
    return {
      // Comprehensive tile descriptions
      // Usage rules
      // Visual features
      // Placement patterns
    };
  }
}
```

## Enhanced Tileset Metadata

### Create Semantic Tile Catalog

```json
{
  "version": "1.0",
  "tilesets": [
    {
      "id": "cyberpunk-streets",
      "name": "Cyberpunk Streets",
      "purpose": "Roads, sidewalks, urban infrastructure",
      "tiles": [
        {
          "type": "road",
          "description": "Dark asphalt road with white lane markings",
          "semanticMeaning": "Driveable surface, main thoroughfare",
          "usageRules": [
            "Roads should be 3-5 tiles wide",
            "Roads should connect in networks",
            "Roads should have sidewalks on edges"
          ],
          "connectsWith": ["road", "sidewalk", "intersection"],
          "blockMovement": false,
          "typicalPatterns": [
            "Horizontal streets",
            "Vertical streets",
            "Grid intersections"
          ],
          "visualFeatures": ["dark surface", "lane markings", "asphalt texture"]
        },
        {
          "type": "sidewalk",
          "description": "Concrete pedestrian walkway",
          "semanticMeaning": "Walkable border between roads and buildings",
          "usageRules": [
            "1-2 tiles wide",
            "Borders roads",
            "Connects walkable areas"
          ],
          "connectsWith": ["road", "sidewalk", "building", "market"],
          "blockMovement": false
        }
      ]
    },
    {
      "id": "market-stalls",
      "name": "Market Stalls",
      "purpose": "Street markets, vendor areas",
      "placementType": "object",
      "objectSize": {"width": 2, "height": 2},
      "tiles": [
        {
          "type": "market-stall",
          "description": "Complete vendor booth with display",
          "semanticMeaning": "Single market vendor unit",
          "usageRules": [
            "Place in market zones",
            "2×2 footprint per stall",
            "Arrange in rows/grids",
            "Leave 1-2 tiles between for walkways"
          ],
          "blockMovement": true,
          "typicalPatterns": [
            "Market rows: 4-6 stalls in line",
            "Market grid: 3×3 arrangement",
            "Scattered: Random placement in plaza"
          ],
          "visualFeatures": ["vendor tables", "display cases", "goods", "canopy"]
        }
      ]
    }
  ]
}
```

## Vision-Assisted Analysis (Optional)

### For Unknown/New Tilesets

If we want the LLM to understand tiles visually:

```javascript
async analyzeTileset(tilesetImage) {
  const response = await fetch('http://localhost:3002/api/vision-analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'anthropic/claude-3.5-sonnet', // Vision model
      messages: [{
        role: 'user',
        content: [
          {
            type: 'text',
            text: 'Analyze this tileset image. Describe each tile, suggest usage rules, and identify patterns.'
          },
          {
            type: 'image_url',
            image_url: { url: tilesetImage }
          }
        ]
      }]
    })
  });

  // LLM generates metadata automatically
  return metadata;
}
```

**Note:** Probably overkill for now, but useful for auto-generating metadata for new tilesets.

## Coherence Rules Engine

### Pattern Library

```javascript
const patterns = {
  cityBlock: {
    structure: [
      "Building blocks surrounded by roads",
      "Alleys between buildings",
      "Sidewalks border roads"
    ],
    tiles: [
      { zone: "road", percentage: 25 },
      { zone: "building", percentage: 50 },
      { zone: "sidewalk", percentage: 15 },
      { zone: "alley", percentage: 10 }
    ]
  },
  marketDistrict: {
    structure: [
      "Central plaza with market stalls",
      "Roads provide access",
      "Buildings frame the market"
    ],
    tiles: [
      { zone: "market", percentage: 40 },
      { zone: "sidewalk", percentage: 20 },
      { zone: "road", percentage: 20 },
      { zone: "building", percentage: 20 }
    ]
  }
};
```

## Model Selection

### Recommended Models

**Strategic Planning (Stage 1):**
- `anthropic/claude-3.5-sonnet` - Best spatial reasoning
- `openai/gpt-4-turbo` - Good structured output

**Tactical Placement (Stage 2):**
- `anthropic/claude-3.5-sonnet` - Detailed tile rules
- `openai/gpt-4` - Good pattern following

**Validation (Stage 3):**
- `anthropic/claude-3-haiku` - Fast, cheap validation
- Or rule-based (no LLM needed)

## API Integration

### Server Endpoint Enhancement

```javascript
// server/index.js - Add structured output support

app.post('/api/map-generate-structured', async (req, res) => {
  const { messages, schema, model } = req.body;

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: model || 'anthropic/claude-3.5-sonnet',
      messages,
      temperature: 0.3,
      response_format: schema ? { type: 'json_object' } : undefined
    })
  });

  return res.json(await response.json());
});
```

## Testing Strategy

### Test Cases

1. **"Create a downtown district"**
   - Should generate: Roads in grid, buildings in blocks, sidewalks
   - Validation: Roads connect, buildings accessible

2. **"Generate a market area"**
   - Should generate: Market stalls in rows, roads for access
   - Validation: Stalls spaced properly, walkable paths

3. **"Make an industrial zone"**
   - Should generate: Large open areas, hazard markings
   - Validation: Proper tile usage, coherent layout

## Cost Estimation

### Per Map Generation

**Stage 1 (Planning):**
- Model: Claude 3.5 Sonnet
- Tokens: ~1,000 input, ~500 output
- Cost: ~$0.003

**Stage 2 (Placement):**
- Model: Claude 3.5 Sonnet
- Tokens: ~2,000 input, ~3,000 output (500 tiles)
- Cost: ~$0.015

**Stage 3 (Validation):**
- Model: Claude 3 Haiku or rule-based
- Cost: ~$0.001 or free

**Total: ~$0.02 per map**

## Next Steps

1. Create enhanced tileset metadata JSON
2. Implement SmartMapGenerator class
3. Add structured output endpoint to server
4. Integrate with map editor
5. Test with various prompts
6. Iterate on zone guides and rules

This multi-stage approach should generate much more coherent, playable maps!
