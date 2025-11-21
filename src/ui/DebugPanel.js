/**
 * DebugPanel - Debug settings and visualization toggles
 */
export default class DebugPanel {
    constructor(scene) {
        this.scene = scene;
        this.isVisible = false;

        // Debug state
        this.collisionDebugOn = false;
        this.maskVisible = false;
        this.contoursOn = false;

        this.create();
    }

    create() {
        const width = 280;
        const height = 200;

        // Position at center of camera viewport (actual screen)
        const cam = this.scene.cameras.main;
        const screenWidth = cam.width;
        const screenHeight = cam.height;
        const x = (screenWidth - width) / 2;
        const y = (screenHeight - height) / 2;

        console.log('📋 Creating DebugPanel at CENTER:', x, y, 'Camera viewport:', screenWidth, 'x', screenHeight);

        // Background panel
        this.panel = this.scene.add.rectangle(x, y, width, height, 0x0a0a1a, 0.95);
        this.panel.setStrokeStyle(2, 0x00ffff);
        this.panel.setOrigin(0, 0);
        this.panel.setScrollFactor(0);
        this.panel.setDepth(4000);
        this.panel.setVisible(false);

        // Title
        this.title = this.scene.add.text(x + 10, y + 10, '⚙️ DEBUG SETTINGS', {
            font: 'bold 12px monospace',
            fill: '#00ffff'
        });
        this.title.setScrollFactor(0);
        this.title.setDepth(4001);
        this.title.setVisible(false);

        // Close button
        this.closeBtn = this.scene.add.text(x + width - 30, y + 10, '[X]', {
            font: 'bold 12px monospace',
            fill: '#ff0000'
        });
        this.closeBtn.setScrollFactor(0);
        this.closeBtn.setDepth(4001);
        this.closeBtn.setVisible(false);
        this.closeBtn.setInteractive({ useHandCursor: true });
        this.closeBtn.on('pointerdown', () => this.hide());

        // Collision Debug checkbox
        const checkbox1Y = y + 50;
        this.createCheckbox(
            x + 20,
            checkbox1Y,
            'Collision Bodies',
            () => this.toggleCollisionDebug()
        );

        // Walkability mask checkbox
        const checkbox2Y = y + 90;
        this.createCheckbox(
            x + 20,
            checkbox2Y,
            'Walkability Mask',
            () => this.toggleWalkabilityMask()
        );

        // Contours checkbox
        const checkbox3Y = y + 130;
        this.createCheckbox(
            x + 20,
            checkbox3Y,
            'Contour Visualization',
            () => this.toggleContours()
        );

        // Info text
        this.infoText = this.scene.add.text(x + 20, y + height - 30, 'Debug visualizations', {
            font: '10px monospace',
            fill: '#888888'
        });
        this.infoText.setScrollFactor(0);
        this.infoText.setDepth(4001);
        this.infoText.setVisible(false);

        console.log('✓ Debug panel created');
    }

    createCheckbox(x, y, label, onClick) {
        // Checkbox background
        const bg = this.scene.add.rectangle(x, y, 16, 16, 0x000000);
        bg.setStrokeStyle(2, 0x00ffff);
        bg.setOrigin(0, 0);
        bg.setScrollFactor(0);
        bg.setDepth(4001);
        bg.setVisible(false);
        bg.setInteractive({ useHandCursor: true });

        // Checkmark (initially hidden)
        const check = this.scene.add.text(x + 8, y + 8, '✓', {
            font: 'bold 14px monospace',
            fill: '#00ff00'
        });
        check.setOrigin(0.5);
        check.setScrollFactor(0);
        check.setDepth(4002);
        check.setVisible(false);

        // Label text
        const labelText = this.scene.add.text(x + 25, y + 2, label, {
            font: '11px monospace',
            fill: '#ffffff'
        });
        labelText.setScrollFactor(0);
        labelText.setDepth(4001);
        labelText.setVisible(false);
        labelText.setInteractive({ useHandCursor: true });

        // Click handler for both checkbox and label
        const handleClick = () => {
            onClick();
            this.updateCheckboxes();
        };

        bg.on('pointerdown', handleClick);
        labelText.on('pointerdown', handleClick);

        // Store references
        if (label.includes('Collision')) {
            this.collisionCheckbox = { bg, check, label: labelText };
        } else if (label.includes('Walkability')) {
            this.maskCheckbox = { bg, check, label: labelText };
        } else if (label.includes('Contour')) {
            this.contoursCheckbox = { bg, check, label: labelText };
        }
    }

