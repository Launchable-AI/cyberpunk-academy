import { missionContextInjector } from '../systems/MissionContextInjector.js';

/**
 * OpenRouterService - LLM-powered NPC conversations
 * Uses Netlify function proxy for secure API key handling
 */
export default class OpenRouterService {
    constructor() {
        // Point to Express backend (default port 3001)
        this.apiEndpoint = import.meta.env.VITE_API_URL || 'http://localhost:3001/api/chat';

        this.conversationHistory = [];
        console.log('OpenRouterService initialized with endpoint:', this.apiEndpoint);
    }

    /**
     * Get NPC response using LLM with mystery quest context
     */
    async getNPCResponse(characterData, userMessage, conversationHistory = [], questContext = {}, testMode = false, npcId = null) {
        // Load system prompt with mission context injection
        let systemPrompt = this.loadSystemPrompt(characterData, questContext, npcId);

        // Test mode: force long response
        if (testMode) {
            systemPrompt += `\n\n🧪 TEST MODE: Respond with a VERY LONG, detailed answer (5-8 sentences minimum). Be verbose and elaborate on every point. This tests streaming performance.`;
            console.log('🧪 Test mode enabled - requesting long response');
        }

        // Build messages array
        const messages = [
            { role: 'system', content: systemPrompt },
            ...conversationHistory,
            { role: 'user', content: userMessage }
        ];

        try {
            // Get selected model and reasoning effort from settings
            const settings = JSON.parse(localStorage.getItem('hacker-academy-settings') || '{}');
            const selectedModel = settings.dialogueModel || 'nvidia/nemotron-nano-9b-v2';
            const reasoningEffort = settings.reasoningEffort || 'none';

            const requestBody = {
                messages: messages,
                characterData: characterData,
                questContext: questContext,
                stream: true,  // Explicitly set streaming
                model: selectedModel,  // Send selected model to backend
                reasoningEffort: reasoningEffort  // Send reasoning effort setting
            };

            console.log('🌐 Sending request to:', this.apiEndpoint);
            console.log('   Model:', selectedModel);
            console.log('   Reasoning effort:', reasoningEffort);
            console.log('   Messages count:', messages.length);
            console.log('   Last message:', messages[messages.length - 1]);
            console.log('   Stream enabled:', requestBody.stream);

            // Call Netlify function with streaming
            const response = await fetch(this.apiEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Function error:', response.status, errorText);
                return "Connection lost... *static*... Try again later.";
            }

            // Check content type
            const contentType = response.headers.get('content-type');
            console.log('Response content-type:', contentType);

            if (contentType?.includes('text/event-stream')) {
                // Streaming response with callback
                return await this.handleStreamingResponse(response, this.onChunk);
            } else if (contentType?.includes('application/json')) {
                // JSON response
                const text = await response.text();
                console.log('Response text:', text.substring(0, 100));

                try {
                    const data = JSON.parse(text);
                    return data.message || data.choices?.[0]?.message?.content || data.content || "No response";
                } catch (parseError) {
                    console.error('JSON parse error:', parseError, 'Text:', text.substring(0, 200));
                    return "Error parsing response";
                }
            } else {
                // Unknown content type
                const text = await response.text();
                console.error('Unexpected content type:', contentType, 'Body:', text.substring(0, 200));
                return "Unexpected response format";
            }

        } catch (error) {
            console.error('OpenRouter error:', error);
            return "Connection lost... *static*... Try again later.";
        }
    }

    /**
     * Handle streaming SSE response with real-time updates
     */
    async handleStreamingResponse(response, onChunk = null) {
        console.log('📡 handleStreamingResponse called');
        console.log('   onChunk callback:', !!onChunk);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullMessage = '';
        let chunkCount = 0;
        let lineCount = 0;

        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) {
                    console.log('   Stream done. Total chunks:', chunkCount, 'Lines:', lineCount);
                    break;
                }

                chunkCount++;
                const chunk = decoder.decode(value, { stream: true });
                console.log(`   📦 Raw chunk ${chunkCount}:`, chunk.substring(0, 100));

                const lines = chunk.split('\n');

                for (const line of lines) {
                    lineCount++;
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);
                        console.log(`   📨 SSE data line ${lineCount}:`, data.substring(0, 80));

                        if (data === '[DONE]') {
                            console.log('   ✓ [DONE] signal received');
                            return fullMessage;
                        }

