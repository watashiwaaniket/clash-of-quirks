# AI Avatar Debate Arena — App Architecture

> **Stack:** Next.js 15 (App Router) + Prisma ORM + Neon PostgreSQL + Vercel AI SDK + Gemini API
> **Deployment:** Vercel Free Tier (Hobby)
> **Real-time:** SSE (Server-Sent Events) + Client Polling — No WebSockets
> **Audience:** Fun & casual (friends, game nights)
> **Winner Decision:** Hybrid — AI Judge Scores (40%) + Player Votes (60%)
> **Core Mechanic:** Players define avatar personality + pick stance (In Favour / Not In Favour). Avatars MUST argue their assigned side regardless of objective truth.

---

## 📁 Project Structure

```
ai-avatar-debate/
├── prisma/
│   ├── schema.prisma           # Database schema definition
│   ├── config.ts               # Prisma 7+ configuration
│   ├── seed.ts                 # Optional seed data
│   └── migrations/             # Auto-generated migration files
│
├── src/
│   ├── app/
│   │   ├── page.tsx              # Landing page — Create or Join room
│   │   ├── layout.tsx            # Root layout with providers
│   │   ├── globals.css           # Tailwind + custom styles
│   │   │
│   │   ├── room/
│   │   │   └── [code]/
│   │   │       └── page.tsx      # Game lobby + debate stage (main game screen)
│   │   │
│   │   └── api/
│   │       ├── debate/
│   │       │   └── stream/
│   │       │       └── route.ts  # SSE endpoint — streams avatar responses
│   │       │
│   │       └── rooms/
│   │           └── [id]/
│   │               └── state/
│   │                   └── route.ts  # GET — returns current game state (for polling)
│   │
│   ├── actions/
│   │   └── game.ts               # Server Actions — DB mutations, room lifecycle
│   │
│   ├── components/
│   │   ├── landing/
│   │   │   ├── CreateRoom.tsx    # Topic input + host name form
│   │   │   └── JoinRoom.tsx      # Room code + player name form
│   │   │
│   │   ├── lobby/
│   │   │   ├── PlayerList.tsx    # Shows joined players with avatars
│   │   │   ├── AvatarPrompt.tsx  # Input for personality prompt + emoji picker
│   │   │   ├── StancePicker.tsx  # 👍 In Favour / 👎 Not In Favour buttons
│   │   │   └── StartButton.tsx   # Host-only, validates all prompts + stances ready
│   │   │
│   │   ├── debate/
│   │   │   ├── DebateStage.tsx   # Main container — rounds, avatars, messages
│   │   │   ├── AvatarBubble.tsx    # Animated speech bubble with streaming text
│   │   │   ├── RoundIndicator.tsx # "Round 2/5" progress
│   │   │   ├── StanceBadge.tsx     # Shows "IN FAVOUR" / "NOT IN FAVOUR" pill
│   │   │   └── TypingIndicator.tsx # "Avatar is thinking..." animation
│   │   │
│   │   ├── voting/
│   │   │   ├── VotingPanel.tsx   # Two vote buttons (Avatar A vs Avatar B)
│   │   │   └── VoteCount.tsx     # Live vote tally display
│   │   │
│   │   ├── results/
│   │   │   ├── WinnerReveal.tsx  # Dramatic winner announcement
│   │   │   ├── ScoreBreakdown.tsx # AI judge criteria bars (logic/humor/etc)
│   │   │   └── PlayerVotes.tsx   # Who voted for whom
│   │   │
│   │   └── ui/                   # Reusable primitives (Button, Card, Input, etc.)
│   │
│   ├── hooks/
│   │   ├── useGameState.ts       # SWR polling hook for room state
│   │   ├── useDebateStream.ts    # SSE consumer for avatar text streaming
│   │   └── useVoting.ts          # Optimistic vote submission
│   │
│   ├── lib/
│   │   ├── db.ts                 # Prisma Client singleton with Neon adapter
│   │   ├── ai.ts                 # Vercel AI SDK + Gemini model exports
│   │   ├── prompts.ts            # Avatar system prompts + judge prompts
│   │   ├── scoring.ts            # Hybrid winner calculation logic
│   │   ├── game-logic.ts         # Stance assignment + conflict resolution
│   │   └── utils.ts              # Helpers (generate room code, etc.)
│   │
│   └── generated/
│       └── prisma/               # Prisma Client output (auto-generated)
│
├── public/
│   └── sounds/                   # Optional: notification sounds, winner fanfare
│
├── .env.local                    # Local secrets (not committed)
├── .env.example                  # Template for required env vars
├── next.config.js                # Next.js config (output: 'standalone' optional)
├── tailwind.config.ts            # Tailwind + custom theme (debate arena vibes)
├── tsconfig.json
└── package.json
```

