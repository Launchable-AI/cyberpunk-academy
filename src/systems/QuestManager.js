import MysteryData from '../data/MysteryQuest.js';

/**
 * QuestManager - Tracks mystery quest progress
 */
export default class QuestManager {
    constructor(scene) {
        this.scene = scene;
        this.questData = JSON.parse(JSON.stringify(MysteryData)); // Deep copy
        this.discoveredCodewords = new Set();
        this.questLog = [];
    }

    /**
     * Check if player said the secret phrase
     */
    checkSecretPhrase(userInput) {
        const normalized = userInput.toUpperCase().trim();
        const secretPhrase = this.questData.secretPhrase;

        if (normalized === secretPhrase || normalized.includes(secretPhrase)) {
            return true;
        }

        return false;
    }

    /**
     * Add a discovered codeword
     */
    discoverCodeword(codeword, characterId) {
        if (!this.discoveredCodewords.has(codeword)) {
            this.discoveredCodewords.add(codeword);

            this.addToLog(`Discovered code fragment: ${codeword}`);

            // Update quest progress
            const gatherStep = this.questData.questSteps.find(s => s.id === 'gather-codewords');
            if (gatherStep) {
                gatherStep.progress = this.discoveredCodewords.size;
                if (gatherStep.progress >= gatherStep.required) {
                    gatherStep.complete = true;
                    this.addToLog('All code fragments collected! Return to Dr. Echo');
                }
            }

            return true;
        }

        return false;
    }

    /**
     * Get character data
     */
    getCharacter(characterId) {
        return this.questData.characters[characterId];
    }

    /**
     * Update character quest flag
     */
    setCharacterFlag(characterId, flagName, value) {
        const character = this.getCharacter(characterId);
        if (character && character.questFlags) {
            character.questFlags[flagName] = value;
        }
    }

    /**
     * Get character flag
     */
    getCharacterFlag(characterId, flagName) {
        const character = this.getCharacter(characterId);
        return character?.questFlags?.[flagName] || false;
    }

    /**
     * Increment character trust level
     */
    increaseTrust(characterId) {
        const character = this.getCharacter(characterId);
        if (character && character.questFlags.hasOwnProperty('trustLevel')) {
            character.questFlags.trustLevel = Math.min(
                character.questFlags.trustLevel + 1,
                3
            );
            return character.questFlags.trustLevel;
        }
        return 0;
    }

    /**
     * Check if all codewords collected
     */
    hasAllCodewords() {
        return this.discoveredCodewords.size >= 3;
    }

    /**
     * Complete the quest
     */
    completeQuest() {
        const deliverStep = this.questData.questSteps.find(s => s.id === 'deliver-code');
        if (deliverStep) {
            deliverStep.complete = true;
        }

        this.addToLog('QUEST COMPLETE: The Neon Liberty Protocol activated!');
        return true;
    }

    /**
     * Add to quest log
     */
    addToLog(message) {
        this.questLog.push({
            message,
            timestamp: Date.now()
        });
        console.log(`[QUEST] ${message}`);
    }

    /**
     * Get current quest objective
     */
    getCurrentObjective() {
        for (let step of this.questData.questSteps) {
            if (!step.complete) {
                return step;
            }
        }
        return null;
    }

    /**
     * Get discovered codewords as array
     */
    getDiscoveredCodewords() {
        return Array.from(this.discoveredCodewords);
    }
}
