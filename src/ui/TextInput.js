import PasteHandler from './PasteHandler.js';

/**
 * TextInput - Player text input for conversations
 */
export default class TextInput {
    constructor(scene, x, y) {
        this.scene = scene;
        this.x = x;
        this.y = y;
        this.text = '';
        this.isActive = false;
        this.onSubmit = null;

        this.create();
    }

    create() {
        // Player portrait (shows when typing) - will be set when shown
        // Start with a fallback, but we'll update it in show() with actual player character
        this.playerPortrait = this.scene.add.image(0, 0, 'player-walk-south-0');
        // Set to 60x60 to account for 2.5x camera zoom (60 * 2.5 = 150px on screen)
        this.playerPortrait.setDisplaySize(60, 60);
        this.playerPortrait.setDepth(1005);
        this.playerPortrait.setVisible(false);

        // Portrait background
        this.portraitBg = this.scene.add.rectangle(0, 0, 70, 70, 0x001a1a);
        this.portraitBg.setStrokeStyle(2, 0x00ffff);
        this.portraitBg.setOrigin(0, 0);
        this.portraitBg.setDepth(1004);
        this.portraitBg.setVisible(false);

        // Input box background - taller for 3 lines
        this.bg = this.scene.add.rectangle(this.x, this.y, 550, 80, 0x001a1a, 0.95);
        this.bg.setStrokeStyle(2, 0x00ffff);
        this.bg.setOrigin(0, 0);
        this.bg.setDepth(1004);
        this.bg.setVisible(false);

        // Prompt text
        this.promptText = this.scene.add.text(this.x + 10, this.y + 5, '> ', {
            font: 'bold 18px monospace',
            fill: '#00ffff'
        });
        this.promptText.setDepth(1005);
        this.promptText.setVisible(false);

        // Input text display (multi-line with auto-scroll)
        this.inputText = this.scene.add.text(this.x + 30, this.y + 10, '', {
            font: '14px monospace',
            fill: '#ffffff',
            wordWrap: { width: 300 },
            lineSpacing: 5
        });
        this.inputText.setDepth(1005);
        this.inputText.setVisible(false);
        this.inputScrollOffset = 0;

        // Cursor (blinking) - will be positioned dynamically
        this.cursor = this.scene.add.text(this.x + 30, this.y + 10, '|', {
            font: '16px monospace',
            fill: '#00ffff'
        });
        this.cursor.setDepth(1005);
        this.cursor.setVisible(false);

        // Blink animation
        this.scene.tweens.add({
            targets: this.cursor,
            alpha: { from: 0, to: 1 },
            duration: 500,
            yoyo: true,
            repeat: -1
        });

        // Setup keyboard input
        this.setupKeyboardInput();

        // Initialize paste handler
        PasteHandler.init(this);

        // Close button (cyberpunk styled) - same as DialogueBox
        this.closeButtonBg = this.scene.add.rectangle(0, 0, 32, 32, 0x1a0000, 0.9);
        this.closeButtonBg.setStrokeStyle(2, 0xff0000);
        this.closeButtonBg.setDepth(1006);
        this.closeButtonBg.setVisible(false);
        this.closeButtonBg.setInteractive({ useHandCursor: true });

        this.closeButton = this.scene.add.text(0, 0, '✕', {
            font: 'bold 20px monospace',
            fill: '#ff0000',
            stroke: '#000000',
            strokeThickness: 2
        });
        this.closeButton.setOrigin(0.5);
        this.closeButton.setDepth(1007);
        this.closeButton.setVisible(false);

        // Click handlers for both background and text
        const closeHandler = () => {
            this.cancel();
            if (this.scene.conversationManager) {
                this.scene.conversationManager.endConversation();
            }
        };

        this.closeButtonBg.on('pointerdown', closeHandler);
        this.closeButton.setInteractive({ useHandCursor: true });
        this.closeButton.on('pointerdown', closeHandler);

        // Hover effects
        this.closeButtonBg.on('pointerover', () => {
            this.closeButtonBg.setFillStyle(0x330000);
            this.closeButtonBg.setStrokeStyle(2, 0xff6666);
            this.closeButton.setStyle({ fill: '#ff6666' });
        });

        this.closeButtonBg.on('pointerout', () => {
            this.closeButtonBg.setFillStyle(0x1a0000);
            this.closeButtonBg.setStrokeStyle(2, 0xff0000);
            this.closeButton.setStyle({ fill: '#ff0000' });
        });

        this.elements = [this.portraitBg, this.playerPortrait, this.bg, this.promptText, this.inputText, this.cursor, this.closeButton, this.closeButtonBg];
    }

    setupKeyboardInput() {
        // Listen to all keyboard input
        this.scene.input.keyboard.on('keydown', (event) => {
            if (!this.isActive) return;

            if (event.key === 'Enter') {
                this.submit();
            } else if (event.key === 'Backspace') {
                this.text = this.text.slice(0, -1);
                this.updateDisplay();
            } else if (event.key === 'Escape') {
                this.cancel();
                // Also end conversation completely
                if (this.scene.conversationManager) {
                    this.scene.conversationManager.endConversation();
                }
            } else if (event.key.length === 1 && this.text.length < 500) {
                // Regular character (increased limit for longer messages)
                this.text += event.key;
                this.updateDisplay();
            }
        });

    }

