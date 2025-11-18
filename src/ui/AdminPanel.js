/**
 * AdminPanel - Developer/debug panel showing conversation details
 */
export default class AdminPanel {
    constructor(scene, conversationManager, questManager) {
        this.scene = scene;
        this.conversationManager = conversationManager;
        this.questManager = questManager;

        this.isVisible = false;
        this.selectedNPC = null;

        this.create();
    }

    create() {
        // Responsive sizing
        this.maxWidth = 600;
        this.maxHeight = 500;
        this.scrollOffset = 0;

        // Will be positioned dynamically in show()
        const x = 0;
        const y = 0;

        // Background panel (size updated in show())
        this.panel = this.scene.add.rectangle(x, y, this.maxWidth, this.maxHeight, 0x000000, 0.95);
        this.panel.setStrokeStyle(3, 0xff00ff);
        this.panel.setOrigin(0, 0);
        this.panel.setScrollFactor(1);
        this.panel.setDepth(3000);
        this.panel.setVisible(false);

        // Make panel interactive for mouse wheel scrolling
        this.panel.setInteractive();
        this.panel.on('wheel', (pointer, deltaX, deltaY) => {
            this.scrollContent(deltaY > 0 ? 40 : -40);
        });

        // Title
        this.title = this.scene.add.text(x + 10, y + 10, '[ ADMIN PANEL ]', {
            font: 'bold 14px monospace',
            fill: '#ff00ff'
        });
        this.title.setScrollFactor(1);
        this.title.setDepth(3001);
        this.title.setVisible(false);

        // Close button (position will be set in show())
        this.closeBtn = this.scene.add.text(0, 0, '[X] Close', {
            font: 'bold 12px monospace',
            fill: '#ff0000'
        });
        this.closeBtn.setScrollFactor(1);
        this.closeBtn.setDepth(3001);
        this.closeBtn.setVisible(false);
        this.closeBtn.setInteractive({ useHandCursor: true });
        this.closeBtn.on('pointerdown', () => this.hide());

        // AI Mode toggle (integrated into admin panel)
        this.aiToggleBtn = this.scene.add.rectangle(0, 0, 190, 30, 0x003300);
        this.aiToggleBtn.setStrokeStyle(2, 0x00ff00);
        this.aiToggleBtn.setOrigin(0, 0);
        this.aiToggleBtn.setScrollFactor(1);
        this.aiToggleBtn.setDepth(3001);
        this.aiToggleBtn.setVisible(false);
        this.aiToggleBtn.setInteractive({ useHandCursor: true });
        this.aiToggleBtn.on('pointerdown', () => {
            if (this.scene.hud) {
                this.scene.hud.toggleAIMode();
                this.updateAIToggleDisplay();
            }
        });

        this.aiToggleBtnText = this.scene.add.text(0, 0, 'AI MODE: ON', {
            font: 'bold 11px monospace',
            fill: '#00ff00'
        });
        this.aiToggleBtnText.setOrigin(0.5);
        this.aiToggleBtnText.setScrollFactor(1);
        this.aiToggleBtnText.setDepth(3002);
        this.aiToggleBtnText.setVisible(false);

        // Long response test mode toggle
        this.longResponseMode = false;
        this.testModeBtn = this.scene.add.rectangle(0, 0, 190, 30, 0x333300);
        this.testModeBtn.setStrokeStyle(2, 0xffff00);
        this.testModeBtn.setOrigin(0, 0);
        this.testModeBtn.setScrollFactor(1);
        this.testModeBtn.setDepth(3001);
        this.testModeBtn.setVisible(false);
        this.testModeBtn.setInteractive({ useHandCursor: true });
        this.testModeBtn.on('pointerdown', () => {
            this.longResponseMode = !this.longResponseMode;
            this.updateTestModeDisplay();
            console.log('🧪 Long response test mode:', this.longResponseMode);
        });

        this.testModeBtnText = this.scene.add.text(0, 0, 'TEST: OFF', {
            font: 'bold 11px monospace',
            fill: '#888888'
        });
        this.testModeBtnText.setOrigin(0.5);
        this.testModeBtnText.setScrollFactor(1);
        this.testModeBtnText.setDepth(3002);
        this.testModeBtnText.setVisible(false);

        // Toggle buttons for HUD and Quest UI
        this.toggleHUDBtn = this.scene.add.text(0, 0, '[H] Toggle HUD', {
            font: '11px monospace',
            fill: '#00ffff',
            backgroundColor: '#003333',
            padding: { x: 5, y: 3 }
        });
        this.toggleHUDBtn.setScrollFactor(1);
        this.toggleHUDBtn.setDepth(3001);
        this.toggleHUDBtn.setVisible(false);
        this.toggleHUDBtn.setInteractive({ useHandCursor: true });
        this.toggleHUDBtn.on('pointerdown', () => {
            if (this.scene.hud && this.scene.questUI) {
                const isVisible = this.scene.hud.elements[0].visible;
                this.scene.hud.elements.forEach(el => el.setVisible(!isVisible));
                this.scene.questUI.elements.forEach(el => el.setVisible(!isVisible));
                console.log('HUD/Quest UI toggled:', !isVisible);
            }
        });

        // Content area (scrollable text with mask)
        this.content = this.scene.add.text(x + 10, y + 85, '', {
            font: '10px monospace',
            fill: '#ffffff',
            wordWrap: { width: this.maxWidth - 20 },
            lineSpacing: 3
        });
        this.content.setScrollFactor(1);
        this.content.setDepth(3001);
        this.content.setVisible(false);

        // Create mask for content area
        this.contentMask = this.scene.make.graphics({ x: 0, y: 0, add: false });
        this.contentMask.fillStyle(0xffffff);
        this.contentMask.fillRect(0, 0, this.maxWidth - 20, this.maxHeight - 180);
        this.contentGeomMask = this.contentMask.createGeometryMask();

        // Scroll indicators
        this.scrollUpIndicator = this.scene.add.text(0, 0, '▲ Scroll', {
            font: '10px monospace',
            fill: '#888888'
        });
        this.scrollUpIndicator.setScrollFactor(1);
        this.scrollUpIndicator.setDepth(3001);
        this.scrollUpIndicator.setVisible(false);

        this.scrollDownIndicator = this.scene.add.text(0, 0, '▼ Scroll', {
            font: '10px monospace',
            fill: '#888888'
        });
        this.scrollDownIndicator.setScrollFactor(1);
        this.scrollDownIndicator.setDepth(3001);
        this.scrollDownIndicator.setVisible(false);

        // NPC selector buttons (position will be set in show())
        this.npcButtons = [];
        const npcNames = ['zara-hacker', 'marcus-corporate', 'kai-vendor', 'echo-netrunner'];
        npcNames.forEach((npcType, index) => {
            const btn = this.scene.add.text(0, 0, npcType.split('-')[0].toUpperCase(), {
                font: 'bold 10px monospace',
                fill: '#00ffff',
                backgroundColor: '#003333',
                padding: { x: 5, y: 3 }
            });
            btn.setScrollFactor(1);
            btn.setDepth(3001);
            btn.setVisible(false);
            btn.setInteractive({ useHandCursor: true });
            btn.on('pointerdown', () => {
                this.selectedNPC = npcType;
                this.updateContent();
            });

            this.npcButtons.push(btn);
        });

        this.elements = [
            this.panel,
            this.title,
            this.closeBtn,
            this.aiToggleBtn,
            this.aiToggleBtnText,
            this.testModeBtn,
            this.testModeBtnText,
            this.content,
            this.toggleHUDBtn,
            this.scrollUpIndicator,
            this.scrollDownIndicator,
            ...this.npcButtons
        ];

        // Bind toggle key (F1 - less conflict)
        const f1Key = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F1);
        f1Key.on('down', () => {
            console.log('F1 pressed, conversation active:', this.conversationManager.isActive());
            if (!this.conversationManager.isActive()) {
                this.toggle();
            }
        });

