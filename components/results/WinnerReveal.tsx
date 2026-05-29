// components/results/WinnerReveal.tsx

"use client";

import { useState } from "react";
import { resetRoom } from "@/actions/game";

interface Player {
  id: string;
  name: string;
  avatarPrompt: string | null;
  avatarEmoji: string;
  stance: string;
  isHost: boolean;
}

interface ScoreMetrics {
  logic: number;
  humor: number;
  persuasion: number;
  character: number;
  stanceLoyalty: number;
  total: number;
  reasoning: string;
}

interface AiJudgeRaw {
  avatar1Score: ScoreMetrics;
  avatar2Score: ScoreMetrics;
  verdictSummary: string;
}

interface WinnerRevealProps {
  roomId: string;
  players: Player[];
  winnerId: string | null;
  aiJudgeRaw: any; // Shape is AiJudgeRaw
  isHost: boolean;
  onResetSuccess: () => void;
}

export default function WinnerReveal({
  roomId,
  players,
  winnerId,
  aiJudgeRaw,
  isHost,
  onResetSuccess
}: WinnerRevealProps) {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"podium" | "judge-card" | "transcript">("podium");

  const [debater1, debater2] = players;
  const judgeData = aiJudgeRaw as AiJudgeRaw;

  // Determine winner player
  const winningPlayer = players.find((p) => p.id === winnerId);
  const isTie = !winnerId;

  const handlePlayAgain = async () => {
    if (!isHost || loading) return;
    setLoading(true);

    try {
      await resetRoom(roomId);
      onResetSuccess();
    } catch (err) {
      console.error("Failed to reset room:", err);
    } finally {
      setLoading(false);
    }
  };

  if (!debater1 || !debater2 || !judgeData) {
    return <div className="text-white text-center py-20 font-medium">Summoning winner podiums...</div>;
  }

  // Calculate vote totals for display
  const score1 = judgeData.avatar1Score;
  const score2 = judgeData.avatar2Score;

  const renderProgressBar = (val1: number, val2: number, label: string) => {
    const total = val1 + val2 || 1;
    const pct1 = Math.round((val1 / total) * 100);
    const pct2 = 100 - pct1;

    return (
      <div className="flex flex-col gap-1.5 w-full">
        <div className="flex justify-between text-[11px] font-bold text-slate-300 uppercase tracking-wide">
          <span>{label}</span>
          <div className="flex gap-4">
            <span className="text-green-400">{val1}/10</span>
            <span className="text-rose-400">{val2}/10</span>
          </div>
        </div>
        <div className="w-full h-3 bg-black/40 border border-white/5 rounded-full overflow-hidden flex">
          <div
            style={{ width: `${pct1}%` }}
            className="h-full bg-gradient-to-r from-green-500/80 to-emerald-500/80 transition-all duration-500"
          />
          <div
            style={{ width: `${pct2}%` }}
            className="h-full bg-gradient-to-l from-rose-500/80 to-pink-500/80 transition-all duration-500"
          />
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl p-6 md:p-8 rounded-3xl liquid-glass text-left">
      {/* Header Tabs */}
      <div className="flex justify-between items-center pb-4 border-b border-white/5 gap-3">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Podium & Tally</span>
          <h2 className="text-lg font-bold text-white leading-snug">The Final Clash Verdict</h2>
        </div>

        <div className="flex gap-1 bg-black/30 p-1 rounded-xl border border-white/5">
          <button
            type="button"
            onClick={() => setActiveTab("podium")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === "podium" ? "bg-white/10 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            🏆 Podium
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("judge-card")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === "judge-card" ? "bg-white/10 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            ⚖️ Scorecard
          </button>
        </div>
      </div>

      {/* Tab Contents */}
      {activeTab === "podium" && (
        <div className="flex flex-col items-center py-6 text-center">
          {/* Winner Circle */}
          <div className="relative mb-6 flex flex-col items-center">
            <span className="text-7xl filter drop-shadow-xl pulse-glow animate-bounce duration-1000 block">
              {isTie ? "🤝" : winningPlayer?.avatarEmoji}
            </span>
            {!isTie && (
              <span className="absolute -top-6 text-4xl filter drop-shadow-md select-none">👑</span>
            )}
          </div>

          <h3 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-green-300 to-indigo-300 tracking-tight leading-none mb-2">
            {isTie ? "It's a Comedic Tie!" : `${winningPlayer?.name} Wins!`}
          </h3>

          <p className="text-sm text-slate-400 max-w-md leading-relaxed mt-2">
            {isTie
              ? "Both avatars defended their forced stances with such unyielding comedy that the crowds and judges are locked in a complete tie standoff!"
              : `The judges have spoken! ${winningPlayer?.name}'s avatar reigned supreme, successfully defending their assigned side against all odds.`}
          </p>

          {/* AI Verdict summary */}
          <div className="w-full max-w-xl p-5 mt-6 rounded-2xl bg-teal-950/20 border border-teal-500/10 text-left">
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 block mb-1">
              AI Judge Verdict Explanation
            </span>
            <p className="text-sm text-slate-300 leading-relaxed italic">
              "{judgeData.verdictSummary}"
            </p>
          </div>
        </div>
      )}

      {activeTab === "judge-card" && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-white/5">
            {/* Debater 1 Profile Header */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-900/30 border border-slate-500/5">
              <span className="text-3xl">{debater1.avatarEmoji}</span>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-white">{debater1.name}</span>
                <span className="text-[9px] text-green-400 font-bold uppercase">👍 Pro</span>
              </div>
              <span className="text-xl font-extrabold text-green-400 ml-auto">{score1.total}</span>
            </div>

            {/* Debater 2 Profile Header */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-teal-950/10 border border-teal-500/5">
              <span className="text-3xl">{debater2.avatarEmoji}</span>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-white">{debater2.name}</span>
                <span className="text-[9px] text-rose-400 font-bold uppercase">👎 Anti</span>
              </div>
              <span className="text-xl font-extrabold text-rose-400 ml-auto">{score2.total}</span>
            </div>
          </div>

          {/* Metric Comparison Charts */}
          <div className="flex flex-col gap-4">
            {renderProgressBar(score1.logic, score2.logic, "Logic & Consistency")}
            {renderProgressBar(score1.humor, score2.humor, "Humor & Entertainment")}
            {renderProgressBar(score1.persuasion, score2.persuasion, "Persuasive Leverage")}
            {renderProgressBar(score1.character, score2.character, "Character Consistency")}
            {renderProgressBar(score1.stanceLoyalty, score2.stanceLoyalty, "Stance Loyalty")}
          </div>

          {/* Critiques side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div className="p-4 bg-slate-900/30 border border-slate-500/10 rounded-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-green-400 block mb-1">
                Judge Critique for {debater1.name}
              </span>
              <p className="text-xs text-slate-400 leading-relaxed italic">
                "{score1.reasoning}"
              </p>
            </div>

            <div className="p-4 bg-teal-950/10 border border-teal-500/10 rounded-2xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400 block mb-1">
                Judge Critique for {debater2.name}
              </span>
              <p className="text-xs text-slate-400 leading-relaxed italic">
                "{score2.reasoning}"
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Play Again Footer Action */}
      <div className="mt-4 pt-6 border-t border-white/5 flex flex-col items-center">
        {isHost ? (
          <button
            type="button"
            onClick={handlePlayAgain}
            disabled={loading}
            className="w-full max-w-sm py-4 text-sm glass-button-primary"
          >
            {loading ? "Re-initializing Arena..." : "🔄 Reset Arena & Play Again"}
          </button>
        ) : (
          <p className="text-xs text-slate-500">
            Waiting for the Host to trigger the rematch and reset the room...
          </p>
        )}
      </div>
    </div>
  );
}
