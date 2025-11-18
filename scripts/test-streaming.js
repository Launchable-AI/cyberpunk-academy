#!/usr/bin/env node
/**
 * OpenRouter Model Comparison Test
 * Compares streaming performance of different models
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env.local') });

const API_KEY = process.env.OPENROUTER_API_KEY;

if (!API_KEY) {
    console.error('❌ OPENROUTER_API_KEY not found in .env.local');
    process.exit(1);
}

// Models to test
const MODELS = [
    { name: 'Mixtral-8x7b', id: 'mistralai/mixtral-8x7b-instruct' },
    { name: 'Grok-4-fast', id: 'x-ai/grok-4-fast' }
];

async function testModel(modelId, modelName) {
    console.log(`\n[${modelName}] Testing...`);

    const startTime = Date.now();
    let firstTokenTime = null;
    let tokenCount = 0;
    let fullResponse = '';

    try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: modelId,
                messages: [
                    {
                        role: 'user',
                        content: 'Write a detailed paragraph about cyberpunk cities.'
                    }
                ],
                max_tokens: 200,
                temperature: 0.85,
                stream: true
            })
        });

        if (!response.ok) {
            const error = await response.text();
            console.error('API Error:', error);
            return;
        }


        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);

                    if (data === '[DONE]') {
                        const totalTime = Date.now() - startTime;
                        console.log('');
                        return {
                            model: modelName,
                            firstToken: firstTokenTime - startTime,
                            totalTime: totalTime,
                            tokenCount: tokenCount,
                            responseLength: fullResponse.length,
                            response: fullResponse
                        };
                    }

                    try {
                        const parsed = JSON.parse(data);
                        const content = parsed.choices?.[0]?.delta?.content;

                        if (content) {
                            if (!firstTokenTime) {
                                firstTokenTime = Date.now();
                                const latency = firstTokenTime - startTime;
                                console.log(`⚡ FIRST TOKEN! Latency: ${latency}ms`);
                                console.log('Streaming: ');
                            }

                            tokenCount++;
                            fullResponse += content;
                            process.stdout.write(content);
                        }
                    } catch (e) {
                        // Skip invalid JSON
                    }
                }
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

// Run comparison of both models
async function runComparison() {
    console.log('Testing both models...\n');

    const results = [];

    for (const model of MODELS) {
        const result = await testModel(model.id, model.name);
        if (result) {
            results.push(result);
        }
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Comparison table
    console.log('\n═══════════════════════════════════════');
    console.log('   Performance Comparison');
    console.log('═══════════════════════════════════════\n');

    console.log('┌─────────────────┬──────────────┬─────────────┐');
    console.log('│ Model           │ First Token  │ Total Time  │');
    console.log('├─────────────────┼──────────────┼─────────────┤');

    results.forEach(r => {
        const model = r.model.padEnd(15);
        const firstToken = `${r.firstToken}ms`.padEnd(12);
        const totalTime = `${r.totalTime}ms`.padEnd(11);
        console.log(`│ ${model} │ ${firstToken} │ ${totalTime} │`);
    });

    console.log('└─────────────────┴──────────────┴─────────────┘\n');

    // Speed comparison
    const fastest = results.reduce((prev, curr) =>
        curr.firstToken < prev.firstToken ? curr : prev
    );

    console.log('Speed Comparison:');
    results.forEach(r => {
        const ratio = (r.firstToken / fastest.firstToken).toFixed(2);
        const badge = r === fastest ? '⚡ FASTEST' : '';
        console.log(`  ${r.model}: ${ratio}x ${badge}`);
    });

    console.log(`\n✅ Recommended: ${fastest.model}`);
    console.log(`   ${fastest.firstToken}ms first token\n`);
}

runComparison().catch(console.error);
