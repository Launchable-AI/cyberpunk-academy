/**
 * TrustManager - Manages relationship/trust levels with NPCs
 * Stores trust scores in localStorage
 */

export class TrustManager {
    constructor() {
        this.trustData = this.load();
    }

    /**
     * Load trust data from localStorage
     */
    load() {
        const saved = localStorage.getItem('hacker_academy_trust');
        if (saved) {
            return JSON.parse(saved);
        }
        return {}; // npcId -> trust level (0-100)
    }

    /**
     * Save trust data to localStorage
     */
    save() {
        localStorage.setItem('hacker_academy_trust', JSON.stringify(this.trustData));
    }

    /**
     * Get trust level for an NPC
     * @param {string} npcId - NPC identifier (e.g., 'vex', 'dougie')
     * @param {number} defaultTrust - Default trust if not set
     */
    getTrust(npcId, defaultTrust = 30) {
        if (!npcId) return defaultTrust;
        return this.trustData[npcId] !== undefined ? this.trustData[npcId] : defaultTrust;
    }

    /**
     * Set trust level for an NPC
     * @param {string} npcId - NPC identifier
     * @param {number} trust - New trust level (0-100)
     */
    setTrust(npcId, trust) {
        if (!npcId) return;

        // Clamp to 0-100
        this.trustData[npcId] = Math.max(0, Math.min(100, trust));
        this.save();

        console.log(`Trust updated: ${npcId} = ${this.trustData[npcId]}`);
    }

    /**
     * Adjust trust level by a delta amount
     * @param {string} npcId - NPC identifier
     * @param {number} delta - Amount to change (+/-)
     * @param {number} defaultTrust - Default if not set
     * @returns {object} { oldTrust, newTrust, delta }
     */
    adjustTrust(npcId, delta, defaultTrust = 30) {
        if (!npcId) return { oldTrust: defaultTrust, newTrust: defaultTrust, delta: 0 };

        const oldTrust = this.getTrust(npcId, defaultTrust);
        const newTrust = Math.max(0, Math.min(100, oldTrust + delta));
        const actualDelta = newTrust - oldTrust;

        this.setTrust(npcId, newTrust);

        return { oldTrust, newTrust, delta: actualDelta };
    }

    /**
     * Get trust status text
     * @param {number} trust - Trust level (0-100)
     */
    getTrustStatus(trust) {
        if (trust >= 80) return { text: 'Trusted', color: '#00ff00' };
        if (trust >= 60) return { text: 'Friendly', color: '#00ffff' };
        if (trust >= 40) return { text: 'Neutral', color: '#ffff00' };
        if (trust >= 20) return { text: 'Suspicious', color: '#ff8800' };
        return { text: 'Hostile', color: '#ff0000' };
    }

    /**
     * Reset all trust levels (for new game)
     */
    reset() {
        this.trustData = {};
        this.save();
    }

    /**
     * Reset trust for specific NPC
     */
    resetNPC(npcId) {
        if (!npcId) return;
        delete this.trustData[npcId];
        this.save();
    }
}

// Singleton instance
export const trustManager = new TrustManager();
