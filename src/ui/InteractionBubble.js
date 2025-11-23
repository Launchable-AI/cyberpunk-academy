/**
 * InteractionBubble - Animated prompt that appears above interactive objects
 * Shows when player is near NPCs, terminals, items, etc.
 */
export default class InteractionBubble {
    constructor(scene) {
        this.scene = scene;
        this.elements = [];
        this.currentTarget = null;
        this.isVisible = false;

        this.create();
    }

    create() {
        // Bubble background (speech bubble shape)
        this.bubble = this.scene.add.graphics();
        this.bubble.setDepth(500);
        this.bubble.setScrollFactor(1); // Follow world

        // Icon (changes based on interaction type)
        this.icon = this.scene.add.text(0, 0, '💬', {
            font: '24px monospace',
            fill: '#00ffff'
        });
        this.icon.setOrigin(0.5);
        this.icon.setDepth(501);
        this.icon.setScrollFactor(1);

        // Text (e.g., "SPACE" or "E")
        this.keyText = this.scene.add.text(0, 0, 'SPACE', {
            font: 'bold 12px monospace',
            fill: '#ffff00',
            stroke: '#000000',
            strokeThickness: 3
        });
        this.keyText.setOrigin(0.5);
        this.keyText.setDepth(501);
        this.keyText.setScrollFactor(1);

        // Label text (e.g., "Talk", "Use", "Examine")
        this.labelText = this.scene.add.text(0, 0, 'Talk', {
            font: 'bold 11px monospace',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 2
        });
        this.labelText.setOrigin(0.5);
        this.labelText.setDepth(501);
        this.labelText.setScrollFactor(1);

        this.elements = [this.bubble, this.icon, this.keyText, this.labelText];
        this.hide();
    }

    /**
     * Show bubble above target
     * @param {Object} target - Phaser sprite/object
     * @param {String} actionLabel - e.g., "Talk", "Use", "Examine"
     * @param {String} icon - Emoji icon (default: 💬)
     * @param {String} keyLabel - Key to press (default: 'SPACE')
     * @param {Number} width - Bubble width (default: auto-sized based on label)
     */
    show(target, actionLabel = 'Talk', icon = '💬', keyLabel = 'SPACE', width = null) {
        this.currentTarget = target;
        this.isVisible = true;

        // Auto-size bubble based on action label length if width not provided
        if (!width) {
            width = actionLabel.length > 6 ? 140 : 100;
        }

        // Store width for update method
        this.currentWidth = width;

        // Position above target
        const x = target.x;
        const y = target.y - (target.displayHeight || target.height || 60) / 2 - 40;

        // Draw bubble with specified width
        this.drawBubble(x, y, actionLabel, width);

        // Different layouts for short vs long labels
        const isShortLabel = actionLabel.length <= 6; // "Talk", "Use", etc.

        if (isShortLabel) {
            // Centered layout for short labels (keep origin centered)
            this.icon.setOrigin(0.5);
            this.labelText.setOrigin(0.5);
            this.keyText.setOrigin(0.5);

            this.icon.setText(icon);
            this.icon.setPosition(x - 25, y);

            this.labelText.setText(actionLabel);
            this.labelText.setPosition(x + 10, y - 6);

            this.keyText.setText(keyLabel);
            this.keyText.setFontSize(10);
            this.keyText.setPosition(x + 10, y + 8);
        } else {
            // Left-aligned layout for longer labels
            // Keep all elements centered for consistency
            this.icon.setOrigin(0.5);
            this.labelText.setOrigin(0.5);
            this.keyText.setOrigin(0.5);

            // Center the entire content group within the bubble
            // Icon is ~24px, text is ~80px, total content ~110px
            // Offset from bubble center to center the group
            const iconX = x - 35; // Icon left of center
            const textX = x + 5; // Text right of center

            this.icon.setText(icon);
            this.icon.setPosition(iconX, y);

            this.labelText.setText(actionLabel);
            this.labelText.setPosition(textX, y - 6);

            this.keyText.setText(keyLabel);
            this.keyText.setFontSize(10);
            this.keyText.setPosition(textX, y + 8);
        }

        // Show elements
        this.elements.forEach(el => el.setVisible(true));

        // Floating animation
        if (this.floatTween) {
            this.floatTween.stop();
        }

        this.floatTween = this.scene.tweens.add({
            targets: this.elements,
            y: '-=8',
            duration: 1200,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
        });

        // Pulse icon
        if (this.pulseTween) {
            this.pulseTween.stop();
        }

        this.pulseTween = this.scene.tweens.add({
            targets: this.icon,
            scale: 1.2,
            duration: 600,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
        });
    }

