/**
 * ConversationHistoryUI - Shows chat history with profile pics
 */
export default class ConversationHistoryUI {
    constructor(scene) {
        this.scene = scene;
        this.messages = [];
        this.maxVisible = 2; // Show last 2 messages
        this.messageElements = [];

        this.create();
    }

    create() {
        // Create container for chat history
        this.container = [];
    }

    /**
     * Add a message to the history
     */
    addMessage(text, characterName, portraitKey, isPlayer = false) {
        this.messages.push({
            text,
            characterName,
            portraitKey,
            isPlayer,
            timestamp: Date.now()
        });

        // Keep only last 10 messages
        if (this.messages.length > 10) {
            this.messages = this.messages.slice(-10);
        }

        this.render();
    }

    /**
     * Render the visible messages
     */
    render() {
        // Clear old elements
        this.messageElements.forEach(el => el.destroy());
        this.messageElements = [];

        const player = this.scene.player;
        if (!player) return;

        // Show last N messages
        const visibleMessages = this.messages.slice(-this.maxVisible);
        const messageHeight = 80;
        const startY = player.y - 350; // Above player

        visibleMessages.forEach((msg, index) => {
            const y = startY + (index * (messageHeight + 10));
            const x = player.x - 300;

            this.renderMessage(msg, x, y);
        });
    }

    /**
     * Render a single message bubble
     */
    renderMessage(msg, x, y) {
        const isLeft = !msg.isPlayer; // NPC on left, player on right

        const bubbleX = isLeft ? x : x + 200;
        const portraitX = isLeft ? bubbleX - 50 : bubbleX + 450;

        // Message bubble background
        const bubble = this.scene.add.rectangle(bubbleX, y, 400, 70, 0x000000, 0.9);
        bubble.setStrokeStyle(2, isLeft ? 0xff00ff : 0x00ffff);
        bubble.setOrigin(0, 0);
        bubble.setDepth(900);
        this.messageElements.push(bubble);

        // Portrait (small)
        const portrait = this.scene.add.image(portraitX, y + 35, msg.portraitKey);
        portrait.setDisplaySize(60, 60);
        portrait.setDepth(901);
        this.messageElements.push(portrait);

        // Name label
        const nameLabel = this.scene.add.text(bubbleX + 10, y + 5, msg.characterName.toUpperCase(), {
            font: 'bold 12px monospace',
            fill: isLeft ? '#ff00ff' : '#00ffff'
        });
        nameLabel.setDepth(901);
        this.messageElements.push(nameLabel);

        // Message text
        const messageText = this.scene.add.text(bubbleX + 10, y + 25, msg.text, {
            font: '13px monospace',
            fill: '#ffffff',
            wordWrap: { width: 380 }
        });
        messageText.setDepth(901);
        this.messageElements.push(messageText);
    }

    /**
     * Clear all messages
     */
    clear() {
        this.messages = [];
        this.messageElements.forEach(el => el.destroy());
        this.messageElements = [];
    }

    /**
     * Show/hide the history
     */
    setVisible(visible) {
        this.messageElements.forEach(el => el.setVisible(visible));
    }
}
