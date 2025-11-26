/**
 * Hacker Academy Backend Server
 * Handles LLM API calls with streaming responses
 * Can run locally or deploy to AWS
 */

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import getPort from "get-port";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer } from "http";
import { TerminalServer } from "./terminal-server.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: ".env.local" });

const app = express();
const PREFERRED_PORT = parseInt(process.env.PORT || "3001");

// Middleware
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
      "http://localhost:3000",
      process.env.FRONTEND_URL,
    ].filter(Boolean),
    credentials: true,
  }),
);
app.use(express.json({ limit: "50mb" })); // Increase limit for base64 images
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Serve generated scenes
app.use(
  "/assets/scenes",
  express.static(path.join(__dirname, "../public/assets/scenes")),
);

// Serve character assets (for resume with file paths)
app.use(
  "/character-assets",
  express.static(path.join(__dirname, "../public/assets/characters")),
);

// Serve character assets at /assets/characters/ path (for CharacterSelector)
app.use(
  "/assets/characters",
  express.static(path.join(__dirname, "../public/assets/characters")),
);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "hacker-academy-api" });
});

/**
 * Get all prompts
 */
app.get("/api/prompts", (req, res) => {
  try {
    const promptsPath = path.join(__dirname, "../config/prompts.json");
    const prompts = JSON.parse(fs.readFileSync(promptsPath, "utf8"));
    return res.json(prompts);
  } catch (error) {
    console.error("Load prompts error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Save all prompts
 */
app.put("/api/prompts", (req, res) => {
  try {
    const promptsPath = path.join(__dirname, "../config/prompts.json");
    fs.writeFileSync(promptsPath, JSON.stringify(req.body, null, 2));
    console.log("✓ Prompts saved");
    return res.json({ success: true });
  } catch (error) {
    console.error("Save prompts error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Get all scenes
 */
app.get("/api/scenes", (req, res) => {
  try {
    const scenesPath = path.join(__dirname, "../data/scenes");

    // Create directory if it doesn't exist
    if (!fs.existsSync(scenesPath)) {
      fs.mkdirSync(scenesPath, { recursive: true });
      return res.json([]);
    }

    // Read all scene files
    const files = fs.readdirSync(scenesPath).filter(f => f.endsWith('.json'));
    const scenes = files.map(file => {
      const content = fs.readFileSync(path.join(scenesPath, file), 'utf8');
      return JSON.parse(content);
    });

    console.log(`✓ Loaded ${scenes.length} scenes`);
    return res.json(scenes);
  } catch (error) {
    console.error("Load scenes error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Save a scene
 */
app.post("/api/scenes", (req, res) => {
  try {
    const scene = req.body;

    if (!scene.id) {
      return res.status(400).json({ error: "Scene ID is required" });
    }

    const scenesPath = path.join(__dirname, "../data/scenes");

    // Create directory if it doesn't exist
    if (!fs.existsSync(scenesPath)) {
      fs.mkdirSync(scenesPath, { recursive: true });
    }

    const filePath = path.join(scenesPath, `${scene.id}.json`);
    fs.writeFileSync(filePath, JSON.stringify(scene, null, 2));

    console.log(`✓ Scene saved: ${scene.id}`);
    return res.json({ success: true, id: scene.id });
  } catch (error) {
    console.error("Save scene error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Delete a scene
 */
app.delete("/api/scenes/:id", (req, res) => {
  try {
    const sceneId = req.params.id;
    const scenesPath = path.join(__dirname, "../data/scenes");
    const filePath = path.join(scenesPath, `${sceneId}.json`);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "Scene not found" });
    }

    fs.unlinkSync(filePath);
    console.log(`✓ Scene deleted: ${sceneId}`);
    return res.json({ success: true });
  } catch (error) {
    console.error("Delete scene error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Get all worlds
 */
app.get("/api/worlds", (req, res) => {
  try {
    const worldsPath = path.join(__dirname, "../data/worlds");

    // Create directory if it doesn't exist
    if (!fs.existsSync(worldsPath)) {
      fs.mkdirSync(worldsPath, { recursive: true });
      return res.json([]);
    }

    // Read all world files
    const files = fs.readdirSync(worldsPath).filter(f => f.endsWith('.json'));
    const worlds = files.map(file => {
      const content = fs.readFileSync(path.join(worldsPath, file), 'utf8');
      return JSON.parse(content);
    });

    console.log(`✓ Loaded ${worlds.length} worlds`);
    return res.json(worlds);
  } catch (error) {
    console.error("Load worlds error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Save a world
 */
app.post("/api/worlds", (req, res) => {
  try {
    const world = req.body;

    if (!world.id) {
      return res.status(400).json({ error: "World ID is required" });
    }

    const worldsPath = path.join(__dirname, "../data/worlds");

    // Create directory if it doesn't exist
    if (!fs.existsSync(worldsPath)) {
      fs.mkdirSync(worldsPath, { recursive: true });
    }

    const filePath = path.join(worldsPath, `${world.id}.json`);
    fs.writeFileSync(filePath, JSON.stringify(world, null, 2));

    console.log(`✓ World saved: ${world.id}`);
    return res.json({ success: true, id: world.id });
  } catch (error) {
    console.error("Save world error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Delete a world
 */
app.delete("/api/worlds/:id", (req, res) => {
  try {
    const worldId = req.params.id;
    const worldsPath = path.join(__dirname, "../data/worlds");
    const filePath = path.join(worldsPath, `${worldId}.json`);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "World not found" });
    }

    fs.unlinkSync(filePath);
    console.log(`✓ World deleted: ${worldId}`);
    return res.json({ success: true });
  } catch (error) {
    console.error("Delete world error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Chat endpoint with SSE streaming
 */
app.post("/api/chat", async (req, res) => {
  const { messages, characterData, questContext, model, reasoningEffort } =
    req.body;

  // Validate input
  if (!messages || !Array.isArray(messages)) {
    return res
      .status(400)
      .json({ error: "Invalid request: messages required" });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "API key not configured" });
  }

  try {
    // Use model and reasoning from request or fall back to defaults
    const selectedModel =
      model || process.env.OPENROUTER_MODEL || "nvidia/nemotron-nano-9b-v2";
    const selectedReasoningEffort = reasoningEffort || "none";

    console.log("\n🔷 BACKEND: Processing chat request");
    console.log("   Model:", selectedModel);
    console.log("   Reasoning effort:", selectedReasoningEffort);
    console.log("   Incoming messages:", messages.length);

    // nvidia/nemotron DOES support system messages - don't merge!
    let processedMessages = messages;

    console.log("   Using messages as-is (model supports system role)");
    console.log(
      "   Messages:",
      JSON.stringify(
        messages.map((m) => ({
          role: m.role,
          contentLength: m.content.length,
        })),
        null,
        2,
      ),
    );

    // Set SSE headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    // Build OpenRouter request
    const openRouterRequest = {
      model: selectedModel,
      messages: processedMessages,
      // max_tokens: 500,  // Increased to give room for full responses
      temperature: 0.85,
      stream: true,
      provider: {
        sort: "latency", // Prioritize lowest latency providers
      },
    };

    // Add reasoning parameter if not 'none'
    if (selectedReasoningEffort && selectedReasoningEffort !== 'none') {
      openRouterRequest.reasoning = { effort: selectedReasoningEffort };
    }

    console.log("   📤 OpenRouter API request:");
    console.log(JSON.stringify(openRouterRequest, null, 2));

    // Call OpenRouter with streaming and provider routing for minimal latency
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(openRouterRequest),
      },
    );

    if (!response.ok) {
      const error = await response.text();
      console.error("OpenRouter error:", error);
      res.write(`data: ${JSON.stringify({ error: "API error" })}\n\n`);
      res.end();
      return;
    }

    // Stream the response to client
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let chunkNum = 0;
    let hasContent = false;

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          console.log(
            `   ✓ Stream complete. Total chunks: ${chunkNum}, Had content: ${hasContent}`,
          );
          res.write("data: [DONE]\n\n");
          res.end();
          break;
        }

        chunkNum++;
        // Decode and forward chunk
        const chunk = decoder.decode(value, { stream: true });

        // Check if chunk has content (sample first few)
        if (chunkNum <= 5 && chunk.includes('"content"')) {
          const contentMatch = chunk.match(/"content":"([^"]*)"/);
          if (contentMatch && contentMatch[1]) {
            console.log(
              `   ✅ BACKEND: Chunk ${chunkNum} has content: "${contentMatch[1]}"`,
            );
            hasContent = true;
          } else {
            console.log(`   ⚠️  BACKEND: Chunk ${chunkNum} content is empty`);
          }
        }

        res.write(chunk); // Forward SSE data as-is

        // Flush immediately for streaming
        if (res.flush) res.flush();
      }
    } catch (streamError) {
      console.error("Stream error:", streamError);
      res.end();
    }
  } catch (error) {
    console.error("Chat endpoint error:", error);
    if (!res.headersSent) {
      res
        .status(500)
        .json({ error: "Internal server error", details: error.message });
    } else {
      res.end();
    }
  }
});

/**
 * Smart map generation with reasoning (multi-stage)
 */
app.post("/api/smart-map-generate", async (req, res) => {
  const { prompt, dimensions } = req.body;

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "API key not configured" });
  }

  // API key loaded from environment

  try {
    const { SmartMapGenerator } = await import("./smart-map-generator.js");
    const generator = new SmartMapGenerator(apiKey);

    const map = await generator.generateMap(prompt, dimensions);

    return res.json(map);
  } catch (error) {
    console.error("Smart map generation error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * DEPRECATED
 * Map generation endpoint - returns structured JSON (no streaming)
 * this is no longer user
 */
// app.post('/api/map-generate', async (req, res) => {
//     const { messages } = req.body;
//
//     if (!messages || !Array.isArray(messages)) {
//         return res.status(400).json({ error: 'Invalid request: messages required' });
//     }
//
//     const apiKey = process.env.OPENROUTER_API_KEY;
//     if (!apiKey) {
//         return res.status(500).json({ error: 'API key not configured' });
//     }
//
//     try {
//         // Call OpenRouter WITHOUT streaming for structured output
//         const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
//             method: 'POST',
//             headers: {
//                 'Authorization': `Bearer ${apiKey}`,
//                 'Content-Type': 'application/json'
//             },
//             body: JSON.stringify({
//                 model: process.env.OPENROUTER_MODEL || 'nvidia/nemotron-nano-9b-v2',
//                 messages: messages,
//                 max_tokens: 2000,
//                 temperature: 0.3,
//                 stream: false,
//                 reasoning: { effort: "medium" }
//             })
//         });
//
//         if (!response.ok) {
//             const error = await response.text();
//             console.error('OpenRouter error:', error);
//             return res.status(500).json({ error: 'API error', details: error });
//         }
//
//         const data = await response.json();
//         return res.json(data);
//
//     } catch (error) {
//         console.error('Map generation error:', error);
//         return res.status(500).json({ error: 'Internal server error', details: error.message });
//     }
// });

/**
 * Character variant generation endpoint (Stages 1-3)
 */
app.post("/api/character-variants", async (req, res) => {
  const { prompt, spritePrompt, characterId } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt required" });
  }

  try {
    const { CharacterCreator } = await import("../scripts/CharacterCreator.js");
    const creator = new CharacterCreator();

    // Pass sprite prompt if provided (skip transformation)
    // If characterId is provided, update existing character instead of creating new one
    const result = await creator.createVariants(
      prompt,
      4,
      characterId,
      spritePrompt,
    );

    return res.json(result);
  } catch (error) {
    console.error("Character variant generation error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * List all characters
 */
app.get("/api/characters", async (req, res) => {
  try {
    const { CharacterPersistence } = await import(
      "../scripts/CharacterPersistence.js"
    );
    const persistence = new CharacterPersistence();

    const characters = persistence.listCharacters();

    return res.json({ characters });
  } catch (error) {
    console.error("List characters error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Get frame list for a character direction
 * Query params:
 *   - type: "original" (without _transparent) or "transparent" (with _transparent)
 */
app.get("/api/character-frames/:characterId/:direction", async (req, res) => {
  const { characterId, direction } = req.params;
  const { type = "transparent" } = req.query;

  if (!characterId || !direction) {
    return res.status(400).json({ error: "characterId and direction required" });
  }

  try {
    const framesDir = path.join(
      process.cwd(),
      "public/assets/characters",
      characterId,
      "frames",
      direction,
    );

    if (!fs.existsSync(framesDir)) {
      return res.json({ frames: [], error: "Frames directory not found" });
    }

    // List frames based on type
    const allFiles = fs.readdirSync(framesDir).filter(f => f.endsWith('.png')).sort();

    let frames;
    if (type === "original") {
      // Get original frames (without _transparent suffix)
      frames = allFiles
        .filter(f => !f.includes('_transparent'))
        .map(f => `/assets/characters/${characterId}/frames/${direction}/${f}`);
    } else {
      // Get transparent frames
      frames = allFiles
        .filter(f => f.includes('_transparent'))
        .map(f => `/assets/characters/${characterId}/frames/${direction}/${f}`);
    }

    return res.json({ frames, type, count: frames.length });
  } catch (error) {
    console.error("Get character frames error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Transform character prompt
 */
app.post("/api/character-transform", async (req, res) => {
  const { prompt, transformInstructions } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt required" });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "API key not configured" });
  }

  try {
    const fullPrompt = transformInstructions
      ? transformInstructions.replace("{USER_INPUT}", prompt)
      : `Transform "${prompt}" into a pixel art sprite prompt.`;

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "nvidia/nemotron-nano-9b-v2",
          messages: [{ role: "user", content: fullPrompt }],
          //reasoning: { effort: "low" },
          reasoning: { effort: "none" },
        }),
      },
    );

    const data = await response.json();
    const spritePrompt = data.choices[0].message.content;

    return res.json({ spritePrompt });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Update character name and prompt
 */
app.patch("/api/characters/:characterId/update-identity", async (req, res) => {
  const { characterId } = req.params;
  const { name, prompt } = req.body;

  if (!name && !prompt) {
    return res.status(400).json({ error: "Name or prompt required" });
  }

  try {
    const { CharacterPersistence } = await import(
      "../scripts/CharacterPersistence.js"
    );
    const persistence = new CharacterPersistence();

    const metadata = persistence.loadMetadata(characterId);
    if (!metadata) {
      return res.status(404).json({ error: "Character not found" });
    }

    if (name) metadata.name = name;
    if (prompt) metadata.prompt = prompt;

    persistence.saveMetadata(characterId, metadata);

    console.log(`✓ Updated ${characterId}: name="${name}", prompt="${prompt}"`);

    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Rename character (legacy - updates name only)
 */
app.patch("/api/characters/:characterId/rename", async (req, res) => {
  const { characterId } = req.params;
  const { newName } = req.body;

  if (!newName) {
    return res.status(400).json({ error: "New name required" });
  }

  try {
    const { CharacterPersistence } = await import(
      "../scripts/CharacterPersistence.js"
    );
    const persistence = new CharacterPersistence();

    const metadata = persistence.loadMetadata(characterId);
    if (!metadata) {
      return res.status(404).json({ error: "Character not found" });
    }

    metadata.name = newName;
    persistence.saveMetadata(characterId, metadata);

    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Delete character
 */
app.delete("/api/characters/:characterId", async (req, res) => {
  const { characterId } = req.params;

  try {
    const { CharacterPersistence } = await import(
      "../scripts/CharacterPersistence.js"
    );
    const persistence = new CharacterPersistence();

    const success = persistence.deleteCharacter(characterId);

    if (success) {
      return res.json({ success: true });
    } else {
      return res.status(404).json({ error: "Not found" });
    }
  } catch (error) {
    console.error("Delete character error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Generate full scene image
 */
app.post("/api/generate-scene", async (req, res) => {
  const { prompt, width, height } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt required" });
  }

  const apiKey =
    process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;
  if (!apiKey) {
    return res.status(500).json({ error: "Replicate API key not configured" });
  }

  try {
    // Load scene generation prompt from config
    const promptsPath = path.join(__dirname, "../config/prompts.json");
    const prompts = JSON.parse(fs.readFileSync(promptsPath, "utf8"));
    const sceneTemplate =
      prompts.scene?.generation ||
      "Pixel art, top-down view, video game environment: ${prompt}";

    // Replace ${prompt} with user's description
    const fullPrompt = sceneTemplate.replace("${prompt}", prompt);

    const Replicate = (await import("replicate")).default;
    const replicate = new Replicate({ auth: apiKey });

    console.log("🎨 Generating scene:", prompt);
    console.log("   Full prompt:", fullPrompt);
    console.log("   Size:", width, "x", height);

    // Map dimensions to closest aspect ratio
    const aspectRatioMap = {
      "512x512": "1:1",
      "640x480": "4:3",
      "800x600": "4:3",
      "1024x768": "4:3",
    };

    const sizeKey = `${width}x${height}`;
    const aspectRatio = aspectRatioMap[sizeKey] || "1:1";

    console.log("   Using aspect ratio:", aspectRatio);

    // Use exact same pattern as CharacterCreator
    const response = await fetch(
      "https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          Prefer: "wait",
        },
        body: JSON.stringify({
          input: {
            prompt: fullPrompt,
            aspect_ratio: aspectRatio,
            output_format: "png",
            num_outputs: 1,
            go_fast: true,
          },
        }),
      },
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Scene generation failed: ${response.status} - ${error}`);
    }

    const prediction = await response.json();

    // num_outputs: 1 might return array or string
    const replicateUrl = Array.isArray(prediction.output)
      ? prediction.output[0]
      : prediction.output;

    console.log("✓ Replicate URL:", replicateUrl);

    // Download and save locally (Replicate URLs expire!)
    const scenesDir = path.join(__dirname, "../public/assets/scenes");
    if (!fs.existsSync(scenesDir)) {
      fs.mkdirSync(scenesDir, { recursive: true });
    }

    const timestamp = Date.now();
    const sceneFilename = `scene_${timestamp}.png`;
    const sceneFilepath = path.join(scenesDir, sceneFilename);

    // Download scene image
    const imageResponse = await fetch(replicateUrl);
    const imageBuffer = await imageResponse.arrayBuffer();
    fs.writeFileSync(sceneFilepath, Buffer.from(imageBuffer));

    const sceneUrl = `/assets/scenes/${sceneFilename}`;
    console.log("✓ Scene saved:", sceneUrl);

    // Generate walkability mask with SAM
    console.log("🎯 Generating walkability mask with SAM...");

    const maskOutput = await replicate.run(
      "tmappdev/lang-segment-anything:891411c38a6ed2d44c004b7b9e44217df7a5b07848f29ddefd2e28bc7cbf93bc",
      {
        input: {
          image: replicateUrl,
          text_prompt: "walkable areas, floor, ground",
        },
      },
    );

    console.log("✓ Mask generated");

    // Download and save mask
    const maskFilename = `scene_${timestamp}_mask.png`;
    const maskFilepath = path.join(scenesDir, maskFilename);

    const maskResponse = await fetch(maskOutput);
    const maskBuffer = await maskResponse.arrayBuffer();
    fs.writeFileSync(maskFilepath, Buffer.from(maskBuffer));

    const maskUrl = `/assets/scenes/${maskFilename}`;
    console.log("✓ Mask saved:", maskUrl);

    return res.json({
      url: sceneUrl,
      image_url: sceneUrl,
      mask_url: maskUrl,
      width: width,
      height: height,
    });
  } catch (error) {
    console.error("Scene generation error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Generate walk video for one direction (Stage 6)
 */
app.post("/api/character-video", async (req, res) => {
  const { characterId, direction, poseUrl, customPrompt, videoModel } = req.body;

  if (!characterId || !direction || !poseUrl) {
    return res.status(400).json({ error: "Missing required parameters" });
  }

  try {
    const { CharacterCreator } = await import("../scripts/CharacterCreator.js");
    const creator = new CharacterCreator();

    const result = await creator.generateWalkVideo(
      characterId,
      direction,
      poseUrl,
      customPrompt,
      videoModel || 'seedance'
    );

    return res.json(result);
  } catch (error) {
    console.error("Video generation error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Check video generation status and save when complete
 */
app.post("/api/check-video-status", async (req, res) => {
  const { predictionUrl, characterId, direction } = req.body;

  if (!predictionUrl) {
    return res.status(400).json({ error: "Prediction URL required" });
  }

  try {
    const { CharacterCreator } = await import("../scripts/CharacterCreator.js");
    const creator = new CharacterCreator();

    const status = await creator.checkVideoStatus(predictionUrl);

    // If succeeded and we have characterId, save the video (but don't process frames yet)
    if (status.status === "succeeded" && characterId && direction) {
      const videoUrl = Array.isArray(status.output)
        ? status.output[0]
        : status.output;

      // Just save the video, don't process frames
      const videoPath = await creator.persistence.saveVideo(
        characterId,
        direction,
        videoUrl,
        creator.downloadVideo.bind(creator),
      );

      console.log(`✓ Video saved: ${videoPath}`);

      return res.json({
        ...status,
        videoUrl: `/character-assets/${characterId}/videos/${direction}.mp4`,
        saved: true,
      });
    }

    return res.json(status);
  } catch (error) {
    console.error("Video status check error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Process video frames - extract and remove backgrounds
 */
app.post("/api/process-video-frames", async (req, res) => {
  const { characterId, direction } = req.body;

  if (!characterId || !direction) {
    return res
      .status(400)
      .json({ error: "characterId and direction required" });
  }

  try {
    const { CharacterCreator } = await import("../scripts/CharacterCreator.js");
    const creator = new CharacterCreator();

    const videoPath = path.join(
      process.cwd(),
      "public/assets/characters",
      characterId,
      "videos",
      `${direction}.mp4`,
    );

    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({ error: "Video not found" });
    }

    // Extract frames
    console.log(`\n🎞️ Extracting frames from ${direction} video...`);
    const framesDir = await creator.extractFrames(
      characterId,
      direction,
      videoPath,
    );
    console.log(`   ✓ Frames extracted to: ${framesDir}`);

    // Remove backgrounds
    console.log(`\n🧹 Removing backgrounds from frames...`);
    const transparentFrames =
      await creator.removeBackgroundsFromFrames(framesDir);
    console.log(`   ✓ ${transparentFrames.length} frames processed`);

    // Get list of transparent frame files for display
    const frameFiles = fs
      .readdirSync(framesDir)
      .filter((f) => f.includes("transparent"))
      .sort()
      .map((f) => `/character-assets/${characterId}/frames/${direction}/${f}`);

    // Save frame metadata
    await creator.persistence.saveFrameMetadata(
      characterId,
      direction,
      transparentFrames.length,
    );
    console.log(`   ✓ Frame metadata saved`);

    return res.json({
      success: true,
      framesDir,
      frameCount: transparentFrames.length,
      frames: frameFiles,
    });
  } catch (error) {
    console.error("Frame processing error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Reprocess base sprite with improved background removal
 */
app.post("/api/reprocess-base-sprite", async (req, res) => {
  const { characterId, useAI = false } = req.body;

  if (!characterId) {
    return res.status(400).json({ error: "characterId required" });
  }

  try {
    const { CharacterCreator } = await import(
      "../scripts/CharacterCreator.js"
    );
    const creator = new CharacterCreator();

    // Find the base sprite - check base_sprite.png first (regenerated), then variants/
    const charDir = path.join(
      process.cwd(),
      "public/assets/characters",
      characterId,
    );

    let spritePath = null;
    let spriteUrl = null;

    // First check for base_sprite.png (created by regenerate)
    const baseSpriteFile = path.join(charDir, "base_sprite.png");
    if (fs.existsSync(baseSpriteFile)) {
      spritePath = baseSpriteFile;
      spriteUrl = `/assets/characters/${characterId}/base_sprite.png`;
      console.log(`   Found base_sprite.png`);
    }

    // If no base_sprite.png, check for selected variant
    if (!spritePath) {
      const variantsDir = path.join(charDir, "variants");
      const metadataPath = path.join(charDir, "metadata.json");

      if (fs.existsSync(metadataPath)) {
        const metadata = JSON.parse(fs.readFileSync(metadataPath, "utf-8"));
        if (metadata.assets?.selectedVariant !== undefined) {
          const variantFile = `variant_${metadata.assets.selectedVariant + 1}.png`;
          const variantPath = path.join(variantsDir, variantFile);
          if (fs.existsSync(variantPath)) {
            spritePath = variantPath;
            spriteUrl = `/assets/characters/${characterId}/variants/${variantFile}`;
          }
        }
      }

      // Fallback: find any variant
      if (!spritePath && fs.existsSync(variantsDir)) {
        const variants = fs.readdirSync(variantsDir).filter((f) => f.endsWith(".png") && !f.includes("_original"));
        if (variants.length > 0) {
          spritePath = path.join(variantsDir, variants[0]);
          spriteUrl = `/assets/characters/${characterId}/variants/${variants[0]}`;
        }
      }
    }

    if (!spritePath) {
      return res.json({ success: false, error: "No base sprite found" });
    }

    console.log(`\n🧹 Reprocessing base sprite for ${characterId}`);
    console.log(`   File: ${spritePath}`);
    console.log(`   Mode: ${useAI ? "AI (rembg)" : "Local (fast)"}`);

    // Check if we need to update the backup
    // (if sprite is newer than backup, or no backup exists)
    const originalPath = spritePath.replace(".png", "_original.png");
    let needsBackup = !fs.existsSync(originalPath);

    if (!needsBackup && fs.existsSync(originalPath)) {
      const spriteStats = fs.statSync(spritePath);
      const backupStats = fs.statSync(originalPath);
      // If sprite is newer than backup, update the backup
      if (spriteStats.mtime > backupStats.mtime) {
        needsBackup = true;
        console.log(`   Sprite is newer than backup, updating backup`);
      }
    }

    if (needsBackup) {
      fs.copyFileSync(spritePath, originalPath);
      console.log(`   Backed up original`);
    }

    // Reprocess from original (the backup is now current)
    await creator.removeWhiteBackgroundFromFile(originalPath, spritePath, useAI);
    console.log(`   ✓ Reprocessed base sprite`);

    return res.json({
      success: true,
      characterId,
      spriteUrl,
    });
  } catch (error) {
    console.error("Reprocess base sprite error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Reprocess a single pose with improved background removal
 */
app.post("/api/reprocess-pose", async (req, res) => {
  const { characterId, direction, useAI = false } = req.body;

  if (!characterId || !direction) {
    return res.status(400).json({ error: "characterId and direction required" });
  }

  try {
    const { CharacterCreator } = await import(
      "../scripts/CharacterCreator.js"
    );
    const creator = new CharacterCreator();

    const posesDir = path.join(
      process.cwd(),
      "public/assets/characters",
      characterId,
      "poses",
    );

    const poseFile = `${direction}.png`;
    const posePath = path.join(posesDir, poseFile);

    if (!fs.existsSync(posePath)) {
      return res.json({ success: false, error: `Pose ${direction}.png not found` });
    }

    console.log(`\n🧹 Reprocessing ${direction} pose for ${characterId}`);
    console.log(`   Mode: ${useAI ? "AI (rembg)" : "Local (fast)"}`);

    // Backup original if not already done, or if pose is newer
    const originalPath = path.join(posesDir, `${direction}_original.png`);
    let needsBackup = !fs.existsSync(originalPath);

    if (!needsBackup) {
      const poseStats = fs.statSync(posePath);
      const backupStats = fs.statSync(originalPath);
      if (poseStats.mtime > backupStats.mtime) {
        needsBackup = true;
        console.log(`   Pose is newer than backup, updating backup`);
      }
    }

    if (needsBackup) {
      fs.copyFileSync(posePath, originalPath);
      console.log(`   Backed up: ${poseFile}`);
    }

    // Reprocess from original
    await creator.removeWhiteBackgroundFromFile(originalPath, posePath, useAI);
    console.log(`   ✓ Reprocessed: ${poseFile}`);

    return res.json({
      success: true,
      characterId,
      direction,
      poseUrl: `/assets/characters/${characterId}/poses/${poseFile}`,
    });
  } catch (error) {
    console.error("Reprocess pose error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Reprocess static poses with improved background removal
 */
app.post("/api/reprocess-poses", async (req, res) => {
  const { characterId, useAI = false } = req.body;

  if (!characterId) {
    return res.status(400).json({ error: "characterId required" });
  }

  try {
    const { CharacterCreator } = await import(
      "../scripts/CharacterCreator.js"
    );
    const creator = new CharacterCreator();

    const posesDir = path.join(
      process.cwd(),
      "public/assets/characters",
      characterId,
      "poses",
    );

    if (!fs.existsSync(posesDir)) {
      return res.json({ success: true, count: 0, message: "No poses directory" });
    }

    console.log(`\n🧹 Reprocessing poses for ${characterId}`);
    console.log(`   Mode: ${useAI ? "AI (rembg)" : "Local (fast)"}`);

    // Find pose files (down.png, up.png, left.png, right.png)
    const poseFiles = fs
      .readdirSync(posesDir)
      .filter((f) => f.endsWith(".png") && !f.includes("_original"))
      .sort();

    let processed = 0;
    for (const file of poseFiles) {
      const posePath = path.join(posesDir, file);
      const originalPath = path.join(posesDir, file.replace(".png", "_original.png"));

      // Backup original if not already done
      if (!fs.existsSync(originalPath)) {
        fs.copyFileSync(posePath, originalPath);
        console.log(`   Backed up: ${file} -> ${file.replace(".png", "_original.png")}`);
      }

      // Reprocess from original
      await creator.removeWhiteBackgroundFromFile(originalPath, posePath, useAI);
      processed++;
      console.log(`   ✓ Reprocessed: ${file}`);
    }

    console.log(`\n✓ Reprocessed ${processed} poses for ${characterId}`);

    return res.json({
      success: true,
      characterId,
      count: processed,
    });
  } catch (error) {
    console.error("Reprocess poses error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Reprocess existing frames with improved background removal
 * Options:
 *   - useAI: true = Use rembg AI model (higher quality, slower, costs API credits)
 *   - useAI: false (default) = Use improved local algorithm (faster, free)
 */
app.post("/api/reprocess-frames", async (req, res) => {
  const { characterId, directions, useAI = false } = req.body;

  if (!characterId) {
    return res.status(400).json({ error: "characterId required" });
  }

  const directionsToProcess = directions || ["down", "up", "left", "right"];

  try {
    const { CharacterCreator } = await import(
      "../scripts/CharacterCreator.js"
    );
    const creator = new CharacterCreator();

    console.log(`\n🔄 Reprocessing frames for ${characterId}`);
    console.log(`   Directions: ${directionsToProcess.join(", ")}`);
    console.log(`   Mode: ${useAI ? "AI (rembg)" : "Local (fast)"}`);

    const results = {};

    for (const direction of directionsToProcess) {
      const framesDir = path.join(
        process.cwd(),
        "public/assets/characters",
        characterId,
        "frames",
        direction,
      );

      if (!fs.existsSync(framesDir)) {
        console.log(`   ⚠️ No frames directory for ${direction}`);
        continue;
      }

      // Find original (non-transparent) frames
      const originalFrames = fs
        .readdirSync(framesDir)
        .filter((f) => f.endsWith(".png") && !f.includes("transparent"))
        .sort();

      if (originalFrames.length === 0) {
        console.log(`   ⚠️ No original frames found for ${direction}`);
        continue;
      }

      console.log(`   Processing ${originalFrames.length} ${direction} frames...`);

      let processed = 0;
      for (const file of originalFrames) {
        const inputPath = path.join(framesDir, file);
        const outputPath = path.join(framesDir, file.replace(".png", "_transparent.png"));

        await creator.removeWhiteBackgroundFromFile(inputPath, outputPath, useAI);
        processed++;

        // Log progress every 10 frames
        if (processed % 10 === 0) {
          console.log(`      ${processed}/${originalFrames.length} frames processed`);
        }
      }

      console.log(`   ✓ ${direction}: ${processed} frames reprocessed`);
      results[direction] = processed;
    }

    console.log(`\n✓ Reprocessing complete for ${characterId}`);

    return res.json({
      success: true,
      characterId,
      results,
      mode: useAI ? "ai" : "local",
    });
  } catch (error) {
    console.error("Reprocessing error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Reprocess only selected frames (based on slider count) with improved background removal
 * This only processes the frames that will actually be used in the walking animation
 */
app.post("/api/reprocess-selected-frames", async (req, res) => {
  const { characterId, frameCount = 8, directions, useAI = false } = req.body;

  if (!characterId) {
    return res.status(400).json({ error: "characterId required" });
  }

  const directionsToProcess = directions || ["down", "up", "left", "right"];

  try {
    const { CharacterCreator } = await import(
      "../scripts/CharacterCreator.js"
    );
    const creator = new CharacterCreator();

    console.log(`\n🔄 Reprocessing ${frameCount} selected frames for ${characterId}`);
    console.log(`   Directions: ${directionsToProcess.join(", ")}`);
    console.log(`   Mode: ${useAI ? "AI (rembg)" : "Local (fast)"}`);

    const results = {};

    for (const direction of directionsToProcess) {
      const framesDir = path.join(
        process.cwd(),
        "public/assets/characters",
        characterId,
        "frames",
        direction,
      );

      if (!fs.existsSync(framesDir)) {
        console.log(`   ⚠️ No frames directory for ${direction}`);
        continue;
      }

      // Find original (non-transparent) frames
      const originalFrames = fs
        .readdirSync(framesDir)
        .filter((f) => f.endsWith(".png") && !f.includes("transparent"))
        .sort();

      if (originalFrames.length === 0) {
        console.log(`   ⚠️ No original frames found for ${direction}`);
        continue;
      }

      // Sample frames evenly (same logic as frontend)
      const totalFrames = originalFrames.length;
      const targetCount = Math.min(frameCount, totalFrames);
      const selectedIndices = [];

      for (let i = 0; i < targetCount; i++) {
        const index = Math.floor(i * totalFrames / targetCount);
        selectedIndices.push(index);
      }

      console.log(`   Processing ${targetCount} of ${totalFrames} ${direction} frames (indices: ${selectedIndices.join(', ')})...`);

      let processed = 0;
      for (const idx of selectedIndices) {
        const file = originalFrames[idx];
        const inputPath = path.join(framesDir, file);
        const outputPath = path.join(framesDir, file.replace(".png", "_transparent.png"));

        await creator.removeWhiteBackgroundFromFile(inputPath, outputPath, useAI);
        processed++;
        console.log(`      ✓ Frame ${idx}: ${file}`);
      }

      console.log(`   ✓ ${direction}: ${processed} frames reprocessed`);
      results[direction] = processed;
    }

    console.log(`\n✓ Selected frame reprocessing complete for ${characterId}`);

    return res.json({
      success: true,
      characterId,
      frameCount,
      results,
      mode: useAI ? "ai" : "local",
    });
  } catch (error) {
    console.error("Selected frame reprocessing error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Reprocess specific frames by index
 * Accepts either:
 *   - Single direction: { characterId, direction, frameIndices, useAI }
 *   - Multiple directions: { characterId, frameData: { down: [1,2,3], up: [1,2,3], ... }, useAI }
 */
app.post("/api/reprocess-specific-frames", async (req, res) => {
  const { characterId, direction, frameIndices, frameData, useAI = false } = req.body;

  if (!characterId) {
    return res.status(400).json({ error: "characterId required" });
  }

  // Build map of direction -> indices
  let directionsToProcess = {};
  if (frameData) {
    // Multiple directions mode
    directionsToProcess = frameData;
  } else if (direction && frameIndices) {
    // Single direction mode
    directionsToProcess[direction] = frameIndices;
  } else {
    return res.status(400).json({ error: "Either (direction + frameIndices) or frameData required" });
  }

  try {
    const { CharacterCreator } = await import(
      "../scripts/CharacterCreator.js"
    );
    const creator = new CharacterCreator();

    console.log(`\n🔄 Reprocessing specific frames for ${characterId}`);
    console.log(`   Mode: ${useAI ? "AI (rembg)" : "Local (fast)"}`);

    const results = {};
    let totalProcessed = 0;

    // Process all directions in parallel
    const directionPromises = Object.entries(directionsToProcess).map(async ([dir, indices]) => {
      const framesDir = path.join(
        process.cwd(),
        "public/assets/characters",
        characterId,
        "frames",
        dir,
      );

      if (!fs.existsSync(framesDir)) {
        console.log(`   ⚠️ No frames directory for ${dir}`);
        return { dir, processed: 0 };
      }

      // Build list of valid frames to process
      const frameJobs = indices.map(idx => {
        const frameNum = String(idx).padStart(4, '0');
        const inputFile = `frame_${frameNum}.png`;
        const inputPath = path.join(framesDir, inputFile);
        const outputPath = path.join(framesDir, `frame_${frameNum}_transparent.png`);
        return { idx, inputFile, inputPath, outputPath };
      }).filter(job => {
        if (!fs.existsSync(job.inputPath)) {
          console.log(`      ⚠️ Frame not found: ${job.inputFile}`);
          return false;
        }
        return true;
      });

      console.log(`   🚀 ${dir}: Dispatching ${frameJobs.length} frames in parallel [${frameJobs.map(j => j.idx).join(', ')}]`);
      const startTime = Date.now();

      // Process all frames in parallel - track completion
      let completed = 0;
      await Promise.all(frameJobs.map(async (job) => {
        await creator.removeWhiteBackgroundFromFile(job.inputPath, job.outputPath, useAI);
        completed++;
        // Only log progress at certain intervals to reduce noise
        if (completed === frameJobs.length || completed % 4 === 0) {
          console.log(`      ${dir}: ${completed}/${frameJobs.length} complete`);
        }
      }));

      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`   ✓ ${dir}: ${frameJobs.length} frames done in ${elapsed}s`);
      return { dir, processed: frameJobs.length };
    });

    // Wait for all directions to complete
    const directionResults = await Promise.all(directionPromises);

    // Aggregate results
    for (const { dir, processed } of directionResults) {
      results[dir] = processed;
      totalProcessed += processed;
    }

    console.log(`\n✓ Specific frame reprocessing complete: ${totalProcessed} total`);

    return res.json({
      success: true,
      characterId,
      results,
      processed: totalProcessed,
      mode: useAI ? "ai" : "local",
    });
  } catch (error) {
    console.error("Specific frame reprocessing error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Finalize character - prepare for use in game scenes
 */
app.post("/api/finalize-character", async (req, res) => {
  const { characterId, frameCount: requestedFrameCount, frameIndices } = req.body;

  if (!characterId) {
    return res.status(400).json({ error: "characterId required" });
  }

  try {
    const { CharacterPersistence } = await import(
      "../scripts/CharacterPersistence.js"
    );
    const persistence = new CharacterPersistence();

    const characterDir = path.join(
      process.cwd(),
      "public/assets/characters",
      characterId,
    );
    const metadata = persistence.loadMetadata(characterId);

    // Count actual transparent frames in each direction
    const directions = ['down', 'up', 'left', 'right'];
    const frameCounts = {};
    let minFrameCount = Infinity;

    for (const dir of directions) {
      const framesDir = path.join(characterDir, 'frames', dir);
      if (fs.existsSync(framesDir)) {
        const transparentFrames = fs.readdirSync(framesDir)
          .filter(f => f.endsWith('_transparent.png'))
          .sort();
        frameCounts[dir] = transparentFrames.length;
        if (transparentFrames.length > 0 && transparentFrames.length < minFrameCount) {
          minFrameCount = transparentFrames.length;
        }
        console.log(`   ${dir}: ${transparentFrames.length} transparent frames`);
      } else {
        frameCounts[dir] = 0;
        console.log(`   ${dir}: no frames directory`);
      }
    }

    // Use the minimum frame count across all directions for consistency
    // Or use requested if it's less than what we have
    const actualFrameCount = minFrameCount === Infinity ? 0 : minFrameCount;
    const frameCount = Math.min(requestedFrameCount || actualFrameCount, actualFrameCount);

    if (frameCount === 0) {
      return res.status(400).json({
        error: "No transparent frames found. Run 'Remove BG from Selected Frames' first.",
        frameCounts
      });
    }

    console.log(`   Using ${frameCount} frames (requested: ${requestedFrameCount}, actual min: ${actualFrameCount})`);

    // Log frame indices if provided
    if (frameIndices) {
      console.log(`   Frame indices received:`, frameIndices);
    }

    // Create game-ready metadata with all necessary fields for character library
    const gameMetadata = {
      id: characterId,
      name: metadata.name || metadata.userPrompt,
      prompt: metadata.prompt || metadata.userPrompt,
      userPrompt: metadata.userPrompt,
      stage: "finalized",
      createdAt: metadata.createdAt,
      updatedAt: metadata.updatedAt,
      frameCount: frameCount,
      // Store the actual sampled frame indices (e.g., [1, 6, 11, 16, 21, 26, 31, 36])
      // Game will load these specific frames instead of sequential 1,2,3,4...
      frameIndices: frameIndices || null,
      directions: {
        down: `/assets/characters/${characterId}/frames/down/`,
        right: `/assets/characters/${characterId}/frames/right/`,
        left: `/assets/characters/${characterId}/frames/left/`,
        up: `/assets/characters/${characterId}/frames/up/`,
      },
      fps: frameCount,
      animation: {
        type: "walk-cycle",
        framesPerDirection: frameCount,
      },
      assets: metadata.assets || {},
      finalized: true,
      finalizedAt: new Date().toISOString(),
    };

    // Save game metadata
    const gameMetadataPath = path.join(characterDir, "game-ready.json");
    fs.writeFileSync(gameMetadataPath, JSON.stringify(gameMetadata, null, 2));

    // Update character stage
    metadata.stage = "finalized";
    metadata.gameReady = true;
    metadata.finalFrameCount = frameCount;
    persistence.saveMetadata(characterId, metadata);

    console.log(
      `✓ Character ${characterId} finalized with ${frameCount} frames`,
    );

    return res.json({
      success: true,
      characterId,
      metadata: gameMetadata,
    });
  } catch (error) {
    console.error("Character finalization error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Get list of processed frames for a direction
 */
app.post("/api/get-frame-list", async (req, res) => {
  const { characterId, direction } = req.body;

  if (!characterId || !direction) {
    return res
      .status(400)
      .json({ error: "characterId and direction required" });
  }

  try {
    const framesDir = path.join(
      process.cwd(),
      "public/assets/characters",
      characterId,
      "frames",
      direction,
    );

    if (!fs.existsSync(framesDir)) {
      return res.json({ frames: [] });
    }

    const frameFiles = fs
      .readdirSync(framesDir)
      .filter((f) => f.includes("transparent"))
      .sort()
      .map((f) => `/character-assets/${characterId}/frames/${direction}/${f}`);

    return res.json({ frames: frameFiles });
  } catch (error) {
    console.error("Get frame list error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Regenerate walkability mask with custom prompt
 */
app.post("/api/regenerate-mask", async (req, res) => {
  const { imageBase64, prompt } = req.body;

  if (!imageBase64 || !prompt) {
    return res
      .status(400)
      .json({ error: "Image (base64) and prompt required" });
  }

  const apiKey =
    process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;
  if (!apiKey) {
    return res.status(500).json({ error: "Replicate API key not configured" });
  }

  try {
    console.log("🎯 Regenerating mask...");
    console.log("   Prompt:", prompt);
    console.log(`   Image size: ${Math.round(imageBase64.length / 1024)}kb`);

    const Replicate = (await import("replicate")).default;
    const replicate = new Replicate({ auth: apiKey });

    const maskOutput = await replicate.run(
      "tmappdev/lang-segment-anything:891411c38a6ed2d44c004b7b9e44217df7a5b07848f29ddefd2e28bc7cbf93bc",
      {
        input: {
          image: imageBase64,
          text_prompt: prompt,
        },
      },
    );

    console.log("✓ Mask generated");

    // Download and save mask
    const scenesDir = path.join(__dirname, "../public/assets/scenes");
    const timestamp = Date.now();
    const maskFilename = `mask_${timestamp}.png`;
    const maskFilepath = path.join(scenesDir, maskFilename);

    const maskResponse = await fetch(maskOutput);
    const maskBuffer = await maskResponse.arrayBuffer();
    fs.writeFileSync(maskFilepath, Buffer.from(maskBuffer));

    const maskUrl = `/assets/scenes/${maskFilename}`;
    console.log("✓ Mask saved:", maskUrl);

    return res.json({ maskUrl });
  } catch (error) {
    console.error("Mask regeneration error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Inpaint scene region using Flux Fill Dev
 */
app.post("/api/inpaint-scene", async (req, res) => {
  const { imageBase64, maskBase64, prompt, guidance, numInferenceSteps } =
    req.body;

  if (!imageBase64 || !maskBase64 || !prompt) {
    return res.status(400).json({ error: "Image, mask, and prompt required" });
  }

  const apiKey =
    process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;
  if (!apiKey) {
    return res.status(500).json({ error: "Replicate API key not configured" });
  }

  try {
    console.log("🎨 Inpainting scene region...");
    console.log("   User Prompt:", prompt);
    console.log(`   Image size: ${Math.round(imageBase64.length / 1024)}kb`);
    console.log(`   Mask size: ${Math.round(maskBase64.length / 1024)}kb`);
    console.log(`   Guidance: ${guidance || 60}`);
    console.log(`   Steps: ${numInferenceSteps || 28}`);

    const Replicate = (await import("replicate")).default;
    const replicate = new Replicate({ auth: apiKey });

    // Log the full input being sent
    const input = {
      image: imageBase64,
      mask: maskBase64,
      prompt: prompt,
      num_outputs: 1,
      num_inference_steps: numInferenceSteps || 28,
      guidance: guidance || 60,
      output_format: "png",
      output_quality: 100,
    };

    console.log("   Full API input (excluding image/mask data):");
    console.log("   ", JSON.stringify({ ...input, image: "[base64]", mask: "[base64]" }, null, 2));

    const output = await replicate.run("black-forest-labs/flux-fill-pro", { input });

    // Output is an array of URLs
    const inpaintedUrl = Array.isArray(output) ? output[0] : output;

    console.log("✓ Inpainting complete");
    console.log("   Result URL:", inpaintedUrl);

    // Download and save locally (Replicate URLs expire!)
    const scenesDir = path.join(__dirname, "../public/assets/scenes");
    if (!fs.existsSync(scenesDir)) {
      fs.mkdirSync(scenesDir, { recursive: true });
    }

    const timestamp = Date.now();
    const filename = `inpainted_${timestamp}.png`;
    const filepath = path.join(scenesDir, filename);

    const imageResponse = await fetch(inpaintedUrl);
    const imageBuffer = await imageResponse.arrayBuffer();
    fs.writeFileSync(filepath, Buffer.from(imageBuffer));

    const localUrl = `/assets/scenes/${filename}`;
    console.log("✓ Inpainted image saved:", localUrl);

    return res.json({
      url: localUrl,
      replicateUrl: inpaintedUrl,
    });
  } catch (error) {
    console.error("Inpainting error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Flip pose horizontally
 */
app.post("/api/flip-pose", async (req, res) => {
  const { characterId, direction } = req.body;

  if (!characterId || !direction) {
    return res
      .status(400)
      .json({ error: "characterId and direction required" });
  }

  try {
    const sharp = (await import("sharp")).default;
    const posePath = path.join(
      process.cwd(),
      "public/assets/characters",
      characterId,
      "poses",
      `${direction}.png`,
    );

    if (!fs.existsSync(posePath)) {
      return res.status(404).json({ error: "Pose not found" });
    }

    console.log(`↔️ Flipping ${direction} pose...`);

    // Read, flip horizontally, and save back
    await sharp(posePath)
      .flop() // Horizontal flip
      .toFile(posePath + ".tmp");

    // Replace original with flipped version
    fs.renameSync(posePath + ".tmp", posePath);

    console.log(`✓ ${direction} pose flipped and saved`);

    return res.json({
      success: true,
      poseUrl: `/character-assets/${characterId}/poses/${direction}.png`,
    });
  } catch (error) {
    console.error("Flip pose error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Save regenerated pose to disk
 */
app.post("/api/save-regenerated-pose", async (req, res) => {
  const { characterId, direction, poseUrl } = req.body;

  if (!characterId || !direction || !poseUrl) {
    return res.status(400).json({ error: "Missing required parameters" });
  }

  try {
    const { CharacterPersistence } = await import(
      "../scripts/CharacterPersistence.js"
    );
    const persistence = new CharacterPersistence();

    const posesDir = path.join(
      process.cwd(),
      "public/assets/characters",
      characterId,
      "poses",
    );
    const filename = `${direction}.png`;
    const filepath = path.join(posesDir, filename);

    // Convert base64 data URL to file
    if (poseUrl.startsWith("data:image")) {
      const base64Data = poseUrl.split(",")[1];
      const buffer = Buffer.from(base64Data, "base64");
      fs.writeFileSync(filepath, buffer);
    } else {
      // Download from URL
      const response = await fetch(poseUrl);
      const arrayBuffer = await response.arrayBuffer();
      fs.writeFileSync(filepath, Buffer.from(arrayBuffer));
    }

    console.log(`✓ Saved regenerated ${direction} pose: ${filepath}`);

    // Update metadata
    const metadata = persistence.loadMetadata(characterId);
    metadata.assets.poses[direction] = {
      localPath: `poses/${filename}`,
      url: poseUrl,
    };
    persistence.saveMetadata(characterId, metadata);

    return res.json({ success: true, savedPath: filepath });
  } catch (error) {
    console.error("Save regenerated pose error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Generate character portrait for dialogue boxes
 */
app.post("/api/generate-portrait", async (req, res) => {
  const { characterId, prompt, customPortraitPrompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt required" });
  }

  try {
    const { CharacterCreator } = await import("../scripts/CharacterCreator.js");
    const creator = new CharacterCreator();

    // Transform portrait prompt using OpenRouter
    let portraitPrompt = customPortraitPrompt;

    if (!portraitPrompt) {
      const apiKey = process.env.OPENROUTER_API_KEY;
      if (!apiKey) {
        throw new Error("OpenRouter API key not configured");
      }

      // Load portrait transformation instructions
      const promptsPath = path.join(__dirname, "../config/prompts.json");
      const prompts = JSON.parse(fs.readFileSync(promptsPath, "utf8"));
      const transformInstructions = prompts.character.portrait;

      const fullPrompt = transformInstructions.replace("{USER_INPUT}", prompt);

      const transformResponse = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "nvidia/nemotron-nano-9b-v2",
            messages: [{ role: "user", content: fullPrompt }],
            reasoning: { effort: "low" },
          }),
        },
      );

      const transformData = await transformResponse.json();

      if (!transformData.choices || !transformData.choices[0]) {
        console.error("OpenRouter API error:", transformData);
        throw new Error("Failed to transform portrait prompt");
      }

      portraitPrompt = transformData.choices[0].message.content;
    }

    console.log(`Portrait prompt: ${portraitPrompt}`);

    // Get base sprite for img2img generation
    const { CharacterPersistence } = await import(
      "../scripts/CharacterPersistence.js"
    );
    const persistence = new CharacterPersistence();
    const metadata = persistence.loadMetadata(characterId);

    let baseSpriteUrl = null;
    if (metadata?.assets?.baseSprite) {
      const spritePath = path.join(
        process.cwd(),
        "public/assets/characters",
        characterId,
        metadata.assets.baseSprite.localPath,
      );
      if (fs.existsSync(spritePath)) {
        const buffer = fs.readFileSync(spritePath);
        baseSpriteUrl = `data:image/png;base64,${buffer.toString("base64")}`;
      }
    } else if (metadata?.assets?.selectedVariant !== null) {
      const variantPath = path.join(
        process.cwd(),
        "public/assets/characters",
        characterId,
        "variants",
        `variant_${metadata.assets.selectedVariant + 1}.png`,
      );
      if (fs.existsSync(variantPath)) {
        const buffer = fs.readFileSync(variantPath);
        baseSpriteUrl = `data:image/png;base64,${buffer.toString("base64")}`;
      }
    }

    const portraitUrl = await creator.generatePortraitImage(
      characterId,
      portraitPrompt,
      baseSpriteUrl,
    );

    return res.json({ portraitUrl });
  } catch (error) {
    console.error("Portrait generation error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Regenerate base sprite
 */
app.post("/api/regenerate-base-sprite", async (req, res) => {
  const { characterId, prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt required" });
  }

  try {
    const { CharacterCreator } = await import("../scripts/CharacterCreator.js");
    const creator = new CharacterCreator();

    const spriteUrl = await creator.regenerateBaseSprite(characterId, prompt);

    return res.json({ spriteUrl });
  } catch (error) {
    console.error("Base sprite regeneration error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Regenerate single pose with custom prompt
 */
app.post("/api/character-pose-single", async (req, res) => {
  const { characterId, direction, baseImage, customPrompt } = req.body;

  if (!direction || !baseImage || !customPrompt) {
    return res.status(400).json({ error: "Missing parameters" });
  }

  const apiToken =
    process.env.REPLICATE_API_KEY || process.env.REPLICATE_API_TOKEN;

  try {
    // Convert localhost URL to base64 if needed
    let imageForApi = baseImage;
    if (
      baseImage &&
      (baseImage.includes("localhost") ||
        baseImage.startsWith("/character-assets"))
    ) {
      let filePath;
      if (baseImage.includes("localhost")) {
        const urlPath = baseImage.split("/character-assets/")[1];
        filePath = path.join(
          process.cwd(),
          "public/assets/characters",
          urlPath,
        );
      } else {
        const urlPath = baseImage.replace("/character-assets/", "");
        filePath = path.join(
          process.cwd(),
          "public/assets/characters",
          urlPath,
        );
      }

      const imageBuffer = fs.readFileSync(filePath);
      const base64 = imageBuffer.toString("base64");
      imageForApi = `data:image/png;base64,${base64}`;
      console.log(
        `✓ Converted pose image to base64 (${Math.round(base64.length / 1024)}kb)`,
      );
    }

    const response = await fetch(
      "https://api.replicate.com/v1/models/black-forest-labs/flux-kontext-dev/predictions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
          Prefer: "wait",
        },
        body: JSON.stringify({
          input: {
            input_image: imageForApi,
            prompt: `${customPrompt}. Maintain pixel art style, keep white background.`,
            aspect_ratio: "1:1",
            output_format: "png",
            guidance: 2.5,
            num_inference_steps: 30,
            go_fast: true,
          },
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Pose generation failed: ${response.status}`);
    }

    const prediction = await response.json();
    const poseUrl = prediction.output;

    return res.json({ direction, poseUrl });
  } catch (error) {
    console.error("Single pose generation error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Remove background from single image
 */
app.post("/api/remove-background", async (req, res) => {
  const { imageUrl, characterId, direction } = req.body;

  if (!imageUrl) {
    return res.status(400).json({ error: "Image URL required" });
  }

  try {
    const { CharacterCreator } = await import("../scripts/CharacterCreator.js");
    const creator = new CharacterCreator();

    const result = await creator.removeWhiteBackground({
      [direction]: imageUrl,
    });

    return res.json({ transparentUrl: result[direction] });
  } catch (error) {
    console.error("Background removal error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Character pose generation endpoint (Stage 4)
 */
app.post("/api/character-poses", async (req, res) => {
  const { variantUrl, variantIndex, spritePrompt, characterId } = req.body;

  if (!variantUrl) {
    return res.status(400).json({ error: "Variant URL required" });
  }

  if (!spritePrompt) {
    return res.status(400).json({ error: "Sprite prompt required" });
  }

  try {
    const { CharacterCreator } = await import("../scripts/CharacterCreator.js");
    const creator = new CharacterCreator();

    const result = await creator.continueWithVariant(
      variantUrl,
      variantIndex,
      spritePrompt,
      characterId,
    );

    return res.json(result);
  } catch (error) {
    console.error("Character pose generation error:", error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Terminal API Endpoints
 */

// Initialize terminal server (will be set up after HTTP server creation)
let terminalServer = null;

/**
 * Create new terminal session
 */
app.post('/api/terminal/create', async (req, res) => {
  try {
    if (!terminalServer) {
      return res.status(503).json({ error: 'Terminal server not initialized' });
    }

    const { terminalId } = req.body;
    const { sessionId } = terminalServer.createSession();
    const wsUrl = `ws://localhost:${global.serverPort}/ws/terminal?sessionId=${sessionId}&terminalId=${terminalId || 'dougie_terminal'}`;

    return res.json({
      sessionId,
      wsUrl
    });
  } catch (error) {
    console.error('Terminal creation error:', error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Destroy terminal session
 */
app.post('/api/terminal/:sessionId/destroy', async (req, res) => {
  const { sessionId } = req.params;

  try {
    if (!terminalServer) {
      return res.status(503).json({ error: 'Terminal server not initialized' });
    }

    terminalServer.destroySession(sessionId);
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

/**
 * Get active sessions info
 */
app.get('/api/terminal/sessions', (req, res) => {
  if (!terminalServer) {
    return res.status(503).json({ error: 'Terminal server not initialized' });
  }

  return res.json(terminalServer.getActiveSessions());
});

// Start server with dynamic port selection
async function startServer() {
  // Find available port (prefer 3001, but use next available if taken)
  const PORT = await getPort({
    port: [PREFERRED_PORT, 3002, 3003, 3004, 3005],
  });

  // Store port globally for terminal WebSocket URLs
  global.serverPort = PORT;

  // Create HTTP server (needed for WebSocket)
  const httpServer = createServer(app);

  // Initialize terminal WebSocket server
  terminalServer = new TerminalServer(httpServer);

  httpServer.listen(PORT, () => {
    console.log("═══════════════════════════════════════");
    console.log(`🚀 Hacker Academy API`);
    console.log("═══════════════════════════════════════");
    console.log(`   Port: ${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/health`);
    console.log(`   Chat: http://localhost:${PORT}/api/chat`);
    console.log(`   Terminal: ws://localhost:${PORT}/ws/terminal`);
    console.log("");
    console.log(`   ⚠️  Update frontend if not using 3001:`);
    console.log(`   export VITE_API_URL=http://localhost:${PORT}/api/chat`);
    console.log("═══════════════════════════════════════");
  });
}

startServer().catch(console.error);