        console.log('✓ Admin Panel created (Press F1 to toggle)');
    }

    updateContent() {
        if (!this.selectedNPC) {
            this.content.setText('Select an NPC to view details');
            return;
        }

        const characterData = this.questManager.getCharacter(this.selectedNPC);
        const history = this.conversationManager.conversationHistory.getHistory(this.selectedNPC);
        const questFlags = characterData?.questFlags || {};

        let text = `═══ ${characterData?.name || this.selectedNPC} ═══\n\n`;

        // Character state
        text += `STATE:\n`;
        text += `  Trust Level: ${questFlags.trustLevel || 0}/3\n`;
        text += `  Locked Out: ${questFlags.locked ? 'YES ❌' : 'NO ✓'}\n`;
        text += `  Code Fragment: ${characterData?.codeword || 'N/A'}\n\n`;

        // Conversation history
        text += `CONVERSATION HISTORY (${history.length} turns):\n`;
        if (history.length === 0) {
            text += '  No conversation yet\n\n';
        } else {
            history.forEach((turn, i) => {
                text += `\n[Turn ${i + 1}]\n`;
                text += `  You: ${turn.player.substring(0, 60)}${turn.player.length > 60 ? '...' : ''}\n`;
                text += `  NPC: ${turn.npc.substring(0, 60)}${turn.npc.length > 60 ? '...' : ''}\n`;
            });
            text += '\n';
        }

        // Last prompt sent to LLM
        text += `LAST LLM PROMPT:\n`;
        if (this.conversationManager.openRouter && characterData) {
            const systemPrompt = this.conversationManager.openRouter.createMysteryPrompt(
                characterData,
                {
                    trustLevel: questFlags.trustLevel || 0,
                    discoveredCodewords: this.questManager.getDiscoveredCodewords()
                }
            );
            const preview = systemPrompt.substring(0, 200) + '...';
            text += `  ${preview}\n\n`;
        } else {
            text += '  (AI mode disabled or no prompts yet)\n\n';
        }

        // Quest flags
        text += `QUEST FLAGS:\n`;
        Object.entries(questFlags).forEach(([key, value]) => {
            text += `  ${key}: ${value}\n`;
        });

        this.content.setText(text);
    }

    show() {
        console.log('Showing admin panel');
        this.isVisible = true;
        this.scrollOffset = 0;

        // Responsive sizing
        const cam = this.scene.cameras.main;
        const viewportWidth = cam.worldView.width;
        const viewportHeight = cam.worldView.height;

        const width = Math.min(this.maxWidth, viewportWidth * 0.8);
        const height = Math.min(this.maxHeight, viewportHeight * 0.7);

        // Position centered on player
        const player = this.scene.player;
        const x = player.x - width / 2;
        const y = player.y - height / 2;

        // Update panel size and position
        this.panel.setSize(width, height);
        this.panel.setPosition(x, y);

        // Update all element positions
        this.title.setPosition(x + 10, y + 10);
        this.closeBtn.setPosition(x + width - 60, y + 10);

        // AI toggle button (top, below title)
        this.aiToggleBtn.setPosition(x + 10, y + 35);
        this.aiToggleBtnText.setPosition(x + 105, y + 50);
        this.updateAIToggleDisplay();

        // Test mode button (right of AI toggle)
        this.testModeBtn.setPosition(x + 210, y + 35);
        this.testModeBtnText.setPosition(x + 305, y + 50);
        this.updateTestModeDisplay();

        // Content area (below toggles)
        this.content.setPosition(x + 10, y + 75);
        this.content.setWordWrapWidth(width - 20);

        // Update content mask
        const contentHeight = height - 170; // Space for header and footer
        this.contentMask.clear();
        this.contentMask.fillStyle(0xffffff);
        this.contentMask.fillRect(x + 10, y + 75, width - 20, contentHeight);
        this.content.setMask(this.contentGeomMask);

        this.toggleHUDBtn.setPosition(x + 10, y + height - 60);

        // Position NPC selector buttons
        this.npcButtons.forEach((btn, index) => {
            btn.setPosition(x + 10 + (index * 120), y + height - 30);
        });

        // Position scroll indicators
        this.scrollUpIndicator.setPosition(x + width - 80, y + 40);
        this.scrollDownIndicator.setPosition(x + width - 80, y + height - 70);

        // Show all elements
        this.elements.forEach(el => {
            if (el) el.setVisible(true);
        });

        // Default to first NPC
        if (!this.selectedNPC) {
            this.selectedNPC = 'zara-hacker';
        }

        this.updateContent();
    }

    scrollContent(delta) {
        const contentHeight = this.content.height;
        const visibleHeight = this.panel.height - 170;
        const maxScroll = Math.max(0, contentHeight - visibleHeight);

        this.scrollOffset += delta;
        this.scrollOffset = Math.max(0, Math.min(maxScroll, this.scrollOffset));

        // Update content position
        const baseY = this.panel.y + 75;
        this.content.setY(baseY - this.scrollOffset);

        // Update scroll indicators
        this.scrollUpIndicator.setVisible(this.scrollOffset > 0);
        this.scrollDownIndicator.setVisible(this.scrollOffset < maxScroll);
    }

    updateTestModeDisplay() {
        if (this.longResponseMode) {
            this.testModeBtn.setFillStyle(0x333300);
            this.testModeBtn.setStrokeStyle(2, 0xffff00);
            this.testModeBtnText.setText('TEST: ON');
            this.testModeBtnText.setFill('#ffff00');
        } else {
            this.testModeBtn.setFillStyle(0x222222);
            this.testModeBtn.setStrokeStyle(2, 0x666666);
            this.testModeBtnText.setText('TEST: OFF');
            this.testModeBtnText.setFill('#888888');
        }
    }

    isLongResponseMode() {
        return this.longResponseMode;
    }

    updateAIToggleDisplay() {
        if (!this.scene.hud) return;

        const aiMode = this.scene.hud.aiMode;

        if (aiMode) {
            this.aiToggleBtn.setFillStyle(0x003300);
            this.aiToggleBtn.setStrokeStyle(2, 0x00ff00);
            this.aiToggleBtnText.setText('AI MODE: ON');
            this.aiToggleBtnText.setFill('#00ff00');
        } else {
            this.aiToggleBtn.setFillStyle(0x330000);
            this.aiToggleBtn.setStrokeStyle(2, 0xff0000);
            this.aiToggleBtnText.setText('AI MODE: OFF');
            this.aiToggleBtnText.setFill('#ff0000');
        }
    }

    hide() {
        console.log('Hiding admin panel');
        this.isVisible = false;
        this.elements.forEach(el => {
            if (el) el.setVisible(false);
        });
    }

    toggle() {
        console.log('Admin panel toggle called, current state:', this.isVisible);

        if (this.isVisible) {
            this.hide();
        } else {
            this.show();
        }

        console.log('Admin panel new state:', this.isVisible);
    }
}
