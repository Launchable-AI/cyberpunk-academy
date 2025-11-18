#!/usr/bin/env node

/**
 * Test OpenRouter Responses API background/async mode
 * Tests if background: true works and how to retrieve results
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env.local') });

const API_KEY = process.env.OPENROUTER_API_KEY;

async function testBackgroundMode() {
    console.log('🧪 Testing OpenRouter Responses API - Background Mode\n');
    console.log('API Key:', API_KEY?.substring(0, 20) + '...\n');

    // Test 1: Send request with background: true
    console.log('📤 Test 1: Sending request with background: true...\n');

    const requestBody = {
        model: 'anthropic/claude-sonnet-4.5',
        input: [{
            type: 'message',
            role: 'user',
            content: [{
                type: 'input_text',
                text: 'Write a short haiku about cyberpunk cities.'
            }]
        }],
        reasoning: {
            effort: 'medium'
        },
        background: true,  // ← ASYNC MODE
        max_output_tokens: 500
    };

    try {
        const response = await fetch('https://openrouter.ai/api/v1/responses', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });

        console.log('📥 Response Status:', response.status);
        console.log('📥 Response Headers:', Object.fromEntries(response.headers.entries()), '\n');

        const result = await response.json();
        console.log('📥 Response Body:\n', JSON.stringify(result, null, 2), '\n');

        // Check response structure
        console.log('🔍 Analysis:');
        console.log('  - Has ID:', !!result.id);
        console.log('  - ID Value:', result.id);
        console.log('  - Status:', result.status);
        console.log('  - Has Output:', !!result.output);
        console.log('  - Output Length:', result.output?.length);

        // If queued/in_progress, try to poll
        if (result.status === 'queued' || result.status === 'in_progress') {
            console.log('\n⏳ Response is not complete yet. Status:', result.status);
            console.log('   Response ID:', result.id);
            console.log('\n🔄 Attempting to retrieve with previous_response_id...\n');

            // Test 2: Try to retrieve using previous_response_id
            await pollForResult(result.id);
        } else if (result.status === 'completed') {
            console.log('\n✅ Response completed immediately!');
            console.log('   Output:', result.output);
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error('   Stack:', error.stack);
    }
}

async function pollForResult(responseId) {
    console.log('Polling for response ID:', responseId);

    // Try using previous_response_id to continue/check status
    const pollRequest = {
        model: 'anthropic/claude-sonnet-4.5',
        input: 'continue',  // Minimal input
        previous_response_id: responseId
    };

    try {
        const response = await fetch('https://openrouter.ai/api/v1/responses', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(pollRequest)
        });

        console.log('📥 Poll Response Status:', response.status);
        const result = await response.json();
        console.log('📥 Poll Response:\n', JSON.stringify(result, null, 2), '\n');

        console.log('🔍 Poll Analysis:');
        console.log('  - Status:', result.status);
        console.log('  - Has Output:', !!result.output);

        return result;

    } catch (error) {
        console.error('❌ Poll Error:', error.message);
    }

    // Also try GET request (might not be supported)
    console.log('\n🔄 Trying GET /responses/' + responseId + '...\n');
    try {
        const getResponse = await fetch(`https://openrouter.ai/api/v1/responses/${responseId}`, {
            headers: {
                'Authorization': `Bearer ${API_KEY}`
            }
        });

        console.log('📥 GET Response Status:', getResponse.status);
        if (getResponse.ok) {
            const getResult = await getResponse.json();
            console.log('📥 GET Response:\n', JSON.stringify(getResult, null, 2));
        } else {
            const errorText = await getResponse.text();
            console.log('❌ GET Error:', errorText);
        }
    } catch (error) {
        console.error('❌ GET Error:', error.message);
    }
}

// Run test
console.log('═'.repeat(60));
console.log('  OpenRouter Async Responses Test');
console.log('═'.repeat(60), '\n');

testBackgroundMode().catch(console.error);
