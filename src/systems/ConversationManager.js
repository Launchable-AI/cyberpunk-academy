import DialogueData from '../data/DialogueData.js';
import OpenRouterService from '../services/OpenRouterService.js';
import ConversationHistory from './ConversationHistory.js';
import { MysteryData } from '../data/MysteryQuest.js';
import PersonalityProfiles from '../data/PersonalityProfiles.js';
import { trustManager } from './TrustManager.js';
import { missionContextInjector } from './MissionContextInjector.js';

// Export for global access
export { missionContextInjector };

/**
 * ConversationManager - Handles turn-based conversations
 * Integrated with quest system and LLM
 */
export default class ConversationManager {
    constructor(scene, dialogueBox, textInput, conversationHistoryUI, questManager) {
        this.scene = scene;
        this.dialogueBox = dialogueBox;
        this.textInput = textInput;
        this.conversationHistoryUI = conversationHistoryUI;
        this.questManager = questManager;

        this.currentNPC = null;
        this.currentCharacterData = null;
        this.conversationActive = false;
        this.turnCount = 0;
        this.aiMode = true; // Default to AI mode ON
        this.isProcessingAI = false; // Flag to prevent clearing currentNPC during async AI calls

        // Conversation persistence
        this.conversationHistory = new ConversationHistory();

        // Initialize OpenRouter
        this.openRouter = null;
        this.initializeOpenRouter();
    }

    initializeOpenRouter() {
        // OpenRouter now uses secure Netlify function - no client-side API key needed!
        this.openRouter = new OpenRouterService();
        console.log('✓ OpenRouter initialized (via Netlify function)');
    }

    setAIMode(enabled) {
        this.aiMode = enabled && this.openRouter !== null;
        console.log('Conversation AI mode:', this.aiMode);
    }

    /**
     * Start a conversation with an NPC
     */
    startConversation(npc) {
        this.currentNPC = npc;
        this.currentCharacterData = DialogueData[npc.npcType];

        // Handle spawned characters without full dialogue data
        if (!this.currentCharacterData && npc.characterData) {
            // This is a spawned character from scene generator
            this.handleSpawnedCharacterDialogue(npc);
            return;
        }

        // Check if NPC is locked out
        const isLocked = this.questManager.getCharacterFlag(npc.npcType, 'locked');
        if (isLocked) {
            // Show simple rejection message - NOT streaming, NOT entering conversation mode
            const characterName = this.currentCharacterData.name;

            // Create a one-time dialogue that auto-closes
            this.dialogueBox.show(
                `${characterName} refuses to talk to you.`,
                characterName,
                this.currentCharacterData.portrait,
                null // No callback
            );

            // Auto-close after 2 seconds
            this.scene.time.delayedCall(2000, () => {
                this.dialogueBox.hide();
            });

            console.log('🚫 NPC is locked out - showing rejection');
            return;
        }

        // Check if trust is at 0 (hostile lockout)
        const npcId = npc.npcId || npc.characterId || npc.npcType;
        const currentTrust = trustManager.getTrust(npcId, this.currentCharacterData.initialRelationship || 30);
        if (currentTrust <= 0) {
            // Lock out at 0 trust
            const characterName = this.currentCharacterData.name;

            this.dialogueBox.show(
                `${characterName} glares at you with complete distrust and turns away.`,
                characterName,
                this.currentCharacterData.portrait,
                null
            );

            // Auto-close after 2 seconds
            this.scene.time.delayedCall(2000, () => {
                this.dialogueBox.hide();
            });

            // Set locked flag
            this.questManager.setCharacterFlag(npc.npcType, 'locked', true);
            this.questManager.setCharacterFlag(npc.npcType, 'lockReason', 'Trust level reached 0');

            console.log('🚫 NPC locked out due to 0 trust');
            return;
        }

        this.conversationActive = true;
        this.turnCount = 0;

        // Stop player movement immediately
        if (this.scene.player) {
            this.scene.player.setVelocity(0, 0);
        }

        // Stop NPC movement too
        if (npc && npc.body) {
            npc.body.setVelocity(0, 0);
        }

        if (!this.currentCharacterData) {
            console.error('No dialogue data for:', npc.npcType);
            return;
        }

        // Load conversation history into OpenRouter
        this.loadConversationHistory(npc.npcType);

        // Show trust indicator
        if (this.scene.trustIndicator) {
            const trustLevel = this.questManager.getCharacterFlag(npc.npcType, 'trustLevel') || 0;
            this.scene.trustIndicator.show(this.currentCharacterData.name, trustLevel);
        }

        // Player speaks first (traditional RPG style)
        // Go directly to player turn
        this.playerTurn();
    }

