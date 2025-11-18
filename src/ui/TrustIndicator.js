/**
 * TrustIndicator - Shows current trust level with NPC during conversation
 */
export default class TrustIndicator {
    constructor(scene) {
        this.scene = scene;
        this.container = null;
        this.trustLevel = 0;
        this.maxTrust = 3;
        this.visible = false;

        // UI elements
        this.background = null;
        this.bars = [];
        this.label = null;
        this.npcNameText = null;
    }

    /**
     * Create the trust indicator UI
     */
    create() {
        const x = 20;
        const y = 80; // Below HUD
        const barWidth = 40;
        const barHeight = 12;
        const barGap = 8;

        this.container = this.scene.add.container(x, y);
        this.container.setScrollFactor(0);
        this.container.setDepth(101);
        this.container.setVisible(false);

        // Background panel
        this.background = this.scene.add.rectangle(0, 0, 200, 80, 0x1a1a1a, 0.95);
        this.background.setStrokeStyle(2, 0x00ffff);
        this.background.setOrigin(0, 0);
        this.container.add(this.background);

        // NPC Name
        this.npcNameText = this.scene.add.text(10, 10, 'NPC Name', {
            font: 'bold 14px monospace',
            fill: '#00ffff'
        });
        this.npcNameText.setOrigin(0, 0);
        this.container.add(this.npcNameText);

        // Trust label
        this.label = this.scene.add.text(10, 32, 'TRUST:', {
            font: 'bold 11px monospace',
            fill: '#ffff00'
        });
        this.label.setOrigin(0, 0);
        this.container.add(this.label);

        // Create trust bars
        for (let i = 0; i < this.maxTrust; i++) {
            const barX = 10 + i * (barWidth + barGap);
            const barY = 50;

            // Background bar (empty)
            const bgBar = this.scene.add.rectangle(barX, barY, barWidth, barHeight, 0x333333, 1);
            bgBar.setOrigin(0, 0);
            bgBar.setStrokeStyle(1, 0x666666);

            // Filled bar (trust level)
            const fillBar = this.scene.add.rectangle(barX, barY, barWidth, barHeight, 0x00ff00, 1);
            fillBar.setOrigin(0, 0);
            fillBar.setStrokeStyle(1, 0x00ffff);
            fillBar.setVisible(false);

            // Glow effect for filled bars
            const glow = this.scene.add.rectangle(barX, barY, barWidth, barHeight, 0x00ff00, 0.3);
            glow.setOrigin(0, 0);
            glow.setVisible(false);

            this.container.add(bgBar);
            this.container.add(fillBar);
            this.container.add(glow);

            this.bars.push({ fill: fillBar, glow: glow });
        }

        // Animate glow
        this.scene.tweens.add({
            targets: this.bars.map(b => b.glow),
            alpha: { from: 0.3, to: 0.1 },
            duration: 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    /**
     * Show indicator for specific NPC
     */
    show(npcName, trustLevel = 0) {
        if (!this.container) this.create();

        this.npcNameText.setText(npcName.toUpperCase());
        this.trustLevel = Math.max(0, Math.min(trustLevel, this.maxTrust));
        this.updateBars();

        this.container.setVisible(true);
        this.visible = true;

        // Slide in animation
        this.container.setAlpha(0);
        this.container.setX(-200);
        this.scene.tweens.add({
            targets: this.container,
            x: 20,
            alpha: 1,
            duration: 300,
            ease: 'Power2'
        });
    }

    /**
     * Hide indicator
     */
    hide() {
        if (!this.container) return;

        this.scene.tweens.add({
            targets: this.container,
            x: -200,
            alpha: 0,
            duration: 300,
            ease: 'Power2',
            onComplete: () => {
                this.container.setVisible(false);
                this.visible = false;
            }
        });
    }

    /**
     * Update trust level with animation
     */
    setTrustLevel(newLevel) {
        const oldLevel = this.trustLevel;
        this.trustLevel = Math.max(0, Math.min(newLevel, this.maxTrust));

        if (oldLevel !== this.trustLevel) {
            this.animateTrustChange(oldLevel, this.trustLevel);
        }
    }

    /**
     * Animate trust level change
     */
    animateTrustChange(oldLevel, newLevel) {
        // Update bars with staggered animation
        for (let i = 0; i < this.maxTrust; i++) {
            const shouldBeFilled = i < newLevel;
            const wasFilled = i < oldLevel;

            if (shouldBeFilled && !wasFilled) {
                // Fill animation (trust increased)
                this.scene.time.delayedCall(i * 100, () => {
                    this.bars[i].fill.setVisible(true);
                    this.bars[i].glow.setVisible(true);

                    // Flash effect
                    this.scene.tweens.add({
                        targets: this.bars[i].fill,
                        scaleY: { from: 0, to: 1 },
                        duration: 200,
                        ease: 'Back.easeOut'
                    });

                    // Show notification
                    if (i === newLevel - 1) {
                        this.showTrustChangeEffect('+1', 0x00ff00);
                    }
                });
            } else if (!shouldBeFilled && wasFilled) {
                // Empty animation (trust decreased)
                this.scene.time.delayedCall(i * 100, () => {
                    this.bars[i].fill.setVisible(false);
                    this.bars[i].glow.setVisible(false);

                    // Show notification
                    if (i === oldLevel - 1) {
                        this.showTrustChangeEffect('-1', 0xff0000);
                    }
                });
            }
        }
    }

    /**
     * Show trust change effect
     */
    showTrustChangeEffect(text, color) {
        const effectText = this.scene.add.text(220, 40, text, {
            font: 'bold 20px monospace',
            fill: `#${color.toString(16).padStart(6, '0')}`
        });
        effectText.setOrigin(0.5);
        effectText.setScrollFactor(0);
        effectText.setDepth(102);

        // Animate upward and fade
        this.scene.tweens.add({
            targets: effectText,
            y: 20,
            alpha: 0,
            duration: 1000,
            ease: 'Power2',
            onComplete: () => effectText.destroy()
        });
    }

    /**
     * Update bars to match current trust level
     */
    updateBars() {
        for (let i = 0; i < this.maxTrust; i++) {
            const shouldBeFilled = i < this.trustLevel;
            this.bars[i].fill.setVisible(shouldBeFilled);
            this.bars[i].glow.setVisible(shouldBeFilled);
        }
    }

    /**
     * Get current trust level
     */
    getTrustLevel() {
        return this.trustLevel;
    }

    /**
     * Check if indicator is visible
     */
    isVisible() {
        return this.visible;
    }
}
