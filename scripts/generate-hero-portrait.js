#!/usr/bin/env node

/**
 * Generate hero portrait with purple hair
 */

import dotenv from 'dotenv';
import Replicate from 'replicate';
import fs from 'fs';
import https from 'https';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env.local') });

const replicate = new Replicate({
    auth: process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN,
});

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

async function main() {
    console.log('Generating hero portrait with purple hair...\n');

    const prompt = 'Stylized anime portrait, young cyberpunk hacker with vivid purple hair and side shave, wearing black tactical hoodie with purple LED accents, confident smirk, green eyes, tech goggles on forehead, cyberpunk aesthetic, bold outlines, game character art';

    try {
        const output = await replicate.run(
            "ideogram-ai/ideogram-v3-turbo",
            {
                input: {
                    prompt: prompt,
                    aspect_ratio: "1:1",
                    magic_prompt_option: "Auto",
                    style_type: "Design"
                }
            }
        );

        console.log(`✓ Generated image URL: ${output}\n`);

        // Download the image
        const outputDir = path.join(__dirname, '../public/assets/portraits');
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        const filepath = path.join(outputDir, 'hero-portrait.png');

        // Download using fetch instead of https
        const response = await fetch(output);
        const buffer = await response.arrayBuffer();
        fs.writeFileSync(filepath, Buffer.from(buffer));

        console.log(`✓ Saved to: ${filepath}\n`);
        console.log('✅ Hero portrait generated successfully!');

    } catch (error) {
        console.error('✗ Error generating portrait:', error.message);
        process.exit(1);
    }
}

main().catch(console.error);
