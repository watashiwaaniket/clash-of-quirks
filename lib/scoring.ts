// lib/scoring.ts

export interface ScoreMetrics {
  logic: number;
  humor: number;
  persuasion: number;
  character: number;
  stanceLoyalty: number;
  total: number;
}

export interface AiScores {
  avatar1: ScoreMetrics;
  avatar2: ScoreMetrics;
}

export interface PlayerVote {
  votedFor: "avatar1" | "avatar2";
}

export interface WinnerResult {
  winner: "avatar1" | "avatar2" | "tie";
  avatar1Final: number;
  avatar2Final: number;
  breakdown: {
    aiWeight: number;
    playerWeight: number;
    avatar1Ai: number;
    avatar2Ai: number;
    avatar1Votes: number;
    avatar2Votes: number;
  };
}

export function calculateWinner(
  aiScores: AiScores,
  playerVotes: PlayerVote[]
): WinnerResult {
  const AI_WEIGHT = 0.4;
  const PLAYER_WEIGHT = 0.6;

  // Max score for AI per debater is 50 (5 criteria × 10 points max each)
  const avatar1TotalAi = aiScores.avatar1.total || (
    aiScores.avatar1.logic +
    aiScores.avatar1.humor +
    aiScores.avatar1.persuasion +
    aiScores.avatar1.character +
    aiScores.avatar1.stanceLoyalty
  );
  const avatar2TotalAi = aiScores.avatar2.total || (
    aiScores.avatar2.logic +
    aiScores.avatar2.humor +
    aiScores.avatar2.persuasion +
    aiScores.avatar2.character +
    aiScores.avatar2.stanceLoyalty
  );

  const ai1Normalized = avatar1TotalAi / 50;
  const ai2Normalized = avatar2TotalAi / 50;

  // Calculate vote distributions
  const totalVotes = playerVotes.length;
  let p1Normalized = 0.5;
  let p2Normalized = 0.5;
  let p1Votes = 0;
  let p2Votes = 0;

  if (totalVotes > 0) {
    p1Votes = playerVotes.filter((v) => v.votedFor === "avatar1").length;
    p2Votes = playerVotes.filter((v) => v.votedFor === "avatar2").length;
    p1Normalized = p1Votes / totalVotes;
    p2Normalized = p2Votes / totalVotes;
  }

  // Combined score calculation
  const avatar1Final = ai1Normalized * AI_WEIGHT + p1Normalized * PLAYER_WEIGHT;
  const avatar2Final = ai2Normalized * AI_WEIGHT + p2Normalized * PLAYER_WEIGHT;

  let winner: "avatar1" | "avatar2" | "tie";
  // Consider within 1.5% score difference to be a tying comedy standoff
  if (Math.abs(avatar1Final - avatar2Final) < 0.015) {
    winner = "tie";
  } else {
    winner = avatar1Final > avatar2Final ? "avatar1" : "avatar2";
  }

  return {
    winner,
    avatar1Final: Math.round(avatar1Final * 100),
    avatar2Final: Math.round(avatar2Final * 100),
    breakdown: {
      aiWeight: AI_WEIGHT,
      playerWeight: PLAYER_WEIGHT,
      avatar1Ai: Math.round(ai1Normalized * 100),
      avatar2Ai: Math.round(ai2Normalized * 100),
      avatar1Votes: Math.round(p1Normalized * 100),
      avatar2Votes: Math.round(p2Normalized * 100),
    },
  };
}
