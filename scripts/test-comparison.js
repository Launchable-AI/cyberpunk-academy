#!/usr/bin/env node
import './test-streaming.js';

// Comparison logic appended to test-streaming.js
async function runComparison() {
    console.log('═══════════════════════════════════════');
    console.log('   OpenRouter Model Comparison');
    console.log('═══════════════════════════════════════');

    const MODELS = [
        { name: 'Mixtral-8x7b', id: 'mistralai/mixtral-8x7b-instruct' },
        { name: 'Grok-4-fast', id: 'x-ai/grok-4-fast' }
    ];

    const results = [];

    for (const model of MODELS) {
        const result = await testModel(model.id, model.name);
        if (result) {
            results.push(result);
        }
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Display comparison table
    console.log('\n═══════════════════════════════════════');
    console.log('   Results');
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

    // Calculate speedup
    const fastest = results.reduce((prev, curr) =>
        curr.firstToken < prev.firstToken ? curr : prev
    );

    console.log('Relative Speed (First Token):');
    results.forEach(r => {
        const ratio = (r.firstToken / fastest.firstToken).toFixed(2);
        const winner = r === fastest ? '⚡ FASTEST' : '';
        console.log(`  ${r.model}: ${ratio}x ${winner}`);
    });

    console.log(`\n✅ Recommended: ${fastest.model}`);
    console.log(`   First token in ${fastest.firstToken}ms\n`);
}

runComparison().catch(console.error);
