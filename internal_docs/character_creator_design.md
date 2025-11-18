# Character Creator Pipeline Design

## Overview

Complete character creation from a simple prompt to fully animated sprite with portrait.

## 9-Stage Pipeline

```
1. User Prompt → "cyberpunk hacker"
2. Prompt Transform → "top-down 2d character sprite..."
3. Generate 4 Variants → Concept art options
4. User Selection → Pick favorite
5. Generate 4 Poses → Right, Left, Up, Down (img2img)
6. Remove Backgrounds → White BG for all poses
7. Generate Walk Videos → 4 videos (5s each, Kling 2.5)
8. Extract Frames → Regular intervals from each video
9. Combine & Scale → Final sprite sheet + portrait
```

## Detailed Stages

### **Stage 1: User Input**
```
Input: "cyberpunk hacker"
Output: Simple descriptive prompt
```

### **Stage 2: Prompt Transform**
Use LLM to create sprite-optimized prompts:

```javascript
Original: "cyberpunk hacker"
    ↓
Concept Art: "cyberpunk hacker character concept art, full body, detailed design, neon accents, tech gear, dramatic lighting, digital art"
    ↓
Sprite Prompt: "top-down 2d game character sprite, cyberpunk hacker, single standing pose, transparent background, pixel art style, 48x48 resolution, clean design"
```

### **Stage 3: Generate 4 Variants**
Use Replicate image generation (FLUX or SDXL):

```javascript
const variants = [];
for (let i = 0; i < 4; i++) {
  const output = await replicate.run("black-forest-labs/flux-schnell", {
    input: {
      prompt: transformedPrompt,
      num_outputs: 1,
      seed: 1000 + i
    }
  });
  variants.push(output);
}
```

### **Stage 4: User Selection**
UI shows 4 variants, user clicks preferred one.

### **Stage 5: Generate 4 Directional Poses**
Use img2img to create facing directions:

```javascript
const directions = [
  {dir: 'right', prompt: 'character facing right, side view'},
  {dir: 'left', prompt: 'character facing left, side view'},
  {dir: 'up', prompt: 'character back view, facing away'},
  {dir: 'down', prompt: 'character front view, facing camera'}
];

const poses = [];
for (const {dir, prompt} of directions) {
  const output = await replicate.run("stability-ai/stable-diffusion-img2img", {
    input: {
      image: selectedVariant,
      prompt: `${basePrompt}, ${prompt}`,
      strength: 0.7  // Maintain character design
    }
  });
  poses[dir] = output;
}
```

### **Stage 6: Background Removal**
Regenerate on white background for easy removal:

```javascript
for (const dir in poses) {
  const output = await replicate.run("stability-ai/stable-diffusion-img2img", {
    input: {
      image: poses[dir],
      prompt: `${basePrompt}, facing ${dir}, solid white background`,
      strength: 0.3
    }
  });
  poses[dir] = output;
}
```

### **Stage 7: Generate Walking Videos**
Use Kling 2.5 for walking animations:

```javascript
const videos = {};
for (const dir in poses) {
  const output = await replicate.run("kwaivgi/kling-v2.5-turbo-pro", {
    input: {
      start_image: poses[dir],  // First frame
      prompt: `character walking ${dir}, smooth walk cycle animation, steady pace, game sprite style`,
      duration: 5,
      aspect_ratio: "1:1"
    }
  });
  videos[dir] = output;  // MP4 URL
}
```

**Video Specs:**
- Duration: 5 seconds
- Aspect ratio: 1:1 (square for sprites)
- Quality: HD
- Frame rate: 24-30 fps → ~120-150 frames per video

### **Stage 8: Frame Extraction**
Extract frames at regular intervals:

```javascript
// Using ffmpeg or video processing library
const framesPerDirection = 6;  // 6 frames for walk cycle

for (const dir in videos) {
  const frames = await extractFrames(videos[dir], {
    count: framesPerDirection,
    interval: 5 / framesPerDirection,  // Evenly spaced
    format: 'png'
  });

  // Scale down to game size
  const scaledFrames = await Promise.all(
    frames.map(frame => scaleImage(frame, {width: 48, height: 48}))
  );

  animationFrames[dir] = scaledFrames;
}
```

### **Stage 9: Combine into Sprite Sheet**
Create final organized sprite sheet:

