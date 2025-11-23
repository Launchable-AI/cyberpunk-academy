/**
 * MissionContextInjector - Injects mission-specific context into NPC system prompts
 * Ensures NPCs are aware of current mission state and can respond appropriately
 */

export class MissionContextInjector {
    constructor() {
        this.missionState = this.load();
    }

    /**
     * Load mission state from localStorage
     */
    load() {
        const saved = localStorage.getItem('hacker_academy_mission_state');
        if (saved) {
            return JSON.parse(saved);
        }
        return {
            currentMission: null,
            completedMissions: [],
            objectiveStates: {}, // missionId -> { objective1: true, objective2: false }
            discoveredItems: [],
            flags: {} // Custom mission flags
        };
    }

    /**
     * Save mission state to localStorage
     */
    save() {
        localStorage.setItem('hacker_academy_mission_state', JSON.stringify(this.missionState));
    }

    /**
     * Get current active mission
     */
    getCurrentMission() {
        return this.missionState.currentMission;
    }

    /**
     * Set current mission
     */
    setCurrentMission(missionId) {
        this.missionState.currentMission = missionId;
        this.save();
    }

    /**
     * Mark objective as complete
     */
    completeObjective(missionId, objectiveId) {
        if (!this.missionState.objectiveStates[missionId]) {
            this.missionState.objectiveStates[missionId] = {};
        }
        this.missionState.objectiveStates[missionId][objectiveId] = true;
        this.save();
        console.log(`✓ Objective complete: ${missionId}.${objectiveId}`);
    }

    /**
     * Check if objective is complete
     */
    isObjectiveComplete(missionId, objectiveId) {
        return this.missionState.objectiveStates[missionId]?.[objectiveId] || false;
    }

    /**
     * Mark mission as complete
     */
    completeMission(missionId) {
        if (!this.missionState.completedMissions.includes(missionId)) {
            this.missionState.completedMissions.push(missionId);
            this.save();
            console.log(`✓ Mission complete: ${missionId}`);
        }
    }

    /**
     * Check if mission is complete
     */
    isMissionComplete(missionId) {
        return this.missionState.completedMissions.includes(missionId);
    }

    /**
     * Add discovered item (password, clue, etc.)
     */
    discoverItem(itemId) {
        if (!this.missionState.discoveredItems.includes(itemId)) {
            this.missionState.discoveredItems.push(itemId);
            this.save();
            console.log(`🔍 Discovered: ${itemId}`);
        }
    }

    /**
     * Check if item discovered
     */
    hasDiscovered(itemId) {
        return this.missionState.discoveredItems.includes(itemId);
    }

    /**
     * Set custom flag
     */
    setFlag(flagName, value) {
        this.missionState.flags[flagName] = value;
        this.save();
    }

    /**
     * Get custom flag
     */
    getFlag(flagName) {
        return this.missionState.flags[flagName];
    }

    /**
     * Get mission context for specific NPC
     * This is the key function that builds context based on mission state
     */
    getMissionContext(npcId, characterData) {
        const contexts = [];

        // Mission 1.1: Vex's Terminal Challenge
        if (npcId === 'vex') {
            const mission11Active = this.getCurrentMission() === 'mission_1_1';
            const foundPassword = this.hasDiscovered('ALPHA_PRIME');
            const completedChallenge = this.isObjectiveComplete('mission_1_1', 'complete_challenge');

            if (mission11Active && !completedChallenge) {
                contexts.push(`
CURRENT MISSION CONTEXT:
You have challenged the player to find a hidden password in your terminal as an initiation test.

The password is "ALPHA_PRIME" hidden in /home/vex/classified/secrets.txt

IMPORTANT:
- If player mentions finding "ALPHA_PRIME" or shows they completed your challenge, congratulate them and welcome them to The Collective
- If they haven't found it yet, give hints about using commands like ls, cd, cat, grep
- Don't just give them the answer - they need to earn it
- This is a test of basic terminal skills (navigation, file reading, searching)`);
            } else if (foundPassword || completedChallenge) {
                contexts.push(`
MISSION STATUS:
The player successfully completed your initiation challenge and found "ALPHA_PRIME". They've proven their basic terminal skills. Welcome them as a member of The Collective and be ready to assign more advanced missions.`);
            }
        }

        // Mission 1.2: Patch's Data Recovery
        if (npcId === 'patch') {
            const mission12Active = this.getCurrentMission() === 'mission_1_2';

            if (mission12Active) {
                contexts.push(`
CURRENT MISSION CONTEXT:
The player is working on recovering deleted files from an ExaCorp data dump. You need them to find the employee database which contains useful credentials.

Guide them to:
- Use find command to locate database files
- Use grep to search for admin accounts
- Extract credential information

The database contains info about Dougie Two-Shoes, an ExaCorp insider who can help The Collective.`);
            }
        }

        // Dougie - Always nervous about helping
        if (npcId === 'dougie') {
            contexts.push(`
YOUR SITUATION:
You're a low-level ExaCorp employee who's secretly helping The Collective. You're terrified of getting caught but want to do the right thing.

- Your terminal password is "password123" (you know it's bad security)
- You have access to ExaCorp's internal systems
- You're constantly worried about being discovered
- The player might ask for access to your terminal or information about ExaCorp`);
        }

        // Combine all contexts
        if (contexts.length === 0) {
            return '';
        }

        return '\n\n' + contexts.join('\n\n');
    }

    /**
     * Inject mission context into a character's system prompt
     */
    injectContext(baseSystemPrompt, npcId, characterData) {
        const missionContext = this.getMissionContext(npcId, characterData);

        if (!missionContext) {
            return baseSystemPrompt;
        }

        // Append mission context to base prompt
        return baseSystemPrompt + missionContext;
    }

    /**
     * Reset mission state (new game)
     */
    reset() {
        this.missionState = {
            currentMission: null,
            completedMissions: [],
            objectiveStates: {},
            discoveredItems: [],
            flags: {}
        };
        this.save();
    }
}

// Singleton instance
export const missionContextInjector = new MissionContextInjector();
