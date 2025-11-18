# Map Editor Complete Guide

## Features

### **Visual Editing**
- **Tile Palette** (left) - Browse and select tiles by tileset
- **Canvas** (center) - Click to place tiles
- **Character Bank** (right) - Select and place NPCs
- **Tools** (right-center) - Map settings and utilities

### **Zoom Controls**
- **+ / −** buttons - Zoom in/out (25% to 400%)
- **Mouse Wheel** - Scroll to zoom smoothly
- **Zoom Level** - Current zoom percentage displayed

### **AI Generation**

#### **Inpainting Mode** (Targeted)
Add specific elements to existing map:
- `"add a horizontal street at row 20"`
- `"create a 5×5 building at x=10, y=15"`
- `"place market stalls in the center"`

#### **Full Map Mode** (Complete Generation)
Generate entire coherent maps:
- `"create a cyberpunk downtown district"`
- `"generate a market area with alleys"`
- `"make an industrial warehouse zone"`

**The AI Understands:**
- All 9 tilesets and their purposes
- Coherence rules (connected roads, rectangular buildings)
- Proper sizing and spacing
- Zone mixing for variety

### **Map Library**
- **Save to Library** - Save map with custom name
- **Map Library** button - Browse all saved maps
- Maps persist in browser localStorage

## Tileset Object Sizes

### Single-Tile Objects (1×1 = 16px in game)
- Road tiles
- Sidewalk tiles
- Small decorative elements

### Multi-Tile Objects (Should span 2×2 or larger)

**Currently Constrained:**
- **Vending Machine** - Should be 2×3 tiles
- **Large Neon Signs** - Should be 2×2 tiles
- **Street Lamp** - Should be 1×2 tiles
- **Building Windows** - Part of larger building structures

**Fix Needed:**
When placing these objects, they should occupy multiple tiles to display properly at game scale.

## Workflow

### Create a Map
1. Open `map-editor.html`
2. Select tiles/characters from palettes
3. Click canvas to place
4. Use zoom (+/−) for detail work
5. Or use AI: Select mode → Enter command → Generate

### Save & Play
1. Click "Save to Library"
2. Enter map name
3. Open `map-selector.html`
4. Select your map
5. Click "Play Selected Map"

### Edit Existing
1. Open `map-selector.html`
2. Select map
3. Click "Edit Selected"
4. Map editor opens with your map loaded

## AI Generation Tips

### For Best Results

**Inpainting:**
- Be specific: "add a 3-tile-wide road from x=0 to x=20 at y=15"
- Reference existing features: "place a building next to the street"
- Use coordinates when possible

**Full Map:**
- Describe the vibe: "cyberpunk market district"
- Specify zones: "downtown with tech labs and markets"
- Let AI handle layout details

### Tile Type Reference

```
Streets: road, sidewalk, grate, neon-accent
Buildings: building, window, roof, vent
Alleys: alley-ground, puddle, brick-wall, grate
Tech: metal-floor, server-base, conduit, circuit
Market: stall-base, vendor-table, cart, counter
Industrial: metal-plate, oil-stain, hazard-stripe, industrial-grate
Rooftop: tar-roof, ac-unit, vent, dish
Objects: neon-sign, trash-can, street-lamp, vending-machine
```

## Known Issues & Future Improvements

### Object Scaling
Some objects appear too small because they're constrained to single tiles. Future update will support multi-tile object placement.

### Suggested Improvements
1. **Multi-tile object support** - Vending machines, large signs span 2×2+
2. **Object rotation** - Rotate objects for variety
3. **Layers** - Separate tile layers for complex maps
4. **Templates** - Pre-made map sections to reuse

## Keyboard Shortcuts (Planned)
- `Ctrl+Z` - Undo
- `Ctrl+S` - Save to library
- `Delete` - Activate eraser
- `1-9` - Quick-select tilesets