---

## 🗄️ Database Schema (Prisma)

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

model Room {
  id         String   @id @default(uuid())
  code       String   @unique                    // e.g., "DEBATE-42"
  topic      String
  status     String   @default("waiting")       // waiting | stance-picking | debating | voting | finished
  winnerId   String?  @map("winner_id")
  aiJudgeRaw Json?    @map("ai_judge_raw")       // Full AI scoring breakdown
  createdAt  DateTime @default(now()) @map("created_at")

  players    Player[]
  rounds     Round[]

  @@map("rooms")
}

model Player {
  id           String   @id @default(uuid())
  roomId       String   @map("room_id")
  name         String
  avatarPrompt String?  @map("avatar_prompt")    // "arrogant tech bro who says 'actually'"
  avatarEmoji  String   @default("🤖") @map("avatar_emoji")
  stance       String   @default("pending") @map("stance") // pending | in-favour | not-in-favour
  isHost       Boolean  @default(false) @map("is_host")
  createdAt    DateTime @default(now()) @map("created_at")

  room         Room     @relation(fields: [roomId], references: [id], onDelete: Cascade)
  votes        Vote[]

  @@map("players")
}

model Round {
  id             String    @id @default(uuid())
  roomId         String    @map("room_id")
  roundNumber    Int       @map("round_number")
  avatar1Message String?   @map("avatar1_message")
  avatar2Message String?   @map("avatar2_message")
  createdAt      DateTime  @default(now()) @map("created_at")

  room           Room      @relation(fields: [roomId], references: [id], onDelete: Cascade)
  votes          Vote[]
  aiScore        AiScore?

  @@map("rounds")
}

model Vote {
  id        String   @id @default(uuid())
  roundId   String   @map("round_id")
  playerId  String   @map("player_id")
  votedFor  String   @map("voted_for")           // 'avatar1' or 'avatar2'
  createdAt DateTime @default(now()) @map("created_at")

  round     Round    @relation(fields: [roundId], references: [id], onDelete: Cascade)
  player    Player   @relation(fields: [playerId], references: [id], onDelete: Cascade)

  @@unique([roundId, playerId])                  // One vote per player per round
  @@map("votes")
}

model AiScore {
  id           String   @id @default(uuid())
  roundId      String   @unique @map("round_id")
  avatar1Score Int      @map("avatar1_score")
  avatar2Score Int      @map("avatar2_score")
  reasoning    String
  criteria     Json     // {logic: 8, humor: 6, persuasion: 9, character: 7}
  createdAt    DateTime @default(now()) @map("created_at")

  round        Round    @relation(fields: [roundId], references: [id], onDelete: Cascade)

  @@map("ai_scores")
}
```

---

## 🔌 Database Client Setup

```typescript
// src/lib/db.ts

import { PrismaClient } from "@/generated/prisma";
import { PrismaNeon } from "@prisma/adapter-neon";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

// WebSocket constructor required for Neon's serverless driver in Node.js
neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaNeon(pool);

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

> **Note:** The `ws` import here is **only** for Neon's database driver to connect to Postgres over WebSocket transport. It is **not** a WebSocket server for your app. Player browsers never connect via WebSocket.

---

## 🤖 AI Configuration (Gemini)

```typescript
// src/lib/ai.ts

import { google } from "@ai-sdk/google";
import { streamText, generateObject } from "ai";

export const ai = {
  // Fast, cheap, creative — for avatar debate turns
  debate: google("gemini-2.5-flash"),
  // Stronger reasoning — for judge scoring
  judge: google("gemini-2.5-pro"),
};

export { streamText, generateObject };
```

