/**
 * LoadingScreen - Cyberpunk animated loading overlay
 */
export default class LoadingScreen {
    constructor(scene) {
        this.scene = scene;
        this.elements = [];
        this.isVisible = false;
        this.animations = [];
    }

    create() {
        const width = this.scene.cameras.main.width;
        const height = this.scene.cameras.main.height;

        // Dark overlay background
        this.overlay = this.scene.add.rectangle(
            width / 2,
            height / 2,
            width,
            height,
            0x000000,
            0.95
        );
        this.overlay.setScrollFactor(0);
        this.overlay.setDepth(9000);
        this.overlay.setVisible(false);
        this.overlay.setInteractive(); // Make interactive to block clicks when visible
        this.overlay.disableInteractive(); // Start disabled
        this.elements.push(this.overlay);

        // Animated scan lines
        this.scanlines = this.scene.add.graphics();
        this.scanlines.setScrollFactor(0);
        this.scanlines.setDepth(9001);
        this.scanlines.setVisible(false);
        this.elements.push(this.scanlines);

        // Draw scan lines
        this.scanlines.lineStyle(1, 0x00ffff, 0.15);
        for (let y = 0; y < height; y += 3) {
            this.scanlines.lineBetween(0, y, width, y);
        }

        // Animate scan lines
        this.animations.push(
            this.scene.tweens.add({
                targets: this.scanlines,
                alpha: { from: 0.3, to: 0.6 },
                duration: 1500,
                yoyo: true,
                repeat: -1,
                paused: true
            })
        );

        // Center circle (spinning)
        this.centerCircle = this.scene.add.circle(width / 2, height / 2, 60, 0x000000, 0);
        this.centerCircle.setStrokeStyle(3, 0x00ffff, 1);
        this.centerCircle.setScrollFactor(0);
        this.centerCircle.setDepth(9002);
        this.centerCircle.setVisible(false);
        this.elements.push(this.centerCircle);

        // Outer ring (counter-spinning)
        this.outerRing = this.scene.add.circle(width / 2, height / 2, 80, 0x000000, 0);
        this.outerRing.setStrokeStyle(2, 0xff00ff, 0.8);
        this.outerRing.setScrollFactor(0);
        this.outerRing.setDepth(9002);
        this.outerRing.setVisible(false);
        this.elements.push(this.outerRing);

        // Spinning animations
        this.animations.push(
            this.scene.tweens.add({
                targets: this.centerCircle,
                angle: 360,
                duration: 2000,
                repeat: -1,
                ease: 'Linear',
                paused: true
            })
        );

        this.animations.push(
            this.scene.tweens.add({
                targets: this.outerRing,
                angle: -360,
                duration: 3000,
                repeat: -1,
                ease: 'Linear',
                paused: true
            })
        );

        // Pulsing glow effect
        this.glow = this.scene.add.circle(width / 2, height / 2, 100, 0x00ffff, 0.1);
        this.glow.setScrollFactor(0);
        this.glow.setDepth(9001);
        this.glow.setVisible(false);
        this.glow.setBlendMode(Phaser.BlendModes.ADD);
        this.elements.push(this.glow);

        this.animations.push(
            this.scene.tweens.add({
                targets: this.glow,
                scale: { from: 1, to: 1.3 },
                alpha: { from: 0.1, to: 0.05 },
                duration: 1000,
                yoyo: true,
                repeat: -1,
                paused: true
            })
        );

        // Corner brackets (animated)
        this.createCornerBrackets(width, height);

        // Loading text
        this.loadingText = this.scene.add.text(
            width / 2,
            height / 2 + 100,
            'LOADING',
            {
                font: 'bold 24px monospace',
                fill: '#00ffff',
                stroke: '#000000',
                strokeThickness: 4
            }
        );
        this.loadingText.setOrigin(0.5);
        this.loadingText.setScrollFactor(0);
        this.loadingText.setDepth(9003);
        this.loadingText.setVisible(false);
        this.elements.push(this.loadingText);

        // Animated dots for loading text
        this.animations.push(
            this.scene.time.addEvent({
                delay: 500,
                callback: () => {
                    if (!this.isVisible) return;
                    const dots = this.loadingText.text.split('LOADING')[1] || '';
                    const dotCount = dots.length;
                    this.loadingText.setText('LOADING' + '.'.repeat((dotCount % 3) + 1));
                },
                loop: true,
                paused: true
            })
        );

        // Status text
        this.statusText = this.scene.add.text(
            width / 2,
            height / 2 + 140,
            '',
            {
                font: '14px monospace',
                fill: '#ffff00',
                stroke: '#000000',
                strokeThickness: 2
            }
        );
        this.statusText.setOrigin(0.5);
        this.statusText.setScrollFactor(0);
        this.statusText.setDepth(9003);
        this.statusText.setVisible(false);
        this.elements.push(this.statusText);

        // Binary rain effect (matrix style)
        this.createBinaryRain(width, height);

        console.log('✓ Loading screen created');
    }

