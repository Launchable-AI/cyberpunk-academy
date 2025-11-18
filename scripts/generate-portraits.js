#!/usr/bin/env node

/**
 * Generate HD character portraits using Replicate (Ideogram v3 Turbo)
 * Run: node scripts/generate-portraits.js
 */

import dotenv from 'dotenv';
import Replicate from 'replicate';
import fs from 'fs';
import https from 'https';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from .env.local
dotenv.config({ path: path.join(__dirname, '../.env.local') });

// Initialize Replicate
const replicate = new Replicate({
    auth: process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN,
});

// Character definitions for Level 1 Mystery
const characters = [
    {
        id: 'zara-hacker',
        name: 'Zara Chen (Rogue Hacker)',
        prompt: 'Stylized anime portrait, young Asian woman with vivid neon blue hair and undercut, wearing black hoodie with neon blue accents, sharp suspicious eyes, cyberpunk aesthetic, bold outlines, game character art',
        filename: 'zara-portrait.png',
        style: 'Design'
    },
    {
        id: 'marcus-corporate',
        name: 'Marcus Gray (Corporate)',
        prompt: 'Stylized anime portrait, middle-aged man in grey suit with red tie, tired eyes, slicked back dark hair, professional but weary expression, cyberpunk office aesthetic, bold outlines, game character art',
        filename: 'marcus-portrait.png',
        style: 'Design'
    },
    {
        id: 'kai-vendor',
        name: 'Kai Rodriguez (Vendor)',
        prompt: 'Stylized anime portrait, friendly Latino man with bright neon yellow vest, glowing blue cybernetic arm visible, warm smile, street market aesthetic, vibrant colors, bold outlines, game character art',
        filename: 'kai-portrait.png',
        style: 'Design'
    },
    {
        id: 'echo-netrunner',
        name: 'Dr. Echo (Netrunner)',
        prompt: 'Stylized anime portrait, intense woman with purple glowing cybernetic eyes, silver hair with data cables, black tactical gear with neon purple trim, fierce determined expression, bold outlines, game character art',
        filename: 'echo-portrait.png',
        style: 'Design'
    }
];

/**
 * Download image from URL
 */
function downloadImage(url, filepath) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(filepath);
        https.get(url, (response) => {
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(filepath, () => {});
            reject(err);
        });
    });
}

/**
 * Generate portrait for a character
 */
async function generatePortrait(character) {
    console.log(`\nGenerating portrait for: ${character.name}`);
    console.log(`Prompt: ${character.prompt}`);

    try {
        const output = await replicate.run(
            "ideogram-ai/ideogram-v3-turbo",
            {
                input: {
                    prompt: character.prompt,
                    aspect_ratio: "1:1",
                    magic_prompt_option: "Auto",
                    style_type: character.style || "Anime"
                }
            }
        );

        console.log(`✓ Generated image URL: ${output}`);

        // Download the image
        const outputDir = path.join(__dirname, '../public/assets/portraits');
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        const filepath = path.join(outputDir, character.filename);
        await downloadImage(output, filepath);

        console.log(`✓ Saved to: ${filepath}`);

        return {
            character: character.id,
            url: output,
            filepath: filepath
        };

    } catch (error) {
        console.error(`✗ Error generating ${character.name}:`, error.message);
        throw error;
    }
}

/**
 * Main function
 */
async function main() {
    console.log('═══════════════════════════════════════');
    console.log('  Character Portrait Generator');
    console.log('  Using: Ideogram v3 Turbo via Replicate');
    console.log('═══════════════════════════════════════\n');

    // Check for API token
    const apiKey = process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;
    if (!apiKey) {
        console.error('❌ REPLICATE_API_KEY environment variable not set!');
        console.log('\nSet it in .env.local:');
        console.log('REPLICATE_API_KEY=your_token_here');
        process.exit(1);
    }

    console.log('✓ API key found, starting generation...\n');

    const results = [];

    // Generate portraits sequentially
    for (const character of characters) {
        try {
            const result = await generatePortrait(character);
            results.push(result);

            // Wait a bit between generations to avoid rate limits
            await new Promise(resolve => setTimeout(resolve, 2000));
        } catch (error) {
            console.error(`Failed to generate ${character.name}`);
        }
    }

    // Summary
    console.log('\n═══════════════════════════════════════');
    console.log('  Generation Complete!');
    console.log('═══════════════════════════════════════\n');

    results.forEach(r => {
        console.log(`✓ ${r.character}: ${r.filepath}`);
    });

    console.log('\nPortraits saved to: public/assets/portraits/');
    console.log('\nNext steps:');
    console.log('1. Check the generated images');
    console.log('2. Update DialogueData.js to use new portrait paths');
    console.log('3. Load portraits in AssetManager.js');
}

// Run
main().catch(console.error);