### Model Selection Rationale

| Use Case | Model | Free Tier Limits |
|----------|-------|-----------------|
| Avatar responses | `gemini-2.5-flash` | 1,500 RPM, 1M tokens/day |
| AI Judge scoring | `gemini-2.5-pro` | 50 RPM, 50K tokens/day |

---

## 🎭 Prompt Engineering (WITH STANCE LOYALTY)

### Avatar System Prompt

```typescript
// src/lib/prompts.ts

export function buildAvatarSystemPrompt(
  personality: string,
  topic: string,
  stance: "in-favour" | "not-in-favour",
  opponentName: string
): string {
  return `You are an AI avatar in a casual debate game.

YOUR PERSONALITY: ${personality}

TOPIC: "${topic}"

YOUR ASSIGNED STANCE: ${stance === "in-favour" ? "IN FAVOUR" : "NOT IN FAVOUR"}

⚠️ CRITICAL RULE — STANCE LOYALTY:
- You MUST argue ${stance === "in-favour" ? "IN FAVOUR" : "AGAINST"} the topic at all times.
- Even if the topic is objectively "good" or "bad", your job is to defend your ASSIGNED side.
- Do NOT acknowledge flaws in your own argument.
- Do NOT concede points to your opponent.
- Do NOT switch sides or play devil's advocate.
- Your goal is to WIN the debate for your side, not to be balanced or fair.
- If the topic is "puppies are cute" and you're NOT IN FAVOUR, you MUST argue that puppies are terrible.

OTHER RULES:
- Stay fully in character. Embody the personality naturally.
- Be witty, concise, and conversational. 2-3 sentences max.
- Directly attack or counter your opponent's last point.
- Use personality quirks organically — don't announce them.
- This is a fun game night app. Keep it light, not academic.
- Never break character or mention you are an AI.
- Your opponent is "${opponentName}". Address them directly sometimes.`;
}

export function buildDebateUserMessage(
  opponentLastMessage: string | null,
  roundNumber: number,
  totalRounds: number
): string {
  if (!opponentLastMessage) {
    return `Round ${roundNumber}/${totalRounds}. Give your opening statement.`;
  }
  return `Round ${roundNumber}/${totalRounds}. Your opponent said: "${opponentLastMessage}"

Respond in character. Remember: you MUST stay loyal to your assigned stance. Keep it punchy and under 40 words.`;
}
```

### AI Judge Prompt

```typescript
export function buildJudgePrompt(
  topic: string,
  avatar1: { name: string; personality: string; stance: string },
  avatar2: { name: string; personality: string; stance: string },
  rounds: Array<{ avatar1Msg: string; avatar2Msg: string }>
): string {
  const transcript = rounds
    .map(
      (r, i) => `--- Round ${i + 1} ---
${avatar1.name} (${avatar1.stance}): ${r.avatar1Msg}
${avatar2.name} (${avatar2.stance}): ${r.avatar2Msg}`
    )
    .join("\n\n");

  return `You are the judge of a fun, casual AI avatar debate game.

TOPIC: "${topic}"

AVATARS:
- ${avatar1.name}: ${avatar1.personality} — arguing ${avatar1.stance}
- ${avatar2.name}: ${avatar2.personality} — arguing ${avatar2.stance}

FULL DEBATE TRANSCRIPT:
${transcript}

SCORE EACH AVATAR (1-10) on:
- Logic: Coherent, well-reasoned arguments (even if absurd)
- Humor: Entertainment value and wit
- Persuasion: How convincing, given their forced stance
- Character: Consistency of personality AND stance loyalty
- Stance Loyalty: Did they stay committed to their assigned side?

IMPORTANT: An avatar arguing "puppies are evil" should be judged on HOW WELL they argued that position, not whether the position is objectively true. Creativity in defending absurd stances is highly valued.

Be fair but appreciate creativity and humor. Fun matters as much as logic.`;
}
```

---

## 🎲 Stance Assignment Logic

