/**
 * NeonEffects - Cyberpunk atmospheric effects
 */
export default class NeonEffects {
    /**
     * Add neon glow effect to a game object
     */
    static addNeonGlow(scene, gameObject, color = 0x00ffff, intensity = 2) {
        gameObject.setPipeline('Light2D');
        gameObject.setTint(color);

        // Add subtle pulsing glow animation
        scene.tweens.add({
            targets: gameObject,
            alpha: { from: 0.8, to: 1.0 },
            duration: 1000 + Math.random() * 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        return gameObject;
    }

    /**
     * Create ambient rain particles
     */
    static createRain(scene) {
        // Create a simple particle emitter for rain
        const rain = scene.add.particles(0, 0, 'player-walk-south-0', {
            x: { min: 0, max: scene.cameras.main.width },
            y: -10,
            speedY: { min: 200, max: 400 },
            speedX: { min: -20, max: 20 },
            scale: { min: 0.1, max: 0.3 },
            alpha: { start: 0.3, end: 0 },
            lifespan: 2000,
            frequency: 50,
            tint: 0x4488ff,
            blendMode: 'ADD'
        });

        rain.setScrollFactor(0.3);
        rain.setDepth(1000);

        return rain;
    }

    /**
     * Create neon light beams
     */
    static createLightBeams(scene, x, y, color = 0x00ffff, width = 400, height = 600) {
        const graphics = scene.add.graphics();

        // Create gradient-like light beam
        graphics.fillStyle(color, 0.1);
        graphics.fillRect(x - width / 2, y, width, height);

        graphics.setBlendMode(Phaser.BlendModes.ADD);
        graphics.setDepth(2);
        graphics.setScrollFactor(0.8);

        // Animate the beam
        scene.tweens.add({
            targets: graphics,
            alpha: { from: 0.05, to: 0.15 },
            duration: 2000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        return graphics;
    }

    /**
     * Create holographic scan lines effect
     */
    static createScanLines(scene) {
        const scanLines = scene.add.graphics();
        const width = scene.cameras.main.width;
        const height = scene.cameras.main.height;

        // Draw horizontal scan lines
        scanLines.lineStyle(1, 0x00ffff, 0.1);
        for (let y = 0; y < height; y += 4) {
            scanLines.lineBetween(0, y, width, y);
        }

        scanLines.setScrollFactor(0);
        scanLines.setDepth(999);
        scanLines.setBlendMode(Phaser.BlendModes.ADD);

        // Subtle animation
        scene.tweens.add({
            targets: scanLines,
            alpha: { from: 0.05, to: 0.15 },
            duration: 1000,
            yoyo: true,
            repeat: -1
        });

        return scanLines;
    }

    /**
     * Create atmospheric fog/mist
     */
    static createFog(scene) {
        const fog = scene.add.rectangle(
            scene.cameras.main.width / 2,
            scene.cameras.main.height / 2,
            scene.cameras.main.width * 4,
            scene.cameras.main.height * 4,
            0x1a3a52,
            0.15
        );

        fog.setScrollFactor(0.5);
        fog.setDepth(101);
        fog.setBlendMode(Phaser.BlendModes.MULTIPLY);

        return fog;
    }

    /**
     * Add street light glow pools
     */
    static createStreetLightGlow(scene, x, y, color = 0xff00ff, radius = 100) {
        const glow = scene.add.circle(x, y, radius, color, 0.15);
        glow.setBlendMode(Phaser.BlendModes.ADD);
        glow.setDepth(3);

        // Pulsing animation
        scene.tweens.add({
            targets: glow,
            scale: { from: 0.9, to: 1.1 },
            alpha: { from: 0.1, to: 0.2 },
            duration: 2000 + Math.random() * 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        return glow;
    }

    /**
     * Create neon text sign
     */
    static createNeonText(scene, x, y, text, color = '#00ffff') {
        const neonText = scene.add.text(x, y, text, {
            font: 'bold 24px monospace',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        });

        neonText.setBlendMode(Phaser.BlendModes.ADD);
        neonText.setDepth(50);

        // Flickering effect
        scene.time.addEvent({
            delay: 100 + Math.random() * 200,
            callback: () => {
                neonText.setAlpha(Math.random() > 0.95 ? 0.5 : 1.0);
            },
            loop: true
        });

        return neonText;
    }
}
