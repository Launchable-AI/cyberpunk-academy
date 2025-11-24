/**
 * CharacterMenu - Ultra-cool cyberpunk character sheet overlay
 * Displays quest log, skill tree, and inventory
 */
export default class CharacterMenu {
    constructor(scene, questManager) {
        this.scene = scene;
        this.questManager = questManager;
        this.isVisible = false;
        this.currentTab = 'chats'; // 'chats', 'skills', 'inventory'

        // Player stats (placeholder for now)
        this.playerStats = {
            level: 1,
            xp: 0,
            maxXp: 100,
            health: 100,
            maxHealth: 100,
            credits: 500
        };

        // Inventory (placeholder)
        this.inventory = [
            { id: 'keycard', name: 'Security Keycard', icon: '🔑', quantity: 1 },
            { id: 'credits', name: 'Credits', icon: '💰', quantity: 500 },
            { id: 'medkit', name: 'Med Kit', icon: '💊', quantity: 3 }
        ];

        // Skills (placeholder)
        this.skills = {
            hacking: { level: 2, maxLevel: 5, xp: 40 },
            stealth: { level: 1, maxLevel: 5, xp: 10 },
            combat: { level: 1, maxLevel: 5, xp: 5 },
            social: { level: 3, maxLevel: 5, xp: 70 }
        };

        this.elements = {};
        this.create();
    }

    create() {
        // Get viewport
        const viewportWidth = this.scene.scale.width;
        const viewportHeight = this.scene.scale.height;

        // Camera zoom will be 2.5, so divide target size by 2.5 to get game coords
        // Target 600x450 on screen → 240x180 in game coords (will be zoomed 2.5x to 600x450)
        const EXPECTED_ZOOM = 2.5;
        const targetScreenWidth = Math.min(600, viewportWidth * 0.7);
        const targetScreenHeight = Math.min(450, viewportHeight * 0.7);

        const width = targetScreenWidth / EXPECTED_ZOOM;
        const height = targetScreenHeight / EXPECTED_ZOOM;

        console.log('📐 CharacterMenu create - panel:', width, 'x', height, '(will render at', width * EXPECTED_ZOOM, 'x', height * EXPECTED_ZOOM, 'with zoom)');

        // Dark overlay background (full screen)
        this.elements.overlay = this.scene.add.rectangle(
            viewportWidth / 2,
            viewportHeight / 2,
            viewportWidth,
            viewportHeight,
            0x000000,
            0.85
        );
        this.elements.overlay.setScrollFactor(0);
        this.elements.overlay.setDepth(6000);
        this.elements.overlay.setVisible(false);

        // Scanline effect overlay (full screen)
        this.elements.scanlines = this.scene.add.rectangle(
            viewportWidth / 2,
            viewportHeight / 2,
            viewportWidth,
            viewportHeight,
            0x00ffff,
            0.02
        );
        this.elements.scanlines.setScrollFactor(0);
        this.elements.scanlines.setDepth(6001);
        this.elements.scanlines.setVisible(false);

        // Main panel (centered, using calculated responsive dimensions)
        const panelWidth = width;
        const panelHeight = height;
        const panelX = viewportWidth / 2 - panelWidth / 2;
        const panelY = viewportHeight / 2 - panelHeight / 2;

        this.elements.panel = this.scene.add.rectangle(
            panelX + panelWidth / 2,
            panelY + panelHeight / 2,
            panelWidth,
            panelHeight,
            0x0a0a1a,
            0.95
        );
        this.elements.panel.setOrigin(0.5);
        this.elements.panel.setStrokeStyle(3, 0x00ffff);
        this.elements.panel.setScrollFactor(0);
        this.elements.panel.setDepth(6002);
        this.elements.panel.setVisible(false);

        // Neon glow effect
        this.createGlowEffect(panelX + panelWidth / 2, panelY + panelHeight / 2, panelWidth, panelHeight);

        // Header
        this.createHeader(panelX, panelY, panelWidth);

        // Close button
        this.createCloseButton(panelX + panelWidth - 40, panelY + 15);

        // Tab buttons
        this.createTabButtons(panelX, panelY + 70, panelWidth);

        // Content area
        this.createContentArea(panelX, panelY + 120, panelWidth, panelHeight - 140);

        // Create pulsing animation for scanlines
        this.scene.tweens.add({
            targets: this.elements.scanlines,
            alpha: 0.05,
            duration: 2000,
            yoyo: true,
            repeat: -1
        });

        console.log('✓ Character menu created');
    }

