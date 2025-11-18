/**
 * HUD - Heads-up display with debug toggles
 */
export default class HUD {
    constructor(scene) {
        this.scene = scene;
        this.aiMode = true; // Default to AI mode ON

        this.create();
    }

    create() {
        // Position in WORLD space above player spawn
        const player = this.scene.player;
        const panelX = player.x - 105; // Center on player
        const panelY = player.y - 250; // Above player

        console.log('🔧 Creating HUD in WORLD space at:', panelX, panelY, 'Player at:', player.x, player.y);

        // TEST: Bright red panel to make it obvious
        this.panel = this.scene.add.rectangle(panelX, panelY, 210, 140, 0xff0000, 1.0);
        this.panel.setStrokeStyle(4, 0x00ff00);
        this.panel.setOrigin(0, 0);
        this.panel.setScrollFactor(1); // Follow world like dialogue
        this.panel.setDepth(2000);

        console.log('HUD panel created:', {
            x: this.panel.x,
            y: this.panel.y,
            width: this.panel.width,
            height: this.panel.height,
            visible: this.panel.visible,
            alpha: this.panel.alpha,
            depth: this.panel.depth,
            scrollFactorX: this.panel.scrollFactorX,
            scrollFactorY: this.panel.scrollFactorY
        });

        // Title
        this.title = this.scene.add.text(panelX + 10, panelY + 10, '[ DEBUG PANEL ]', {
            font: 'bold 12px monospace',
            fill: '#ffffff'
        });
        this.title.setScrollFactor(1);
        this.title.setDepth(2001);

        // AI Mode indicator (starts ON - green)
        this.aiModeIndicator = this.scene.add.rectangle(panelX + 10, panelY + 35, 190, 30, 0x003300);
        this.aiModeIndicator.setStrokeStyle(3, 0x00ff00);
        this.aiModeIndicator.setOrigin(0, 0);
        this.aiModeIndicator.setScrollFactor(1);
        this.aiModeIndicator.setDepth(2001);

        // AI Mode text (starts ON)
        this.aiModeText = this.scene.add.text(panelX + 105, panelY + 50, 'AI: ON', {
            font: 'bold 16px monospace',
            fill: '#00ff00',
            backgroundColor: '#000000',
            padding: { x: 5, y: 2 }
        });
        this.aiModeText.setOrigin(0.5);
        this.aiModeText.setScrollFactor(1);
        this.aiModeText.setDepth(2002);

        // Pulsing animation (starts enabled since AI is on by default)
        this.aiModePulse = this.scene.tweens.add({
            targets: this.aiModeIndicator,
            alpha: { from: 0.7, to: 1.0 },
            duration: 800,
            yoyo: true,
            repeat: -1,
            paused: false // Running since AI mode is ON
        });

        // Controls hint
        this.hint = this.scene.add.text(panelX + 10, panelY + 75, 'Click to toggle', {
            font: '10px monospace',
            fill: '#ffffff'
        });
        this.hint.setScrollFactor(1);
        this.hint.setDepth(2001);

        // Status
        this.statusText = this.scene.add.text(panelX + 10, panelY + 95, 'Status: Ready', {
            font: '10px monospace',
            fill: '#00ff00'
        });
        this.statusText.setScrollFactor(1);
        this.statusText.setDepth(2001);

        // Model name
        this.modelText = this.scene.add.text(panelX + 10, panelY + 115, 'Model: Mixtral', {
            font: '9px monospace',
            fill: '#ffffff'
        });
        this.modelText.setScrollFactor(1);
        this.modelText.setDepth(2001);

        // Make AI indicator clickable
        this.aiModeIndicator.setInteractive();
        this.aiModeIndicator.on('pointerdown', () => {
            this.toggleAIMode();
        });

        // Make panel draggable hint
        this.panel.setInteractive({ useHandCursor: true });

        this.elements = [this.panel, this.title, this.aiModeIndicator, this.aiModeText, this.hint, this.statusText, this.modelText];

        // Hide by default - only show via admin panel
        this.elements.forEach(el => el.setVisible(false));

        console.log('✓ HUD created (hidden by default)');
    }

    toggleAIMode() {
        this.aiMode = !this.aiMode;

        if (this.aiMode) {
            // AI Mode ON - Green pulsing
            this.aiModeText.setText('AI: ON');
            this.aiModeText.setFill('#00ff00');
            this.aiModeIndicator.setFillStyle(0x003300);
            this.aiModeIndicator.setStrokeStyle(2, 0x00ff00);
            this.aiModePulse.resume();
        } else {
            // AI Mode OFF - Red static
            this.aiModeText.setText('AI: OFF');
            this.aiModeText.setFill('#ff0000');
            this.aiModeIndicator.setFillStyle(0x330000);
            this.aiModeIndicator.setStrokeStyle(2, 0xff0000);
            this.aiModePulse.pause();
            this.aiModeIndicator.setAlpha(1);
        }

        console.log('🤖 AI Mode:', this.aiMode ? 'ON (Venice LLM)' : 'OFF (Hardcoded)');

        // Notify scene
        if (this.scene.conversationManager) {
            this.scene.conversationManager.setAIMode(this.aiMode);
        }
    }

    setStatus(status, color = '#00ff00') {
        this.statusText.setText(`Status: ${status}`);
        this.statusText.setFill(color);
    }

    isAIMode() {
        return this.aiMode;
    }
}