    /**
     * Load conversation history from persistent storage into OpenRouter
     */
    loadConversationHistory(npcKey) {
        if (!this.openRouter) return;

        // Clear current history first
        this.openRouter.clearHistory();

        // Get persistent history
        const history = this.conversationHistory.getHistory(npcKey);

        if (history && history.length > 0) {
            console.log(`📚 Loading ${history.length} conversation turns with ${npcKey}`);

            // Convert to OpenRouter format and add to history
            history.forEach(turn => {
                if (!turn.isCompacted) {
                    this.openRouter.addToHistory('user', turn.player);
                    this.openRouter.addToHistory('assistant', turn.npc);
                }
            });

            console.log(`✓ Loaded conversation history into OpenRouter`);
        } else {
            console.log(`📭 No previous conversation history with ${npcKey}`);
        }
    }

    /**
     * Show NPC dialogue
     */
    showNPCDialogue(text, name, portrait, onComplete) {
        this.dialogueBox.show(text, name, portrait, () => {
            // When dialogue closes, check if we should continue or end
            if (onComplete) {
                onComplete();
            } else {
                // No callback means conversation is ending
                this.endConversation();
            }
        });
    }

    /**
     * Player's turn to type
     */
    playerTurn() {
        console.log('\n========== PLAYER TURN ==========');
        console.log('Turn count:', this.turnCount);
        console.log('Current NPC:', this.currentNPC?.npcName);
        console.log('Conversation active:', this.conversationActive);

        // Update trust display
        const npcId = this.currentNPC.npcId || this.currentNPC.characterId;
        const currentTrust = trustManager.getTrust(npcId, this.currentCharacterData.initialRelationship || 30);
        if (this.dialogueBox && this.dialogueBox.updateTrust) {
            this.dialogueBox.updateTrust(currentTrust, 0);
        }

        // Position input box below dialogue, centered on player
        const player = this.scene.player;

        // Calculate responsive width (same as dialogue)
        const cam = this.scene.cameras.main;
        const viewportWidth = cam.worldView.width;
        const maxWidth = 600;
        const minWidth = 400;
        const dialogueWidth = Math.max(minWidth, Math.min(viewportWidth * 0.7, maxWidth));
        const inputWidth = dialogueWidth - 160; // Minus portrait space
        const totalWidth = inputWidth + 70; // Include portrait (70px)

        // Center the entire input (portrait + box) on player
        const inputX = player.x - totalWidth / 2;
        const inputY = player.y + 20; // Below dialogue

        // Show input box
        this.textInput.show(
            inputX,
            inputY,
            (userInput) => this.handlePlayerInput(userInput),
            () => this.endConversation() // Handle ESC/cancel
        );

        // Hide dialogue box while player types
        this.dialogueBox.hide();
    }

