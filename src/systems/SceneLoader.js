/**
 * SceneLoader - Loads generated scenes with walkability data
 */
import { MarchingSquares } from './MarchingSquares.js';
import { storageService } from '../services/StorageService.js';

export default class SceneLoader {
    constructor(scene, storyManager = null) {
        this.scene = scene;
        this.storyManager = storyManager;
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
        try {
            // Load scenes from storage service (disk or localStorage fallback)
            const scenes = await storageService.getScenes();
            if (!scenes || scenes.length === 0) return false;

            // Check if there's a specific current scene set (from transition)
            let currentSceneId = localStorage.getItem('hacker-academy-current-scene');

            // In world mode, check for starting scene if no current scene
            if (!currentSceneId) {
                const startSceneId = localStorage.getItem('hacker-academy-start-scene');
                if (startSceneId) {
                    currentSceneId = startSceneId;
                    console.log('✓ Using world starting scene:', startSceneId);
                }
            }

            let sceneToLoad = null;

            if (currentSceneId) {
                sceneToLoad = scenes.find(s => s.id === currentSceneId);
                if (sceneToLoad) {
                    console.log('✓ Loading current scene:', sceneToLoad.name, `(${currentSceneId})`);
                } else {
                    console.warn('⚠️ Current scene not found:', currentSceneId, '- falling back to last scene');
                }
            }

            // Fallback to last scene if no current scene
            if (!sceneToLoad) {
                sceneToLoad = scenes[scenes.length - 1];
                console.log('✓ Loading last scene:', sceneToLoad.name);
            }

            const lastScene = sceneToLoad;

            // Check if there's a transition spawn point stored (in localStorage to persist across restart)
            const transitionSpawnStr = localStorage.getItem('hacker-academy-transition-spawn');
            let transitionSpawnPoint = null;
            if (transitionSpawnStr) {
                try {
                    transitionSpawnPoint = JSON.parse(transitionSpawnStr);
                    // Clear it after use
                    localStorage.removeItem('hacker-academy-transition-spawn');
                } catch (e) {
                    console.error('Failed to parse transition spawn point:', e);
                }
            }
            const spawnPoint = transitionSpawnPoint || lastScene.data.spawnPoint || { x: 100, y: 100 };

            if (transitionSpawnPoint) {
                console.log('✓ Using transition spawn point:', transitionSpawnPoint);
            }

            // Get exits from scene data
            let exits = lastScene.data.exits || [];

            // Check if we're in world mode (test-world) - if so, merge in the target scene IDs
            const worldMode = localStorage.getItem('hacker-academy-world-mode') === 'true';
            const testWorldStr = localStorage.getItem('hacker-academy-test-world');

            console.log('🔍 World mode check:');
            console.log('   worldMode:', worldMode);
            console.log('   testWorldStr exists:', !!testWorldStr);
            console.log('   Current scene ID:', lastScene.id);

            if (worldMode && testWorldStr) {
                try {
                    const testWorld = JSON.parse(testWorldStr);
                    console.log('   World nodes:', testWorld.nodes?.map(n => ({ id: n.id, sceneId: n.sceneId, sceneName: n.sceneName })));
                    const worldNode = testWorld.nodes.find(n => n.sceneId === lastScene.id);
                    console.log('   Found world node:', worldNode ? worldNode.sceneName : 'NOT FOUND');
                    if (worldNode && worldNode.exits) {
                        console.log('   World node exits:', worldNode.exits);
                        // Use world-level exits (which have targetSceneId populated)
                        exits = worldNode.exits;
                        console.log('✓ Loaded exits from test world');
                        console.log('  Exits:', exits.map(e => `${e.label} → ${e.targetSceneId || 'not connected'}`));
                    } else {
                        console.log('   ⚠️ World node has no exits or node not found');
                    }
                } catch (e) {
                    console.error('Failed to parse test world:', e);
                }
            } else {
                console.log('   ⚠️ Not in world mode or no test world data');
            }

            // Convert scene library format to test scene format
            const testSceneData = {
                scene: lastScene.data.scene,
                maskUrl: lastScene.data.maskUrl || lastScene.data.scene.maskUrl,
                spawnPoint: spawnPoint,
                useMaskCollision: true,
                walkability: lastScene.data.walkability,
                grid: lastScene.data.grid,
                exits: exits,
                characters: lastScene.data.characters || [],
                terminals: lastScene.data.terminals || []
            };

            console.log('📦 Scene data prepared:');
            console.log('   Characters:', testSceneData.characters.length);
            console.log('   Terminals:', testSceneData.terminals.length);
            console.log('   Exits:', testSceneData.exits.length);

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

            // Spawn characters if any (wait for them to load)
            await this.spawnCharacters();

            // Load terminals if any
            this.loadTerminals();

            // Spawn exit markers
            this.spawnExits();

            if (this.scene.loadingScreen) {
                this.scene.loadingScreen.updateStatus('Scene ready!');
            }

            // Return spawn point for player positioning (already set above in testSceneData)
            return { success: true, spawnPoint: testSceneData.spawnPoint };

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

            // Check if we're in world mode - if so, merge in exit connections from world data
            const worldMode = localStorage.getItem('hacker-academy-world-mode') === 'true';
            const testWorldStr = localStorage.getItem('hacker-academy-test-world');

            console.log('🔍 World mode check (test scene):');
            console.log('   worldMode:', worldMode);
            console.log('   testWorldStr exists:', !!testWorldStr);

            if (worldMode && testWorldStr) {
                try {
                    const testWorld = JSON.parse(testWorldStr);
                    // Find the node for this scene - need to match by scene URL or ID
                    const sceneUrl = this.sceneData.scene.url;
                    console.log('   Looking for scene with URL:', sceneUrl);
                    console.log('   World nodes:', testWorld.nodes?.map(n => ({ sceneId: n.sceneId, sceneName: n.sceneName })));

                    // Try to find the world node by matching scene data
                    // The test scene might not have an ID, so we need to find it in the scene library first
                    const scenes = await storageService.getScenes();
                    const matchingScene = scenes.find(s => s.data.scene.url === sceneUrl);

                    if (matchingScene) {
                        console.log('   Found matching scene in library:', matchingScene.name, '(id:', matchingScene.id, ')');

                        // Merge spawn point from library scene (test scene might be stale)
                        if (matchingScene.data.spawnPoint) {
                            this.sceneData.spawnPoint = matchingScene.data.spawnPoint;
                            console.log('✓ Updated spawn point from library:', matchingScene.data.spawnPoint);
                        }

                        // Merge characters from library scene (test scene might be stale)
                        if (matchingScene.data.characters && matchingScene.data.characters.length > 0) {
                            this.sceneData.characters = matchingScene.data.characters;
                            console.log('✓ Merged', matchingScene.data.characters.length, 'characters from library scene');
                        }

                        // Merge terminals from library scene
                        if (matchingScene.data.terminals && matchingScene.data.terminals.length > 0) {
                            this.sceneData.terminals = matchingScene.data.terminals;
                            console.log('✓ Merged', matchingScene.data.terminals.length, 'terminals from library scene');
                        }

                        const worldNode = testWorld.nodes.find(n => n.sceneId === matchingScene.id);

                        if (worldNode && worldNode.exits) {
                            console.log('   Found world node:', worldNode.sceneName);
                            console.log('   World node exits:', worldNode.exits);
                            // Merge world-level exits (which have targetSceneId populated)
                            this.sceneData.exits = worldNode.exits;
                            console.log('✓ Merged exits from test world');
                        } else {
                            console.log('   ⚠️ World node not found or has no exits');
                        }
                    } else {
                        console.log('   ⚠️ Scene not found in library by URL');
                    }
                } catch (e) {
                    console.error('Failed to merge world exits:', e);
                }
            }

            if (this.scene.loadingScreen) {
                this.scene.loadingScreen.updateStatus('Loading scene image...');
            }

            // Load scene image
            const imageKey = 'test-scene-bg';
            this.scene.load.image(imageKey, this.sceneData.scene.url);

            // Load mask if using pixel-based collision
            if (this.sceneData.useMaskCollision && this.sceneData.maskUrl) {
                console.log('✓ Loading walkability mask...');
                if (this.scene.loadingScreen) {
                    this.scene.loadingScreen.updateStatus('Loading walkability mask...');
                }
                this.scene.load.image('test-scene-mask', this.sceneData.maskUrl);
            }

            // Wait for load
            await new Promise((resolve) => {
                this.scene.load.once('complete', resolve);
                this.scene.load.start();
            });

            if (this.scene.loadingScreen) {
                this.scene.loadingScreen.updateStatus('Rendering scene...');
            }

            // Display scene as background
            const bg = this.scene.add.image(0, 0, imageKey);
            bg.setOrigin(0, 0);
            bg.setDepth(-1);

            if (this.scene.loadingScreen) {
                this.scene.loadingScreen.updateStatus('Generating collision map...');
            }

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

            // Spawn characters if any (wait for them to load)
            await this.spawnCharacters();

            // Load terminals if any
            this.loadTerminals();

            // Spawn exit markers
            this.spawnExits();

            if (this.scene.loadingScreen) {
                this.scene.loadingScreen.updateStatus('Scene ready!');
            }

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
     * Load a scene from a story
     */
    async loadStoryScene(sceneData) {
        try {
            this.sceneData = {
                scene: {
                    url: sceneData.imageUrl,
                    width: sceneData.width,
                    height: sceneData.height,
                    maskUrl: sceneData.maskUrl
                },
                maskUrl: sceneData.maskUrl,
                spawnPoint: sceneData.spawnPoint || { x: 320, y: 240 },
                useMaskCollision: true,
                characters: sceneData.characters || [],
                exits: sceneData.exits || [],
                walkability: sceneData.walkability,
                grid: sceneData.grid
            };

            console.log('✓ Loading story scene:', sceneData.name);

            // Load scene image
            const imageKey = `story-scene-${sceneData.id}`;
            this.scene.load.image(imageKey, sceneData.imageUrl);

            // Load mask if available
            if (sceneData.maskUrl) {
                this.scene.load.image(`story-scene-mask-${sceneData.id}`, sceneData.maskUrl);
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
            if (sceneData.maskUrl) {
                this.scene.textures.addImage(`test-scene-mask`, this.scene.textures.get(`story-scene-mask-${sceneData.id}`).getSourceImage());
                await this.createCollisionFromMask();
            } else if (sceneData.walkability) {
                this.createCollisionFromWalkability();
            }

            // Set world bounds
            this.scene.physics.world.setBounds(0, 0, sceneData.width, sceneData.height);

            console.log(`✓ Story scene loaded: ${sceneData.name}`);

            // Spawn characters from story NPCs (if in story mode) or scene data (wait for them to load)
            await this.spawnCharacters();

            // Spawn story NPCs in this scene (wait for them to load)
            if (this.storyManager?.currentStory) {
                await this.spawnStoryNPCs(sceneData.id);
            }

            // Spawn exit markers
            this.spawnExits();

            if (this.scene.loadingScreen) {
                this.scene.loadingScreen.updateStatus('Scene ready!');
            }

            return { success: true, spawnPoint: sceneData.spawnPoint };

        } catch (error) {
            console.error('Failed to load story scene:', error);
            return { success: false };
        }
    }

    /**
     * Spawn transition zones for automatic scene transitions
     */
    spawnExits() {
        console.log('\n🚪 ========== SPAWNING EXIT ZONES ==========');
        console.log('   Full scene data:', this.sceneData);
        console.log('   Scene data exits:', this.sceneData?.exits);
        console.log('   Scene.exits:', this.sceneData?.scene?.exits);

        // Try to find exits in different locations
        const exits = this.sceneData?.exits || this.sceneData?.scene?.exits;

        if (!exits || exits.length === 0) {
            console.log('   ⚠️  No exits found in scene data');
            console.log('=========================================\n');
            return;
        }

        this.sceneData.exits = exits; // Normalize the location

        console.log(`   Found ${exits.length} exits to spawn`);

        exits.forEach((exit, index) => {
            console.log(`\n   Exit ${index + 1}:`, exit);
            // Support multiple exit formats
            let zone, targetSceneId, spawnPoint;

            if (exit.x1 !== undefined && exit.y1 !== undefined && exit.x2 !== undefined && exit.y2 !== undefined) {
                // NEW rectangle format from Scene Generator / World Builder
                zone = {
                    x: exit.x1,
                    y: exit.y1,
                    width: exit.x2 - exit.x1,
                    height: exit.y2 - exit.y1
                };
                // World builder uses targetSceneId, scene generator uses targetScene
                targetSceneId = exit.targetSceneId || exit.targetScene;
                spawnPoint = exit.spawnPoint || { x: 320, y: 240 }; // Default center spawn
                console.log(`  Exit zone "${exit.label}": ${zone.width}x${zone.height} → ${targetSceneId || 'not connected'}`);
            } else if (exit.triggerZone) {
                // World builder format
                zone = exit.triggerZone;
                targetSceneId = exit.targetSceneId;
                spawnPoint = exit.spawnPoint || { x: 100, y: 100 };
            } else if (exit.x !== undefined) {
                // Old point-based format
                zone = { x: exit.x - 32, y: exit.y - 32, width: 64, height: 64 };
                targetSceneId = exit.targetScene;
                spawnPoint = { x: exit.x, y: exit.y };
            } else {
                console.warn('Invalid exit format:', exit);
                return;
            }

            // Skip if no target scene configured
            if (!targetSceneId) {
                console.warn(`Exit "${exit.label || index}" has no target scene - skipping`);
                return;
            }

            // Create invisible physics zone for overlap detection
            const zoneSprite = this.scene.add.zone(
                zone.x + zone.width / 2,
                zone.y + zone.height / 2,
                zone.width,
                zone.height
            );
            this.scene.physics.add.existing(zoneSprite);
            zoneSprite.body.setAllowGravity(false);
            zoneSprite.body.moves = false;

            // Store transition data
            zoneSprite.transitionData = {
                targetSceneId: targetSceneId,
                spawnPoint: spawnPoint
            };

            // Create subtle visual indicator (hidden by default, shown with M key debug toggle)
            const debugGraphics = this.scene.add.graphics();
            debugGraphics.lineStyle(2, 0x00ffff, 0.6);
            debugGraphics.fillStyle(0x00ffff, 0.2);
            debugGraphics.fillRect(zone.x, zone.y, zone.width, zone.height);
            debugGraphics.strokeRect(zone.x, zone.y, zone.width, zone.height);
            debugGraphics.setDepth(5);
            debugGraphics.setVisible(false); // Hidden by default

            // Add label (also hidden by default)
            const label = this.scene.add.text(
                zone.x + zone.width / 2,
                zone.y - 10,
                '→',
                {
                    font: 'bold 16px monospace',
                    fill: '#00ffff',
                    stroke: '#000000',
                    strokeThickness: 3,
                    align: 'center'
                }
            );
            label.setOrigin(0.5);
            label.setDepth(6);
            label.setVisible(false); // Hidden by default

            // Store debug elements for toggle
            if (!this.scene.exitZoneDebugElements) this.scene.exitZoneDebugElements = [];
            this.scene.exitZoneDebugElements.push(debugGraphics, label);

            // Store zone for collision detection
            if (!this.scene.transitionZones) this.scene.transitionZones = [];
            this.scene.transitionZones.push(zoneSprite);

            console.log(`     ✓ Created zone at (${Math.round(zone.x + zone.width / 2)}, ${Math.round(zone.y + zone.height / 2)})`);
            console.log(`       Size: ${zone.width}×${zone.height}`);
            console.log(`       Target: ${targetSceneId}`);
            console.log(`       Spawn: (${spawnPoint.x}, ${spawnPoint.y})`);
            console.log(`       Body exists: ${!!zoneSprite.body}`);
        });

        console.log(`\n   ✓ Total transition zones created: ${this.scene.transitionZones?.length || 0}`);
        console.log('=========================================\n');
    }

    /**
     * Handle exit interaction (scene transition)
     */
    handleExitInteraction(exit) {
        if (!this.storyManager) {
            console.warn('No story manager - cannot transition');
            return;
        }

        console.log(`🚪 Transitioning to: ${exit.targetScene}`);

        // Use StoryManager to transition
        const success = this.storyManager.transitionToScene(exit.targetScene);

        if (success) {
            // Reload the scene
            this.scene.scene.restart();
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
        // CRITICAL: Increased from 4 to 16 to reduce memory usage (16x fewer collision bodies!)
        const cellSize = 16;  // 16×16 pixel cells - balances performance and collision accuracy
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

        // Toggle exit zone debug indicators
        if (this.scene.exitZoneDebugElements) {
            this.scene.exitZoneDebugElements.forEach(el => {
                el.setVisible(this.debugVisible);
            });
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

        if (this.scene.loadingScreen) {
            this.scene.loadingScreen.updateStatus(`Spawning ${characters.length} character${characters.length > 1 ? 's' : ''}...`);
        }

        for (const charData of characters) {
            try {
                console.log(`\n  Character: ${charData.name} (${charData.id})`);
                console.log(`    Frame count: ${charData.frameCount || 8}`);
                console.log(`    Directions data:`, charData.directions);

                // Extract base path by removing the direction folder at the end
                const basePath = charData.directions?.down
                    ? charData.directions.down.replace(/\/frames\/(down|up|left|right)\/?$/, '/frames/')
                    : `/assets/characters/${charData.id}/frames/`;

                console.log(`    Base path: ${basePath}`);

                // Track load errors
                const loadErrors = [];
                const errorHandler = (file) => {
                    // Only log errors for non-probe frames (probe errors are expected)
                    if (!file.key.includes('-probe-')) {
                        console.error(`  ❌ Failed to load file: ${file.key} from ${file.src}`);
                    }
                    loadErrors.push(file.key);
                };
                this.scene.load.on('loaderror', errorHandler);

                const directions = ['down', 'right', 'left', 'up'];

                // Probe to find actual frame count by checking first direction
                // This avoids trying to load hundreds of non-existent frames
                let actualFrameCount = 8; // Conservative default

                // Probe the 'down' direction to find how many frames exist
                // Using binary search approach to minimize failed loads
                console.log(`    Probing for actual frame count...`);

                // Start by checking frame 1 exists
                const frame1Key = `${charData.id}-down-1`;
                const frame1Path = `${basePath}down/frame_0001_transparent.png`;
                if (!this.scene.textures.exists(frame1Key)) {
                    this.scene.load.image(frame1Key, frame1Path);
                }

                // Also load frame 16 as a common default
                const frame16Key = `${charData.id}-down-16`;
                const frame16Path = `${basePath}down/frame_0016_transparent.png`;
                if (!this.scene.textures.exists(frame16Key)) {
                    this.scene.load.image(frame16Key, frame16Path);
                }

                // Wait for initial probe
                if (this.scene.load.totalToLoad > 0) {
                    await new Promise(resolve => {
                        this.scene.load.once('complete', resolve);
                        this.scene.load.start();
                    });
                }

                // Check if frame 16 exists - if so, assume 16 frames
                if (this.scene.textures.exists(frame16Key) && this.scene.textures.get(frame16Key).key !== '__MISSING') {
                    actualFrameCount = 16;
                } else if (this.scene.textures.exists(frame1Key) && this.scene.textures.get(frame1Key).key !== '__MISSING') {
                    // Frame 1 exists but not 16, use character's reported frame count or default to 8
                    actualFrameCount = charData.frameCount || 8;
                }

                console.log(`    Using ${actualFrameCount} frames per direction`);

                // Load frames for all 4 directions
                for (const dir of directions) {
                    const animKey = `${charData.id}-${dir}`;

                    // Skip if animation already created
                    if (this.scene.anims.exists(animKey)) continue;

                    // Load frames up to detected count
                    for (let i = 1; i <= actualFrameCount; i++) {
                        const frameKey = `${charData.id}-${dir}-${i}`;
                        if (!this.scene.textures.exists(frameKey)) {
                            const framePath = `${basePath}${dir}/frame_${i.toString().padStart(4, '0')}_transparent.png`;
                            this.scene.load.image(frameKey, framePath);
                        }
                    }
                }

                // ALWAYS wait for loader to complete
                const totalFrames = actualFrameCount * 4;
                if (this.scene.load.totalToLoad > 0) {
                    // Wait for any pending loads first
                    if (this.scene.load.isLoading()) {
                        console.log(`  Waiting for existing load to complete...`);
                        await new Promise(resolve => {
                            this.scene.load.once('complete', resolve);
                        });
                    }

                    // Start our load
                    if (this.scene.load.totalToLoad > 0) {
                        console.log(`  Loading up to ${totalFrames} frames for ${charData.name}...`);
                        await new Promise(resolve => {
                            this.scene.load.once('complete', resolve);
                            this.scene.load.start();
                        });
                    }
                }

                // Remove error handler and report errors
                this.scene.load.off('loaderror', errorHandler);
                if (loadErrors.length > 0) {
                    console.error(`  ❌ ${loadErrors.length} file(s) failed to load:`, loadErrors);
                }

                // Verify all frames loaded successfully
                const framesPerDirection = {};
                for (const dir of directions) {
                    framesPerDirection[dir] = 0;
                    for (let i = 1; i <= actualFrameCount; i++) {
                        const frameKey = `${charData.id}-${dir}-${i}`;
                        if (this.scene.textures.exists(frameKey)) {
                            const texture = this.scene.textures.get(frameKey);
                            if (texture.key !== '__MISSING') {
                                framesPerDirection[dir]++;
                            }
                        }
                    }
                }

                // Use the detected frame count
                const frameCount = actualFrameCount;
                const totalLoadedFrames = frameCount * 4;

                console.log(`  ✓ Verified frame counts:`, framesPerDirection);
                console.log(`  ✓ Using ${frameCount} frames per direction (${totalLoadedFrames} total)`)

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

                // Verify texture exists before creating sprite (avoid green __MISSING placeholder)
                if (!this.scene.textures.exists(firstFrameKey) || this.scene.textures.get(firstFrameKey).key === '__MISSING') {
                    console.error(`  ✗ Texture not found for ${charData.name}: ${firstFrameKey}`);
                    console.log(`    Skipping character - no valid texture`);
                    continue;
                }

                const sprite = this.scene.physics.add.sprite(
                    charData.x,
                    charData.y,
                    firstFrameKey
                );

                sprite.setDepth(10);
                sprite.characterData = charData;
                sprite.npcName = charData.npcName || charData.name || 'Unknown';
                sprite.characterId = charData.id;

                // Copy NPC configuration from scene data (if configured in scene generator)
                sprite.npcId = charData.npcId; // NPC identifier (e.g., 'vex', 'dougie')
                sprite.role = charData.role; // NPC role/title
                sprite.systemPrompt = charData.systemPrompt; // AI system prompt
                sprite.initialRelationship = charData.initialRelationship || 30;

                // Scale character using configured scale
                const settings = JSON.parse(localStorage.getItem('hacker-academy-settings') || '{}');
                const characterScale = settings.characterScale || 0.6;
                sprite.setScale(characterScale);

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
                if (this.scene.textures.exists(idleFrame) && this.scene.textures.get(idleFrame).key !== '__MISSING') {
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
     * Spawn NPCs from story data (story-specific NPCs with personalities)
     */
    async spawnStoryNPCs(currentSceneId) {
        if (!this.storyManager?.currentStory) return;

        const story = this.storyManager.currentStory;
        const npcsInThisScene = story.npcs?.filter(npc =>
            npc.location?.sceneId === currentSceneId &&
            npc.location?.position &&
            npc.characterId
        ) || [];

        if (npcsInThisScene.length === 0) {
            console.log('No story NPCs in this scene');
            return;
        }

        console.log(`🎭 Spawning ${npcsInThisScene.length} story NPCs...`);

        if (this.scene.loadingScreen) {
            this.scene.loadingScreen.updateStatus(`Spawning ${npcsInThisScene.length} story NPC${npcsInThisScene.length > 1 ? 's' : ''}...`);
        }

        for (const npcData of npcsInThisScene) {
            try {
                const characterId = npcData.characterId;
                const frameCount = npcData.frameCount || 8;
                const directions = ['down', 'right', 'left', 'up'];

                // Load frames for all 4 directions
                for (const dir of directions) {
                    const animKey = `${characterId}-${dir}`;

                    if (!this.scene.anims.exists(animKey)) {
                        // Load frame images
                        for (let i = 1; i <= frameCount; i++) {
                            const frameKey = `${characterId}-${dir}-${i}`;
                            if (!this.scene.textures.exists(frameKey)) {
                                const framePath = `/assets/characters/${characterId}/frames/${dir}/frame_${i.toString().padStart(4, '0')}_transparent.png`;
                                this.scene.load.image(frameKey, framePath);
                            }
                        }
                    }
                }

                // ALWAYS wait for loader to complete
                const totalFrames = frameCount * 4;
                if (this.scene.load.totalToLoad > 0) {
                    // Wait for any pending loads first
                    if (this.scene.load.isLoading()) {
                        console.log(`  Waiting for existing load to complete...`);
                        await new Promise(resolve => {
                            this.scene.load.once('complete', resolve);
                        });
                    }

                    // Start our load
                    if (this.scene.load.totalToLoad > 0) {
                        console.log(`  Loading ${totalFrames} frames for ${npcData.name}...`);
                        await new Promise(resolve => {
                            this.scene.load.once('complete', resolve);
                            this.scene.load.start();
                        });
                    }
                }

                // Verify all textures loaded before creating animations
                let missingFrames = 0;
                let actualFrameCount = 0;
                for (const dir of directions) {
                    for (let i = 1; i <= frameCount; i++) {
                        const frameKey = `${characterId}-${dir}-${i}`;
                        if (!this.scene.textures.exists(frameKey)) {
                            console.error(`  ❌ Missing texture: ${frameKey}`);
                            missingFrames++;
                        } else {
                            // Check if it's the missing texture placeholder
                            const texture = this.scene.textures.get(frameKey);
                            if (texture.key === '__MISSING') {
                                console.error(`  ❌ Texture failed to load: ${frameKey}`);
                                missingFrames++;
                            } else {
                                actualFrameCount++;
                            }
                        }
                    }
                }

                if (missingFrames > 0) {
                    console.warn(`  ⚠️  ${missingFrames}/${totalFrames} frames failed to load for ${npcData.name}`);
                    console.warn(`  ⚠️  Using ${actualFrameCount} valid frames instead`);
                    // Adjust frameCount to only use frames that actually loaded
                    frameCount = Math.floor(actualFrameCount / 4);
                    console.log(`  ✓ Adjusted frame count to ${frameCount} frames per direction`);
                } else {
                    console.log(`  ✓ Verified ${totalFrames} frames for ${npcData.name}`);
                }

                // Create animations
                for (const dir of directions) {
                    const animKey = `${characterId}-${dir}`;

                    if (!this.scene.anims.exists(animKey)) {
                        const frames = [];
                        for (let i = 1; i <= frameCount; i++) {
                            frames.push({ key: `${characterId}-${dir}-${i}` });
                        }

                        this.scene.anims.create({
                            key: animKey,
                            frames: frames,
                            frameRate: 8,
                            repeat: -1
                        });
                    }
                }

                // Create sprite - verify texture exists first to avoid green/black boxes
                const firstFrameKey = `${characterId}-down-1`;

                if (!this.scene.textures.exists(firstFrameKey) || this.scene.textures.get(firstFrameKey).key === '__MISSING') {
                    console.error(`  ✗ Texture not found for story NPC ${npcData.name}: ${firstFrameKey}`);
                    console.log(`    Skipping NPC - no valid texture`);
                    continue;
                }

                const sprite = this.scene.physics.add.sprite(
                    npcData.location.position.x,
                    npcData.location.position.y,
                    firstFrameKey
                );

                sprite.setDepth(10);

                // Scale using configured scale
                const settings = JSON.parse(localStorage.getItem('hacker-academy-settings') || '{}');
                const characterScale = settings.characterScale || 0.6;
                sprite.setScale(characterScale);

                // Store NPC data for dialogue
                sprite.npcName = npcData.name;
                sprite.characterId = characterId;
                sprite.storyNPCData = npcData;  // Full NPC data including personality

                // Load character data to get portrait
                const allCharacters = JSON.parse(localStorage.getItem('hacker-academy-characters') || '[]');
                const character = allCharacters.find(c => c.id === characterId);

                if (character?.assets?.portrait?.localPath) {
                    const portraitPath = `/assets/characters/${character.id}/${character.assets.portrait.localPath}`;
                    sprite.characterData = {
                        ...sprite.characterData,
                        portrait: portraitPath,
                        characterName: character.name
                    };
                }

                // Collision
                const bodyWidth = sprite.displayWidth * 0.6;
                const bodyHeight = sprite.displayHeight * 0.3;
                sprite.body.setSize(bodyWidth, bodyHeight);
                sprite.body.setOffset(
                    (sprite.displayWidth - bodyWidth) / 2,
                    sprite.displayHeight - bodyHeight
                );

                // Add wandering AI
                sprite.wanderTimer = 0;
                sprite.wanderDelay = Phaser.Math.Between(2000, 5000);
                sprite.currentDirection = 'down';
                sprite.isIdle = true;

                // Add name label above character
                const nameLabel = this.scene.add.text(
                    sprite.x,
                    sprite.y - (sprite.displayHeight / 2) - 15,
                    npcData.name,
                    {
                        font: 'bold 11px monospace',
                        fill: '#00ffff',
                        stroke: '#000000',
                        strokeThickness: 3,
                        align: 'center'
                    }
                );
                nameLabel.setOrigin(0.5, 0.5);
                nameLabel.setDepth(11);
                sprite.nameLabel = nameLabel;

                // Update name label position in update loop
                sprite.updateNameLabel = function() {
                    if (this.nameLabel) {
                        this.nameLabel.setPosition(
                            this.x,
                            this.y - (this.displayHeight / 2) - 15
                        );
                    }
                };

                // Add to NPC list for interaction
                if (this.scene.npcs) {
                    this.scene.npcs.push(sprite);
                }

                this.spawnedCharacters.push(sprite);
                console.log(`  ✓ Spawned story NPC: ${npcData.name} at (${npcData.location.position.x}, ${npcData.location.position.y})`);

            } catch (error) {
                console.error(`  ✗ Failed to spawn ${npcData.name}:`, error.message);
            }
        }

        // Add collision for story NPCs
        if (this.collisionBodies.length > 0 && this.spawnedCharacters.length > 0) {
            this.scene.physics.add.collider(this.spawnedCharacters, this.collisionBodies);
        }

        console.log(`✓ Spawned ${npcsInThisScene.length} story NPCs in this scene`);
    }

    /**
     * Load terminals from scene data
     */
    loadTerminals() {
        if (!this.sceneData || !this.sceneData.terminals) {
            console.log('No terminals in scene data');
            return;
        }

        const terminals = this.sceneData.terminals;
        console.log(`💻 Loading ${terminals.length} terminals from scene...`);

        // Pass terminal data to the scene
        this.scene.terminals = terminals.map(term => ({
            id: term.id,
            name: term.name,
            x: term.x,
            y: term.y
        }));

        console.log(`✓ Loaded ${terminals.length} terminals`);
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
                    if (this.scene.textures.exists(firstFrame) && this.scene.textures.get(firstFrame).key !== '__MISSING') {
                        sprite.setTexture(firstFrame);
                    }
                    // Skip setting texture if it doesn't exist or is __MISSING (avoid green/black boxes)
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
                    } else {
                        console.error(`Animation ${animKey} does not exist for character ${sprite.npcName}`);
                    }
                }
            }
        });
    }
}
