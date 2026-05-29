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
        isHost: player.isHost
      };
      
      // Save details to localStorage so they survive browser refreshes
      localStorage.setItem(`player_quirks_${room.code.toUpperCase()}`, JSON.stringify(playerInfo));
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
        
        {/* Header Title with Liquid Glass Reflection */}
        <div className="flex flex-col items-center gap-2 p-6 rounded-3xl liquid-glass w-full">
          <div className="flex items-center gap-2.5">
            <span className="text-4xl md:text-5xl filter drop-shadow-md select-none animate-bounce duration-1000">⚔️</span>
            <h1 className="text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-green-300 to-indigo-300 tracking-tight leading-none">
              CLASH OF QUIRKS
            </h1>
          </div>
          <p className="text-sm font-semibold text-slate-400 max-w-sm mt-2 leading-relaxed">
            The improv comedy party game! Formulate crazy AI avatar personalities and defend forced sides in ridiculous arguments.
          </p>
        </div>

        {/* Action Form Tab Switcher */}
        <div className="flex bg-black/40 p-1.5 rounded-2xl border border-white/5 w-full">
          <button
            type="button"
            onClick={() => setActiveTab("create")}
            className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all ${
              activeTab === "create"
                ? "bg-white/10 text-white shadow-lg"
                : "text-slate-400 hover:text-white"
            }`}
          >
            🏰 Host Clash
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("join")}
            className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all ${
              activeTab === "join"
                ? "bg-white/10 text-white shadow-lg"
                : "text-slate-400 hover:text-white"
            }`}
          >
            ⚔️ Join Clash
          </button>
        </div>

        {/* Render Interactive Card Components */}
        <div className="w-full flex items-center justify-center min-h-[380px]">
          {activeTab === "create" ? (
            <CreateRoom onSuccess={handleSuccess} />
          ) : (
            <JoinRoom onSuccess={handleSuccess} />
          )}
        </div>

        {/* Rules Summary Badge */}
        <div className="p-4 rounded-2xl liquid-glass text-left w-full text-xs text-slate-400 leading-relaxed flex gap-2 items-start">
          <span className="text-base">💡</span>
          <p>
            <strong className="text-white">Rule of Stance Loyalty:</strong> Your avatar will be randomly locked into a stance (Pro 👍 or Anti 👎) and MUST defend that side, no matter how absurd it is. The AI Judge grades character dedication and humor, not factual accuracy!
          </p>
        </div>
      </div>
    </div>
  );
}
