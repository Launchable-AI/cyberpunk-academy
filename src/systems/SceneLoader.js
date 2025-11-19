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

        console.log(`   Mask size: ${maskCanvas.width}×${maskCanvas.height}`);

        // Get mask pixel data
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = maskCanvas.width;
        tempCanvas.height = maskCanvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.drawImage(maskCanvas, 0, 0);
        const imageData = tempCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);

        // Store for debugging
        this.maskImageData = imageData;

        // Sample a few pixels to verify mask data
        console.log('   Mask pixel samples:');
        for (let i = 0; i < 5; i++) {
            const x = Math.floor(Math.random() * maskCanvas.width);
            const y = Math.floor(Math.random() * maskCanvas.height);
            const idx = (y * maskCanvas.width + x) * 4;
            const r = imageData.data[idx];
            console.log(`     (${x},${y}): r=${r} ${r > 128 ? '(walkable/white)' : '(blocked/black)'}`);
        }

        // Use marching squares to trace contours
        // DEBUGGING PARAMETERS - adjust these:
        const stepSize = 1;  // Smaller = more precise, slower
        const threshold = 128; // Pixel threshold for blocked
        const tolerance = 0.5; // Polygon simplification tolerance (lower = keep more points)

        console.log(`   Algorithm params: step=${stepSize}, threshold=${threshold}, tolerance=${tolerance}`);
        console.log('   Tracing contours...');

        const marcher = new MarchingSquares(imageData, threshold);

        // Debug: Count boundary cells before tracing
        let boundaryCells = 0;
        let totalCells = 0;
        let solidBlackCells = 0;
        let solidWhiteCells = 0;

        for (let y = 0; y < maskCanvas.height - 1; y += stepSize) {
            for (let x = 0; x < maskCanvas.width - 1; x += stepSize) {
                totalCells++;
                const value = marcher.getSquareValue(x, y);

                if (value === 15) solidBlackCells++; // All corners blocked
                else if (value === 0) solidWhiteCells++; // All corners walkable
                else boundaryCells++; // Mixed - this is a boundary!
            }
        }

        console.log(`   Scanning ${totalCells} cells (step=${stepSize}):`);
        console.log(`     ${solidWhiteCells} all-walkable (${Math.round(solidWhiteCells/totalCells*100)}%)`);
        console.log(`     ${solidBlackCells} all-blocked (${Math.round(solidBlackCells/totalCells*100)}%)`);
        console.log(`     ${boundaryCells} boundary cells (${Math.round(boundaryCells/totalCells*100)}%)`);

        const contours = marcher.traceContours(stepSize);

        console.log(`   Found ${contours.length} contours from ${boundaryCells} boundary cells`);

        // Debug graphics for visualization
        this.debugGraphics = this.scene.add.graphics();
        this.debugGraphics.setDepth(2001);
        this.debugGraphics.setVisible(false);

        // Draw boundary cells (yellow dots) to show what algorithm detects
        this.debugGraphics.fillStyle(0xffff00, 0.6);
        for (let y = 0; y < maskCanvas.height - 1; y += stepSize) {
            for (let x = 0; x < maskCanvas.width - 1; x += stepSize) {
                const value = marcher.getSquareValue(x, y);
                if (value !== 0 && value !== 15) {
                    // This is a boundary cell!
                    this.debugGraphics.fillRect(x, y, stepSize, stepSize);
                }
            }
        }

        // Create collision bodies from contours
        let skippedTooFewPoints = 0;
        let skippedAfterSimplification = 0;

        contours.forEach((contour, i) => {
            if (contour.length < 3) {
                skippedTooFewPoints++;
                return;
            }

            // Draw raw contour (blue)
            this.debugGraphics.lineStyle(1, 0x0000ff, 0.5);
            this.debugGraphics.beginPath();
            this.debugGraphics.moveTo(contour[0].x, contour[0].y);
            contour.forEach(p => this.debugGraphics.lineTo(p.x, p.y));
            this.debugGraphics.closePath();
            this.debugGraphics.strokePath();

            // Simplify polygon
            const simplified = MarchingSquares.simplifyPolygon(contour, tolerance);

            if (simplified.length < 3) {
                skippedAfterSimplification++;
                if (i < 5) { // Log first few
                    console.log(`   Contour ${i}: ${contour.length} pts → ${simplified.length} pts after simplification (SKIPPED)`);
                }
                return;
            }

            if (simplified.length >= 3) {
                const points = simplified.map(p => new Phaser.Math.Vector2(p.x, p.y));

                // Draw simplified polygon (green)
                this.debugGraphics.lineStyle(2, 0x00ff00, 0.8);
                this.debugGraphics.beginPath();
                this.debugGraphics.moveTo(points[0].x, points[0].y);
                points.forEach(p => this.debugGraphics.lineTo(p.x, p.y));
                this.debugGraphics.closePath();
                this.debugGraphics.strokePath();

                // Create bounding box collision body
                const bounds = this.getPolygonBounds(points);

                // Draw bounding box (red)
                this.debugGraphics.lineStyle(2, 0xff0000, 1.0);
                this.debugGraphics.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);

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

                console.log(`   Contour ${i}: ${contour.length} raw pts → ${simplified.length} simplified → bbox ${bounds.width}×${bounds.height}px at (${bounds.x},${bounds.y})`);
            }
        });

        console.log(`✓ Created ${this.collisionBodies.length} polygon collision bodies`);

        if (this.collisionBodies.length === 0) {
            console.warn('⚠️  WARNING: No collision bodies created! Player can walk anywhere!');
        }

        // Load mask overlay for debugging
        if (this.sceneData.maskUrl) {
            this.maskOverlay = this.scene.add.image(0, 0, 'test-scene-mask');
            this.maskOverlay.setOrigin(0, 0);
            this.maskOverlay.setDepth(2000);
            this.maskOverlay.setAlpha(0.5);
            this.maskOverlay.setVisible(false);
            console.log('✓ Mask overlay loaded (press M to toggle)');
        }

        console.log('\n📊 DEBUGGING HELP:');
        console.log('   Press M - Toggle mask overlay + collision boxes');
        console.log('   Press N - Toggle contour visualization (blue=raw, green=simplified, red=bbox)');
        console.log('   Press R - Regenerate collision with new parameters');
        console.log('\n   To adjust algorithm:');
        console.log('   - Decrease stepSize (4→2) for more precision');
        console.log('   - Adjust threshold (128) if mask colors seem wrong');
        console.log('   - Decrease tolerance (2→1) for less simplification\n');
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
}