    createGlowEffect(x, y, width, height) {
        // Outer glow
        this.elements.glow1 = this.scene.add.rectangle(x, y, width + 10, height + 10, 0x00ffff, 0);
        this.elements.glow1.setStrokeStyle(2, 0x00ffff, 0.3);
        this.elements.glow1.setScrollFactor(0);
        this.elements.glow1.setDepth(6001);
        this.elements.glow1.setVisible(false);

        this.elements.glow2 = this.scene.add.rectangle(x, y, width + 20, height + 20, 0x00ffff, 0);
        this.elements.glow2.setStrokeStyle(2, 0x00ffff, 0.15);
        this.elements.glow2.setScrollFactor(0);
        this.elements.glow2.setDepth(6001);
        this.elements.glow2.setVisible(false);
    }

    createHeader(x, y, width) {
        // Title with glitch effect
        this.elements.title = this.scene.add.text(x + 30, y + 20, '[ CHARACTER PROFILE ]', {
            font: 'bold 24px monospace',
            fill: '#00ffff',
            stroke: '#000000',
            strokeThickness: 2
        });
        this.elements.title.setScrollFactor(0);
        this.elements.title.setDepth(6003);
        this.elements.title.setVisible(false);

        // Animated underline
        this.elements.titleUnderline = this.scene.add.rectangle(
            x + 30,
            y + 55,
            300,
            2,
            0x00ffff
        );
        this.elements.titleUnderline.setOrigin(0, 0.5);
        this.elements.titleUnderline.setScrollFactor(0);
        this.elements.titleUnderline.setDepth(6003);
        this.elements.titleUnderline.setVisible(false);

        // Player level badge
        this.elements.levelBadge = this.scene.add.text(x + width - 150, y + 20, `LVL ${this.playerStats.level}`, {
            font: 'bold 18px monospace',
            fill: '#ff00ff',
            stroke: '#000000',
            strokeThickness: 2
        });
        this.elements.levelBadge.setScrollFactor(0);
        this.elements.levelBadge.setDepth(6003);
        this.elements.levelBadge.setVisible(false);

        // Credits display
        this.elements.credits = this.scene.add.text(x + width - 150, y + 45, `${this.playerStats.credits} CR`, {
            font: '14px monospace',
            fill: '#ffff00',
            stroke: '#000000',
            strokeThickness: 1
        });
        this.elements.credits.setScrollFactor(0);
        this.elements.credits.setDepth(6003);
        this.elements.credits.setVisible(false);
    }

    createCloseButton(x, y) {
        this.elements.closeBtn = this.scene.add.text(x, y, '[X]', {
            font: 'bold 20px monospace',
            fill: '#ff0000',
            stroke: '#000000',
            strokeThickness: 2
        });
        this.elements.closeBtn.setScrollFactor(0);
        this.elements.closeBtn.setDepth(6003);
        this.elements.closeBtn.setVisible(false);
        this.elements.closeBtn.setInteractive({ useHandCursor: true });
        this.elements.closeBtn.on('pointerdown', () => this.hide());
        this.elements.closeBtn.on('pointerover', () => {
            this.elements.closeBtn.setScale(1.2);
        });
        this.elements.closeBtn.on('pointerout', () => {
            this.elements.closeBtn.setScale(1);
        });
    }

    createTabButtons(x, y, width) {
        const tabs = [
            { id: 'chats', label: '💬 CHATS', icon: '💬' },
            { id: 'skills', label: '⚡ SKILLS', icon: '⚡' },
            { id: 'inventory', label: '🎒 INVENTORY', icon: '🎒' }
        ];

        this.elements.tabs = {};
        const tabWidth = 200;
        const tabSpacing = 20;

        tabs.forEach((tab, index) => {
            const tabX = x + 30 + (tabWidth + tabSpacing) * index;

            // Tab background
            const tabBg = this.scene.add.rectangle(tabX, y, tabWidth, 40, 0x1a1a2e);
            tabBg.setOrigin(0, 0);
            tabBg.setStrokeStyle(2, 0x00ffff);
            tabBg.setScrollFactor(0);
            tabBg.setDepth(6002);
            tabBg.setVisible(false);
            tabBg.setInteractive({ useHandCursor: true });

            // Tab text
            const tabText = this.scene.add.text(tabX + tabWidth / 2, y + 20, tab.label, {
                font: 'bold 14px monospace',
                fill: '#ffffff'
            });
            tabText.setOrigin(0.5);
            tabText.setScrollFactor(0);
            tabText.setDepth(6003);
            tabText.setVisible(false);

            // Click handler
            tabBg.on('pointerdown', () => this.switchTab(tab.id));
            tabBg.on('pointerover', () => {
                if (this.currentTab !== tab.id) {
                    tabBg.setFillStyle(0x2a2a3e);
                }
            });
            tabBg.on('pointerout', () => {
                if (this.currentTab !== tab.id) {
                    tabBg.setFillStyle(0x1a1a2e);
                }
            });

            this.elements.tabs[tab.id] = { bg: tabBg, text: tabText };
        });
    }