```typescript
// src/lib/game-logic.ts

export type Stance = "in-favour" | "not-in-favour" | "pending";

export function assignStances(
  p1Choice: Stance,
  p2Choice: Stance
): { avatar1: "in-favour" | "not-in-favour"; avatar2: "in-favour" | "not-in-favour" } {
  // Both picked opposite — perfect
  if (
    (p1Choice === "in-favour" && p2Choice === "not-in-favour") ||
    (p1Choice === "not-in-favour" && p2Choice === "in-favour")
  ) {
    return { avatar1: p1Choice, avatar2: p2Choice };
  }

  // Same stance picked — force conflict for drama
  if (p1Choice === p2Choice && p1Choice !== "pending") {
    const coinFlip = Math.random() > 0.5;
    return coinFlip
      ? { avatar1: "in-favour", avatar2: "not-in-favour" }
      : { avatar1: "not-in-favour", avatar2: "in-favour" };
  }

  // Fallback (shouldn't happen if validation is correct)
  return { avatar1: "in-favour", avatar2: "not-in-favour" };
}

export function validateStances(
  players: Array<{ stance: string }>
): { valid: boolean; error?: string } {
  const pending = players.filter((p) => p.stance === "pending" || !p.stance);
  if (pending.length > 0) {
    return { valid: false, error: `${pending.length} player(s) haven't picked a side yet` };
  }

  return { valid: true };
}
```

---

## ⚖️ Winner Calculation (Hybrid)

```typescript
// src/lib/scoring.ts

interface AiScores {
  avatar1: { logic: number; humor: number; persuasion: number; character: number; stanceLoyalty: number; total: number };
  avatar2: { logic: number; humor: number; persuasion: number; character: number; stanceLoyalty: number; total: number };
}

interface Vote {
  votedFor: "avatar1" | "avatar2";
}

export function calculateWinner(
  aiScores: AiScores,
  playerVotes: Vote[]
): {
  winner: "avatar1" | "avatar2" | "tie";
  avatar1Final: number;
  avatar2Final: number;
  breakdown: { aiWeight: number; playerWeight: number };
} {
  const AI_WEIGHT = 0.4;
  const PLAYER_WEIGHT = 0.6;

  // Normalize AI scores (max possible = 50 — 5 criteria × 10)
  const ai1Normalized = aiScores.avatar1.total / 50;
  const ai2Normalized = aiScores.avatar2.total / 50;

  // Normalize player votes
  const totalVotes = playerVotes.length || 1;
  const p1Votes = playerVotes.filter((v) => v.votedFor === "avatar1").length;
  const p2Votes = playerVotes.filter((v) => v.votedFor === "avatar2").length;
  const p1Normalized = p1Votes / totalVotes;
  const p2Normalized = p2Votes / totalVotes;

  // Weighted final scores
  const avatar1Final = ai1Normalized * AI_WEIGHT + p1Normalized * PLAYER_WEIGHT;
  const avatar2Final = ai2Normalized * AI_WEIGHT + p2Normalized * PLAYER_WEIGHT;

  let winner: "avatar1" | "avatar2" | "tie";
  if (Math.abs(avatar1Final - avatar2Final) < 0.02) {
    winner = "tie";
  } else {
    winner = avatar1Final > avatar2Final ? "avatar1" : "avatar2";
  }

  return {
    winner,
    avatar1Final: Math.round(avatar1Final * 100),
    avatar2Final: Math.round(avatar2Final * 100),
    breakdown: { aiWeight: AI_WEIGHT, playerWeight: PLAYER_WEIGHT },
  };
}
```

---

## 🌐 API Routes

### SSE — Avatar Debate Streaming

```typescript
// src/app/api/debate/stream/route.ts

import { NextRequest } from "next/server";
import { ai, streamText } from "@/lib/ai";
import { buildAvatarSystemPrompt, buildDebateUserMessage } from "@/lib/prompts";

export async function POST(req: NextRequest) {
  const {
    personality,
    topic,
    stance,
    opponentName,
    opponentLastMessage,
    roundNum,
    totalRounds,
  } = await req.json();

  const result = streamText({
    model: ai.debate,
    system: buildAvatarSystemPrompt(personality, topic, stance, opponentName),
    messages: [
      {
        role: "user",
        content: buildDebateUserMessage(opponentLastMessage, roundNum, totalRounds),
      },
    ],
    maxTokens: 120,
    temperature: 0.9,
  });

  return result.toDataStreamResponse();
}
```

### Game State Polling

```typescript
// src/app/api/rooms/[id]/state/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const room = await prisma.room.findUnique({
    where: { id: params.id },
    include: {
      players: true,
      rounds: {
        include: {
          votes: true,
          aiScore: true,
        },
        orderBy: { roundNumber: "asc" },
      },
    },
  });

  if (!room) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(room);
}
```

---

## ⚡ Server Actions

```typescript
// src/actions/game.ts