    drawBubble(x, y, actionLabel, width = 140) {
        this.bubble.clear();

        // Bubble dimensions
        const height = 42;
        const bubbleX = x - width / 2;
        const bubbleY = y - height / 2;

        // Outer glow layers (cyberpunk effect)
        this.bubble.lineStyle(6, 0x00ffff, 0.15);
        this.bubble.strokeRoundedRect(bubbleX - 4, bubbleY - 4, width + 8, height + 8, 10);

        this.bubble.lineStyle(3, 0x00ffff, 0.25);
        this.bubble.strokeRoundedRect(bubbleX - 2, bubbleY - 2, width + 4, height + 4, 9);

        // Main bubble background with gradient-like effect
        this.bubble.fillStyle(0x0a0a1a, 0.95);
        this.bubble.lineStyle(2, 0x00ffff, 1);
        this.bubble.fillRoundedRect(bubbleX, bubbleY, width, height, 8);
        this.bubble.strokeRoundedRect(bubbleX, bubbleY, width, height, 8);

        // Inner accent border
        this.bubble.lineStyle(1, 0xff00ff, 0.6);
        this.bubble.strokeRoundedRect(bubbleX + 3, bubbleY + 3, width - 6, height - 6, 6);

        // Tail (pointing down to character) with glow
        this.bubble.fillStyle(0x0a0a1a, 0.95);
        this.bubble.lineStyle(2, 0x00ffff, 1);
        this.bubble.fillTriangle(
            x - 8, bubbleY + height,
            x + 8, bubbleY + height,
            x, bubbleY + height + 12
        );
        this.bubble.strokeTriangle(
            x - 8, bubbleY + height,
            x + 8, bubbleY + height,
            x, bubbleY + height + 12
        );

        // Add corner accents (cyberpunk style)
        this.bubble.lineStyle(2, 0x00ff00, 0.8);
        const cornerSize = 8;
        // Top-left corner
        this.bubble.lineBetween(bubbleX, bubbleY + 10, bubbleX, bubbleY);
        this.bubble.lineBetween(bubbleX, bubbleY, bubbleX + 10, bubbleY);
        // Top-right corner
        this.bubble.lineBetween(bubbleX + width, bubbleY + 10, bubbleX + width, bubbleY);
        this.bubble.lineBetween(bubbleX + width, bubbleY, bubbleX + width - 10, bubbleY);
    }

    update() {
        // Update position if target is moving
        if (this.isVisible && this.currentTarget) {
            const x = this.currentTarget.x;
            const y = this.currentTarget.y - (this.currentTarget.displayHeight || this.currentTarget.height || 60) / 2 - 40;

            // Redraw bubble at new position with stored width
            this.drawBubble(x, y, this.labelText.text, this.currentWidth || 140);

            // Note: Text positions will update via tweens
        }
    }

    hide() {
        this.isVisible = false;
        this.currentTarget = null;

        this.elements.forEach(el => el.setVisible(false));

        if (this.floatTween) {
            this.floatTween.stop();
        }

        if (this.pulseTween) {
            this.pulseTween.stop();
            this.icon.setScale(1);
        }

        this.bubble.clear();
    }

    isActive() {
        return this.isVisible;
    }
}
