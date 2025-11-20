/**
 * StoryManager - Manages story/scenario data and progression
 *
 * A story bundles:
 * - Player character selection
 * - Multiple connected scenes
 * - Scene transitions/exits
 * - Story-specific quests and dialogue
 * - Global story state
 */
export default class StoryManager {
    constructor() {
        this.currentStory = null;
        this.currentSceneId = null;
        this.storyProgress = {}; // Track progress per story
    }

    /**
     * Load all available stories
     */
    loadStories() {
        const storiesJson = localStorage.getItem('hacker-academy-stories');
        return storiesJson ? JSON.parse(storiesJson) : [];
    }

    /**
     * Get a specific story by ID
     */
    getStory(storyId) {
        const stories = this.loadStories();
        return stories.find(s => s.id === storyId);
    }

    /**
     * Save story to localStorage
     */
    saveStory(story) {
        const stories = this.loadStories();
        const existingIndex = stories.findIndex(s => s.id === story.id);

        if (existingIndex >= 0) {
            stories[existingIndex] = story;
        } else {
            stories.push(story);
        }

        localStorage.setItem('hacker-academy-stories', JSON.stringify(stories));
        console.log('✓ Story saved:', story.name);
    }

    /**
     * Delete a story
     */
    deleteStory(storyId) {
        const stories = this.loadStories();
        const filtered = stories.filter(s => s.id !== storyId);
        localStorage.setItem('hacker-academy-stories', JSON.stringify(filtered));
        console.log('✓ Story deleted:', storyId);
    }

    /**
     * Load a story for playing
     */
    loadStoryForPlay(storyId) {
        const story = this.getStory(storyId);
        if (!story) {
            console.error('Story not found:', storyId);
            return null;
        }

        this.currentStory = story;
        this.currentSceneId = story.playerCharacter?.startingScene || story.scenes[0]?.id;

        // Load story progress
        const progressJson = localStorage.getItem(`story-progress-${storyId}`);
        this.storyProgress = progressJson ? JSON.parse(progressJson) : {
            currentScene: this.currentSceneId,
            visitedScenes: [],
            globalFlags: {},
            questProgress: {}
        };

        console.log('✓ Story loaded for play:', story.name);
        return story;
    }

    /**
     * Get current scene data
     */
    getCurrentScene() {
        if (!this.currentStory) return null;
        return this.currentStory.scenes.find(s => s.id === this.currentSceneId);
    }

    /**
     * Transition to a different scene
     */
    transitionToScene(sceneId) {
        if (!this.currentStory) return false;

        const targetScene = this.currentStory.scenes.find(s => s.id === sceneId);
        if (!targetScene) {
            console.error('Scene not found:', sceneId);
            return false;
        }

        this.currentSceneId = sceneId;

        // Track visited scenes
        if (!this.storyProgress.visitedScenes.includes(sceneId)) {
            this.storyProgress.visitedScenes.push(sceneId);
        }

        this.saveProgress();
        console.log('✓ Transitioning to scene:', targetScene.name);
        return true;
    }

    /**
     * Save story progress
     */
    saveProgress() {
        if (!this.currentStory) return;

        this.storyProgress.currentScene = this.currentSceneId;
        localStorage.setItem(
            `story-progress-${this.currentStory.id}`,
            JSON.stringify(this.storyProgress)
        );
    }

    /**
     * Set global story flag
     */
    setFlag(key, value) {
        this.storyProgress.globalFlags[key] = value;
        this.saveProgress();
    }

    /**
     * Get global story flag
     */
    getFlag(key) {
        return this.storyProgress.globalFlags[key];
    }

    /**
     * Create a new empty story
     */
    static createNewStory(name, description = '') {
        return {
            id: `story-${Date.now()}`,
            name: name,
            description: description,
            version: '1.0',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),

            // Player configuration
            playerCharacter: {
                characterId: null,  // ID of character from character creator
                startingScene: null,
                startingPosition: { x: 320, y: 240 }
            },

            // Scenes in this story
            scenes: [],

            // World navigation (for future: world map, fast travel, etc.)
            worldMap: {
                type: 'linear', // or 'open-world', 'hub', etc.
                connections: []
            },

            // Story-specific content
            quests: [],
            dialogue: {},
            globalFlags: {},

            // Victory condition (detective game mechanic)
            victoryCondition: {
                enabled: false,
                targetNPC: null,  // NPC ID or characterId
                requiredPhrase: '',
                matchType: 'contains',  // 'exact', 'contains', 'keywords'
                caseSensitive: false,
                victoryMessage: 'You solved the mystery!',
                defeatMessage: null  // Optional: failure condition
            },

            // Narrative premise
            narrative: {
                premise: '',
                goal: '',
                mysteryDescription: ''
            }
        };
    }

    /**
     * Add scene to story
     */
    addSceneToStory(storyId, sceneData) {
        const story = this.getStory(storyId);
        if (!story) return false;

        // Convert scene library format to story scene format
        const storyScene = {
            id: sceneData.id,
            name: sceneData.name,
            imageUrl: sceneData.data.scene.url,
            maskUrl: sceneData.data.maskUrl,
            width: sceneData.data.scene.width,
            height: sceneData.data.scene.height,
            spawnPoint: sceneData.data.spawnPoint,
            characters: sceneData.data.characters || [],
            exits: sceneData.data.exits || [], // Scene connections
            walkability: sceneData.data.walkability,
            grid: sceneData.data.grid
        };

        story.scenes.push(storyScene);
        story.updatedAt = new Date().toISOString();
        this.saveStory(story);

        console.log('✓ Scene added to story:', sceneData.name);
        return true;
    }
}