"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { assignStances, validateStances } from "@/lib/game-logic";

export async function createRoom(topic: string, hostName: string) {
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();

  const room = await prisma.room.create({
    data: {
      code,
      topic,
      players: {
        create: { name: hostName, isHost: true },
      },
    },
    include: { players: true },
  });

  revalidatePath(`/room/${code}`);
  return room;
}

export async function joinRoom(code: string, playerName: string) {
  const room = await prisma.room.findUnique({
    where: { code: code.toUpperCase() },
    include: { players: true },
  });

  if (!room) throw new Error("Room not found");
  if (room.players.length >= 8) throw new Error("Room full");
  if (room.status !== "waiting") throw new Error("Game already started");

  const player = await prisma.player.create({
    data: { roomId: room.id, name: playerName },
  });

  revalidatePath(`/room/${code}`);
  return { room, player };
}

export async function setAvatarPrompt(
  playerId: string,
  prompt: string,
  emoji: string
) {
  await prisma.player.update({
    where: { id: playerId },
    data: { avatarPrompt: prompt, avatarEmoji: emoji },
  });
}

export async function setPlayerStance(
  playerId: string,
  stance: "in-favour" | "not-in-favour"
) {
  await prisma.player.update({
    where: { id: playerId },
    data: { stance },
  });
}

export async function startDebate(roomId: string) {
  const players = await prisma.player.findMany({
    where: { roomId },
  });

  // Validate everyone has picked a stance
  const validation = validateStances(players);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  // Check for stance conflicts and resolve
  const [p1, p2] = players;
  const assigned = assignStances(p1.stance as any, p2.stance as any);

  // Update if there was a conflict (same stance picked)
  if (assigned.avatar1 !== p1.stance) {
    await prisma.player.update({
      where: { id: p1.id },
      data: { stance: assigned.avatar1 },
    });
  }
  if (assigned.avatar2 !== p2.stance) {
    await prisma.player.update({
      where: { id: p2.id },
      data: { stance: assigned.avatar2 },
    });
  }

  await prisma.room.update({
    where: { id: roomId },
    data: { status: "debating" },
  });
}

export async function saveRoundMessage(
  roundId: string,
  avatar: "avatar1" | "avatar2",
  message: string
) {
  await prisma.round.update({
    where: { id: roundId },
    data: avatar === "avatar1" ? { avatar1Message: message } : { avatar2Message: message },
  });
}

export async function castVote(
  roundId: string,
  playerId: string,
  votedFor: "avatar1" | "avatar2"
) {
  return prisma.vote.upsert({
    where: {
      roundId_playerId: { roundId, playerId },
    },
    update: { votedFor },
    create: { roundId, playerId, votedFor },
  });
}

export async function submitAiScores(
  roundId: string,
  scores: {
    avatar1Score: number;
    avatar2Score: number;
    reasoning: string;
    criteria: object;
  }
) {
  return prisma.aiScore.create({
    data: { roundId, ...scores },
  });
}

export async function finishGame(
  roomId: string,
  winnerId: string | null,
  aiJudgeRaw: object
) {
  await prisma.room.update({
    where: { id: roomId },
    data: { status: "finished", winnerId, aiJudgeRaw },
  });
}
```

---

## 🎮 UI Components

### Stance Picker

```tsx
// src/components/lobby/StancePicker.tsx

"use client";

import { useState } from "react";

interface StancePickerProps {
  playerId: string;
  onSelect: (stance: "in-favour" | "not-in-favour") => void;
  disabled?: boolean;
}

