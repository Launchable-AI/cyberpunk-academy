/**
 * SceneLoader - Loads generated scenes with walkability data
 */
import { MarchingSquares } from './MarchingSquares.js';

export default class SceneLoader {
    constructor(scene) {
        this.scene = scene;
        this.sceneData = null;
        this.collisionBodies = [];
        this.debugVisible = false;
        this.maskOverlay = null;
        this.spawnedCharacters = []; // Track spawned character sprites
    }

    /**
     * Check if there's a test scene to load
     */
    hasTestScene() {
        const testScene = localStorage.getItem('hacker-academy-test-scene');
        return !!testScene;
    }

    /**
     * Check if there's a last saved scene to load
     */
    hasLastScene() {
        const scenes = localStorage.getItem('hacker-academy-scenes');
        if (!scenes) return false;
        try {
            const parsed = JSON.parse(scenes);
            return parsed.length > 0;
        } catch (e) {
            return false;
        }
    }

    /**
     * Load the most recently saved scene
     */
    async loadLastScene() {
        const scenesStr = localStorage.getItem('hacker-academy-scenes');
        if (!scenesStr) return false;

        try {
            const scenes = JSON.parse(scenesStr);
            if (scenes.length === 0) return false;

            const lastScene = scenes[scenes.length - 1];
            console.log('✓ Loading last scene:', lastScene.name);

            // Convert scene library format to test scene format
            const testSceneData = {
                scene: lastScene.data.scene,
                maskUrl: lastScene.data.maskUrl || lastScene.data.scene.maskUrl,
                spawnPoint: lastScene.data.spawnPoint || { x: 100, y: 100 },
                useMaskCollision: true,
                walkability: lastScene.data.walkability,
                grid: lastScene.data.grid
            };

            this.sceneData = testSceneData;

            // Load scene image
            const imageKey = 'last-scene-bg';
            this.scene.load.image(imageKey, testSceneData.scene.url);

            // Load mask if available
            if (testSceneData.maskUrl) {
                this.scene.load.image('test-scene-mask', testSceneData.maskUrl);
            }

            // Wait for load
            await new Promise((resolve) => {
                this.scene.load.once('complete', resolve);
                this.scene.load.start();
            });

            // Display scene
            const bg = this.scene.add.image(0, 0, imageKey);
            bg.setOrigin(0, 0);
            bg.setDepth(-1);

            // Create collision from mask
            if (testSceneData.maskUrl) {
                await this.createCollisionFromMask();
            } else if (testSceneData.walkability) {
                this.createCollisionFromWalkability();
            }

            // Set world bounds
            const sceneWidth = testSceneData.scene.width;
            const sceneHeight = testSceneData.scene.height;
            this.scene.physics.world.setBounds(0, 0, sceneWidth, sceneHeight);

            console.log(`✓ Last scene loaded: ${lastScene.name}`);

            // Spawn characters if any
            this.spawnCharacters();

            // Return spawn point for player positioning
            const spawnPoint = testSceneData.spawnPoint || { x: 320, y: 240 };

            return { success: true, spawnPoint };

        } catch (error) {
            console.error('Failed to load last scene:', error);
            return { success: false };
        }
    }

