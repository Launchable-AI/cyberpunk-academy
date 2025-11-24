/**
 * ConversationHistory - Persists conversation turns per NPC
 */
export default class ConversationHistory {
    constructor() {
        this.conversations = new Map(); // npcType -> array of {player, npc} messages
        this.load();
    }

    /**
     * Load conversation history from localStorage
     */
    load() {
        const saved = localStorage.getItem('hacker_academy_conversations');
        if (saved) {
            try {
                const data = JSON.parse(saved);
                this.conversations = new Map(Object.entries(data));
                console.log('📚 Loaded conversation history for', this.conversations.size, 'NPCs');
            } catch (error) {
                console.error('Failed to load conversation history:', error);
            }
        }
    }

    /**
     * Save conversation history to localStorage
     */
    save() {
        const data = Object.fromEntries(this.conversations);
        localStorage.setItem('hacker_academy_conversations', JSON.stringify(data));
    }

    /**
     * Add a turn to the conversation
     */
    addTurn(npcType, playerMessage, npcResponse) {
        if (!this.conversations.has(npcType)) {
            this.conversations.set(npcType, []);
        }

        this.conversations.get(npcType).push({
            player: playerMessage,
            npc: npcResponse,
            timestamp: Date.now()
        });

        // Save to localStorage after each turn
        this.save();
    }

    /**
     * Get conversation history for an NPC
     */
    getHistory(npcType) {
        return this.conversations.get(npcType) || [];
    }

    /**
     * Get formatted history for display
     */
    getFormattedHistory(npcType) {
        const history = this.getHistory(npcType);
        return history.map((turn, i) => {
            return `[Turn ${i + 1}]\nYou: ${turn.player}\n${npcType}: ${turn.npc}`;
        }).join('\n\n');
    }

    /**
     * Clear history for an NPC
     */
    clearHistory(npcType) {
        this.conversations.delete(npcType);
        this.save();
        console.log(`🗑️ Cleared conversation history for ${npcType}`);
    }

    /**
     * Clear all history
     */
    clearAll() {
        this.conversations.clear();
        this.save();
    }

    /**
     * Compact conversation history to save space
     * Keeps first 5 and last 20 turns, summarizes the middle
     */
    compactHistory(npcType) {
        const history = this.getHistory(npcType);

        if (history.length <= 30) {
            return; // No need to compact
        }

        console.log(`🗜️ Compacting conversation with ${npcType} (${history.length} turns)`);

        // Keep first 5 turns (important context)
        const beginning = history.slice(0, 5);

        // Keep last 20 turns (recent context)
        const recent = history.slice(-20);

        // Middle section gets summarized
        const middle = history.slice(5, -20);
        const summary = {
            player: `[${middle.length} earlier conversation turns - topics discussed: various]`,
            npc: '[Earlier conversation summarized for brevity]',
            timestamp: middle[0].timestamp,
            isCompacted: true
        };

        // Rebuild history
        this.conversations.set(npcType, [...beginning, summary, ...recent]);
        this.save();

        console.log(`  ✓ Compacted to ${this.conversations.get(npcType).length} turns`);
    }

    /**
     * Auto-compact if conversation gets too long
     */
    autoCompact(npcType) {
        const history = this.getHistory(npcType);
        if (history.length >= 50) {
            this.compactHistory(npcType);
        }
    }
}
