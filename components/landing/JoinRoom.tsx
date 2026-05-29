// components/landing/JoinRoom.tsx

"use client";

import { useState } from "react";
import { joinRoom } from "@/actions/game";

interface JoinRoomProps {
  onSuccess: (room: any, player: any) => void;
}

export default function JoinRoom({ onSuccess }: JoinRoomProps) {
  const [playerName, setPlayerName] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError("Please enter the room code");
      return;
    }
    if (!playerName.trim()) {
      setError("Please enter your nickname");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await joinRoom(code, playerName);
      onSuccess(result.room, result.player);
    } catch (err: any) {
      setError(err.message || "Failed to join room");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleJoin} className="flex flex-col gap-6 w-full max-w-md p-8 rounded-3xl liquid-glass text-left">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold text-white tracking-tight">Join an Existing Clash</h2>
        <p className="text-sm text-slate-400">Enter a code below to enter your friend's debate stage!</p>
      </div>

      {error && (
        <div className="px-4 py-3 text-xs font-medium text-red-300 bg-red-950/40 border border-red-500/20 rounded-xl">
          ⚠️ {error}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="code" className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Room Code
        </label>
        <input
          id="code"
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="e.g. QUIRK8"
          className="w-full px-5 py-3 text-sm glass-input placeholder-slate-500 tracking-wider text-center font-bold"
          maxLength={6}
          disabled={loading}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="playerName" className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Your Nickname
        </label>
        <input
          id="playerName"
          type="text"
          value={playerName}
          onChange={(e) => setPlayerName(e.target.value)}
          placeholder="e.g. WittyDebater"
          className="w-full px-5 py-3 text-sm glass-input placeholder-slate-500"
          maxLength={15}
          disabled={loading}
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-4 text-sm glass-button-primary mt-2"
      >
        {loading ? "Entering Arena..." : "Join Arena"}
      </button>
    </form>
  );
}