    createContentArea(x, y, width, height) {
        // Content background
        this.elements.contentBg = this.scene.add.rectangle(
            x + 20,
            y,
            width - 40,
            height,
            0x0f0f1a,
            0.8
        );
        this.elements.contentBg.setOrigin(0, 0);
        this.elements.contentBg.setStrokeStyle(1, 0x00ffff, 0.3);
        this.elements.contentBg.setScrollFactor(0);
        this.elements.contentBg.setDepth(6002);
        this.elements.contentBg.setVisible(false);

        // Content containers (will be populated based on tab)
        this.elements.chatContent = this.scene.add.container(x + 40, y + 20);
        this.elements.chatContent.setScrollFactor(0);
        this.elements.chatContent.setDepth(6003);
        this.elements.chatContent.setVisible(false);

        this.elements.skillsContent = this.scene.add.container(x + 40, y + 20);
        this.elements.skillsContent.setScrollFactor(0);
        this.elements.skillsContent.setDepth(6003);
        this.elements.skillsContent.setVisible(false);

        this.elements.inventoryContent = this.scene.add.container(x + 40, y + 20);
        this.elements.inventoryContent.setScrollFactor(0);
        this.elements.inventoryContent.setDepth(6003);
        this.elements.inventoryContent.setVisible(false);
    }

    switchTab(tabId) {
        this.currentTab = tabId;

        // Update tab styles
        Object.keys(this.elements.tabs).forEach(id => {
            const tab = this.elements.tabs[id];
            if (id === tabId) {
                tab.bg.setFillStyle(0x00ffff);
                tab.bg.setAlpha(0.3);
                tab.text.setStyle({ fill: '#00ffff' });
            } else {
                tab.bg.setFillStyle(0x1a1a2e);
                tab.bg.setAlpha(1);
                tab.text.setStyle({ fill: '#ffffff' });
            }
        });

        // Show/hide content
        this.elements.chatContent.setVisible(tabId === 'chats');
        this.elements.skillsContent.setVisible(tabId === 'skills');
        this.elements.inventoryContent.setVisible(tabId === 'inventory');

        // Refresh content
        this.refreshContent();

        console.log('Switched to tab:', tabId);
    }

    refreshContent() {
        switch (this.currentTab) {
            case 'chats':
                this.renderChatLog();
                break;
            case 'skills':
                this.renderSkillTree();
                break;
            case 'inventory':
                this.renderInventory();
                break;
        }
    }

