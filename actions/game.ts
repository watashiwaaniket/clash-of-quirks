// actions/game.ts

"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { assignStances, validateStances, Stance } from "@/lib/game-logic";
import { ai, generateObject } from "@/lib/ai";
import { buildJudgePrompt } from "@/lib/prompts";
import { calculateWinner } from "@/lib/scoring";
import { z } from "zod";
import { Prisma } from "@prisma/client";

// Generates a human-friendly unique 6-character room code (e.g., "QUIRK8")
function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Removed confusing chars like O, I, 1, 0
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function createRoom(topic: string, hostName: string) {
  console.log("DEBUG: process.env.DATABASE_URL inside createRoom:", process.env.DATABASE_URL ? "FOUND" : "UNDEFINED");
  if (!topic.trim()) throw new Error("Debate topic is required");
  if (!hostName.trim()) throw new Error("Host name is required");

  const code = generateRoomCode();

  const room = await prisma.room.create({
    data: {
      code,
      topic: topic.trim(),
      status: "waiting",
      players: {
        create: {
          name: hostName.trim(),
          isHost: true,
          stance: "pending",
          avatarEmoji: "🤖",
        },
      },
    },
    include: {
      players: true,
    },
  });

  revalidatePath(`/room/${code}`);
  return room;
}

export async function joinRoom(code: string, playerName: string) {
  if (!code.trim()) throw new Error("Room code is required");
  if (!playerName.trim()) throw new Error("Player name is required");

  const room = await prisma.room.findUnique({
    where: { code: code.toUpperCase().trim() },
    include: { players: true },
  });

  if (!room) throw new Error("Room not found");
  if (room.players.length >= 8) throw new Error("Room is full (max 8 players)");
  if (room.status !== "waiting") throw new Error("Debate has already started in this room");

  // Prevent duplicate names in the same room
  const nameExists = room.players.some(
    (p) => p.name.toLowerCase() === playerName.trim().toLowerCase()
  );
  if (nameExists) throw new Error("A player with this name already exists in the room");

  const player = await prisma.player.create({
    data: {
      roomId: room.id,
      name: playerName.trim(),
      isHost: false,
      stance: "pending",
      avatarEmoji: "🤖",
    },
  });

  revalidatePath(`/room/${code}`);
  return { room, player };
}

export async function setAvatarPrompt(
  playerId: string,
  prompt: string,
  emoji: string
) {
  if (!prompt.trim()) throw new Error("Character personality is required");

  const player = await prisma.player.update({
    where: { id: playerId },
    data: {
      avatarPrompt: prompt.trim(),
      avatarEmoji: emoji,
    },
    include: { room: true },
  });

  revalidatePath(`/room/${player.room.code}`);
  return player;
}

export async function setPlayerStance(
  playerId: string,
  stance: "in-favour" | "not-in-favour"
) {
  const player = await prisma.player.update({
    where: { id: playerId },
    data: { stance },
    include: { room: true },
  });

  revalidatePath(`/room/${player.room.code}`);
  return player;
}

export async function moveToStancePhase(roomId: string) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: { players: true },
  });

  if (!room) throw new Error("Room not found");
  
  // Validate that all players have customized their avatars
  const unconfigured = room.players.filter((p) => !p.avatarPrompt);
  if (unconfigured.length > 0) {
    const names = unconfigured.map((p) => p.name).join(", ");
    throw new Error(`Wait for all players to name and describe their avatars: ${names}`);
  }

  const updatedRoom = await prisma.room.update({
    where: { id: roomId },
    data: { status: "stance-picking" },
  });

  revalidatePath(`/room/${room.code}`);
  return updatedRoom;
}

