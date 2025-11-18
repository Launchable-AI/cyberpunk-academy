# Hacker Academy - Asset Tracking

Generated using PixelLab AI on 2025-11-17

## Tilesets

### Street Tileset v1 (OLD - Too Subtle)
- **ID**: `0ffd76f1-657b-476f-85b1-bb7cdb973988`
- **Issue**: Not distinct enough between street and sidewalk
- **Status**: Replaced

### Street Tileset v2 (CURRENT)
- **ID**: `eca7d3f3-31b3-4e58-bee3-5ff3c8679963`
- **Type**: Top-down Wang tileset (16 tiles)
- **Description**: Dark asphalt with white lane markings → light grey concrete sidewalk with grid
- **Transition**: Concrete curb edge with clear boundary
- **Size**: 16×16px per tile
- **Status**: Processing (~100 seconds)
- **Base Tile IDs**:
  - Lower: `d1e771d3-7848-4b7d-a08b-dd876d212467`
  - Upper: `c408f5f7-8054-4d96-a626-541086a2b1c7`
- **Improvements**: Much higher contrast, visible road markings, clear sidewalk texture

## Characters

All characters are 48×48px with 8 directional views (N, NE, E, SE, S, SW, W, NW)

### Player Character
- **ID**: `93e5fafe-0ce9-4e34-882b-238a59da1d8b`
- **Description**: Cyberpunk hacker with neon blue hoodie, dark pants, carrying laptop bag, purple hair
- **Status**: Processing (~3-5 minutes)

### NPC Characters

#### Corporate Worker
- **ID**: `5ee31a61-4653-48d6-9ac9-140e97ce2057`
- **Description**: Corporate worker in grey suit with red tie, carrying briefcase, slicked back hair
- **Status**: Processing (~3-5 minutes)

#### Street Vendor
- **ID**: `23e8cb6d-f654-40ea-a3a6-7f0d4b1c16be`
- **Description**: Street vendor with neon vest, cybernetic arm, selling from cart
- **Status**: Processing (~3-5 minutes)

## Map Objects

⚠️ **Note**: Map objects are stored for 8 hours, then automatically deleted. Download promptly!

### Neon RAMEN Sign
- **ID**: `54305460-35d4-444f-bacf-ef0509411fed`
- **Size**: 64×64px
- **Description**: Neon sign board with glowing cyan and pink lights saying RAMEN
- **Status**: Processing (~30-90 seconds)

### Vending Machine
- **ID**: `4b52b436-b335-47ac-b082-eb1cf5a66f2b`
- **Size**: 48×64px
- **Description**: Futuristic vending machine with glowing blue display and neon accents
- **Status**: Processing (~30-90 seconds)

### Cyberpunk Car
- **ID**: `d734e2c2-f45b-46ec-944a-225d6376ab64`
- **Size**: 96×64px
- **Description**: Sleek cyberpunk hovering car with glowing blue thrusters and neon trim
- **Status**: Processing (~30-90 seconds)

### Trash Can
- **ID**: `8e2d94a1-f77b-4739-96c8-a82620e5b839`
- **Size**: 32×48px
- **Description**: Metal trash can overflowing with glowing circuit boards and holographic ads
- **Status**: Processing (~30-90 seconds)

### Street Lamp
- **ID**: `8b14cf50-738f-45e6-8d25-e6a04f9e49f3`
- **Size**: 32×80px
- **Description**: Street lamp post with flickering neon pink light and holographic advertisements
- **Status**: Processing (~30-90 seconds)

## Asset Download Commands

Use these commands to check status and download assets once ready:

```bash
# Check tileset status
# get_topdown_tileset("0ffd76f1-657b-476f-85b1-bb7cdb973988")

# Check character status
# get_character("93e5fafe-0ce9-4e34-882b-238a59da1d8b")
# get_character("5ee31a61-4653-48d6-9ac9-140e97ce2057")
# get_character("23e8cb6d-f654-40ea-a3a6-7f0d4b1c16be")

# Check map object status
# get_map_object("54305460-35d4-444f-bacf-ef0509411fed")
# get_map_object("4b52b436-b335-47ac-b082-eb1cf5a66f2b")
# get_map_object("d734e2c2-f45b-46ec-944a-225d6376ab64")
# get_map_object("8e2d94a1-f77b-4739-96c8-a82620e5b839")
# get_map_object("8b14cf50-738f-45e6-8d25-e6a04f9e49f3")
```

## Future Asset Needs

- [ ] Walking animation for player character
- [ ] Idle animations for NPCs
- [ ] Additional building facades
- [ ] More street furniture (benches, parking meters, etc.)
- [ ] Environmental effects (steam vents, holograms, etc.)