    renderChatLog() {
        // Clear existing content
        this.elements.chatContent.removeAll(true);

        // Get conversation manager from scene
        const conversationManager = this.scene.conversationManager;
        if (!conversationManager || !conversationManager.conversationHistory) {
            const noChats = this.scene.add.text(0, 0, 'No conversations yet', {
                font: '16px monospace',
                fill: '#888888'
            });
            this.elements.chatContent.add(noChats);
            return;
        }

        // Get all NPCs that have conversation history
        const npcs = ['zara-hacker', 'marcus-corporate', 'kai-vendor', 'echo-netrunner'];
        let yOffset = 0;
        const maxHeight = 320; // Limit content height to fit in panel

        npcs.forEach(npcType => {
            if (yOffset >= maxHeight) return; // Stop if we're out of space

            const history = conversationManager.conversationHistory.getHistory(npcType);
            if (!history || history.length === 0) return;

            const characterData = this.questManager?.getCharacter(npcType);
            const npcName = characterData?.name || npcType;

            // NPC Header with portrait placeholder
            const headerBg = this.scene.add.rectangle(0, yOffset, 560, 35, 0x1a1a2e);
            headerBg.setOrigin(0, 0);
            headerBg.setStrokeStyle(2, 0x00ffff);
            this.elements.chatContent.add(headerBg);

            // Portrait placeholder (emoji for now)
            const portrait = this.scene.add.text(8, yOffset + 17, '👤', {
                font: '20px monospace'
            });
            portrait.setOrigin(0, 0.5);
            this.elements.chatContent.add(portrait);

            // NPC Name
            const nameText = this.scene.add.text(38, yOffset + 8, npcName, {
                font: 'bold 12px monospace',
                fill: '#00ffff'
            });
            this.elements.chatContent.add(nameText);

            // Conversation count
            const countText = this.scene.add.text(38, yOffset + 22, `${history.length} exchanges`, {
                font: '9px monospace',
                fill: '#888888'
            });
            this.elements.chatContent.add(countText);

            // Delete button (positioned relative to header width)
            const deleteBtn = this.scene.add.text(200, yOffset + 15, '[DEL]', {
                font: 'bold 10px monospace',
                fill: '#ff4444',
                stroke: '#000000',
                strokeThickness: 1
            });
            deleteBtn.setInteractive({ useHandCursor: true });
            deleteBtn.on('pointerover', () => {
                deleteBtn.setScale(1.1);
                deleteBtn.setStyle({ fill: '#ff0000' });
            });
            deleteBtn.on('pointerout', () => {
                deleteBtn.setScale(1);
                deleteBtn.setStyle({ fill: '#ff4444' });
            });
            deleteBtn.on('pointerdown', () => {
                // Show confirmation alert
                const confirmed = window.confirm(`Delete all chat history with ${npcName}?\n\nThis cannot be undone.`);
                if (confirmed) {
                    conversationManager.conversationHistory.clearHistory(npcType);
                    this.renderChatLog(); // Refresh the display
                }
            });
            this.elements.chatContent.add(deleteBtn);

            yOffset += 40;

            // Show last 2 conversation turns (reduced from 3 to save space)
            const recentHistory = history.slice(-2);
            recentHistory.forEach((turn, index) => {
                if (yOffset >= maxHeight) return; // Stop if out of space

                // Player message
                const playerLabel = this.scene.add.text(8, yOffset, 'YOU:', {
                    font: 'bold 10px monospace',
                    fill: '#00ff00'
                });
                this.elements.chatContent.add(playerLabel);
                yOffset += 13;

                const playerMsg = this.scene.add.text(15, yOffset, turn.player.substring(0, 150) + (turn.player.length > 150 ? '...' : ''), {
                    font: '9px monospace',
                    fill: '#ffffff',
                    wordWrap: { width: 540 }
                });
                this.elements.chatContent.add(playerMsg);
                yOffset += Math.min(playerMsg.height, 40) + 8;

                // NPC response
                const npcLabel = this.scene.add.text(8, yOffset, `${npcName.toUpperCase()}:`, {
                    font: 'bold 10px monospace',
                    fill: '#ff00ff'
                });
                this.elements.chatContent.add(npcLabel);
                yOffset += 13;

                const npcMsg = this.scene.add.text(15, yOffset, turn.npc.substring(0, 150) + (turn.npc.length > 150 ? '...' : ''), {
                    font: '9px monospace',
                    fill: '#cccccc',
                    wordWrap: { width: 540 }
                });
                this.elements.chatContent.add(npcMsg);
                yOffset += Math.min(npcMsg.height, 40) + 10;
            });

            yOffset += 10;
        });

        if (yOffset === 0) {
            const noChats = this.scene.add.text(0, 0, 'No conversations yet. Talk to NPCs!', {
                font: '16px monospace',
                fill: '#888888'
            });
            this.elements.chatContent.add(noChats);
        }
    }

    renderSkillTree() {
        // Clear existing content
        this.elements.skillsContent.removeAll(true);

        const title = this.scene.add.text(0, 0, 'SKILL PROGRESSION', {
            font: 'bold 18px monospace',
            fill: '#ff00ff'
        });
        this.elements.skillsContent.add(title);

        let yOffset = 40;

        Object.entries(this.skills).forEach(([skillName, skill]) => {
            // Skill name
            const name = this.scene.add.text(0, yOffset, skillName.toUpperCase(), {
                font: 'bold 14px monospace',
                fill: '#00ffff'
            });
            this.elements.skillsContent.add(name);
            yOffset += 25;

            // Level display
            const levelText = this.scene.add.text(0, yOffset, `Level: ${skill.level}/${skill.maxLevel}`, {
                font: '12px monospace',
                fill: '#ffffff'
            });
            this.elements.skillsContent.add(levelText);
            yOffset += 20;

            // Progress bar
            const barWidth = 300;
            const barHeight = 20;
            const progress = skill.level / skill.maxLevel;

            // Bar background
            const barBg = this.scene.add.rectangle(0, yOffset, barWidth, barHeight, 0x1a1a2e);
            barBg.setOrigin(0, 0);
            barBg.setStrokeStyle(1, 0x00ffff);
            this.elements.skillsContent.add(barBg);

            // Progress fill
            const barFill = this.scene.add.rectangle(2, yOffset + 2, (barWidth - 4) * progress, barHeight - 4, 0x00ffff);
            barFill.setOrigin(0, 0);
            this.elements.skillsContent.add(barFill);

            yOffset += 35;

            // Skill description (placeholder)
            const desc = this.scene.add.text(0, yOffset, this.getSkillDescription(skillName), {
                font: '11px monospace',
                fill: '#888888',
                wordWrap: { width: 800 }
            });
            this.elements.skillsContent.add(desc);
            yOffset += 45;
        });
    }

