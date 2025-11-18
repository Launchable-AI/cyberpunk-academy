/**
 * QuestUI - Shows quest progress and objectives
 */
export default class QuestUI {
    constructor(scene, questManager) {
        this.scene = scene;
        this.questManager = questManager;

        this.create();
    }

    create() {
        // Position in world space near player
        const player = this.scene.player;
        const panelX = player.x + 120; // To the right of HUD
        const panelY = player.y - 250;

        console.log('Creating Quest UI in world space at:', panelX, panelY);

        // TEST: Bright panel
        this.panel = this.scene.add.rectangle(panelX, panelY, 280, 140, 0x000099, 0.95);
        this.panel.setStrokeStyle(3, 0xff00ff);
        this.panel.setOrigin(0, 0);
        this.panel.setScrollFactor(1); // Follow world
        this.panel.setDepth(2000);

        // Quest title
        this.title = this.scene.add.text(panelX + 10, panelY + 8, '[ MISSION ]', {
            font: 'bold 12px monospace',
            fill: '#ff00ff'
        });
        this.title.setScrollFactor(0);
        this.title.setDepth(151);

        // Quest name
        this.questName = this.scene.add.text(panelX + 10, panelY + 25, 'Neon Liberty Protocol', {
            font: '11px monospace',
            fill: '#ffffff'
        });
        this.questName.setScrollFactor(1);
        this.questName.setDepth(2001);

        // Objective text
        this.objectiveText = this.scene.add.text(panelX + 10, panelY + 45, '', {
            font: '10px monospace',
            fill: '#00ffff',
            wordWrap: { width: 260 }
        });
        this.objectiveText.setScrollFactor(1);
        this.objectiveText.setDepth(2001);

        // Code fragments
        this.codeFragments = this.scene.add.text(panelX + 10, panelY + 90, '', {
            font: 'bold 11px monospace',
            fill: '#00ff00'
        });
        this.codeFragments.setScrollFactor(1);
        this.codeFragments.setDepth(2001);

        // Hints
        this.hints = this.scene.add.text(panelX + 10, panelY + 110, 'Talk to NPCs to gather intel', {
            font: '9px monospace',
            fill: '#ffffff'
        });
        this.hints.setScrollFactor(1);
        this.hints.setDepth(2001);

        this.elements = [this.panel, this.title, this.questName, this.objectiveText, this.codeFragments, this.hints];

        // Hide by default
        this.elements.forEach(el => el.setVisible(false));

        this.updateProgress();
        console.log('✓ Quest UI created (hidden by default)');
    }

    updateProgress() {
        const objective = this.questManager.getCurrentObjective();
        const codewords = this.questManager.getDiscoveredCodewords();

        if (objective) {
            this.objectiveText.setText(objective.description);
        }

        // Show discovered code fragments
        if (codewords.length > 0) {
            this.codeFragments.setText(`Code: ${codewords.join(' ')}`);
        } else {
            this.codeFragments.setText('Code: [ ? ? ? ]');
        }

        // Update hints based on progress
        if (codewords.length === 0) {
            this.hints.setText('Talk to NPCs to gather intel');
        } else if (codewords.length < 3) {
            this.hints.setText(`${3 - codewords.length} more fragment(s) needed`);
        } else {
            this.hints.setText('Return to Dr. Echo with code!');
            this.hints.setFill('#00ff00');
        }
    }

    show() {
        this.elements.forEach(el => el.setVisible(true));
    }

    hide() {
        this.elements.forEach(el => el.setVisible(false));
    }
}
