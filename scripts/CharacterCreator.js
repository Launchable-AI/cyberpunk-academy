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
    }

    /**
     * Stage 1-3: Create character variants from prompt
     */
    async createVariants(userPrompt, count = 4) {
        this.sessionId = Date.now();
        console.log(`\n🎨 Character Creator Session: ${this.sessionId}`);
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

        // Stage 2: Transform prompt
        console.log('\n🔄 Stage 2: Prompt Transformation');
        const transformed = await this.transformPrompt(userPrompt);
        console.log(`   Concept: "${transformed.conceptPrompt.substring(0, 80)}..."`);
        console.log(`   Sprite: "${transformed.spritePrompt.substring(0, 80)}..."`);

        if (this.sessionData) {
            this.sessionData.stages.push({
                stage: 'transform',
                input: userPrompt,
                output: transformed,
                timestamp: new Date().toISOString()
            });
        }

        // Stage 3: Generate variants
        console.log(`\n🖼️  Stage 3: Generating ${count} Variants`);
        const variants = await this.generateImageVariants(transformed.spritePrompt, count);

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

        return {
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
     * Stage 3: Generate 4 variants in a SINGLE SYNC API call
     */
    async generateImageVariants(prompt, count) {
        console.log(`   Generating ${count} variants with sync API call...`);

        const apiToken = process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;

        try {
            // Use models API endpoint for FLUX Schnell
            const response = await fetch('https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'wait'  // Sync mode - wait for completion
                },
                body: JSON.stringify({
                    input: {
                        prompt,
                        aspect_ratio: "1:1",
                        output_format: "png",
                        num_outputs: count,
                        go_fast: true,
                        seed: 1000
                    }
                })
            });

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`API error ${response.status}: ${error}`);
            }

            const prediction = await response.json();

            console.log(`      Status:`, prediction.status);
            console.log(`      Output:`, prediction.output);

            // Extract URLs from output array
            const urls = prediction.output || [];

            if (!Array.isArray(urls)) {
                console.error(`      Output is not an array:`, urls);
                return [];
            }

            console.log(`      ✓ Generated ${urls.length} variants`);
            urls.forEach((url, i) => {
                console.log(`         Variant ${i + 1}: ${url.substring(0, 60)}...`);
            });

            return urls;

        } catch (error) {
            console.error(`      ✗ Variant generation failed:`, error.message);
            return [];
        }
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
        console.log('\n🎭 Stage 4: Generating Additional Poses with FLUX Kontext');
        console.log('   Already have: front view (selected variant)');
        console.log('   Generating: side view + back view');

        const apiToken = process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;

        // Only generate 2 new poses - we already have front, and will mirror side for both directions
        const directionsToGenerate = {
            right: 'Rotate to show character RIGHT SIDE VIEW, profile facing right, body turned 90 degrees',
            up: 'Rotate to show character BACK VIEW, facing away from camera, rear view, back visible'
        };

        const poses = {
            down: baseImageUrl  // We already have the front-facing view from selected variant
        };

        for (const [dir, instruction] of Object.entries(directionsToGenerate)) {
            console.log(`   Generating ${dir} pose...`);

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
                            input_image: baseImageUrl,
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
                    const error = await response.text();
                    throw new Error(`${dir} pose failed: ${response.status}`);
                }

                const prediction = await response.json();

                console.log(`      Prediction status: ${prediction.status}`);
                console.log(`      Prediction output: ${prediction.output}`);

                const url = prediction.output;

                if (!url) {
                    throw new Error(`No output URL for ${dir} pose. Status: ${prediction.status}`);
                }

                poses[dir] = url;
                console.log(`      ✓ ${dir} pose FULL URL: ${url}`);

                // Rate limiting
                await new Promise(resolve => setTimeout(resolve, 2000));

            } catch (error) {
                console.error(`      ✗ ${dir} pose failed:`, error.message);
                throw error;
            }
        }

        // Mirror the right pose for left direction
        poses.left = poses.right;  // Will be mirrored in final assembly
        console.log(`   ℹ️  Left pose will be mirrored from right`);

        // Save to session if available
        if (this.sessionData) {
            this.sessionData.stages.push({
                stage: 'poses',
                poses: poses,
                mirrored: ['left'],
                timestamp: new Date().toISOString()
            });
        }

        console.log(`\n✓ Generated 2 new poses + using selected variant`);
        console.log(`   Down (front): ${poses.down ? 'from variant' : 'missing'}`);
        console.log(`   Right (side): ${poses.right ? 'generated' : 'missing'}`);
        console.log(`   Left (side): will mirror right`);
        console.log(`   Up (back): ${poses.up ? 'generated' : 'missing'}`);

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
     * Continue character creation after variant selection
     */
    async continueWithVariant(selectedVariantUrl, selectedIndex, spritePrompt) {
        console.log(`\n🎯 Continuing with variant ${selectedIndex + 1}`);
        console.log(`   URL: ${selectedVariantUrl.substring(0, 60)}...`);
        console.log(`   Sprite prompt: ${spritePrompt.substring(0, 80)}...`);

        // Stage 4: Generate directional poses
        const poses = await this.generatePoses(selectedVariantUrl, spritePrompt);

        // Stage 5: Convert white background to transparent
        console.log('\n🧹 Stage 5: Converting white BG to transparent');
        const transparentPoses = await this.removeWhiteBackground(poses);

        return {
            poses: transparentPoses,
            sessionId: this.sessionId || Date.now()
        };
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
