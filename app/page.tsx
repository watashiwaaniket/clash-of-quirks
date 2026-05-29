// app/page.tsx

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import CreateRoom from "@/components/landing/CreateRoom";
import JoinRoom from "@/components/landing/JoinRoom";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<"create" | "join">("create");
  const router = useRouter();

  const handleSuccess = (room: any, player: any) => {
    if (typeof window !== "undefined") {
      const playerInfo = {
        id: player.id,
        name: player.name,
        isHost: player.isHost,
      };

      // Save details to localStorage so they survive browser refreshes
      localStorage.setItem(
        `player_quirks_${room.code.toUpperCase()}`,
        JSON.stringify(playerInfo),
      );
      localStorage.setItem(`roomId_quirks_${room.code.toUpperCase()}`, room.id);

      // Redirect to the dynamic debate arena room page
      router.push(`/room/${room.code.toLowerCase()}`);
    }
  };

  return (
    <div className="flex flex-col flex-1 items-center justify-center px-4 py-16 md:px-8 min-h-screen text-center relative">
      <div className="ambient-bg" />
      <div className="bg-image-overlay" />

      {/* Main Core Landing Dashboard */}
      <div className="flex flex-col items-center gap-8 w-full max-w-lg z-10">
        <div className="flex bg-black/40 p-1.5 rounded-full border border-white/5 w-full">
          <button
            type="button"
            onClick={() => setActiveTab("create")}
            className={`flex-1 py-3 px-4 rounded-full text-base transition-all cursor-pointer ${
              activeTab === "create"
                ? "bg-white/10 text-white shadow-lg"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Host Room
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("join")}
            className={`flex-1 py-3 px-4 rounded-full text-base transition-all cursor-pointer ${
              activeTab === "join"
                ? "bg-white/10 text-white shadow-lg"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Join Room
          </button>
        </div>

        <div className="w-full flex items-center justify-center min-h-[380px]">
          {activeTab === "create" ? (
            <CreateRoom onSuccess={handleSuccess} />
          ) : (
            <JoinRoom onSuccess={handleSuccess} />
          )}
        </div>

        {/* Rules Summary Badge */}
        <div className="p-4 rounded-2xl text-left w-full text-xs text-slate-400 leading-relaxed flex gap-2 items-start">
          <p>
            <strong className="text-white">Rule of Stance Loyalty:</strong>
            You will be prompted to select what stance your avatar is taking for
            the debate, which can be Pro (In Favour) or Anti (Not In Favour).
          </p>
        </div>
      </div>
    </div>
  );
}
