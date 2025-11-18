#!/usr/bin/env node

import dotenv from 'dotenv';
import Replicate from 'replicate';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env.local') });

const apiKey = process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;

console.log('Testing Replicate API connection...');
console.log('API Key present:', !!apiKey);
console.log('API Key length:', apiKey ? apiKey.length : 0);
console.log('API Key prefix:', apiKey ? apiKey.substring(0, 6) + '...' : 'none');

const replicate = new Replicate({
    auth: apiKey,
});

// Test with a simple, fast model
console.log('\nAttempting to run test generation...');

try {
    const output = await replicate.run(
        "black-forest-labs/flux-schnell",
        {
            input: {
                prompt: "test",
                num_outputs: 1
            }
        }
    );

    console.log('✓ Connection successful!');
    console.log('Output:', output);
} catch (error) {
    console.error('✗ Connection failed:', error.message);
    console.error('Full error:', error);
}
