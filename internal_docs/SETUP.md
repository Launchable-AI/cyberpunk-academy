# Hacker Academy - Setup Guide

## Environment Variables

Create `.env.local` in the project root with:

```bash
# Replicate API (for portrait generation)
REPLICATE_API_KEY=r8_xxxxxxxxxxxxxxxxxxxxx

# OpenRouter API (for LLM-powered dialogue)
# MUST have VITE_ prefix for browser access!
VITE_OPENROUTER_API_KEY=sk-or-v1-xxxxxxxxxxxxxxxxxxxxxxxx
```

## Getting API Keys

### Replicate (Portrait Generation)
1. Go to https://replicate.com/account/api-tokens
2. Create new token
3. Add to `.env.local` as `REPLICATE_API_KEY`

### OpenRouter (LLM Dialogue)
1. Go to https://openrouter.ai/settings/keys
2. Create new API key
3. Add to `.env.local` as `VITE_OPENROUTER_API_KEY`
4. **IMPORTANT**: Must have `VITE_` prefix!

## Installation

```bash
npm install
```

## Running

```bash
# Development server
npm run dev

# Generate character portraits (one-time)
node scripts/generate-portraits.js
```

## Game Controls

- **WASD / Arrows**: Move
- **SHIFT**: Run (3x speed)
- **SPACE / E / ENTER**: Talk to NPCs
- **T**: Toggle AI Mode (in debug panel)
- **ESC**: Cancel dialogue

## Playing Level 1: The Neon Liberty Protocol

1. Enable AI mode by pressing **T** (see debug panel turn green)
2. Talk to NPCs to build trust and gather clues
3. Collect 3 code fragments:
   - Zara → NEON
   - Marcus → LIBERTY
   - Kai → PROTOCOL
4. Find Dr. Echo
5. Type: `NEON LIBERTY PROTOCOL`
6. Victory!

## Features

✅ LLM-powered dialogue (Claude 3.5 Sonnet via OpenRouter)
✅ Quest tracking system
✅ Trust/relationship building
✅ Keyword detection for code reveals
✅ Stylized character portraits
✅ Typewriter text effects
✅ Debug mode toggle
✅ Multi-step mystery quest

## Tech Stack

- **Game Engine**: Phaser.js 3.90
- **LLM**: OpenRouter (Claude 3.5 Sonnet)
- **Assets**: PixelLab AI
- **Portraits**: Ideogram v3 (via Replicate)
- **Build**: Vite

## Troubleshooting

### "AI mode will not work"
- Check `.env.local` has `VITE_OPENROUTER_API_KEY` (with VITE_ prefix!)
- Restart dev server after adding env vars
- Check console for "✓ OpenRouter initialized"

### Portraits too large
- Should auto-resize to 100x100 in dialogue
- Check console for loading errors

### Can't move after dialogue
- Press ESC to cancel/close
- Check console for "Ending conversation" log

---

**Enjoy the mystery!** 🎮🔍