    /**
     * Handle player's typed input
     */
    async handlePlayerInput(userInput) {
        console.log('\n========== HANDLING PLAYER INPUT ==========');
        console.log('Player said:', userInput);
        console.log('Turn count before:', this.turnCount);

        // Guard: ensure we have an active conversation
        if (!this.currentNPC) {
            console.error('handlePlayerInput called but no currentNPC set!');
            this.endConversation();
            return;
        }

        // Check victory condition
        if (this.checkVictoryCondition(userInput)) {
            console.log('Victory condition met!');
            return; // Victory handler takes over
        }

        this.textInput.hide();
        this.turnCount++;
        console.log('Turn count after:', this.turnCount);

        // Generate NPC response
        const npcData = this.currentCharacterData;
        console.log('Generating response for NPC:', npcData.name);
        let response;
        let isStreaming = false;

        if (this.aiMode && this.openRouter) {
            // Show "thinking" indicator
            this.scene.hud.setStatus('AI thinking...', '#ffff00');

            // Show dialogue box with loading indicator
            this.showNPCDialogue('', npcData.name, npcData.portrait, null);
            this.dialogueBox.showLoading(); // Show animated "thinking..."

            // Show current trust level in dialogue box
            const npcId = this.currentNPC.npcId || this.currentNPC.characterId || this.currentNPC.npcType;
            const currentTrust = trustManager.getTrust(npcId, this.currentCharacterData.initialRelationship || 30);
            if (this.dialogueBox && this.dialogueBox.updateTrust) {
                this.dialogueBox.updateTrust(currentTrust, 0);
            }

            isStreaming = true;

            // Setup streaming callback to update dialogue in real-time
            const startTime = Date.now();
            let firstTokenTime = null;
            let chunkCount = 0;

            this.openRouter.setChunkCallback((chunk, fullMessage) => {
                // Guard: stop streaming if conversation was closed
                if (!this.conversationActive) {
                    console.log('⚠️ Conversation closed, ignoring stream chunk');
                    this.openRouter.setChunkCallback(null);
                    return;
                }

                if (!firstTokenTime) {
                    firstTokenTime = Date.now();
                    const latency = firstTokenTime - startTime;
                    console.log(`⚡ First token! Latency: ${latency}ms`);
                }
                chunkCount++;
                console.log(`  📨 Chunk ${chunkCount}: "${chunk}" (total: ${fullMessage.length} chars)`);
                // Update dialogue box in real-time
                // If chunk is empty, this is a final cleanup update
                this.dialogueBox.appendText(chunk, chunk === '' ? fullMessage : null);
            });

            // Get AI response (streams in real-time via callback)
            console.log('  🤖 Calling generateAIResponse...');
            console.log('  currentNPC before generateAIResponse:', this.currentNPC?.npcId || this.currentNPC?.characterId || 'null');
            this.isProcessingAI = true; // Prevent endConversation from clearing currentNPC
            try {
                response = await this.generateAIResponse(userInput);
            } finally {
                this.isProcessingAI = false;
            }
            console.log('✓ Streaming complete');
            console.log('  currentNPC after generateAIResponse:', this.currentNPC?.npcId || this.currentNPC?.characterId || 'null');
            console.log('  Response length:', response.length);
            console.log('  Chunks received:', chunkCount);
            console.log('  Turn count:', this.turnCount);
            console.log('  Response text:', response.substring(0, 100) + (response.length > 100 ? '...' : ''));
            this.scene.hud.setStatus('AI mode ON', '#00ff00');

            // Clear callback
            this.openRouter.setChunkCallback(null);

            // Save conversation turn (use npcId for persistence)
            if (this.currentNPC) {
                const npcKey = this.currentNPC.npcId || this.currentNPC.npcType || this.currentNPC.characterId || 'unknown';
                this.conversationHistory.addTurn(npcKey, userInput, response);
                this.conversationHistory.autoCompact(npcKey);
            } else {
                console.warn('No currentNPC set, skipping conversation history save');
            }

            // Don't hide/re-show - streaming already displayed it
            // Note: finishTypewriter() will clear isStreaming, allowing user to proceed
            this.dialogueBox.finishTypewriter();

            console.log('  Setting up onComplete callback to continue conversation');
            // Set up continue callback
            this.dialogueBox.onComplete = () => {
                console.log('  📝 Dialogue onComplete triggered');
                if (this.turnCount < 10) {
                    console.log('  ➡️  Continuing to player turn');
                    this.playerTurn();
                } else {
                    console.log('  🛑 Max turns reached, ending conversation');
                    this.endConversation();
                }
            };

            return;
        } else {
            // Use hardcoded
            response = this.generateNPCResponse(userInput);

            // Save turn (use npcId for persistence)
            const npcKey = this.currentNPC.npcId || this.currentNPC.npcType || this.currentNPC.characterId;
            this.conversationHistory.addTurn(npcKey, userInput, response);
            this.conversationHistory.autoCompact(npcKey);
        }

        // Show NPC response (for non-streaming)
        this.showNPCDialogue(response, npcData.name, npcData.portrait, () => {
            if (this.turnCount < 10) {
                this.playerTurn();
            } else {
                this.endConversation();
            }
        });

        // Show current trust level in dialogue box
        const npcId = this.currentNPC.npcId || this.currentNPC.characterId || this.currentNPC.npcType;
        const currentTrust = trustManager.getTrust(npcId, this.currentCharacterData.initialRelationship || 30);
        if (this.dialogueBox && this.dialogueBox.updateTrust) {
            this.dialogueBox.updateTrust(currentTrust, 0);
        }
    }

