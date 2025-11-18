/**
 * Smart Map Generator with Extended Thinking
 * Uses Claude Sonnet 4.5 with reasoning for coherent map generation
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class SmartMapGenerator {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.model = 'anthropic/claude-sonnet-4.5';
        this.logsDir = path.join(__dirname, '../logs/map-generation');
        this.logDir = this.logsDir; // Alias for consistency

        // Ensure logs directory exists
        if (!fs.existsSync(this.logsDir)) {
            fs.mkdirSync(this.logsDir, { recursive: true });
        }
    }

    /**
     * Generate a complete coherent map
     */
    async generateMap(prompt, dimensions = { width: 64, height: 48 }) {
        const sessionId = Date.now();
        const logFile = path.join(this.logsDir, `generation_${sessionId}.json`);

        console.log(`🎨 Starting smart map generation (Session: ${sessionId})`);
        console.log(`   Prompt: "${prompt}"`);
        console.log(`   Model: ${this.model}`);
        console.log(`   Log: ${logFile}`);

        const log = {
            sessionId,
            prompt,
            model: this.model,
            dimensions,
            startTime: new Date().toISOString(),
            stages: []
        };

        try {
            // Stage 1: Strategic Planning
            console.log('\n📋 Stage 1: Strategic Planning...');
            const planning = await this.planZones(prompt, dimensions);
            log.stages.push({
                stage: 'planning',
                reasoning: planning.reasoning,
                output: planning.zones,
                timestamp: new Date().toISOString()
            });
            console.log(`   ✓ Planned ${planning.zones.zones.length} zones`);

            // Stage 2: Tile Placement
            console.log('\n🎯 Stage 2: Tile Placement...');
            const placement = await this.placeTiles(planning.zones, dimensions);
            log.stages.push({
                stage: 'placement',
                reasoning: placement.reasoning,
                output: { tileCount: placement.tiles.length },
                timestamp: new Date().toISOString()
            });
            console.log(`   ✓ Placed ${placement.tiles.length} tiles`);

            // Final map
            const finalMap = {
                width: dimensions.width,
                height: dimensions.height,
                tiles: placement.tiles,
                zones: planning.zones.zones,
                metadata: {
                    prompt,
                    generatedAt: new Date().toISOString(),
                    model: this.model,
                    sessionId
                }
            };

            log.endTime = new Date().toISOString();
            log.success = true;
            log.result = finalMap;

            // Write log file
            fs.writeFileSync(logFile, JSON.stringify(log, null, 2));
            console.log(`\n✓ Map generation complete!`);
            console.log(`   Total tiles: ${placement.tiles.length}`);
            console.log(`   Log saved: ${logFile}`);

            return finalMap;

        } catch (error) {
            log.error = error.message;
            log.endTime = new Date().toISOString();
            log.success = false;

            fs.writeFileSync(logFile, JSON.stringify(log, null, 2));
            console.error('✗ Generation failed:', error);
            throw error;
        }
    }

    /**
     * Stage 1: Strategic zone planning with reasoning
     */
    async planZones(prompt, dimensions) {
        console.log('🔍 Planning zones with model:', this.model);
        console.log('🔍 API Key present:', !!this.apiKey);
        console.log('🔍 API Key starts with:', this.apiKey?.substring(0, 15) + '...');

        const response = await fetch('https://openrouter.ai/api/v1/responses', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: this.model,
                input: [{
                    type: 'message',
                    content: [{
                        type: 'input_text',
                        text: `You are a master cyberpunk city planner creating a COMPLETE ${dimensions.width}×${dimensions.height} tile map (${dimensions.width * dimensions.height} total tiles).

User request: "${prompt}"

CRITICAL: This must be a FULL, COMPLETE map covering the ENTIRE ${dimensions.width}×${dimensions.height} grid. Not just a few examples - FILL THE ENTIRE SPACE.

Think deeply through:
1. Overall city structure - what's the layout philosophy?
2. Road network - main arteries and side streets covering the whole map
3. Building placement - fill 40-50% of map with building blocks
4. Special zones - markets, tech labs, industrial areas (20-30% of map)
5. Connectivity - ensure every area is accessible
6. Visual variety - mix different zone types

Create a COMPREHENSIVE zone layout that covers the ENTIRE map:
- Main roads: 5 tiles wide, spanning full width/height
- Side streets: 3 tiles wide, creating city grid
- Building blocks: 8-15 tiles each, multiple blocks filling 40% of map
- Market districts: 15-25 tile zones for markets (each stall is 5×5)
- Tech areas: 10-20 tile zones
- Alleys: Between all buildings

IMPORTANT: Plan enough zones to cover 90%+ of the ${dimensions.width}×${dimensions.height} map.

Return ONLY valid JSON with 15-25 zones:
{
  "zones": [
    {"id": "main-street", "type": "street", "bounds": {"x": 0, "y": 20, "width": 64, "height": 5}, "notes": "horizontal main road"},
    {"id": "market-plaza", "type": "market", "bounds": {"x": 15, "y": 5, "width": 25, "height": 12}, "notes": "central market area"}
  ],
  "roads": [
    {"from": {"x": 0, "y": 22}, "to": {"x": 64, "y": 22}, "width": 5, "type": "main"}
  ],
  "description": "Overall layout description"
}`
                    }]
                }],
                reasoning: {
                    effort: 'high',
                    type: 'enabled'
                }
            })
        });

        console.log('🔍 Response status:', response.status);
        console.log('🔍 Response headers:', Object.fromEntries(response.headers.entries()));

        if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ API Error Response:', errorText);

            // Write error to log file
            const errorDir = path.join(__dirname, '../logs/error');
            if (!fs.existsSync(errorDir)) {
                fs.mkdirSync(errorDir, { recursive: true });
            }
            const errorLogPath = path.join(errorDir, `error_planning_${Date.now()}.json`);
            fs.writeFileSync(errorLogPath, JSON.stringify({
                timestamp: new Date().toISOString(),
                stage: 'planning',
                status: response.status,
                headers: Object.fromEntries(response.headers.entries()),
                error: errorText,
                request: {
                    model: this.model,
                    prompt: prompt,
                    dimensions: dimensions
                }
            }, null, 2));
            console.log(`📝 Error logged to: ${errorLogPath}`);

            throw new Error(`Planning API failed: ${response.status} - ${errorText}`);
        }

        const result = await response.json();

        // Extract reasoning and output
        const reasoning = result.output?.find(o => o.type === 'reasoning');
        const message = result.output?.find(o => o.type === 'message');
        const content = message?.content?.find(c => c.type === 'output_text')?.text;

        if (!content) {
            throw new Error('No output from planning stage');
        }

        let zones;
        try {
            zones = JSON.parse(this.extractJSON(content));
        } catch (error) {
            // Log full response on JSON error
            const errorLog = {
                stage: 'planning',
                error: error.message,
                rawContent: content,
                timestamp: new Date().toISOString()
            };
            const errorFile = path.join(this.logsDir, `error_planning_${Date.now()}.json`);
            fs.writeFileSync(errorFile, JSON.stringify(errorLog, null, 2));
            console.error(`✗ JSON parse error. Full response saved to: ${errorFile}`);
            throw new Error(`Planning JSON parse failed. See: ${errorFile}`);
        }

        return {
            zones,
            reasoning: reasoning?.summary || [],
            usage: result.usage
        };
    }

    /**
     * Stage 2: Detailed tile placement with reasoning
     */
    async placeTiles(zoneLayout, dimensions) {
        const response = await fetch('https://openrouter.ai/api/v1/responses', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: this.model,
                input: [{
                    type: 'message',
                    role: 'user',
                    content: [{
                        type: 'input_text',
                        text: `You are creating a COMPLETE ${dimensions.width}×${dimensions.height} tile map (${dimensions.width * dimensions.height} = ${dimensions.width * dimensions.height} total tiles).

CRITICAL: You must generate tiles for the ENTIRE map. This means approximately ${dimensions.width * dimensions.height} tiles total.

ZONE LAYOUT TO FILL:
${JSON.stringify(zoneLayout, null, 2)}

OBJECT-LEVEL THINKING:
- Market stall object = 5×5 tiles = 25 tiles
- Building block (8×8) = 64 tiles
- Road segment (64×5) = 320 tiles

For this ${dimensions.width}×${dimensions.height} map, you need approximately ${Math.floor(dimensions.width * dimensions.height * 0.85)} tiles to achieve 85% coverage.

TILESET RULES:
1. STREETS (road, sidewalk, grate):
   - Roads: 3-5 tiles wide, connected network
   - Sidewalks: 1-2 tiles bordering roads
   - Use 'road' for driving surface, 'sidewalk' for borders

2. BUILDINGS (building, window, roof, vent):
   - Solid rectangular blocks, minimum 4×4
   - Use 'building' for walls, 'window' for variety
   - Buildings should fill building zones

3. MARKETS (market-stall):
   - Market tileset has 16 unique stall objects (4×4 grid in source)
   - Each stall object occupies 5×5 tiles when placed in game
   - Arrange in organized rows/grids with spacing
   - Leave 2-3 tile walkways between stalls for access
   - Use variety from all 16 stall types

4. TECH INTERIORS (metal-floor, server-base, conduit, circuit):
   - Server rooms: rows of server-base
   - Circuits for tech aesthetic
   - Use for tech-lab zones

5. ALLEYS (alley-ground, puddle, brick-wall):
   - Narrow passages 2-3 tiles wide
   - Connect between buildings
   - Add puddles for atmosphere

6. INDUSTRIAL (metal-plate, oil-stain, hazard-stripe):
   - Large open warehouse floors
   - Hazard stripes mark areas
   - Industrial zones use metal-plate base

Think through EACH zone systematically and generate EVERY SINGLE TILE to fill it completely.

For each zone:
1. Calculate how many tiles needed to fill it
2. Generate all those tiles with appropriate types
3. Ensure no gaps - fill completely

Return ONLY valid JSON with ~${Math.floor(dimensions.width * dimensions.height * 0.85)} tiles (COMPLETE map):
{
  "tiles": [
    {"x": 0, "y": 20, "type": "road"},
    {"x": 1, "y": 20, "type": "road"},
    ... CONTINUE FOR EVERY SINGLE TILE ...
    (Generate ~${Math.floor(dimensions.width * dimensions.height * 0.85)} tile entries)
  ],
  "description": "Complete map description"
}

CRITICAL: Generate the FULL tile array. For ${dimensions.width}×${dimensions.height} map, that means ~${Math.floor(dimensions.width * dimensions.height * 0.85)} entries. Fill ALL zones completely.`
                    }]
                }],
                reasoning: {
                    effort: 'high',
                    type: 'enabled'
                }
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ Placement API Error:', errorText);

            // Write error to log file
            const errorDir = path.join(__dirname, '../logs/error');
            if (!fs.existsSync(errorDir)) {
                fs.mkdirSync(errorDir, { recursive: true });
            }
            const errorLogPath = path.join(errorDir, `error_placement_${Date.now()}.json`);
            fs.writeFileSync(errorLogPath, JSON.stringify({
                timestamp: new Date().toISOString(),
                stage: 'placement',
                status: response.status,
                headers: Object.fromEntries(response.headers.entries()),
                error: errorText,
                request: {
                    model: this.model,
                    zoneLayout: zoneLayout,
                    dimensions: dimensions
                }
            }, null, 2));
            console.log(`📝 Error logged to: ${errorLogPath}`);

            throw new Error(`Placement API failed: ${response.status} - ${errorText}`);
        }

        const result = await response.json();

        const reasoning = result.output?.find(o => o.type === 'reasoning');
        const message = result.output?.find(o => o.type === 'message');
        const content = message?.content?.find(c => c.type === 'output_text')?.text;

        if (!content) {
            throw new Error('No output from placement stage');
        }

        let tilesData;
        try {
            tilesData = JSON.parse(this.extractJSON(content));
        } catch (error) {
            // Log full response on JSON error
            const errorLog = {
                stage: 'placement',
                error: error.message,
                rawContent: content,
                contentLength: content.length,
                timestamp: new Date().toISOString()
            };
            const errorFile = path.join(this.logsDir, `error_placement_${Date.now()}.json`);
            fs.writeFileSync(errorFile, JSON.stringify(errorLog, null, 2));
            console.error(`✗ JSON parse error at position. Full response saved to: ${errorFile}`);
            console.error(`   Content length: ${content.length} chars`);
            throw new Error(`Placement JSON parse failed. See: ${errorFile}`);
        }

        return {
            tiles: tilesData.tiles,
            reasoning: reasoning?.summary || [],
            usage: result.usage
        };
    }

    extractJSON(content) {
        const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/) ||
                         content.match(/```\s*([\s\S]*?)\s*```/) ||
                         content.match(/\{[\s\S]*\}/);

        if (!jsonMatch) {
            throw new Error('No JSON found in response');
        }

        return jsonMatch[1] || jsonMatch[0];
    }
}
