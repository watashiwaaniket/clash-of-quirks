// components/lobby/AvatarPrompt.tsx

"use client";

import { useState } from "react";
import { setAvatarPrompt } from "@/actions/game";

interface AvatarPromptProps {
  playerId: string;
  initialName: string;
  initialPrompt?: string | null;
  initialEmoji?: string;
  onSuccess: (updatedPlayer: any) => void;
}

const EMOJI_OPTIONS = [
  "🤖",
  "👽",
  "👾",
  "🦖",
  "🐙",
  "🧙",
  "🤡",
  "🧛",
  "🤠",
  "🦊",
  "🦁",
  "🦥",
  "🦄",
  "🍄",
  "🦈",
  "🦉",
];

const PRESETS = [
  "An overly enthusiastic tech bro who thinks everything can be solved with 'blockchain' and AI",
  "A sweet, polite grandma who will bake you cookies but uses extremely passive-aggressive insults",
  "A wild conspiracy theorist who firmly believes birds are state-sponsored spy drones",
  "An intense, competitive survivalist who speaks loudly, boldly, and prioritizes power and strategy above all else",
  "A sleepy Victorian child who is incredibly confused by modern technology",
  "A dramatic Shakespearean actor who treats every single statement as a matter of absolute life and death",
];

export default function AvatarPrompt({
  playerId,
  initialName,
  initialPrompt = "",
  initialEmoji = "🐙",
  onSuccess,
}: AvatarPromptProps) {
  const [prompt, setPrompt] = useState(initialPrompt || "");
  const [selectedEmoji, setSelectedEmoji] = useState(initialEmoji);
  const [isLocked, setIsLocked] = useState(!!initialPrompt);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handlePresetSelect = (preset: string) => {
    if (isLocked) return;
    setPrompt(preset);
  };

  const handleLock = async () => {
    if (isLocked) {
      // Toggle back to unlocked edit state
      setIsLocked(false);
      return;
    }

    if (!prompt.trim()) {
      setError("Please describe your avatar's personality!");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const updatedPlayer = await setAvatarPrompt(
        playerId,
        prompt,
        selectedEmoji,
      );
      setIsLocked(true);
      onSuccess(updatedPlayer);
    } catch (err: any) {
      setError(err.message || "Failed to customize avatar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 min-w-[280px] p-6 rounded-3xl liquid-glass text-left relative h-full">
      {/* Card Header */}
      <div className="flex items-center justify-between pb-4 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="relative group cursor-pointer">
            <span className="text-3xl filter drop-shadow-md">
              {selectedEmoji}
            </span>
            {!isLocked && (
              <div className="absolute top-8 left-0 mt-2 p-2 bg-slate-900/90 backdrop-blur-xl border border-white/10 rounded-2xl grid grid-cols-4 gap-1.5 z-20 w-[180px] shadow-2xl transition-all scale-0 origin-top-left group-hover:scale-100">
                {EMOJI_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setSelectedEmoji(emoji)}
                    className={`text-xl p-1 rounded-lg hover:bg-white/10 transition-colors ${
                      selectedEmoji === emoji ? "bg-white/15" : ""
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-col">
            <span className="text-sm text-slate-400">
              Avatar for
            </span>
            <span className="text-lg font-semibold text-white tracking-tight truncate max-w-[150px]">
              {initialName}
            </span>
          </div>
        </div>

        {/* Lock Checkmark button */}
        <button
          type="button"
          onClick={handleLock}
          disabled={loading}
          className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all ${
            isLocked
              ? "bg-green-500/20 border-green-500/40 text-green-400 hover:bg-green-500/30"
              : "border-white/10 text-slate-400 hover:border-white/20 hover:text-white"
          }`}
        >
          {loading ? (
            <span className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full"></span>
          ) : isLocked ? (
            <span>
              <svg
                width="32"
                height="32"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M26.6666 8L12 22.6667L5.33331 16"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          ) : (
            <span className="text-sm font-semibold">
              <svg
                width="32"
                height="32"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M26.6666 8L12 22.6667L5.33331 16"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          )}
        </button>
      </div>

      {/* Card Body */}
      <div className="flex-1 flex flex-col gap-4 mt-5">
        <div className="flex flex-col gap-1">
          <label className="text-sm text-slate-200">
            Describe Their Personality
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe how they speak, their quirks, their catchphrases... e.g. An overly enthusiastic tech bro who says 'blockchain' and 'synergy' repeatedly."
            disabled={isLocked || loading}
            rows={5}
            className="w-full text-sm p-4 border border-slate-200/20 rounded-2xl resize-none min-h-[120px] placeholder-slate-500 leading-relaxed"
          />
        </div>

        {error && (
          <span className="text-[11px] font-medium text-red-400">
            ⚠️ {error}
          </span>
        )}

        {isLocked && (
          <div className="mt-auto p-3.5 bg-green-500/5 border border-green-500/10 rounded-2xl">
            <p className="text-[11px] text-green-400/90 leading-normal flex items-start gap-1.5">
              <span>🔒</span>
              <span>
                Your character is locked! The AI debater will embody this exact
                personality during the clash.
              </span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
