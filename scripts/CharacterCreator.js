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

        this.sessionData.stages.push({
            stage: 'transform',
            input: userPrompt,
            output: transformed,
            timestamp: new Date().toISOString()
        });

        // Stage 3: Generate variants
        console.log(`\n🖼️  Stage 3: Generating ${count} Variants`);
        const variants = await this.generateImageVariants(transformed.spritePrompt, count);

        this.sessionData.stages.push({
            stage: 'variants',
            count: variants.length,
            variants: variants.map(v => ({ url: v })),
            timestamp: new Date().toISOString()
        });

        console.log(`\n✓ Generated ${variants.length} variants`);
        variants.forEach((url, i) => {
            const urlStr = typeof url === 'string' ? url : JSON.stringify(url);
            console.log(`   Variant ${i + 1}: ${urlStr.substring(0, 60)}...`);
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

Guidelines:
- Concept: Focus on character design, personality, aesthetic details
- Sprite: MUST include "facing down" or "facing toward camera" for proper top-down view
- Sprite: Clear silhouette, simple standing pose, centered composition
- Sprite: Top-down perspective, suitable for game sprite
- Both should maintain the core character idea
- Add "cyberpunk" aesthetic if not specified

CRITICAL for sprite prompt: Include "facing down" or "facing toward camera" to ensure proper orientation.

Return ONLY valid JSON:
{
  "concept": "detailed concept art prompt",
  "sprite": "sprite generation prompt WITH facing direction specified"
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
            // Use HTTP API directly with Prefer: wait for sync response
            const response = await fetch('https://api.replicate.com/v1/predictions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiToken}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'wait'  // Sync mode - wait for completion
                },
                body: JSON.stringify({
                    version: '5599ed30703defd1d160a25a63321b4dec97101d98b4674bcc56e41f62f35637',  // flux-schnell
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
     * Stage 4: Generate directional poses via img2img
     */
    async generatePoses(baseImageUrl, basePrompt) {
        console.log('\n🎭 Stage 4: Generating Directional Poses');

        const directions = {
            right: 'character facing right, side profile view, game sprite',
            left: 'character facing left, side profile view, game sprite',
            up: 'character back view, facing away from camera, game sprite',
            down: 'character front view, facing toward camera, game sprite'
        };

        const poses = {};

        for (const [dir, directionPrompt] of Object.entries(directions)) {
            console.log(`   Generating ${dir} pose...`);

            try {
                const output = await this.replicate.run("stability-ai/sdxl", {
                    input: {
                        image: baseImageUrl,
                        prompt: `${basePrompt}, ${directionPrompt}, clean design, simple standing pose, centered, square aspect ratio`,
                        prompt_strength: 0.6,  // Maintain character design
                        num_inference_steps: 30,
                        guidance_scale: 7.5,
                        seed: 1000 + Object.keys(poses).length
                    }
                });

                const url = output[0] || output;
                poses[dir] = url;
                console.log(`      ✓ ${dir} pose generated`);

                // Rate limiting
                await new Promise(resolve => setTimeout(resolve, 2000));

            } catch (error) {
                console.error(`      ✗ ${dir} pose failed:`, error.message);
                throw error;
            }
        }

        this.sessionData.stages.push({
            stage: 'poses',
            poses: poses,
            timestamp: new Date().toISOString()
        });

        console.log(`\n✓ Generated ${Object.keys(poses).length} directional poses`);

        return poses;
    }

    /**
     * Stage 5: Remove backgrounds (regenerate on white BG)
     */
    async removeBackgrounds(poses, basePrompt) {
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

        this.sessionData.stages.push({
            stage: 'background-removal',
            cleanPoses: cleanPoses,
            timestamp: new Date().toISOString()
        });

        console.log(`\n✓ Processed ${Object.keys(cleanPoses).length} poses with clean backgrounds`);

        return cleanPoses;
    }

    /**
     * Continue character creation after variant selection
     */
    async continueWithVariant(selectedVariantUrl, selectedIndex) {
        console.log(`\n🎯 Continuing with variant ${selectedIndex + 1}`);
        console.log(`   URL: ${selectedVariantUrl.substring(0, 60)}...`);

        // Get the sprite prompt from session
        const spritePrompt = this.sessionData.stages.find(s => s.stage === 'transform')?.output?.spritePrompt;

        if (!spritePrompt) {
            throw new Error('Session data missing sprite prompt');
        }

        // Stage 4: Generate directional poses
        const poses = await this.generatePoses(selectedVariantUrl, spritePrompt);

        // Stage 5: Remove backgrounds
        const cleanPoses = await this.removeBackgrounds(poses, spritePrompt);

        return {
            poses: cleanPoses,
            sessionId: this.sessionId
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
