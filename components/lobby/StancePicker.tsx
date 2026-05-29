// components/lobby/StancePicker.tsx

"use client";

import { useState } from "react";
import { setPlayerStance } from "@/actions/game";

interface StancePickerProps {
  playerId: string;
  initialStance?: string;
  onSuccess: (updatedPlayer: any) => void;
}

export default function StancePicker({
  playerId,
  initialStance = "pending",
  onSuccess
}: StancePickerProps) {
  const [selectedStance, setSelectedStance] = useState<string>(initialStance);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSelectStance = async (stance: "in-favour" | "not-in-favour") => {
    if (loading) return;
    setLoading(true);
    setError("");

    try {
      const updatedPlayer = await setPlayerStance(playerId, stance);
      setSelectedStance(stance);
      onSuccess(updatedPlayer);
    } catch (err: any) {
      setError(err.message || "Failed to save stance choice");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-6 rounded-3xl liquid-glass text-left w-full max-w-md">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-bold text-white tracking-tight">Assign Your Side</h3>
        <p className="text-xs text-slate-400 leading-normal">
          Pick your preferred side. Note: if both players pick the same stance, a coin flip will force one of you onto the opposite stance to keep the clash alive!
        </p>
      </div>

      {error && <span className="text-xs font-semibold text-red-400">⚠️ {error}</span>}

      <div className="flex gap-4">
        {/* 👍 In Favour button */}
        <button
          type="button"
          onClick={() => handleSelectStance("in-favour")}
          disabled={loading}
          className={`flex-1 py-4 px-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 relative overflow-hidden ${
            selectedStance === "in-favour"
              ? "bg-green-500/20 text-green-400 border border-green-500/50 scale-[1.02] shadow-lg shadow-green-500/10"
              : "bg-slate-900/30 border border-white/5 text-slate-300 hover:bg-slate-900/50 hover:border-white/10"
          } ${loading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
        >
          <span className="text-xl">👍</span>
          <span className="text-sm">In Favour</span>
        </button>

        {/* 👎 Not In Favour button */}
        <button
          type="button"
          onClick={() => handleSelectStance("not-in-favour")}
          disabled={loading}
          className={`flex-1 py-4 px-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 relative overflow-hidden ${
            selectedStance === "not-in-favour"
              ? "bg-rose-500/20 text-rose-400 border border-rose-500/50 scale-[1.02] shadow-lg shadow-rose-500/10"
              : "bg-slate-900/30 border border-white/5 text-slate-300 hover:bg-slate-900/50 hover:border-white/10"
          } ${loading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
        >
          <span className="text-xl">👎</span>
          <span className="text-sm">Not In Favour</span>
        </button>
      </div>

      {selectedStance !== "pending" && (
        <div className="text-center mt-1">
          <p className="text-[11px] text-slate-400">
            Locked preference:{" "}
            <span
              className={`font-bold ${
                selectedStance === "in-favour" ? "text-green-400" : "text-rose-400"
              }`}
            >
              {selectedStance === "in-favour" ? "👍 IN FAVOUR" : "👎 NOT IN FAVOUR"}
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
