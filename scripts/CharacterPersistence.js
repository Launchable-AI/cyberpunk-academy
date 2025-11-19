/**
 * CharacterPersistence - Save and load character creation progress
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class CharacterPersistence {
    constructor() {
        this.charactersDir = path.join(__dirname, '../public/assets/characters');
        this.ensureDirectories();
    }

    ensureDirectories() {
        if (!fs.existsSync(this.charactersDir)) {
            fs.mkdirSync(this.charactersDir, { recursive: true });
        }
    }

    /**
     * Create new character entry
     */
    createCharacter(userPrompt) {
        const characterId = `char_${Date.now()}`;
        const characterDir = path.join(this.charactersDir, characterId);

        // Create directory structure
        fs.mkdirSync(characterDir, { recursive: true });
        fs.mkdirSync(path.join(characterDir, 'variants'), { recursive: true });
        fs.mkdirSync(path.join(characterDir, 'poses'), { recursive: true });
        fs.mkdirSync(path.join(characterDir, 'videos'), { recursive: true });
        fs.mkdirSync(path.join(characterDir, 'frames'), { recursive: true });

        const metadata = {
            id: characterId,
            userPrompt,
            stage: 'created',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            assets: {
                variants: [],
                selectedVariant: null,
                poses: {},
                videos: {},
                frames: {}
            }
        };

        this.saveMetadata(characterId, metadata);

        return { characterId, characterDir, metadata };
    }

    /**
     * Save character metadata
     */
    saveMetadata(characterId, metadata) {
        const metaPath = path.join(this.charactersDir, characterId, 'metadata.json');
        metadata.updatedAt = new Date().toISOString();
        fs.writeFileSync(metaPath, JSON.stringify(metadata, null, 2));
    }

    /**
     * Load character metadata
     */
    loadMetadata(characterId) {
        const metaPath = path.join(this.charactersDir, characterId, 'metadata.json');

        if (!fs.existsSync(metaPath)) {
            return null;
        }

        return JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    }

    /**
     * List all characters
     */
    listCharacters() {
        if (!fs.existsSync(this.charactersDir)) {
            return [];
        }

        const dirs = fs.readdirSync(this.charactersDir);
        const characters = [];

        for (const dir of dirs) {
            if (dir.startsWith('char_')) {
                // Try to load game-ready.json first (finalized characters)
                const gameReadyPath = path.join(this.charactersDir, dir, 'game-ready.json');
                if (fs.existsSync(gameReadyPath)) {
                    try {
                        const gameReady = JSON.parse(fs.readFileSync(gameReadyPath, 'utf8'));
                        characters.push({
                            id: dir,
                            directory: dir,
                            ...gameReady
                        });
                        continue;
                    } catch (e) {
                        console.warn(`Failed to read ${dir}/game-ready.json:`, e.message);
                    }
                }

                // Fallback to metadata.json (in-progress characters)
                const metadata = this.loadMetadata(dir);
                if (metadata) {
                    characters.push({
                        id: dir,
                        directory: dir,
                        ...metadata
                    });
                }
            }
        }

        return characters.sort((a, b) =>
            new Date(b.updatedAt || b.finalizedAt || 0) - new Date(a.updatedAt || a.finalizedAt || 0)
        );
    }

    /**
     * Save variant images
     */
    async saveVariants(characterId, variantUrls, downloadImage) {
        const metadata = this.loadMetadata(characterId);
        const variantDir = path.join(this.charactersDir, characterId, 'variants');

        for (let i = 0; i < variantUrls.length; i++) {
            const url = variantUrls[i];
            const filename = `variant_${i + 1}.png`;
            const filepath = path.join(variantDir, filename);

            await downloadImage(url, filepath);

            metadata.assets.variants.push({
                index: i,
                url,
                localPath: `variants/${filename}`
            });
        }

        metadata.stage = 'variants-saved';
        this.saveMetadata(characterId, metadata);

        return metadata;
    }

    /**
     * Save selected variant
     */
    saveSelectedVariant(characterId, variantIndex) {
        const metadata = this.loadMetadata(characterId);
        metadata.assets.selectedVariant = variantIndex;
        metadata.stage = 'variant-selected';
        this.saveMetadata(characterId, metadata);
    }

    /**
     * Save directional poses
     */
    async savePoses(characterId, poses, downloadImage) {
        const metadata = this.loadMetadata(characterId);
        const posesDir = path.join(this.charactersDir, characterId, 'poses');

        for (const [dir, imageData] of Object.entries(poses)) {
            const filename = `${dir}.png`;
            const filepath = path.join(posesDir, filename);

            // imageData might be URL or base64
            if (imageData.startsWith('data:image')) {
                // Base64 - save directly
                const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '');
                const buffer = Buffer.from(base64Data, 'base64');
                fs.writeFileSync(filepath, buffer);
            } else {
                // URL - download
                await downloadImage(imageData, filepath);
            }

            metadata.assets.poses[dir] = {
                localPath: `poses/${filename}`,
                transparent: true
            };
        }

        metadata.stage = 'poses-saved';
        this.saveMetadata(characterId, metadata);

        return metadata;
    }

    /**
     * Save video for a direction
     */
    async saveVideo(characterId, direction, videoUrl, downloadVideo) {
        const metadata = this.loadMetadata(characterId);
        const videosDir = path.join(this.charactersDir, characterId, 'videos');

        const filename = `${direction}.mp4`;
        const filepath = path.join(videosDir, filename);

        await downloadVideo(videoUrl, filepath);

        metadata.assets.videos[direction] = {
            localPath: `videos/${filename}`,
            url: videoUrl
        };

        // Clear video prediction since it's now complete
        if (metadata.videoPredictions && metadata.videoPredictions[direction]) {
            delete metadata.videoPredictions[direction];
        }

        this.saveMetadata(characterId, metadata);

        return filepath;
    }

    /**
     * Save video prediction URL for polling
     */
    saveVideoPrediction(characterId, direction, predictionUrl) {
        const metadata = this.loadMetadata(characterId);

        if (!metadata.videoPredictions) {
            metadata.videoPredictions = {};
        }

        metadata.videoPredictions[direction] = {
            url: predictionUrl,
            status: 'processing',
            startedAt: new Date().toISOString()
        };

        this.saveMetadata(characterId, metadata);
        return metadata;
    }

    /**
     * Save frame processing metadata
     */
    saveFrameMetadata(characterId, direction, frameCount) {
        const metadata = this.loadMetadata(characterId);

        if (!metadata.assets.frames) {
            metadata.assets.frames = {};
        }

        metadata.assets.frames[direction] = {
            count: frameCount,
            directory: `frames/${direction}`,
            processedAt: new Date().toISOString()
        };

        this.saveMetadata(characterId, metadata);
        return metadata;
    }

    /**
     * Save character portrait
     */
    async savePortrait(characterId, portraitUrl, downloadImage) {
        const metadata = this.loadMetadata(characterId);
        const portraitDir = path.join(this.charactersDir, characterId);

        const filename = 'portrait.png';
        const filepath = path.join(portraitDir, filename);

        await downloadImage(portraitUrl, filepath);

        metadata.assets.portrait = {
            localPath: filename,
            url: portraitUrl
        };

        this.saveMetadata(characterId, metadata);
        return filepath;
    }

    /**
     * Save base sprite
     */
    async saveBaseSprite(characterId, spriteUrl, downloadImage) {
        const metadata = this.loadMetadata(characterId);
        const spriteDir = path.join(this.charactersDir, characterId);

        const filename = 'base_sprite.png';
        const filepath = path.join(spriteDir, filename);

        await downloadImage(spriteUrl, filepath);

        metadata.assets.baseSprite = {
            localPath: filename,
            url: spriteUrl
        };

        this.saveMetadata(characterId, metadata);
        return filepath;
    }

    /**
     * Rename character
     */
    renameCharacter(characterId, newName) {
        const metadata = this.loadMetadata(characterId);

        if (!metadata) {
            return false;
        }

        metadata.userPrompt = newName;
        this.saveMetadata(characterId, metadata);

        console.log(`✓ Renamed ${characterId} to: ${newName}`);
        return true;
    }

    /**
     * Delete character completely
     */
    deleteCharacter(characterId) {
        const characterDir = path.join(this.charactersDir, characterId);

        if (!fs.existsSync(characterDir)) {
            return false;
        }

        // Recursively delete directory
        fs.rmSync(characterDir, { recursive: true, force: true });

        console.log(`✓ Deleted character: ${characterId}`);
        return true;
    }

    /**
     * Get character directory
     */
    getCharacterDir(characterId) {
        return path.join(this.charactersDir, characterId);
    }
}