    /**
     * Load and display test scene
     */
    async loadTestScene() {
        const testSceneStr = localStorage.getItem('hacker-academy-test-scene');
        if (!testSceneStr) {
            console.log('No test scene found');
            return false;
        }

        try {
            this.sceneData = JSON.parse(testSceneStr);
            console.log('✓ Loading test scene:', this.sceneData.scene.prompt);

            // Load scene image
            const imageKey = 'test-scene-bg';
            this.scene.load.image(imageKey, this.sceneData.scene.url);

            // Load mask if using pixel-based collision
            if (this.sceneData.useMaskCollision && this.sceneData.maskUrl) {
                console.log('✓ Loading walkability mask...');
                this.scene.load.image('test-scene-mask', this.sceneData.maskUrl);
            }

            // Wait for load
            await new Promise((resolve) => {
                this.scene.load.once('complete', resolve);
                this.scene.load.start();
            });

            // Display scene as background
            const bg = this.scene.add.image(0, 0, imageKey);
            bg.setOrigin(0, 0);
            bg.setDepth(-1);

            // Create collision from mask (pixel-perfect) or grid (legacy)
            if (this.sceneData.useMaskCollision && this.sceneData.maskUrl) {
                await this.createCollisionFromMask();
            } else {
                this.createCollisionFromWalkability();
            }

            // Set world bounds to scene size
            const sceneWidth = this.sceneData.scene.width;
            const sceneHeight = this.sceneData.scene.height;
            this.scene.physics.world.setBounds(0, 0, sceneWidth, sceneHeight);

            console.log(`✓ Test scene loaded`);

            // Spawn characters if any
            this.spawnCharacters();

            // Return spawn point for player positioning
            const spawnPoint = this.sceneData.spawnPoint || { x: 320, y: 240 };

            // Keep test scene in localStorage so it persists across reloads
            // (It will be replaced when you test a new scene from the editor)

            return { success: true, spawnPoint };

        } catch (error) {
            console.error('Failed to load test scene:', error);
            localStorage.removeItem('hacker-academy-test-scene');
            return { success: false };
        }
    }

    /**
     * Create collision from mask image - DIRECT approach
     * White pixels = walkable, Black pixels = blocked
     */
    async createCollisionFromMask() {
        console.log('🎯 Creating direct collision from mask...');

        const maskTexture = this.scene.textures.get('test-scene-mask');
        const maskCanvas = maskTexture.getSourceImage();

        console.log(`   Mask size: ${maskCanvas.width}×${maskCanvas.height}`);

        // Get mask pixel data
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = maskCanvas.width;
        tempCanvas.height = maskCanvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.drawImage(maskCanvas, 0, 0);
        const imageData = tempCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);

        // Direct grid sampling - no intermediate transforms!
        const cellSize = 4;  // 4×4 pixel cells for good balance
        const blockThreshold = 0.6; // Require 60% black pixels to block a cell
        const gridWidth = Math.ceil(maskCanvas.width / cellSize);
        const gridHeight = Math.ceil(maskCanvas.height / cellSize);

        console.log(`   Sampling grid: ${gridWidth}×${gridHeight} cells (${cellSize}×${cellSize}px each)`);
        console.log(`   Block threshold: ${Math.round(blockThreshold*100)}% of cell must be black to block`);

        let blockedCells = 0;
        let walkableCells = 0;

        // Sample each cell with majority voting to handle noisy masks
        for (let gy = 0; gy < gridHeight; gy++) {
            for (let gx = 0; gx < gridWidth; gx++) {
                // Sample ALL pixels in this cell for majority voting
                let blockedPixels = 0;
                let totalPixels = 0;

                for (let py = 0; py < cellSize; py++) {
                    for (let px = 0; px < cellSize; px++) {
                        const x = gx * cellSize + px;
                        const y = gy * cellSize + py;

                        if (x >= maskCanvas.width || y >= maskCanvas.height) continue;

                        const idx = (y * maskCanvas.width + x) * 4;
                        const r = imageData.data[idx];

                        totalPixels++;
                        if (r < 128) blockedPixels++; // Black = blocked
                    }
                }

                if (totalPixels === 0) continue;

                // Only block if >60% of pixels are black
                const blockedRatio = blockedPixels / totalPixels;
                const isBlocked = blockedRatio > blockThreshold;

                if (isBlocked) {
                    blockedCells++;

                    // Create collision body for this blocked cell
                    const rect = this.scene.add.rectangle(
                        gx * cellSize + cellSize / 2,
                        gy * cellSize + cellSize / 2,
                        cellSize,
                        cellSize,
                        0xff0000,
                        0  // Invisible
                    );
                    rect.setDepth(1000);
                    this.scene.physics.add.existing(rect, true);  // Static body
                    this.collisionBodies.push(rect);
                } else {
                    walkableCells++;
                }
            }
        }