    /**
     * Generate AI response using OpenRouter with quest context
     */
    async generateAIResponse(userInput) {
        try {
            const characterData = this.currentCharacterData;
            const history = this.openRouter.getHistory();

            console.log('📚 Conversation history being sent:');
            console.log('   History length:', history.length);
            console.log('   History:', JSON.stringify(history.map(m => ({
                role: m.role,
                contentLength: m.content?.length || 0,
                contentPreview: m.content?.substring(0, 50) + '...'
            })), null, 2));

            // Build quest context for LLM
            const questContext = {
                trustLevel: this.questManager.getCharacterFlag(this.currentNPC.npcType, 'trustLevel') || 0,
                discoveredCodewords: this.questManager.getDiscoveredCodewords(),
                hasAllCodewords: this.questManager.hasAllCodewords()
            };

            // Check if test mode is enabled
            const testMode = this.scene.adminPanel?.isLongResponseMode() || false;

            console.log('🎯 Calling getNPCResponse with:');
            console.log('   User input:', userInput);
            console.log('   History messages:', history.length);
            console.log('   Test mode:', testMode);

            // Get npcId for mission context injection and trust
            const npcId = this.currentNPC.npcId || this.currentNPC.characterId;

            const response = await this.openRouter.getNPCResponse(
                characterData,
                userInput,
                history,
                questContext,
                testMode,
                npcId // Pass npcId for mission context
            );

            // Get current trust level
            const currentTrust = trustManager.getTrust(npcId, this.currentCharacterData.initialRelationship || 30);

            // Evaluate trust change in background (fire-and-forget, don't block conversation)
            console.log('🤝 Evaluating trust change (background)...');
            this.openRouter.evaluateTrustChange(
                characterData,
                userInput,
                response,
                currentTrust
            ).then(trustDelta => {
                if (trustDelta !== 0) {
                    this.applyTrustChange(trustDelta);
                }
            }).catch(err => {
                console.warn('Trust evaluation failed:', err);
            });

            const cleanResponse = response;

            // Check if NPC locked player out
            if (cleanResponse.toUpperCase().includes('LOCKED') ||
                cleanResponse.toLowerCase().includes("i'm done") ||
                cleanResponse.toLowerCase().includes("get away from me")) {

                this.questManager.setCharacterFlag(this.currentNPC.npcType, 'locked', true);
                this.questManager.setCharacterFlag(this.currentNPC.npcType, 'lockReason', cleanResponse);
                console.log('🚫 NPC locked player out!');
                this.scene.hud.setStatus('NPC LOCKED OUT', '#ff0000');

                // End conversation after showing this message
                return cleanResponse;
            }

            // Check if response contains a codeword reveal
            this.checkForCodewordReveal(cleanResponse, characterData.codeword);

            // Check if player said the secret phrase (for Dr. Echo)
            if (characterData.id === 'echo-netrunner') {
                if (this.questManager.checkSecretPhrase(userInput)) {
                    this.questManager.completeQuest();
                    this.scene.showVictory();
                }
            }

            // Add to OpenRouter's internal history (with clean response)
            this.openRouter.addToHistory('user', userInput);
            this.openRouter.addToHistory('assistant', cleanResponse);

            return cleanResponse;

        } catch (error) {
            console.error('AI response error:', error);
            return "Connection unstable... *static*... [AI OFFLINE]";
        }
    }