```
animations/
  right/
    frame_000.png
    frame_001.png
    ...
    frame_005.png
  left/
    frame_000.png
    ...
  up/
    frame_000.png
    ...
  down/
    frame_000.png
    ...

portrait.png
metadata.json
```

## Tech Stack

### Image Generation
- **Concept variants:** FLUX Schnell (fast, 4 variants)
- **Pose generation:** Stable Diffusion img2img
- **Background removal:** SD img2img or dedicated BG removal model

### Video Generation
- **Model:** `kwaivgi/kling-v2.5-turbo-pro`
- **Type:** img2vid
- **Duration:** 5s per direction
- **Total:** 4 videos (20s total video)

### Frame Processing
- **Extraction:** ffmpeg or canvas-based
- **Scaling:** Sharp.js or Canvas API
- **Format:** PNG with transparency

## File Structure

```
scripts/
  create-character.js           # Main CLI tool

src/systems/
  CharacterCreator.js           # Main pipeline orchestrator
  PromptTransformer.js          # Stage 2: Optimize prompts
  VariantGenerator.js           # Stage 3: Generate options
  PoseGenerator.js              # Stage 5: Create poses
  VideoAnimator.js              # Stage 7: Generate walk videos
  FrameExtractor.js             # Stage 8: Extract & scale
  SpriteAssembler.js            # Stage 9: Combine

public/assets/characters/
  {character-id}/
    rotations/
      right.png
      left.png
      up.png
      down.png
    animations/
      walking/
        right/
          frame_000.png - frame_005.png
        left/
          ...
    portrait.png
    metadata.json
```

## UI: Character Creator Tool

**New Page:** `character-creator.html`

### Interface Layout

```
┌─────────────────────────────────────────┐
│  🎨 CHARACTER CREATOR                    │
├─────────────────────────────────────────┤
│                                          │
│  Step 1: Enter Description               │
│  [cyberpunk hacker_____________]  [Next] │
│                                          │
│  Step 2: Select Variant (shows 4)        │
│  [img1] [img2] [img3] [img4]            │
│                                          │
│  Step 3: Generate Animations             │
│  Progress: Creating poses... 🎬          │
│  ▓▓▓▓▓▓▓▓░░░░ 60%                       │
│                                          │
│  Step 4: Preview & Download              │
│  [Preview Animation]  [Download]         │
│                                          │
└─────────────────────────────────────────┘
```

## Implementation: CharacterCreator.js

```javascript
export class CharacterCreator {
  constructor(replicate) {
    this.replicate = replicate;
    this.currentSession = null;
  }

  async createCharacter(prompt, options = {}) {
    const sessionId = Date.now();
    console.log(`🎨 Starting character creation: "${prompt}"`);

    this.currentSession = {
      id: sessionId,
      prompt,
      startTime: new Date(),
      stages: []
    };

    // Stage 1-2: Transform prompt
    const {conceptPrompt, spritePrompt} = await this.transformPrompt(prompt);

    // Stage 3: Generate 4 variants
    const variants = await this.generateVariants(spritePrompt, 4);

    // Return for user selection
    return {
      sessionId,
      variants,
      conceptPrompt,
      spritePrompt
    };
  }

  async continueWithVariant(sessionId, selectedIndex, variantUrl) {
    console.log(`Continuing with variant ${selectedIndex}`);

    // Stage 5: Generate directional poses
    const poses = await this.generatePoses(variantUrl);

    // Stage 6: Remove backgrounds
    const cleanPoses = await this.removeBackgrounds(poses);

    // Stage 7: Generate walking videos
    const videos = await this.generateWalkingVideos(cleanPoses);

    // Stage 8: Extract frames
    const frames = await this.extractAllFrames(videos);

    // Stage 9: Assemble sprite sheet
    const character = await this.assembleCharacter(frames, cleanPoses);

    return character;
  }

  async transformPrompt(userPrompt) {
    // Use LLM to create optimized prompts
    const response = await fetch('http://localhost:3002/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        messages: [{
          role: 'user',
          content: `Transform "${userPrompt}" into two prompts:
1. Concept art prompt (detailed character description)
2. Sprite sheet prompt (top-down 2d game sprite)

