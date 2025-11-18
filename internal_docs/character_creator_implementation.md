# Character Creator - Complete Implementation Plan

## Feature 1: Persistence & Resume

### Directory Structure
```
public/assets/characters/
  char_1234567890/
    metadata.json          # All state and progress
    variants/
      variant_1.png
      variant_2.png
      variant_3.png
      variant_4.png
    poses/
      down.png            # Transparent
      right.png           # Transparent
      left.png            # Transparent
      up.png              # Transparent
    videos/
      walk_down.mp4
      walk_right.mp4
      walk_left.mp4
      walk_up.mp4
    frames/
      down/
        frame_000.png - frame_005.png
      right/
        frame_000.png - frame_005.png
      ... etc
```

### Metadata Schema
```json
{
  "id": "char_1234567890",
  "userPrompt": "cyberpunk hacker",
  "stage": "poses-saved",
  "createdAt": "2025-11-18T...",
  "updatedAt": "2025-11-18T...",
  "prompts": {
    "concept": "...",
    "sprite": "...",
    "variants": ["variant 1 prompt", ...]
  },
  "assets": {
    "variants": [
      {"index": 0, "url": "https://...", "localPath": "variants/variant_1.png"}
    ],
    "selectedVariant": 2,
    "poses": {
      "down": {"localPath": "poses/down.png", "transparent": true},
      "right": {"localPath": "poses/right.png", "transparent": true},
      "left": {"localPath": "poses/left.png", "transparent": true},
      "up": {"localPath": "poses/up.png", "transparent": true}
    },
    "videos": {
      "down": {"localPath": "videos/walk_down.mp4", "url": "https://..."}
    },
    "frames": {
      "down": {"count": 6, "localPath": "frames/down/"}
    }
  }
}
```

### Resume Logic
```javascript
// Load character
const char = persistence.loadMetadata(characterId);

// Resume based on stage
switch(char.stage) {
  case 'variants-saved':
    // Show variants for selection
    break;
  case 'variant-selected':
    // Generate poses
    break;
  case 'poses-saved':
    // Generate videos (manual)
    break;
  // etc.
}
```

## Feature 2: Manual Video Generation

### UI Flow

**After poses are generated:**
```
✓ Poses Complete

Manual Video Generation:
[Generate Down Video]  Status: Not started
[Generate Right Video] Status: Not started
[Generate Left Video]  Status: Not started
[Generate Up Video]    Status: Not started

↓ After clicking "Generate Down Video"

[✓ Video Generated]     [Play] [Download]
<video player showing walk cycle>

[Extract Frames (6)]    Status: Ready

↓ After extracting frames

Frame Preview:
[frame 0] [frame 1] [frame 2] [frame 3] [frame 4] [frame 5]
<animation preview>

Repeat for other directions...
```

### Video Generation (Kling 2.5)
```javascript
async generateWalkVideo(poseUrl, direction) {
  const output = await replicate.run("kwaivgi/kling-v2.5-turbo-pro", {
    input: {
      start_image: poseUrl,
      prompt: `character walking ${direction}, smooth walk cycle,
               game sprite animation, steady pace, pixel art style`,
      duration: 5,
      aspect_ratio: "1:1"
    }
  });

  return output;  // MP4 URL
}
```

### Frame Extraction
```javascript
// Using ffmpeg via fluent-ffmpeg
async extractFrames(videoPath, count = 6) {
  const frames = [];

  for (let i = 0; i < count; i++) {
    const timestamp = (i / count) * 5;  // Evenly spaced over 5s

    await ffmpeg(videoPath)
      .seekInput(timestamp)
      .frames(1)
      .output(`frame_${i}.png`)
      .run();

    frames.push(`frame_${i}.png`);
  }

  return frames;
}
```

## Feature 3: Character Library UI

### Landing Screen
```html
<div id="character-library">
  <h2>Character Library</h2>

  <button onclick="createNew()">+ Create New Character</button>

  <div class="character-grid">
    <!-- Each character card -->
    <div class="character-card">
      <img src="variants/variant_1.png">
      <div>
        <h3>Cyberpunk Hacker</h3>
        <div>Stage: Poses Generated</div>
        <div>Updated: 2 mins ago</div>
      </div>
      <div class="actions">
        <button onclick="resume('char_123')">Resume</button>
        <button onclick="delete('char_123')">Delete</button>
      </div>
    </div>
  </div>
</div>
```

### Integration
```javascript
// On page load
const characters = persistence.listCharacters();

if (characters.length === 0) {
  // Show create new form
  showCreateForm();
} else {
  // Show library
  showLibrary(characters);
}

// Resume character
function resumeCharacter(characterId) {
  const metadata = persistence.loadMetadata(characterId);

  // Jump to appropriate stage
  if (metadata.stage === 'poses-saved') {
    loadPoses(metadata);
    showVideoGeneration();
  }
  // etc.
}
```

## Implementation Priority

1. ✅ CharacterPersistence class created
2. 🔲 Update CharacterCreator to use persistence
3. 🔲 Add character library UI
4. 🔲 Implement manual video generation buttons
5. 🔲 Add video player display
6. 🔲 Implement frame extraction (ffmpeg)
7. 🔲 Add frame animation preview

## Next Steps

Start with persistence integration, then add library UI, then manual video controls.

**Want me to start implementing these features?**
