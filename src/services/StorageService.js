/**
 * StorageService - Handles persistent storage of scenes and worlds
 * Migrates from localStorage to file-based storage via backend API
 */
export default class StorageService {
    constructor() {
        // Get base URL without /api/chat suffix
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api/chat';
        this.apiEndpoint = apiUrl.replace('/api/chat', '');
        this.migrated = false;
        console.log('StorageService using endpoint:', this.apiEndpoint);
    }

    /**
     * Get all scenes
     * @returns {Promise<Array>} Array of scene objects
     */
    async getScenes() {
        try {
            // Auto-migrate from localStorage on first call
            if (!this.migrated) {
                await this.migrateScenes();
            }

            const response = await fetch(`${this.apiEndpoint}/api/scenes`);
            if (!response.ok) {
                throw new Error(`Failed to load scenes: ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error('Failed to load scenes from server:', error);
            // Fallback to localStorage
            return JSON.parse(localStorage.getItem('hacker-academy-scenes') || '[]');
        }
    }

    /**
     * Save a scene
     * @param {Object} scene - Scene object with id
     * @returns {Promise<Object>} Result with success status
     */
    async saveScene(scene) {
        try {
            const response = await fetch(`${this.apiEndpoint}/api/scenes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(scene)
            });

            if (!response.ok) {
                throw new Error(`Failed to save scene: ${response.status}`);
            }

            console.log(`✓ Scene saved to disk: ${scene.id}`);
            return await response.json();
        } catch (error) {
            console.error('Failed to save scene to server:', error);
            // Fallback to localStorage
            const scenes = JSON.parse(localStorage.getItem('hacker-academy-scenes') || '[]');
            const existing = scenes.findIndex(s => s.id === scene.id);
            if (existing >= 0) {
                scenes[existing] = scene;
            } else {
                scenes.push(scene);
            }
            localStorage.setItem('hacker-academy-scenes', JSON.stringify(scenes));
            return { success: true, id: scene.id, fallback: true };
        }
    }

    /**
     * Delete a scene
     * @param {string} sceneId - Scene ID to delete
     * @returns {Promise<Object>} Result with success status
     */
    async deleteScene(sceneId) {
        try {
            const response = await fetch(`${this.apiEndpoint}/api/scenes/${sceneId}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                throw new Error(`Failed to delete scene: ${response.status}`);
            }

            console.log(`✓ Scene deleted from disk: ${sceneId}`);
            return await response.json();
        } catch (error) {
            console.error('Failed to delete scene from server:', error);
            // Fallback to localStorage
            const scenes = JSON.parse(localStorage.getItem('hacker-academy-scenes') || '[]');
            const filtered = scenes.filter(s => s.id !== sceneId);
            localStorage.setItem('hacker-academy-scenes', JSON.stringify(filtered));
            return { success: true, fallback: true };
        }
    }

    /**
     * Get all worlds
     * @returns {Promise<Array>} Array of world objects
     */
    async getWorlds() {
        try {
            // Auto-migrate from localStorage on first call
            if (!this.migrated) {
                await this.migrateWorlds();
            }

            const response = await fetch(`${this.apiEndpoint}/api/worlds`);
            if (!response.ok) {
                throw new Error(`Failed to load worlds: ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error('Failed to load worlds from server:', error);
            // Fallback to localStorage
            return JSON.parse(localStorage.getItem('hacker-academy-worlds') || '[]');
        }
    }

    /**
     * Save a world
     * @param {Object} world - World object with id
     * @returns {Promise<Object>} Result with success status
     */
    async saveWorld(world) {
        try {
            const response = await fetch(`${this.apiEndpoint}/api/worlds`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(world)
            });

            if (!response.ok) {
                throw new Error(`Failed to save world: ${response.status}`);
            }

            console.log(`✓ World saved to disk: ${world.id}`);
            return await response.json();
        } catch (error) {
            console.error('Failed to save world to server:', error);
            // Fallback to localStorage
            const worlds = JSON.parse(localStorage.getItem('hacker-academy-worlds') || '[]');
            const existing = worlds.findIndex(w => w.id === world.id);
            if (existing >= 0) {
                worlds[existing] = world;
            } else {
                worlds.push(world);
            }
            localStorage.setItem('hacker-academy-worlds', JSON.stringify(worlds));
            return { success: true, id: world.id, fallback: true };
        }
    }

    /**
     * Delete a world
     * @param {string} worldId - World ID to delete
     * @returns {Promise<Object>} Result with success status
     */
    async deleteWorld(worldId) {
        try {
            const response = await fetch(`${this.apiEndpoint}/api/worlds/${worldId}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                throw new Error(`Failed to delete world: ${response.status}`);
            }

            console.log(`✓ World deleted from disk: ${worldId}`);
            return await response.json();
        } catch (error) {
            console.error('Failed to delete world from server:', error);
            // Fallback to localStorage
            const worlds = JSON.parse(localStorage.getItem('hacker-academy-worlds') || '[]');
            const filtered = worlds.filter(w => w.id !== worldId);
            localStorage.setItem('hacker-academy-worlds', JSON.stringify(filtered));
            return { success: true, fallback: true };
        }
    }

    /**
     * Migrate scenes from localStorage to file storage
     * @private
     */
    async migrateScenes() {
        try {
            const localScenes = localStorage.getItem('hacker-academy-scenes');
            if (!localScenes) {
                this.migrated = true;
                return;
            }

            const scenes = JSON.parse(localScenes);
            if (scenes.length === 0) {
                this.migrated = true;
                return;
            }

            console.log(`📦 Migrating ${scenes.length} scenes from localStorage to disk...`);

            // Save each scene to the server
            for (const scene of scenes) {
                await this.saveScene(scene);
            }

            console.log(`✓ Migration complete: ${scenes.length} scenes saved to disk`);
            console.log('  localStorage data is still available as backup');

            this.migrated = true;
        } catch (error) {
            console.error('Scene migration failed:', error);
            this.migrated = true; // Don't retry on every call
        }
    }

    /**
     * Migrate worlds from localStorage to file storage
     * @private
     */
    async migrateWorlds() {
        try {
            const localWorlds = localStorage.getItem('hacker-academy-worlds');
            if (!localWorlds) {
                this.migrated = true;
                return;
            }

            const worlds = JSON.parse(localWorlds);
            if (worlds.length === 0) {
                this.migrated = true;
                return;
            }

            console.log(`📦 Migrating ${worlds.length} worlds from localStorage to disk...`);

            // Save each world to the server
            for (const world of worlds) {
                await this.saveWorld(world);
            }

            console.log(`✓ Migration complete: ${worlds.length} worlds saved to disk`);
            console.log('  localStorage data is still available as backup');

            this.migrated = true;
        } catch (error) {
            console.error('World migration failed:', error);
            this.migrated = true; // Don't retry on every call
        }
    }
}

// Singleton instance
export const storageService = new StorageService();
