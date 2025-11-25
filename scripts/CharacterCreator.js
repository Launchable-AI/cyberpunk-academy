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
                model: 'nvidia/nemotron-nano-9b-v2',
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
                temperature: 0.7,
                reasoning: { effort: "none" }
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
                model: 'nvidia/nemotron-nano-9b-v2',  // Fast and cheap for variations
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
                temperature: 0.8,
                reasoning: { effort: "none" }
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
            const imgResponse = await fetch(baseImageUrl);
            const buffer = await imgResponse.arrayBuffer();
            const base64 = Buffer.from(buffer).toString('base64');
            imageForApi = `data:image/png;base64,${base64}`;
            console.log(`   ✓ Converted reference to base64 (${Math.round(base64.length/1024)}kb)`);
        }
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
     * Uses the improved algorithm with defringing
     */
    async removeWhiteBackground(poses, useAI = false) {
        console.log('   Processing images to remove white background...');
        console.log(`   Mode: ${useAI ? 'AI (rembg)' : 'Local (fast)'}`);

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

                // Process with improved algorithm (with defringing)
                const outputPath = path.join(tempDir, `${dir}_transparent.png`);
                await this.removeWhiteBackgroundFromFile(inputPath, outputPath, useAI);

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
     * @param {string} videoModel - 'seedance' or 'wan2.5'
     */
    async generateWalkVideo(characterId, direction, poseUrl, customPrompt = null, videoModel = 'seedance') {
        const modelNames = {
            'seedance': 'Seedance 1 Lite (ByteDance)',
            'wan2.5': 'Wan 2.5 (Alibaba)'
        };
        console.log(`\n🎬 Stage 6: Generating ${direction} walk video`);
        console.log(`   Model: ${modelNames[videoModel] || videoModel}`);
        console.log(`   Pose: ${poseUrl.startsWith('data:') ? '[base64 data]' : poseUrl}`);

        const apiToken = process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;

        // Use custom prompt if provided, otherwise use default
        const videoPrompt = customPrompt || `character walking ${direction}, smooth walk cycle, steady walking pace, game sprite animation, natural walking motion`;
        console.log(`   Video prompt: ${videoPrompt}`);

        // Convert localhost/relative URLs to base64 (Replicate can't access localhost)
        let imageForApi = poseUrl;
        if (poseUrl.includes('localhost') || poseUrl.startsWith('/character-assets')) {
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

            const imageBuffer = fs.readFileSync(filePath);
            const base64 = imageBuffer.toString('base64');
            imageForApi = `data:image/png;base64,${base64}`;
            console.log(`   ✓ Converted pose to base64 (${Math.round(base64.length/1024)}kb)`);
        }

        try {
            // Choose API endpoint and parameters based on model
            let apiUrl, requestBody;

            if (videoModel === 'wan2.5') {
                // Wan 2.5 (Alibaba) - higher quality
                apiUrl = 'https://api.replicate.com/v1/models/wan-video/wan-2.5-i2v/predictions';
                requestBody = {
                    input: {
                        image: imageForApi,
                        prompt: videoPrompt,
                        duration: 5,
                        resolution: "480p",
                        enable_prompt_expansion: false
                    }
                };
            } else {
                // Seedance 1 Lite (ByteDance) - fast, 480p (default)
                apiUrl = 'https://api.replicate.com/v1/models/bytedance/seedance-1-lite/predictions';
                requestBody = {
                    input: {
                        image: imageForApi,
                        prompt: videoPrompt,
                        duration: 5,
                        resolution: "480p",
                        aspect_ratio: "1:1",
                        fps: 24,
                        camera_fixed: true
                    }
                };
            }

            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json'
                    // No Prefer header - async mode
                },
                body: JSON.stringify(requestBody)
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
     * Extract frames from video using ffmpeg with downscaling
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

        // Use ffmpeg to extract frames with downscaling to max 128px height
        const { exec } = await import('child_process');
        const { promisify } = await import('util');
        const execAsync = promisify(exec);

        const outputPattern = path.join(framesDir, 'frame_%04d.png');
        // fps=8 extracts at 8fps, scale=-1:128 scales to 128px height maintaining aspect ratio
        const command = `ffmpeg -i "${videoPath}" -vf "fps=8,scale=-1:128" "${outputPattern}" -y`;

        console.log(`   Running: ${command}`);
        console.log(`   Downscaling frames to 128px height`);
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
     * Remove background from a single file
     * @param {string} inputPath - Input image path
     * @param {string} outputPath - Output image path
     * @param {boolean} useAI - Use AI (rembg) for higher quality (slower, costs API credits)
     */
    async removeWhiteBackgroundFromFile(inputPath, outputPath, useAI = false) {
        if (useAI) {
            return this.removeBackgroundWithAI(inputPath, outputPath);
        } else {
            // Use improved local algorithm with defringing (faster, no API cost)
            return this.removeWhiteBackgroundLocal(inputPath, outputPath);
        }
    }

    /**
     * Remove background using AI (rembg via Replicate) - hybrid mode
     * Step 1: Apply local color threshold to pre-clean obvious white
     * Step 2: Send pre-cleaned image to AI for edge refinement
     * Step 3: Final defringe pass
     */
    async removeBackgroundWithAI(inputPath, outputPath) {
        const apiToken = process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;

        try {
            const frameName = path.basename(inputPath);
            console.log(`      → Starting hybrid: ${frameName}`);

            // Step 1: Pre-clean with local color threshold
            const preCleanedBuffer = await this.applyColorThreshold(inputPath);
            console.log(`        ✓ Pre-cleaned with color threshold`);

            // Convert pre-cleaned image to base64 for AI
            const base64 = preCleanedBuffer.toString('base64');
            const imageForApi = `data:image/png;base64,${base64}`;

            // Step 2: Send to AI for edge refinement
            console.log(`        → Sending to AI...`);

            // Use rembg model on Replicate for AI-powered background removal
            // Using the standard predictions endpoint with version
            const response = await fetch('https://api.replicate.com/v1/predictions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'wait'
                },
                body: JSON.stringify({
                    version: "fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003",
                    input: {
                        image: imageForApi
                    }
                })
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error(`      AI bg removal failed (${response.status}): ${errorText}`);
                return this.removeWhiteBackgroundLocal(inputPath, outputPath);
            }

            const prediction = await response.json();
            console.log(`        AI status: ${prediction.status}`);

            if (prediction.status === 'failed') {
                console.error(`      AI bg removal failed: ${prediction.error}`);
                return this.removeWhiteBackgroundLocal(inputPath, outputPath);
            }

            if (!prediction.output) {
                console.warn(`      AI bg removal returned no output, status: ${prediction.status}`);
                console.log(`      Full prediction:`, JSON.stringify(prediction, null, 2));
                return this.removeWhiteBackgroundLocal(inputPath, outputPath);
            }

            // Download the AI result
            const resultResponse = await fetch(prediction.output);
            const resultBuffer = Buffer.from(await resultResponse.arrayBuffer());

            // Step 3: Final defringe pass to clean up any remaining color spill
            await this.defringeEdges(resultBuffer, outputPath);
            console.log(`        ✓ Hybrid complete: ${frameName}`);

        } catch (error) {
            console.warn(`      Hybrid bg removal error: ${error.message}, falling back to local`);
            return this.removeWhiteBackgroundLocal(inputPath, outputPath);
        }
    }

    /**
     * Remove white background locally with improved algorithm + defringing
     */
    async removeWhiteBackgroundLocal(inputPath, outputPath) {
        const image = sharp(inputPath).ensureAlpha();

        const { data, info } = await image
            .raw()
            .toBuffer({ resolveWithObject: true });

        const pixels = new Uint8Array(data.length);
        pixels.set(data);

        const width = info.width;
        const height = info.height;
        const channels = info.channels;

        // Pass 1: Remove white background with gradient threshold
        for (let i = 0; i < pixels.length; i += channels) {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];

            const brightness = (r + g + b) / 3;
            const saturation = Math.max(r, g, b) - Math.min(r, g, b);

            // Pure white = fully transparent
            if (brightness > 250 && saturation < 15) {
                pixels[i + 3] = 0;
            }
            // Near-white = gradient transparency
            else if (brightness > 220 && saturation < 40) {
                const alpha = Math.round(255 * (1 - (brightness - 220) / 35));
                pixels[i + 3] = Math.min(pixels[i + 3], alpha);
            }
        }

        // Pass 2: Defringe - fix edge color contamination
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const i = (y * width + x) * channels;
                const a = pixels[i + 3];

                // Only process semi-transparent pixels (edge pixels)
                if (a > 10 && a < 245) {
                    const r = pixels[i];
                    const g = pixels[i + 1];
                    const b = pixels[i + 2];

                    const brightness = (r + g + b) / 3;
                    const saturation = Math.max(r, g, b) - Math.min(r, g, b);

                    // If the pixel is whitish (contaminated), fix it
                    if (brightness > 180 && saturation < 50) {
                        // Find nearest non-white opaque pixel
                        const realColor = this.findNearestOpaqueColor(pixels, x, y, width, height, channels);

                        if (realColor) {
                            // Replace with the real color
                            const whiteness = Math.min(1, (brightness - 128) / 127);
                            pixels[i] = Math.round(r * (1 - whiteness) + realColor.r * whiteness);
                            pixels[i + 1] = Math.round(g * (1 - whiteness) + realColor.g * whiteness);
                            pixels[i + 2] = Math.round(b * (1 - whiteness) + realColor.b * whiteness);
                        }

                        // Reduce alpha on very light edge pixels
                        if (brightness > 210) {
                            pixels[i + 3] = Math.round(a * 0.6);
                        }
                    }
                }

                // Clean up nearly-transparent pixels
                if (a > 0 && a < 15) {
                    pixels[i + 3] = 0;
                }
            }
        }

        await sharp(Buffer.from(pixels.buffer), {
            raw: { width, height, channels }
        })
            .png()
            .toFile(outputPath);
    }

    /**
     * Apply color threshold to remove white background - returns buffer (for hybrid pipeline)
     * This is the first step in hybrid mode - removes obvious white before AI processing
     */
    async applyColorThreshold(inputPath) {
        const image = sharp(inputPath).ensureAlpha();

        const { data, info } = await image
            .raw()
            .toBuffer({ resolveWithObject: true });

        const pixels = new Uint8Array(data.length);
        pixels.set(data);

        const width = info.width;
        const height = info.height;
        const channels = info.channels;

        // Remove white background with gradient threshold (same as local method)
        for (let i = 0; i < pixels.length; i += channels) {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];

            const brightness = (r + g + b) / 3;
            const saturation = Math.max(r, g, b) - Math.min(r, g, b);

            // Pure white = fully transparent
            if (brightness > 250 && saturation < 15) {
                pixels[i + 3] = 0;
            }
            // Near-white = gradient transparency
            else if (brightness > 220 && saturation < 40) {
                const alpha = Math.round(255 * (1 - (brightness - 220) / 35));
                pixels[i + 3] = Math.min(pixels[i + 3], alpha);
            }
        }

        // Return as PNG buffer (not written to file - used as input for AI)
        return sharp(Buffer.from(pixels.buffer), {
            raw: { width, height, channels }
        })
            .png()
            .toBuffer();
    }

    /**
     * Defringe edges - remove white/light color spill from semi-transparent edges
     */
    async defringeEdges(inputBuffer, outputPath) {
        const { data, info } = await sharp(inputBuffer)
            .ensureAlpha()
            .raw()
            .toBuffer({ resolveWithObject: true });

        const pixels = new Uint8Array(data.length);
        pixels.set(data);

        const width = info.width;
        const height = info.height;
        const channels = info.channels;

        // For each pixel with partial transparency, check if it's a "fringe" pixel
        // and adjust its color to remove the white contamination
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const i = (y * width + x) * channels;
                const r = pixels[i];
                const g = pixels[i + 1];
                const b = pixels[i + 2];
                const a = pixels[i + 3];

                // Only process semi-transparent pixels (edge pixels)
                if (a > 0 && a < 255) {
                    // Calculate how "white" this pixel is
                    const brightness = (r + g + b) / 3;
                    const saturation = Math.max(r, g, b) - Math.min(r, g, b);

                    // If the pixel is bright and low saturation (whitish), it's fringe
                    if (brightness > 180 && saturation < 40) {
                        // Find nearest fully opaque pixel to get the "real" color
                        const realColor = this.findNearestOpaqueColor(pixels, x, y, width, height, channels);

                        if (realColor) {
                            // Blend towards the real color based on how white this pixel is
                            const whiteness = (brightness - 128) / 127; // 0-1 scale
                            pixels[i] = Math.round(r * (1 - whiteness) + realColor.r * whiteness);
                            pixels[i + 1] = Math.round(g * (1 - whiteness) + realColor.g * whiteness);
                            pixels[i + 2] = Math.round(b * (1 - whiteness) + realColor.b * whiteness);
                        }
                    }

                    // Also slightly reduce alpha on very light edge pixels to soften fringe
                    if (brightness > 220) {
                        pixels[i + 3] = Math.round(a * 0.7);
                    }
                }

                // Clean up any nearly-transparent pixels (alpha < 10)
                if (a > 0 && a < 10) {
                    pixels[i + 3] = 0;
                }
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
     * Find the nearest fully opaque pixel's color (for defringing)
     */
    findNearestOpaqueColor(pixels, x, y, width, height, channels) {
        const searchRadius = 5;

        for (let r = 1; r <= searchRadius; r++) {
            for (let dy = -r; dy <= r; dy++) {
                for (let dx = -r; dx <= r; dx++) {
                    const nx = x + dx;
                    const ny = y + dy;

                    if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                        const ni = (ny * width + nx) * channels;
                        const alpha = pixels[ni + 3];

                        // Found a fully opaque pixel
                        if (alpha === 255) {
                            const brightness = (pixels[ni] + pixels[ni + 1] + pixels[ni + 2]) / 3;
                            // Make sure it's not a white pixel
                            if (brightness < 200) {
                                return {
                                    r: pixels[ni],
                                    g: pixels[ni + 1],
                                    b: pixels[ni + 2]
                                };
                            }
                        }
                    }
                }
            }
        }

        return null;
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
