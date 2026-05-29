// components/landing/CreateRoom.tsx

"use client";

import { useState } from "react";
import { createRoom } from "@/actions/game";

interface CreateRoomProps {
  onSuccess: (room: any, player: any) => void;
}

const FUNNY_TOPICS = [
  "Cats are plotting to overthrow the human race",
  "Pineapple on pizza is a culinary masterpiece",
  "Breathing oxygen is highly overrated",
  "Socks with sandals is the peak of human fashion",
  "Web developers should be forced to code entirely on iPads",
  "The moon is actually made of premium Swiss cheese",
  "Washing dishes by hand builds supreme moral character",
  "Avocados are inherently evil fruits",
  "Flip phones are vastly superior to smartphones",
  "Hot dogs are technically sandwiches"
];

export default function CreateRoom({ onSuccess }: CreateRoomProps) {
  const [hostName, setHostName] = useState("");
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRandomTopic = () => {
    const randomIdx = Math.floor(Math.random() * FUNNY_TOPICS.length);
    setTopic(FUNNY_TOPICS[randomIdx]);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hostName.trim()) {
      setError("Please enter your name");
      return;
    }
    if (!topic.trim()) {
      setError("Please enter a debate topic");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const room = await createRoom(topic, hostName);
      const hostPlayer = room.players.find((p) => p.isHost);
      onSuccess(room, hostPlayer);
    } catch (err: any) {
      setError(err.message || "Failed to create room");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleCreate} className="flex flex-col gap-6 w-full max-w-md p-8 rounded-3xl liquid-glass text-left">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold text-white tracking-tight">Host a New Clash</h2>
        <p className="text-sm text-slate-400">Create a room, set the topic, and invite your friends!</p>
      </div>

      {error && (
        <div className="px-4 py-3 text-xs font-medium text-red-300 bg-red-950/40 border border-red-500/20 rounded-xl">
          ⚠️ {error}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="hostName" className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Your Nickname
        </label>
        <input
          id="hostName"
          type="text"
          value={hostName}
          onChange={(e) => setHostName(e.target.value)}
          placeholder="e.g. Hostmaster General"
          className="w-full px-5 py-3 text-sm glass-input placeholder-slate-500"
          maxLength={15}
          disabled={loading}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="topic" className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Debate Topic
        </label>
        <div className="flex gap-2">
          <input
            id="topic"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Cats are better than dogs"
            className="flex-1 px-5 py-3 text-sm glass-input placeholder-slate-500"
            maxLength={100}
            disabled={loading}
          />
          <button
            type="button"
            onClick={handleRandomTopic}
            className="px-4 py-2 text-xs glass-pill flex items-center justify-center gap-1 shrink-0"
            disabled={loading}
          >
            <span>🪄</span> Random
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-4 text-sm glass-button-primary mt-2"
      >
        {loading ? "Creating Room..." : "Create Room"}
      </button>
    </form>
  );
}
