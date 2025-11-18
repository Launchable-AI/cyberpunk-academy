# Quick Start Guide

## 1. Environment Setup

Create `.env.local`:
```bash
# Backend API keys (server-side, secure)
OPENROUTER_API_KEY=sk-or-v1-your_key_here
REPLICATE_API_KEY=r8_your_key_here

# Server config
PORT=3001
FRONTEND_URL=http://localhost:5173

# Frontend config (optional)
VITE_API_URL=http://localhost:3001/api/chat
```

## 2. Install Dependencies

```bash
npm install
```

## 3. Run Development

**Option A: Run both servers together (recommended)**
```bash
npm run dev:all
```

**Option B: Run separately**
```bash
# Terminal 1: Backend
npm run dev:server

# Terminal 2: Frontend
npm run dev
```

## 4. Access the Game

**Frontend**: http://localhost:5173
**Backend API**: http://localhost:3001
**Health Check**: http://localhost:3001/health

## 5. Test AI Dialogue

1. Open game at http://localhost:5173
2. Press [T] to enable AI mode (debug panel)
3. Walk to an NPC
4. Press SPACE to talk
5. Type message, press ENTER
6. See streaming LLM response!

## Controls

- **WASD / Arrows**: Move
- **SHIFT**: Run (3x speed)
- **SPACE**: Talk / Continue dialogue
- **Type + ENTER**: Send message
- **ESC**: Cancel / End conversation
- **T**: Toggle AI mode

## Mystery Quest

Collect 3 code words:
- Talk to **Zara** → Get "NEON"
- Talk to **Marcus** → Get "LIBERTY"
- Talk to **Kai** → Get "PROTOCOL"
- Find **Dr. Echo** → Say "NEON LIBERTY PROTOCOL"
- **Win!** 🎉

## Troubleshooting

**"API key not configured"**
- Check `.env.local` has `OPENROUTER_API_KEY`
- Restart backend server

**"Connection lost"**
- Make sure backend is running on port 3001
- Check `http://localhost:3001/health`

**CORS errors**
- Frontend must be on `localhost:5173`
- Or update `FRONTEND_URL` in `.env.local`

**No streaming**
- Responses should appear instantly
- Check console for streaming errors
- Verify SSE connection

---

**Ready to play!** 🎮
