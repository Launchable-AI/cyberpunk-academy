#!/usr/bin/env node

import dotenv from 'dotenv';
import Replicate from 'replicate';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env.local') });

const replicate = new Replicate({
    auth: process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN,
});

console.log('Testing Ideogram output format...\n');

const output = await replicate.run(
    "ideogram-ai/ideogram-v3-turbo",
    {
        input: {
            prompt: "test pixel art",
            aspect_ratio: "1:1",
            style_type: "General"
        }
    }
);

console.log('Output type:', typeof output);
console.log('Output is array:', Array.isArray(output));
console.log('Output:', output);

if (Array.isArray(output)) {
    console.log('\nFirst element:');
    console.log('Type:', typeof output[0]);
    console.log('Value:', output[0]);

    if (typeof output[0] === 'string') {
        console.log('\n✓ Output[0] is a URL string:', output[0]);
    }
}
