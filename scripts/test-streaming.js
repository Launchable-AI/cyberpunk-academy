#!/usr/bin/env node
/**
 * Direct OpenRouter streaming test
 * Tests time-to-first-token and streaming performance
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env.local') });

const API_KEY = process.env.OPENROUTER_API_KEY;
const MODEL = process.env.OPENROUTER_MODEL || 'x-ai/grok-4-fast';

if (!API_KEY) {
    console.error('❌ OPENROUTER_API_KEY not found in .env.local');
    process.exit(1);
}

async function testStreaming() {
    console.log('═══════════════════════════════════════');
    console.log('OpenRouter Streaming Test');
    console.log('═══════════════════════════════════════');
    console.log('Model:', MODEL);
    console.log('Testing time-to-first-token...\n');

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
                model: MODEL,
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

        console.log('Response started. Reading stream...\n');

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
                        console.log('\n');
                        console.log('═══════════════════════════════════════');
                        console.log('Results:');
                        console.log('═══════════════════════════════════════');
                        console.log(`Time to first token: ${firstTokenTime - startTime}ms`);
                        console.log(`Total time: ${totalTime}ms`);
                        console.log(`Tokens received: ${tokenCount}`);
                        console.log(`Full response length: ${fullResponse.length} chars`);
                        console.log('\nResponse:');
                        console.log(fullResponse);
                        return;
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

// Run test
testStreaming();
