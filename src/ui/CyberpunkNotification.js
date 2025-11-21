/**
 * CyberpunkNotification - Stylish on-screen notifications
 */
export default class CyberpunkNotification {
    constructor(scene) {
        this.scene = scene;
        this.activeNotifications = [];
    }

    /**
     * Show a cyberpunk-themed notification
     */
    show(message, duration = 3000, type = 'info') {
        const player = this.scene.player;
        if (!player) return;

        // Position at top of screen (world space)
        const x = player.x;
        const y = player.y - 220;

        // Choose colors based on type
        const colors = {
            info: { bg: 0x001a33, border: 0x00ffff, text: '#00ffff' },
            success: { bg: 0x001a00, border: 0x00ff00, text: '#00ff00' },
            warning: { bg: 0x331a00, border: 0xffaa00, text: '#ffaa00' },
            error: { bg: 0x330000, border: 0xff0000, text: '#ff0000' }
        };

        const style = colors[type] || colors.info;

        // Background with glow effect
        const bg = this.scene.add.rectangle(x, y, 400, 50, style.bg, 0.9);
        bg.setStrokeStyle(2, style.border);
        bg.setDepth(4000);

        // Animated scanline effect
        const scanline = this.scene.add.graphics();
        scanline.setDepth(4001);
        this.animateScanline(scanline, x, y, 400, 50, style.border);

        // Icon/symbol
        const icon = this.getIcon(type);
        const iconText = this.scene.add.text(x - 185, y, icon, {
            font: 'bold 20px monospace',
            fill: style.text
        });
        iconText.setOrigin(0, 0.5);
        iconText.setDepth(4002);

        // Message text
        const text = this.scene.add.text(x - 150, y, message, {
            font: 'bold 12px monospace',
            fill: style.text,
            wordWrap: { width: 330 },
            align: 'left'
        });
        text.setOrigin(0, 0.5);
        text.setDepth(4002);

        // Glitch effect on appear
        this.scene.tweens.add({
            targets: [bg, text, iconText],
            alpha: { from: 0, to: 1 },
            duration: 200,
            ease: 'Power2'
        });

        // Slide in from top
        const startY = y - 30;
        bg.setY(startY);
        text.setY(startY);
        iconText.setY(startY);

        this.scene.tweens.add({
            targets: [bg, text, iconText, scanline],
            y: y,
            duration: 300,
            ease: 'Back.easeOut'
        });

        // Store for cleanup
        const notification = { bg, text, iconText, scanline };
        this.activeNotifications.push(notification);

        // Auto-dismiss after duration
        this.scene.time.delayedCall(duration, () => {
            this.dismiss(notification);
        });

        return notification;
    }

    animateScanline(graphics, x, y, width, height, color) {
        let offset = 0;

        const timerEvent = this.scene.time.addEvent({
            delay: 100,
            callback: () => {
                if (!graphics || !graphics.scene) {
                    // Graphics destroyed, stop the timer
                    timerEvent.remove();
                    return;
                }
                graphics.clear();
                graphics.lineStyle(1, color, 0.3);

                for (let i = 0; i < 5; i++) {
                    const lineY = y - height/2 + ((offset + i * 10) % height);
                    graphics.lineBetween(x - width/2, lineY, x + width/2, lineY);
                }

                offset = (offset + 2) % height;
            },
            loop: true
        });

        // Store timer on graphics object so it can be cleaned up
        graphics.scanlineTimer = timerEvent;
    }

    getIcon(type) {
        const icons = {
            info: '◆',
            success: '✓',
            warning: '⚠',
            error: '✕',
            loading: '◎'
        };
        return icons[type] || '◆';
    }

    dismiss(notification) {
        // Fade out and remove
        this.scene.tweens.add({
            targets: [notification.bg, notification.text, notification.iconText, notification.scanline],
            alpha: 0,
            y: '-=20',
            duration: 300,
            ease: 'Power2',
            onComplete: () => {
                notification.bg.destroy();
                notification.text.destroy();
                notification.iconText.destroy();

                // Stop scanline timer before destroying
                if (notification.scanline.scanlineTimer) {
                    notification.scanline.scanlineTimer.remove();
                }
                notification.scanline.destroy();

                // Remove from active list
                const index = this.activeNotifications.indexOf(notification);
                if (index > -1) {
                    this.activeNotifications.splice(index, 1);
                }
            }
        });
    }

    /**
     * Show loading notification with progress
     */
    showLoading(message) {
        return this.show(`◎ ${message}`, 60000, 'loading'); // Long duration for loading
    }

    /**
     * Dismiss a specific notification
     */
    dismissNotification(notification) {
        if (notification) {
            this.dismiss(notification);
        }
    }
}
