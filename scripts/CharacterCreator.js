/**
 * CharacterCreator - Multi-stage character creation pipeline
 * Stages 1-3: Prompt → Transform → Generate 4 Variants
 */

import Replicate from 'replicate';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import https from 'https';
import { fileURLToPath } from 'url';
import { pipeline } from 'stream/promises';
import sharp from 'sharp';
import { CharacterPersistence } from './CharacterPersistence.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env.local') });

export class CharacterCreator {
    constructor() {
        this.replicate = new Replicate({
            auth: process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN
        });
        this.openrouterKey = process.env.OPENROUTER_API_KEY;
        this.sessionId = null;
        this.sessionData = null;
        this.persistence = new CharacterPersistence();
        this.currentCharacterId = null;
    }

    /**
     * Stage 1-3: Create character variants from prompt
     */
    async createVariants(userPrompt, count = 4, existingCharacterId = null, providedSpritePrompt = null) {
        // Create or load character
        if (existingCharacterId) {
            this.currentCharacterId = existingCharacterId;
            console.log(`\n📂 Loading existing character: ${existingCharacterId}`);
        } else {
            const char = this.persistence.createCharacter(userPrompt);
            this.currentCharacterId = char.characterId;
            console.log(`\n🎨 Created new character: ${this.currentCharacterId}`);
        }

        this.sessionId = Date.now();
        console.log(`   Session: ${this.sessionId}`);
        console.log(`   Prompt: "${userPrompt}"\n`);

        this.sessionData = {
            id: this.sessionId,
            userPrompt,
            startTime: new Date().toISOString(),
            stages: []
        };

        // Stage 1: Input captured
        console.log('📝 Stage 1: User Input');
        console.log(`   Original: "${userPrompt}"`);

        // Stage 2: Transform prompt (skip if sprite prompt provided)
        let transformed;
        if (providedSpritePrompt) {
            console.log('\n✓ Using provided sprite prompt (skipping transformation)');
            transformed = {
                conceptPrompt: userPrompt,
                spritePrompt: providedSpritePrompt
            };
        } else {
            console.log('\n🔄 Stage 2: Prompt Transformation');
            transformed = await this.transformPrompt(userPrompt);
            console.log(`   Concept: "${transformed.conceptPrompt.substring(0, 80)}..."`);
            console.log(`   Sprite: "${transformed.spritePrompt.substring(0, 80)}..."`);
        }

        if (this.sessionData) {
            this.sessionData.stages.push({
                stage: 'transform',
                input: userPrompt,
                output: transformed,
                timestamp: new Date().toISOString()
            });
        }

        // Stage 3: Create variant prompts, then generate
        console.log(`\n🖼️  Stage 3: Creating ${count} Variant Prompts`);
        const variantPrompts = await this.createVariantPrompts(transformed.spritePrompt, count);

        console.log(`\n🖼️  Generating ${count} Variants from different prompts`);
        const variants = await this.generateImageVariants(variantPrompts);

        if (this.sessionData) {
            this.sessionData.stages.push({
                stage: 'variants',
                count: variants.length,
                variants: variants.map(v => ({ url: v })),
                timestamp: new Date().toISOString()
            });
        }

        console.log(`\n✓ Generated ${variants.length} variants`);
        variants.forEach((url, i) => {
            console.log(`   Variant ${i + 1} FULL URL: ${url}`);
        });

        // Save variants to disk
        console.log(`\n💾 Saving variants to character ${this.currentCharacterId}...`);
        await this.persistence.saveVariants(this.currentCharacterId, variants, this.downloadImage.bind(this));

        // Also save prompts to metadata
        const metadata = this.persistence.loadMetadata(this.currentCharacterId);
        metadata.prompts = {
            concept: transformed.conceptPrompt,
            sprite: transformed.spritePrompt,
            variants: variantPrompts
        };
        this.persistence.saveMetadata(this.currentCharacterId, metadata);

        return {
            characterId: this.currentCharacterId,
            sessionId: this.sessionId,
            userPrompt,
            conceptPrompt: transformed.conceptPrompt,
            spritePrompt: transformed.spritePrompt,
            variants
        };
    }

