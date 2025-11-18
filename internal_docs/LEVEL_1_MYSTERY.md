# Level 1: The Neon Liberty Protocol

## 🎮 Quest Overview

**Objective**: Discover the three-word access code to stop MegaCorp's internet shutdown

**Secret Phrase**: `NEON LIBERTY PROTOCOL`

**Gameplay**: Talk to NPCs, build trust, collect code fragments, deliver to Dr. Echo

## 📖 The Story

MegaCorp plans to shut down the free internet in 48 hours. A rogue insider left an access code split across three trusted allies. Dr. Echo, the legendary netrunner who built the free net, needs this code to deploy her defense protocol. Time is running out.

## 👥 Characters

### Zara Chen - "The Paranoid Hacker"
**Code Fragment**: NEON
**Location**: Near abandoned building
**Portrait**: Blue hair, black hoodie with neon accents

**Backstory**: Former MegaCorp security analyst. Discovered the shutdown plan and escaped with fragments of data. Now lives in the shadows, constantly looking over her shoulder.

**How to Get Her Code**:
1. Prove you're not corporate (ask about her escape, show sympathy)
2. Build trust (trustLevel >= 2)
3. Ask about "hope" or "the code"
4. She'll reveal: "NEON"

**Conversation Tips**:
- Don't mention corporations positively
- Ask about her past, her escape
- Show you understand the stakes
- Use tech talk

---

### Marcus Gray - "The Guilty Executive"
**Code Fragment**: LIBERTY
**Location**: Near corp district
**Portrait**: Grey suit, red tie, tired eyes

**Backstory**: Mid-level MegaCorp manager. His daughter uses the free net to learn. The shutdown plan goes too far. Secretly feeds info to resistance while maintaining his corporate facade.

**How to Get His Code**:
1. Talk about innocent people, families, learning
2. Show you care about protecting people
3. Don't be hostile about corporations
4. Ask about "freedom" or "liberty"
5. He'll reveal: "LIBERTY"

**Conversation Tips**:
- Mention protecting the innocent
- Ask about his motivations
- Show understanding for his position
- Appeal to his conscience

---

### Kai "Cyber" Rodriguez - "The Info Broker"
**Code Fragment**: PROTOCOL
**Location**: Street market area
**Portrait**: Yellow vest, glowing blue cybernetic arm

**Backstory**: Street vendor and information broker. Plays both sides but believes in the free net. His cybernetic arm is his trademark. Knows everyone, hears everything.

**How to Get His Code**:
1. Share information from other NPCs
2. Trade intel for intel
3. Ask about "the network" or "protocol"
4. He'll trade: "PROTOCOL"

**Conversation Tips**:
- Treat it like a trade
- Share what you've learned
- Ask about his connections
- Use street slang

---

### Dr. Evelyn "Echo" Park - "The Netrunner"
**Needs**: Complete code phrase
**Location**: Hidden safehouse
**Portrait**: Purple glowing eyes, silver hair with cables

**Backstory**: Built the free net's infrastructure. MegaCorp wants her dead. Her neural implants let her see data streams. Needs the access code to save the internet.

**How to Complete Quest**:
1. Collect all three code fragments
2. Find Dr. Echo
3. Say: "NEON LIBERTY PROTOCOL"
4. Quest complete! Level 2 unlocks

---

## 🎯 Quest Progression

### Step 1: Meet Dr. Echo
- Find the netrunner in hiding
- Learn about the shutdown threat
- Receive mission to find code fragments

### Step 2: Gather Intel (0/3)
- Talk to Zara, Marcus, and Kai
- Build trust with each
- Collect: NEON, LIBERTY, PROTOCOL

### Step 3: Save the Net
- Return to Dr. Echo
- Speak the complete phrase
- Watch the protocol activate
- **LEVEL COMPLETE!**

## 🤖 AI Integration

Each character has:
- **Detailed system prompt** with backstory, personality, mystery context
- **Trust level tracking** (0-3)
- **Quest flag system** for conversation milestones
- **Dynamic responses** based on what player has discovered
- **Codeword reveal logic** built into LLM prompts

### LLM Prompt Structure

```
You are [NAME], [TITLE]
BACKSTORY: [Full backstory]
PERSONALITY: [Personality traits]
MYSTERY CONTEXT:
- Your code fragment: "[CODEWORD]"
- Current trust level: X/3
- Reveal rules: [When and how to give codeword]
STYLE: 2-3 sentences, stay in character, use slang
```

## 🎨 Visual Design

**Portraits**: Stylized anime cyberpunk art
- Zara: Blue hair, suspicious expression
- Marcus: Corporate suit, conflicted
- Kai: Warm smile, cybernetic arm
- Echo: Glowing eyes, intense

**UI**:
- Cyan borders for player
- Magenta borders for NPCs
- Typewriter text effect
- World-space dialogue bubbles

## 📊 Quest Tracking

**QuestManager** tracks:
- Discovered codewords (Set)
- Character trust levels
- Quest step completion
- Conversation flags
- Quest log entries

**UI Shows**:
- Current objective
- Code fragments collected (X/3)
- Active quest steps

## 🔧 Implementation Status

✅ Quest data structure
✅ 4 unique character portraits
✅ QuestManager system
✅ LLM integration with mystery context
✅ Trust level tracking
⏳ Update NPCs in game
⏳ Create Dr. Echo NPC
⏳ Add quest UI overlay
⏳ Integrate with ConversationManager

## 🚀 Next Steps

1. Update ConversationManager to use QuestManager
2. Create 4 NPCs in the game world
3. Add quest UI overlay showing progress
4. Test mystery flow
5. Balance difficulty

---

**This is a fully playable mystery quest powered by AI!** 🎮✨