        const totalCells = blockedCells + walkableCells;
        console.log(`   Cells: ${walkableCells} walkable (${Math.round(walkableCells/totalCells*100)}%), ${blockedCells} blocked (${Math.round(blockedCells/totalCells*100)}%)`);
        console.log(`✓ Created ${this.collisionBodies.length} collision bodies directly from mask`);

        // Load mask overlay for debugging
        if (this.sceneData.maskUrl) {
            this.maskOverlay = this.scene.add.image(0, 0, 'test-scene-mask');
            this.maskOverlay.setOrigin(0, 0);
            this.maskOverlay.setDepth(2000);
            this.maskOverlay.setAlpha(0.5);
            this.maskOverlay.setVisible(false);
            console.log('✓ Mask overlay loaded (press M to toggle)');
        }

        console.log('\n📊 Press M to toggle collision debug visualization\n');
    }

    /**
     * Toggle collision debug visualization
     */
    toggleDebug() {
        this.debugVisible = !this.debugVisible;

        console.log(`\n${'='.repeat(50)}`);
        console.log('Collision debug:', this.debugVisible ? 'ON' : 'OFF');
        console.log(`Collision bodies: ${this.collisionBodies.length}`);

        // Toggle collision body visibility
        this.collisionBodies.forEach((body, i) => {
            body.setAlpha(this.debugVisible ? 0.5 : 0);
            if (this.debugVisible) {
                console.log(`  Body ${i}: pos=(${Math.round(body.x)},${Math.round(body.y)}) size=${body.width}×${body.height} static=${body.body?.immovable}`);
            }
        });

        // Toggle mask overlay
        if (this.maskOverlay) {
            this.maskOverlay.setVisible(this.debugVisible);
        }

        console.log(`${'='.repeat(50)}\n`);
        return this.debugVisible;
    }

    /**
     * Toggle contour visualization
     */
    toggleContours() {
        if (!this.debugGraphics) return false;

        const visible = !this.debugGraphics.visible;
        this.debugGraphics.setVisible(visible);

        console.log('\n🔍 Contour visualization:', visible ? 'ON' : 'OFF');
        if (visible) {
            console.log('   Blue lines = Raw contours from marching squares');
            console.log('   Green lines = Simplified polygons');
            console.log('   Red boxes = Collision bounding boxes');
        }
        console.log('');

        return visible;
    }

    /**
     * Create collision bodies from walkability grid (legacy)
     */
    createCollisionFromWalkability() {
        const { walkability, grid } = this.sceneData;
        const { cols, rows, tileSize } = grid;

        // Create static collision bodies for non-walkable tiles
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                const isWalkable = walkability[y] && walkability[y][x];

                if (!isWalkable) {
                    // Create invisible collision rectangle
                    const rect = this.scene.add.rectangle(
                        x * tileSize + tileSize / 2,
                        y * tileSize + tileSize / 2,
                        tileSize,
                        tileSize,
                        0xff0000,
                        0 // Invisible
                    );

                    this.scene.physics.add.existing(rect, true); // true = static body
                    this.collisionBodies.push(rect);
                }
            }
        }

        console.log(`✓ Created ${this.collisionBodies.length} collision bodies`);
    }

    /**
     * Get bounding box of polygon points
     */
    getPolygonBounds(points) {
        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;

        points.forEach(p => {
            minX = Math.min(minX, p.x);
            minY = Math.min(minY, p.y);
            maxX = Math.max(maxX, p.x);
            maxY = Math.max(maxY, p.y);
        });

        return {
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY
        };
    }

    /**
     * Add collision with player
     */
    addPlayerCollision(player) {
        if (this.collisionBodies.length > 0) {
            this.scene.physics.add.collider(player, this.collisionBodies);
            console.log(`✓ Player collision added for ${this.collisionBodies.length} bodies`);
            console.log(`  Player position: (${Math.round(player.x)}, ${Math.round(player.y)})`);
            console.log(`  Player body: size=${player.body.width}×${player.body.height}`);
        } else {
            console.error('❌ No collision bodies to add! Player will walk through everything!');
        }
    }

    /**
     * Count walkable tiles
     */
    countWalkable() {
        if (!this.sceneData) return 0;

        let count = 0;
        const { walkability } = this.sceneData;

        walkability.forEach(row => {
            row.forEach(cell => {
                if (cell) count++;
            });
        });

        return count;
    }

    /**
     * Check if a position is walkable
     */
    isWalkable(x, y) {
        if (!this.sceneData) return true;

        const { grid, walkability } = this.sceneData;
        const tileX = Math.floor(x / grid.tileSize);
        const tileY = Math.floor(y / grid.tileSize);

        if (tileX < 0 || tileX >= grid.cols || tileY < 0 || tileY >= grid.rows) {
            return false;
        }

        return walkability[tileY] && walkability[tileY][tileX];
    }

    /**
     * Spawn characters from scene data
     */
    async spawnCharacters() {
        if (!this.sceneData || !this.sceneData.characters) {
            console.log('No characters in scene data');
            return;
        }

        const characters = this.sceneData.characters;
        console.log(`🎭 Spawning ${characters.length} characters from scene...`);

        for (const charData of characters) {
            try {
                const frameCount = charData.frameCount || 8;
                const basePath = charData.directions?.down
                    ? charData.directions.down.replace('/frames/down/', '/frames/')
                    : `/assets/characters/${charData.id}/frames/`;

                // Load frames for all 4 directions
                const directions = ['down', 'right', 'left', 'up'];
                for (const dir of directions) {
                    const animKey = `${charData.id}-${dir}`;

                    // Skip if animation already created
                    if (this.scene.anims.exists(animKey)) continue;

                    // Load all frame images for this direction
                    for (let i = 1; i <= frameCount; i++) {
                        const frameKey = `${charData.id}-${dir}-${i}`;
                        if (!this.scene.textures.exists(frameKey)) {
                            const framePath = `${basePath}${dir}/frame_${i.toString().padStart(4, '0')}_transparent.png`;
                            this.scene.load.image(frameKey, framePath);
                        }
                    }
                }

                // Start load if needed
                if (!this.scene.load.isLoading() && this.scene.load.totalToLoad > 0) {
                    console.log(`  Loading ${frameCount * 4} frames for ${charData.name}...`);
                    await new Promise(resolve => {
                        this.scene.load.once('complete', resolve);
                        this.scene.load.start();
                    });
                }

                // Create Phaser animations for each direction
                for (const dir of directions) {
                    const animKey = `${charData.id}-${dir}`;

                    if (!this.scene.anims.exists(animKey)) {
                        const frames = [];
                        for (let i = 1; i <= frameCount; i++) {
                            frames.push({ key: `${charData.id}-${dir}-${i}` });
                        }

                        this.scene.anims.create({
                            key: animKey,
                            frames: frames,
                            frameRate: charData.fps || 8,
                            repeat: -1 // Loop forever
                        });

                        console.log(`  ✓ Created animation ${animKey} with ${frameCount} frames`);
                    }
                }

                // Create character sprite using first frame
                const firstFrameKey = `${charData.id}-down-1`;
                const sprite = this.scene.physics.add.sprite(
                    charData.x,
                    charData.y,
                    firstFrameKey
                );

                sprite.setDepth(10);
                sprite.characterData = charData;
                sprite.npcName = charData.name || 'Unknown';
                sprite.characterId = charData.id;

                // Scale character to match scene scale (like player)
                sprite.setScale(2.5);

                // Adjust collision to feet only (BEFORE scaling affects body size)
                const bodyWidth = sprite.displayWidth * 0.6;
                const bodyHeight = sprite.displayHeight * 0.3;
                sprite.body.setSize(bodyWidth, bodyHeight);
                sprite.body.setOffset(
                    (sprite.displayWidth - bodyWidth) / 2,
                    sprite.displayHeight - bodyHeight
                );

                // Add wandering AI
                sprite.wanderTimer = 0;
                sprite.wanderDelay = Phaser.Math.Between(2000, 5000); // Random delay between movements
                sprite.currentDirection = 'down';
                sprite.isIdle = true; // Start idle

                // Play initial idle frame (first frame of down direction)
                const idleFrame = `${charData.id}-down-1`;
                if (this.scene.textures.exists(idleFrame)) {
                    sprite.setTexture(idleFrame);
                }

                // Add to scene's NPC list for interaction
                if (this.scene.npcs) {
                    this.scene.npcs.push(sprite);
                }

                console.log(`    Sprite size: ${sprite.displayWidth}×${sprite.displayHeight} (scaled 2.5x)`);

                this.spawnedCharacters.push(sprite);
                console.log(`  ✓ Spawned ${charData.name} at (${charData.x}, ${charData.y})`);

            } catch (error) {
                console.error(`  ✗ Failed to spawn ${charData.name}:`, error.message);
            }
        }

        // Add collision between characters and environment
        if (this.collisionBodies.length > 0) {
            this.scene.physics.add.collider(this.spawnedCharacters, this.collisionBodies);
            console.log(`✓ Added collision for ${this.spawnedCharacters.length} characters`);
        }

        // Add collision between characters themselves (prevent overlap)
        if (this.spawnedCharacters.length > 1) {
            this.scene.physics.add.collider(this.spawnedCharacters, this.spawnedCharacters);
        }

        console.log(`✓ Spawned ${this.spawnedCharacters.length}/${characters.length} characters`);
    }

    /**
     * Update spawned characters (call from scene's update loop)
     */
    updateCharacters(time, delta) {
        if (!this.spawnedCharacters || this.spawnedCharacters.length === 0) return;

        this.spawnedCharacters.forEach(sprite => {
            // Skip if in conversation
            if (sprite === this.scene.nearbyNPC && this.scene.conversationManager?.isActive()) {
                sprite.body.setVelocity(0, 0);
                sprite.anims.stop();
                return;
            }

            // Wandering AI
            sprite.wanderTimer += delta;

            if (sprite.wanderTimer >= sprite.wanderDelay) {
                // Time to change direction/state
                sprite.wanderTimer = 0;
                sprite.wanderDelay = Phaser.Math.Between(2000, 5000);

                // 60% chance to move, 40% chance to idle
                if (Phaser.Math.Between(0, 9) < 4) {
                    // Idle - stop movement
                    sprite.isIdle = true;
                    sprite.body.setVelocity(0, 0);

                    // Stop animation and show first frame
                    if (sprite.anims.isPlaying) {
                        sprite.anims.stop();
                    }

                    const firstFrame = `${sprite.characterId}-${sprite.currentDirection}-1`;
                    if (this.scene.textures.exists(firstFrame)) {
                        sprite.setTexture(firstFrame);
                    }
                } else {
                    // Move in random direction
                    sprite.isIdle = false;
                    const directions = ['down', 'up', 'left', 'right'];
                    const randomDir = Phaser.Utils.Array.GetRandom(directions);
                    sprite.currentDirection = randomDir;

                    // Set velocity based on direction (slower speed for natural wandering)
                    const speed = 40;
                    let vx = 0, vy = 0;

                    switch (randomDir) {
                        case 'down':
                            vy = speed;
                            break;
                        case 'up':
                            vy = -speed;
                            break;
                        case 'left':
                            vx = -speed;
                            break;
                        case 'right':
                            vx = speed;
                            break;
                    }

                    sprite.body.setVelocity(vx, vy);

                    // Play walk animation for this direction
                    const animKey = `${sprite.characterId}-${randomDir}`;
                    if (this.scene.anims.exists(animKey)) {
                        if (!sprite.anims.isPlaying || sprite.anims.currentAnim.key !== animKey) {
                            sprite.play(animKey);
                        }
                    }
                }
            }
        });
    }
}