    /**
     * Parse trust change signal from AI response
     * Returns { cleanResponse, trustDelta }
     */
    parseTrustChange(response) {
        const trustRegex = /\[TRUST:([-+]?\d+)\]/i;
        const match = response.match(trustRegex);

        if (match) {
            const trustDelta = parseInt(match[1]);
            const cleanResponse = response.replace(trustRegex, '').trim();
            console.log(`📊 Trust delta: ${trustDelta > 0 ? '+' : ''}${trustDelta}`);
            return { cleanResponse, trustDelta };
        }

        return { cleanResponse: response, trustDelta: 0 };
    }

    /**
     * Apply trust change to current NPC
     */
    applyTrustChange(delta) {
        const npcId = this.currentNPC.npcId || this.currentNPC.characterId;
        const initialTrust = this.currentCharacterData.initialRelationship || 30;

        // Update trust using TrustManager
        const result = trustManager.adjustTrust(npcId, delta, initialTrust);

        console.log(`💖 Trust updated: ${result.oldTrust} → ${result.newTrust} (${result.delta >= 0 ? '+' : ''}${result.delta})`);

        // Update dialogue box trust display
        if (this.dialogueBox && this.dialogueBox.updateTrust) {
            this.dialogueBox.updateTrust(result.newTrust, result.delta);
        }

        // Also update old quest system for compatibility
        if (this.questManager && this.currentNPC.npcType) {
            this.questManager.setCharacterFlag(this.currentNPC.npcType, 'trustLevel', Math.floor(result.newTrust / 33)); // Convert to 0-3 scale
        }

        // Show notification
        const deltaText = result.delta > 0 ? `+${result.delta}` : result.delta;
        const color = result.delta > 0 ? '#00ff00' : result.delta < 0 ? '#ff0000' : '#ffff00';
        if (this.scene.hud) {
            this.scene.hud.setStatus(`Trust ${deltaText}`, color);
        }
    }

    /**
     * Check if NPC revealed their codeword
     */
    checkForCodewordReveal(response, codeword) {
        if (codeword && response.toUpperCase().includes(codeword)) {
            const discovered = this.questManager.discoverCodeword(codeword, this.currentNPC.npcType);
            if (discovered) {
                console.log(`🔑 Discovered codeword: ${codeword}`);
                // Update quest UI
                if (this.scene.questUI) {
                    this.scene.questUI.updateProgress();
                }
            }
        }
    }

    /**
     * Generate NPC response based on player input
     * Uses keyword matching for now, will be replaced with LLM
     */
    generateNPCResponse(userInput) {
        const input = userInput.toLowerCase();
        const npcData = DialogueData[this.currentNPC.npcType];

        if (!npcData || !npcData.responses) {
            return "...";
        }

        // Check for keyword matches
        for (let [keyword, response] of Object.entries(npcData.responses)) {
            if (keyword !== 'default' && input.includes(keyword)) {
                return response;
            }
        }

        // Default response
        return npcData.responses.default || "I don't understand what you're saying.";
    }

    /**
     * End the conversation (preserves history)
     */
    endConversation() {
        console.log('ConversationManager: Ending conversation (history preserved)');

        // Guard: Don't end conversation during AI processing
        if (this.isProcessingAI) {
            console.warn('⚠️ endConversation called during AI processing - ignoring');
            return;
        }

        console.log('  Called from:', new Error().stack);
        this.conversationActive = false;

        // Log conversation summary
        if (this.currentNPC) {
            const history = this.conversationHistory.getHistory(this.currentNPC.npcType);
            console.log(`💬 Conversation with ${this.currentNPC.npcName}: ${history.length} turns`);
        }

        // Hide trust indicator
        if (this.scene.trustIndicator) {
            this.scene.trustIndicator.hide();
        }

        this.currentNPC = null;
        this.turnCount = 0;
        this.dialogueBox.hide(true); // Skip callback - we're ending, not continuing
        this.textInput.hide();

        if (this.openRouter) {
            // Clear streaming callback to prevent orphaned streams
            this.openRouter.setChunkCallback(null);
            this.openRouter.clearHistory();
        }
    }