    createCornerBrackets(width, height) {
        const bracketSize = 60;
        const offset = 40;
        const thickness = 3;

        // Top-left
        const tl = this.scene.add.graphics();
        tl.lineStyle(thickness, 0x00ffff, 1);
        tl.lineBetween(offset, offset, offset + bracketSize, offset);
        tl.lineBetween(offset, offset, offset, offset + bracketSize);
        tl.setScrollFactor(0);
        tl.setDepth(9002);
        tl.setVisible(false);
        this.elements.push(tl);

        // Top-right
        const tr = this.scene.add.graphics();
        tr.lineStyle(thickness, 0x00ffff, 1);
        tr.lineBetween(width - offset, offset, width - offset - bracketSize, offset);
        tr.lineBetween(width - offset, offset, width - offset, offset + bracketSize);
        tr.setScrollFactor(0);
        tr.setDepth(9002);
        tr.setVisible(false);
        this.elements.push(tr);

        // Bottom-left
        const bl = this.scene.add.graphics();
        bl.lineStyle(thickness, 0x00ffff, 1);
        bl.lineBetween(offset, height - offset, offset + bracketSize, height - offset);
        bl.lineBetween(offset, height - offset, offset, height - offset - bracketSize);
        bl.setScrollFactor(0);
        bl.setDepth(9002);
        bl.setVisible(false);
        this.elements.push(bl);

        // Bottom-right
        const br = this.scene.add.graphics();
        br.lineStyle(thickness, 0x00ffff, 1);
        br.lineBetween(width - offset, height - offset, width - offset - bracketSize, height - offset);
        br.lineBetween(width - offset, height - offset, width - offset, height - offset - bracketSize);
        br.setScrollFactor(0);
        br.setDepth(9002);
        br.setVisible(false);
        this.elements.push(br);

        // Pulse animation for corners
        const corners = [tl, tr, bl, br];
        corners.forEach(corner => {
            this.animations.push(
                this.scene.tweens.add({
                    targets: corner,
                    alpha: { from: 1, to: 0.3 },
                    duration: 1500,
                    yoyo: true,
                    repeat: -1,
                    paused: true
                })
            );
        });
    }

    createBinaryRain(width, height) {
        // Create falling binary digits (matrix style)
        this.binaryRain = [];
        const columns = 15;
        const columnWidth = width / columns;

        for (let i = 0; i < columns; i++) {
            const x = i * columnWidth + columnWidth / 2;
            const text = this.scene.add.text(x, -50, this.getRandomBinary(), {
                font: '12px monospace',
                fill: '#00ff00',
                alpha: 0.4
            });
            text.setScrollFactor(0);
            text.setDepth(9001);
            text.setVisible(false);
            this.elements.push(text);
            this.binaryRain.push(text);

            // Animate falling
            this.animations.push(
                this.scene.tweens.add({
                    targets: text,
                    y: height + 50,
                    duration: 3000 + Math.random() * 2000,
                    repeat: -1,
                    delay: Math.random() * 2000,
                    onRepeat: () => {
                        text.setText(this.getRandomBinary());
                    },
                    paused: true
                })
            );
        }
    }

    getRandomBinary() {
        const length = 5 + Math.floor(Math.random() * 10);
        return Array.from({ length }, () => Math.random() > 0.5 ? '1' : '0').join('\n');
    }

    show(statusMessage = 'Initializing...') {
        if (this.isVisible) return;

        this.isVisible = true;
        this.statusText.setText(statusMessage);

        // Enable interactive overlay to block clicks
        this.overlay.setInteractive();

        // Show all elements
        this.elements.forEach(element => {
            if (element && element.setVisible) {
                element.setVisible(true);
            }
        });

        // Start all animations
        this.animations.forEach(anim => {
            if (anim.paused !== undefined) {
                anim.paused = false;
            }
            if (anim.resume) {
                anim.resume();
            }
        });

        // Fade in animation
        this.overlay.setAlpha(0);
        this.scene.tweens.add({
            targets: this.overlay,
            alpha: 0.95,
            duration: 300,
            ease: 'Power2'
        });

        console.log('Loading screen shown:', statusMessage);
    }

    updateStatus(message) {
        if (this.statusText && this.isVisible) {
            this.statusText.setText(message);
            console.log('Loading status:', message);
        }
    }

    hide() {
        if (!this.isVisible) return;

        // Disable interactive immediately so it doesn't block clicks during fade
        this.overlay.disableInteractive();

        // Fade out animation
        this.scene.tweens.add({
            targets: this.overlay,
            alpha: 0,
            duration: 500,
            ease: 'Power2',
            onComplete: () => {
                this.isVisible = false;

                // Hide all elements
                this.elements.forEach(element => {
                    if (element && element.setVisible) {
                        element.setVisible(false);
                    }
                });

                // Pause all animations
                this.animations.forEach(anim => {
                    if (anim.paused !== undefined) {
                        anim.paused = true;
                    }
                    if (anim.pause) {
                        anim.pause();
                    }
                });

                console.log('Loading screen hidden');
            }
        });
    }

    destroy() {
        // Stop all animations
        this.animations.forEach(anim => {
            if (anim.remove) {
                anim.remove();
            }
        });

        // Destroy all elements
        this.elements.forEach(element => {
            if (element && element.destroy) {
                element.destroy();
            }
        });

        this.elements = [];
        this.animations = [];
    }
}