    toggleCollisionDebug() {
        if (this.scene.sceneLoader) {
            this.collisionDebugOn = this.scene.sceneLoader.toggleDebug();
            console.log('🔍 Collision debug:', this.collisionDebugOn ? 'ON' : 'OFF');
        }
    }

    toggleWalkabilityMask() {
        this.maskVisible = !this.maskVisible;

        if (this.scene.sceneLoader && this.scene.sceneLoader.maskOverlay) {
            this.scene.sceneLoader.maskOverlay.setVisible(this.maskVisible);
        }

        console.log('🔍 Walkability mask:', this.maskVisible ? 'ON' : 'OFF');
    }

    toggleContours() {
        if (this.scene.sceneLoader) {
            this.contoursOn = this.scene.sceneLoader.toggleContours();
            console.log('🔍 Contours:', this.contoursOn ? 'ON' : 'OFF');
        }
    }

    updateCheckboxes() {
        // Update collision debug checkbox
        if (this.collisionCheckbox) {
            this.collisionCheckbox.check.setVisible(this.collisionDebugOn && this.isVisible);
        }

        // Update walkability mask checkbox
        if (this.maskCheckbox) {
            this.maskCheckbox.check.setVisible(this.maskVisible && this.isVisible);
        }

        // Update contours checkbox
        if (this.contoursCheckbox) {
            this.contoursCheckbox.check.setVisible(this.contoursOn && this.isVisible);
        }
    }

    show() {
        console.log('📋 DebugPanel.show() called');
        this.isVisible = true;

        this.panel.setVisible(true);
        this.title.setVisible(true);
        this.closeBtn.setVisible(true);
        this.infoText.setVisible(true);

        console.log('📋 Panel position:', this.panel.x, this.panel.y, 'Size:', this.panel.width, this.panel.height);
        console.log('📋 Panel depth:', this.panel.depth, 'Visible:', this.panel.visible);

        // Show checkboxes
        if (this.collisionCheckbox) {
            this.collisionCheckbox.bg.setVisible(true);
            this.collisionCheckbox.label.setVisible(true);
        }
        if (this.maskCheckbox) {
            this.maskCheckbox.bg.setVisible(true);
            this.maskCheckbox.label.setVisible(true);
        }
        if (this.contoursCheckbox) {
            this.contoursCheckbox.bg.setVisible(true);
            this.contoursCheckbox.label.setVisible(true);
        }

        this.updateCheckboxes();
        console.log('📋 DebugPanel should now be visible');
    }

    hide() {
        console.log('📋 DebugPanel.hide() called');
        this.isVisible = false;

        this.panel.setVisible(false);
        this.title.setVisible(false);
        this.closeBtn.setVisible(false);
        this.infoText.setVisible(false);

        // Hide checkboxes
        if (this.collisionCheckbox) {
            this.collisionCheckbox.bg.setVisible(false);
            this.collisionCheckbox.check.setVisible(false);
            this.collisionCheckbox.label.setVisible(false);
        }
        if (this.maskCheckbox) {
            this.maskCheckbox.bg.setVisible(false);
            this.maskCheckbox.check.setVisible(false);
            this.maskCheckbox.label.setVisible(false);
        }
        if (this.contoursCheckbox) {
            this.contoursCheckbox.bg.setVisible(false);
            this.contoursCheckbox.check.setVisible(false);
            this.contoursCheckbox.label.setVisible(false);
        }
    }

    toggle() {
        console.log('📋 DebugPanel.toggle() called, current isVisible:', this.isVisible);
        if (this.isVisible) {
            this.hide();
        } else {
            this.show();
        }
    }
}