    /**
     * Stage 2: Transform user prompt into sprite-optimized prompts
     */
    async transformPrompt(userPrompt) {
        console.log('🔍 Using API key:', this.openrouterKey?.substring(0, 15) + '...');
        console.log('🔍 API key present:', !!this.openrouterKey);

        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.openrouterKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'anthropic/claude-3.5-sonnet',
                messages: [{
                    role: 'user',
                    content: `Transform this character description into two specialized prompts:

User input: "${userPrompt}"

Create:
1. CONCEPT PROMPT: Detailed character concept art description (for initial design exploration)
2. SPRITE PROMPT: Top-down 2D game sprite description (for actual sprite generation)

IMPORTANT: Use ONLY positive language. Do NOT use words like "NO", "NOT", "without", "avoid".
Describe what you WANT, not what you don't want.

Guidelines (POSITIVE DESCRIPTIONS ONLY):
- Concept: Detailed character art for design reference
- Sprite: Create a clean pixel art game sprite suitable for top-down gameplay
- Sprite: Start with "pixel art sprite of [character]"
- Sprite: Include "front view, face visible"
- Sprite: Specify "arms straight down at sides, relaxed natural standing"
- Sprite: Include "hands at hip level, relaxed and ready for walking animation"
- Sprite: Specify "symmetrical centered design on white background"
- Sprite: Include "retro 16-bit style, clean pixel art, simple colors"
- Add "cyberpunk" aesthetic if not specified

Key elements FOR sprite:
✓ High angle view from above (bird's eye perspective)
✓ Character seen from top-down angle
✓ Arms straight down touching sides of body
✓ Hands empty, resting at sides
✓ Symmetrical standing pose
✓ White background only
✓ Pixel art style

Example sprite prompt:
"pixel art sprite of [character], high angle view from above, top-down perspective,
character seen from above, arms straight down at sides, hands empty and resting,
neutral standing pose, symmetrical, white background,
16-bit pixel art, clean simple design, cyberpunk, 48x48"

Return ONLY valid JSON:
{
  "concept": "detailed concept art prompt",
  "sprite": "PIXEL ART sprite prompt starting with 'pixel art sprite' and including 'facing down'"
}`
                }],
                temperature: 0.7
            })
        });

        console.log('🔍 Transform Response status:', response.status);
        console.log('🔍 Transform Response headers:', Object.fromEntries(response.headers.entries()));

        if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ Transform API Error:', errorText);
            throw new Error(`Prompt transform failed: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        const content = data.choices[0].message.content;

        // Extract JSON
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Could not extract JSON from transform response');
        }

        const result = JSON.parse(jsonMatch[0]);

        return {
            conceptPrompt: result.concept,
            spritePrompt: result.sprite
        };
    }

    /**
     * Create 4 different variant prompts for variety
     */
    async createVariantPrompts(basePrompt, count) {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.openrouterKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'anthropic/claude-3-haiku',  // Fast and cheap for variations
                messages: [{
                    role: 'user',
                    content: `Create ${count} different variations of this sprite prompt for visual variety:

Base prompt: "${basePrompt}"

Generate ${count} variants with different:
- Hair color/style
- Outfit color scheme
- Small design details
- Cyberpunk aesthetic variations

Keep SAME structure: high angle, arms down, white background, pixel art style.
Only vary the visual design elements.

Return ONLY valid JSON array:
["variant 1 full prompt", "variant 2 full prompt", "variant 3 full prompt", "variant 4 full prompt"]`
                }],
                temperature: 0.8
            })
        });

        if (!response.ok) {
            console.warn('   Variant prompt creation failed, using base prompt for all');
            return Array(count).fill(basePrompt);
        }

        const data = await response.json();
        const content = data.choices[0].message.content;

        try {
            const jsonMatch = content.match(/\[[\s\S]*\]/);
            const prompts = JSON.parse(jsonMatch[0]);

            prompts.forEach((p, i) => {
                console.log(`      Variant ${i + 1} prompt: ${p.substring(0, 80)}...`);
            });

            return prompts;
        } catch (e) {
            console.warn('   Could not parse variant prompts, using base');
            return Array(count).fill(basePrompt);
        }
    }

    /**
     * Stage 3: Generate variants from different prompts
     */
    async generateImageVariants(prompts) {
        const apiToken = process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;
        const variantPromises = [];

        // Generate each variant with its unique prompt (parallel)
        prompts.forEach((prompt, i) => {
            const promise = (async () => {
                try {
                    console.log(`      Generating variant ${i + 1}...`);

                    const response = await fetch('https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions', {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${apiToken}`,
                            'Content-Type': 'application/json',
                            'Prefer': 'wait'
                        },
                        body: JSON.stringify({
                            input: {
                                prompt: prompt,
                                aspect_ratio: "1:1",
                                output_format: "png",
                                num_outputs: 1,
                                go_fast: true
                            }
                        })
                    });

                    if (!response.ok) {
                        throw new Error(`Variant ${i + 1} failed: ${response.status}`);
                    }

                    const prediction = await response.json();

                    // num_outputs: 1 might return array or string
                    const url = Array.isArray(prediction.output)
                        ? prediction.output[0]
                        : prediction.output;

                    console.log(`         ✓ Variant ${i + 1} complete: ${url}`);
                    return url;

                } catch (error) {
                    console.error(`         ✗ Variant ${i + 1} error:`, error.message);
                    return null;
                }
            })();

            variantPromises.push(promise);
        });

        // Wait for all to complete
        const results = await Promise.all(variantPromises);
        const urls = results.filter(url => url !== null);

        console.log(`      ✓ Generated ${urls.length} unique variants`);

        return urls;
    }

    /**
     * Download image from URL
     */
    async downloadImage(url, filepath) {
        if (url.startsWith('data:image/')) {
            // Base64 data URL
            const matches = url.match(/^data:image\/\w+;base64,(.+)$/);
            if (!matches) {
                throw new Error('Invalid base64 data URL');
            }
            const buffer = Buffer.from(matches[1], 'base64');
            fs.writeFileSync(filepath, buffer);
        } else {
            // HTTP URL
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Failed to download: ${response.statusText}`);
            }
            const fileStream = fs.createWriteStream(filepath);
            await pipeline(response.body, fileStream);
        }
    }

    /**
     * Stage 4: Generate directional poses using FLUX Kontext (img2img)
     * Only need to generate 2 new poses (side + back), we already have front
     */
    async generatePoses(baseImageUrl, basePrompt) {
        console.log('\n🎭 Stage 4: Generating All 4 Directional Poses with FLUX Kontext');
        console.log('   Using selected variant as reference');
        console.log('   Generating: down, right, left, up');

        const apiToken = process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;

        // Generate ALL 4 directional views from the selected variant
        const directionsToGenerate = {
            down: 'High angle top-down view. Character facing camera, looking up at viewer. Front of body visible. Walking pose, one foot forward. Top-down game sprite perspective.',
            right: 'Rotate 90 degrees clockwise. RIGHT SIDE PROFILE. Character facing right. Camera from right side. Walking pose, one foot forward. See right shoulder, arm, leg only.',
            left: 'Rotate 90 degrees counter-clockwise. LEFT SIDE PROFILE. Character facing left. Camera from left side. Walking pose, one foot forward. See left shoulder, arm, leg only.',
            up: 'Rotate 180 degrees. BACK VIEW. Character facing AWAY from camera. Walking pose, one foot forward. See back of head, back of body. Character walking away.'
        };

        const poses = {};

        // Convert localhost URL to data URL if needed (Replicate can't access localhost)
        let imageForApi = baseImageUrl;
        if (baseImageUrl.includes('localhost') || baseImageUrl.includes('127.0.0.1')) {
            console.log(`   Converting localhost URL to data URL (${Math.round(baseImageUrl.length/1024)}kb)...`);
            const imgResponse = await fetch(baseImageUrl);
            const buffer = await imgResponse.arrayBuffer();
            const base64 = Buffer.from(buffer).toString('base64');
            imageForApi = `data:image/png;base64,${base64}`;
            console.log(`   Converted to base64 (${Math.round(imageForApi.length/1024)}kb)`);
        }

        console.log(`   Using reference image for ALL poses:`, typeof imageForApi === 'string' && imageForApi.startsWith('data:') ? `base64 (${Math.round(imageForApi.length/1024)}kb)` : imageForApi.substring(0, 60) + '...');
        console.log(`   Generating all 4 poses in parallel...`);

        // Generate all poses in parallel
        const posePromises = Object.entries(directionsToGenerate).map(async ([dir, instruction]) => {
            console.log(`   Starting ${dir} pose...`);

            try {
                const response = await fetch('https://api.replicate.com/v1/models/black-forest-labs/flux-kontext-dev/predictions', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${apiToken}`,
                        'Content-Type': 'application/json',
                        'Prefer': 'wait'
                    },
                    body: JSON.stringify({
                        input: {
                            input_image: imageForApi,
                            prompt: `${instruction}. Maintain pixel art style, keep white background, preserve character design. Top-down game sprite perspective.`,
                            aspect_ratio: "1:1",
                            output_format: "png",
                            guidance: 2.5,
                            num_inference_steps: 30,
                            go_fast: true,
                            seed: 2000 + Object.keys(poses).length
                        }
                    })
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    console.error(`      API Error ${response.status}:`, errorText);
                    throw new Error(`${dir} pose failed: ${response.status} - ${errorText}`);
                }

                const prediction = await response.json();

                console.log(`      Prediction status: ${prediction.status}`);
                console.log(`      Prediction output: ${prediction.output}`);

                // Log full prediction if failed
                if (prediction.status === 'failed' || !prediction.output) {
                    console.error(`      Full prediction:`, JSON.stringify(prediction, null, 2));
                    console.error(`      Error:`, prediction.error);
                    throw new Error(`${dir} pose failed: ${prediction.error || 'No output'}`);
                }

                const url = prediction.output;

                console.log(`      ✓ ${dir} pose complete`);
                return { dir, url };

            } catch (error) {
                console.error(`      ✗ ${dir} pose failed:`, error.message);
                return { dir, url: null, error };
            }
        });

        // Wait for all poses to complete
        const results = await Promise.all(posePromises);

        // Collect results
        results.forEach(result => {
            if (result.url) {
                poses[result.dir] = result.url;
                console.log(`   ${result.dir}: ✓`);
            } else {
                console.error(`   ${result.dir}: ✗`);
            }
        });

        // Save to session if available
        if (this.sessionData) {
            this.sessionData.stages.push({
                stage: 'poses',
                poses: poses,
                timestamp: new Date().toISOString()
            });
        }

        console.log(`\n✓ Generated all 4 directional poses`);
        console.log(`   Down (front walk): ${poses.down ? '✓' : '✗'}`);
        console.log(`   Right (side walk): ${poses.right ? '✓' : '✗'}`);
        console.log(`   Left (side walk): ${poses.left ? '✓' : '✗'}`);
        console.log(`   Up (back walk): ${poses.up ? '✓' : '✗'}`);

        return poses;
    }

    /**
     * Stage 5: Convert white background to transparent (image processing)
     */
    async removeWhiteBackground(poses) {
        console.log('   Processing images to remove white background...');

        const processedPoses = {};
        const tempDir = path.join(__dirname, '../temp/character-processing');
        fs.mkdirSync(tempDir, { recursive: true });

        for (const [dir, imageUrl] of Object.entries(poses)) {
            console.log(`      Processing ${dir} pose...`);

            // Skip if imageUrl is null or undefined
            if (!imageUrl) {
                console.warn(`      ⚠️ Skipping ${dir} - no image URL`);
                continue;
            }

            try {
                // Download image
                const inputPath = path.join(tempDir, `${dir}_input.png`);
                await this.downloadImage(imageUrl, inputPath);

                // Process with Sharp to remove white background
                const outputPath = path.join(tempDir, `${dir}_transparent.png`);

                await sharp(inputPath)
                    .ensureAlpha()  // Add alpha channel if not present
                    .raw()
                    .toBuffer({ resolveWithObject: true })
                    .then(({ data, info }) => {
                        // Process pixels: white → transparent
                        const pixels = new Uint8Array(data);
                        const threshold = 240;  // Pixels brighter than this = white

                        for (let i = 0; i < pixels.length; i += 4) {
                            const r = pixels[i];
                            const g = pixels[i + 1];
                            const b = pixels[i + 2];

                            // If pixel is white or near-white, make transparent
                            if (r > threshold && g > threshold && b > threshold) {
                                pixels[i + 3] = 0;  // Set alpha to 0 (transparent)
                            }
                        }

                        // Save processed image
                        return sharp(pixels, {
                            raw: {
                                width: info.width,
                                height: info.height,
                                channels: 4
                            }
                        })
                        .png()
                        .toFile(outputPath);
                    });

                console.log(`         ✓ Saved: ${outputPath}`);

                // Convert to base64 data URL for browser display
                const buffer = fs.readFileSync(outputPath);
                const base64 = buffer.toString('base64');
                const dataUrl = `data:image/png;base64,${base64}`;

                processedPoses[dir] = dataUrl;

            } catch (error) {
                console.error(`         ✗ Failed to process ${dir}:`, error.message);
                processedPoses[dir] = imageUrl;  // Fallback to original
            }
        }

        console.log(`   ✓ Background removal complete`);

        return processedPoses;
    }

    /**
     * Stage 5 (OLD): Remove backgrounds via LLM - DEPRECATED
     */
    async removeBackgroundsLLM(poses, basePrompt) {
        console.log('\n🧹 Stage 5: Removing Backgrounds');

        const cleanPoses = {};

        for (const [dir, poseUrl] of Object.entries(poses)) {
            console.log(`   Processing ${dir} pose...`);

            try {
                const output = await this.replicate.run("stability-ai/sdxl", {
                    input: {
                        image: poseUrl,
                        prompt: `${basePrompt}, facing ${dir}, solid white background, clean cutout, no shadows`,
                        prompt_strength: 0.3,  // Light modification, just change BG
                        num_inference_steps: 25,
                        guidance_scale: 7.0
                    }
                });

                const url = output[0] || output;
                cleanPoses[dir] = url;
                console.log(`      ✓ ${dir} background removed`);

                await new Promise(resolve => setTimeout(resolve, 2000));

            } catch (error) {
                console.error(`      ✗ ${dir} BG removal failed:`, error.message);
                throw error;
            }
        }

        if (this.sessionData) {
            this.sessionData.stages.push({
                stage: 'background-removal',
                cleanPoses: cleanPoses,
                timestamp: new Date().toISOString()
            });
        }

        console.log(`\n✓ Processed ${Object.keys(cleanPoses).length} poses with clean backgrounds`);

        return cleanPoses;
    }

    /**
     * Generate character portrait image (img2img from base sprite)
     */
    async generatePortraitImage(characterId, portraitPrompt, baseSpriteUrl) {
        console.log(`\n🖼️ Generating character portrait...`);
        console.log(`   Portrait prompt: ${portraitPrompt.substring(0, 100)}...`);
        console.log(`   Using base sprite: ${baseSpriteUrl ? 'Yes' : 'No'}`);

        const apiToken = process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;

        try {
            if (!baseSpriteUrl) {
                throw new Error('Base sprite required for portrait generation');
            }

            // Use FLUX Kontext for img2img portrait generation
            const response = await fetch('https://api.replicate.com/v1/models/black-forest-labs/flux-kontext-dev/predictions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'wait'
                },
                body: JSON.stringify({
                    input: {
                        input_image: baseSpriteUrl,
                        prompt: portraitPrompt,
                        aspect_ratio: "1:1",
                        output_format: "png",
                        guidance: 3.5,
                        num_inference_steps: 28
                    }
                })
            });

            const prediction = await response.json();
            const portraitUrl = Array.isArray(prediction.output) ? prediction.output[0] : prediction.output;

            console.log(`   ✓ Portrait generated: ${portraitUrl}`);

            // Save portrait to character directory
            if (characterId) {
                await this.persistence.savePortrait(characterId, portraitUrl, this.downloadImage.bind(this));
            }

            return portraitUrl;
        } catch (error) {
            console.error(`   ✗ Portrait generation failed:`, error.message);
            throw error;
        }
    }

    /**
     * Regenerate base sprite
     */
    async regenerateBaseSprite(characterId, spritePrompt) {
        console.log(`\n🔄 Regenerating base sprite...`);

        const apiToken = process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;

        try {
            const response = await fetch('https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'wait'
                },
                body: JSON.stringify({
                    input: {
                        prompt: spritePrompt,
                        aspect_ratio: "1:1",
                        num_outputs: 1,
                        output_format: "png"
                    }
                })
            });

            const prediction = await response.json();
            const spriteUrl = Array.isArray(prediction.output) ? prediction.output[0] : prediction.output;

            console.log(`   ✓ Base sprite regenerated`);

            // Save to character directory
            if (characterId) {
                await this.persistence.saveBaseSprite(characterId, spriteUrl, this.downloadImage.bind(this));
            }

            return spriteUrl;
        } catch (error) {
            console.error(`   ✗ Base sprite regeneration failed:`, error.message);
            throw error;
        }
    }

    /**
     * Continue character creation after variant selection
     */
    async continueWithVariant(selectedVariantUrl, selectedIndex, spritePrompt, characterId = null) {
        console.log(`\n🎯 Continuing with variant ${selectedIndex + 1}`);
        console.log(`   URL type:`, typeof selectedVariantUrl);
        console.log(`   URL:`, selectedVariantUrl);
        console.log(`   Sprite prompt:`, spritePrompt?.substring(0, 80) || spritePrompt);

        // Set character ID if provided
        if (characterId) {
            this.currentCharacterId = characterId;
        }

        // Save selected variant
        if (this.currentCharacterId) {
            this.persistence.saveSelectedVariant(this.currentCharacterId, selectedIndex);
        }

        // Stage 4: Generate directional poses
        const poses = await this.generatePoses(selectedVariantUrl, spritePrompt);

        // Stage 5: Convert white background to transparent
        console.log('\n🧹 Stage 5: Converting white BG to transparent');
        const transparentPoses = await this.removeWhiteBackground(poses);

        // Save poses to disk
        if (this.currentCharacterId) {
            console.log(`\n💾 Saving poses to character ${this.currentCharacterId}...`);
            const savedMetadata = await this.persistence.savePoses(this.currentCharacterId, transparentPoses, this.downloadImage.bind(this));
            console.log(`   ✓ Poses saved. Stage: ${savedMetadata.stage}`);
            console.log(`   Saved pose files:`, Object.keys(savedMetadata.assets.poses));
        } else {
            console.warn(`   ⚠️ No characterId - poses not saved to disk!`);
        }

        return {
            characterId: this.currentCharacterId,
            poses: transparentPoses,
            sessionId: this.sessionId || Date.now()
        };
    }

    /**
     * Stage 6: Generate walking video for one direction
     */
    async generateWalkVideo(characterId, direction, poseUrl, customPrompt = null) {
        console.log(`\n🎬 Stage 6: Generating ${direction} walk video`);
        console.log(`   Using SeeDance 1 Lite with pose: ${poseUrl}`);

        const apiToken = process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;

        // Use custom prompt if provided, otherwise use default
        const videoPrompt = customPrompt || `character walking ${direction}, smooth walk cycle, steady walking pace, game sprite animation, natural walking motion`;
        console.log(`   Video prompt: ${videoPrompt}`);

        // Convert localhost/relative URLs to base64 (Replicate can't access localhost)
        let imageForApi = poseUrl;
        if (poseUrl.includes('localhost') || poseUrl.startsWith('/character-assets')) {
            console.log(`   Converting local path to base64...`);

            // Convert URL to filesystem path
            let filePath;
            if (poseUrl.includes('localhost')) {
                // Extract path from localhost URL
                const urlPath = poseUrl.split('/character-assets/')[1];
                filePath = path.join(process.cwd(), 'public/assets/characters', urlPath);
            } else {
                // Already a relative path
                const urlPath = poseUrl.replace('/character-assets/', '');
                filePath = path.join(process.cwd(), 'public/assets/characters', urlPath);
            }

            console.log(`   Reading from: ${filePath}`);
            const imageBuffer = fs.readFileSync(filePath);
            const base64 = imageBuffer.toString('base64');
            imageForApi = `data:image/png;base64,${base64}`;

            const sizeKb = Math.round(base64.length / 1024);
            console.log(`   ✓ Converted to base64 (${sizeKb}kb)`);
        }

        try {
            const response = await fetch('https://api.replicate.com/v1/models/bytedance/seedance-1-lite/predictions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json'
                    // No Prefer header - async mode
                },
                body: JSON.stringify({
                    input: {
                        image: imageForApi,
                        prompt: videoPrompt,
                        duration: 5,
                        resolution: "480p",
                        aspect_ratio: "1:1",
                        fps: 24,
                        camera_fixed: true
                    }
                })
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error(`      Video gen error:`, errorText);
                throw new Error(`Video generation failed: ${response.status}`);
            }

            const prediction = await response.json();

            console.log(`      Prediction started:`, prediction.id);
            console.log(`      Status:`, prediction.status);
            console.log(`      Prediction URL:`, prediction.urls.get);

            // Save prediction URL to metadata for persistence
            if (characterId) {
                this.persistence.saveVideoPrediction(characterId, direction, prediction.urls.get);
                console.log(`      ✓ Prediction URL saved to metadata`);
            }

            // Return prediction ID for polling
            return {
                direction,
                predictionId: prediction.id,
                getUrl: prediction.urls.get,
                status: prediction.status
            };
        } catch (error) {
            console.error(`      ✗ Video generation failed:`, error.message);
            throw error;
        }
    }

    /**
     * Check video generation status
     */
    async checkVideoStatus(predictionUrl) {
        const apiToken = process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;

        const response = await fetch(predictionUrl, {
            headers: { 'Authorization': `Bearer ${apiToken}` }
        });

        const prediction = await response.json();

        return {
            status: prediction.status,
            output: prediction.output,
            error: prediction.error
        };
    }

    /**
     * Save completed video (legacy - kept for compatibility)
     */
    async saveCompletedVideo(characterId, direction, videoUrl) {
        if (characterId) {
            await this.persistence.saveVideo(characterId, direction, videoUrl, this.downloadVideo.bind(this));
            console.log(`      ✓ Video saved`);
        }
    }

    /**
     * Download video from URL
     */
    async downloadVideo(url, filepath) {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Failed to download video: ${response.statusText}`);
        }
        const fileStream = fs.createWriteStream(filepath);
        await pipeline(response.body, fileStream);
    }

    /**
     * Save video, extract frames, remove backgrounds, and compile sprite sheet
     */
    async saveAndProcessVideo(characterId, direction, videoUrl) {
        console.log(`\n📼 Processing ${direction} video...`);
        console.log(`   Video URL: ${videoUrl}`);

        // Save video to disk
        const videoPath = await this.persistence.saveVideo(characterId, direction, videoUrl, this.downloadVideo.bind(this));
        console.log(`   ✓ Video saved: ${videoPath}`);

        // Extract frames from video
        console.log(`\n🎞️ Extracting frames from video...`);
        const framesDir = await this.extractFrames(characterId, direction, videoPath);
        console.log(`   ✓ Frames extracted to: ${framesDir}`);

        // Remove white backgrounds from frames
        console.log(`\n🧹 Removing white backgrounds from frames...`);
        const transparentFrames = await this.removeBackgroundsFromFrames(framesDir);
        console.log(`   ✓ ${transparentFrames.length} frames processed`);

        // Return paths
        return {
            videoUrl: `/character-assets/${characterId}/videos/${direction}.mp4`,
            framesDir,
            frames: transparentFrames
        };
    }

    /**
     * Extract frames from video using ffmpeg
     */
    async extractFrames(characterId, direction, videoPath) {
        const framesDir = path.join(
            process.cwd(),
            'public/assets/characters',
            characterId,
            'frames',
            direction
        );

        // Create frames directory
        if (!fs.existsSync(framesDir)) {
            fs.mkdirSync(framesDir, { recursive: true });
        }

        // Use ffmpeg to extract frames
        const { exec } = await import('child_process');
        const { promisify } = await import('util');
        const execAsync = promisify(exec);

        const outputPattern = path.join(framesDir, 'frame_%04d.png');
        const command = `ffmpeg -i "${videoPath}" -vf "fps=8" "${outputPattern}" -y`;

        console.log(`   Running: ${command}`);
        await execAsync(command);

        return framesDir;
    }

    /**
     * Remove white backgrounds from all frames
     */
    async removeBackgroundsFromFrames(framesDir) {
        const files = fs.readdirSync(framesDir)
            .filter(f => f.endsWith('.png'))
            .sort();

        console.log(`   Processing ${files.length} frames...`);

        const processedFrames = [];

        for (const file of files) {
            const inputPath = path.join(framesDir, file);
            const outputPath = path.join(framesDir, file.replace('.png', '_transparent.png'));

            await this.removeWhiteBackgroundFromFile(inputPath, outputPath);
            processedFrames.push(outputPath);
        }

        return processedFrames;
    }

    /**
     * Remove white background from a single file
     */
    async removeWhiteBackgroundFromFile(inputPath, outputPath) {
        // First, ensure the image has an alpha channel
        const image = sharp(inputPath).ensureAlpha();

        // Get image info
        const metadata = await image.metadata();

        // Get raw pixel data with alpha channel
        const { data, info } = await image
            .raw()
            .toBuffer({ resolveWithObject: true });

        // Process pixels
        const pixels = new Uint8Array(data.length);
        pixels.set(data);

        const threshold = 240;
        const channels = info.channels;

        for (let i = 0; i < pixels.length; i += channels) {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];

            // Make white pixels transparent
            if (r > threshold && g > threshold && b > threshold) {
                pixels[i + 3] = 0; // Set alpha to 0
            }
        }

        // Save the processed image
        await sharp(Buffer.from(pixels.buffer), {
            raw: {
                width: info.width,
                height: info.height,
                channels: info.channels
            }
        })
            .png()
            .toFile(outputPath);
    }

    /**
     * Save session data
     */
    saveSession(outputDir) {
        const sessionFile = path.join(outputDir, 'session.json');
        fs.writeFileSync(sessionFile, JSON.stringify(this.sessionData, null, 2));
        console.log(`   Session saved: ${sessionFile}`);
    }
}