    renderInventory() {
        // Clear existing content
        this.elements.inventoryContent.removeAll(true);

        const title = this.scene.add.text(0, 0, 'INVENTORY', {
            font: 'bold 18px monospace',
            fill: '#ffff00'
        });
        this.elements.inventoryContent.add(title);

        let yOffset = 40;
        const gridCols = 4;
        const itemSize = 60;  // Reduced from 80 to fit better
        const spacing = 15;   // Reduced spacing

        this.inventory.forEach((item, index) => {
            const col = index % gridCols;
            const row = Math.floor(index / gridCols);
            const x = col * (itemSize + spacing);
            const y = yOffset + row * (itemSize + spacing);

            // Item box
            const box = this.scene.add.rectangle(x, y, itemSize, itemSize, 0x1a1a2e);
            box.setOrigin(0, 0);
            box.setStrokeStyle(2, 0x00ffff);
            box.setInteractive({ useHandCursor: true });
            this.elements.inventoryContent.add(box);

            // Item icon (smaller)
            const icon = this.scene.add.text(x + itemSize / 2, y + 20, item.icon, {
                font: '24px monospace'
            });
            icon.setOrigin(0.5);
            this.elements.inventoryContent.add(icon);

            // Item name (smaller font)
            const name = this.scene.add.text(x + itemSize / 2, y + 45, item.name, {
                font: '8px monospace',
                fill: '#ffffff',
                align: 'center',
                wordWrap: { width: itemSize - 10 }
            });
            name.setOrigin(0.5, 0);
            this.elements.inventoryContent.add(name);

            // Quantity badge
            if (item.quantity > 1) {
                const qty = this.scene.add.text(x + itemSize - 5, y + 5, `×${item.quantity}`, {
                    font: 'bold 12px monospace',
                    fill: '#00ff00'
                });
                qty.setOrigin(1, 0);
                this.elements.inventoryContent.add(qty);
            }

            // Hover effect
            box.on('pointerover', () => {
                box.setFillStyle(0x2a2a3e);
            });
            box.on('pointerout', () => {
                box.setFillStyle(0x1a1a2e);
            });
        });
    }

    getSkillDescription(skillName) {
        const descriptions = {
            hacking: 'Ability to bypass security systems and access restricted data',
            stealth: 'Move undetected and avoid confrontation',
            combat: 'Proficiency in direct confrontation and weapons',
            social: 'Persuasion, deception, and information gathering'
        };
        return descriptions[skillName] || '';
    }

    show() {
        this.isVisible = true;

        // Show all elements
        Object.values(this.elements).forEach(element => {
            if (element && element.setVisible) {
                element.setVisible(true);
            }
        });

        // Show all tabs
        Object.values(this.elements.tabs).forEach(tab => {
            tab.bg.setVisible(true);
            tab.text.setVisible(true);
        });

        // Switch to current tab
        this.switchTab(this.currentTab);

        // Animate panel in
        this.elements.panel.setScale(0.8);
        this.elements.panel.setAlpha(0);
        this.scene.tweens.add({
            targets: this.elements.panel,
            scale: 1,
            alpha: 1,
            duration: 200,
            ease: 'Back.easeOut'
        });

        console.log('Character menu opened');
    }

    hide() {
        this.isVisible = false;

        // Animate out
        this.scene.tweens.add({
            targets: this.elements.panel,
            scale: 0.8,
            alpha: 0,
            duration: 150,
            ease: 'Back.easeIn',
            onComplete: () => {
                // Hide all elements after animation
                Object.values(this.elements).forEach(element => {
                    if (element && element.setVisible) {
                        element.setVisible(false);
                    }
                });

                Object.values(this.elements.tabs).forEach(tab => {
                    tab.bg.setVisible(false);
                    tab.text.setVisible(false);
                });
            }
        });

        console.log('Character menu closed');
    }

    toggle() {
        if (this.isVisible) {
            this.hide();
        } else {
            this.show();
        }
    }

    update() {
        // Update dynamic content if menu is visible
        if (this.isVisible && this.currentTab === 'chats') {
            // Refresh chat log if needed (could auto-refresh when new messages arrive)
        }
    }
}