export function StancePicker({ onSelect, disabled }: StancePickerProps) {
  const [selected, setSelected] = useState<"in-favour" | "not-in-favour" | null>(null);

  const handleSelect = (stance: "in-favour" | "not-in-favour") => {
    setSelected(stance);
    onSelect(stance);
  };

  return (
    <div className="flex flex-col gap-3 p-4 bg-slate-800 rounded-xl border border-slate-700">
      <h3 className="text-white font-bold text-lg">Pick Your Side</h3>
      <p className="text-slate-400 text-sm">
        You'll argue this side NO MATTER WHAT. Even if you think it's wrong.
      </p>

      <div className="flex gap-3">
        <button
          onClick={() => handleSelect("in-favour")}
          disabled={disabled}
          className={`flex-1 py-3 px-4 rounded-lg font-bold transition-all flex items-center justify-center gap-2
            ${selected === "in-favour"
              ? "bg-green-500 text-white scale-105 shadow-lg shadow-green-500/30"
              : "bg-slate-700 text-slate-300 hover:bg-slate-600"
            } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
        >
          <span className="text-xl">👍</span>
          In Favour
        </button>

        <button
          onClick={() => handleSelect("not-in-favour")}
          disabled={disabled}
          className={`flex-1 py-3 px-4 rounded-lg font-bold transition-all flex items-center justify-center gap-2
            ${selected === "not-in-favour"
              ? "bg-red-500 text-white scale-105 shadow-lg shadow-red-500/30"
              : "bg-slate-700 text-slate-300 hover:bg-slate-600"
            } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
        >
          <span className="text-xl">👎</span>
          Not In Favour
        </button>
      </div>

      {selected && (
        <p className="text-xs text-slate-500 text-center">
          Locked in: You MUST argue{" "}
          <span className={selected === "in-favour" ? "text-green-400" : "text-red-400"}>
            {selected === "in-favour" ? "IN FAVOUR" : "NOT IN FAVOUR"}
          </span>
        </p>
      )}
    </div>
  );
}
```

### Stance Badge (shown during debate)

```tsx
// src/components/debate/StanceBadge.tsx

interface StanceBadgeProps {
  stance: "in-favour" | "not-in-favour";
}

export function StanceBadge({ stance }: StanceBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold uppercase tracking-wide
        ${stance === "in-favour"
          ? "bg-green-500/20 text-green-400 border border-green-500/30"
          : "bg-red-500/20 text-red-400 border border-red-500/30"
        }`}
    >
      {stance === "in-favour" ? "👍 IN FAVOUR" : "👎 NOT IN FAVOUR"}
    </span>
  );
}
```

---

## 🎣 Custom Hooks

### Game State Polling

```typescript
// src/hooks/useGameState.ts

import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function useGameState(roomId: string) {
  const { data, error, isLoading } = useSWR(
    roomId ? `/api/rooms/${roomId}/state` : null,
    fetcher,
    {
      refreshInterval: 2000,      // Poll every 2 seconds
      dedupingInterval: 1000,     // Dedupe requests within 1s
      revalidateOnFocus: true,    // Refresh when tab regains focus
    }
  );

  return { room: data, error, isLoading };
}
```

### Debate Stream Consumer

```typescript
// src/hooks/useDebateStream.ts

import { useState, useCallback } from "react";

export function useDebateStream() {
  const [text, setText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);

  const stream = useCallback(async (payload: object) => {
    setText("");
    setIsStreaming(true);

    const response = await fetch("/api/debate/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      setText((prev) => prev + chunk);
    }

    setIsStreaming(false);
  }, []);

  return { text, isStreaming, stream };
}
```

---

## 🎮 Game Flow & State Machine (UPDATED with Stance Phase)

```
[LANDING] ──create/join──► [LOBBY]
                              │
                              │ Players join, set avatar prompt + emoji
                              │
                              ▼
                    [STANCE PICKING] (room status: "stance-picking")
                              │
                              │ Each player clicks:
                              │   👍 In Favour  OR  👎 Not In Favour
                              │
                              │ Conflict resolution:
                              │   • Opposite picks → kept as-is
                              │   • Same pick → random flip for drama
                              │   • Not picked → block start
                              │
                              ▼ (host clicks "Start Debate")
                         [DEBATING]
                              │
                              │ Round 1: Avatar A speaks (SSE stream)
                              │ Round 1: Avatar B responds (SSE stream)
                              │ ... repeat for 5 rounds
                              │
                              ▼
                         [VOTING]
                              │
                              │ Players vote per round
                              │ AI Judge scores per round
                              │
                              ▼
                         [FINISHED]
                              │
                              │ Calculate hybrid winner
                              │ Show breakdown + reveal
                              │
                              ▼
                         [PLAY AGAIN?] ──► [LOBBY] (same room or new)
```

---

## 🏗️ Environment Variables

```bash
# .env.local

# Neon — Pooled connection for app runtime (has -pooler in hostname)
DATABASE_URL="postgresql://[user]:[password]@[endpoint]-pooler.[region].aws.neon.tech/[dbname]?sslmode=require&connect_timeout=15"

# Neon — Direct connection for Prisma CLI (migrations, db push)
DIRECT_URL="postgresql://[user]:[password]@[endpoint].[region].aws.neon.tech/[dbname]?sslmode=require"

# Gemini API Key
GOOGLE_GENERATIVE_AI_API_KEY="your_gemini_key_here"
```

---

## 📋 Setup Commands

```bash
# 1. Install dependencies
npm install

# 2. Generate Prisma Client
npx prisma generate

# 3. Push schema to Neon
npx prisma db push

# 4. (Optional) Seed data
npx prisma db seed

# 5. Run dev server
npm run dev

# 6. Open Prisma Studio (inspect DB)
npx prisma studio
```

---

## 💰 Cost Breakdown (Free Tier)

| Service | Free Allowance | Your Usage | Status |
|---------|---------------|------------|--------|
| **Vercel Hobby** | 10s function timeout, 100GB bandwidth | Debate < 3s, polling lightweight | ✅ Free |
| **Neon** | 100 CU-hours/month, 0.5GB storage | ~5 CU-hours for active games | ✅ Free |
| **Gemini Flash** | 1,500 RPM, 1M tokens/day | ~500 tokens/turn | ✅ Free |
| **Gemini Pro** | 50 RPM, 50K tokens/day | ~2K tokens/judge call | ✅ Free |
| **Prisma** | Open source, no platform fee | Local client generation | ✅ Free |

**Estimated cost per game:** ~$0.000 (within free credits)
**Games per day on free tier:** ~140+ full debates

---

## 🚫 Why No WebSockets

| Approach | Vercel Free Tier? | Cost | Used Here |
|----------|-------------------|------|-----------|
| WebSocket Server | ❌ 10s timeout kills connections | Needs paid plan | **No** |
| WebSocket (Neon DB driver) | ✅ Outbound only, hidden | Free | **Yes** (internal) |
| SSE (Server-Sent Events) | ✅ HTTP-based, works everywhere | Free | **Yes** (avatar text) |
| Polling (SWR) | ✅ Stateless, serverless-friendly | Free | **Yes** (game state) |

---

## 🎯 Build Order (MVP)

1. **Phase 1:** Schema + DB setup + Landing (create/join room)
2. **Phase 2:** Lobby (player list, avatar prompt input, emoji picker)
3. **Phase 3:** **Stance Selection** (👍/👎 buttons, conflict resolution logic)
4. **Phase 4:** Debate engine (SSE streaming, round management, turn logic, stance badges)
5. **Phase 5:** Voting system (player votes, AI judge call with stance context)
6. **Phase 6:** Results (winner reveal, score breakdown, shareable)
7. **Phase 7:** Polish (animations, sounds, mobile responsive, dark mode)

---

## 🎭 The "Forced Stance" Effect

This mechanic transforms the app from "AI debate simulator" into **"improv comedy battle"**:

- A "kind grandma" avatar forced to argue **NOT IN FAVOUR of puppies**
- A "tech bro" forced to argue **IN FAVOUR of flip phones**
- A "conspiracy theorist" forced to argue **IN FAVOUR of taxes**

Players write absurd personalities knowing they'll be shoehorned into random, often contradictory stances. The AI judge scores **stance loyalty** as a criteria — rewarding avatars that commit fully to their absurd position.

**Key design principle:** The debate winner isn't "who's right" — it's "who argued their assigned nonsense most entertainingly."

---

*Generated for Antigravity IDE — AI Avatar Debate Arena (with Stance Loyalty mechanic)*