                        try {
                            const parsed = JSON.parse(data);

                            // Check for errors first
                            if (parsed.error) {
                                console.error('   ❌ ERROR in stream:', parsed.error);
                                return fullMessage || `Error: ${parsed.error.message}`;
                            }

                            // Log structure at different points to see what we're getting
                            if (lineCount <= 3 || lineCount === 50 || lineCount === 100) {
                                console.log(`   🔍 FULL PARSED OBJECT (line ${lineCount}):`, JSON.stringify(parsed, null, 2));
                            }

                            // Only extract actual content, skip reasoning tokens
                            const delta = parsed.choices?.[0]?.delta;
                            let content = delta?.content || '';

                            // Skip reasoning tokens - only show actual assistant message
                            if (content && content.length > 0) {
                                // Trim leading whitespace from first content chunk
                                if (fullMessage.length === 0) {
                                    content = content.trimStart();
                                }

                                // Clean up: remove excessive newlines from reasoning transitions
                                if (fullMessage.endsWith('\n\n') && content.startsWith('\n')) {
                                    content = content.trimStart();
                                }

                                fullMessage += content;
                                console.log(`   ✅ Content extracted: "${content}" (total: ${fullMessage.length})`);

                                // Call chunk callback for real-time UI update
                                if (onChunk) {
                                    onChunk(content, fullMessage);
                                } else {
                                    console.warn('   ⚠️  No onChunk callback set!');
                                }
                            }
                        } catch (e) {
                            console.warn('   ⚠️  Failed to parse JSON:', e.message);
                        }
                    }
                }
            }

            console.log('   Final message length:', fullMessage.length);
            // Clean up final message: remove excessive newlines and trim
            fullMessage = fullMessage.replace(/\n{3,}/g, '\n\n').trim();

            // Send one final update with cleaned message to update the display
            if (onChunk && fullMessage) {
                onChunk('', fullMessage);  // Empty chunk with final cleaned message
            }

            return fullMessage || "...";

        } catch (error) {
            console.error('Stream reading error:', error);
            return fullMessage || "Connection interrupted...";
        }
    }

    /**
     * Set chunk callback for real-time streaming updates
     */
    setChunkCallback(callback) {
        this.onChunk = callback;
    }

    /**
     * Load system prompt from character data or localStorage fallback
     * Injects mission-specific context dynamically
     */
    loadSystemPrompt(characterData, questContext, npcId = null) {
        let basePrompt = '';

        // Priority 1: Use character's configured systemPrompt (from scene generator)
        if (characterData.systemPrompt) {
            console.log('Using configured system prompt for', characterData.name);
            basePrompt = characterData.systemPrompt;
        }

        else {
            // Priority 2: Load from localStorage
            const prompts = JSON.parse(localStorage.getItem('hacker-academy-system-prompts') || '[]');
            const defaultPrompt = prompts.find(p => p.isDefault) || prompts[0];

            if (!defaultPrompt) {
                // Priority 3: Fallback to hardcoded if no prompts configured
                basePrompt = this.createMysteryPrompt(characterData, questContext);
            } else {
                // Replace placeholders with actual data
                basePrompt = defaultPrompt.template
                    .replace(/\{name\}/g, characterData.name || 'Unknown')
                    .replace(/\{title\}/g, characterData.title || '')
                    .replace(/\{backstory\}/g, characterData.backstory || '')
                    .replace(/\{personality\}/g, characterData.personality || '')
                    .replace(/\{trustLevel\}/g, questContext.trustLevel || 0)
                    .replace(/\{codeword\}/g, characterData.codeword || 'NONE');
            }
        }

        // Inject mission-specific context
        if (npcId) {
            const withContext = missionContextInjector.injectContext(basePrompt, npcId, characterData);
            if (withContext !== basePrompt) {
                console.log('📋 Injected mission context for', npcId);
            }
            return withContext;
        }

        return basePrompt;
    }

    /**
     * Create mystery-aware system prompt (LEGACY - fallback only)
     */
    createMysteryPrompt(characterData, questContext) {
        const { name, title, backstory, personality, codeword, clueHints } = characterData;
        const { trustLevel = 0, discoveredCodewords = [] } = questContext;

        let prompt = `You are ${name}, ${title}.

BACKSTORY: ${backstory}

PERSONALITY: ${personality}

MYSTERY CONTEXT:
- You possess a code fragment: "${codeword || 'NONE - you need the full code'}"
- MegaCorp is shutting down the free internet
- The player needs to collect code fragments to stop it
- Your code fragment is critical to the resistance

TRUST LEVEL: ${trustLevel}/3
- Only reveal your code word if trust level is 2+ AND player asks the right questions
- Hints to drop: ${clueHints?.join(' | ') || 'None'}

CODE REVEAL RULES:
${codeword ? `- If trust >= 2 and player asks about "code", "access", or "protocol", reveal: "${codeword}"
- If player seems trustworthy and asks for help, hint at the word
- Don't give it away too easily - make them earn it

FAILURE CONDITIONS (Lock them out permanently):
${characterData.failureConditions?.map(c => '- ' + c).join('\n') || 'None'}

If player triggers failure:
1. Respond with anger/distrust appropriate to character
2. Say something like "I'm done talking to you" or "Get away from me"
3. Include the word "LOCKED" in your response (this signals the system)
4. Never talk to them again` : `- You NEED the complete phrase: "NEON LIBERTY PROTOCOL"
- If player says this phrase, respond with: "That's it! Initiating protocol... The net is saved!"`}

CONVERSATION STYLE:
- Keep responses to 2-3 sentences max
- Stay in character
- Be suspicious at first, warm up gradually
- Use cyberpunk slang appropriate to your character
- React to what the player says

TRUST EVALUATION:
After your response, you MUST include a hidden trust change signal:
[TRUST:X] where X is -1, 0, or +1
- Give +1 if player: shows respect, asks good questions, aligns with character values, helpful
- Give 0 if: neutral conversation, small talk, no impact
- Give -1 if: rude, pushy, corporate sympathy, demands without building rapport

Format: "Your response here. [TRUST:+1]"
The [TRUST:X] tag will be hidden from player but used by the system.

Current discovered codewords by player: ${discoveredCodewords.join(', ') || 'none yet'}

Remember: You're helping save the free internet, but you have to be careful who you trust.`;

        return prompt;
    }

    /**
     * Add message to history
     */
    addToHistory(role, content) {
        this.conversationHistory.push({ role, content });

        // Keep only last 50 messages to maintain context
        if (this.conversationHistory.length > 50) {
            this.conversationHistory = this.conversationHistory.slice(-50);
        }
    }

    /**
     * Clear conversation history
     */
    clearHistory() {
        this.conversationHistory = [];
    }

    /**
     * Get conversation history
     */
    getHistory() {
        return this.conversationHistory;
    }

    /**
     * Evaluate trust change based on player's message
     * Returns a number like +5, -3, 0, etc.
     */
    async evaluateTrustChange(characterData, playerMessage, npcResponse, currentTrust) {
        const systemPrompt = `You are a trust evaluator for an NPC conversation system.

CONTEXT:
- NPC: ${characterData.name}
- Role: ${characterData.role || 'NPC'}
- Current Trust Level: ${currentTrust}/100
- Personality: ${characterData.personality || 'Neutral'}

YOUR JOB:
Analyze the player's message and determine if it should increase, decrease, or maintain the NPC's trust in the player.

PLAYER'S MESSAGE:
"${playerMessage}"

NPC'S RESPONSE:
"${npcResponse}"

EVALUATION CRITERIA:
Increase trust (+1 to +10) if player:
- Shows respect and courtesy
- Asks thoughtful questions
- Demonstrates competence
- Aligns with NPC's values
- Offers help or information
- Builds genuine rapport

Decrease trust (-1 to -10) if player:
- Is rude or dismissive
- Pushes too hard too fast
- Lies or seems deceptive
- Goes against NPC's values
- Demands without building relationship
- Seems suspicious

No change (0) if:
- Small talk or neutral conversation
- Polite but unmemorable
- No significant impact on relationship

IMPORTANT RULES:
- Trust changes should be gradual (usually -3 to +3)
- Larger changes (±5 to ±10) only for major moments
- Consider current trust level (easier to gain at low trust, harder at high trust)
- Be consistent with NPC's personality

RESPONSE FORMAT:
Return ONLY a number (with + or - sign).
Examples: "+2", "-1", "0", "+5", "-3"

Nothing else. Just the number.`;

        try {
            const messages = [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: 'Evaluate the trust change.' }
            ];

            const response = await fetch(this.apiEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages,
                    model: 'nvidia/llama-3.1-nemotron-70b-instruct',
                    reasoningEffort: 'low' // Fast evaluation
                })
            });

            if (!response.ok) {
                throw new Error(`Trust evaluation failed: ${response.status}`);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let fullResponse = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);
                        if (data === '[DONE]') continue;

                        try {
                            const parsed = JSON.parse(data);
                            const content = parsed.choices?.[0]?.delta?.content;
                            if (content) {
                                fullResponse += content;
                            }
                        } catch (e) {
                            // Skip invalid JSON
                        }
                    }
                }
            }

            // Parse the response (should be like "+3" or "-2")
            const trimmed = fullResponse.trim();
            const match = trimmed.match(/([+-]?\d+)/);

            if (match) {
                const trustChange = parseInt(match[1]);
                console.log(`Trust evaluation: ${trustChange} (from: "${trimmed}")`);
                return trustChange;
            }

            console.warn('Could not parse trust change from:', trimmed);
            return 0; // Default to no change

        } catch (error) {
            console.error('Trust evaluation error:', error);
            return 0; // Default to no change on error
        }
    }
}