    updateDisplay() {
        const lines = this.inputText.getWrappedText(this.text);
        const maxVisibleLines = 3;

        // Auto-scroll if more than 3 lines
        if (lines.length > maxVisibleLines) {
            this.inputScrollOffset = lines.length - maxVisibleLines;
            const visibleLines = lines.slice(this.inputScrollOffset);
            this.inputText.setText(visibleLines.join('\n'));
        } else {
            this.inputScrollOffset = 0;
            this.inputText.setText(this.text);
        }

        // Position cursor at end of visible text
        const visibleLines = this.inputText.getWrappedText(this.inputText.text);
        const lastLine = visibleLines[visibleLines.length - 1] || '';
        const lastLineWidth = this.inputText.context.measureText(lastLine).width;

        const cursorX = this.inputText.x + lastLineWidth - 3;
        const lineHeight = 19;
        const visibleLineCount = Math.min(visibleLines.length, maxVisibleLines);
        const cursorY = this.inputText.y + ((visibleLineCount - 1) * lineHeight);

        this.cursor.setPosition(cursorX, cursorY);
    }

    show(x, y, onSubmit, onCancel = null) {
        this.text = '';
        this.isActive = true;
        this.onSubmit = onSubmit;
        this.onCancel = onCancel;

        // Try to load player's actual portrait image
        const settings = JSON.parse(localStorage.getItem('hacker-academy-settings') || '{}');
        const playerCharId = settings.defaultPlayerCharacter?.characterId;

        if (playerCharId) {
            const portraitKey = `portrait-player-${playerCharId}`;
            const portraitPath = `/assets/characters/${playerCharId}/portrait.png`;

            // Load portrait if not already loaded
            if (!this.scene.textures.exists(portraitKey)) {
                console.log('📸 Loading player portrait from:', portraitPath);
                this.scene.load.image(portraitKey, portraitPath);
                this.scene.load.once('complete', () => {
                    if (this.scene.textures.exists(portraitKey)) {
                        this.playerPortrait.setTexture(portraitKey);
                        this.playerPortrait.setDisplaySize(60, 60);
                        console.log('✓ Player portrait loaded and set to 60×60');
                    }
                });
                this.scene.load.start();
            } else {
                this.playerPortrait.setTexture(portraitKey);
                this.playerPortrait.setDisplaySize(60, 60);
                console.log('📸 Player portrait set to cached:', portraitKey, '- 60×60');
            }
        } else {
            // Fallback to sprite
            this.playerPortrait.setTexture('player-walk-south-0');
            this.playerPortrait.setDisplaySize(60, 60);
            console.log('📸 Player portrait fallback to sprite - 60×60');
        }

        // Responsive width based on viewport
        const cam = this.scene.cameras.main;
        const viewportWidth = cam.worldView.width;
        const maxDialogueWidth = 600;
        const minDialogueWidth = 400;
        const dialogueWidth = Math.max(minDialogueWidth, Math.min(viewportWidth * 0.7, maxDialogueWidth));

        // Input width is dialogue width minus portrait space
        const inputWidth = dialogueWidth - 160;

        // Update box size (3 lines tall)
        this.bg.setSize(inputWidth, 80);

        // Update positions - portrait INSIDE input box (left edge, vertically centered)
        this.portraitBg.setPosition(x + 5, y + 5);
        this.playerPortrait.setPosition(x + 40, y + 40);

        // Input box
        this.bg.setPosition(x, y);
        this.promptText.setPosition(x + 75, y + 10);
        this.inputText.setPosition(x + 100, y + 10);
        this.inputText.setWordWrapWidth(inputWidth - 110);
        this.cursor.setPosition(x + 100, y + 10);

        // Position close button (X) in top-right corner of input box
        const closeX = x + inputWidth - 20;
        const closeY = y + 20;
        this.closeButtonBg.setPosition(closeX, closeY);
        this.closeButton.setPosition(closeX, closeY);

        // Set scroll factors to match parent dialogue
        this.elements.forEach(el => {
            el.setScrollFactor(1);
            el.setVisible(true);
        });

        this.updateDisplay();
    }

    hide() {
        this.isActive = false;
        this.elements.forEach(el => el.setVisible(false));
    }

    submit() {
        if (this.text.trim().length > 0 && this.onSubmit) {
            const userInput = this.text.trim();
            this.text = '';
            this.updateDisplay();
            this.onSubmit(userInput);
        }
    }

    cancel() {
        console.log('TextInput: Cancelled');
        this.text = '';
        this.updateDisplay();
        this.hide();

        // Notify parent that conversation was cancelled
        if (this.onCancel) {
            this.onCancel();
        }
    }
}
