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

            return true;

        } catch (error) {
            console.error('Failed to load last scene:', error);
            return false;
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
     * Create collision from mask image using polygon tracing
     */
    async createCollisionFromMask() {
        console.log('🎯 Creating polygon collision from mask...');

        const maskTexture = this.scene.textures.get('test-scene-mask');
        const maskCanvas = maskTexture.getSourceImage();

        // Get mask pixel data
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = maskCanvas.width;
        tempCanvas.height = maskCanvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.drawImage(maskCanvas, 0, 0);
        const imageData = tempCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);

        // Use marching squares to trace contours
        console.log('   Tracing contours...');
        const marcher = new MarchingSquares(imageData, 128);
        const contours = marcher.traceContours(8); // Step size for tracing

        console.log(`   Found ${contours.length} contours`);

        // Create collision bodies from contours
        contours.forEach((contour, i) => {
            if (contour.length < 3) return; // Need at least 3 points for polygon

            // Simplify polygon
            const simplified = MarchingSquares.simplifyPolygon(contour, 4);

            if (simplified.length >= 3) {
                // Create polygon collision body
                const points = simplified.map(p => new Phaser.Math.Vector2(p.x, p.y));

                // Create a graphics object for the polygon
                const graphics = this.scene.add.graphics();
                graphics.setDepth(1000);
                graphics.fillStyle(0xff0000, 0); // Invisible
                graphics.beginPath();
                graphics.moveTo(points[0].x, points[0].y);
                points.forEach(p => graphics.lineTo(p.x, p.y));
                graphics.closePath();
                graphics.fillPath();

                // Create physics body
                // Note: Arcade physics doesn't support arbitrary polygons well
                // Fall back to rectangles for complex shapes
                const bounds = this.getPolygonBounds(points);
                const rect = this.scene.add.rectangle(
                    bounds.x + bounds.width / 2,
                    bounds.y + bounds.height / 2,
                    bounds.width,
                    bounds.height,
                    0xff0000,
                    0
                );
                rect.setDepth(1000);
                this.scene.physics.add.existing(rect, true);
                this.collisionBodies.push(rect);

                console.log(`   Contour ${i}: ${simplified.length} points → ${bounds.width}×${bounds.height}px`);
            }
        });

        console.log(`✓ Created ${this.collisionBodies.length} polygon collision bodies`);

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