Return JSON: {"concept": "...", "sprite": "..."}`
        }]
      })
    });

    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);

    return {
      conceptPrompt: result.concept,
      spritePrompt: result.sprite
    };
  }

  async generateVariants(prompt, count) {
    const variants = [];

    for (let i = 0; i < count; i++) {
      const output = await this.replicate.run("black-forest-labs/flux-schnell", {
        input: {
          prompt,
          num_outputs: 1,
          seed: 1000 + i,
          aspect_ratio: "1:1"
        }
      });

      variants.push(output[0] || output);
    }

    return variants;
  }

  async generatePoses(baseImage) {
    const directions = {
      right: 'character facing right, side profile view',
      left: 'character facing left, side profile view',
      up: 'character back view, walking away',
      down: 'character front view, walking toward camera'
    };

    const poses = {};

    for (const [dir, dirPrompt] of Object.entries(directions)) {
      const output = await this.replicate.run("stability-ai/stable-diffusion", {
        input: {
          image: baseImage,
          prompt: `${dirPrompt}, game sprite, clean design, simple pose`,
          strength: 0.6
        }
      });

      poses[dir] = output[0] || output;
    }

    return poses;
  }

  async generateWalkingVideos(poses) {
    const videos = {};

    for (const [dir, poseImage] of Object.entries(poses)) {
      console.log(`Generating walk video: ${dir}...`);

      const output = await this.replicate.run("kwaivgi/kling-v2.5-turbo-pro", {
        input: {
          start_image: poseImage,
          prompt: `character walking ${dir}, smooth walk cycle, game sprite animation, steady pace`,
          duration: 5,
          aspect_ratio: "1:1"
        }
      });

      videos[dir] = output;  // MP4 URL
    }

    return videos;
  }

  async extractAllFrames(videos) {
    const allFrames = {};

    for (const [dir, videoUrl] of Object.entries(videos)) {
      const frames = await this.extractFrames(videoUrl, {
        count: 6,
        width: 48,
        height: 48
      });

      allFrames[dir] = frames;
    }

    return allFrames;
  }

  async extractFrames(videoUrl, options) {
    // Download video
    const videoPath = await this.downloadVideo(videoUrl);

    // Use ffmpeg to extract frames
    const frames = await this.ffmpegExtract(videoPath, options);

    return frames;
  }

  async assembleCharacter(frames, poses) {
    const characterId = `char_${Date.now()}`;
    const outputDir = `public/assets/characters/${characterId}`;

    // Create directory structure
    fs.mkdirSync(`${outputDir}/rotations`, {recursive: true});
    fs.mkdirSync(`${outputDir}/animations/walking/right`, {recursive: true});
    fs.mkdirSync(`${outputDir}/animations/walking/left`, {recursive: true});
    fs.mkdirSync(`${outputDir}/animations/walking/up`, {recursive: true});
    fs.mkdirSync(`${outputDir}/animations/walking/down`, {recursive: true});

    // Save rotation images (static poses)
    for (const [dir, poseImage] of Object.entries(poses)) {
      fs.writeFileSync(`${outputDir}/rotations/${dir}.png`, poseImage);
    }

    // Save animation frames
    for (const [dir, frameList] of Object.entries(frames)) {
      frameList.forEach((frame, i) => {
        const filename = `frame_${String(i).padStart(3, '0')}.png`;
        fs.writeFileSync(
          `${outputDir}/animations/walking/${dir}/${filename}`,
          frame
        );
      });
    }

    // Create portrait (use down-facing pose, crop to head)
    const portrait = await this.createPortrait(poses.down);
    fs.writeFileSync(`${outputDir}/portrait.png`, portrait);

    // Save metadata
    const metadata = {
      id: characterId,
      prompt: this.currentSession.prompt,
      createdAt: new Date().toISOString(),
      directions: Object.keys(poses),
      framesPerDirection: 6,
      files: {
        rotations: Object.keys(poses).map(d => `rotations/${d}.png`),
        animations: Object.keys(poses).map(d => `animations/walking/${d}/`),
        portrait: 'portrait.png'
      }
    };

    fs.writeFileSync(
      `${outputDir}/metadata.json`,
      JSON.stringify(metadata, null, 2)
    );

    return {
      characterId,
      outputDir,
      metadata
    };
  }
}
```

## Cost Estimation

### Per Character