    /**
     * View conversation history with an NPC
     */
    viewHistory(npcType) {
        const formatted = this.conversationHistory.getFormattedHistory(npcType);
        console.log('Conversation History:\n', formatted);
        return formatted;
    }

    /**
     * Handle AI dialogue for spawned characters
     */
    handleSpawnedCharacterDialogue(npc) {
        // Stop movement
        if (this.scene.player) {
            this.scene.player.setVelocity(0, 0);
        }
        if (npc && npc.body) {
            npc.body.setVelocity(0, 0);
        }

        this.currentNPC = npc;
        this.conversationActive = true;
        this.turnCount = 0;

        const characterName = npc.npcName || 'Stranger';

        // Check if NPC has systemPrompt configured directly (from scene generator)
        if (npc.systemPrompt) {
            this.currentCharacterData = {
                name: characterName,
                portrait: null, // Will be set below
                role: npc.role || 'NPC',
                systemPrompt: npc.systemPrompt,
                initialRelationship: npc.initialRelationship || 30,
                personality: npc.role || 'Helpful NPC',
                knowledge: [],
                secrets: [],
                greetings: [
                    `Hello. I'm ${characterName}.`,
                    `Hey there.`,
                    `Greetings.`
                ],
                traits: []
            };
        } else if (npc.storyNPCData && npc.storyNPCData.personality) {
            // Use story NPC personality (from auto-generation or manual)
            const personality = npc.storyNPCData.personality;
            this.currentCharacterData = {
                name: characterName,
                portrait: null, // Will be set below
                personality: personality.description || personality.type,
                systemPrompt: personality.systemPrompt,
                knowledge: personality.knowledge || [],
                secrets: personality.secrets || [],
                greetings: [
                    `Hey there. I'm ${characterName}.`,
                    `Hello. What can I help you with?`,
                    `Greetings. Nice to meet you.`
                ],
                traits: []
            };
        } else if (npc.characterData && npc.characterData.personality) {
            // Use saved personality profile
            this.currentCharacterData = {
                name: characterName,
                portrait: null, // Will be set below
                ...npc.characterData.personality
            };
        } else {
            // Use default wanderer personality from profiles
            this.currentCharacterData = {
                name: characterName,
                portrait: null, // Will be set below
                ...PersonalityProfiles.wanderer
            };

            // Personalize the system prompt with character name
            this.currentCharacterData.systemPrompt = this.currentCharacterData.systemPrompt.replace(
                'You are a friendly resident',
                `You are ${characterName}, a friendly resident`
            );
        }

        // Get portrait - prioritize actual portrait image over sprite
        let portraitKey = null;

        // First, try to load the character's portrait image
        if (npc.characterData && npc.characterData.portrait) {
            let portraitPath = npc.characterData.portrait;

            const portraitTextureKey = `portrait-${npc.characterId}`;

            if (!this.scene.textures.exists(portraitTextureKey)) {
                // Load the portrait
                console.log(`📸 Loading NPC portrait from: ${portraitPath}`);
                this.scene.load.image(portraitTextureKey, portraitPath);
                this.scene.load.once('complete', () => {
                    console.log(`✓ NPC portrait loaded: ${portraitTextureKey}`);
                    this.currentCharacterData.portrait = portraitTextureKey;
                    this.startSpawnedCharacterConversation();
                });
                this.scene.load.start();
                return;
            } else {
                portraitKey = portraitTextureKey;
                console.log(`Using cached NPC portrait: ${portraitKey}`);
            }
        }
        // Fallback to character sprite if no portrait
        else if (npc.texture && npc.texture.key && npc.texture.key !== '__MISSING') {
            portraitKey = npc.texture.key;
            console.log(`⚠️ No portrait found, using NPC sprite: ${portraitKey}`);
        }
        // Final fallback to first frame of NPC sprite
        else {
            portraitKey = npc.texture?.key || 'player-walk-south-0';
            console.log(`⚠️ Using fallback portrait: ${portraitKey}`);
        }

        this.currentCharacterData.portrait = portraitKey;
        this.startSpawnedCharacterConversation();
    }

