# Tileset Guide for AI Map Generation

## Overview
This guide helps the AI understand how to use each tileset coherently when generating maps.

## Available Tilesets

### 1. **Cyberpunk Streets** (16 tiles)
**Terrain Types:** road, sidewalk, grate, neon-accent
**Use For:** Main roads, city streets, sidewalks
**Coherence Rules:**
- Use 'road' tiles for driveable streets
- Use 'sidewalk' tiles adjacent to roads
- Place 'grate' tiles on sidewalks for variety
- Add 'neon-accent' tiles near intersections for atmosphere

**Typical Patterns:**
- Horizontal/vertical streets: 3-5 tiles wide
- Sidewalks: 1-2 tiles bordering roads
- Intersections: Where roads cross

### 2. **Cyberpunk Buildings** (16 tiles)
**Terrain Types:** building, window, roof, vent
**Use For:** Building exteriors, impassable structures
**Coherence Rules:**
- Buildings should form rectangular blocks (minimum 3×3)
- Use 'window' tiles on building faces
- Use 'roof' tiles for rooftops
- Add 'vent' tiles on roofs for detail

**Typical Patterns:**
- Small building: 3×3 to 5×5
- Medium building: 6×8 to 10×10
- Buildings separated by roads/sidewalks

### 3. **Neon Alleyway** (16 tiles)
**Terrain Types:** alley-ground, puddle, brick-wall, grate
**Use For:** Dark alleys between buildings, atmospheric areas
**Coherence Rules:**
- Alleys are narrow passages (2-3 tiles wide)
- Place between buildings
- Add 'puddle' tiles sporadically for atmosphere
- Use 'brick-wall' for alley walls

**Typical Patterns:**
- Alley: 2-3 tiles wide, 5-15 tiles long
- Puddles: Random placement, 1-3 tiles
- Dead ends or connecting to streets

### 4. **Tech Interior** (16 tiles)
**Terrain Types:** metal-floor, server-base, conduit, circuit
**Use For:** Tech labs, server rooms, hacker dens (interiors)
**Coherence Rules:**
- Use for indoor/interior areas
- 'server-base' tiles in rows for server racks
- 'circuit' tiles create glowing tech patterns
- 'conduit' for cable runs

**Typical Patterns:**
- Server room: Grid of server-base tiles
- Tech corridor: metal-floor with circuit accents
- Minimum 5×5 for coherent room

### 5. **Market Stalls** (16 tiles)
**Terrain Types:** stall-base, vendor-table, cart, counter
**Use For:** Street markets, vendor areas, shopping districts
**Coherence Rules:**
- Markets are open areas with stalls
- Place on sidewalks or plazas
- 'stall-base' forms booth foundations
- 'vendor-table' and 'counter' for display areas

**Typical Patterns:**
- Single stall: 2×2 tiles
- Market row: 3-5 stalls in a line
- Market plaza: 8-12 stalls in grid

### 6. **Industrial Zone** (16 tiles)
**Terrain Types:** metal-plate, oil-stain, hazard-stripe, industrial-grate
**Use For:** Warehouses, factories, industrial areas
**Coherence Rules:**
- Use for rough, worn industrial spaces
- 'hazard-stripe' marks dangerous areas
- 'oil-stain' adds gritty detail
- 'industrial-grate' for floor grating

**Typical Patterns:**
- Warehouse floor: metal-plate base
- Hazard zones: stripe tiles bordering dangerous areas
- Loading areas: mix of plates and grates

### 7. **Rooftop Details** (16 tiles)
**Terrain Types:** tar-roof, ac-unit, vent, dish
**Use For:** Rooftop areas, building tops
**Coherence Rules:**
- Base layer: tar-roof
- Add AC units, vents, dishes for detail
- Rooftops should match building footprint below

**Typical Patterns:**
- Flat roof: tar-roof base with equipment
- AC units: Clustered 2-3 together
- Rooftop access points near edges

### 8. **Seamless Asphalt** (1 tile)
**Terrain Type:** road
**Use For:** Road surfaces (repeating texture)
**Coherence Rules:**
- Can tile infinitely
- Use for large road areas
- Complements street tiles

### 9. **Street Objects** (4 sprites)
**Types:** neon-sign, trash-can, street-lamp, vending-machine
**Use For:** Decoration, atmosphere
**Coherence Rules:**
- Place on sidewalks
- 'street-lamp' every 5-8 tiles along roads
- 'trash-can' near buildings
- 'vending-machine' against building walls
- 'neon-sign' above doorways

## Map Generation Strategies

### **Full Map Generation**
Create complete, coherent city layouts:

1. **Road Network** (30% of map)
   - Main roads: 3-5 tiles wide
   - Side streets: 2-3 tiles wide
   - Grid or organic layout

2. **Buildings** (40% of map)
   - Rectangular blocks
   - Vary sizes (3×3 to 10×10)
   - Leave space between for alleys

3. **Sidewalks** (15% of map)
   - 1-2 tiles bordering roads
   - Connect all walkable areas

4. **Special Areas** (15% of map)
   - Market districts: market-stalls tiles
   - Industrial zones: industrial tiles
   - Tech areas: tech-interior tiles
   - Alleys: neon-alley tiles

5. **Details** (objects)
   - Street lamps along roads
   - Signs near buildings
   - Scattered trash cans

### **Inpainting Mode**
Fill or modify specific areas:

**Commands:**
- "add a street from x to y" → Use road tiles
- "create a building at x,y size WxH" → Use building tiles in rectangle
- "fill area with market stalls" → Use market-stalls in specified region
- "add details to sidewalk" → Place objects along existing sidewalk

## Coherence Principles

1. **Connectivity:** Roads should connect, not dead-end randomly
2. **Zoning:** Group similar tiles (buildings with buildings, markets together)
3. **Scale:** Buildings should be reasonable size (3×3 minimum)
4. **Spacing:** Leave gaps between buildings for alleys/access
5. **Layering:** Ground layer (roads/floors) → Structures → Details
6. **Realism:** Sidewalks border roads, alleys between buildings, etc.

## Example Map Structure

```
[Building][Alley][Building]  [Building]
[Sidewalk][Side ][Sidewalk]  [Sidewalk]
[===Road========Road========Road=====]
[Sidewalk][Side ][Sidewalk]  [Sidewalk]
[Market  ][Stall][Market  ]  [Building]
[Stalls  ][Area ][Stalls  ]  [Building]
```

## Tile Counts by Area Type

- **City Block:** 15-30 tiles
- **Building:** 9-100 tiles (3×3 to 10×10)
- **Road Segment:** 10-50 tiles
- **Alley:** 6-30 tiles
- **Market Area:** 12-40 tiles
- **Industrial Zone:** 20-80 tiles

This guide ensures the AI generates maps that are visually coherent, functionally playable, and aesthetically cyberpunk.
