# Deploying to Netlify

## Secure API Key Architecture

✅ **API keys are server-side only** - Never exposed to client
✅ **Netlify function acts as proxy** - Client → Netlify Function → OpenRouter
✅ **Production ready** - No security risks

## Local Development

```bash
# Use Netlify Dev (runs functions locally)
npm run dev

# This runs: netlify dev
# Which proxies /.netlify/functions/* and loads environment variables
```

## Environment Variables

### `.env.local` (Local Development - Git Ignored)
```bash
# For portrait generation script only
REPLICATE_API_KEY=r8_xxxxx

# For Netlify function (local)
OPENROUTER_API_KEY=sk-or-v1-xxxxx
```

### Netlify Dashboard (Production)
Set these in: **Site settings → Environment variables**
- `OPENROUTER_API_KEY` = sk-or-v1-xxxxx
- (Optional) `REPLICATE_API_KEY` if generating portraits on deploy

## Deployment Steps

### 1. Connect to Netlify

```bash
# Install Netlify CLI globally (if not installed)
npm install -g netlify-cli

# Login
netlify login

# Initialize site
netlify init
```

### 2. Configure Build

The `netlify.toml` is already configured:
- Build command: `npm run build`
- Publish directory: `dist`
- Functions directory: `netlify/functions`

### 3. Set Environment Variables

In Netlify dashboard:
1. Go to **Site settings** → **Environment variables**
2. Add `OPENROUTER_API_KEY` with your OpenRouter key
3. Deploy!

### 4. Deploy

```bash
# Deploy to production
netlify deploy --prod

# Or push to Git and auto-deploy
git push origin main
```

## How It Works

### Client-Side (Browser)
```javascript
// Client calls Netlify function (no API key!)
fetch('/.netlify/functions/chat', {
    method: 'POST',
    body: JSON.stringify({ messages, characterData, questContext })
})
```

### Server-Side (Netlify Function)
```javascript
// Function has API key from environment
const apiKey = process.env.OPENROUTER_API_KEY;

// Function calls OpenRouter
fetch('https://openrouter.ai/api/v1/chat/completions', {
    headers: { 'Authorization': `Bearer ${apiKey}` }
})
```

### Benefits
- ✅ API key never exposed to client
- ✅ Can't be stolen from browser
- ✅ Rate limiting on server-side
- ✅ Can add authentication/validation
- ✅ Production-ready security

## Testing Locally

```bash
# 1. Make sure .env.local has OPENROUTER_API_KEY
# 2. Run with Netlify Dev
npm run dev

# 3. Test function directly
curl -X POST http://localhost:8888/.netlify/functions/chat \
  -H "Content-Type: application/json" \
  -d '{"messages": [{"role": "user", "content": "test"}]}'
```

## Troubleshooting

### "Function not found"
- Make sure you're using `npm run dev` (netlify dev), not `npm run dev:vite`
- Check `netlify.toml` has `functions = "netlify/functions"`

### "API key not configured"
- Set in Netlify dashboard for production
- Set in `.env.local` for local dev

### CORS errors
- Netlify functions on same domain - no CORS issues
- If testing function directly, add CORS headers if needed

---

**Security First!** 🔒
