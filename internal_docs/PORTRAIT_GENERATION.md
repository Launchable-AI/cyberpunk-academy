# Generating Character Portraits

## Setup

1. Get a Replicate API token: https://replicate.com/account/api-tokens

2. Set the environment variable:
```bash
export REPLICATE_API_TOKEN=your_token_here
```

3. Run the generation script:
```bash
node scripts/generate-portraits.js
```

## What It Generates

The script will create HD portraits (1:1 square) for:

- **Hacker** - Young hacker with neon blue hoodie and purple hair
- **Corporate Worker** - Stern businessman in grey suit with red tie
- **Street Vendor** - Friendly vendor with neon vest and cybernetic arm

**Output**: `public/assets/portraits/`
- `hacker-portrait.png`
- `corporate-portrait.png`
- `vendor-portrait.png`

**Cost**: ~$0.09 total ($0.03 per image with Ideogram v3 Turbo)

## After Generation

The portraits will automatically be used in the dialogue system once you:
1. Update the asset paths in DialogueData.js
2. Load them in AssetManager.js
3. Refresh the game

## Current Status

✅ Script created
✅ Replicate SDK installed
⏳ Waiting for REPLICATE_API_TOKEN

Run the script when ready!
