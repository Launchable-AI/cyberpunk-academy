/**
 * AssetManager - Manages loading and organizing game assets
 */
export default class AssetManager {
    constructor(scene) {
        this.scene = scene;

        // Directions for 8-directional characters (PixelLab order)
        this.directions = ['south', 'west', 'east', 'north', 'south-east', 'north-east', 'north-west', 'south-west'];

        // Asset configuration
        this.assets = {
            tileset: {
                key: 'street-tileset',
                path: 'assets/tilesets/street-v2.png',
                jsonPath: 'assets/tilesets/street-v2.json'
            },
            characters: {
                zara: {
                    key: 'char-zara',
                    basePath: 'assets/characters/zara/rotations/'
                },
                marcus: {
                    key: 'char-marcus',
                    basePath: 'assets/characters/marcus/rotations/'
                },
                kai: {
                    key: 'char-kai',
                    basePath: 'assets/characters/kai/rotations/'
                },
                echo: {
                    key: 'char-echo',
                    basePath: 'assets/characters/echo/rotations/'
                }
            },
            objects: {
                ramenSign: { key: 'obj-ramen-sign', path: 'assets/objects/ramen-sign.png' },
                car: { key: 'obj-car', path: 'assets/objects/car.png' },
                neonBillboard: { key: 'obj-neon-billboard', path: 'assets/objects/neon-billboard.png' },
                holoScreen: { key: 'obj-holo-screen', path: 'assets/objects/holographic-screen.png' },
                buildingTall: { key: 'obj-building-tall', path: 'assets/objects/building-tall.png' },
                buildingWall: { key: 'obj-building-wall', path: 'assets/objects/building-wall.png' }
            },
            portraits: {
                zara: { key: 'portrait-zara', path: 'assets/portraits/zara-portrait.png' },
                marcus: { key: 'portrait-marcus', path: 'assets/portraits/corporate-portrait.png' },
                kai: { key: 'portrait-kai', path: 'assets/portraits/vendor-portrait.png' },
                echo: { key: 'portrait-echo', path: 'assets/portraits/echo-portrait.png' },
                hero: { key: 'portrait-hero', path: 'assets/portraits/hero-portrait.png' }
            }
        };
    }

    /**
     * Load all assets into the scene
     */
    loadAssets(options = {}) {
        const { load } = this.scene;

        // Load tileset and metadata
        load.image(this.assets.tileset.key, this.assets.tileset.path);
        load.json('tileset-metadata', this.assets.tileset.jsonPath);

        // Load character rotation images (8 directions each)
        Object.values(this.assets.characters).forEach(char => {
            this.directions.forEach(dir => {
                const key = `${char.key}-${dir}`;
                const path = `${char.basePath}${dir}.png`;
                load.image(key, path);
            });
        });

        // Load player walking animations (6 frames per direction)
        // SKIP if using custom player character
        if (!options.skipPlayer) {
            this.directions.forEach(dir => {
                for (let i = 0; i < 6; i++) {
                    const key = `player-walk-${dir}-${i}`;
                    const path = `assets/characters/player/animations/walking/${dir}/frame_${String(i).padStart(3, '0')}.png`;
                    load.image(key, path);
                }
            });
            console.log('Loading default player sprites');
        } else {
            console.log('Skipping default player sprites (using custom character)');
        }

        // Load corporate worker animations (4 directions available)
        const corpDirections = ['west', 'south', 'south-west', 'north-west'];
        corpDirections.forEach(dir => {
            for (let i = 0; i < 6; i++) {
                const key = `npc-corporate-walk-${dir}-${i}`;
                const path = `assets/characters/corporate-worker/animations/walking/${dir}/frame_${String(i).padStart(3, '0')}.png`;
                load.image(key, path);
            }
        });

        // Load map objects and portraits with cache busting
        const timestamp = Date.now();
        Object.values(this.assets.objects).forEach(obj => {
            load.image(obj.key, `${obj.path}?v=${timestamp}`);
        });

        Object.values(this.assets.portraits).forEach(portrait => {
            load.image(portrait.key, `${portrait.path}?v=${timestamp}`);
        });
    }

    /**
     * Get the texture key for a character's direction
     * @param {string} characterKey - The character's base key (e.g., 'player')
     * @param {number} angle - The angle in degrees (0 = east, 90 = south, etc.)
     * @returns {string} The texture key for the appropriate direction
     */
    getDirectionTexture(characterKey, angle) {
        // Normalize angle to 0-360
        angle = ((angle % 360) + 360) % 360;

        // Map angles to directions (8-directional)
        // 0° = east, 45° = south-east, 90° = south, etc.
        const directionMap = [
            { min: 337.5, max: 360, dir: 'east' },
            { min: 0, max: 22.5, dir: 'east' },
            { min: 22.5, max: 67.5, dir: 'south-east' },
            { min: 67.5, max: 112.5, dir: 'south' },
            { min: 112.5, max: 157.5, dir: 'south-west' },
            { min: 157.5, max: 202.5, dir: 'west' },
            { min: 202.5, max: 247.5, dir: 'north-west' },
            { min: 247.5, max: 292.5, dir: 'north' },
            { min: 292.5, max: 337.5, dir: 'north-east' }
        ];

        const direction = directionMap.find(d => angle >= d.min && angle < d.max)?.dir || 'south';
        return `${characterKey}-${direction}`;
    }

    /**
     * Create walking animations for the player
     */
    createPlayerAnimations() {
        const { anims } = this.scene;

        this.directions.forEach(dir => {
            // Create array of frame keys
            const frames = [];
            for (let i = 0; i < 6; i++) {
                frames.push({ key: `player-walk-${dir}-${i}` });
            }

            // Create animation
            anims.create({
                key: `player-walk-${dir}`,
                frames: frames,
                frameRate: 10,
                repeat: -1
            });
        });
    }

    /**
     * Create walking animations for NPCs
     */
    createNPCAnimations() {
        const { anims } = this.scene;

        // Corporate worker (4 directions available)
        const corpDirections = ['west', 'south', 'south-west', 'north-west'];
        corpDirections.forEach(dir => {
            const frames = [];
            for (let i = 0; i < 6; i++) {
                frames.push({ key: `npc-corporate-walk-${dir}-${i}` });
            }

            anims.create({
                key: `npc-corporate-walk-${dir}`,
                frames: frames,
                frameRate: 10,
                repeat: -1
            });
        });
    }

    /**
     * Get asset key by type and name
     */
    getKey(type, name) {
        if (type === 'tileset') return this.assets.tileset.key;
        if (type === 'character') return this.assets.characters[name]?.key;
        if (type === 'object') return this.assets.objects[name]?.key;
        return null;
    }
}