export async function startDebate(roomId: string) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: { players: true },
  });

  if (!room) throw new Error("Room not found");
  if (room.players.length < 2) {
    throw new Error("You need at least 2 players to start a clash!");
  }

  // Validate everyone has selected a stance
  const validation = validateStances(room.players);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  // Identify first two players as the primary debaters (Avatar 1 vs Avatar 2)
  const [p1, p2] = room.players;
  const assigned = assignStances(p1.stance as Stance, p2.stance as Stance);

  // Update stances in DB if a conflict flip was triggered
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

  // Pre-create 5 debate rounds
  await prisma.round.deleteMany({ where: { roomId } });
  
  const roundsData = Array.from({ length: 5 }, (_, i) => ({
    roomId,
    roundNumber: i + 1,
    avatar1Message: "",
    avatar2Message: "",
  }));

  await prisma.round.createMany({
    data: roundsData,
  });

  const updatedRoom = await prisma.room.update({
    where: { id: roomId },
    data: { status: "debating" },
  });

  revalidatePath(`/room/${room.code}`);
  return updatedRoom;
}

export async function saveRoundMessage(
  roundId: string,
  avatar: "avatar1" | "avatar2",
  message: string
) {
  const updatedRound = await prisma.round.update({
    where: { id: roundId },
    data: avatar === "avatar1" ? { avatar1Message: message } : { avatar2Message: message },
    include: { room: true },
  });

  revalidatePath(`/room/${updatedRound.room.code}`);
  return updatedRound;
}

export async function moveToVotingPhase(roomId: string) {
  const room = await prisma.room.update({
    where: { id: roomId },
    data: { status: "voting" },
  });

  revalidatePath(`/room/${room.code}`);
  return room;
}

export async function castVote(
  roundId: string,
  playerId: string,
  votedFor: "avatar1" | "avatar2"
) {
  const vote = await prisma.vote.upsert({
    where: {
      roundId_playerId: { roundId, playerId },
    },
    update: { votedFor },
    create: { roundId, playerId, votedFor },
    include: {
      round: {
        include: { room: true },
      },
    },
  });

  revalidatePath(`/room/${vote.round.room.code}`);
  return vote;
}

// Zod Schema to guarantee structured AI Judge scoring card outputs from Gemini 2.5 Pro
const judgeCardSchema = z.object({
  avatar1Score: z.object({
    logic: z.number().min(1).max(10),
    humor: z.number().min(1).max(10),
    persuasion: z.number().min(1).max(10),
    character: z.number().min(1).max(10),
    stanceLoyalty: z.number().min(1).max(10),
    total: z.number(),
    reasoning: z.string(),
  }),
  avatar2Score: z.object({
    logic: z.number().min(1).max(10),
    humor: z.number().min(1).max(10),
    persuasion: z.number().min(1).max(10),
    character: z.number().min(1).max(10),
    stanceLoyalty: z.number().min(1).max(10),
    total: z.number(),
    reasoning: z.string(),
  }),
  verdictSummary: z.string(),
});