| Stage | Service | Cost |
|-------|---------|------|
| Prompt Transform | OpenRouter | $0.001 |
| 4 Variants | FLUX Schnell | $0.012 |
| 4 Poses (img2img) | SD | $0.028 |
| BG Removal | SD img2img | $0.028 |
| 4 Walk Videos (5s each) | Kling 2.5 | $0.40 |
| **Total** | | **~$0.47** |

**Kling 2.5 Pricing:** ~$0.10 per 5s video

## CLI Tool

### Usage

```bash
# Interactive mode
node scripts/create-character.js

# Direct mode
node scripts/create-character.js "cyberpunk hacker"

# With options
node scripts/create-character.js "street samurai" --style pixel-art --size 64
```

### Example Session

```bash
$ node scripts/create-character.js

🎨 Character Creator
Enter description: cyberpunk hacker

⚙️  Transforming prompt...
   Concept: "cyberpunk hacker character..."
   Sprite: "top-down 2d game sprite..."

🖼️  Generating 4 variants...
   Variant 1: ✓
   Variant 2: ✓
   Variant 3: ✓
   Variant 4: ✓

👆 Select variant (1-4): 2

🎭 Generating directional poses...
   Right: ✓
   Left: ✓
   Up: ✓
   Down: ✓

🎬 Generating walking animations (this takes ~5 min)...
   Right walk video: ✓ (90s)
   Left walk video: ✓ (85s)
   Up walk video: ✓ (92s)
   Down walk video: ✓ (88s)

📽️  Extracting frames...
   Right: 6 frames ✓
   Left: 6 frames ✓
   Up: 6 frames ✓
   Down: 6 frames ✓

🎨 Creating sprite sheet...
   Saved to: public/assets/characters/char_1700000000/

✓ Character created!
   ID: char_1700000000
   Animations: 4 directions × 6 frames
   Portrait: portrait.png
   Total cost: ~$0.47
```

## Web UI: character-creator.html

### Multi-Step Wizard

```html
<div id="character-creator">
  <!-- Step 1: Input -->
  <div class="step" id="step-1">
    <h2>Describe Your Character</h2>
    <input id="char-prompt" placeholder="e.g., cyberpunk hacker">
    <button onclick="generateVariants()">Generate Variants</button>
  </div>

  <!-- Step 2: Variant Selection -->
  <div class="step hidden" id="step-2">
    <h2>Select Your Favorite</h2>
    <div class="variant-grid">
      <img class="variant" onclick="selectVariant(0)">
      <img class="variant" onclick="selectVariant(1)">
      <img class="variant" onclick="selectVariant(2)">
      <img class="variant" onclick="selectVariant(3)">
    </div>
    <button onclick="generateAnimations()">Create Animations</button>
  </div>

  <!-- Step 3: Progress -->
  <div class="step hidden" id="step-3">
    <h2>Generating Character...</h2>
    <div class="progress-bar">
      <div class="progress-fill"></div>
    </div>
    <div class="progress-text"></div>
    <ul class="stage-list">
      <li id="stage-poses">Generating poses...</li>
      <li id="stage-bg">Removing backgrounds...</li>
      <li id="stage-video-right">Creating right walk video...</li>
      <li id="stage-video-left">Creating left walk video...</li>
      <li id="stage-video-up">Creating up walk video...</li>
      <li id="stage-video-down">Creating down walk video...</li>
      <li id="stage-extract">Extracting frames...</li>
      <li id="stage-assemble">Assembling sprite sheet...</li>
    </ul>
  </div>

  <!-- Step 4: Complete -->
  <div class="step hidden" id="step-4">
    <h2>Character Created!</h2>
    <div class="preview">
      <img id="preview-portrait">
      <div class="animation-preview"></div>
    </div>
    <button onclick="downloadCharacter()">Download</button>
    <button onclick="addToGame()">Add to Game</button>
  </div>
</div>
```

## Dependencies

```json
{
  "dependencies": {
    "replicate": "^0.25.0",
    "ffmpeg-static": "^5.2.0",
    "fluent-ffmpeg": "^2.1.2",
    "sharp": "^0.33.0"
  }
}
```

## Next Steps

1. Create CharacterCreator class
2. Build character-creator.html UI
3. Implement ffmpeg frame extraction
4. Test full pipeline with one character
5. Optimize (caching, parallel processing)
6. Add to game character selection

**This creates production-quality animated characters from a single prompt!**