    /**
     * Start AI conversation with spawned character
     */
    startSpawnedCharacterConversation() {
        // Load conversation history
        const npcKey = this.currentNPC.npcId || this.currentNPC.characterId;
        this.loadConversationHistory(npcKey);

        // Show trust indicator
        const currentTrust = trustManager.getTrust(npcKey, this.currentCharacterData.initialRelationship || 30);
        if (this.scene.trustIndicator) {
            this.scene.trustIndicator.show(this.currentCharacterData.name, Math.floor(currentTrust / 33));
        }

        // Player speaks first (traditional RPG style)
        // Go directly to player turn
        this.playerTurn();
    }

    /**
     * Check victory condition
     */
    checkVictoryCondition(userInput) {
        // Get story from scene
        const story = this.scene.storyManager?.currentStory;
        if (!story || !story.victoryCondition?.enabled) {
            return false;
        }

        const vc = story.victoryCondition;
        const phrase = vc.requiredPhrase;

        if (!phrase) return false;

        // Check if input matches victory phrase
        let matches = false;
        const inputLower = vc.caseSensitive ? userInput : userInput.toLowerCase();
        const phraseLower = vc.caseSensitive ? phrase : phrase.toLowerCase();

        switch (vc.matchType) {
            case 'exact':
                matches = inputLower === phraseLower;
                break;
            case 'contains':
                matches = inputLower.includes(phraseLower);
                break;
            case 'keywords':
                const keywords = phraseLower.split(/\s+/);
                matches = keywords.some(keyword => inputLower.includes(keyword));
                break;
        }

        if (matches) {
            this.triggerVictory(vc);
            return true;
        }

        return false;
    }

    /**
     * Trigger victory state
     */
    triggerVictory(victoryCondition) {
        console.log('🎉 VICTORY CONDITION MET!');

        // End conversation
        this.textInput.hide();
        this.conversationActive = false;

        // Show victory message
        const message = victoryCondition.victoryMessage || 'You solved the mystery!';

        this.dialogueBox.show(
            message,
            this.currentCharacterData?.name || 'Unknown',
            this.currentCharacterData?.portrait || 'player-walk-south-0',
            () => {
                // After victory message, show victory screen
                this.showVictoryScreen();
            }
        );
    }

    /**
     * Show victory screen
     */
    showVictoryScreen() {
        console.log('Showing victory screen');

        // Create victory overlay
        const victoryOverlay = this.scene.add.rectangle(
            this.scene.cameras.main.width / 2,
            this.scene.cameras.main.height / 2,
            this.scene.cameras.main.width,
            this.scene.cameras.main.height,
            0x000000,
            0.9
        );
        victoryOverlay.setScrollFactor(0);
        victoryOverlay.setDepth(10000);

        // Victory text
        const victoryText = this.scene.add.text(
            this.scene.cameras.main.width / 2,
            this.scene.cameras.main.height / 2,
            '🎉 MYSTERY SOLVED! 🎉\n\nYou discovered the truth!',
            {
                font: 'bold 32px monospace',
                fill: '#00ff00',
                stroke: '#000000',
                strokeThickness: 6,
                align: 'center'
            }
        );
        victoryText.setOrigin(0.5);
        victoryText.setScrollFactor(0);
        victoryText.setDepth(10001);

        // Pulsing animation
        this.scene.tweens.add({
            targets: victoryText,
            scale: 1.1,
            duration: 1000,
            yoyo: true,
            repeat: -1
        });

        // Return to menu button
        const menuButton = this.scene.add.text(
            this.scene.cameras.main.width / 2,
            this.scene.cameras.main.height / 2 + 100,
            '[SPACE] Return to Stories',
            {
                font: 'bold 16px monospace',
                fill: '#00ffff',
                stroke: '#000000',
                strokeThickness: 3
            }
        );
        menuButton.setOrigin(0.5);
        menuButton.setScrollFactor(0);
        menuButton.setDepth(10001);

        // Handle return
        const returnHandler = () => {
            window.location.href = '/stories.html';
        };

        this.scene.input.keyboard.once('keydown-SPACE', returnHandler);
        this.scene.input.once('pointerdown', returnHandler);
    }

    /**
     * Check if conversation is active
     */
    isActive() {
        return this.conversationActive;
    }
}
