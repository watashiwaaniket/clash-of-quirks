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
  "Hot dogs are technically sandwiches",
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
    <form
      onSubmit={handleCreate}
      className="flex flex-col gap-6 w-full max-w-md p-8 rounded-3xl liquid-glass backdrop-blur-md text-left"
    >
      <div className="flex flex-col">
        <h2 className="text-lg font-semibold text-white tracking-tight">
          Host a New Clash
        </h2>
        <p className="text-md text-slate-400">
          Create a room, set the topic, and invite your friends!
        </p>
      </div>

      {error && (
        <div className="px-4 py-3 text-xs font-medium text-red-300 bg-red-950/40 border border-red-500/20 rounded-xl">
          ⚠️ {error}
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor="hostName" className="text-sm text-slate-200">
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

      <div className="flex flex-col gap-1">
        <label htmlFor="topic" className="text-sm text-slate-200">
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
            <span>
              <svg
                width="20"
                height="20"
                viewBox="0 0 29 29"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15.1144 17L11.1144 13M17.7948 3V1M23.0473 5.08088L24.4615 3.66667M23.0473 15.6667L24.4615 17.0809M12.4615 5.08088L11.0473 3.66667M25.1282 10.3333H27.1282M5.95621 26.1582L18.2726 13.8418C18.8006 13.3138 19.0646 13.0498 19.1635 12.7454C19.2505 12.4776 19.2505 12.1891 19.1635 11.9213C19.0646 11.6169 18.8006 11.3529 18.2726 10.8248L17.2895 9.84183C16.7615 9.3138 16.4975 9.04979 16.1931 8.95088C15.9253 8.86387 15.6368 8.86387 15.369 8.95088C15.0646 9.04979 14.8006 9.3138 14.2726 9.84183L1.95621 22.1582C1.42819 22.6862 1.16418 22.9502 1.06526 23.2546C0.978247 23.5224 0.978247 23.8109 1.06526 24.0787C1.16418 24.3831 1.42819 24.6471 1.95621 25.1752L2.93922 26.1582C3.46724 26.6862 3.73125 26.9502 4.03569 27.0491C4.30348 27.1361 4.59195 27.1361 4.85974 27.0491C5.16418 26.9502 5.42819 26.6862 5.95621 26.1582Z"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>{" "}
            Random
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 text-lg glass-button-primary mt-2"
      >
        {loading ? "Creating Room..." : "Create Room"}
      </button>
    </form>
  );
}