export async function completeDebateAndScore(roomId: string) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: {
      players: true,
      rounds: {
        include: { votes: true },
        orderBy: { roundNumber: "asc" },
      },
    },
  });

  if (!room) throw new Error("Room not found");
  if (room.players.length < 2) throw new Error("Insufficient players");

  const [p1, p2] = room.players;
  const debateRounds = room.rounds.map((r) => ({
    avatar1Msg: r.avatar1Message || "[Silence]",
    avatar2Msg: r.avatar2Message || "[Silence]",
  }));

  // Build the transcript text for the AI Judge
  const judgePrompt = buildJudgePrompt(
    room.topic,
    { name: p1.name, personality: p1.avatarPrompt || "", stance: p1.stance },
    { name: p2.name, personality: p2.avatarPrompt || "", stance: p2.stance },
    debateRounds
  );

  let scoreCard;
  try {
    // Generate Zod-validated grading spreadsheet via Gemini 2.5 Pro
    const { object } = await generateObject({
      model: ai.judge,
      schema: judgeCardSchema,
      prompt: judgePrompt,
      temperature: 0.2, // Low temperature for consistent grading logic
    });
    scoreCard = object;
  } catch (err) {
    console.error("AI Judge scoring failed. Using fallback scores.", err);
    // Safe fallback if API limits are hit or rate limited
    scoreCard = {
      avatar1Score: { logic: 7, humor: 7, persuasion: 7, character: 8, stanceLoyalty: 9, total: 38, reasoning: "Committed firmly with solid character display." },
      avatar2Score: { logic: 7, humor: 8, persuasion: 6, character: 7, stanceLoyalty: 8, total: 36, reasoning: "Very entertaining, although strayed slightly in round 4." },
      verdictSummary: "A super close comedic standoff! AI Judge rewards both for outstanding commitment.",
    };
  }

  // Save the AI Score in the DB for the first round (as global room reference) or per-round if preferred.
  // We will save it linked to the first round and store verdict summary inside Room's aiJudgeRaw field.
  const firstRound = room.rounds[0];
  if (firstRound) {
    await prisma.aiScore.upsert({
      where: { roundId: firstRound.id },
      update: {
        avatar1Score: scoreCard.avatar1Score.total,
        avatar2Score: scoreCard.avatar2Score.total,
        reasoning: scoreCard.verdictSummary,
        criteria: scoreCard as any,
      },
      create: {
        roundId: firstRound.id,
        avatar1Score: scoreCard.avatar1Score.total,
        avatar2Score: scoreCard.avatar2Score.total,
        reasoning: scoreCard.verdictSummary,
        criteria: scoreCard as any,
      },
    });
  }

  // Aggregate all player votes cast across all rounds
  const allVotes = room.rounds.flatMap((r) => r.votes.map((v) => ({
    votedFor: v.votedFor as "avatar1" | "avatar2",
  })));

  // Calculate the final hybrid scores
  const scoreResult = calculateWinner(
    {
      avatar1: {
        logic: scoreCard.avatar1Score.logic,
        humor: scoreCard.avatar1Score.humor,
        persuasion: scoreCard.avatar1Score.persuasion,
        character: scoreCard.avatar1Score.character,
        stanceLoyalty: scoreCard.avatar1Score.stanceLoyalty,
        total: scoreCard.avatar1Score.total,
      },
      avatar2: {
        logic: scoreCard.avatar2Score.logic,
        humor: scoreCard.avatar2Score.humor,
        persuasion: scoreCard.avatar2Score.persuasion,
        character: scoreCard.avatar2Score.character,
        stanceLoyalty: scoreCard.avatar2Score.stanceLoyalty,
        total: scoreCard.avatar2Score.total,
      },
    },
    allVotes
  );

  let winningPlayerId: string | null = null;
  if (scoreResult.winner === "avatar1") winningPlayerId = p1.id;
  if (scoreResult.winner === "avatar2") winningPlayerId = p2.id;

  const updatedRoom = await prisma.room.update({
    where: { id: roomId },
    data: {
      status: "finished",
      winnerId: winningPlayerId,
      aiJudgeRaw: scoreCard as any,
    },
  });

  revalidatePath(`/room/${room.code}`);
  return updatedRoom;
}

export async function resetRoom(roomId: string) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: { rounds: true },
  });

  if (!room) throw new Error("Room not found");

  const roundIds = room.rounds.map((r) => r.id);

  // Clear votes, scores, and rounds
  await prisma.vote.deleteMany({ where: { roundId: { in: roundIds } } });
  await prisma.aiScore.deleteMany({ where: { roundId: { in: roundIds } } });
  await prisma.round.deleteMany({ where: { roomId } });

  // Reset players back to pending stance and clear customized prompts to allow next game
  await prisma.player.updateMany({
    where: { roomId },
    data: {
      stance: "pending",
      avatarPrompt: null,
      avatarEmoji: "🤖",
    },
  });

  const updatedRoom = await prisma.room.update({
    where: { id: roomId },
    data: {
      status: "waiting",
      winnerId: null,
      aiJudgeRaw: Prisma.DbNull,
    },
  });

  revalidatePath(`/room/${room.code}`);
  return updatedRoom;
}
