import Phaser from 'phaser';
import AssetManager from '../AssetManager.js';
import DialogueBox from '../ui/DialogueBox.js';
import TextInput from '../ui/TextInput.js';
import ConversationHistoryUI from '../ui/ConversationHistoryUI.js';
import ConversationManager from '../systems/ConversationManager.js';
import QuestManager from '../systems/QuestManager.js';
import HUD from '../ui/HUD.js';
import QuestUI from '../ui/QuestUI.js';
import AdminPanel from '../ui/AdminPanel.js';
import DebugPanel from '../ui/DebugPanel.js';
import CharacterMenu from '../ui/CharacterMenu.js';
import InteractionBubble from '../ui/InteractionBubble.js';
import CyberpunkNotification from '../ui/CyberpunkNotification.js';
import TrustIndicator from '../ui/TrustIndicator.js';
import TerminalOverlay from '../ui/TerminalOverlay.js';
import LoadingScreen from '../ui/LoadingScreen.js';
import SceneLoader from '../systems/SceneLoader.js';
import StoryManager from '../systems/StoryManager.js';

export default class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
        this.player = null;
        this.storyManager = new StoryManager();
        this.cursors = null;
        this.keys = null;
        this.npcs = [];
        this.playerSpeed = 150;
        this.playerAngle = 90; // Start facing south
        this.dialogueBox = null;
        this.textInput = null;
        this.conversationHistoryUI = null;
        this.conversationManager = null;
        this.questManager = null;
        this.hud = null;
        this.questUI = null;
        this.adminPanel = null;
        this.debugPanel = null;
        this.characterMenu = null;
        this.notifications = null;
        this.trustIndicator = null;
        this.nearbyNPC = null;
        this.terminals = [];
        this.nearbyTerminal = null;
        this.terminalOverlay = null;
        this.loadingScreen = null;
        this.sceneLoader = null;

        // Scene transitions
        this.transitionZones = [];
        this.isTransitioning = false;
    }

    preload() {
        // Create notification system first
        this.notifications = new CyberpunkNotification(this);

        // Check if using custom player - if so, skip loading default player assets
        const currentStoryId = localStorage.getItem('hacker-academy-current-story');
        const settings = JSON.parse(localStorage.getItem('hacker-academy-settings') || '{}');

        // Also check for player character from World Builder
        let worldBuilderHasPlayer = false;
        const worldMode = localStorage.getItem('hacker-academy-world-mode') === 'true';
        const testWorldStr = localStorage.getItem('hacker-academy-test-world');
        if (worldMode && testWorldStr) {
            try {
                const testWorld = JSON.parse(testWorldStr);
                worldBuilderHasPlayer = !!testWorld.playerCharacter?.characterId;
            } catch (e) { /* ignore */ }
        }

        const hasCustomPlayer = currentStoryId || settings.defaultPlayerCharacter?.characterId || worldBuilderHasPlayer;

        // Create asset manager and load all assets
        this.assetManager = new AssetManager(this);
        this.assetManager.loadAssets({
            skipPlayer: hasCustomPlayer,
            skipBuiltInNPCs: true  // Built-in NPCs don't exist, use custom characters
        });

        // Add load error handler
        this.load.on('loaderror', (file) => {
            console.error('Failed to load:', file.key, file.src);
        });

        this.load.on('complete', () => {
            console.log('All assets loaded successfully');
        });
    }

    async create() {
        // Reset transition state
        this.isTransitioning = false;
        this.transitionZones = [];

        // Create loading screen first
        this.loadingScreen = new LoadingScreen(this);
        this.loadingScreen.create();

        // Check for story to load
        const currentStoryId = localStorage.getItem('hacker-academy-current-story');
        let loadedFromStory = false;

        if (currentStoryId) {
            const story = this.storyManager.loadStoryForPlay(currentStoryId);
            if (story) {
                console.log('🎬 Loading story:', story.name);
                this.loadingScreen.show(`Loading Story: ${story.name}`);
                loadedFromStory = await this.loadStoryMode(story);
                // Small delay to ensure everything is rendered
                await new Promise(resolve => setTimeout(resolve, 300));
                this.loadingScreen.hide();
            }
        }

        // Fallback to legacy scene loading if no story
        if (!loadedFromStory) {
            this.loadingScreen.show('Loading Scene...');
            await this.loadLegacySceneMode();
            // Small delay to ensure everything is rendered
            await new Promise(resolve => setTimeout(resolve, 300));
            this.loadingScreen.hide();
        }
    }

    async loadStoryMode(story) {
        // Load player character's animations
        if (story.playerCharacter?.characterId) {
            await this.loadCustomPlayerCharacter(story.playerCharacter);
        } else {
            this.assetManager.createPlayerAnimations();
        }

        this.assetManager.createNPCAnimations();

        // Create player
        this.createPlayer();

        // Create all game systems
        this.createGameSystems();

        // Create debug panel and menu icons
        this.createDebugPanel();
        this.createCharacterMenuIcon();

        // Create FPS counter
        this.createFPSCounter();

        // Setup camera
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
        this.cameras.main.setZoom(2.5);

        // Load first scene from story
        this.sceneLoader = new SceneLoader(this, this.storyManager);
        const currentScene = this.storyManager.getCurrentScene();

        if (!currentScene) {
            console.error('No current scene in story');
            return false;
        }

        const result = await this.sceneLoader.loadStoryScene(currentScene);

        if (result && result.success) {
            this.player.setPosition(result.spawnPoint.x, result.spawnPoint.y);
            this.player.setScale(0.6);
            this.sceneLoader.addPlayerCollision(this.player);

            this.notifications.show(`Playing: ${story.name}`, 3000, 'success');
            return true;
        }

        return false;
    }

    async loadLegacySceneMode() {
        // Load settings once at the top
        const settings = JSON.parse(localStorage.getItem('hacker-academy-settings') || '{}');
        const characterScale = settings.characterScale || 0.6;

        // Check for player character in world mode first (from World Builder)
        let playerCharacter = null;
        const worldMode = localStorage.getItem('hacker-academy-world-mode') === 'true';
        const testWorldStr = localStorage.getItem('hacker-academy-test-world');

        if (worldMode && testWorldStr) {
            try {
                const testWorld = JSON.parse(testWorldStr);
                if (testWorld.playerCharacter?.characterId) {
                    playerCharacter = testWorld.playerCharacter;
                    console.log('🎮 Using player character from World Builder:', playerCharacter.name);
                }
            } catch (e) {
                console.error('Failed to parse test world for player character:', e);
            }
        }

        // Fall back to settings default player
        if (!playerCharacter) {
            playerCharacter = settings.defaultPlayerCharacter;
        }

        if (playerCharacter?.characterId) {
            console.log('🎮 Loading custom player:', playerCharacter.name || playerCharacter.characterName);
            await this.loadCustomPlayerCharacter(playerCharacter);
        } else {
            // Use built-in default animations
            this.assetManager.createPlayerAnimations();
        }

        this.assetManager.createNPCAnimations();

        // Always use scenes - check for test scene or last saved scene
        this.sceneLoader = new SceneLoader(this);

        // Check if we're in a scene transition (current-scene is set)
        const currentSceneId = localStorage.getItem('hacker-academy-current-scene');
        const isTransition = !!currentSceneId;

        // If transitioning, use loadLastScene which respects current-scene
        // Otherwise check for test scene first
        const hasTestScene = !isTransition && this.sceneLoader.hasTestScene();
        const hasLastScene = isTransition || (!hasTestScene && this.sceneLoader.hasLastScene());

        console.log('🎮 Scene loading decision:', { isTransition, currentSceneId, hasTestScene, hasLastScene });

        if (!hasTestScene && !hasLastScene) {
            // No scenes available - show message
            this.createPlayer(); // Create player at default position
            const text = this.add.text(
                this.cameras.main.width / 2,
                this.cameras.main.height / 2,
                'No scene loaded\n\nGenerate a scene in Scene Generator\nthen click "Test in Game"',
                {
                    font: '20px monospace',
                    fill: '#00ffff',
                    align: 'center',
                    stroke: '#000000',
                    strokeThickness: 4
                }
            );
            text.setOrigin(0.5);
            text.setScrollFactor(0);
            text.setDepth(1000);
            return;
        }

        // Create player only (no procedural world)
        this.createPlayer();

        // Apply configured character scale immediately
        this.player.setScale(characterScale);
        console.log(`✓ Player scaled ${characterScale}x (from settings)`);

        // If custom player was loaded, verify the texture exists
        if (playerCharacter?.characterId) {
            const testTexture = 'player-walk-south-0';
            if (this.textures.exists(testTexture) && this.textures.get(testTexture).key !== '__MISSING') {
                console.log(`✓ Custom player texture verified: ${testTexture}`);
                // Force refresh the player sprite texture
                this.player.setTexture(testTexture);
            } else {
                console.warn(`⚠️ Custom player texture not available: ${testTexture}`);
            }
        }

        // Create quest system
        this.questManager = new QuestManager(this);

        // Create dialogue system with text input and history
        this.dialogueBox = new DialogueBox(this);
        this.textInput = new TextInput(this, 0, 0);
        this.conversationHistoryUI = new ConversationHistoryUI(this);
        this.conversationManager = new ConversationManager(
            this,
            this.dialogueBox,
            this.textInput,
            this.conversationHistoryUI,
            this.questManager
        );

        // Create UI panels (notifications already created in preload)
        this.hud = new HUD(this);
        this.questUI = new QuestUI(this, this.questManager);
        this.adminPanel = new AdminPanel(this, this.conversationManager, this.questManager);
        this.characterMenu = new CharacterMenu(this, this.questManager);
        // DebugPanel created in createDebugPanel() with gear icon
        this.trustIndicator = new TrustIndicator(this);
        this.trustIndicator.create();

        // Setup controls
        this.setupControls();

        // Create interaction bubble (needed for dialogue prompts)
        this.interactionBubble = new InteractionBubble(this);

        // Create interaction prompt (needed for all modes)
        this.interactionPrompt = this.add.text(
            this.cameras.main.width / 2,
            this.cameras.main.height - 200,
            '',
            {
                font: 'bold 14px monospace',
                fill: '#00ffff',
                stroke: '#000000',
                strokeThickness: 3,
                align: 'center'
            }
        );
        this.interactionPrompt.setOrigin(0.5);
        this.interactionPrompt.setScrollFactor(0);
        this.interactionPrompt.setDepth(100);
        this.interactionPrompt.setVisible(false);

        // Create debug panel and menu icons
        this.createDebugPanel();
        this.createCharacterMenuIcon();

        // Create FPS counter
        this.createFPSCounter();

        // Setup camera - zoom in more to see details
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
        this.cameras.main.setZoom(2.5);

        // Load test scene or last saved scene
        let sceneResult = null;

        if (hasTestScene) {
            console.log('🎮 Test scene detected, loading...');
            sceneResult = await this.sceneLoader.loadTestScene();
            if (sceneResult && sceneResult.success) {
                this.notifications.show('Test scene loaded! Press M for collision debug', 3000, 'success');
            }
        } else if (hasLastScene) {
            console.log('📂 Loading last saved scene...');
            sceneResult = await this.sceneLoader.loadLastScene();
            if (sceneResult && sceneResult.success) {
                this.notifications.show('Loaded last scene. Press M for collision debug', 3000, 'info');
            }
        }

        if (sceneResult && sceneResult.success) {
            // Move player to spawn point from scene
            if (sceneResult.spawnPoint) {
                this.player.setPosition(sceneResult.spawnPoint.x, sceneResult.spawnPoint.y);
                console.log('✓ Player spawned at:', sceneResult.spawnPoint);
            }

            // Scale player using configured scale (already loaded at function start)
            this.player.setScale(characterScale);
            console.log(`✓ Player scaled ${characterScale}x for scene mode`);

            this.sceneLoader.addPlayerCollision(this.player);

            // Fade in after scene loads (handles transition case)
            this.cameras.main.fadeIn(300, 0, 0, 0);
            if (isTransition) {
                console.log('🎬 Fading in after transition to scene:', currentSceneId);
            }

            return;
        }
    }

    showVictory() {
        // Victory screen
        const victoryText = this.add.text(
            this.player.x,
            this.player.y - 150,
            '🎉 MISSION COMPLETE! 🎉\n\nThe Neon Liberty Protocol is active!\nThe free internet is saved!\n\n[ Press R to continue ]',
            {
                font: 'bold 20px monospace',
                fill: '#00ff00',
                stroke: '#000000',
                strokeThickness: 4,
                align: 'center'
            }
        );
        victoryText.setOrigin(0.5);
        victoryText.setDepth(2000);

        // Victory background
        const victoryBg = this.add.rectangle(
            this.player.x,
            this.player.y - 150,
            800,
            250,
            0x000000,
            0.95
        );
        victoryBg.setStrokeStyle(5, 0x00ff00);
        victoryBg.setDepth(1999);

        console.log('🎉 QUEST COMPLETE! Player solved the mystery!');
    }

    createPlayer() {
        // Create player at default position
        // Spawn point will be set later when scene loads
        let startX = 320;
        let startY = 240;

        // Determine which texture to use - must check if custom textures were loaded
        let initialTexture = 'player-walk-south-0';

        // Verify texture exists and is not __MISSING, otherwise use fallback
        if (!this.textures.exists(initialTexture) || this.textures.get(initialTexture).key === '__MISSING') {
            console.warn(`Texture ${initialTexture} not found or invalid, using fallback`);
            // Try to find any available player texture
            const textureManager = this.textures;
            if (textureManager.exists('__DEFAULT')) {
                initialTexture = '__DEFAULT';
            }
        }

        console.log(`Creating player with texture: ${initialTexture}`);

        // Create player with first frame of walking animation
        this.player = this.physics.add.sprite(startX, startY, initialTexture);
        this.player.setCollideWorldBounds(true);
        this.player.setDepth(10);

        // Adjust collision body to only cover feet (for top-down depth)
        // This allows head/body to overlap obstacles while feet are blocked
        const spriteWidth = this.player.width;
        const spriteHeight = this.player.height;
        const bodyWidth = spriteWidth * 0.6;   // 60% of sprite width
        const bodyHeight = spriteHeight * 0.3; // 30% of sprite height (just the feet)

        this.player.body.setSize(bodyWidth, bodyHeight);
        // Offset to position body at bottom center (the feet)
        this.player.body.setOffset(
            (spriteWidth - bodyWidth) / 2,  // Center horizontally
            spriteHeight - bodyHeight        // Position at bottom
        );

        // Reduce bounce/push-back on collision
        this.player.body.setBounce(0);        // No bounce
        // Set max velocity to 5x base speed to allow running
        this.player.body.setMaxVelocity(this.playerSpeed * 5, this.playerSpeed * 5);

        console.log(`✓ Player collision body: ${bodyWidth}×${bodyHeight} at feet (sprite: ${spriteWidth}×${spriteHeight})`);

        // Store player direction
        this.player.currentDirection = 'south';
    }

    createDebugPanel() {
        // Create the debug panel UI
        this.debugPanel = new DebugPanel(this);

        // Position icons relative to camera (viewport-relative)
        const debugIconSize = 40;
        const spacing = 60;  // Distance from edge

        // These will be positioned using setPosition in update() to stay in top-right
        // For now just create at origin, we'll position them dynamically

        // Background circle
        this.debugBtnBg = this.add.circle(0, 0, debugIconSize / 2, 0x1a1a2e, 0.9);
        this.debugBtnBg.setStrokeStyle(3, 0x00ffff);
        this.debugBtnBg.setScrollFactor(0);
        this.debugBtnBg.setDepth(10000);
        this.debugBtnBg.setInteractive({ useHandCursor: true });

        // Gear icon
        this.debugBtn = this.add.text(0, 0, '⚙️', {
            font: '28px monospace'
        });
        this.debugBtn.setOrigin(0.5);
        this.debugBtn.setScrollFactor(0);
        this.debugBtn.setDepth(10001);
        this.debugBtn.setInteractive({ useHandCursor: true });

        // Click handlers (on both background and text to ensure clicks are captured)
        const clickHandler = () => {
            console.log('🔧 Debug panel toggle clicked!');
            if (this.debugPanel) {
                this.debugPanel.toggle();
            } else {
                console.error('Debug panel not initialized!');
            }
        };

        this.debugBtnBg.on('pointerdown', clickHandler);
        this.debugBtn.on('pointerdown', clickHandler);

        // Hover effects (on both elements)
        const hoverIn = () => {
            this.debugBtnBg.setFillStyle(0x2a2a3e);
            this.debugBtnBg.setStrokeStyle(3, 0x00ff00);
            this.debugBtn.setScale(1.2);
        };

        const hoverOut = () => {
            this.debugBtnBg.setFillStyle(0x1a1a2e);
            this.debugBtnBg.setStrokeStyle(3, 0x00ffff);
            this.debugBtn.setScale(1);
        };

        this.debugBtnBg.on('pointerover', hoverIn);
        this.debugBtnBg.on('pointerout', hoverOut);
        this.debugBtn.on('pointerover', hoverIn);
        this.debugBtn.on('pointerout', hoverOut);

        // Store spacing for update loop
        this.uiSpacing = spacing;

        console.log('✓ Debug gear icon created (will be positioned in update)');
    }

    createCharacterMenuIcon() {
        // Position will be set in update loop
        const charIconSize = 40;
        const betweenIconSpacing = 70; // Space between the two icons

        // Background circle
        this.charMenuBtnBg = this.add.circle(0, 0, charIconSize / 2, 0x1a1a2e, 0.9);
        this.charMenuBtnBg.setStrokeStyle(3, 0xff00ff);
        this.charMenuBtnBg.setScrollFactor(0);
        this.charMenuBtnBg.setDepth(10000);
        this.charMenuBtnBg.setInteractive({ useHandCursor: true });

        // Character icon
        this.charMenuBtn = this.add.text(0, 0, '👤', {
            font: '28px monospace'
        });
        this.charMenuBtn.setOrigin(0.5);
        this.charMenuBtn.setScrollFactor(0);
        this.charMenuBtn.setDepth(10001);
        this.charMenuBtn.setInteractive({ useHandCursor: true });

        // No label needed in bottom-right corner

        // Click handlers (on both background and text)
        const clickHandler = () => {
            console.log('👤 Character menu toggle clicked!');
            if (this.characterMenu) {
                this.characterMenu.toggle();
            }
        };

        this.charMenuBtnBg.on('pointerdown', clickHandler);
        this.charMenuBtn.on('pointerdown', clickHandler);

        // Hover effects (on both elements)
        const hoverIn = () => {
            this.charMenuBtnBg.setFillStyle(0x2a2a3e);
            this.charMenuBtnBg.setStrokeStyle(3, 0x00ff00);
            this.charMenuBtn.setScale(1.2);
        };

        const hoverOut = () => {
            this.charMenuBtnBg.setFillStyle(0x1a1a2e);
            this.charMenuBtnBg.setStrokeStyle(3, 0xff00ff);
            this.charMenuBtn.setScale(1);
        };

        this.charMenuBtnBg.on('pointerover', hoverIn);
        this.charMenuBtnBg.on('pointerout', hoverOut);
        this.charMenuBtn.on('pointerover', hoverIn);
        this.charMenuBtn.on('pointerout', hoverOut);

        // Store spacing
        this.uiBetweenIconSpacing = betweenIconSpacing;

        console.log('✓ Character menu icon created (will be positioned in update)');
    }

    createFPSCounter() {
        // Position will be updated in update() loop
        this.fpsText = this.add.text(0, 0, 'FPS: --', {
            font: 'bold 14px monospace',
            fill: '#00ffff',
            stroke: '#000000',
            strokeThickness: 3
        });
        this.fpsText.setOrigin(1, 0);  // Right-align, top
        this.fpsText.setScrollFactor(0);
        this.fpsText.setDepth(10002);

        console.log('✓ FPS counter created (will be positioned in update)');
    }

    setupControls() {
        // Arrow keys
        this.cursors = this.input.keyboard.createCursorKeys();

        // WASD keys
        this.keys = {
            w: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
            a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
            s: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
            d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
            space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
            e: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
            enter: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
            shift: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT)
        };

        // Handle interaction keys
        this.keys.space.on('down', () => this.handleInteraction());
        this.keys.e.on('down', () => this.handleInteraction());
        this.keys.enter.on('down', () => this.handleInteraction());
    }

    handleInteraction() {
        console.log('Interaction pressed');

        // Don't handle interactions if terminal is open
        if (this.terminalOverlay && this.terminalOverlay.overlay) {
            console.log('Terminal already open, ignoring interaction');
            return;
        }

        if (this.conversationManager.isActive()) {
            // In conversation - speed up current dialogue
            if (this.dialogueBox.isActive()) {
                this.dialogueBox.speedUp();
            }
        } else if (this.nearbyTerminal) {
            // Open terminal overlay
            this.openTerminal(this.nearbyTerminal);
        } else if (this.nearbyNPC) {
            // Start new conversation
            // Stop player animation when entering conversation
            this.player.anims.stop();
            this.conversationManager.startConversation(this.nearbyNPC);
        }
    }

    openTerminal(terminalData) {
        console.log('Opening terminal auth:', terminalData.name);

        // Import and show auth screen first
        import('../ui/TerminalAuth.js').then(module => {
            const TerminalAuth = module.default;

            if (!this.terminalAuth) {
                this.terminalAuth = new TerminalAuth(this);
            }

            // Show auth screen
            this.terminalAuth.show(
                terminalData,
                // On success - open terminal
                () => {
                    console.log('Auth successful, opening terminal');

                    // Create terminal overlay if it doesn't exist
                    if (!this.terminalOverlay) {
                        import('../ui/TerminalOverlay.js').then(termModule => {
                            const TerminalOverlay = termModule.default;
                            this.terminalOverlay = new TerminalOverlay(this);
                            this.terminalOverlay.open(terminalData);
                        });
                    } else {
                        this.terminalOverlay.open(terminalData);
                    }
                },
                // On cancel - just close
                () => {
                    console.log('Auth cancelled');
                }
            );

            // Hide interaction prompt
            if (this.interactionPrompt) {
                this.interactionPrompt.setVisible(false);
            }
        });
    }

    closeTerminal() {
        if (this.terminalOverlay) {
            this.terminalOverlay.close();
        }
    }

    update(time, delta) {
        if (!this.player) return;

        // Log once at start to confirm update is running
        if (!this._loggedUpdateStart) {
            console.log('✓ GameScene update() is running');
            console.log('  Transition zones:', this.transitionZones?.length || 0);
            this._loggedUpdateStart = true;
        }

        // Update UI icon positions (viewport-relative)
        const cam = this.cameras.main;

        // Update FPS counter position (using DOM now, just update text)
        if (this.fpsText) {
            this.fpsText.setText('FPS: ' + Math.round(this.game.loop.actualFps));
        }

        // Update dialogue box (handles keyboard scrolling)
        if (this.dialogueBox) {
            this.dialogueBox.update();
        }

        // Don't move if dialogue is active
        if (!this.dialogueBox.isActive()) {
            this.handlePlayerMovement();
        }

        // Update NPC AI
        this.updateNPCs();

        // Update spawned characters from scene
        if (this.sceneLoader) {
            this.sceneLoader.updateCharacters(time, delta);
        }

        // Update interaction bubble position
        if (this.interactionBubble) {
            this.interactionBubble.update();
        }

        // Check for nearby NPCs and terminals
        this.checkTerminalProximity();
        this.checkNPCProximity();

        // Check for transition zone overlaps
        this.checkTransitionZones();
    }

    checkTerminalProximity() {
        // Safety check
        if (!this.interactionPrompt || !this.interactionBubble) return;

        const interactionDistance = 60;
        this.nearbyTerminal = null;

        for (let terminal of this.terminals) {
            const distance = Phaser.Math.Distance.Between(
                this.player.x, this.player.y,
                terminal.x, terminal.y
            );

            if (distance < interactionDistance) {
                this.nearbyTerminal = terminal;

                // Show bubble above terminal (no bottom text prompt for terminals)
                this.interactionBubble.show(terminal, 'Use Terminal', '🖥️', 'SPACE');
                return;
            }
        }

        // Don't hide prompt here - let checkNPCProximity handle it
    }

    checkNPCProximity() {
        // Safety check
        if (!this.interactionBubble) return;

        // If already showing terminal prompt, don't override it
        if (this.nearbyTerminal) return;

        // Don't show interaction bubble during active conversations
        if (this.conversationManager && this.conversationManager.isActive()) {
            this.interactionBubble.hide();
            if (this.interactionPrompt) {
                this.interactionPrompt.setVisible(false);
            }
            return;
        }

        const interactionDistance = 80;
        this.nearbyNPC = null;

        for (let npc of this.npcs) {
            const distance = Phaser.Math.Distance.Between(
                this.player.x, this.player.y,
                npc.x, npc.y
            );

            if (distance < interactionDistance) {
                this.nearbyNPC = npc;

                // Show bubble above NPC
                this.interactionBubble.show(npc, 'Talk', '💬');

                // Also show text prompt at bottom
                if (this.interactionPrompt) {
                    this.interactionPrompt.setText(`[SPACE] Talk to ${npc.npcName || 'NPC'}`);
                    this.interactionPrompt.setVisible(true);
                }

                return;
            }
        }

        // No nearby NPC - hide bubble
        this.interactionBubble.hide();

        if (this.interactionPrompt) {
            this.interactionPrompt.setVisible(false);
        }
    }

    checkTransitionZones() {
        // Check if player is overlapping any transition zones
        if (!this.transitionZones || this.transitionZones.length === 0) {
            // Only log once at start
            if (!this._loggedNoZones) {
                console.log('🚪 No transition zones loaded');
                this._loggedNoZones = true;
            }
            return;
        }

        if (!this.player || !this.player.body) return;

        // Prevent rapid re-triggering
        if (this.isTransitioning) return;

        // Log player position every 2 seconds
        if (!this._lastPositionLog || Date.now() - this._lastPositionLog > 2000) {
            console.log(`🚶 Player at (${Math.round(this.player.x)}, ${Math.round(this.player.y)})`);
            console.log(`   Checking ${this.transitionZones.length} transition zones`);
            this._lastPositionLog = Date.now();
        }

        // Get player bounds
        const playerBounds = this.player.getBounds();

        for (let i = 0; i < this.transitionZones.length; i++) {
            const zone = this.transitionZones[i];
            if (!zone.body) continue;

            // Get zone bounds - zone is centered, so calculate actual rect
            const zoneBounds = new Phaser.Geom.Rectangle(
                zone.x - zone.body.width / 2,
                zone.y - zone.body.height / 2,
                zone.body.width,
                zone.body.height
            );

            // Check overlap using rectangle intersection
            const overlapping = Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, zoneBounds);

            // Log zone details periodically
            if (!this._lastZoneLog || Date.now() - this._lastZoneLog > 2000) {
                console.log(`   Zone ${i + 1}: (${Math.round(zoneBounds.x)}, ${Math.round(zoneBounds.y)}) ${Math.round(zoneBounds.width)}×${Math.round(zoneBounds.height)} → ${zone.transitionData.targetSceneId || 'not configured'}`);
            }

            if (overlapping) {
                // Trigger transition
                const targetSceneId = zone.transitionData.targetSceneId;
                const spawnPoint = zone.transitionData.spawnPoint;

                console.log(`\n🚪 ========== TRANSITION TRIGGERED ==========`);
                console.log(`   Player at: (${Math.round(this.player.x)}, ${Math.round(this.player.y)})`);
                console.log(`   Player bounds: (${Math.round(playerBounds.x)}, ${Math.round(playerBounds.y)}) ${Math.round(playerBounds.width)}×${Math.round(playerBounds.height)}`);
                console.log(`   Zone ${i + 1} bounds: (${Math.round(zoneBounds.x)}, ${Math.round(zoneBounds.y)}) ${Math.round(zoneBounds.width)}×${Math.round(zoneBounds.height)}`);
                console.log(`   Target Scene ID: ${targetSceneId}`);
                console.log(`   Spawn Point: (${spawnPoint.x}, ${spawnPoint.y})`);
                console.log(`==========================================\n`);

                this.triggerSceneTransition(targetSceneId, spawnPoint);
                return;
            }
        }

        this._lastZoneLog = Date.now();
    }

    triggerSceneTransition(targetSceneId, spawnPoint) {
        console.log('🔄 triggerSceneTransition called');
        console.log('   Target Scene ID:', targetSceneId);
        console.log('   Spawn Point:', spawnPoint);

        // Prevent multiple transitions
        this.isTransitioning = true;

        // Load target scene directly from scene library (no story required)
        // Import storage service dynamically
        import('../services/StorageService.js').then(async ({ storageService }) => {
            const scenes = await storageService.getScenes();
            console.log('📚 Scene library has', scenes.length, 'scenes');

            const targetScene = scenes.find(s => s.id === targetSceneId);

            if (!targetScene) {
                console.error(`❌ Target scene ${targetSceneId} not found in scene library`);
                console.log('   Available scene IDs:', scenes.map(s => s.id));
                this.isTransitioning = false;
                return;
            }

            console.log('✓ Found target scene:', targetScene.name);

            // Update current scene ID (store for reload)
            localStorage.setItem('hacker-academy-current-scene', targetSceneId);

            // Update story manager if it exists
            if (this.storyManager) {
                this.storyManager.currentSceneId = targetSceneId;
                console.log('✓ Updated story manager current scene to:', targetSceneId);
            }

            // Use the target scene's spawn point (from scene data), not the exit's default
            // The exit's spawnPoint is only used as a fallback
            const targetSpawnPoint = targetScene.data.spawnPoint || spawnPoint || { x: 320, y: 240 };
            console.log('✓ Target scene spawn point:', targetSpawnPoint);

            // Store the spawn point for the next scene (in localStorage to persist across restart)
            localStorage.setItem('hacker-academy-transition-spawn', JSON.stringify(targetSpawnPoint));
            console.log('✓ Stored spawn point for next scene:', targetSpawnPoint);

            // Show transition effect
            console.log('🎬 Starting camera fade out...');
            this.cameras.main.fadeOut(300, 0, 0, 0);

            this.time.delayedCall(300, () => {
                console.log('🔄 Restarting scene...');
                // Reload the scene
                this.scene.restart();
            });
        });
    }

    handlePlayerMovement() {
        // Safety check - player must exist with physics body
        if (!this.player || !this.player.body) return;

        // Don't process movement if in conversation
        if (this.conversationManager && this.conversationManager.isActive()) {
            this.player.setVelocity(0, 0);
            return;
        }

        // Safety check for controls
        if (!this.cursors || !this.keys) return;

        let velocityX = 0;
        let velocityY = 0;

        // Check input
        if (this.cursors.left.isDown || this.keys.a.isDown) {
            velocityX = -this.playerSpeed;
        } else if (this.cursors.right.isDown || this.keys.d.isDown) {
            velocityX = this.playerSpeed;
        }

        if (this.cursors.up.isDown || this.keys.w.isDown) {
            velocityY = -this.playerSpeed;
        } else if (this.cursors.down.isDown || this.keys.s.isDown) {
            velocityY = this.playerSpeed;
        }

        // 5x speed when holding shift (RUN)
        const isShiftDown = this.keys.shift?.isDown || false;
        const speedMultiplier = isShiftDown ? 5 : 1;

        // Log shift status occasionally
        if (!this._lastShiftLog || Date.now() - this._lastShiftLog > 1000) {
            if (isShiftDown) {
                console.log('🏃 SHIFT pressed - speed multiplier:', speedMultiplier);
            }
            this._lastShiftLog = Date.now();
        }

        // Normalize diagonal movement first
        if (velocityX !== 0 && velocityY !== 0) {
            velocityX *= 0.707;
            velocityY *= 0.707;
        }

        // Apply velocity with speed multiplier
        this.player.setVelocity(
            velocityX * speedMultiplier,
            velocityY * speedMultiplier
        );

        // Update player animation based on movement direction
        if (velocityX !== 0 || velocityY !== 0) {
            const angle = Phaser.Math.Angle.Between(0, 0, velocityX, velocityY);
            const degrees = Phaser.Math.RadToDeg(angle);
            this.playerAngle = degrees;

            // Get direction for animation
            const direction = this.getDirectionFromAngle(degrees);
            const animKey = `player-walk-${direction}`;

            // Play walking animation if not already playing
            if (this.player.anims.currentAnim?.key !== animKey) {
                // Verify animation exists and has frames before playing
                if (this.anims.exists(animKey)) {
                    const anim = this.anims.get(animKey);
                    if (anim && anim.frames && anim.frames.length > 0) {
                        this.player.play(animKey);
                    }
                }
            }
        } else {
            // Stop animation when idle
            this.player.anims.stop();
            // Show first frame of current direction
            const direction = this.getDirectionFromAngle(this.playerAngle);
            const idleTexture = `player-walk-${direction}-0`;

            // Verify texture exists and is not __MISSING before setting
            if (this.textures.exists(idleTexture) && this.textures.get(idleTexture).key !== '__MISSING') {
                this.player.setTexture(idleTexture);
            } else {
                // Don't spam console, just skip setting invalid texture
            }
        }
    }

    getDirectionFromAngle(angle) {
        // Normalize angle to 0-360
        angle = ((angle % 360) + 360) % 360;

        // Map angles to 4 cardinal directions only (characters have 4 directions: north/south/east/west)
        // Each direction covers a 90-degree arc centered on that direction
        if (angle >= 315 || angle < 45) {
            return 'east';   // Right
        } else if (angle >= 45 && angle < 135) {
            return 'south';  // Down
        } else if (angle >= 135 && angle < 225) {
            return 'west';   // Left
        } else {
            return 'north';  // Up
        }
    }

    updateNPCs() {
        this.npcs.forEach(npc => {
            // Simple wandering behavior for moving NPCs
            if (npc.body && (npc.body.velocity.x !== 0 || npc.body.velocity.y !== 0)) {
                const angle = Phaser.Math.Angle.Between(
                    0, 0,
                    npc.body.velocity.x,
                    npc.body.velocity.y
                );
                const degrees = Phaser.Math.RadToDeg(angle);
                const direction = this.getDirectionFromAngle(degrees);

                // Try to use animations for corporate workers
                if (npc.characterKey === 'npc-corporate') {
                    // Corporate worker has 4 animations: west, south, south-west, north-west
                    const availableDirections = ['west', 'south', 'south-west', 'north-west'];
                    if (availableDirections.includes(direction)) {
                        const animKey = `npc-corporate-walk-${direction}`;
                        if (npc.anims.currentAnim?.key !== animKey) {
                            npc.play(animKey);
                        }
                    } else {
                        // Fallback to static texture for directions without animation
                        const textureKey = this.assetManager.getDirectionTexture(npc.characterKey, degrees);
                        if (npc.texture.key !== textureKey && this.textures.exists(textureKey) && this.textures.get(textureKey).key !== '__MISSING') {
                            npc.setTexture(textureKey);
                        }
                    }
                } else {
                    // Other NPCs use static textures
                    const textureKey = this.assetManager.getDirectionTexture(npc.characterKey, degrees);
                    if (npc.texture.key !== textureKey && this.textures.exists(textureKey) && this.textures.get(textureKey).key !== '__MISSING') {
                        npc.setTexture(textureKey);
                    }
                }

                // Randomly change direction occasionally
                if (Phaser.Math.Between(0, 200) === 0) {
                    npc.body.setVelocity(
                        Phaser.Math.Between(-30, 30),
                        Phaser.Math.Between(-30, 30)
                    );
                }
            }

            // Update name label position if it exists
            if (npc.updateNameLabel) {
                npc.updateNameLabel();
            }
        });
    }

    createGameSystems() {
        // Create quest system
        this.questManager = new QuestManager(this);

        // Create dialogue system
        this.dialogueBox = new DialogueBox(this);
        this.textInput = new TextInput(this, 0, 0);
        this.conversationHistoryUI = new ConversationHistoryUI(this);
        this.conversationManager = new ConversationManager(
            this,
            this.dialogueBox,
            this.textInput,
            this.conversationHistoryUI,
            this.questManager
        );

        // Create UI panels
        this.hud = new HUD(this);
        this.questUI = new QuestUI(this, this.questManager);
        this.adminPanel = new AdminPanel(this, this.conversationManager, this.questManager);
        this.characterMenu = new CharacterMenu(this, this.questManager);
        this.interactionBubble = new InteractionBubble(this);
        this.trustIndicator = new TrustIndicator(this);
        this.trustIndicator.create();

        // Setup controls
        this.setupControls();

        // Create interaction prompt
        this.interactionPrompt = this.add.text(
            this.cameras.main.width / 2,
            this.cameras.main.height - 200,
            '',
            {
                font: 'bold 14px monospace',
                fill: '#00ffff',
                stroke: '#000000',
                strokeThickness: 3,
                align: 'center'
            }
        );
        this.interactionPrompt.setOrigin(0.5);
        this.interactionPrompt.setScrollFactor(0);
        this.interactionPrompt.setDepth(100);
        this.interactionPrompt.setVisible(false);
    }

    async loadCustomPlayerCharacter(playerCharConfig) {
        const characterId = playerCharConfig.characterId;

        // Fetch fresh metadata from server to get actual frame count and indices
        let frameCount = playerCharConfig.frameCount || 8;
        let frameIndices = null; // Will hold the actual sampled frame numbers per direction
        try {
            const metadataResponse = await fetch(`/assets/characters/${characterId}/game-ready.json?t=${Date.now()}`);
            if (metadataResponse.ok) {
                const metadata = await metadataResponse.json();
                if (metadata.frameCount) {
                    frameCount = metadata.frameCount;
                    console.log(`   ✓ Loaded fresh frame count from metadata: ${frameCount}`);
                }
                if (metadata.frameIndices) {
                    frameIndices = metadata.frameIndices;
                    console.log(`   ✓ Loaded frame indices from metadata:`, frameIndices);
                }
            }
        } catch (e) {
            console.log(`   Using config frame count: ${frameCount} (couldn't fetch metadata)`);
        }

        // Cap at reasonable max
        frameCount = Math.min(frameCount, 16);

        console.log(`🎭 Loading custom player character: ${characterId} (${frameCount} frames)`);
        console.log(`   Character config:`, playerCharConfig);

        // Load frames for all 4 directions
        const directions = ['down', 'up', 'left', 'right'];
        let loadedCount = 0;

        console.log(`   📂 Loading frames from disk:`);
        for (const dir of directions) {
            // Get actual frame numbers for this direction (sampled frames, not sequential)
            const dirIndices = frameIndices?.[dir] || null;
            const dirFrames = [];

            for (let i = 0; i < frameCount; i++) {
                // Use actual sampled frame number if available, otherwise fall back to sequential
                const frameNum = dirIndices ? dirIndices[i] : (i + 1);
                if (!frameNum) continue; // Skip if no frame at this index

                const frameKey = `player-walk-${this.mapDirection(dir)}-${i}`;
                const framePath = `/assets/characters/${characterId}/frames/${dir}/frame_${frameNum.toString().padStart(4, '0')}_transparent.png`;

                // Always remove existing texture to force reload of potentially updated frames
                if (this.textures.exists(frameKey)) {
                    this.textures.remove(frameKey);
                }

                // Add cache-busting to force reload from disk
                const cacheBustedPath = `${framePath}?t=${Date.now()}`;
                this.load.image(frameKey, cacheBustedPath);
                dirFrames.push(`frame_${frameNum.toString().padStart(4, '0')}`);
                loadedCount++;
            }
            console.log(`      ${dir}: ${dirFrames.join(', ')}`);
        }

        console.log(`   Queued ${loadedCount} textures for loading`);
        console.log(`   Loader state: isLoading=${this.load.isLoading()}, totalToLoad=${this.load.totalToLoad}`);

        // Track load errors
        const loadErrors = [];
        const errorHandler = (file) => {
            loadErrors.push({ key: file.key, src: file.src });
            console.error(`   ❌ Load error: ${file.key} from ${file.src}`);
        };
        this.load.on('loaderror', errorHandler);

        // ALWAYS wait for loader to complete, even if assets are already queued
        if (loadedCount > 0 || this.load.totalToLoad > 0) {
            // Wait for any pending loads to complete first
            if (this.load.isLoading()) {
                console.log(`   Waiting for existing load to complete...`);
                await new Promise(resolve => {
                    this.load.once('complete', resolve);
                });
                console.log(`   Existing load completed. totalToLoad now: ${this.load.totalToLoad}`);
            }

            // Now start our load if we have assets to load
            if (this.load.totalToLoad > 0) {
                console.log(`   Starting loader for ${this.load.totalToLoad} assets...`);
                await new Promise(resolve => {
                    this.load.once('complete', resolve);
                    this.load.start();
                });
                console.log(`   ✓ Loader completed. Errors: ${loadErrors.length}`);
            } else {
                console.warn(`   ⚠️ No assets to load (totalToLoad is 0)`);
            }
        } else {
            console.warn(`   ⚠️ Nothing queued for loading (loadedCount=${loadedCount}, totalToLoad=${this.load.totalToLoad})`);
        }

        // Clean up error handler
        this.load.off('loaderror', errorHandler);

        // Verify all textures loaded successfully before creating animations
        console.log(`   Verifying textures...`);
        let missingTextures = 0;
        let actualTextureCount = 0;
        for (const dir of directions) {
            for (let i = 0; i < frameCount; i++) {
                const frameKey = `player-walk-${this.mapDirection(dir)}-${i}`;
                if (!this.textures.exists(frameKey)) {
                    console.error(`   ❌ Missing texture: ${frameKey}`);
                    missingTextures++;
                } else {
                    // Check if it's the missing texture placeholder
                    const texture = this.textures.get(frameKey);
                    if (texture.key === '__MISSING') {
                        console.error(`   ❌ Texture failed to load: ${frameKey}`);
                        missingTextures++;
                    } else {
                        actualTextureCount++;
                    }
                }
            }
        }

        if (missingTextures > 0) {
            console.warn(`   ⚠️  ${missingTextures}/${frameCount * 4} textures failed to load`);
            console.warn(`   ⚠️  Using ${actualTextureCount} valid textures instead`);
            // Adjust frameCount to only use frames that actually loaded
            frameCount = Math.floor(actualTextureCount / 4);
            console.log(`   ✓ Adjusted frame count to ${frameCount} frames per direction`);
        } else {
            console.log(`   ✓ All ${frameCount * 4} textures verified`);
        }

        // Create animations for each direction
        const directionMap = {
            'down': 'south',
            'up': 'north',
            'left': 'west',
            'right': 'east'
        };

        for (const [dir, gamedir] of Object.entries(directionMap)) {
            const animKey = `player-walk-${gamedir}`;

            if (!this.anims.exists(animKey)) {
                // Only include frames that have valid textures
                const frames = [];
                for (let i = 0; i < frameCount; i++) {
                    const frameKey = `player-walk-${gamedir}-${i}`;
                    if (this.textures.exists(frameKey) && this.textures.get(frameKey).key !== '__MISSING') {
                        frames.push({ key: frameKey });
                    }
                }

                // Only create animation if we have at least one valid frame
                if (frames.length > 0) {
                    this.anims.create({
                        key: animKey,
                        frames: frames,
                        frameRate: 8,
                        repeat: -1
                    });
                    console.log(`  ✓ Created player animation: ${animKey} (${frames.length} frames)`);
                } else {
                    console.warn(`  ⚠️ No valid frames for animation: ${animKey}`);
                }
            }
        }

        console.log('✓ Custom player character loaded');
    }

    mapDirection(dir) {
        const map = {
            'down': 'south',
            'up': 'north',
            'left': 'west',
            'right': 'east'
        };
        return map[dir] || dir;
    }
}
