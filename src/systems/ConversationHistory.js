/**
 * ConversationHistory - Persists conversation turns per NPC
 */
export default class ConversationHistory {
    constructor() {
        this.conversations = new Map(); // npcType -> array of {player, npc} messages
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
    }

    /**
     * Clear all history
     */
    clearAll() {
        this.conversations.clear();
    }
}
