// components/voting/VotingPanel.tsx

"use client";

import { useState } from "react";
import { castVote, completeDebateAndScore } from "@/actions/game";

interface Player {
  id: string;
  name: string;
  avatarPrompt: string | null;
  avatarEmoji: string;
  stance: string;
  isHost: boolean;
}

interface Round {
  id: string;
  roundNumber: number;
  avatar1Message: string | null;
  avatar2Message: string | null;
  votes: Array<{
    id: string;
    playerId: string;
    votedFor: string;
  }>;
}

interface VotingPanelProps {
  roomId: string;
  players: Player[];
  rounds: Round[];
  activePlayerId: string;
  isHost: boolean;
}

export default function VotingPanel({
  roomId,
  players,
  rounds,
  activePlayerId,
  isHost
}: VotingPanelProps) {
  const [selectedRoundIdx, setSelectedRoundIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [scoringState, setScoringState] = useState<"idle" | "scoring" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const [debater1, debater2] = players;
  const currentRound = rounds[selectedRoundIdx];

  // Check if active player has already voted for this round
  const hasVotedForCurrentRound = currentRound?.votes.some(
    (v) => v.playerId === activePlayerId
  );
  const playerVoteForCurrentRound = currentRound?.votes.find(
    (v) => v.playerId === activePlayerId
  )?.votedFor;

  const handleVote = async (votedFor: "avatar1" | "avatar2") => {
    if (!currentRound || loading) return;
    setLoading(true);

    try {
      await castVote(currentRound.id, activePlayerId, votedFor);
    } catch (err: any) {
      console.error("Failed to cast vote:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleFinalize = async () => {
    if (!isHost || scoringState === "scoring") return;
    setScoringState("scoring");
    setErrorMessage("");

    try {
      await completeDebateAndScore(roomId);
    } catch (err: any) {
      console.error("AI Judging failed:", err);
      setScoringState("error");
      setErrorMessage(err.message || "Summoning AI Judge failed. Please try again.");
    }
  };

  if (!currentRound || !debater1 || !debater2) {
    return <div className="text-white text-center py-20 font-medium">Entering ballot booths...</div>;
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl p-6 md:p-8 rounded-3xl liquid-glass text-left relative">
      
      {/* AI Judge Scoring Screen (Full-Screen Overlay during AI invocation) */}
      {scoringState === "scoring" && (
        <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-2xl rounded-3xl z-50 flex flex-col items-center justify-center p-8 text-center animate-fade-in">
          <div className="relative mb-6">
            <span className="text-6xl filter drop-shadow-lg pulse-glow block">⚖️</span>
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-teal-400 rounded-full animate-ping"></div>
          </div>
          <h3 className="text-xl font-bold text-white tracking-tight mb-2">
            Summoning Chief AI Judge Gemini 2.5 Pro
          </h3>
          <p className="text-sm text-slate-400 max-w-md leading-relaxed">
            Please stand by! The AI Judge is reading through all 5 debate rounds, grading each avatar on Logic, Humor, Persuasion, Character consistency, and Stance Loyalty.
          </p>
          <div className="mt-8 flex gap-1.5 justify-center items-center">
            <span className="w-2.5 h-2.5 bg-teal-400 rounded-full typing-dot"></span>
            <span className="w-2.5 h-2.5 bg-teal-400 rounded-full typing-dot"></span>
            <span className="w-2.5 h-2.5 bg-teal-400 rounded-full typing-dot"></span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-white/5 gap-4">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Debate Ballot Box</span>
          <h2 className="text-lg font-bold text-white leading-snug">Vote on the Clash Rounds</h2>
        </div>

        {/* Round Switcher Tabs */}
        <div className="flex gap-1 bg-black/30 p-1 rounded-xl border border-white/5 overflow-x-auto shrink-0">
          {rounds.map((round, idx) => {
            const hasVotedThis = round.votes.some((v) => v.playerId === activePlayerId);
            return (
              <button
                key={round.id}
                type="button"
                onClick={() => setSelectedRoundIdx(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  selectedRoundIdx === idx
                    ? "bg-white/10 text-white shadow-md"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                R{round.roundNumber} {hasVotedThis && <span className="text-green-400 text-[10px]">✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Round Transcript Review */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4">
        {/* Avatar 1 Turn */}
        <div className="flex flex-col gap-2 p-5 rounded-2xl bg-slate-900/30 border border-slate-500/10">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{debater1.avatarEmoji}</span>
            <span className="text-xs font-bold text-white truncate">{debater1.name}</span>
            <span className="text-[9px] font-bold text-green-400 uppercase tracking-wider ml-auto">
              👍 Pro
            </span>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed italic bg-black/10 p-3.5 rounded-xl border border-white/5 mt-2 min-h-[80px]">
            "{currentRound.avatar1Message || "No comment."}"
          </p>
        </div>

        {/* Avatar 2 Turn */}
        <div className="flex flex-col gap-2 p-5 rounded-2xl bg-teal-950/20 border border-teal-500/10">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{debater2.avatarEmoji}</span>
            <span className="text-xs font-bold text-white truncate">{debater2.name}</span>
            <span className="text-[9px] font-bold text-rose-400 uppercase tracking-wider ml-auto">
              👎 Anti
            </span>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed italic bg-black/10 p-3.5 rounded-xl border border-white/5 mt-2 min-h-[80px]">
            "{currentRound.avatar2Message || "No comment."}"
          </p>
        </div>
      </div>

      {/* Voting Actions */}
      <div className="flex flex-col items-center gap-4 pt-4 border-t border-white/5">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
          Who won Round {currentRound.roundNumber}?
        </h3>

        <div className="flex gap-4 w-full max-w-md">
          {/* Vote Debater 1 */}
          <button
            type="button"
            onClick={() => handleVote("avatar1")}
            disabled={loading}
            className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              playerVoteForCurrentRound === "avatar1"
                ? "bg-green-500/20 text-green-400 border border-green-500/50 scale-105"
                : "bg-slate-900/40 border border-white/5 text-slate-300 hover:bg-slate-900/60"
            }`}
          >
            <span>{debater1.avatarEmoji}</span>
            <span>Vote {debater1.name}</span>
          </button>

          {/* Vote Debater 2 */}
          <button
            type="button"
            onClick={() => handleVote("avatar2")}
            disabled={loading}
            className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              playerVoteForCurrentRound === "avatar2"
                ? "bg-rose-500/20 text-rose-400 border border-rose-500/50 scale-105"
                : "bg-slate-900/40 border border-white/5 text-slate-300 hover:bg-slate-900/60"
            }`}
          >
            <span>{debater2.avatarEmoji}</span>
            <span>Vote {debater2.name}</span>
          </button>
        </div>
      </div>

      {/* Host Control panel */}
      {isHost && (
        <div className="mt-6 pt-6 border-t border-white/5 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total ballots cast in room:</span>
            <span className="font-bold text-white">
              {rounds.reduce((acc, r) => acc + r.votes.length, 0)} votes
            </span>
          </div>
          {errorMessage && (
            <span className="text-xs font-semibold text-rose-400">⚠️ {errorMessage}</span>
          )}
          <button
            type="button"
            onClick={handleFinalize}
            className="w-full py-4 text-sm glass-button-primary mt-1"
          >
            ⚖️ Finalize Game & Calculate Winner
          </button>
        </div>
      )}

      {/* Guest Status Footer */}
      {!isHost && (
        <div className="mt-4 pt-4 border-t border-white/5 text-center text-xs text-slate-500">
          <span>Waiting for Host to finalize the game and tally the AI Judge results...</span>
        </div>
      )}
    </div>
  );
}
