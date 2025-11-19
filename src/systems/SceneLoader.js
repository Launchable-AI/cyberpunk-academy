/**
 * SceneLoader - Loads generated scenes with walkability data
 */
export default class SceneLoader {
    constructor(scene) {
        this.scene = scene;
        this.sceneData = null;
        this.collisionBodies = [];
        this.debugVisible = false;
        this.maskOverlay = null;
    }

    /**
     * Check if there's a test scene to load
     */
    hasTestScene() {
        const testScene = localStorage.getItem('hacker-academy-test-scene');
        return !!testScene;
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

            // Clear test scene flag (use once)
            localStorage.removeItem('hacker-academy-test-scene');

            return true;

        } catch (error) {
            console.error('Failed to load test scene:', error);
            localStorage.removeItem('hacker-academy-test-scene');
            return false;
        }
    }

    /**
     * Create collision from mask image (pixel-perfect)
     */
    async createCollisionFromMask() {
        console.log('🎯 Creating pixel-based collision from mask...');

        const maskTexture = this.scene.textures.get('test-scene-mask');
        const maskCanvas = maskTexture.getSourceImage();

        // Sample mask at 4x4 resolution with majority voting
        const sampleSize = 4;
        const cols = Math.floor(maskCanvas.width / sampleSize);
        const rows = Math.floor(maskCanvas.height / sampleSize);

        // Get mask pixel data
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = maskCanvas.width;
        tempCanvas.height = maskCanvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.drawImage(maskCanvas, 0, 0);
        const imageData = tempCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);

        // Create collision bodies for blocked regions (majority vote)
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const regionX = col * sampleSize;
                const regionY = row * sampleSize;

                // Sample multiple pixels in this 8x8 region (every 2px)
                let blackPixels = 0;
                let totalSamples = 0;

                for (let dy = 0; dy < sampleSize; dy += 2) {
                    for (let dx = 0; dx < sampleSize; dx += 2) {
                        const px = regionX + dx;
                        const py = regionY + dy;
                        if (px < maskCanvas.width && py < maskCanvas.height) {
                            const idx = (py * maskCanvas.width + px) * 4;
                            const r = imageData.data[idx];
                            if (r < 128) blackPixels++; // Black = blocked
                            totalSamples++;
                        }
                    }
                }

                // Only block if >60% of sampled pixels are black
                const isBlocked = blackPixels / totalSamples > 0.6;

                if (isBlocked) {
                    const x = regionX + sampleSize / 2;
                    const y = regionY + sampleSize / 2;
                    const rect = this.scene.add.rectangle(x, y, sampleSize, sampleSize, 0xff0000, 0);
                    rect.setDepth(1000);
                    this.scene.physics.add.existing(rect, true);
                    this.collisionBodies.push(rect);
                }
            }
        }

        console.log(`✓ Created ${this.collisionBodies.length} collision bodies from mask`);
        console.log(`   Sampling: ${sampleSize}px (${cols}×${rows} regions)`);

        // Load mask overlay for debugging
        if (this.sceneData.maskUrl) {
            this.maskOverlay = this.scene.add.image(0, 0, 'test-scene-mask');
            this.maskOverlay.setOrigin(0, 0);
            this.maskOverlay.setDepth(2000);
            this.maskOverlay.setAlpha(0.5);
            this.maskOverlay.setVisible(false); // Hidden by default
            console.log('✓ Mask overlay loaded (press M to toggle)');
        }
    }

    /**
     * Toggle collision debug visualization
     */
    toggleDebug() {
        this.debugVisible = !this.debugVisible;

        // Toggle collision body visibility
        this.collisionBodies.forEach(body => {
            body.setAlpha(this.debugVisible ? 0.3 : 0);
        });

        // Toggle mask overlay
        if (this.maskOverlay) {
            this.maskOverlay.setVisible(this.debugVisible);
        }

        console.log('Collision debug:', this.debugVisible ? 'ON' : 'OFF');
        return this.debugVisible;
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
     * Add collision with player
     */
    addPlayerCollision(player) {
        if (this.collisionBodies.length > 0) {
            this.scene.physics.add.collider(player, this.collisionBodies);
            console.log('✓ Player collision added for scene');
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
}
