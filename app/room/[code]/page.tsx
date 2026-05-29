// app/room/[code]/page.tsx

"use client";

import { use, useEffect, useState } from "react";
import { useGameState } from "@/hooks/useGameState";
import { joinRoom, moveToStancePhase, startDebate } from "@/actions/game";
import PlayerList from "@/components/lobby/PlayerList";
import AvatarPrompt from "@/components/lobby/AvatarPrompt";
import StancePicker from "@/components/lobby/StancePicker";
import DebateStage from "@/components/debate/DebateStage";
import VotingPanel from "@/components/voting/VotingPanel";
import WinnerReveal from "@/components/results/WinnerReveal";
import Link from "next/link";

interface PageProps {
  params: Promise<{ code: string }>;
}

export default function RoomPage({ params }: PageProps) {
  // Await page params in compliance with Next.js 16 Promise conventions
  const { code: roomCode } = use(params);

  const [activePlayer, setActivePlayer] = useState<{
    id: string;
    name: string;
    isHost: boolean;
  } | null>(null);
  const [localRoomId, setLocalRoomId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [joinName, setJoinName] = useState("");
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState("");

  // Subscribes to SWR game state polling
  const { room, error, isLoading, mutate } = useGameState(localRoomId);

  // Sync active player and retrieve from localStorage to handle browser refreshing cleanly
  useEffect(() => {
    if (typeof window === "undefined") return;

    const storedPlayer = localStorage.getItem(
      `player_quirks_${roomCode.toUpperCase()}`,
    );
    const storedRoomId = localStorage.getItem(
      `roomId_quirks_${roomCode.toUpperCase()}`,
    );

    if (storedPlayer && storedRoomId) {
      setActivePlayer(JSON.parse(storedPlayer));
      setLocalRoomId(storedRoomId);
    } else {
      // If we don't have roomId cached, we perform a silent fetch to resolve code to ID
      const fetchRoomId = async () => {
        try {
          const res = await fetch(
            `/api/rooms/by-code/${roomCode.toUpperCase()}`,
          );
          if (res.ok) {
            const data = await res.json();
            setLocalRoomId(data.id);
          }
        } catch (err) {
          console.error("Failed to fetch room ID by code:", err);
        }
      };
      fetchRoomId();
    }
  }, [roomCode]);

  // Sync state variables once SWR fetches updates
  useEffect(() => {
    if (room && !localRoomId) {
      setLocalRoomId(room.id);
      localStorage.setItem(`roomId_quirks_${roomCode.toUpperCase()}`, room.id);
    }
  }, [room, roomCode, localRoomId]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomCode.toUpperCase());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleManualJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinName.trim()) {
      setJoinError("Enter a nickname first");
      return;
    }

    setJoinLoading(true);
    setJoinError("");

    try {
      const result = await joinRoom(roomCode.toUpperCase(), joinName.trim());
      const playerInfo = {
        id: result.player.id,
        name: result.player.name,
        isHost: result.player.isHost,
      };

      localStorage.setItem(
        `player_quirks_${roomCode.toUpperCase()}`,
        JSON.stringify(playerInfo),
      );
      localStorage.setItem(
        `roomId_quirks_${roomCode.toUpperCase()}`,
        result.room.id,
      );

      setActivePlayer(playerInfo);
      setLocalRoomId(result.room.id);
      mutate(); // Instant SWR refresh
    } catch (err: any) {
      setJoinError(err.message || "Failed to join room");
    } finally {
      setJoinLoading(false);
    }
  };

  const handleMoveToStancePhase = async () => {
    if (!localRoomId) return;
    try {
      await moveToStancePhase(localRoomId);
      mutate();
    } catch (err: any) {
      alert(err.message || "Failed to advance stage");
    }
  };

  const handleStartDebate = async () => {
    if (!localRoomId) return;
    try {
      await startDebate(localRoomId);
      mutate();
    } catch (err: any) {
      alert(err.message || "Failed to start clash");
    }
  };

  // 1. Loading Screen
  if (isLoading && localRoomId) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center min-h-[70vh]">
        <div className="ambient-bg" />
        <div className="bg-image-overlay" />
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-teal-400 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-semibold text-slate-300">
            Entering Clash Arena...
          </p>
        </div>
      </div>
    );
  }

  // 2. Fallback: Join Room Form (if player not cached or direct URL sharing)
  if (!activePlayer) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center p-6 min-h-[85vh]">
        <div className="ambient-bg" />
        <div className="bg-image-overlay" />
        <form
          onSubmit={handleManualJoin}
          className="flex flex-col gap-6 w-full max-w-md p-8 rounded-3xl liquid-glass text-left"
        >
          <div className="flex flex-col">
            <h2 className="text-lg font-semibold text-white tracking-tight">
              Join Debate Arena
            </h2>
            <p className="text-md text-slate-400">
              You've been invited to room{" "}
              <span className="font-bold text-teal-400">
                {roomCode.toUpperCase()}
              </span>
              !
            </p>
          </div>

          {joinError && (
            <div className="px-4 py-3 text-xs font-medium text-red-300 bg-red-950/40 border border-red-500/20 rounded-xl">
              ⚠️ {joinError}
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label htmlFor="joinName" className="text-sm text-slate-200">
              Enter Nickname
            </label>
            <input
              id="joinName"
              type="text"
              value={joinName}
              onChange={(e) => setJoinName(e.target.value)}
              placeholder="e.g. ComedyChamp"
              className="w-full px-5 py-3 text-sm glass-input placeholder-slate-500"
              maxLength={15}
              disabled={joinLoading}
            />
          </div>

          <button
            type="submit"
            disabled={joinLoading}
            className="w-full py-3 text-lg glass-button-primary mt-2"
          >
            {joinLoading ? "Joining..." : "Join Clash"}
          </button>
        </form>
      </div>
    );
  }

  // Double safety for missing room data
  if (!room) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center p-6 min-h-[80vh]">
        <div className="ambient-bg" />
        <div className="bg-image-overlay" />
        <div className="p-8 rounded-3xl liquid-glass text-center max-w-md">
          <h2 className="text-lg font-semibold text-white tracking-tight mb-2">
            Room Not Found
          </h2>
          <p className="text-md text-slate-400 mb-6">
            The debate room you are searching for might have expired or been
            disbanded.
          </p>
          <Link href="/" className="px-6 py-3 glass-pill text-sm">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  // Extract variables for game lifecycle
  const dbPlayers = room.players || [];
  const dbRounds = room.rounds || [];
  const currentPlayerInDb = dbPlayers.find(
    (p: any) => p.id === activePlayer.id,
  );
  const isHost = activePlayer.isHost;

  return (
    <div className="flex flex-col flex-1 items-center px-4 py-12 md:px-8 min-h-screen">
      <div className="ambient-bg" />
      <div className="bg-image-overlay" />

      {/* Main Game Frame Container */}
      <div className="flex flex-col gap-8 w-full max-w-4xl">
        {/* Top Info Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-6 rounded-2xl liquid-glass gap-4 text-left">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm text-slate-400">Match Arena</span>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black text-transparent bg-clip-text bg-white">
                CLASH OF QUIRKS
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-400">Room Code:</span>
            <button
              onClick={handleCopyCode}
              type="button"
              className="px-4 py-2 text-sm font-black bg-black/40 border border-white/5 hover:border-white/20 text-white rounded-xl flex items-center gap-2 transition-all hover:scale-103 shrink-0"
            >
              <span>{roomCode.toUpperCase()}</span>
              <span className="text-xs text-teal-400 font-bold">
                {copied ? "Copied! ✓" : "📋"}
              </span>
            </button>
          </div>
        </div>

        {/* ================= STAGE 1: LOBBY & CUSTOMIZATION ================= */}
        {room.status === "waiting" && (
          <div className="flex flex-col gap-8 w-full text-left">
            <div className="flex flex-col md:flex-row gap-6 w-full items-stretch">
              {/* Customize Avatar Card */}
              {currentPlayerInDb && (
                <AvatarPrompt
                  playerId={activePlayer.id}
                  initialName={activePlayer.name}
                  initialPrompt={currentPlayerInDb.avatarPrompt}
                  initialEmoji={currentPlayerInDb.avatarEmoji}
                  onSuccess={() => mutate()}
                />
              )}

              {/* Lobby Status Panel */}
              <div className="flex flex-col flex-1 p-6 rounded-3xl liquid-glass text-left">
                <h3 className="text-lg font-semibold text-white tracking-tight mb-2">
                  Arena Waiting Room
                </h3>
                <p className="text-md text-slate-400 leading-relaxed mb-6">
                  Customize your avatar's personality on the left! Once all
                  debaters have created their quirky profiles, the host will
                  advance the match to the stance phase.
                </p>

                {/* Player status cards */}
                <PlayerList
                  players={dbPlayers}
                  activePlayerId={activePlayer.id}
                />

                {/* Host Control Actions */}
                {isHost && (
                  <div className="mt-auto pt-6 border-t border-white/5">
                    <button
                      onClick={handleMoveToStancePhase}
                      className="w-full py-3 text-lg glass-button-primary mt-2"
                      disabled={
                        dbPlayers.length < 2 ||
                        dbPlayers.some((p: any) => !p.avatarPrompt)
                      }
                    >
                      {dbPlayers.length < 2
                        ? "Waiting for more players..."
                        : dbPlayers.some((p: any) => !p.avatarPrompt)
                          ? "Waiting for customizers..."
                          : "Move to Stance Selection ➔"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= STAGE 2: STANCE PICKING ================= */}
        {room.status === "stance-picking" && (
          <div className="flex flex-col gap-8 w-full text-left items-center">
            {currentPlayerInDb && (
              <StancePicker
                playerId={activePlayer.id}
                initialStance={currentPlayerInDb.stance}
                onSuccess={() => mutate()}
              />
            )}

            <div className="flex flex-col p-6 rounded-3xl liquid-glass text-left w-full">
              <h3 className="text-sm font-semibold text-slate-200 mb-4">
                Joined Players Stances
              </h3>
              <PlayerList
                players={dbPlayers}
                activePlayerId={activePlayer.id}
              />

              {/* Host Start Battle Button */}
              {isHost && (
                <div className="mt-6 pt-6 border-t border-white/5 w-full">
                  <button
                    onClick={handleStartDebate}
                    className="w-full py-3 text-lg glass-button-primary mt-2"
                    disabled={dbPlayers.some(
                      (p: any) => p.stance === "pending",
                    )}
                  >
                    {dbPlayers.some((p: any) => p.stance === "pending")
                      ? "Waiting for player stances..."
                      : "Start the battle ⚔️"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= STAGE 3: LIVE DEBATE ================= */}
        {room.status === "debating" && (
          <DebateStage
            roomId={room.id}
            players={dbPlayers}
            rounds={dbRounds}
            topic={room.topic}
            isHost={isHost}
            onTransitionToVoting={() => mutate()}
          />
        )}

        {/* ================= STAGE 4: VOTING PANEL ================= */}
        {room.status === "voting" && (
          <VotingPanel
            roomId={room.id}
            players={dbPlayers}
            rounds={dbRounds}
            activePlayerId={activePlayer.id}
            isHost={isHost}
          />
        )}

        {/* ================= STAGE 5: PODIUM WINNER PODIUM ================= */}
        {room.status === "finished" && (
          <WinnerReveal
            roomId={room.id}
            players={dbPlayers}
            winnerId={room.winnerId}
            aiJudgeRaw={room.aiJudgeRaw}
            isHost={isHost}
            onResetSuccess={() => {
              mutate();
            }}
          />
        )}
      </div>
    </div>
  );
}
