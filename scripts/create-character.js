#!/usr/bin/env node

/**
 * Character Creator CLI - Stages 1-3
 * Creates character variants from a prompt
 */

import { CharacterCreator } from './CharacterCreator.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
    console.log('═══════════════════════════════════════');
    console.log('  🎨 CHARACTER CREATOR');
    console.log('  Stages 1-3: Variants Generation');
    console.log('═══════════════════════════════════════\n');

    // Get prompt from command line or prompt user
    const args = process.argv.slice(2);
    const userPrompt = args[0] || await promptUser();

    if (!userPrompt) {
        console.error('❌ No prompt provided');
        process.exit(1);
    }

    const creator = new CharacterCreator();

    try {
        // Run stages 1-3
        const result = await creator.createVariants(userPrompt, 4);

        // Save variants to temp directory
        const outputDir = path.join(__dirname, '../temp/character-variants', `session_${result.sessionId}`);
        fs.mkdirSync(outputDir, { recursive: true });

        console.log(`\n📁 Saving variants to: ${outputDir}`);

        for (let i = 0; i < result.variants.length; i++) {
            const url = result.variants[i];
            const filepath = path.join(outputDir, `variant_${i + 1}.png`);

            console.log(`   Downloading variant ${i + 1}...`);
            await creator.downloadImage(url, filepath);
            console.log(`      ✓ Saved: ${filepath}`);
        }

        // Save session info
        const infoPath = path.join(outputDir, 'info.json');
        fs.writeFileSync(infoPath, JSON.stringify({
            sessionId: result.sessionId,
            userPrompt: result.userPrompt,
            conceptPrompt: result.conceptPrompt,
            spritePrompt: result.spritePrompt,
            variants: result.variants,
            variantFiles: result.variants.map((_, i) => `variant_${i + 1}.png`)
        }, null, 2));

        console.log(`\n✓ Session complete!`);
        console.log(`   Session ID: ${result.sessionId}`);
        console.log(`   Variants: ${result.variants.length}`);
        console.log(`   Output: ${outputDir}`);
        console.log(`\n📝 Next steps:`);
        console.log(`   1. Review variants in: ${outputDir}`);
        console.log(`   2. Select your favorite`);
        console.log(`   3. Continue with stages 4-9 (coming soon)`);

    } catch (error) {
        console.error('\n❌ Error:', error.message);
        process.exit(1);
    }
}

function promptUser() {
    return new Promise((resolve) => {
        const readline = require('readline').createInterface({
            input: process.stdin,
            output: process.stdout
        });

        readline.question('Enter character description: ', (answer) => {
            readline.close();
            resolve(answer.trim());
        });
    });
}

main().catch(console.error);
